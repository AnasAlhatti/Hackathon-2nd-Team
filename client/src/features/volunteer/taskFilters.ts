import type { TaskCategory, TaskSummary } from '@volunteer-hours/shared'
import { durationHours } from '../../lib/format.ts'
import { distanceKm, type LatLng } from '../../lib/geo.ts'

/** Client-side filters over GET /api/tasks (the API filters by category only). */
export type TaskFilters = {
  q: string
  category: TaskCategory | 'ALL'
  maxHours: number | null // 1, 2, null = any
  when: 'any' | 'today' | 'tomorrow' | 'week'
  maxKm: number | null
  openOnly: boolean
}

export const DEFAULT_FILTERS: TaskFilters = { q: '', category: 'ALL', maxHours: null, when: 'any', maxKm: null, openOnly: false }

export const TIME_OPTIONS: { value: number | null; label: string }[] = [
  { value: 1, label: 'Up to 1 hour' },
  { value: 2, label: 'Up to 2 hours' },
  { value: 4, label: 'Up to 4 hours' },
  { value: null, label: 'Any length' },
]

export const WHEN_OPTIONS: { value: TaskFilters['when']; label: string }[] = [
  { value: 'any', label: 'Any day' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'week', label: 'Next 7 days' },
]

export const DISTANCE_OPTIONS: { value: number | null; label: string }[] = [
  { value: 2, label: 'Within 2 km' },
  { value: 5, label: 'Within 5 km' },
  { value: 15, label: 'Within 15 km' },
  { value: null, label: 'Any distance' },
]

function dayDiff(iso: string) {
  const a = new Date(iso)
  a.setHours(0, 0, 0, 0)
  const b = new Date()
  b.setHours(0, 0, 0, 0)
  return Math.round((a.getTime() - b.getTime()) / 86_400_000)
}

export function applyFilters(tasks: TaskSummary[], f: TaskFilters, from: LatLng | null) {
  const q = f.q.trim().toLowerCase()
  return tasks.filter((t) => {
    if (f.category !== 'ALL' && t.category !== f.category) return false
    if (f.maxHours !== null && durationHours(t.startsAt, t.endsAt) > f.maxHours) return false
    const d = dayDiff(t.startsAt)
    if (f.when === 'today' && d !== 0) return false
    if (f.when === 'tomorrow' && d !== 1) return false
    if (f.when === 'week' && d > 7) return false
    if (f.openOnly && t.acceptedCount >= t.seats) return false
    if (f.maxKm !== null && from && distanceKm(from, t.location) > f.maxKm) return false
    if (q && ![t.title, t.organization.name, t.location.address].some((s) => s.toLowerCase().includes(q))) return false
    return true
  })
}
