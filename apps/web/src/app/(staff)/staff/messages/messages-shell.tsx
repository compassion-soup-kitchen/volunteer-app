"use client";

import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

/**
 * Lays the inbox and the open conversation side by side from `lg`. Below
 * that only one fits: the list on /staff/messages, the conversation once one
 * is open (its header carries the way back).
 */
export function MessagesShell({
  inbox,
  children,
}: {
  inbox: React.ReactNode;
  children: React.ReactNode;
}) {
  const threadOpen = usePathname() !== "/staff/messages";

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <nav
        aria-label="Conversations"
        className={cn(
          "min-h-0 overflow-y-auto overscroll-contain border-border lg:block lg:border-r",
          threadOpen && "hidden"
        )}
      >
        {inbox}
      </nav>
      <div className={cn("min-h-0 flex-col lg:flex", threadOpen ? "flex" : "hidden")}>
        {children}
      </div>
    </div>
  );
}
