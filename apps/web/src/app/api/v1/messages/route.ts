import { NextResponse } from "next/server";
import { withApiAuth } from "@/lib/api/auth";
import { serializeThread, serializeThreadMessage } from "@/lib/api/serializers";
import { getVolunteerThread, sendVolunteerMessage } from "@/lib/data/messages";

/** Their conversation with the kitchen team, oldest message first. */
export const GET = withApiAuth(async (_req, user) => {
  return NextResponse.json(serializeThread(await getVolunteerThread(user.id)));
});

/** `{ body }` - sends a message to the kitchen team. */
export const POST = withApiAuth(async (req, user) => {
  const payload = (await req.json().catch(() => null)) as { body?: unknown } | null;
  const result = await sendVolunteerMessage(user.id, payload?.body);
  // Errors come back as a body, matching the shift and leave endpoints.
  if ("error" in result) return NextResponse.json(result);
  return NextResponse.json({
    success: true,
    message: serializeThreadMessage(result.message),
  });
});
