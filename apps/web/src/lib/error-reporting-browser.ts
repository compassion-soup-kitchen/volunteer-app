import type { CaptureResult, PostHog } from "posthog-js";
import {
  createReportBudget,
  errorCode,
  errorReportingConfig,
  maskPath,
  scrubErrorProperties,
  type ErrorReportingConfig,
} from "@/lib/error-reporting";

/**
 * Browser errors, sent to PostHog. Does nothing until PostHog is configured.
 *
 * The library is fetched only when there is an error to send. A visit where
 * nothing breaks downloads nothing extra and never contacts PostHog, which is
 * also why the listeners here are ours and not the library's: by the time it
 * could install its own, the first error would be gone.
 */

const MAX_REPORTS_PER_MINUTE = 10;

const config = errorReportingConfig();
const reported = new WeakSet<Error>();
const budget = createReportBudget(MAX_REPORTS_PER_MINUTE, 60_000);
let loading: Promise<PostHog> | null = null;

export function startBrowserErrorReporting(): void {
  if (!config) return;
  // Things that aren't an Error have no stack to act on: resource and
  // ResizeObserver events, and "Script error." from browser extensions.
  window.addEventListener("error", (event) => reportBrowserError(event.error));
  window.addEventListener("unhandledrejection", (event) => reportBrowserError(event.reason));
}

/** Safe to call anywhere, any number of times: each error is sent once. */
export function reportBrowserError(error: unknown): void {
  if (!config || !(error instanceof Error) || reported.has(error)) return;
  reported.add(error);
  // A digest means the server threw it, and has already reported it.
  if ("digest" in error && error.digest) return;
  if (!budget.take()) return;

  // Read now: the person may have moved on by the time the library arrives.
  const route = maskPath(window.location.pathname);
  loading ??= loadPostHog(config);
  loading
    .then((posthog) => posthog.captureException(error, { route, error_code: errorCode(error) }))
    .catch(() => {
      // Offline or blocked. Let the next error try again.
      loading = null;
    });
}

async function loadPostHog({ token, host }: ErrorReportingConfig): Promise<PostHog> {
  // The build that never loads further scripts of its own.
  const { default: posthog } = await import("posthog-js/no-external");
  posthog.init(token, {
    api_host: host,
    before_send: scrubEvent,

    // Errors only. Everything else the library can do is off.
    capture_exceptions: false, // the listeners above do this
    autocapture: false,
    rageclick: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_performance: false,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
    disable_web_experiments: true,
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,

    // Nobody is identified, and nothing is kept on their device.
    person_profiles: "never",
    persistence: "memory",
    save_referrer: false,
    save_campaign_params: false,
    disableDeviceModel: true,

    request_batching: false,
  });
  return posthog;
}

function scrubEvent(event: CaptureResult | null): CaptureResult | null {
  if (event?.event !== "$exception") return null;
  return {
    uuid: event.uuid,
    event: event.event,
    timestamp: event.timestamp,
    properties: scrubErrorProperties({ ...event.properties, runtime: "browser" }),
  };
}
