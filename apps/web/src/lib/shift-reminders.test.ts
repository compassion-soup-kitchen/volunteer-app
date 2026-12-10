import { describe, expect, it } from "vitest";

import {
  DEFAULT_REMINDER_SETTINGS,
  isReminderTime,
  readReminderSettings,
  reminderPush,
  reminderWindow,
  REMINDER_TIMES,
  type ReminderShift,
} from "./shift-reminders";

const on = (time: string) => ({ enabled: true, time });

describe("REMINDER_TIMES", () => {
  it("offers every half hour from 7am to 9pm and nothing in the small hours", () => {
    expect(REMINDER_TIMES[0]).toBe("07:00");
    expect(REMINDER_TIMES[1]).toBe("07:30");
    expect(REMINDER_TIMES[REMINDER_TIMES.length - 1]).toBe("21:00");
    expect(REMINDER_TIMES).toHaveLength(29);
  });

  it("accepts only the listed times", () => {
    expect(isReminderTime("16:00")).toBe(true);
    expect(isReminderTime("16:15")).toBe(false);
    expect(isReminderTime("02:00")).toBe(false);
    expect(isReminderTime("4pm")).toBe(false);
    expect(isReminderTime(16)).toBe(false);
  });
});

describe("readReminderSettings", () => {
  it("falls back to the defaults before anyone has saved", () => {
    expect(readReminderSettings(null)).toEqual(DEFAULT_REMINDER_SETTINGS);
  });

  it("reads a saved row", () => {
    expect(
      readReminderSettings({ shiftRemindersEnabled: false, shiftReminderTime: "09:00" })
    ).toEqual({ enabled: false, time: "09:00" });
  });

  it("replaces a time that isn't on the list rather than sending at 3am", () => {
    expect(
      readReminderSettings({ shiftRemindersEnabled: true, shiftReminderTime: "03:00" })
    ).toEqual({ enabled: true, time: "16:00" });
  });
});

describe("reminderWindow", () => {
  // 10 Dec 2026 is NZDT (UTC+13): 4pm in Wellington is 03:00 UTC the same day.
  it("isn't due before the chosen time", () => {
    expect(reminderWindow(new Date("2026-12-10T02:59:00Z"), on("16:00"))).toBeNull();
  });

  it("falls due at the chosen time, for tomorrow's shifts", () => {
    expect(reminderWindow(new Date("2026-12-10T03:00:00Z"), on("16:00"))).toEqual({
      shiftDay: "2026-12-11",
      dueSince: new Date("2026-12-10T03:00:00Z"),
    });
  });

  it("stays due for the rest of the kitchen's day, so a late start still sends", () => {
    // 11:55pm in Wellington.
    expect(reminderWindow(new Date("2026-12-10T10:55:00Z"), on("16:00"))).toEqual({
      shiftDay: "2026-12-11",
      dueSince: new Date("2026-12-10T03:00:00Z"),
    });
  });

  it("lapses at the kitchen's midnight - the shift is today by then", () => {
    // 12:05am on the 11th in Wellington: too early for the 11th's own send.
    expect(reminderWindow(new Date("2026-12-10T11:05:00Z"), on("16:00"))).toBeNull();
  });

  // The server runs in UTC. At 9am on a Wellington morning it is still
  // *yesterday* in UTC; "tomorrow" must be counted from the kitchen's day.
  it("counts tomorrow from the kitchen's calendar, not UTC's", () => {
    // 9:30am Friday 11 Dec in Wellington = 20:30 UTC on Thursday the 10th.
    expect(reminderWindow(new Date("2026-12-10T20:30:00Z"), on("09:00"))).toEqual({
      shiftDay: "2026-12-12",
      dueSince: new Date("2026-12-10T20:00:00Z"),
    });
  });

  it("uses winter time in winter", () => {
    // NZST is UTC+12: 4pm on 1 July is 04:00 UTC.
    expect(reminderWindow(new Date("2026-07-01T03:59:00Z"), on("16:00"))).toBeNull();
    expect(reminderWindow(new Date("2026-07-01T04:00:00Z"), on("16:00"))?.shiftDay).toBe(
      "2026-07-02"
    );
  });

  it("is never due when reminders are switched off", () => {
    expect(
      reminderWindow(new Date("2026-12-10T05:00:00Z"), { enabled: false, time: "16:00" })
    ).toBeNull();
  });
});

describe("reminderPush", () => {
  const breakfast: ReminderShift = {
    shiftId: "s1",
    areaName: "Breakfast",
    startTime: "06:30",
    endTime: "09:00",
  };
  const dinner: ReminderShift = {
    shiftId: "s2",
    areaName: "Dinner",
    startTime: "16:00",
    endTime: "19:00",
  };

  it("names the one shift and opens it", () => {
    const push = reminderPush([breakfast]);
    expect(push.title).toBe("Your shift is tomorrow");
    expect(push.body).toContain("Breakfast, 6:30am – 9am");
    expect(push.url).toBe("/shift/s1");
  });

  it("rolls two shifts into one notification, in the order of the day", () => {
    const push = reminderPush([dinner, breakfast]);
    expect(push.title).toBe("You have 2 shifts tomorrow");
    expect(push.body).toContain("Breakfast, 6:30am – 9am · Dinner, 4pm – 7pm");
    expect(push.url).toBe("/schedule");
  });
});
