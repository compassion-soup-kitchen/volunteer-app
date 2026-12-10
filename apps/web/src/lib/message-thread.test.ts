import { describe, expect, it } from "vitest";

import { groupThreadByDay, inboxTime, messageTime, threadDayLabel } from "./message-thread";

const message = (iso: string) => ({ id: iso, createdAt: new Date(iso) });

describe("threadDayLabel", () => {
  it("names today and yesterday", () => {
    expect(threadDayLabel("2026-12-10", "2026-12-10")).toBe("Today");
    expect(threadDayLabel("2026-12-09", "2026-12-10")).toBe("Yesterday");
  });

  it("spells out an older day, adding the year only when it differs", () => {
    expect(threadDayLabel("2026-12-03", "2026-12-10")).toBe("Thursday, 3 December");
    expect(threadDayLabel("2025-12-31", "2026-01-02")).toBe("Wednesday, 31 December 2025");
  });
});

describe("groupThreadByDay", () => {
  // 10:30 UTC on the 9th is 11:30pm in Wellington; 11:30 UTC is 12:30am on
  // the 10th. A UTC split would put both on the 9th.
  it("splits on the kitchen's midnight, not UTC's", () => {
    const groups = groupThreadByDay(
      [message("2026-12-09T10:30:00Z"), message("2026-12-09T11:30:00Z")],
      "2026-12-10"
    );
    expect(groups.map((g) => [g.day, g.label, g.messages.length])).toEqual([
      ["2026-12-09", "Yesterday", 1],
      ["2026-12-10", "Today", 1],
    ]);
  });

  it("keeps a day's messages together in order", () => {
    const groups = groupThreadByDay(
      [message("2026-12-09T20:00:00Z"), message("2026-12-09T21:00:00Z")],
      "2026-12-10"
    );
    expect(groups).toHaveLength(1);
    expect(groups[0].messages.map((m) => m.id)).toEqual([
      "2026-12-09T20:00:00Z",
      "2026-12-09T21:00:00Z",
    ]);
  });

  it("has nothing to show for an empty thread", () => {
    expect(groupThreadByDay([], "2026-12-10")).toEqual([]);
  });
});

describe("times", () => {
  it("reads a message's time on the kitchen's clock", () => {
    // 03:05 UTC is 4:05pm NZDT.
    expect(messageTime(new Date("2026-12-10T03:05:00Z"))).toBe("4:05pm");
  });

  it("shortens the inbox time by how long ago it was", () => {
    expect(inboxTime(new Date("2026-12-10T03:05:00Z"), "2026-12-10")).toBe("4:05pm");
    expect(inboxTime(new Date("2026-12-09T03:05:00Z"), "2026-12-10")).toBe("Yesterday");
    expect(inboxTime(new Date("2026-12-01T03:05:00Z"), "2026-12-10")).toBe("1 Dec");
    expect(inboxTime(new Date("2025-11-01T03:05:00Z"), "2026-12-10")).toBe("1 Nov 2025");
  });
});
