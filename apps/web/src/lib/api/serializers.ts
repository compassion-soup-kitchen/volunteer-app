/**
 * Wire-format mapping for the mobile API (`/api/v1/*`).
 *
 * The mobile app's domain types (apps/mobile/src/types/models.ts) are the
 * contract: dates go out as `YYYY-MM-DD` strings, timestamps as ISO datetimes,
 * and service areas as `{ id, name }` objects. Keep these serializers in sync
 * with the mobile types when either side changes.
 */

import type {
  DashboardData,
  VolunteerHoursData,
} from "@/lib/data/volunteer-dashboard";
import type {
  ScheduleEntry,
  ShiftWeekPage,
  ShiftWithDetails,
} from "@/lib/data/volunteer-shifts";
import type {
  TrainingHistoryItem,
  VolunteerTrainingSession,
} from "@/lib/data/volunteer-training";
import type {
  AnnouncementEvent,
  AnnouncementSummary,
} from "@/lib/data/announcements";
import type { EventSummary } from "@/lib/data/events";
import type { ThreadMessage, VolunteerThread } from "@/lib/data/messages";
import { firstNameOf } from "@/lib/messages";
import type {
  LeavePreview,
  LeaveOverview,
  LeaveRecord,
} from "@/lib/data/leave";
import type { getProfileForUser } from "@/lib/data/volunteer-profile";
import { getMilestones } from "@/lib/milestones";
import { timestampToDateOnly } from "@/lib/date-only";
import type { ApiUser } from "./auth";

/** `Shift.date` is `@db.Date` (UTC midnight), so the ISO date part is exact. */
export function dateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * For columns that are real timestamps rather than `@db.Date` — the calendar
 * day they land on is a question about Wellington, not UTC.
 */
function timestampDay(at: Date): string {
  return timestampToDateOnly(at);
}

// ─── Shifts ─────────────────────────────────────────────

export function serializeShift(shift: ShiftWithDetails) {
  return {
    id: shift.id,
    date: dateOnly(shift.date),
    startTime: shift.startTime,
    endTime: shift.endTime,
    capacity: shift.capacity,
    notes: shift.notes,
    serviceArea: shift.serviceArea,
    signupCount: shift.signupCount,
    userSignupId: shift.userSignupId,
    userSignupStatus: shift.userSignupStatus,
    // Right of first refusal. Older app versions ignore these; the signup
    // endpoint enforces the hold either way.
    offersCloseOn: shift.offersCloseOn ? dateOnly(shift.offersCloseOn) : null,
    heldForOffers: shift.heldForOffers,
    userOfferStatus: shift.userOfferStatus,
    // The day falls in this volunteer's leave. Older app versions ignore it;
    // the signup endpoint refuses the day either way.
    onLeave: shift.userOnLeave,
  };
}

export function serializeShiftWeek(page: ShiftWeekPage) {
  return {
    weekStart: page.weekStart,
    shifts: page.shifts.map(serializeShift),
    nextWeek: page.nextWeek,
  };
}

export function serializeScheduleEntry(entry: ScheduleEntry) {
  return {
    id: entry.id,
    date: dateOnly(entry.date),
    startTime: entry.startTime,
    endTime: entry.endTime,
    areaName: entry.areaName,
    status: entry.status,
  };
}

// ─── Dashboard / Hours ──────────────────────────────────

export function serializeDashboard(data: DashboardData) {
  const rosterShift = (shift: DashboardData["upcomingShifts"][number]) => ({
    id: shift.id,
    date: dateOnly(shift.date),
    startTime: shift.startTime,
    endTime: shift.endTime,
    serviceArea: shift.serviceArea,
    notes: shift.notes,
  });

  return {
    nextShift: data.nextShift ? rosterShift(data.nextShift) : null,
    upcomingShifts: data.upcomingShifts.map(rosterShift),
    openShiftsForYou: data.openShiftsForYou.map((shift) => ({
      id: shift.id,
      date: dateOnly(shift.date),
      startTime: shift.startTime,
      endTime: shift.endTime,
      serviceArea: shift.serviceArea,
      spotsLeft: shift.spotsLeft,
    })),
    hoursThisMonth: data.hoursThisMonth,
    totalHours: data.totalHours,
    mealsThisMonth: data.mealsThisMonth,
    totalMeals: data.totalMeals,
    totalShifts: data.totalShifts,
    milestones: data.milestones,
    leave: data.leave,
  };
}

export function serializeHours(data: VolunteerHoursData) {
  // Already JSON-safe: aggregates, month keys, and milestones only.
  return data;
}

/** Zeroed payloads for users without a volunteer profile yet. */
export function emptyDashboard() {
  return {
    nextShift: null,
    upcomingShifts: [],
    openShiftsForYou: [],
    hoursThisMonth: 0,
    totalHours: 0,
    mealsThisMonth: 0,
    totalMeals: 0,
    totalShifts: 0,
    milestones: getMilestones(0),
    leave: { current: null, next: null },
  };
}

export function emptyHours() {
  return {
    totalHours: 0,
    totalShifts: 0,
    totalMeals: 0,
    hoursThisMonth: 0,
    shiftsThisMonth: 0,
    mealsThisMonth: 0,
    byServiceArea: [],
    byMonth: [],
    milestones: getMilestones(0),
  };
}

// ─── Training ───────────────────────────────────────────

