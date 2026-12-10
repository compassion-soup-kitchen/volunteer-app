/**
 * Layout rules for the conversation with the kitchen team: which day each
 * message falls under, how its time reads, and what counts as worth sending.
 * Pure, so it is unit-tested; the screen only draws what this returns.
 */

import { differenceInCalendarDays, format, parseISO } from 'date-fns';

import type { Role, ThreadMessage } from '@/types/models';

/** Matches the server's limit (`MESSAGE_MAX_LENGTH` in apps/web/src/lib/messages.ts). */
export const MESSAGE_MAX_LENGTH = 2000;
/** The character count only appears once the limit is in sight. */
export const MESSAGE_COUNTER_FROM = MESSAGE_MAX_LENGTH - 200;

/**
 * Whether the app offers "Message the kitchen". Everyone on the volunteer side
 * gets it, applicants included; coordinators and admins are the other end of
 * the conversation, and answer from the staff site.
 */
export function canMessageKitchen(role: Role): boolean {
  return role !== 'COORDINATOR' && role !== 'ADMIN';
}

export type MessageDay = { key: string; label: string; messages: ThreadMessage[] };

/** `Today`, `Yesterday`, or `Thursday 3 December` (with the year once it differs). */
export function messageDayLabel(day: Date, now: Date): string {
  const ago = differenceInCalendarDays(now, day);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  return format(day, day.getFullYear() === now.getFullYear() ? 'EEEE d MMMM' : 'EEEE d MMMM yyyy');
}

/** Messages (oldest first) gathered under the day each was sent, on this phone's clock. */
export function groupMessagesByDay(messages: ThreadMessage[], now: Date = new Date()): MessageDay[] {
  const days: MessageDay[] = [];
  for (const message of messages) {
    const sent = parseISO(message.createdAt);
    const key = format(sent, 'yyyy-MM-dd');
    const last = days[days.length - 1];
    if (last?.key === key) {
      last.messages.push(message);
    } else {
      days.push({ key, label: messageDayLabel(sent, now), messages: [message] });
    }
  }
  return days;
}

/** `4:05pm` - the same shape shift times are shown in. */
export function messageTime(iso: string): string {
  return format(parseISO(iso), 'h:mmaaa');
}

/**
 * When the newest message from the kitchen was sent - what "read up to here"
 * reports. Null when they haven't written, so there is nothing to mark.
 */
export function newestFromKitchen(messages: ThreadMessage[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].fromStaff) return messages[i].createdAt;
  }
  return null;
}

/** Whose name sits above a run of the kitchen's messages. */
/** How many of the kitchen's messages arrived after the volunteer last read the thread. */
export function countUnreadFromKitchen(messages: ThreadMessage[], readAt: string | null): number {
  return messages.filter((m) => m.fromStaff && (readAt === null || m.createdAt > readAt)).length;
}

/**
 * The text of the Messages tab badge, or null when there is nothing unread.
 * Capped, because the tab bar has room for two characters and past nine the
 * exact figure stops mattering.
 */
export function unreadBadge(count: number): string | null {
  if (count <= 0) return null;
  return count > 9 ? '9+' : String(count);
}

export function kitchenAuthorLabel(message: ThreadMessage): string {
  return message.authorName ?? 'The kitchen team';
}

/** Whether a message opens a new run - a change of side, or of who on the team is writing. */
export function startsRun(message: ThreadMessage, previous: ThreadMessage | undefined): boolean {
  return (
    !previous || previous.fromStaff !== message.fromStaff || previous.authorName !== message.authorName
  );
}

/** Why a draft can't be sent yet, or null when it can. Empty drafts just disable the button. */
export function draftProblem(draft: string): string | null {
  return draft.trim().length > MESSAGE_MAX_LENGTH
    ? `That's a little long - please keep it under ${MESSAGE_MAX_LENGTH.toLocaleString('en-NZ')} characters.`
    : null;
}
