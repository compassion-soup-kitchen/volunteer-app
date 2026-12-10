import { after } from "next/server";
import type { Role, UserStatus } from "@prisma/client";

import { notifyPeople } from "@/lib/data/notify";
import { isSerializationFailure } from "@/lib/data/volunteer-shifts";
import { getDb } from "@/lib/db";
import {
  buildBrandedEmailHtml,
  buildBrandedEmailText,
  getBaseUrl,
  sendEmailBatch,
} from "@/lib/email";
import {
  messageFromKitchenEmail,
  messageFromVolunteerEmail,
} from "@/lib/email-templates";
import { personName } from "@/lib/format";
import {
  advanceReadMark,
  cannotMessageReason,
  cleanMessageBody,
  emailsStaffAboutMessages,
  firstNameOf,
  hasKitchenConversation,
  isAwaitingReply,
  isUnreadByStaff,
  isUnreadByVolunteer,
  MESSAGE_BURST_LIMIT,
  MESSAGE_BURST_WINDOW_MS,
  messagePreview,
  staffAuthorLabel,
  THREAD_PAGE_SIZE,
} from "@/lib/messages";

/**
 * Messages between a volunteer and the kitchen team - one shared thread per
 * person. The web's Server Actions (`message-actions.ts`) and the phone app's
 * `/api/v1/messages` routes are both thin wrappers over this module, so the
 * rules can't drift between them.
 */

export type ThreadMessage = {
  id: string;
  body: string;
  fromStaff: boolean;
  /**
   * The team member who wrote it; null on a volunteer's own messages and on
   * one whose author has since erased their account.
   */
  authorName: string | null;
  createdAt: Date;
};

export type SendMessageResult =
  | { success: true; message: ThreadMessage }
  | { error: string };

const messageSelect = {
  id: true,
  body: true,
  fromStaff: true,
  createdAt: true,
  author: { select: { name: true } },
} as const;

type MessageRow = {
  id: string;
  body: string;
  fromStaff: boolean;
  createdAt: Date;
  author: { name: string | null } | null;
};

function toThreadMessage(row: MessageRow): ThreadMessage {
  return {
    id: row.id,
    body: row.body,
    fromStaff: row.fromStaff,
    authorName: row.fromStaff ? (row.author?.name ?? null) : null,
    createdAt: row.createdAt,
  };
}

/** The latest messages of a thread, oldest first - the order they are read in. */
async function loadMessages(conversationId: string): Promise<ThreadMessage[]> {
  const rows = await getDb().message.findMany({
    where: { conversationId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: THREAD_PAGE_SIZE,
    select: messageSelect,
  });
  return rows.reverse().map(toThreadMessage);
}

const SOMETHING_WENT_WRONG = "Something went wrong. Please try again.";
const TOO_MANY_AT_ONCE =
  "That's a lot of messages at once - give it a minute, then try again.";

/** Thrown inside the send transaction when the sender is over the burst limit. */
class BurstLimited extends Error {}

// ─── The volunteer's side ───────────────────────────────

export type VolunteerThread = {
  /** False for the kitchen team themselves, who are the other end of it. */
  canMessage: boolean;
  messages: ThreadMessage[];
  /** The team has written something this person hasn't opened. */
  unread: boolean;
};

/** Someone's own conversation with the kitchen team. */
export async function getVolunteerThread(userId: string): Promise<VolunteerThread> {
  const db = getDb();
  const person = await db.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      status: true,
      isOffline: true,
      conversation: {
        select: { id: true, lastStaffMessageAt: true, volunteerReadAt: true },
      },
    },
  });
  if (!person || !hasKitchenConversation(person)) {
    return { canMessage: false, messages: [], unread: false };
  }
  if (!person.conversation) return { canMessage: true, messages: [], unread: false };

  return {
    canMessage: true,
    messages: await loadMessages(person.conversation.id),
    unread: isUnreadByVolunteer(person.conversation),
  };
}

