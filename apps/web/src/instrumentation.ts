/**
 * Runs once when the server starts. Only the Node server runs background
 * work - the edge runtime (the proxy) has no database and no long-lived
 * process to tick in.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startBackgroundJobs } = await import("@/lib/background-jobs");
  startBackgroundJobs();
}
