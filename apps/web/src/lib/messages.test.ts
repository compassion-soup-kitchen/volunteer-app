import { describe, expect, it } from "vitest";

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
  MESSAGE_MAX_LENGTH,
  messagePreview,
  staffAuthorLabel,
} from "./messages";

const at = (iso: string) => new Date(iso);
const volunteer = { role: "VOLUNTEER", status: "ACTIVE", isOffline: false } as const;

describe("hasKitchenConversation", () => {
  it("is for everyone on the volunteer side, applicants included", () => {
    expect(hasKitchenConversation(volunteer)).toBe(true);
    expect(hasKitchenConversation({ ...volunteer, role: "PUBLIC" })).toBe(true);
  });

  it("isn't for the kitchen team - they are the other end of it", () => {
    expect(hasKitchenConversation({ ...volunteer, role: "COORDINATOR" })).toBe(false);
    expect(hasKitchenConversation({ ...volunteer, role: "ADMIN" })).toBe(false);
  });

  it("isn't for anyone who could never read a reply", () => {
    expect(hasKitchenConversation({ ...volunteer, isOffline: true })).toBe(false);
    expect(hasKitchenConversation({ ...volunteer, status: "ARCHIVED" })).toBe(false);
  });
});

describe("cannotMessageReason", () => {
  it("is null exactly when there is a conversation to have", () => {
    expect(cannotMessageReason(volunteer)).toBeNull();
    for (const person of [
      { ...volunteer, role: "ADMIN" as const },
      { ...volunteer, isOffline: true },
      { ...volunteer, status: "ARCHIVED" },
    ]) {
      expect(hasKitchenConversation(person)).toBe(false);
      expect(cannotMessageReason(person)).toEqual(expect.any(String));
    }
  });
});

describe("cleanMessageBody", () => {
  it("trims the ends and keeps the paragraphs", () => {
    expect(cleanMessageBody("  Kia ora\r\n\r\nSee you Friday \n")).toEqual({
      body: "Kia ora\n\nSee you Friday",
    });
  });

  it("refuses nothing at all", () => {
    expect(cleanMessageBody("   \n ")).toEqual({ error: "Write a message first." });
    expect(cleanMessageBody(undefined)).toEqual({ error: "Write a message first." });
    expect(cleanMessageBody({ body: "x" })).toEqual({ error: "Write a message first." });
  });

  it("allows a message right at the limit and refuses one over it", () => {
    expect(cleanMessageBody("a".repeat(MESSAGE_MAX_LENGTH))).toHaveProperty("body");
    expect(cleanMessageBody("a".repeat(MESSAGE_MAX_LENGTH + 1))).toHaveProperty("error");
  });
});

describe("read state", () => {
  it("is unread by the team until someone opens the volunteer's latest message", () => {
    const wrote = at("2026-12-10T03:00:00Z");
    expect(isUnreadByStaff({ lastVolunteerMessageAt: null, staffReadAt: null })).toBe(false);
    expect(isUnreadByStaff({ lastVolunteerMessageAt: wrote, staffReadAt: null })).toBe(true);
    expect(
      isUnreadByStaff({ lastVolunteerMessageAt: wrote, staffReadAt: at("2026-12-10T02:00:00Z") })
    ).toBe(true);
    expect(isUnreadByStaff({ lastVolunteerMessageAt: wrote, staffReadAt: wrote })).toBe(false);
  });

  it("is unread by the volunteer until they open the team's latest message", () => {
    const replied = at("2026-12-10T04:00:00Z");
    expect(isUnreadByVolunteer({ lastStaffMessageAt: null, volunteerReadAt: null })).toBe(false);
    expect(isUnreadByVolunteer({ lastStaffMessageAt: replied, volunteerReadAt: null })).toBe(true);
    expect(isUnreadByVolunteer({ lastStaffMessageAt: replied, volunteerReadAt: replied })).toBe(
      false
    );
  });

  it("is awaiting a reply while the volunteer spoke last, read or not", () => {
    const wrote = at("2026-12-10T03:00:00Z");
    expect(isAwaitingReply({ lastVolunteerMessageAt: null, lastStaffMessageAt: wrote })).toBe(false);
    expect(isAwaitingReply({ lastVolunteerMessageAt: wrote, lastStaffMessageAt: null })).toBe(true);
    expect(
      isAwaitingReply({
        lastVolunteerMessageAt: wrote,
        lastStaffMessageAt: at("2026-12-10T03:30:00Z"),
      })
    ).toBe(false);
    expect(
      isAwaitingReply({
        lastVolunteerMessageAt: at("2026-12-10T04:00:00Z"),
        lastStaffMessageAt: at("2026-12-10T03:30:00Z"),
      })
    ).toBe(true);
  });
});

describe("advanceReadMark", () => {
  const now = at("2026-12-10T05:00:00Z");

  it("moves forward to what the reader was shown", () => {
    expect(advanceReadMark(null, at("2026-12-10T04:00:00Z"), now)).toEqual(
      at("2026-12-10T04:00:00Z")
    );
  });

  it("never moves backwards", () => {
    expect(
      advanceReadMark(at("2026-12-10T04:30:00Z"), at("2026-12-10T04:00:00Z"), now)
    ).toEqual(at("2026-12-10T04:30:00Z"));
  });

  // A client that reports a time in the future must not mark as read the
  // messages that arrive between now and then.
  it("can't run ahead of the clock", () => {
    expect(advanceReadMark(null, at("2027-01-01T00:00:00Z"), now)).toEqual(now);
  });
});

describe("emailsStaffAboutMessages", () => {
  it("defaults by role: coordinators yes, admins no", () => {
    expect(emailsStaffAboutMessages({ role: "COORDINATOR", emailOnVolunteerMessage: null })).toBe(
      true
    );
    expect(emailsStaffAboutMessages({ role: "ADMIN", emailOnVolunteerMessage: null })).toBe(false);
  });

  it("lets each person's own choice win", () => {
    expect(emailsStaffAboutMessages({ role: "COORDINATOR", emailOnVolunteerMessage: false })).toBe(
      false
    );
    expect(emailsStaffAboutMessages({ role: "ADMIN", emailOnVolunteerMessage: true })).toBe(true);
  });

  it("never emails someone who has left the team, whatever their old setting", () => {
    expect(emailsStaffAboutMessages({ role: "VOLUNTEER", emailOnVolunteerMessage: true })).toBe(
      false
    );
  });
});

describe("wording", () => {
  it("previews a message on one line", () => {
    expect(messagePreview("Kia ora,\n\n  I'm   running late")).toBe("Kia ora, I'm running late");
    const long = messagePreview("a".repeat(300), 50);
    expect(long).toHaveLength(50);
    expect(long.endsWith("…")).toBe(true);
  });

  it("takes a first name", () => {
    expect(firstNameOf("  Amanda Smith ")).toBe("Amanda");
    expect(firstNameOf("")).toBeNull();
    expect(firstNameOf(null)).toBeNull();
  });

  it("signs a reply with a person, or the team once they're gone", () => {
    expect(staffAuthorLabel("Amanda Smith")).toBe("Amanda from the kitchen team");
    expect(staffAuthorLabel(null)).toBe("The kitchen team");
  });
});