/** Whether to light the dot on the volunteer's Messages button. */
export async function hasUnreadFromKitchen(userId: string): Promise<boolean> {
  const conversation = await getDb().conversation.findUnique({
    where: { userId },
    select: { lastStaffMessageAt: true, volunteerReadAt: true },
  });
  return conversation ? isUnreadByVolunteer(conversation) : false;
}

/**
 * How many of the kitchen's messages the volunteer has yet to open - the
 * number on the phone app's Messages tab. The website only lights a dot, so it
 * asks `hasUnreadFromKitchen` and never pays for the count.
 */
export async function countUnreadFromKitchen(userId: string): Promise<number> {
  const db = getDb();
  const conversation = await db.conversation.findUnique({
    where: { userId },
    select: { id: true, lastStaffMessageAt: true, volunteerReadAt: true },
  });
  if (!conversation || !isUnreadByVolunteer(conversation)) return 0;
  return db.message.count({
    where: {
      conversationId: conversation.id,
      fromStaff: true,
      ...(conversation.volunteerReadAt ? { createdAt: { gt: conversation.volunteerReadAt } } : {}),
    },
  });
}

/** A volunteer writes to the kitchen team. */
export async function sendVolunteerMessage(
  userId: string,
  rawBody: unknown,
  now: Date = new Date()
): Promise<SendMessageResult> {
  const cleaned = cleanMessageBody(rawBody);
  if ("error" in cleaned) return cleaned;

  const db = getDb();
  const sender = await db.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, role: true, status: true, isOffline: true },
  });
  if (!sender || !hasKitchenConversation(sender)) {
    return { error: "Messages to the kitchen aren't available for this account." };
  }

  // A stuck send button or a script shouldn't be able to bury the inbox. The
  // count runs in the same Serializable transaction as the insert, so sends
  // racing each other can't all slip in under the limit: the one that loses
  // is run again and counts what the winner wrote.
  const attempt = () =>
    db.$transaction(
      async (tx) => {
        const recent = await tx.message.count({
          where: {
            authorId: userId,
            createdAt: { gt: new Date(now.getTime() - MESSAGE_BURST_WINDOW_MS) },
          },
        });
        if (recent >= MESSAGE_BURST_LIMIT) throw new BurstLimited();

        const before = await tx.conversation.findUnique({
          where: { userId },
          select: { lastVolunteerMessageAt: true, staffReadAt: true },
        });
        const stamp = { lastMessageAt: now, lastVolunteerMessageAt: now };
        const conversation = await tx.conversation.upsert({
          where: { userId },
          create: { userId, ...stamp },
          update: stamp,
          select: { id: true },
        });
        const row = await tx.message.create({
          data: {
            conversationId: conversation.id,
            authorId: userId,
            fromStaff: false,
            body: cleaned.body,
            createdAt: now,
          },
          select: messageSelect,
        });
        return {
          message: toThreadMessage(row),
          alreadyWaiting: before ? isUnreadByStaff(before) : false,
        };
      },
      { isolationLevel: "Serializable" }
    );

  let message: ThreadMessage;
  let alreadyWaiting: boolean;
  try {
    try {
      ({ message, alreadyWaiting } = await attempt());
    } catch (error) {
      if (!isSerializationFailure(error)) throw error;
      ({ message, alreadyWaiting } = await attempt());
    }
  } catch (error) {
    // Over the limit - or still losing races after a second go, which only
    // happens to someone sending several at the same instant.
    if (error instanceof BurstLimited || isSerializationFailure(error)) {
      return { error: TOO_MANY_AT_ONCE };
    }
    console.error("sendVolunteerMessage failed:", error);
    return { error: SOMETHING_WENT_WRONG };
  }

  // One email when a conversation first needs attention, not one per message:
  // someone typing three short messages in a row shouldn't send the team three.
  if (!alreadyWaiting) {
    after(() => emailKitchenTeam(userId, personName(sender), cleaned.body));
  }
  return { success: true, message };
}

