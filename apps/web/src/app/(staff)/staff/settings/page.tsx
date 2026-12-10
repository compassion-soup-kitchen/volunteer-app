import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/brand/page-header";
import { ListCardSkeleton } from "@/components/brand/page-skeleton";
import { getShiftReminderSettings } from "@/lib/kitchen-settings-actions";
import { getMyMessageEmails } from "@/lib/message-actions";
import { MessageEmailsForm } from "./message-emails-form";
import { ShiftRemindersForm } from "./shift-reminders-form";

export const metadata: Metadata = {
  title: "Settings | Te Pūaroha",
};

async function Settings() {
  const [reminders, messageEmails] = await Promise.all([
    getShiftReminderSettings(),
    getMyMessageEmails(),
  ]);
  if (!reminders || messageEmails === null) notFound();

  return (
    <>
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Shift reminders</CardTitle>
          <CardDescription>
            A nudge the day before, for everyone on tomorrow&apos;s roster. It goes to the phone app
            as a notification; volunteers without the app get an email instead.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ShiftRemindersForm settings={reminders} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>Message emails</CardTitle>
          <CardDescription>
            Just for you. The inbox is shared by the whole kitchen team, but each of you chooses
            whether to hear about it by email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MessageEmailsForm enabled={messageEmails} />
        </CardContent>
      </Card>
    </>
  );
}

export default function StaffSettingsPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Ngā tautuhinga · Settings"
        title="Settings"
        description="How the kitchen keeps in touch with its volunteers"
      />
      <Suspense
        fallback={
          <>
            <ListCardSkeleton title rows={2} />
            <ListCardSkeleton title rows={1} />
          </>
        }
      >
        <Settings />
      </Suspense>
    </div>
  );
}
