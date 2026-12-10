/**
 * How a message thread is laid out on the page: split into days, with the
 * times and day names people expect. Pure, and always on the kitchen's clock
 * so the server's render and the browser's hydration agree.
 */

import {
  addDaysToDateOnly,
  formatDateOnly,
  parseDateOnly,
  timeOfDayInAppZone,
  timestampToDateOnly,
  type DateOnly,
} from "@/lib/date-only";
import { formatTime } from "@/lib/format";

export type DayGroup<M> = { day: DateOnly; label: string; messages: M[] };

/** "Today", "Yesterday", or "Thursday, 10 December". */
export function threadDayLabel(day: DateOnly, today: DateOnly): string {
  if (day === today) return "Today";
  if (day === addDaysToDateOnly(today, -1)) return "Yesterday";
  return formatDateOnly(parseDateOnly(day), {
    weekday: "long",
    day: "numeric",
    month: "long",
    // The year only earns its place once it stops being obvious.
    ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
}

/** Messages (oldest first) gathered under the day each was sent. */
export function groupThreadByDay<M extends { createdAt: Date }>(
  messages: M[],
  today: DateOnly
): DayGroup<M>[] {
  const groups: DayGroup<M>[] = [];
  for (const message of messages) {
    const day = timestampToDateOnly(message.createdAt);
    const last = groups[groups.length - 1];
    if (last?.day === day) {
      last.messages.push(message);
    } else {
      groups.push({ day, label: threadDayLabel(day, today), messages: [message] });
    }
  }
  return groups;
}

/** "4:05pm" - when a message was sent, in the kitchen's time. */
export function messageTime(at: Date): string {
  return formatTime(timeOfDayInAppZone(at));
}

/**
 * When a conversation was last active, as short as it can usefully be: the
 * time if that was today, "Yesterday", otherwise the date.
 */
export function inboxTime(at: Date, today: DateOnly): string {
  const day = timestampToDateOnly(at);
  if (day === today) return messageTime(at);
  if (day === addDaysToDateOnly(today, -1)) return "Yesterday";
  return formatDateOnly(parseDateOnly(day), {
    day: "numeric",
    month: "short",
    ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
}
