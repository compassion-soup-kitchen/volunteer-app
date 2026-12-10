import { beforeEach, describe, expect, it, vi } from "vitest";

const notifyPeople = vi.fn();
const sendEmailBatch = vi.fn();

const db = {
  user: { findUnique: vi.fn(), findMany: vi.fn() },
  message: { count: vi.fn(), create: vi.fn(), findMany: vi.fn() },
  conversation: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn(), update: vi.fn() },
  $transaction: vi.fn(),
};

vi.mock("next/server", () => ({ after: (fn: () => unknown) => fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => db }));
vi.mock("@/lib/data/notify", () => ({ notifyPeople: (...a: unknown[]) => notifyPeople(...a) }));
vi.mock("@/lib/email", async (original) => ({
  ...(await original<typeof import("@/lib/email")>()),
  sendEmailBatch: (...a: unknown[]) => sendEmailBatch(...a),
}));

import {
  countUnreadForStaff,
  countUnreadFromKitchen,
  getInbox,
  markReadByStaff,
  markReadByVolunteer,
  sendStaffMessage,
  sendVolunteerMessage,
} from "./messages";

const NOW = new Date("2026-12-10T03:00:00Z");
const at = (iso: string) => new Date(iso);
const aroha = {
  name: "Aroha Williams",
  email: "aroha@example.com",
  role: "VOLUNTEER",
  status: "ACTIVE",
  isOffline: false,
};
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.clearAllMocks();
  db.$transaction.mockImplementation((fn: (tx: typeof db) => unknown) => fn(db));
  db.user.findUnique.mockResolvedValue(aroha);
  db.user.findMany.mockResolvedValue([]);
  db.message.count.mockResolvedValue(0);
  db.conversation.findUnique.mockResolvedValue(null);
  db.conversation.upsert.mockResolvedValue({ id: "c1" });
  db.message.create.mockImplementation(async ({ data }) => ({
    id: "m1",
    body: data.body,
    fromStaff: data.fromStaff,
    createdAt: data.createdAt,
    author: { name: data.fromStaff ? "Amanda Smith" : "Aroha Williams" },
  }));
});

