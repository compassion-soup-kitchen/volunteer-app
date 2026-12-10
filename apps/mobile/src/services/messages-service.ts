/**
 * The volunteer's conversation with the kitchen team. Against the real API it
 * calls `/api/v1/messages`; offline it keeps the thread in the mock store, so
 * sending and reading behave the same without a server (nobody answers,
 * though - the mock has no kitchen).
 */

import { db, nextId } from '@/data/mock-db';
import { countUnreadFromKitchen, draftProblem } from '@/lib/messages';
import type { MessageThread, SendMessageResult, ThreadMessage } from '@/types/models';

import { apiFetch, delay, toActionError, USE_MOCK } from './client';

function mockUnread(): boolean {
  return countUnreadFromKitchen(db.messages, db.messagesReadAt) > 0;
}

export async function getMyThread(): Promise<MessageThread> {
  if (!USE_MOCK) return apiFetch<MessageThread>('/api/v1/messages');

  await delay(140);
  return { canMessage: true, unread: mockUnread(), messages: [...db.messages] };
}

/**
 * How many messages from the kitchen are not yet opened. Quiet on failure: it
 * only feeds the badge on the Messages tab.
 */
export async function unreadMessageCount(): Promise<number> {
  if (!USE_MOCK) {
    try {
      const { unread, count } = await apiFetch<{ unread: boolean; count?: number }>('/api/v1/messages/unread');
      // A server from before the count existed still answers yes or no.
      return count ?? (unread ? 1 : 0);
    } catch {
      return 0;
    }
  }
  await delay(80);
  return countUnreadFromKitchen(db.messages, db.messagesReadAt);
}

export async function sendMessage(body: string): Promise<SendMessageResult> {
  if (!USE_MOCK) {
    try {
      return await apiFetch<SendMessageResult>('/api/v1/messages', {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
    } catch (err) {
      return toActionError(err);
    }
  }

  await delay(220);
  const text = body.trim();
  if (!text) return { error: 'Write a message first.' };
  const problem = draftProblem(text);
  if (problem) return { error: problem };
  const message: ThreadMessage = {
    id: nextId('msg'),
    body: text,
    fromStaff: false,
    authorName: null,
    createdAt: new Date().toISOString(),
  };
  db.messages.push(message);
  return { success: true, message };
}

/**
 * Reports how far they have read: the time of the newest message from the
 * kitchen that was on screen. Read up to a moment rather than "all read", so
 * a reply that lands while the screen is open is never marked read unseen.
 */
export async function markMessagesRead(upTo: string): Promise<void> {
  if (!USE_MOCK) {
    try {
      await apiFetch('/api/v1/messages/read', { method: 'POST', body: JSON.stringify({ upTo }) });
    } catch {
      // The dot stays lit and the next visit tries again.
    }
    return;
  }
  if (db.messagesReadAt === null || db.messagesReadAt < upTo) db.messagesReadAt = upTo;
}