/** Emails every team member who wants to hear about new messages. */
async function emailKitchenTeam(
  volunteerUserId: string,
  volunteerName: string,
  body: string
): Promise<void> {
  try {
    const team = await getDb().user.findMany({
      where: {
        role: { in: ["COORDINATOR", "ADMIN"] },
        status: "ACTIVE",
        email: { not: null },
      },
      select: { name: true, email: true, role: true, emailOnVolunteerMessage: true },
    });
    const threadUrl = `${getBaseUrl()}/staff/messages/${volunteerUserId}`;
    await sendEmailBatch(
      team.filter(emailsStaffAboutMessages).map((member) => {
        const { subject, content } = messageFromVolunteerEmail(
          firstNameOf(member.name),
          volunteerName,
          body,
          threadUrl
        );
        return {
          to: member.email!,
          subject,
          html: buildBrandedEmailHtml(content),
          text: buildBrandedEmailText(content),
        };
      })
    );
  } catch (error) {
    console.error("[messages] couldn't email the kitchen team:", error);
  }
}

/** The volunteer has seen their thread up to `upTo`. */
export async function markReadByVolunteer(
  userId: string,
  upTo: Date,
  now: Date = new Date()
): Promise<void> {
  const db = getDb();
  const conversation = await db.conversation.findUnique({
    where: { userId },
    select: { id: true, volunteerReadAt: true },
  });
  if (!conversation) return;
  const next = advanceReadMark(conversation.volunteerReadAt, upTo, now);
  if (conversation.volunteerReadAt?.getTime() === next.getTime()) return;
  await db.conversation.update({
    where: { id: conversation.id },
    data: { volunteerReadAt: next },
  });
}

// ─── The kitchen team's side ────────────────────────────

export type InboxRow = {
  userId: string;
  name: string;
  /** The latest message, on one line. */
  preview: string;
  /** Whether that latest message was the team's. */
  lastFromStaff: boolean;
  lastMessageAt: Date;
  unread: boolean;
  awaitingReply: boolean;
};

/** Every conversation, most recently active first. */
export async function getInbox(): Promise<InboxRow[]> {
  const conversations = await getDb().conversation.findMany({
    orderBy: { lastMessageAt: "desc" },
    select: {
      lastMessageAt: true,
      lastVolunteerMessageAt: true,
      lastStaffMessageAt: true,
      staffReadAt: true,
      user: { select: { id: true, name: true, email: true } },
      messages: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 1,
        select: { body: true, fromStaff: true },
      },
    },
  });

  return conversations
    // A conversation only exists once something has been said in it.
    .filter((c) => c.messages.length > 0)
    .map((c) => ({
      userId: c.user.id,
      name: personName(c.user),
      preview: messagePreview(c.messages[0].body),
      lastFromStaff: c.messages[0].fromStaff,
      lastMessageAt: c.lastMessageAt,
      unread: isUnreadByStaff(c),
      awaitingReply: isAwaitingReply(c),
    }));
}

/** How many conversations hold something no one on the team has opened. */
export async function countUnreadForStaff(): Promise<number> {
  const conversations = await getDb().conversation.findMany({
    where: { lastVolunteerMessageAt: { not: null } },
    select: { lastVolunteerMessageAt: true, staffReadAt: true },
  });
  return conversations.filter(isUnreadByStaff).length;
}

export type StaffThread = {
  person: {
    userId: string;
    name: string;
    email: string | null;
    phone: string | null;
    role: Role;
    status: UserStatus;
    /** Whether there is a volunteer record to link to. */
    hasVolunteerRecord: boolean;
  };
  /** Set when a message could never reach them - and says why. */
  cannotMessage: string | null;
  messages: ThreadMessage[];
};

