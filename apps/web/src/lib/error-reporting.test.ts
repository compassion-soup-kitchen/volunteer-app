import { describe, expect, it } from "vitest";
import {
  WITHHELD_MESSAGE,
  createReportBudget,
  errorCode,
  logLabel,
  maskPath,
  parseErrorReportingConfig,
  scrubErrorProperties,
  scrubMessage,
} from "./error-reporting";

describe("parseErrorReportingConfig", () => {
  const host = "https://eu.i.posthog.com";

  it("is off unless both the token and the host are set", () => {
    expect(parseErrorReportingConfig(undefined, undefined)).toBeNull();
    expect(parseErrorReportingConfig("", "")).toBeNull();
    expect(parseErrorReportingConfig("phc_abc", "")).toBeNull();
    expect(parseErrorReportingConfig("", host)).toBeNull();
  });

  it("takes a project token and an https host, down to its origin", () => {
    expect(parseErrorReportingConfig(" phc_abc123 ", `${host}/`)).toEqual({
      token: "phc_abc123",
      host,
    });
  });

  it("refuses a personal API key, and a host that isn't https", () => {
    expect(parseErrorReportingConfig("phx_secret", host)).toBeNull();
    expect(parseErrorReportingConfig("phc_abc", "http://eu.i.posthog.com")).toBeNull();
    expect(parseErrorReportingConfig("phc_abc", "eu.i.posthog.com")).toBeNull();
  });
});

describe("scrubMessage", () => {
  it.each([
    "Cannot read properties of undefined (reading 'map')",
    "undefined is not an object (evaluating 'shift.area.name')",
    "a.toSorted is not a function",
    "Failed to fetch",
    "Invalid time value",
  ])("keeps a message that only describes code: %s", (message) => {
    expect(scrubMessage(message)).toBe(message);
  });

  it.each([
    "Invalid `prisma.user.create()` invocation:\n{ data: { name: \"Aroha Ngata\" } }",
    "Unexpected token 'A', \"Aroha Ngata\" is not valid JSON",
    "No volunteer called aroha@example.org",
    "Cannot read properties of undefined (reading 'cm4x8k2p90001')",
    "Failed to fetch https://example.org/reset-password?token=abc",
    "Cannot read properties of undefined (reading 'map')\naroha@example.org",
  ])("withholds one that could quote data: %s", (message) => {
    expect(scrubMessage(message)).toBe(WITHHELD_MESSAGE);
  });

  it("keeps a React error's number and drops the page text in its link", () => {
    expect(
      scrubMessage("Minified React error #418; visit https://react.dev/errors/418?args[]=Aroha"),
    ).toBe("Minified React error #418");
  });

  it("withholds anything that isn't text", () => {
    expect(scrubMessage({ email: "aroha@example.org" })).toBe(WITHHELD_MESSAGE);
  });
});

describe("maskPath", () => {
  it("keeps route names and masks everything else", () => {
    expect(maskPath("/staff/shifts/repeating")).toBe("/staff/shifts/repeating");
    expect(maskPath("/staff/volunteers/cm4x8k2p90001/edit")).toBe("/staff/volunteers/[id]/edit");
    expect(maskPath("/u/aroha@example.org")).toBe("/u/[id]");
    expect(maskPath("/")).toBe("/");
  });
});

describe("errorCode", () => {
  it("reads a machine code and nothing else", () => {
    expect(errorCode(Object.assign(new Error("x"), { code: "P2002" }))).toBe("P2002");
    expect(errorCode(Object.assign(new Error("x"), { code: "aroha@example.org" }))).toBeUndefined();
    expect(errorCode(new Error("x"))).toBeUndefined();
    expect(errorCode(null)).toBeUndefined();
  });
});

