import { beforeEach, describe, expect, it, vi } from "vitest";

const notifyPeople = vi.fn();
vi.mock("@/lib/db", () => ({ getDb: () => ({}) }));
vi.mock("@/lib/data/notify", () => ({ notifyPeople: (...args: unknown[]) => notifyPeople(...args) }));

import { sendDueShiftReminders } from "./shift-reminders";

const db = {
  kitchenSettings: { findUnique: vi.fn() },
  shiftSignup: { updateManyAndReturn: vi.fn(), findMany: vi.fn() },
};

const seat = (userId: string, shiftId: string, areaName: string, startTime: string, endTime: string) => ({
  volunteer: { userId },
  shift: { id: shiftId, startTime, endTime, serviceArea: { name: areaName } },
});

// 4:10pm on Thursday 10 Dec 2026 in Wellington (NZDT, UTC+13).
const AFTER_FOUR = new Date("2026-12-10T03:10:00Z");

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "info").mockImplementation(() => {});
  db.kitchenSettings.findUnique.mockResolvedValue(null); // defaults: on, 4pm
  db.shiftSignup.updateManyAndReturn.mockResolvedValue([]);
  db.shiftSignup.findMany.mockResolvedValue([]);
  notifyPeople.mockResolvedValue({ pushed: 0, pushFailed: 0, emailed: 0, unreachable: 0 });
});

describe("sendDueShiftReminders", () => {
  it("does nothing before the chosen time", async () => {
    const run = await sendDueShiftReminders(new Date("2026-12-10T02:50:00Z"), db as never);
    expect(run.seats).toBe(0);
    expect(db.shiftSignup.updateManyAndReturn).not.toHaveBeenCalled();
  });

  it("does nothing when reminders are switched off", async () => {
    db.kitchenSettings.findUnique.mockResolvedValue({
      shiftRemindersEnabled: false,
      shiftReminderTime: "16:00",
    });
    await sendDueShiftReminders(AFTER_FOUR, db as never);
    expect(db.shiftSignup.updateManyAndReturn).not.toHaveBeenCalled();
  });

  it("claims tomorrow's unreminded seats that existed when reminders fell due", async () => {
    await sendDueShiftReminders(AFTER_FOUR, db as never);

    expect(db.shiftSignup.updateManyAndReturn).toHaveBeenCalledWith({
      where: {
        status: "SIGNED_UP",
        reminderSentAt: null,
        // 4pm in Wellington - someone who books after that isn't reminded.
        signedUpAt: { lt: new Date("2026-12-10T03:00:00Z") },
        // Friday the 11th on the kitchen's calendar, as a stored day.
        shift: { date: new Date("2026-12-11T00:00:00Z") },
        volunteer: { user: { status: "ACTIVE" } },
      },
      data: { reminderSentAt: AFTER_FOUR },
      select: { id: true },
    });
  });

  it("notifies nobody when there was nothing to claim", async () => {
    await sendDueShiftReminders(AFTER_FOUR, db as never);
    expect(db.shiftSignup.findMany).not.toHaveBeenCalled();
    expect(notifyPeople).not.toHaveBeenCalled();
  });

  it("sends one notice per person, rolling their shifts together", async () => {
    db.shiftSignup.updateManyAndReturn.mockResolvedValue([{ id: "a" }, { id: "b" }, { id: "c" }]);
    db.shiftSignup.findMany.mockResolvedValue([
      seat("aroha", "s-dinner", "Dinner", "16:00", "19:00"),
      seat("aroha", "s-breakfast", "Breakfast", "06:30", "09:00"),
      seat("hemi", "s-breakfast", "Breakfast", "06:30", "09:00"),
    ]);
    notifyPeople.mockResolvedValue({ pushed: 1, pushFailed: 0, emailed: 1, unreachable: 0 });

    const run = await sendDueShiftReminders(AFTER_FOUR, db as never);

    expect(db.shiftSignup.findMany.mock.calls[0][0].where).toEqual({ id: { in: ["a", "b", "c"] } });
    expect(run).toEqual({ seats: 3, pushed: 1, pushFailed: 0, emailed: 1, unreachable: 0 });

    const notices = notifyPeople.mock.calls[0][0];
    expect(notices.map((n: { userId: string }) => n.userId)).toEqual(["aroha", "hemi"]);

    expect(notices[0].push).toEqual({
      title: "You have 2 shifts tomorrow",
      body: expect.stringContaining("Breakfast, 6:30am – 9am · Dinner, 4pm – 7pm"),
      data: { url: "/schedule" },
    });
    expect(notices[1].push.title).toBe("Your shift is tomorrow");
    expect(notices[1].push.data).toEqual({ url: "/shift/s-breakfast" });

    const email = notices[0].email({ firstName: "Aroha" });
    expect(email.content.paragraphs).toEqual(
      expect.arrayContaining(["Kia ora Aroha,", "Breakfast, 6:30am – 9am", "Dinner, 4pm – 7pm"])
    );
    expect(email.content.paragraphs.join(" ")).toContain("Friday, 11 December");
    expect(email.content.cta.url).toMatch(/\/shifts$/);
  });

  it("logs a run that lost a push as an error, with the count", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    db.shiftSignup.updateManyAndReturn.mockResolvedValue([{ id: "a" }, { id: "b" }]);
    db.shiftSignup.findMany.mockResolvedValue([
      seat("aroha", "s-dinner", "Dinner", "16:00", "19:00"),
      seat("hemi", "s-breakfast", "Breakfast", "06:30", "09:00"),
    ]);
    notifyPeople.mockResolvedValue({ pushed: 1, pushFailed: 1, emailed: 0, unreachable: 0 });

    const run = await sendDueShiftReminders(AFTER_FOUR, db as never);

    expect(run.pushFailed).toBe(1);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("1 push, 1 push failed"));
    expect(info).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
