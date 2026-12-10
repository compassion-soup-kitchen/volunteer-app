/**
 * Rules for messages between a volunteer and the kitchen team. Pure - the
 * reading and writing lives in `data/messages.ts`.
 *
 * It is a shared inbox: one conversation per person, answered by whichever
 * coordinator or admin picks it up (see the `Conversation` model).
 */

import type { Role } from "@prisma/client";

export const MESSAGE_MAX_LENGTH = 2000;

/** How many messages one person may send in `MESSAGE_BURST_WINDOW_MS`. */
export const MESSAGE_BURST_LIMIT = 10;
export const MESSAGE_BURST_WINDOW_MS = 60_000;

/** How many messages a thread shows - the most recent ones. */
export const THREAD_PAGE_SIZE = 200;

const STAFF_ROLES: Role[] = ["COORDINATOR", "ADMIN"];

export function isKitchenTeam(role: Role): boolean {
  return STAFF_ROLES.includes(role);
}

/** What decides whether a message can reach someone. */
type Correspondent = {
  role: Role;
  /** `User.status` - anything but "ACTIVE" can't sign in to read a reply. */
  status: string;
  isOffline: boolean;
};

/**
 * Whether someone has a conversation with the kitchen team at all.
 *
 * Everyone on the volunteer side does, applicants included - "how is my
 * application going?" is exactly the kind of thing this is for. The team
 * themselves don't (they are the other end of it), and neither does an
 * offline volunteer or an archived account: nobody is there to read a reply.
 */
export function hasKitchenConversation(person: Correspondent): boolean {
  return (
    !isKitchenTeam(person.role) &&
    person.status === "ACTIVE" &&
    !person.isOffline
  );
}

/** Why staff can't write to someone, in words for the staff screen. */
export function cannotMessageReason(person: Correspondent): string | null {
  if (isKitchenTeam(person.role)) {
    return "Messages are between volunteers and the kitchen team - there's no thread with another team member.";
  }
  if (person.isOffline) {
    return "They don't use the app, so a message here would never reach them. Ring or email instead.";
  }
  if (person.status !== "ACTIVE") {
    return "Their account is archived, so they can't sign in to read a message.";
  }
  return null;
}

export type CleanedMessage = { body: string } | { error: string };

/** Trims a message and checks it says something and isn't a novel. */
export function cleanMessageBody(raw: unknown): CleanedMessage {
  if (typeof raw !== "string") return { error: "Write a message first." };
  // Tidy line endings and the blank lines people leave at either end, but keep
  // the paragraphs they meant.
  const body = raw.replace(/\r\n?/g, "\n").trim();
  if (body.length === 0) return { error: "Write a message first." };
  if (body.length > MESSAGE_MAX_LENGTH) {
    return {
      error: `That's a little long - please keep it under ${MESSAGE_MAX_LENGTH.toLocaleString("en-NZ")} characters.`,
    };
  }
  return { body };
}

type ReadState = {
  lastVolunteerMessageAt: Date | null;
  lastStaffMessageAt: Date | null;
  staffReadAt: Date | null;
  volunteerReadAt: Date | null;
};

/** The volunteer has written something nobody on the team has opened yet. */
export function isUnreadByStaff(
  c: Pick<ReadState, "lastVolunteerMessageAt" | "staffReadAt">
): boolean {
  if (!c.lastVolunteerMessageAt) return false;
  return !c.staffReadAt || c.staffReadAt < c.lastVolunteerMessageAt;
}

/** The team has written something the volunteer hasn't opened yet. */
export function isUnreadByVolunteer(
  c: Pick<ReadState, "lastStaffMessageAt" | "volunteerReadAt">
): boolean {
  if (!c.lastStaffMessageAt) return false;
  return !c.volunteerReadAt || c.volunteerReadAt < c.lastStaffMessageAt;
}

/**
 * The volunteer spoke last, so the ball is in the kitchen's court. Different
 * from unread: a message can be opened by one coordinator and still be
 * waiting on an answer from somebody.
 */
export function isAwaitingReply(
  c: Pick<ReadState, "lastVolunteerMessageAt" | "lastStaffMessageAt">
): boolean {
  if (!c.lastVolunteerMessageAt) return false;
  return !c.lastStaffMessageAt || c.lastStaffMessageAt < c.lastVolunteerMessageAt;
}

/**
 * The newer of the read mark already stored and the one being reported, never
 * later than `now`. A reader only vouches for what they were shown, so a mark
 * can't run ahead of the clock and swallow messages that haven't arrived, and
 * it never moves backwards.
 */
export function advanceReadMark(
  current: Date | null,
  upTo: Date,
  now: Date
): Date {
  const capped = upTo > now ? now : upTo;
  return current && current > capped ? current : capped;
}

/**
 * Whether a member of the team is emailed when a volunteer writes in. Their
 * own choice wins; until they make one, coordinators are (answering
 * volunteers is their job) and admins aren't.
 */
export function emailsStaffAboutMessages(staff: {
  role: Role;
  emailOnVolunteerMessage: boolean | null;
}): boolean {
  if (!isKitchenTeam(staff.role)) return false;
  return staff.emailOnVolunteerMessage ?? staff.role === "COORDINATOR";
}

/** One line of a message for an inbox row or a notification. */
export function messagePreview(body: string, max = 110): string {
  const line = body.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
}

/** "Amanda" from "Amanda Smith" - how a name reads in a greeting. */
export function firstNameOf(name: string | null | undefined): string | null {
  return name?.trim().split(/\s+/)[0] || null;
}

/**
 * Who a message from the team is from, as the volunteer sees it. The inbox is
 * shared, but a reply still comes from a person - until that person's account
 * is gone, when it reads as the team's.
 */
export function staffAuthorLabel(name: string | null | undefined): string {
  const first = firstNameOf(name);
  return first ? `${first} from the kitchen team` : "The kitchen team";
}
