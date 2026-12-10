import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api/auth";
import { markReadByVolunteer } from "@/lib/data/messages";

/**
 * `{ upTo }` - the ISO time of the newest message the app has shown them.
 * Read up to a moment rather than "all read", so a message that lands while
 * the screen is open is never marked read unseen.
 */
export const POST = withApiAuth(async (req, user) => {
  const payload = (await req.json().catch(() => null)) as { upTo?: unknown } | null;
  const upTo = typeof payload?.upTo === "string" ? new Date(payload.upTo) : null;
  if (!upTo || Number.isNaN(upTo.getTime())) {
    return NextResponse.json({ error: "Say which message was read up to." }, { status: 400 });
  }
  await markReadByVolunteer(user.id, upTo);
  return NextResponse.json({ success: true });
});
