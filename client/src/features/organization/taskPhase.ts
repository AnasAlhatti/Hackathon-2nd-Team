import { SCAN_OPENS_MINUTES_BEFORE, type TaskStatus } from '@volunteer-hours/shared'

export type TaskPhase = 'upcoming' | 'live' | 'ended' | 'closed'

type Timed = { status: TaskStatus; startsAt: string; endsAt: string }

/** Where a task is in its life, from the organization's point of view. */
export function taskPhase(task: Timed, now = Date.now()): TaskPhase {
  if (task.status !== 'PUBLISHED') return 'closed'
  if (now >= Date.parse(task.endsAt)) return 'ended'
  if (now >= Date.parse(task.startsAt)) return 'live'
  return 'upcoming'
}

export function scanOpensAt(startsAt: string) {
  return Date.parse(startsAt) - SCAN_OPENS_MINUTES_BEFORE * 60_000
}

/** QR check-in is allowed from 30 minutes before the start until the end (docs/api.md 5.7). */
export function isScanWindow(task: Timed, now = Date.now()) {
  return task.status === 'PUBLISHED' && now >= scanOpensAt(task.startsAt) && now <= Date.parse(task.endsAt)
}

/** Editing, cancelling, accepting and rejecting are allowed only before the start. */
export const hasStarted = (task: { startsAt: string }, now = Date.now()) => now >= Date.parse(task.startsAt)
