/**
 * Work that has to happen on the clock rather than because someone clicked.
 *
 * The app runs as one long-lived Node server (a Coolify container), so the
 * simplest dependable scheduler is the server itself: `instrumentation.ts`
 * starts this once at boot. No cron container, no secret-bearing webhook, no
 * extra thing to configure or forget.
 *
 * Every job here must be safe to run at any time, any number of times, from
 * any number of processes - the ticker promises "often", not "exactly once".
 * Jobs earn that by keeping their own ledger in the database (see
 * `sendDueShiftReminders`), which is also what makes a restart harmless: the
 * first tick after boot picks up whatever fell due while the server was down.
 */

const TICK_MS = 5 * 60_000;
/** Long enough for the server to be up and taking requests before the first run. */
const FIRST_TICK_MS = 20_000;

const globalForJobs = globalThis as typeof globalThis & {
  __cskBackgroundJobs?: ReturnType<typeof setInterval>;
};

async function tick(): Promise<void> {
  try {
    const { sendDueShiftReminders } = await import("@/lib/data/shift-reminders");
    await sendDueShiftReminders();
  } catch (error) {
    console.error("[background-jobs] shift reminders failed:", error);
  }
}

export function startBackgroundJobs(): void {
  // `next build` loads server code too; it has no business sending anything.
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  // Dev reloads re-run registration - keep one ticker, not one per reload.
  if (globalForJobs.__cskBackgroundJobs) return;

  // `unref` so a pending timer never holds the process open at shutdown.
  globalForJobs.__cskBackgroundJobs = setInterval(tick, TICK_MS);
  globalForJobs.__cskBackgroundJobs.unref();
  setTimeout(tick, FIRST_TICK_MS).unref();
}