/** One person's thread as the team sees it - empty if nothing's been said yet. */
export async function getStaffThread(volunteerUserId: string): Promise<StaffThread | null> {
  const db = getDb();
  const person = await db.user.findUnique({
    where: { id: volunteerUserId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      isOffline: true,
      volunteerProfile: { select: { phone: true } },
      conversation: { select: { id: true } },
    },
  });
  if (!person) return null;

  return {
    person: {
      userId: person.id,
      name: personName(person),
      email: person.email,
      phone: person.volunteerProfile?.phone ?? null,
      role: person.role,
      status: person.status,
      hasVolunteerRecord: person.volunteerProfile !== null,
    },
    cannotMessage: cannotMessageReason(person),
    messages: person.conversation ? await loadMessages(person.conversation.id) : [],
  };
}

/** A member of the kitchen team writes to a volunteer. */
export async function sendStaffMessage(
  staffUserId: string,
  volunteerUserId: string,
  rawBody: unknown,
  now: Date = new Date()
): Promise<SendMessageResult> {
  const cleaned = cleanMessageBody(rawBody);
  if ("error" in cleaned) return cleaned;

  const db = getDb();
  const [recipient, author] = await Promise.all([
    db.user.findUnique({
      where: { id: volunteerUserId },
      select: { role: true, status: true, isOffline: true },
    }),
    db.user.findUnique({ where: { id: staffUserId }, select: { name: true } }),
  ]);
  if (!recipient) return { error: "We couldn't find that person." };
  const refusal = cannotMessageReason(recipient);
  if (refusal) return { error: refusal };

  let message: ThreadMessage;
  try {
    message = await db.$transaction(async (tx) => {
      const stamp = { lastMessageAt: now, lastStaffMessageAt: now };
      const conversation = await tx.conversation.upsert({
        where: { userId: volunteerUserId },
        create: { userId: volunteerUserId, ...stamp },
        update: stamp,
        select: { id: true },
      });
      const row = await tx.message.create({
        data: {
          conversationId: conversation.id,
          authorId: staffUserId,
          fromStaff: true,
          body: cleaned.body,
          createdAt: now,
        },
        select: messageSelect,
      });
      return toThreadMessage(row);
    });
  } catch (error) {
    console.error("sendStaffMessage failed:", error);
    return { error: SOMETHING_WENT_WRONG };
  }

  const from = staffAuthorLabel(author?.name);
  after(() =>
    notifyPeople([
      {
        userId: volunteerUserId,
        push: {
          title: from,
          body: messagePreview(cleaned.body, 160),
          data: { url: "/messages" },
        },
        email: ({ firstName }) =>
          messageFromKitchenEmail(firstName, from, cleaned.body, `${getBaseUrl()}/messages`),
      },
    ])
  );
  return { success: true, message };
}

/** Someone on the team has seen this person's thread up to `upTo`. */
export async function markReadByStaff(
  volunteerUserId: string,
  upTo: Date,
  now: Date = new Date()
): Promise<void> {
  const db = getDb();
  const conversation = await db.conversation.findUnique({
    where: { userId: volunteerUserId },
    select: { id: true, staffReadAt: true },
  });
  if (!conversation) return;
  const next = advanceReadMark(conversation.staffReadAt, upTo, now);
  if (conversation.staffReadAt?.getTime() === next.getTime()) return;
  await db.conversation.update({
    where: { id: conversation.id },
    data: { staffReadAt: next },
  });
}

export type MessageablePerson = { userId: string; name: string; hasThread: boolean };

/** Everyone the team can start a conversation with, by name. */
export async function getMessageablePeople(): Promise<MessageablePerson[]> {
  const people = await getDb().user.findMany({
    where: {
      role: { notIn: ["COORDINATOR", "ADMIN"] },
      status: "ACTIVE",
      isOffline: false,
      // Someone who signed up and never applied isn't a volunteer yet; they
      // can still write in, and then they appear in the inbox like anyone.
      volunteerProfile: { isNot: null },
    },
    select: {
      id: true,
      name: true,
      email: true,
      conversation: { select: { id: true } },
    },
  });
  return people
    .map((p) => ({ userId: p.id, name: personName(p), hasThread: p.conversation !== null }))
    .sort((a, b) => a.name.localeCompare(b.name, "en-NZ"));
}
