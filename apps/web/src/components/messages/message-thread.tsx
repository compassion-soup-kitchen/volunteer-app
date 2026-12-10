"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RiLoader4Line, RiSendPlane2Fill } from "@remixicon/react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { SendMessageResult, ThreadMessage } from "@/lib/data/messages";
import type { DateOnly } from "@/lib/date-only";
import { firstNameOf, MESSAGE_MAX_LENGTH } from "@/lib/messages";
import { groupThreadByDay, messageTime } from "@/lib/message-thread";
import { cn } from "@/lib/utils";

/** How often an open thread looks for new messages. */
const REFRESH_EVERY_MS = 20_000;
/** The counter only appears once the limit is in sight. */
const COUNTER_FROM = MESSAGE_MAX_LENGTH - 200;

interface MessageThreadProps {
  messages: ThreadMessage[];
  /** Today on the kitchen's calendar, from the server, so day labels hydrate cleanly. */
  today: DateOnly;
  /** Which end of the conversation the reader is on. */
  viewer: "volunteer" | "staff";
  send: (body: string) => Promise<SendMessageResult>;
  /** Reports the newest message from the other side that has been shown. */
  markRead: (upTo: string) => Promise<void>;
  /** Why nothing can be sent, when a message could never arrive. */
  cannotSend?: string | null;
  placeholder: string;
  /** What fills the thread before anything has been said. */
  empty: React.ReactNode;
  className?: string;
}

/**
 * One conversation: the messages by day, and the box to write the next one.
 * The volunteer's page and the kitchen team's inbox both use it, each from
 * their own end - `viewer` decides whose messages sit on the right.
 */
export function MessageThread({
  messages,
  today,
  viewer,
  send,
  markRead,
  cannotSend,
  placeholder,
  empty,
  className,
}: MessageThreadProps) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // Messages sent from this page, shown straight away; the server's copy
  // replaces each one as soon as a refresh brings it back.
  const [justSent, setJustSent] = useState<ThreadMessage[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const reported = useRef<string | null>(null);

  const thread = useMemo(() => {
    const known = new Set(messages.map((m) => m.id));
    return [...messages, ...justSent.filter((m) => !known.has(m.id))];
  }, [messages, justSent]);
  const days = useMemo(() => groupThreadByDay(thread, today), [thread, today]);

  const isMine = (message: ThreadMessage) => message.fromStaff === (viewer === "staff");

  // Keep the newest message in view: on arrival, and whenever one is added.
  const lastId = thread[thread.length - 1]?.id;
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  // Tell the server how far this reader has got. Keyed on the newest message
  // from the *other* side, so their own messages never trigger it.
  const newestFromThem = [...messages].reverse().find((m) => !isMine(m))?.createdAt;
  const newestFromThemIso = newestFromThem ? new Date(newestFromThem).toISOString() : null;
  useEffect(() => {
    if (!newestFromThemIso || reported.current === newestFromThemIso) return;
    reported.current = newestFromThemIso;
    void markRead(newestFromThemIso);
  }, [newestFromThemIso, markRead]);

  // There is no socket; an open thread simply looks again every so often,
  // and only while someone is actually looking at it.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_EVERY_MS);
    return () => clearInterval(timer);
  }, [router]);

  async function submit() {
    if (sending || draft.trim().length === 0) return;
    setSending(true);
    setError(null);
    try {
      const result = await send(draft);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setJustSent((sent) => [...sent, result.message]);
      setDraft("");
      router.refresh();
    } catch {
      setError("That didn't send - check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  const tooLong = draft.length > MESSAGE_MAX_LENGTH;

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div
        ref={scroller}
        role="log"
        aria-label="Messages"
        aria-live="polite"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset sm:px-6"
      >
        {thread.length === 0 ? (
          <div className="flex h-full items-center justify-center">{empty}</div>
        ) : (
          <div className="space-y-6">
            {days.map((group) => (
              <section key={group.day} aria-label={group.label} className="space-y-3">
                <p className="text-center text-xs font-medium text-muted-foreground">
                  {group.label}
                </p>
                <ol className="space-y-3">
                  {group.messages.map((message, i) => {
                    const mine = isMine(message);
                    const previous = group.messages[i - 1];
                    const startsRun =
                      !previous ||
                      previous.fromStaff !== message.fromStaff ||
                      previous.authorName !== message.authorName;
                    const author = authorLabel(message, viewer);
                    return (
                      <li
                        key={message.id}
                        className={cn("flex flex-col", mine ? "items-end" : "items-start")}
                      >
                        {startsRun && author ? (
                          <span className="mb-1 px-1 text-xs font-medium text-muted-foreground">
                            {author}
                          </span>
                        ) : null}
                        <div
                          className={cn(
                            "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm/relaxed break-words whitespace-pre-wrap sm:max-w-[70%]",
                            mine
                              ? "rounded-br-sm bg-ink text-ink-foreground"
                              : "rounded-bl-sm bg-neutral-tint text-foreground"
                          )}
                        >
                          {message.body}
                        </div>
                        <time
                          dateTime={new Date(message.createdAt).toISOString()}
                          className="mt-1 px-1 text-xs text-muted-foreground"
                        >
                          {messageTime(new Date(message.createdAt))}
                        </time>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border px-4 py-3 sm:px-6">
        {cannotSend ? (
          <p className="py-1 text-sm text-muted-foreground">{cannotSend}</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="space-y-2"
          >
            <div className="flex items-end gap-2">
              <label htmlFor="message-draft" className="sr-only">
                Your message
              </label>
              <Textarea
                id="message-draft"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    void submit();
                  }
                }}
                placeholder={placeholder}
                rows={1}
                aria-invalid={error || tooLong ? true : undefined}
                aria-describedby="message-draft-help"
                className="max-h-40 min-h-10 flex-1 resize-none"
              />
              <Button
                type="submit"
                disabled={sending || tooLong || draft.trim().length === 0}
                className="shrink-0"
              >
                {sending ? (
                  <RiLoader4Line className="size-4 animate-spin" />
                ) : (
                  <RiSendPlane2Fill className="size-4" />
                )}
                {/* A phone has no room for the word beside a useful text box. */}
                <span className="max-sm:sr-only">Send</span>
              </Button>
            </div>
            <div
              id="message-draft-help"
              className={cn(
                "min-h-4 items-start justify-between gap-3 text-xs",
                // The keyboard hint is desktop-only, so on a phone the row
                // only takes up room when it has something to say.
                error || draft.length >= COUNTER_FROM ? "flex" : "hidden sm:flex"
              )}
            >
              {error ? (
                <p role="alert" className="text-destructive">
                  {error}
                </p>
              ) : (
                <p className="hidden text-muted-foreground sm:block">
                  Ctrl or ⌘ + Enter to send
                </p>
              )}
              {draft.length >= COUNTER_FROM ? (
                <p
                  className={cn(
                    "ml-auto tabular-nums",
                    tooLong ? "font-medium text-destructive" : "text-muted-foreground"
                  )}
                >
                  {draft.length.toLocaleString("en-NZ")} / {MESSAGE_MAX_LENGTH.toLocaleString("en-NZ")}
                </p>
              ) : null}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * Whose name sits above a run of messages. A volunteer sees which team member
 * answered, by first name; the team sees who among them wrote each reply.
 * Nobody needs their own side of a one-person conversation labelled.
 */
function authorLabel(message: ThreadMessage, viewer: "volunteer" | "staff"): string | null {
  if (!message.fromStaff) return null;
  if (viewer === "volunteer") return firstNameOf(message.authorName) ?? "The kitchen team";
  return message.authorName ?? "A former team member";
}
