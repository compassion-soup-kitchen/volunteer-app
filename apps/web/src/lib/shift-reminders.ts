/**
 * The day-before shift reminder: when it is due, who it is about, and what it
 * says. Pure - the sending lives in `data/shift-reminders.ts`.
 *
 * One reminder goes out per person, the day before, at a time of day the
 * kitchen chooses (`KitchenSettings.shiftReminderTime`). "The day before" and
 * that time are both read on the kitchen's own clock, never the server's.
 */

import {
  addDaysToDateOnly,
  instantInAppZone,
  timeOfDayInAppZone,
  todayInAppZone,
  type DateOnly,
} from "@/lib/date-only";
import { formatTimeRange } from "@/lib/format";

export type ReminderSettings = {
  enabled: boolean;
  /** `HH:mm`, kitchen time, on the day before the shift. */
  time: string;
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  time: "16:00",
};

const EARLIEST_MINUTES = 7 * 60;
const LATEST_MINUTES = 21 * 60;
const STEP_MINUTES = 30;

/**
 * The times staff can choose from: every half hour from 7am to 9pm. Bounded
 * on purpose - a phone buzzing at 2am about tomorrow's breakfast shift is
 * worse than no reminder at all.
 */
export const REMINDER_TIMES: readonly string[] = Array.from(
  { length: (LATEST_MINUTES - EARLIEST_MINUTES) / STEP_MINUTES + 1 },
  (_, i) => {
    const minutes = EARLIEST_MINUTES + i * STEP_MINUTES;
    const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
    const mm = String(minutes % 60).padStart(2, "0");
    return `${hh}:${mm}`;
  }
);

export function isReminderTime(value: unknown): value is string {
  return typeof value === "string" && REMINDER_TIMES.includes(value);
}

/** Stored settings, with anything unreadable replaced by the default. */
export function readReminderSettings(
  row: { shiftRemindersEnabled: boolean; shiftReminderTime: string } | null
): ReminderSettings {
  if (!row) return DEFAULT_REMINDER_SETTINGS;
  return {
    enabled: row.shiftRemindersEnabled,
    time: isReminderTime(row.shiftReminderTime)
      ? row.shiftReminderTime
      : DEFAULT_REMINDER_SETTINGS.time,
  };
}

export type ReminderWindow = {
  /** The day whose shifts are being reminded about - tomorrow, in the kitchen. */
  shiftDay: DateOnly;
  /** The moment today's reminders fell due. */
  dueSince: Date;
};

/**
 * Whether reminders are due right now, and for which day.
 *
 * They fall due at the chosen time and stay due until the kitchen's midnight,
 * so a server that was restarting at 4pm sends them a few minutes late rather
 * than never. Past midnight the shift is "today", the wording would be wrong, and
 * nothing is sent.
 */
export function reminderWindow(
  now: Date,
  settings: ReminderSettings
): ReminderWindow | null {
  if (!settings.enabled) return null;
  if (timeOfDayInAppZone(now) < settings.time) return null;

  const today = todayInAppZone(now);
  return {
    shiftDay: addDaysToDateOnly(today, 1),
    dueSince: instantInAppZone(today, settings.time),
  };
}

export type ReminderShift = {
  shiftId: string;
  areaName: string;
  startTime: string;
  endTime: string;
};

/** "Breakfast, 6:30am – 9am" - one shift as it reads in a reminder. */
export function reminderShiftLine(shift: ReminderShift): string {
  return `${shift.areaName}, ${formatTimeRange(shift.startTime, shift.endTime)}`;
}

/** Earliest first, so the list reads in the order the day will go. */
export function sortReminderShifts(shifts: ReminderShift[]): ReminderShift[] {
  return [...shifts].sort(
    (a, b) =>
      a.startTime.localeCompare(b.startTime) ||
      a.areaName.localeCompare(b.areaName)
  );
}

export type ReminderPush = {
  title: string;
  body: string;
  /** Where a tap lands in the phone app. */
  url: string;
};

/**
 * The push for one person. Someone on two shifts tomorrow gets one
 * notification naming both, not two.
 */
export function reminderPush(shifts: ReminderShift[]): ReminderPush {
  const ordered = sortReminderShifts(shifts);
  if (ordered.length === 1) {
    return {
      title: "Your shift is tomorrow",
      body: `${reminderShiftLine(ordered[0])}. Ka kite āpōpō - see you tomorrow! Can't make it? Let the kitchen know.`,
      url: `/shift/${ordered[0].shiftId}`,
    };
  }
  return {
    title: `You have ${ordered.length} shifts tomorrow`,
    body: `${ordered.map(reminderShiftLine).join(" · ")}. Can't make one? Let the kitchen know.`,
    url: "/schedule",
  };
}
