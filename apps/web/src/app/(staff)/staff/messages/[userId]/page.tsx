import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RiArrowLeftLine } from "@remixicon/react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/brand/empty-state";
import { PersonAvatar } from "@/components/brand/person-avatar";
import { MessageThread } from "@/components/messages/message-thread";
import { todayInAppZone } from "@/lib/date-only";
import { contactLine } from "@/lib/format";
import { firstNameOf } from "@/lib/messages";
import { getThreadWith, markThreadReadByTeam, sendMessageTo } from "@/lib/message-actions";

async function Conversation({ userId }: { userId: string }) {
  const thread = await getThreadWith(userId);
  if (!thread) notFound();
  const { person } = thread;
  const firstName = firstNameOf(person.name) ?? person.name;

  return (
    <>
      <header className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-6">
        <Button variant="ghost" size="icon-sm" className="-ml-2 lg:hidden" asChild>
          <Link href="/staff/messages" aria-label="Back to all messages">
            <RiArrowLeftLine className="size-4" />
          </Link>
        </Button>
        <PersonAvatar name={person.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-serif text-lg/snug font-medium tracking-tight">
            {person.name}
          </h2>
          <p className="truncate text-xs text-muted-foreground">{contactLine(person)}</p>
        </div>
        {person.hasVolunteerRecord ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/staff/volunteers/${person.userId}`}>View record</Link>
          </Button>
        ) : null}
      </header>

      <MessageThread
        // A fresh thread per person: nothing typed for one volunteer may
        // survive into another's conversation.
        key={person.userId}
        viewer="staff"
        messages={thread.messages}
        today={todayInAppZone()}
        send={sendMessageTo.bind(null, person.userId)}
        markRead={markThreadReadByTeam.bind(null, person.userId)}
        cannotSend={thread.cannotMessage}
        placeholder={`Write to ${firstName}…`}
        empty={
          <EmptyState
            bare
            illustration="korero"
            title={`Nothing said yet with ${firstName}`}
            description={
              thread.cannotMessage
                ? undefined
                : "Write the first message below. They'll get a notification on their phone, or an email if they don't have the app."
            }
          />
        }
        className="flex-1"
      />
    </>
  );
}

function ConversationSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex flex-1 flex-col">
      <span className="sr-only">Loading…</span>
      <div aria-hidden className="flex items-center gap-3 border-b border-border px-4 py-3 sm:px-6">
        <Skeleton className="size-10 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-52" />
        </div>
      </div>
      <div aria-hidden className="flex-1 space-y-4 px-4 py-5 sm:px-6">
        <Skeleton className="h-10 w-2/5 rounded-2xl" />
        <Skeleton className="ml-auto h-14 w-1/2 rounded-2xl" />
      </div>
    </div>
  );
}

export default async function StaffConversationPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  return (
    <Suspense key={userId} fallback={<ConversationSkeleton />}>
      <Conversation userId={userId} />
    </Suspense>
  );
}
