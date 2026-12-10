import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api/auth";
import { countUnreadFromKitchen } from "@/lib/data/messages";

/**
 * What the kitchen team has written that they haven't opened: `count` is the
 * number on the app's Messages tab, `unread` the same fact as a yes or no.
 */
export const GET = withApiAuth(async (_req, user) => {
  const count = await countUnreadFromKitchen(user.id);
  return NextResponse.json({ unread: count > 0, count });
});
