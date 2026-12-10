"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { RiLoader4Line } from "@remixicon/react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormAlert } from "@/components/form-alert";
import { formatTime } from "@/lib/format";
import { updateShiftReminderSettings } from "@/lib/kitchen-settings-actions";
import { REMINDER_TIMES, type ReminderSettings } from "@/lib/shift-reminders";

export function ShiftRemindersForm({ settings }: { settings: ReminderSettings }) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [time, setTime] = useState(settings.time);
  const [saved, setSaved] = useState(settings);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const changed = enabled !== saved.enabled || time !== saved.time;

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await updateShiftReminderSettings({ enabled, time });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setSaved({ enabled, time });
      toast.success(
        enabled
          ? `Reminders will go out at ${formatTime(time)} the day before`
          : "Shift reminders are switched off"
      );
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-5"
    >
      {error ? <FormAlert>{error}</FormAlert> : null}

      <label className="flex cursor-pointer items-start gap-3 rounded-lg bg-muted p-3">
        <Checkbox
          checked={enabled}
          onCheckedChange={(checked) => setEnabled(checked === true)}
          className="mt-0.5"
        />
        <span className="space-y-0.5">
          <span className="block text-sm font-medium">
            Remind volunteers the day before their shift
          </span>
          <span className="block text-sm text-muted-foreground">
            One reminder each, even for someone on two shifts that day.
          </span>
        </span>
      </label>

      <Field className="max-w-xs">
        <FieldLabel>Send it at</FieldLabel>
        <Select value={time} onValueChange={setTime} disabled={!enabled}>
          <FieldControl>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
          </FieldControl>
          <SelectContent>
            {REMINDER_TIMES.map((option) => (
              <SelectItem key={option} value={option}>
                {formatTime(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>
          Wellington time, the day before. Anyone who books after this time isn&apos;t reminded -
          they&apos;ve only just signed up.
        </FieldDescription>
      </Field>

      <Button type="submit" disabled={pending || !changed}>
        {pending ? <RiLoader4Line className="size-4 animate-spin" /> : null}
        Save reminder settings
      </Button>
    </form>
  );
}
