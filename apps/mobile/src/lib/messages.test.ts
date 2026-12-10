import { describe, expect, it } from 'vitest';

import type { ThreadMessage } from '@/types/models';

import {
  canMessageKitchen,
  countUnreadFromKitchen,
  draftProblem,
  groupMessagesByDay,
  kitchenAuthorLabel,
  MESSAGE_MAX_LENGTH,
  messageDayLabel,
  messageTime,
  newestFromKitchen,
  startsRun,
  unreadBadge,
} from './messages';

/** Built from local parts, so the tests hold whatever timezone they run in. */
const local = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

const message = (at: Date, over: Partial<ThreadMessage> = {}): ThreadMessage => ({
  id: at.toISOString(),
  body: 'Kia ora',
  fromStaff: false,
  authorName: null,
  createdAt: at.toISOString(),
  ...over,
});

describe('canMessageKitchen', () => {
  it('offers it to everyone on the volunteer side, applicants included', () => {
    expect(canMessageKitchen('VOLUNTEER')).toBe(true);
    expect(canMessageKitchen('PUBLIC')).toBe(true);
  });

  it('leaves it off for the team, who are the other end of the conversation', () => {
    expect(canMessageKitchen('COORDINATOR')).toBe(false);
    expect(canMessageKitchen('ADMIN')).toBe(false);
  });
});

describe('messageDayLabel', () => {
  const now = local(2026, 12, 10, 9);

  it('names today and yesterday', () => {
    expect(messageDayLabel(local(2026, 12, 10, 23, 59), now)).toBe('Today');
    expect(messageDayLabel(local(2026, 12, 9, 0, 1), now)).toBe('Yesterday');
  });

  it('spells out an older day, adding the year only when it differs', () => {
    expect(messageDayLabel(local(2026, 12, 3), now)).toBe('Thursday 3 December');
    expect(messageDayLabel(local(2025, 12, 31), now)).toBe('Wednesday 31 December 2025');
  });
});

describe('groupMessagesByDay', () => {
  it('splits at midnight on this phone and keeps each day in order', () => {
    const now = local(2026, 12, 10, 9);
    const days = groupMessagesByDay(
      [
        message(local(2026, 12, 9, 23, 30)),
        message(local(2026, 12, 10, 0, 30)),
        message(local(2026, 12, 10, 8, 0)),
      ],
      now,
    );
    expect(days.map((d) => [d.key, d.label, d.messages.length])).toEqual([
      ['2026-12-09', 'Yesterday', 1],
      ['2026-12-10', 'Today', 2],
    ]);
  });

  it('has nothing to show for an empty thread', () => {
    expect(groupMessagesByDay([])).toEqual([]);
  });
});

describe('messageTime', () => {
  it('reads like a shift time', () => {
    expect(messageTime(local(2026, 12, 10, 16, 5).toISOString())).toBe('4:05pm');
    expect(messageTime(local(2026, 12, 10, 9, 0).toISOString())).toBe('9:00am');
  });
});

describe('newestFromKitchen', () => {
  it("finds the kitchen's latest message, skipping the volunteer's own", () => {
    const reply = message(local(2026, 12, 10, 10), { fromStaff: true, authorName: 'Amanda' });
    expect(
      newestFromKitchen([message(local(2026, 12, 10, 9)), reply, message(local(2026, 12, 10, 11))]),
    ).toBe(reply.createdAt);
  });

  it('is null when the kitchen has not written', () => {
    expect(newestFromKitchen([message(local(2026, 12, 10, 9))])).toBeNull();
    expect(newestFromKitchen([])).toBeNull();
  });
});

describe('runs and authors', () => {
  const amanda = message(local(2026, 12, 10, 10), { fromStaff: true, authorName: 'Amanda' });

  it('labels a reply by first name, or as the team once its author is gone', () => {
    expect(kitchenAuthorLabel(amanda)).toBe('Amanda');
    expect(kitchenAuthorLabel({ ...amanda, authorName: null })).toBe('The kitchen team');
  });

  it('starts a run on a change of side or of team member', () => {
    expect(startsRun(amanda, undefined)).toBe(true);
    expect(startsRun(amanda, message(local(2026, 12, 10, 9)))).toBe(true);
    expect(startsRun(amanda, { ...amanda, authorName: 'Sam' })).toBe(true);
    expect(startsRun(amanda, amanda)).toBe(false);
  });
});

describe('draftProblem', () => {
  it('allows up to the limit and explains anything over it', () => {
    expect(draftProblem('a'.repeat(MESSAGE_MAX_LENGTH))).toBeNull();
    expect(draftProblem(`  ${'a'.repeat(MESSAGE_MAX_LENGTH)}  `)).toBeNull();
    expect(draftProblem('a'.repeat(MESSAGE_MAX_LENGTH + 1))).toMatch(/2,000 characters/);
  });
});

describe('countUnreadFromKitchen', () => {
  const mine = message(local(2026, 12, 10, 9));
  const first = message(local(2026, 12, 10, 10), { fromStaff: true });
  const second = message(local(2026, 12, 10, 11), { fromStaff: true });

  it("counts the kitchen's messages since the thread was last read", () => {
    expect(countUnreadFromKitchen([mine, first, second], first.createdAt)).toBe(1);
    expect(countUnreadFromKitchen([mine, first, second], mine.createdAt)).toBe(2);
  });

  it('counts every kitchen message when the thread has never been opened', () => {
    expect(countUnreadFromKitchen([mine, first, second], null)).toBe(2);
  });

  it("never counts the volunteer's own messages", () => {
    expect(countUnreadFromKitchen([mine], null)).toBe(0);
    expect(countUnreadFromKitchen([mine, first, second], second.createdAt)).toBe(0);
  });
});

describe('unreadBadge', () => {
  it('shows nothing when everything is read', () => {
    expect(unreadBadge(0)).toBeNull();
    expect(unreadBadge(-1)).toBeNull();
  });

  it('shows the count, capped so it fits the tab bar', () => {
    expect(unreadBadge(1)).toBe('1');
    expect(unreadBadge(9)).toBe('9');
    expect(unreadBadge(10)).toBe('9+');
    expect(unreadBadge(250)).toBe('9+');
  });
});
