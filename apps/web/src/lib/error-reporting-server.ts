import { PostHog } from "posthog-node";
import type { Instrumentation } from "next";
import {
  createReportBudget,
  errorCode,
  errorReportingConfig,
  logLabel,
  scrubErrorProperties,
} from "@/lib/error-reporting";

/**
 * Server errors, sent to PostHog. Started once per server process by
 * src/instrumentation.ts; does nothing at all until PostHog is configured.
 *
 * Three ways in: errors Next.js catches while handling a request
 * (`reportRequestError`), errors nothing caught, and errors the app caught and
 * logged. The last matters most here - nearly every Server Action turns a
 * failure into a friendly message and a `console.error`, which Next.js never
 * hears about.
 */

const MAX_REPORTS_PER_MINUTE = 20;

let client: PostHog | null = null;
const reported = new WeakSet<Error>();
const budget = createReportBudget(MAX_REPORTS_PER_MINUTE, 60_000);

export function startServerErrorReporting(): void {
  if (client) return;
  const config = errorReportingConfig();
  if (!config) {
    if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN || process.env.NEXT_PUBLIC_POSTHOG_HOST) {
      console.warn(
        "[error-reporting] off: NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN (phc_…) and NEXT_PUBLIC_POSTHOG_HOST (https://…) must both be set",
      );
    }
    return;
  }

  client = new PostHog(config.token, {
    host: config.host,
    // Send each report straight away: a crash or a redeploy must not lose it.
    flushAt: 1,
    disableGeoip: true,
    enableExceptionAutocapture: true,
    beforeSend: (event) => {
      if (event?.event !== "$exception") return null;
      return {
        ...event,
        groups: undefined,
        properties: scrubErrorProperties({ ...event.properties, runtime: "server" }),
      };
    },
  });
  reportLoggedErrors();
}

/** Next's `onRequestError` hook. The request (URL, headers, cookies) is never read. */
export const reportRequestError: Instrumentation.onRequestError = (error, _request, context) => {
  report(error, {
    route: context.routePath,
    route_type: context.routeType,
    digest: digestOf(error),
  });
};

/** Passes every `console.error` through untouched, and reports the errors among them. */
function reportLoggedErrors(): void {
  const log = console.error;
  console.error = (...args: unknown[]) => {
    log.apply(console, args);
    const error = args.find((arg) => arg instanceof Error);
    if (!error || isFromPostHog(args)) return;
    // Next.js logs request errors too. Waiting a turn lets its own hook, which
    // knows the route, report them first.
    setImmediate(() => report(error, { logged_as: logLabel(args), digest: digestOf(error) }));
  };
}

function report(error: unknown, properties: Record<string, unknown>): void {
  if (!client) return;
  try {
    if (error instanceof Error) {
      if (reported.has(error)) return;
      reported.add(error);
    }
    if (!budget.take()) return;
    client.captureException(error, {
      properties: { ...properties, error_code: errorCode(error) },
    });
  } catch {
    // Reporting an error must never cause one.
  }
}

/** PostHog logs its own failed deliveries. Reporting those would fail, and log, again. */
function isFromPostHog(args: unknown[]): boolean {
  return typeof args[0] === "string" && args[0].includes("PostHog");
}

function digestOf(error: unknown): unknown {
  return error instanceof Error && "digest" in error ? error.digest : undefined;
}
