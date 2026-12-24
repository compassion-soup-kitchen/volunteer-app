// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const captureException = vi.fn();
const PostHog = vi.fn(function () {
  return { captureException };
});
vi.mock("posthog-node", () => ({ PostHog }));

const originalConsoleError = console.error;
const context = {
  routePath: "/staff/volunteers/[userId]",
  routeType: "render",
  routerKind: "App Router",
  renderSource: "react-server-components",
  revalidateReason: undefined,
} as const;
const request = {
  path: "/staff/volunteers/cm4x8k2p90001?token=SECRET",
  method: "GET",
  headers: { cookie: "session=SECRET" },
};

async function start(token = "phc_test", host = "https://eu.i.posthog.com") {
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN", token);
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", host);
  const reporting = await import("./error-reporting-server");
  reporting.startServerErrorReporting();
  return reporting;
}

const nextTurn = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  console.error = vi.fn();
});

afterEach(() => {
  console.error = originalConsoleError;
  vi.unstubAllEnvs();
});

describe("without PostHog configured", () => {
  it("creates no client, leaves console.error alone and reports nothing", async () => {
    const untouched = console.error;
    const { reportRequestError } = await start("", "");
    expect(PostHog).not.toHaveBeenCalled();
    expect(console.error).toBe(untouched);
    await reportRequestError(new Error("boom"), request, context);
    expect(captureException).not.toHaveBeenCalled();
  });

  it("says so when only half of it is set", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await start("phc_test", "");
    expect(PostHog).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe("with PostHog configured", () => {
  it("reports a request error by its route, never by its request", async () => {
    const { reportRequestError } = await start();
    const error = Object.assign(new Error("boom"), { digest: "123" });
    await reportRequestError(error, request, context);
    expect(captureException).toHaveBeenCalledExactlyOnceWith(error, {
      properties: {
        route: "/staff/volunteers/[userId]",
        route_type: "render",
        digest: "123",
        error_code: undefined,
      },
    });
    expect(JSON.stringify(captureException.mock.calls)).not.toContain("SECRET");
  });

  it("still logs a caught error, and reports it with its label", async () => {
    const log = console.error;
    await start();
    const error = Object.assign(new Error("boom"), { code: "P2002" });
    console.error("Create event error:", error);
    await nextTurn();
    expect(log).toHaveBeenCalledExactlyOnceWith("Create event error:", error);
    expect(captureException).toHaveBeenCalledExactlyOnceWith(error, {
      properties: { logged_as: "Create event error", digest: undefined, error_code: "P2002" },
    });
  });

  it("ignores logging with no error in it", async () => {
    await start();
    console.error("Resend request failed (500): aroha@example.org");
    await nextTurn();
    expect(captureException).not.toHaveBeenCalled();
  });

  it("reports an error once, with its route, when Next.js logs it as well", async () => {
    const { reportRequestError } = await start();
    const error = new Error("boom");
    console.error(error);
    await reportRequestError(error, request, context);
    await nextTurn();
    expect(captureException).toHaveBeenCalledOnce();
    expect(captureException.mock.calls[0][1].properties.route).toBe(context.routePath);
  });

  it("doesn't report PostHog's own delivery failures back to it", async () => {
    await start();
    console.error("Error while flushing PostHog", new Error("ECONNREFUSED"));
    await nextTurn();
    expect(captureException).not.toHaveBeenCalled();
  });

  it("stops after 20 in a minute", async () => {
    await start();
    for (let i = 0; i < 50; i += 1) console.error("Outage:", new Error("boom"));
    await nextTurn();
    expect(captureException).toHaveBeenCalledTimes(20);
  });

  it("never lets a failure to report reach the app", async () => {
    const { reportRequestError } = await start();
    captureException.mockImplementationOnce(() => {
      throw new Error("PostHog is down");
    });
    await expect(
      Promise.resolve(reportRequestError(new Error("boom"), request, context)),
    ).resolves.toBeUndefined();
  });

  it("sends nothing but errors, scrubbed", async () => {
    await start();
    const { beforeSend } = (PostHog.mock.calls as unknown[][])[0][1] as {
      beforeSend: (event: unknown) => { properties: Record<string, unknown> } | null;
    };
    expect(beforeSend({ event: "$pageview", properties: {} })).toBeNull();
    const event = beforeSend({
      event: "$exception",
      distinctId: "1",
      properties: { email: "aroha@example.org", $exception_list: [] },
    });
    expect(event?.properties).toEqual({
      runtime: "server",
      $exception_list: [],
      $geoip_disable: true,
      $process_person_profile: false,
    });
  });
});
