import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const input = {
  to: "aroha@example.com",
  subject: "Kia ora",
  html: "<p>Kia ora</p>",
  text: "Kia ora",
};

/**
 * The module keeps a "warned once" flag, so each test re-imports a fresh
 * copy after resetting modules and stubbing the env it needs.
 */
async function loadEmail() {
  return import("@/lib/email");
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sendEmail", () => {
  it("skips gracefully and warns only once when email is unconfigured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { sendEmail } = await loadEmail();
    expect(await sendEmail(input)).toEqual({ ok: false, skipped: true });
    expect(await sendEmail(input)).toEqual({ ok: false, skipped: true });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("posts to Resend with the API key and payload", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_123");
    vi.stubEnv("EMAIL_FROM", "Te Pūaroha <noreply@example.org>");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: "email_1" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { sendEmail } = await loadEmail();
    const result = await sendEmail(input);

    expect(result).toEqual({ ok: true, id: "email_1" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer re_test_123"
    );
    expect(JSON.parse(init.body as string)).toEqual({
      from: "Te Pūaroha <noreply@example.org>",
      to: ["aroha@example.com"],
      subject: "Kia ora",
      html: "<p>Kia ora</p>",
      text: "Kia ora",
    });
  });

  it("returns ok: false without throwing when Resend rejects", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_123");
    vi.stubEnv("EMAIL_FROM", "Te Pūaroha <noreply@example.org>");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        text: async () => "invalid from address",
      })
    );

    const { sendEmail } = await loadEmail();
    await expect(sendEmail(input)).resolves.toEqual({
      ok: false,
      skipped: false,
    });
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("returns ok: false without throwing when the network fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_123");
    vi.stubEnv("EMAIL_FROM", "Te Pūaroha <noreply@example.org>");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("boom")));

    const { sendEmail } = await loadEmail();
    await expect(sendEmail(input)).resolves.toEqual({
      ok: false,
      skipped: false,
    });
    expect(error).toHaveBeenCalledTimes(1);
  });
});

describe("sendEmailBatch", () => {
  const second = { ...input, to: "hemi@example.com" };

  it("sends several emails in one request to the batch endpoint", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "Te Pūaroha <noreply@example.org>");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
    vi.stubGlobal("fetch", fetchMock);

    const { sendEmailBatch } = await loadEmail();
    expect(await sendEmailBatch([input, second])).toBe(2);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails/batch");
    const body = JSON.parse(init.body);
    expect(body.map((e: { to: string[] }) => e.to)).toEqual([
      ["aroha@example.com"],
      ["hemi@example.com"],
    ]);
    expect(body[0].from).toBe("Te Pūaroha <noreply@example.org>");
  });

  it("splits more than a hundred emails across requests", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "Te Pūaroha <noreply@example.org>");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
    vi.stubGlobal("fetch", fetchMock);

    const { sendEmailBatch } = await loadEmail();
    const many = Array.from({ length: 150 }, (_, i) => ({ ...input, to: `v${i}@example.com` }));
    expect(await sendEmailBatch(many)).toBe(150);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toHaveLength(50);
  });

  it("sends a single email the ordinary way", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "Te Pūaroha <noreply@example.org>");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: "e1" }) });
    vi.stubGlobal("fetch", fetchMock);

    const { sendEmailBatch } = await loadEmail();
    expect(await sendEmailBatch([input])).toBe(1);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.resend.com/emails");
  });

  it("counts nothing, and never throws, when Resend refuses or email is off", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("EMAIL_FROM", "Te Pūaroha <noreply@example.org>");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 429, text: async () => "slow down" })
    );
    let { sendEmailBatch } = await loadEmail();
    expect(await sendEmailBatch([input, second])).toBe(0);

    vi.resetModules();
    vi.stubEnv("RESEND_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    ({ sendEmailBatch } = await loadEmail());
    expect(await sendEmailBatch([input, second])).toBe(0);
    expect(await sendEmailBatch([])).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("buildBrandedEmailHtml", () => {
  it("renders heading, paragraphs, and CTA with escaped content", async () => {
    const { buildBrandedEmailHtml } = await loadEmail();
    const html = buildBrandedEmailHtml({
      preview: "A wee preview",
      heading: "Reset <your> password",
      paragraphs: ["Kia ora Aroha & whānau,"],
      cta: { label: "Choose a new password", url: "https://x.nz/reset?token=abc" },
      footerNote: "You can safely ignore this email.",
    });

    expect(html).toContain("Reset &lt;your&gt; password");
    expect(html).toContain("Kia ora Aroha &amp; whānau,");
    expect(html).toContain('href="https://x.nz/reset?token=abc"');
    expect(html).toContain("Choose a new password");
    expect(html).toContain("A wee preview");
    expect(html).toContain("You can safely ignore this email.");
    expect(html).toContain("Te Pūaroha");
    expect(html).not.toContain("<your>");
  });
});

describe("buildBrandedEmailText", () => {
  it("renders a plain-text version with the CTA link", async () => {
    const { buildBrandedEmailText } = await loadEmail();
    const text = buildBrandedEmailText({
      heading: "Reset your password",
      paragraphs: ["Kia ora,", "Tap the link below."],
      cta: { label: "Choose a new password", url: "https://x.nz/reset?token=abc" },
    });

    expect(text).toContain("Reset your password");
    expect(text).toContain("Kia ora,");
    expect(text).toContain("Choose a new password: https://x.nz/reset?token=abc");
    expect(text).toContain("Aroha nui,");
  });
});
