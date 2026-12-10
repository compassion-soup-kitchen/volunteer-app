import type { PrismaClient } from "@prisma/client";

import { getDb } from "@/lib/db";
import {
  buildBrandedEmailHtml,
  buildBrandedEmailText,
  sendEmailBatch,
  type SendEmailInput,
} from "@/lib/email";
import type { EmailTemplate } from "@/lib/email-templates";
import { firstNameOf } from "@/lib/messages";
import { chooseChannel } from "@/lib/notify";
import { sendPushToUsers, type PushMessage } from "@/lib/push";

/** One person's notification, in both the forms it might take. */
export type Notice = {
  userId: string;
  push: PushMessage;
  /** Built only if this person turns out to need the email. */
  email: (person: { firstName: string | null }) => EmailTemplate;
};

export type NotifyOutcome = {
  /** People whose push Expo accepted on at least one of their devices. */
  pushed: number;
  /** People with the app whose push went nowhere - an outage, or dead devices. */
  pushFailed: number;
  emailed: number;
  /** People with neither the app nor an address, or no longer active. */
  unreachable: number;
};

/**
 * Tells each person their notice: a push if they have the phone app, an email
 * if they don't (see `chooseChannel`). Archived accounts are skipped.
 *
 * Never throws - like `sendPushToUsers` and `sendEmail`, a notification that
 * can't be delivered must not fail whatever caused it. Call it from `after()`
 * or a background job, not inline in a mutation.
 */
export async function notifyPeople(
  notices: Notice[],
  db: PrismaClient = getDb()
): Promise<NotifyOutcome> {
  const outcome: NotifyOutcome = { pushed: 0, pushFailed: 0, emailed: 0, unreachable: 0 };
  if (notices.length === 0) return outcome;

  let people: {
    id: string;
    name: string | null;
    email: string | null;
    _count: { pushTokens: number };
  }[];
  try {
    people = await db.user.findMany({
      where: { id: { in: notices.map((n) => n.userId) }, status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        email: true,
        _count: { select: { pushTokens: true } },
      },
    });
  } catch (error) {
    console.error("[notify] couldn't load who to notify:", error);
    return outcome;
  }
  const byId = new Map(people.map((p) => [p.id, p]));

  const emails: SendEmailInput[] = [];
  for (const notice of notices) {
    const person = byId.get(notice.userId);
    const channel = person
      ? chooseChannel({ deviceCount: person._count.pushTokens, email: person.email })
      : null;

    if (!person || !channel) {
      outcome.unreachable += 1;
    } else if (channel === "push") {
      // Counted by what Expo took, not by what was tried, so a run's numbers
      // show a push outage instead of hiding it.
      const accepted = await sendPushToUsers([person.id], notice.push);
      if (accepted > 0) outcome.pushed += 1;
      else outcome.pushFailed += 1;
    } else {
      const { subject, content } = notice.email({ firstName: firstNameOf(person.name) });
      emails.push({
        to: person.email!,
        subject,
        html: buildBrandedEmailHtml(content),
        text: buildBrandedEmailText(content),
      });
    }
  }

  outcome.emailed = await sendEmailBatch(emails);
  return outcome;
}
