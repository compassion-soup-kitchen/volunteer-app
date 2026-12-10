"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/brand/empty-state";
import { PersonAvatar } from "@/components/brand/person-avatar";
import { rowLinkVariants } from "@/components/brand/row-link";
import type { InboxRow } from "@/lib/data/messages";
import type { DateOnly } from "@/lib/date-only";
import { inboxTime } from "@/lib/message-thread";
import { cn } from "@/lib/utils";

export function InboxList({ rows, today }: { rows: InboxRow[]; today: DateOnly }) {
  const pathname = usePathname();

  if (rows.length === 0) {
    return (
      <EmptyState
        bare
        illustration="korero"
        title="No messages yet"
        description="When a volunteer writes to the kitchen it lands here. You can also start a conversation yourself."
      />
    );
  }

  return (
    <ul className="divide-y divide-border">
      {rows.map((row) => {
        const href = `/staff/messages/${row.userId}`;
        const open = pathname === href;
        return (
          <li key={row.userId}>
            <Link
              href={href}
              aria-current={open ? "page" : undefined}
              className={cn(
                rowLinkVariants({ layout: "row" }),
                "relative items-start px-4",
                open && "bg-secondary/60 hover:bg-secondary/60"
              )}
            >
              {/* The red rail marks the conversation that's open. */}
              <span
                aria-hidden
                className={cn(
                  "absolute inset-y-0 left-0 w-1 bg-primary transition-opacity",
                  open ? "opacity-100" : "opacity-0"
                )}
              />
              <PersonAvatar name={row.name} size="lg" className="mt-0.5" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "truncate text-sm",
                      row.unread ? "font-semibold text-foreground" : "font-medium text-foreground"
                    )}
                  >
                    {row.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {inboxTime(new Date(row.lastMessageAt), today)}
                  </span>
                </span>
                <span
                  className={cn(
                    "mt-0.5 line-clamp-2 text-sm",
                    row.unread ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {row.lastFromStaff ? <span className="text-muted-foreground">Kitchen: </span> : null}
                  {row.preview}
                </span>
                {row.unread || row.awaitingReply ? (
                  <span className="mt-1.5 flex items-center gap-2">
                    {row.unread ? (
                      <Badge variant="solid">New</Badge>
                    ) : (
                      <Badge variant="warning">Needs a reply</Badge>
                    )}
                  </span>
                ) : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
