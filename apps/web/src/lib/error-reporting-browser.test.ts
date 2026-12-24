import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const posthog = { init: vi.fn(), captureException: vi.fn() };
vi.mock("posthog-js/no-external", () => ({ default: posthog }));

async function load(token = "phc_test", host = "https://eu.i.posthog.com") {
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN", token);
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", host);
  return import("./error-reporting-browser");
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  window.history.replaceState(null, "", "/staff/volunteers/cm4x8k2p90001?token=SECRET");
});

afterEach(() => vi.unstubAllEnvs());

describe("without PostHog configured", () => {
  it("adds no listeners and never loads the library", async () => {
    const listen = vi.spyOn(window, "addEventListener");
    const { startBrowserErrorReporting, reportBrowserError } = await load("", "");
    startBrowserErrorReporting();
    reportBrowserError(new Error("boom"));
    await new Promise((resolve) => setTimeout(resolve));
    expect(listen).not.toHaveBeenCalled();
    expect(posthog.init).not.toHaveBeenCalled();
    listen.mockRestore();
  });
});

describe("with PostHog configured", () => {
  it("loads the library only once there is an error, and sends it once", async () => {
    const { reportBrowserError } = await load();
    expect(posthog.init).not.toHaveBeenCalled();
    const error = new Error("boom");
    reportBrowserError(error);
    reportBrowserError(error);
    await vi.waitFor(() => expect(posthog.captureException).toHaveBeenCalled());
    reportBrowserError(new Error("again"));
    await vi.waitFor(() => expect(posthog.captureException).toHaveBeenCalledTimes(2));
    expect(posthog.init).toHaveBeenCalledOnce();
    expect(posthog.captureException).toHaveBeenNthCalledWith(1, error, {
      route: "/staff/volunteers/[id]",
      error_code: undefined,
    });
  });

  it("hears errors nothing caught", async () => {
    const { startBrowserErrorReporting } = await load();
    startBrowserErrorReporting();
    const error = new Error("boom");
    window.dispatchEvent(new ErrorEvent("error", { error }));
    await vi.waitFor(() =>
      expect(posthog.captureException).toHaveBeenCalledWith(error, expect.anything()),
    );
  });

  it("leaves out server errors, which the server has reported, and things that aren't errors", async () => {
    const { reportBrowserError } = await load();
    reportBrowserError(Object.assign(new Error("boom"), { digest: "123" }));
    reportBrowserError("Script error.");
    reportBrowserError(undefined);
    await new Promise((resolve) => setTimeout(resolve));
    expect(posthog.init).not.toHaveBeenCalled();
  });

  it("switches everything but errors off, and drops any other event", async () => {
    const { reportBrowserError } = await load();
    reportBrowserError(new Error("boom"));
    await vi.waitFor(() => expect(posthog.init).toHaveBeenCalled());
    const [, options] = posthog.init.mock.calls[0];
    expect(options).toMatchObject({
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      person_profiles: "never",
      persistence: "memory",
    });
    expect(options.before_send({ event: "$pageview", uuid: "1", properties: {} })).toBeNull();
    expect(
      options.before_send({
        event: "$exception",
        uuid: "1",
        properties: { $current_url: "https://x.example/?token=SECRET" },
        $set: { email: "aroha@example.org" },
      }),
    ).toEqual({
      event: "$exception",
      uuid: "1",
      timestamp: undefined,
      properties: {
        runtime: "browser",
        $exception_list: [],
        $geoip_disable: true,
        $process_person_profile: false,
      },
    });
  });
});
