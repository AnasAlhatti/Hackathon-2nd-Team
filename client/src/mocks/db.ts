/**
 * In-browser mock database (DEMO ONLY).
 * Everything in src/mocks/ is used only when VITE_API_MODE is "mock".
 * Delete the folder once the backend is live; nothing else imports it statically.
 */
import type {
  ApplicationStatus,
  BadgeCode,
  Location,
  NotificationType,
  OrganizationStatus,
  Question,
  Role,
  TaskCategory,
  TaskStatus,
} from '@volunteer-hours/shared'
import { buildSeed } from './seed.ts'

export type DbUser = { id: string; email: string; password: string; role: Role; name: string }
export type DbVolunteer = {
  id: string
  phone: string
  bio: string | null
  skills: string[]
  photoUrl: string | null
  location: Location
}
export type DbOrganization = {
  id: string
  name: string
  email: string
  phone: string
  location: Location
  description: string
  websiteUrl: string | null
  licenseNumber: string
  hasLicenseFile: boolean
  logoUrl: string | null
  status: OrganizationStatus
  statusReason: string | null
  createdAt: string
}
export type DbTask = {
  id: string
  organizationId: string
  title: string
  description: string
  category: TaskCategory
  extraInfo: string | null
  location: Location
  startsAt: string
  endsAt: string
  seats: number
  status: TaskStatus
  statusReason: string | null
  questions: Question[]
  hasApplications: boolean
  createdAt: string
}
export type DbApplication = {
  id: string
  taskId: string
  volunteerId: string
  status: ApplicationStatus
  rejectionReason: string | null
  attendedAt: string | null
  answers: { questionId: string; value: string }[]
  qrToken: string | null
  shortCode: string | null
  createdAt: string
}
export type DbBadge = { volunteerId: string; code: BadgeCode; awardedAt: string; seenAt: string | null }
export type DbNotification = {
  id: string
  userId: string
  type: NotificationType
  message: string
  link: string | null
  readAt: string | null
  createdAt: string
}

export type Db = {
  version: number
  seededAt: string
  users: DbUser[]
  volunteers: DbVolunteer[]
  organizations: DbOrganization[]
  tasks: DbTask[]
  applications: DbApplication[]
  badges: DbBadge[]
  notifications: DbNotification[]
  settings: { relaxScanWindow: boolean }
}

const KEY = 'livo.mockdb'
const VERSION = 3
/** Seeded dates are relative to "now"; reseed when the data gets stale. */
const MAX_AGE_MS = 12 * 3_600_000

let db: Db | null = null

function load(): Db | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Db
    if (parsed.version !== VERSION) return null
    if (Date.now() - Date.parse(parsed.seededAt) > MAX_AGE_MS) return null
    return parsed
  } catch {
    return null
  }
}

export function getDb(): Db {
  if (!db) {
    db = load() ?? { ...buildSeed(new Date()), version: VERSION }
    save()
  }
  return db
}

export function save() {
  if (!db) return
  try {
    // Uploaded files are in-memory blob: URLs that do not survive a reload.
    localStorage.setItem(KEY, JSON.stringify(db, (k, v) => (typeof v === 'string' && v.startsWith('blob:') && k !== 'id' ? null : v)))
  } catch {
    /* storage full or blocked: keep in memory only */
  }
}

export function resetDb() {
  db = { ...buildSeed(new Date()), version: VERSION }
  save()
}

let counter = 0
export function newId(prefix: string) {
  counter += 1
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}`
}
