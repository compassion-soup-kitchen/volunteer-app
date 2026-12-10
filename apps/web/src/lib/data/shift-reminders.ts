import type { PrismaClient } from "@prisma/client";

import { getReminderSettings } from "@/lib/data/kitchen-settings";
import { notifyPeople, type Notice, type NotifyOutcome } from "@/lib/data/notify";
import { parseDateOnly } from "@/lib/date-only";
import { getDb } from "@/lib/db";
import { getBaseUrl } from "@/lib/email";
import { shiftReminderEmail } from "@/lib/email-templates";
import { formatShiftDay } from "@/lib/shift-notifications";
import {
  reminderPush,
  reminderShiftLine,
  reminderWindow,
  sortReminderShifts,
  type ReminderShift,
} from "@/lib/shift-reminders";

export type ReminderRun = NotifyOutcome & {
  /** Seats claimed on this run - zero on almost every tick. */
  seats: number;
};

const NOTHING: ReminderRun = { seats: 0, pushed: 0, pushFailed: 0, emailed: 0, unreachable: 0 };

/**
 * Sends the day-before reminder to everyone it is due for and hasn't reached.
 *
 * Called every few minutes by the background ticker (`background-jobs.ts`);
 * safe to call as often as you like, from as many processes as are running.
 * A seat is *claimed* first - `reminderSentAt` stamped in the same statement
 * that selects it - and only then notified, so two overlapping runs can never
 * both pick it up. The trade is at-most-once: if the push service is down the
 * reminder is lost rather than retried, which beats buzzing someone twice.
 *
 * Only seats that existed when the reminders fell due are claimed. Someone
 * who books at 8pm for tomorrow knows they did, and someone staff roster that
 * evening is told by the rostering push - neither needs "a reminder" minutes
 * later.
 */
export async function sendDueShiftReminders(
  now: Date = new Date(),
  db: PrismaClient = getDb()
): Promise<ReminderRun> {
  const window = reminderWindow(now, await getReminderSettings(db));
  if (!window) return NOTHING;
  const shiftDate = parseDateOnly(window.shiftDay);

  const claimed = await db.shiftSignup.updateManyAndReturn({
    where: {
      status: "SIGNED_UP",
      reminderSentAt: null,
      signedUpAt: { lt: window.dueSince },
      shift: { date: shiftDate },
      volunteer: { user: { status: "ACTIVE" } },
    },
    data: { reminderSentAt: now },
    select: { id: true },
  });
  if (claimed.length === 0) return NOTHING;

  const seats = await db.shiftSignup.findMany({
    where: { id: { in: claimed.map((c) => c.id) } },
    select: {
      volunteer: { select: { userId: true } },
      shift: {
        select: {
          id: true,
          startTime: true,
          endTime: true,
          serviceArea: { select: { name: true } },
        },
      },
    },
  });

  const shiftsByUser = new Map<string, ReminderShift[]>();
  for (const seat of seats) {
    const shifts = shiftsByUser.get(seat.volunteer.userId) ?? [];
    shifts.push({
      shiftId: seat.shift.id,
      areaName: seat.shift.serviceArea.name,
      startTime: seat.shift.startTime,
      endTime: seat.shift.endTime,
    });
    shiftsByUser.set(seat.volunteer.userId, shifts);
  }

  const dayLabel = formatShiftDay(shiftDate);
  const shiftsUrl = `${getBaseUrl()}/shifts`;
  const notices: Notice[] = [...shiftsByUser].map(([userId, shifts]) => {
    const { title, body, url } = reminderPush(shifts);
    return {
      userId,
      push: { title, body, data: { url } },
      email: ({ firstName }) =>
        shiftReminderEmail(
          firstName,
          dayLabel,
          sortReminderShifts(shifts).map(reminderShiftLine),
          shiftsUrl
        ),
    };
  });

  const outcome = await notifyPeople(notices, db);
  const summary =
    `[shift-reminders] ${window.shiftDay}: ${claimed.length} seat(s), ` +
    `${outcome.pushed} push, ${outcome.pushFailed} push failed, ` +
    `${outcome.emailed} email, ${outcome.unreachable} unreachable`;
  // Reminders are sent once: a push that failed is a reminder that was lost,
  // so it is logged as an error rather than buried in the routine line.
  if (outcome.pushFailed > 0) console.error(summary);
  else console.info(summary);
  return { seats: claimed.length, ...outcome };
}
