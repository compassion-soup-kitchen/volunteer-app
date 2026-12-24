import type { Instrumentation } from "next";

/**
 * Runs once when the server starts. Only the Node server reports errors and
 * runs background work - the edge runtime has no database and no long-lived
 * process to tick in.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startServerErrorReporting } = await import("@/lib/error-reporting-server");
  startServerErrorReporting();
  const { startBackgroundJobs } = await import("@/lib/background-jobs");
  startBackgroundJobs();
}

/** Called by Next.js for every error it catches while handling a request. */
export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportRequestError } = await import("@/lib/error-reporting-server");
  await reportRequestError(...args);
};