describe("sendVolunteerMessage", () => {
  it("stores the message on the volunteer's side and stamps the conversation", async () => {
    const result = await sendVolunteerMessage("u-aroha", "  Kia ora  ", NOW);

    expect(result).toEqual({
      success: true,
      message: { id: "m1", body: "Kia ora", fromStaff: false, authorName: null, createdAt: NOW },
    });
    const stamp = { lastMessageAt: NOW, lastVolunteerMessageAt: NOW };
    expect(db.conversation.upsert).toHaveBeenCalledWith({
      where: { userId: "u-aroha" },
      create: { userId: "u-aroha", ...stamp },
      update: stamp,
      select: { id: true },
    });
    expect(db.message.create.mock.calls[0][0].data).toEqual({
      conversationId: "c1",
      authorId: "u-aroha",
      fromStaff: false,
      body: "Kia ora",
      createdAt: NOW,
    });
  });

  it("emails the team members who want to hear, each by name", async () => {
    db.user.findMany.mockResolvedValue([
      { name: "Amanda Smith", email: "amanda@example.com", role: "COORDINATOR", emailOnVolunteerMessage: null },
      { name: "Sam Admin", email: "sam@example.com", role: "ADMIN", emailOnVolunteerMessage: null },
      { name: "Scott Admin", email: "scott@example.com", role: "ADMIN", emailOnVolunteerMessage: true },
      { name: "Quiet Coordinator", email: "quiet@example.com", role: "COORDINATOR", emailOnVolunteerMessage: false },
    ]);

    await sendVolunteerMessage("u-aroha", "I have a cold", NOW);
    await flush();

    const emails = sendEmailBatch.mock.calls[0][0];
    expect(emails.map((e: { to: string }) => e.to)).toEqual([
      "amanda@example.com",
      "scott@example.com",
    ]);
    expect(emails[0].subject).toBe("New message from Aroha Williams - Te Pūaroha");
    expect(emails[0].text).toContain("Kia ora Amanda,");
    expect(emails[0].text).toContain("/staff/messages/u-aroha");
  });

  it("doesn't email again while the conversation is already waiting unread", async () => {
    db.conversation.findUnique.mockResolvedValue({
      lastVolunteerMessageAt: at("2026-12-10T02:55:00Z"),
      staffReadAt: at("2026-12-09T00:00:00Z"),
    });
    await sendVolunteerMessage("u-aroha", "And another thing", NOW);
    await flush();
    expect(sendEmailBatch).not.toHaveBeenCalled();
  });

  it("emails again once the team has read the earlier message", async () => {
    db.conversation.findUnique.mockResolvedValue({
      lastVolunteerMessageAt: at("2026-12-10T02:00:00Z"),
      staffReadAt: at("2026-12-10T02:30:00Z"),
    });
    await sendVolunteerMessage("u-aroha", "One more question", NOW);
    await flush();
    expect(sendEmailBatch).toHaveBeenCalledTimes(1);
  });

  it("refuses an empty message before touching the database", async () => {
    expect(await sendVolunteerMessage("u-aroha", "   ", NOW)).toEqual({
      error: "Write a message first.",
    });
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("refuses the kitchen team, who are the other end of the conversation", async () => {
    db.user.findUnique.mockResolvedValue({ ...aroha, role: "COORDINATOR" });
    expect(await sendVolunteerMessage("u-amanda", "Hello", NOW)).toHaveProperty("error");
    expect(db.message.create).not.toHaveBeenCalled();
  });

  it("slows down a burst", async () => {
    db.message.count.mockResolvedValue(10);
    const result = await sendVolunteerMessage("u-aroha", "Hello", NOW);
    expect(result).toHaveProperty("error");
    expect(db.message.count.mock.calls[0][0].where).toEqual({
      authorId: "u-aroha",
      createdAt: { gt: at("2026-12-10T02:59:00Z") },
    });
    expect(db.message.create).not.toHaveBeenCalled();
  });

  it("counts and stores in one serializable transaction, so racing sends can't all slip in", async () => {
    await sendVolunteerMessage("u-aroha", "Hello", NOW);
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.$transaction.mock.calls[0][1]).toEqual({ isolationLevel: "Serializable" });
  });

  it("runs a send that lost a race again, against what the winner wrote", async () => {
    db.$transaction.mockRejectedValueOnce(Object.assign(new Error("conflict"), { code: "P2034" }));
    const result = await sendVolunteerMessage("u-aroha", "Hello", NOW);
    expect(result).toHaveProperty("success", true);
    expect(db.$transaction).toHaveBeenCalledTimes(2);
    expect(db.message.create).toHaveBeenCalledTimes(1);
  });

  it("treats a send that keeps losing races as a burst", async () => {
    const conflict = Object.assign(new Error("conflict"), { code: "P2034" });
    db.$transaction.mockRejectedValueOnce(conflict).mockRejectedValueOnce(conflict);
    const result = await sendVolunteerMessage("u-aroha", "Hello", NOW);
    expect(result).toEqual({
      error: "That's a lot of messages at once - give it a minute, then try again.",
    });
    expect(db.$transaction).toHaveBeenCalledTimes(2);
    expect(sendEmailBatch).not.toHaveBeenCalled();
  });

  it("doesn't hide a real failure behind the burst wording", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    db.$transaction.mockRejectedValueOnce(new Error("connection lost"));
    const result = await sendVolunteerMessage("u-aroha", "Hello", NOW);
    expect(result).toEqual({ error: "Something went wrong. Please try again." });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    quiet.mockRestore();
  });
});

describe("sendStaffMessage", () => {
  it("stores the reply on the team's side and tells the volunteer", async () => {
    db.user.findUnique
      .mockResolvedValueOnce(aroha) // the recipient
      .mockResolvedValueOnce({ name: "Amanda Smith" }); // the author

    const result = await sendStaffMessage("u-amanda", "u-aroha", "Hemi can cover Friday.", NOW);
    await flush();

    expect(result).toEqual({
      success: true,
      message: {
        id: "m1",
        body: "Hemi can cover Friday.",
        fromStaff: true,
        authorName: "Amanda Smith",
        createdAt: NOW,
      },
    });
    const stamp = { lastMessageAt: NOW, lastStaffMessageAt: NOW };
    expect(db.conversation.upsert.mock.calls[0][0].update).toEqual(stamp);

    const [notice] = notifyPeople.mock.calls[0][0];
    expect(notice.userId).toBe("u-aroha");
    expect(notice.push).toEqual({
      title: "Amanda from the kitchen team",
      body: "Hemi can cover Friday.",
      data: { url: "/messages" },
    });
    expect(notice.email({ firstName: "Aroha" }).content.cta.url).toMatch(/\/messages$/);
  });

  it("won't write to someone a message could never reach", async () => {
    db.user.findUnique
      .mockResolvedValueOnce({ ...aroha, isOffline: true })
      .mockResolvedValueOnce({ name: "Amanda Smith" });
    const result = await sendStaffMessage("u-amanda", "u-david", "Kia ora", NOW);
    expect(result).toHaveProperty("error");
    expect(db.message.create).not.toHaveBeenCalled();
    expect(notifyPeople).not.toHaveBeenCalled();
  });
});

