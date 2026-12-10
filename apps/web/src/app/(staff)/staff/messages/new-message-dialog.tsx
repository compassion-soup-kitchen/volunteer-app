"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { RiEditLine, RiSearchLine } from "@remixicon/react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PersonAvatar } from "@/components/brand/person-avatar";
import { rowLinkVariants } from "@/components/brand/row-link";
import type { MessageablePerson } from "@/lib/data/messages";
import { cn } from "@/lib/utils";

/** Pick a volunteer to write to. Choosing one opens their conversation. */
export function NewMessageDialog({ people }: { people: MessageablePerson[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? people.filter((p) => p.name.toLowerCase().includes(needle)) : people;
  }, [people, query]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <RiEditLine className="size-4" />
          New message
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl tracking-tight">Message a volunteer</DialogTitle>
          <DialogDescription>
            Choose who to write to. Volunteers who don&apos;t use the app aren&apos;t listed - a message
            here would never reach them.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <RiSearchLine
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name"
            aria-label="Search volunteers by name"
            className="pl-9"
          />
        </div>

        <div className="-mx-2 max-h-72 overflow-y-auto overscroll-contain">
          {matches.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              {people.length === 0
                ? "There's nobody to message yet."
                : `Nobody matches "${query.trim()}".`}
            </p>
          ) : (
            <ul>
              {matches.map((person) => (
                <li key={person.userId}>
                  <Link
                    href={`/staff/messages/${person.userId}`}
                    onClick={() => setOpen(false)}
                    className={cn(rowLinkVariants({ layout: "row" }), "rounded-md px-2 py-2")}
                  >
                    <PersonAvatar name={person.name} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{person.name}</span>
                    {person.hasThread ? (
                      <span className="shrink-0 text-xs text-muted-foreground">Conversation open</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