export function serializeTrainingSession(session: VolunteerTrainingSession) {
  return {
    id: session.id,
    // Training types became rows, but the wire format keeps sending the key so
    // installed apps keep matching on INDUCTION / HEALTH_SAFETY / DE_ESCALATION.
    // `typeName` carries the staff-editable label for newer clients.
    type: session.type.key,
    typeName: session.type.name,
    title: session.title,
    description: session.description ?? "",
    date: dateOnly(session.date),
    startTime: session.startTime,
    endTime: session.endTime,
    capacity: session.capacity,
    location: session.location,
    registeredCount: session.registeredCount,
    userAttendanceId: session.userAttendanceId,
    userAttendanceStatus: session.userAttendanceStatus,
  };
}

export function serializeTrainingHistoryItem(item: TrainingHistoryItem) {
  return {
    id: item.id,
    type: item.type.key,
    typeName: item.type.name,
    title: item.title,
    date: dateOnly(item.date),
    status: item.status,
    // `RECORD` is training staff signed off on paper; its status is always
    // ATTENDED, so clients that predate this field still count it as done.
    source: item.source,
  };
}

// ─── Announcements ──────────────────────────────────────

export function serializeAnnouncement(announcement: AnnouncementSummary) {
  return {
    id: announcement.id,
    title: announcement.title,
    body: announcement.body,
    audience: announcement.audience,
    authorName: announcement.authorName ?? "Te Pūaroha",
    publishedAt: announcement.sentAt.toISOString(),
    // The web app has no pinning yet; the mobile feed sorts pinned first.
    pinned: false,
    // The gathering this pānui announces, so the app can offer the reply right
    // there in the feed. Older app versions ignore it.
    event: announcement.event ? serializeEvent(announcement.event) : null,
  };
}

// ─── Events ─────────────────────────────────────────────

/**
 * An event and this reader's own reply to it.
 *
 * `date` and `rsvpDeadline` are `@db.Date` calendar days, so they go out as
 * `YYYY-MM-DD` like every other date on the wire. The tallies are flattened to
 * plain numbers rather than a nested object — the app only ever shows the two.
 */
export function serializeEvent(event: AnnouncementEvent | EventSummary) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    date: dateOnly(event.date),
    startTime: event.startTime,
    endTime: event.endTime,
    location: event.location,
    audience: event.audience,
    status: event.status,
    rsvpEnabled: event.rsvpEnabled,
    rsvpDeadline: event.rsvpDeadline ? dateOnly(event.rsvpDeadline) : null,
    goingCount: event.counts.going,
    maybeCount: event.counts.maybe,
    myResponse: event.myRsvp?.response ?? null,
    myNote: event.myRsvp?.note ?? null,
  };
}

// ─── Profile ────────────────────────────────────────────

type ProfileWithRelations = NonNullable<
  Awaited<ReturnType<typeof getProfileForUser>>
>;

export function serializeProfile(
  profile: ProfileWithRelations,
  user: ApiUser,
  trainingHistory: TrainingHistoryItem[]
) {
  return {
    id: profile.id,
    name: user.name ?? "",
    email: user.email,
    phone: profile.phone,
    address: profile.address,
    dateOfBirth: profile.dateOfBirth
      ? timestampDay(profile.dateOfBirth)
      : null,
    bio: profile.bio,
    skills: profile.skills,
    emergencyContactName: profile.emergencyContactName,
    emergencyContactPhone: profile.emergencyContactPhone,
    emergencyContactRelationship: profile.emergencyContactRelationship,
    status: profile.status,
    mojStatus: profile.mojStatus,
    interests: profile.interests.map((area) => ({
      id: area.id,
      name: area.name,
      description: area.description,
    })),
    memberSince: timestampDay(profile.createdAt),
    trainingHistory: trainingHistory.map(serializeTrainingHistoryItem),
  };
}

// ─── Session user ───────────────────────────────────────

export function serializeSessionUser(user: ApiUser) {
  return {
    id: user.id,
    name: user.name ?? "",
    email: user.email,
    image: user.image,
    role: user.role,
  };
}

// ─── Leave ──────────────────────────────────────────────

export function serializeLeave(leave: LeaveRecord) {
  return {
    id: leave.id,
    startsOn: leave.startsOn,
    endsOn: leave.endsOn,
    reason: leave.reason,
    // Leave staff logged for them reads differently ("Amanda logged this").
    loggedByStaff: leave.loggedBy ? !leave.loggedBy.isSelf : false,
    loggedByName: leave.loggedBy && !leave.loggedBy.isSelf ? leave.loggedBy.name : null,
  };
}

export function serializeLeaveOverview(overview: LeaveOverview | null, today: string) {
  return {
    today: overview?.today ?? today,
    // No volunteer record yet, so there's nothing to take them off.
    canLog: overview !== null,
    current: overview?.current ? serializeLeave(overview.current) : null,
    upcoming: overview?.upcoming.map(serializeLeave) ?? [],
    past: overview?.past.map(serializeLeave) ?? [],
  };
}

export function serializeLeavePreview(preview: LeavePreview) {
  return {
    blocker: preview.blocker,
    shifts: preview.shifts.map((shift) => ({
      shiftId: shift.shiftId,
      date: shift.date,
      startTime: shift.startTime,
      endTime: shift.endTime,
      serviceAreaName: shift.serviceAreaName,
      isRegular: shift.isRegular,
    })),
  };
}

// ─── Messages ───────────────────────────────────────────

export function serializeThreadMessage(message: ThreadMessage) {
  return {
    id: message.id,
    body: message.body,
    fromStaff: message.fromStaff,
    // A first name only: the app shows "Amanda", the thread is with the team.
    // Null on their own messages, and on a reply whose author has since left.
    authorName: message.fromStaff ? firstNameOf(message.authorName) : null,
    createdAt: message.createdAt.toISOString(),
  };
}

export function serializeThread(thread: VolunteerThread) {
  return {
    canMessage: thread.canMessage,
    unread: thread.unread,
    messages: thread.messages.map(serializeThreadMessage),
  };
}