describe("read marks", () => {
  it("moves the team's mark up to what was shown", async () => {
    db.conversation.findUnique.mockResolvedValue({ id: "c1", staffReadAt: null });
    await markReadByStaff("u-aroha", at("2026-12-10T02:00:00Z"), NOW);
    expect(db.conversation.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { staffReadAt: at("2026-12-10T02:00:00Z") },
    });
  });

  it("never moves a mark backwards, or writes when nothing changes", async () => {
    db.conversation.findUnique.mockResolvedValue({
      id: "c1",
      volunteerReadAt: at("2026-12-10T02:30:00Z"),
    });
    await markReadByVolunteer("u-aroha", at("2026-12-10T02:00:00Z"), NOW);
    expect(db.conversation.update).not.toHaveBeenCalled();
  });

  it("does nothing for someone with no conversation", async () => {
    await markReadByVolunteer("u-new", NOW, NOW);
    expect(db.conversation.update).not.toHaveBeenCalled();
  });
});

describe("the inbox", () => {
  const row = (over: Record<string, unknown>) => ({
    lastMessageAt: at("2026-12-10T02:00:00Z"),
    lastVolunteerMessageAt: at("2026-12-10T02:00:00Z"),
    lastStaffMessageAt: null,
    staffReadAt: null,
    user: { id: "u-aroha", name: "Aroha Williams", email: "aroha@example.com" },
    messages: [{ body: "Kia ora,\nI have a cold", fromStaff: false }],
    ...over,
  });

  it("describes each conversation by its latest message and what it needs", async () => {
    db.conversation.findMany.mockResolvedValue([
      row({}),
      row({
        user: { id: "u-hemi", name: null, email: "hemi@example.com" },
        lastStaffMessageAt: at("2026-12-10T02:30:00Z"),
        staffReadAt: at("2026-12-10T02:30:00Z"),
        messages: [{ body: "See you then", fromStaff: true }],
      }),
      row({ user: { id: "u-empty", name: "Empty", email: null }, messages: [] }),
    ]);

    expect(await getInbox()).toEqual([
      {
        userId: "u-aroha",
        name: "Aroha Williams",
        preview: "Kia ora, I have a cold",
        lastFromStaff: false,
        lastMessageAt: at("2026-12-10T02:00:00Z"),
        unread: true,
        awaitingReply: true,
      },
      {
        userId: "u-hemi",
        name: "hemi@example.com",
        preview: "See you then",
        lastFromStaff: true,
        lastMessageAt: at("2026-12-10T02:00:00Z"),
        unread: false,
        awaitingReply: false,
      },
    ]);
  });

  it("counts the conversations nobody on the team has opened", async () => {
    db.conversation.findMany.mockResolvedValue([
      { lastVolunteerMessageAt: at("2026-12-10T02:00:00Z"), staffReadAt: null },
      { lastVolunteerMessageAt: at("2026-12-10T02:00:00Z"), staffReadAt: at("2026-12-10T02:00:00Z") },
      { lastVolunteerMessageAt: at("2026-12-10T02:00:00Z"), staffReadAt: at("2026-12-10T01:00:00Z") },
    ]);
    expect(await countUnreadForStaff()).toBe(2);
  });
});

describe("countUnreadFromKitchen", () => {
  const earlier = new Date(NOW.getTime() - 60_000);

  it("counts the team's messages since the volunteer last read the thread", async () => {
    db.conversation.findUnique.mockResolvedValue({
      id: "c1",
      lastStaffMessageAt: NOW,
      volunteerReadAt: earlier,
    });
    db.message.count.mockResolvedValue(2);

    expect(await countUnreadFromKitchen("u-aroha")).toBe(2);
    expect(db.message.count).toHaveBeenCalledWith({
      where: { conversationId: "c1", fromStaff: true, createdAt: { gt: earlier } },
    });
  });

  it("counts every message from the team when the thread has never been opened", async () => {
    db.conversation.findUnique.mockResolvedValue({
      id: "c1",
      lastStaffMessageAt: NOW,
      volunteerReadAt: null,
    });
    db.message.count.mockResolvedValue(3);

    expect(await countUnreadFromKitchen("u-aroha")).toBe(3);
    expect(db.message.count).toHaveBeenCalledWith({
      where: { conversationId: "c1", fromStaff: true },
    });
  });

  it("is zero, without counting, when there is nothing new or no conversation", async () => {
    expect(await countUnreadFromKitchen("u-aroha")).toBe(0);

    db.conversation.findUnique.mockResolvedValue({
      id: "c1",
      lastStaffMessageAt: earlier,
      volunteerReadAt: NOW,
    });
    expect(await countUnreadFromKitchen("u-aroha")).toBe(0);
    expect(db.message.count).not.toHaveBeenCalled();
  });
});
