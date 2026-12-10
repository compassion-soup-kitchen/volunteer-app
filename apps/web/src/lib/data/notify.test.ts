import { beforeEach, describe, expect, it, vi } from "vitest";

const sendPushToUsers = vi.fn();
const sendEmailBatch = vi.fn();
vi.mock("@/lib/db", () => ({ getDb: () => ({}) }));
vi.mock("@/lib/push", () => ({ sendPushToUsers: (...a: unknown[]) => sendPushToUsers(...a) }));
vi.mock("@/lib/email", async (original) => ({
  ...(await original<typeof import("@/lib/email")>()),
  sendEmailBatch: (...a: unknown[]) => sendEmailBatch(...a),
}));

import { notifyPeople, type Notice } from "./notify";

const db = { user: { findMany: vi.fn() } };

const notice = (userId: string): Notice => ({
  userId,
  push: { title: `Push for ${userId}`, body: "Body" },
  email: ({ firstName }) => ({
    subject: `Email for ${userId}`,
    content: { heading: "Heading", paragraphs: [`Kia ora ${firstName},`] },
  }),
});

const person = (id: string, name: string, email: string | null, devices: number) => ({
  id,
  name,
  email,
  _count: { pushTokens: devices },
});

beforeEach(() => {
  vi.clearAllMocks();
  sendPushToUsers.mockResolvedValue(1);
  sendEmailBatch.mockImplementation(async (emails: unknown[]) => emails.length);
});

describe("notifyPeople", () => {
  it("pushes to people with the app and emails the rest, never both", async () => {
    db.user.findMany.mockResolvedValue([
      person("aroha", "Aroha Williams", "aroha@example.com", 1),
      person("hemi", "Hemi Parata", "hemi@example.com", 0),
      person("david", "David Offline", null, 0),
    ]);

    const outcome = await notifyPeople(
      [notice("aroha"), notice("hemi"), notice("david"), notice("gone")],
      db as never
    );

    expect(outcome).toEqual({ pushed: 1, pushFailed: 0, emailed: 1, unreachable: 2 });
    expect(sendPushToUsers).toHaveBeenCalledTimes(1);
    expect(sendPushToUsers).toHaveBeenCalledWith(["aroha"], { title: "Push for aroha", body: "Body" });

    const emails = sendEmailBatch.mock.calls[0][0];
    expect(emails).toHaveLength(1);
    expect(emails[0].to).toBe("hemi@example.com");
    expect(emails[0].subject).toBe("Email for hemi");
    expect(emails[0].text).toContain("Kia ora Hemi,");
  });

  it("only looks up active accounts", async () => {
    db.user.findMany.mockResolvedValue([]);
    await notifyPeople([notice("aroha")], db as never);
    expect(db.user.findMany.mock.calls[0][0].where).toEqual({
      id: { in: ["aroha"] },
      status: "ACTIVE",
    });
  });

  it("gives up quietly if the lookup fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db.user.findMany.mockRejectedValue(new Error("db down"));
    await expect(notifyPeople([notice("aroha")], db as never)).resolves.toEqual({
      pushed: 0,
      pushFailed: 0,
      emailed: 0,
      unreachable: 0,
    });
    expect(sendPushToUsers).not.toHaveBeenCalled();
  });

  it("counts a push no device accepted as failed, not as sent", async () => {
    db.user.findMany.mockResolvedValue([
      person("aroha", "Aroha Williams", "aroha@example.com", 1),
      person("mere", "Mere Tane", "mere@example.com", 2),
    ]);
    sendPushToUsers.mockResolvedValueOnce(0).mockResolvedValueOnce(2);

    const outcome = await notifyPeople([notice("aroha"), notice("mere")], db as never);

    expect(outcome).toEqual({ pushed: 1, pushFailed: 1, emailed: 0, unreachable: 0 });
  });
});
