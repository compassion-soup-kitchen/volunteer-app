"use server";

import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { z } from "zod";

import { requireStaffSession } from "@/lib/action-auth";
import { getReminderSettings, saveReminderSettings } from "@/lib/data/kitchen-settings";
import { getDb } from "@/lib/db";
import { isReminderTime, type ReminderSettings } from "@/lib/shift-reminders";

const reminderSettingsSchema = z.object({
  enabled: z.boolean(),
  time: z.string().refine(isReminderTime, { message: "Choose one of the listed times." }),
});

/** When the day-before shift reminder goes out, for the staff settings page. */
export async function getShiftReminderSettings(): Promise<ReminderSettings | null> {
  await connection();
  if (!(await requireStaffSession())) return null;
  return getReminderSettings(getDb());
}

/**
 * Coordinators and admins alike: reminding volunteers is day-to-day
 * communication, the coordinator's job as much as anyone's.
 */
export async function updateShiftReminderSettings(
  input: ReminderSettings
): Promise<{ success: true } | { error: string }> {
  const session = await requireStaffSession();
  if (!session) return { error: "You must be signed in as a member of the kitchen team." };

  const parsed = reminderSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the reminder settings." };
  }

  try {
    await saveReminderSettings(getDb(), parsed.data, session.user.id);
  } catch (error) {
    console.error("updateShiftReminderSettings failed:", error);
    return { error: "Something went wrong. Please try again." };
  }
  revalidatePath("/staff/settings");
  return { success: true };
}
