import type { Metadata } from "next";
import { Suspense } from "react";

import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/brand/page-header";
import { todayInAppZone } from "@/lib/date-only";
import { getMessageInbox, getPeopleToMessage } from "@/lib/message-actions";
import { InboxList } from "./inbox-list";
import { MessagesShell } from "./messages-shell";
import { NewMessageDialog } from "./new-message-dialog";

export const metadata: Metadata = {
  title: "Messages | Te Pūaroha",
};

async function Inbox() {
  const rows = await getMessageInbox();
  return <InboxList rows={rows} today={todayInAppZone()} />;
}

async function NewMessage() {
  return <NewMessageDialog people={await getPeopleToMessage()} />;
}

function InboxSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-px">
      <span className="sr-only">Loading…</span>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} aria-hidden className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * The kitchen team's shared inbox: every conversation down the left, the open
 * one on the right. Below `lg` there is room for one of the two, so the shell
 * shows the list until a conversation is opened.
 */
export default function StaffMessagesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Kōrero · Messages"
        title="Messages"
        description="One inbox for the whole kitchen team - anyone can pick up a conversation"
        actions={
          <Suspense fallback={<Skeleton className="h-10 w-36" />}>
            <NewMessage />
          </Suspense>
        }
      />

      <Card className="h-[calc(100dvh-15rem)] min-h-[30rem] gap-0 py-0 lg:h-[calc(100dvh-13rem)]">
        <MessagesShell
          inbox={
            <Suspense fallback={<InboxSkeleton />}>
              <Inbox />
            </Suspense>
          }
        >
          {children}
        </MessagesShell>
      </Card>
    </div>
  );
}
