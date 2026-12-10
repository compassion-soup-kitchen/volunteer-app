"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Checkbox } from "@/components/ui/checkbox";
import { setMyMessageEmails } from "@/lib/message-actions";

/** Saves on change: one checkbox doesn't need a Save button of its own. */
export function MessageEmailsForm({ enabled: initial }: { enabled: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [pending, startTransition] = useTransition();

  function change(next: boolean) {
    setEnabled(next);
    startTransition(async () => {
      const result = await setMyMessageEmails(next);
      if ("error" in result) {
        setEnabled(!next);
        toast.error(result.error);
        return;
      }
      toast.success(
        next
          ? "You'll be emailed when a volunteer writes in"
          : "You won't be emailed about new messages"
      );
    });
  }

  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-muted p-3">
      <Checkbox
        checked={enabled}
        disabled={pending}
        onCheckedChange={(checked) => change(checked === true)}
        className="mt-0.5"
      />
      <span className="space-y-0.5">
        <span className="block text-sm font-medium">
          Email me when a volunteer sends a message
        </span>
        <span className="block text-sm text-muted-foreground">
          One email when a conversation first needs attention, not one for every message. New
          messages always show on the Messages page either way.
        </span>
      </span>
    </label>
  );
}
