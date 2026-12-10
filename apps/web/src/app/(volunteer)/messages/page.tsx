import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { RiPhoneLine } from "@remixicon/react";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/brand/empty-state";
import { PageHeader } from "@/components/brand/page-header";
import { MessageThread } from "@/components/messages/message-thread";
import { todayInAppZone } from "@/lib/date-only";
import { getMyThread, markMyThreadRead, sendMyMessage } from "@/lib/message-actions";
import { MessagesSkeleton } from "./skeleton";

export const metadata: Metadata = {
  title: "Messages | Te Pūaroha",
};

async function Thread() {
  const thread = await getMyThread();
  if (!thread) redirect("/login");

  return (
    <Card className="gap-0 py-0">
      <MessageThread
        viewer="volunteer"
        messages={thread.messages}
        today={todayInAppZone()}
        send={sendMyMessage}
        markRead={markMyThreadRead}
        cannotSend={
          thread.canMessage ? null : "Messages to the kitchen aren't available for this account."
        }
        placeholder="Write a message…"
        empty={
          <EmptyState
            bare
            illustration="korero"
            title="Kōrero mai - talk to us"
            description="Running late, can't make a shift, or just have a question? Write it here and the kitchen team will get back to you."
          />
        }
        className="h-[calc(100dvh-19rem)] min-h-96 sm:h-[calc(100dvh-17rem)]"
      />
    </Card>
  );
}

export default function MessagesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow="Kōrero · Messages"
        title="Message the kitchen"
        description="Your conversation with the kitchen team. Any coordinator can see it and reply."
      />

      <Suspense fallback={<MessagesSkeleton />}>
        <Thread />
      </Suspense>

      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <RiPhoneLine aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          Something urgent, like a shift you can&apos;t make today? Ring the kitchen on{" "}
          <a href="tel:+6443892288" className="font-medium text-foreground underline underline-offset-4">
            (04) 389 2288
          </a>{" "}
          - messages are answered when someone is at a desk.
        </span>
      </p>
    </div>
  );
}