describe("logLabel", () => {
  it("keeps the label an error is logged under", () => {
    expect(logLabel(["[background-jobs] shift reminders failed:", new Error("x")])).toBe(
      "[background-jobs] shift reminders failed",
    );
  });

  it("drops a label with an address or an id in it, and a missing one", () => {
    expect(logLabel(["Could not email aroha@example.org:", new Error("x")])).toBeUndefined();
    expect(logLabel(["Shift cm4x8k2p90001 failed:", new Error("x")])).toBeUndefined();
    expect(logLabel([new Error("x")])).toBeUndefined();
  });
});

describe("scrubErrorProperties", () => {
  const report = scrubErrorProperties({
    token: "phc_abc",
    distinct_id: "0193f0a2-7c1e-7000-8000-000000000000",
    runtime: "browser",
    route: "/staff/volunteers/[id]",
    $browser: "Mobile Safari",
    $browser_version: 19.2,
    $current_url: "https://volunteer.example.org/reset-password?token=SECRET",
    $referrer: "https://volunteer.example.org/staff/volunteers/cm4x8k2p90001",
    $raw_user_agent: "Mozilla/5.0",
    $ip: "203.0.113.7",
    $set: { email: "aroha@example.org" },
    $process_person_profile: true,
    $exception_steps: [{ message: "clicked Aroha Ngata" }],
    $exception_list: [
      {
        type: "PrismaClientValidationError",
        value: "Invalid invocation: { email: \"aroha@example.org\" }",
        mechanism: { type: "generic", handled: true, data: { note: "Aroha" } },
        stacktrace: {
          type: "raw",
          frames: [
            {
              platform: "node:javascript",
              filename: "apps/web/.next/server/chunks/[root]_12.js",
              function: "Object.create",
              lineno: 12,
              colno: 3,
              in_app: true,
              context_line: "const name = 'Aroha Ngata'",
              vars: { email: "aroha@example.org" },
            },
            {
              platform: "web:javascript",
              filename: "https://volunteer.example.org/reset-password?token=SECRET",
              function: "Aroha Ngata aroha@example.org",
            },
            {
              platform: "web:javascript",
              filename: "https://volunteer.example.org/_next/static/chunks/a1.js?dpl=1",
              function: "onClick",
            },
          ],
        },
      },
    ],
  });
  const sent = JSON.stringify(report);

  it("carries nothing about a person, a link or a device's address", () => {
    expect(sent).not.toMatch(/aroha|ngata|SECRET|cm4x8k2p90001|203\.0\.113|Mozilla/i);
  });

  it("sends only the properties on the list", () => {
    expect(Object.keys(report).sort()).toEqual([
      "$browser",
      "$browser_version",
      "$exception_list",
      "$geoip_disable",
      "$process_person_profile",
      "distinct_id",
      "route",
      "runtime",
      "token",
    ]);
  });

  it("never asks for a person profile or a location", () => {
    expect(report.$process_person_profile).toBe(false);
    expect(report.$geoip_disable).toBe(true);
  });

  it("still says what broke and where", () => {
    const [exception] = report.$exception_list as {
      type: string;
      value: string;
      stacktrace: { frames: Record<string, unknown>[] };
    }[];
    expect(exception.type).toBe("PrismaClientValidationError");
    expect(exception.value).toBe(WITHHELD_MESSAGE);
    expect(exception.stacktrace.frames.map((frame) => frame.filename)).toEqual([
      "apps/web/.next/server/chunks/[root]_12.js",
      "(page)",
      "https://volunteer.example.org/_next/static/chunks/a1.js",
    ]);
    expect(exception.stacktrace.frames[0]).toMatchObject({ lineno: 12, colno: 3, in_app: true });
  });

  it("copes with a report that has no exception in it", () => {
    expect(scrubErrorProperties({}).$exception_list).toEqual([]);
  });
});

describe("createReportBudget", () => {
  it("stops at the limit and starts again in the next window", () => {
    let now = 0;
    const budget = createReportBudget(2, 1000, () => now);
    expect([budget.take(), budget.take(), budget.take()]).toEqual([true, true, false]);
    now = 1000;
    expect(budget.take()).toBe(true);
  });
});
