"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";

import { requireActiveSession, requireStaffSession } from "@/lib/action-auth";
import {
  countUnreadForStaff,
  getInbox,
  getMessageablePeople,
  getStaffThread,
  getVolunteerThread,
  hasUnreadFromKitchen,
  markReadByStaff,
  markReadByVolunteer,
  sendStaffMessage,
  sendVolunteerMessage,
  type InboxRow,
  type MessageablePerson,
  type SendMessageResult,
  type StaffThread,
  type VolunteerThread,
} from "@/lib/data/messages";
import { getDb } from "@/lib/db";
import { emailsStaffAboutMessages } from "@/lib/messages";

export type {
  InboxRow,
  MessageablePerson,
  SendMessageResult,
  StaffThread,
  ThreadMessage,
  VolunteerThread,
} from "@/lib/data/messages";

const NOT_SIGNED_IN = { error: "You must be signed in." } as const;

/** A read mark as it crosses the wire: an ISO instant, or nothing usable. */
function readMark(upTo: string): Date | null {
  const at = new Date(upTo);
  return Number.isNaN(at.getTime()) ? null : at;
}

// ─── The volunteer's side ───────────────────────────────

/** The signed-in person's own conversation with the kitchen team. */
export async function getMyThread(): Promise<VolunteerThread | null> {
  await connection();
  const session = await requireActiveSession();
  if (!session?.user?.id) return null;
  return getVolunteerThread(session.user.id);
}

/** Whether the kitchen has written something they haven't opened. */
export async function getMyUnreadFromKitchen(): Promise<boolean> {
  await connection();
  const session = await requireActiveSession();
  if (!session?.user?.id) return false;
  return hasUnreadFromKitchen(session.user.id);
}

export async function sendMyMessage(body: string): Promise<SendMessageResult> {
  const session = await requireActiveSession();
  if (!session?.user?.id) return NOT_SIGNED_IN;
  const result = await sendVolunteerMessage(session.user.id, body);
  if ("success" in result) {
    revalidatePath("/messages");
    revalidatePath("/staff/messages", "layout");
    revalidatePath("/staff", "layout");
  }
  return result;
}

export async function markMyThreadRead(upTo: string): Promise<void> {
  const session = await requireActiveSession();
  const at = readMark(upTo);
  if (!session?.user?.id || !at) return;
  await markReadByVolunteer(session.user.id, at);
  // The unread dot lives in the volunteer nav, which the layout renders.
  revalidatePath("/", "layout");
}

// ─── The kitchen team's side ────────────────────────────

export async function getMessageInbox(): Promise<InboxRow[]> {
  await connection();
  if (!(await requireStaffSession())) return [];
  return getInbox();
}

/** For the badge on the staff nav. */
export async function getUnreadMessageCount(): Promise<number> {
  await connection();
  if (!(await requireStaffSession())) return 0;
  return countUnreadForStaff();
}

export async function getThreadWith(userId: string): Promise<StaffThread | null> {
  await connection();
  if (!(await requireStaffSession())) return null;
  return getStaffThread(userId);
}

export async function getPeopleToMessage(): Promise<MessageablePerson[]> {
  await connection();
  if (!(await requireStaffSession())) return [];
  return getMessageablePeople();
}

export async function sendMessageTo(
  userId: string,
  body: string
): Promise<SendMessageResult> {
  const session = await requireStaffSession();
  if (!session) return NOT_SIGNED_IN;
  const result = await sendStaffMessage(session.user.id, userId, body);
  if ("success" in result) {
    revalidatePath("/staff/messages", "layout");
    revalidatePath("/messages");
    revalidatePath("/", "layout");
  }
  return result;
}

export async function markThreadReadByTeam(userId: string, upTo: string): Promise<void> {
  const at = readMark(upTo);
  if (!(await requireStaffSession()) || !at) return;
  await markReadByStaff(userId, at);
  // Clears the row's unread dot and the count on the staff nav.
  revalidatePath("/staff", "layout");
}

// ─── Each team member's own email preference ────────────

/** Whether the signed-in team member is emailed when a volunteer writes in. */
export async function getMyMessageEmails(): Promise<boolean | null> {
  await connection();
  const session = await requireStaffSession();
  if (!session) return null;
  const me = await getDb().user.findUnique({
    where: { id: session.user.id },
    select: { role: true, emailOnVolunteerMessage: true },
  });
  return me ? emailsStaffAboutMessages(me) : null;
}

export async function setMyMessageEmails(
  enabled: boolean
): Promise<{ success: true } | { error: string }> {
  const session = await requireStaffSession();
  if (!session) return { error: "You must be signed in as a member of the kitchen team." };
  if (typeof enabled !== "boolean") return { error: "Choose on or off." };
  try {
    await getDb().user.update({
      where: { id: session.user.id },
      data: { emailOnVolunteerMessage: enabled },
    });
  } catch (error) {
    console.error("setMyMessageEmails failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/staff/settings");
  return { success: true };
}
