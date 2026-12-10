/**
 * Which way a notification reaches someone. Pure - `data/notify.ts` does the
 * sending.
 *
 * The rule is "push, with email as the fallback": anyone with the phone app
 * hears through it, and only people with no device registered are emailed.
 * Nobody is told twice, and a volunteer who only ever uses the website isn't
 * left out. An offline volunteer with no address gets nothing, which is
 * right: staff ring them.
 */

export type NotifyChannel = "push" | "email";

export function chooseChannel(person: {
  deviceCount: number;
  email: string | null;
}): NotifyChannel | null {
  if (person.deviceCount > 0) return "push";
  if (person.email) return "email";
  return null;
}
