import { describe, expect, it } from "vitest";

import {
  applicationDecisionEmail,
  applicationReceivedEmail,
  messageFromKitchenEmail,
  messageFromVolunteerEmail,
  passwordChangedEmail,
  passwordResetEmail,
  shiftReminderEmail,
  verificationEmail,
} from "./email-templates";

const BASE = "https://app.example.org";

describe("verificationEmail", () => {
  it("carries the verify link and a personal greeting", () => {
    const { subject, content } = verificationEmail(
      "Aroha",
      `${BASE}/verify-email?token=t1`,
    );
    expect(subject).toMatch(/confirm your email/i);
    expect(content.cta?.url).toBe(`${BASE}/verify-email?token=t1`);
    expect(content.paragraphs[0]).toBe("Kia ora Aroha,");
  });

  it("falls back to a plain greeting without a name", () => {
    const { content } = verificationEmail(null, `${BASE}/verify-email?token=t1`);
    expect(content.paragraphs[0]).toBe("Kia ora,");
  });
});

describe("passwordResetEmail", () => {
  it("carries the reset link", () => {
    const { subject, content } = passwordResetEmail(
      "Aroha",
      `${BASE}/reset-password?token=t2`,
    );
    expect(subject).toMatch(/password/i);
    expect(content.cta?.url).toBe(`${BASE}/reset-password?token=t2`);
  });
});

describe("passwordChangedEmail", () => {
  it("carries the recovery link and a personal greeting", () => {
    const { subject, content } = passwordChangedEmail(
      "Aroha",
      `${BASE}/forgot-password`,
    );
    expect(subject).toMatch(/password was changed/i);
    expect(content.cta?.url).toBe(`${BASE}/forgot-password`);
    expect(content.paragraphs[0]).toBe("Kia ora Aroha,");
  });

  it("falls back to a plain greeting without a name", () => {
    const { content } = passwordChangedEmail(null, `${BASE}/forgot-password`);
    expect(content.paragraphs[0]).toBe("Kia ora,");
  });

  it("tells someone who didn't do this what to do about it", () => {
    const { content } = passwordChangedEmail("Aroha", `${BASE}/forgot-password`);
    expect(content.paragraphs.join(" ")).toMatch(/if it wasn't you/i);
  });
});

describe("applicationReceivedEmail", () => {
  it("links back to the application page", () => {
    const { subject, content } = applicationReceivedEmail(
      "Aroha Williams",
      `${BASE}/application`,
    );
    expect(subject).toMatch(/application has arrived/i);
    expect(content.cta?.url).toBe(`${BASE}/application`);
    expect(content.paragraphs[0]).toBe("Kia ora Aroha Williams,");
  });
});

describe("applicationDecisionEmail", () => {
  it("sends approved volunteers to their dashboard", () => {
    const { subject, content } = applicationDecisionEmail(
      "Aroha",
      "APPROVED",
      BASE,
    );
    expect(subject).toMatch(/approved/i);
    expect(content.cta?.url).toBe(`${BASE}/dashboard`);
  });

  it("sends info requests back to the application page", () => {
    const { subject, content } = applicationDecisionEmail(
      "Aroha",
      "INFO_REQUESTED",
      BASE,
    );
    expect(subject).toMatch(/more details/i);
    expect(content.cta?.url).toBe(`${BASE}/application`);
  });

  it("declines gently, with no call to action", () => {
    const { subject, content } = applicationDecisionEmail(
      "Aroha",
      "DECLINED",
      BASE,
    );
    expect(subject).toMatch(/update on your volunteer application/i);
    expect(content.cta).toBeUndefined();
  });

  it("greets by first name when known", () => {
    expect(
      applicationDecisionEmail("Aroha", "APPROVED", BASE).content.paragraphs[0],
    ).toBe("Kia ora Aroha,");
    expect(
      applicationDecisionEmail(null, "APPROVED", BASE).content.paragraphs[0],
    ).toBe("Kia ora,");
  });
});

describe("shiftReminderEmail", () => {
  it("names the day and the shift, and links to their shifts", () => {
    const { subject, content } = shiftReminderEmail(
      "Aroha",
      "Friday, 11 December",
      ["Breakfast, 6:30am – 9am"],
      `${BASE}/shifts`,
    );
    expect(subject).toMatch(/your shift is tomorrow/i);
    expect(content.paragraphs[0]).toBe("Kia ora Aroha,");
    expect(content.paragraphs).toContain("Breakfast, 6:30am – 9am");
    expect(content.paragraphs.join(" ")).toContain("Friday, 11 December");
    expect(content.cta?.url).toBe(`${BASE}/shifts`);
  });

  it("lists every shift when there is more than one", () => {
    const { subject, content } = shiftReminderEmail(
      null,
      "Friday, 11 December",
      ["Breakfast, 6:30am – 9am", "Dinner, 4pm – 7pm"],
      `${BASE}/shifts`,
    );
    expect(subject).toMatch(/your 2 shifts tomorrow/i);
    expect(content.paragraphs[0]).toBe("Kia ora,");
    expect(content.paragraphs).toEqual(
      expect.arrayContaining(["Breakfast, 6:30am – 9am", "Dinner, 4pm – 7pm"]),
    );
  });
});

describe("message emails", () => {
  it("quotes the kitchen's message to the volunteer and sends them to reply in the app", () => {
    const { content } = messageFromKitchenEmail(
      "Aroha",
      "Amanda from the kitchen team",
      "Hemi can cover Friday.",
      `${BASE}/messages`,
    );
    expect(content.paragraphs).toContain("Amanda from the kitchen team wrote:");
    expect(content.paragraphs).toContain('"Hemi can cover Friday."');
    expect(content.cta?.url).toBe(`${BASE}/messages`);
  });

  it("tells the team who wrote in and links straight to the conversation", () => {
    const { subject, content } = messageFromVolunteerEmail(
      "Amanda",
      "Aroha Williams",
      "I've come down with a cold.",
      `${BASE}/staff/messages/u1`,
    );
    expect(subject).toBe("New message from Aroha Williams - Te Pūaroha");
    expect(content.paragraphs[0]).toBe("Kia ora Amanda,");
    expect(content.cta?.url).toBe(`${BASE}/staff/messages/u1`);
  });

  it("quotes only the start of a very long message", () => {
    const { content } = messageFromVolunteerEmail(
      null,
      "Aroha Williams",
      "a".repeat(5000),
      `${BASE}/staff/messages/u1`,
    );
    const quoted = content.paragraphs.find((p) => p.startsWith('"a'));
    expect(quoted!.length).toBeLessThan(700);
    expect(quoted!.endsWith('…"')).toBe(true);
  });
});
