import type { PrismaClient } from "@prisma/client";

import { readReminderSettings, type ReminderSettings } from "@/lib/shift-reminders";

/** The one `KitchenSettings` row. */
const SETTINGS_ID = "kitchen";

/** When the day-before reminder goes out. Defaults until someone saves. */
export async function getReminderSettings(db: PrismaClient): Promise<ReminderSettings> {
  const row = await db.kitchenSettings.findUnique({
    where: { id: SETTINGS_ID },
    select: { shiftRemindersEnabled: true, shiftReminderTime: true },
  });
  return readReminderSettings(row);
}

export async function saveReminderSettings(
  db: PrismaClient,
  settings: ReminderSettings,
  updatedById: string
): Promise<void> {
  const data = {
    shiftRemindersEnabled: settings.enabled,
    shiftReminderTime: settings.time,
    updatedById,
  };
  await db.kitchenSettings.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, ...data },
    update: data,
  });
}
