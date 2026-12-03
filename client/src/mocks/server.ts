/**
 * In-browser mock of the LIVO backend (DEMO ONLY).
 *
 * Implements every endpoint in docs/api.md with the same rules and error codes,
 * so the UI behaves the same against mocks and against the real server.
 * The "AI" answers here are simple keyword/template logic, not a model.
 */
import {
  ALLOWED_FILE_TYPES,
  ASK_LIMIT_PER_HOUR,
  ANALYSIS_LIMIT_PER_HOUR,
  BADGES,
  MAX_FILE_BYTES,
  SCAN_OPENS_MINUTES_BEFORE,
  applySchema,
  askSchema,
  createTaskSchema,
  loginSchema,
  reasonSchema,
  recordAttendanceSchema,
  registerOrganizationSchema,
  registerVolunteerSchema,
  rejectApplicationSchema,
  updateOrganizationSchema,
  updateTaskSchema,
  updateVolunteerSchema,
  type Applicant,
  type Application,
  type BadgeCode,
  type ErrorCode,
  type NotificationType,
  type Organization,
  type OrganizationTask,
  type Role,
  type SessionUser,
  type Stats,
  type TaskDetail,
  type TaskSummary,
  type VolunteerProfile,
} from '@volunteer-hours/shared'
import type { RawResponse } from '../lib/api.ts'
import { durationHours, formatHourOfDay, WEEKDAYS } from '../lib/format.ts'
import { getDb, newId, save, type DbApplication, type DbOrganization, type DbTask, type DbUser } from './db.ts'
import { makeShortCode } from './seed.ts'

type MockRequest = { method: string; path: string; body: unknown; file?: File; token: string | null }
type Ctx = { req: MockRequest; params: Record<string, string>; query: URLSearchParams; user: DbUser | null }

class HttpError extends Error {
  status: number
  code: ErrorCode
  details?: unknown
  constructor(status: number, code: ErrorCode, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

const now = () => Date.now()
const nowIso = () => new Date().toISOString()
const started = (t: DbTask) => Date.parse(t.startsAt) <= now()
const ended = (t: DbTask) => Date.parse(t.endsAt) <= now()

// ------------------------------------------------------------------ helpers

function parse<T>(schema: { safeParse: (d: unknown) => { success: true; data: T } | { success: false; error: { issues: unknown[] } } }, data: unknown): T {
  const result = schema.safeParse(data ?? {})
  if (!result.success) throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid input', result.error.issues)
  return result.data
}

function requireUser(ctx: Ctx, ...roles: Role[]): DbUser {
  if (!ctx.user) throw new HttpError(401, 'UNAUTHENTICATED', 'Sign in required')
  if (roles.length && !roles.includes(ctx.user.role)) throw new HttpError(403, 'FORBIDDEN', 'Not allowed')
  return ctx.user
}

function orgOf(id: string) {
  return getDb().organizations.find((o) => o.id === id)
}

function requireApprovedOrg(ctx: Ctx): DbOrganization {
  const user = requireUser(ctx, 'ORGANIZATION')
  const org = orgOf(user.id)!
  if (org.status !== 'APPROVED') throw new HttpError(403, 'ORGANIZATION_NOT_APPROVED', 'Organization is not approved')
  return org
}

function taskOrThrow(id: string) {
  const task = getDb().tasks.find((t) => t.id === id)
  if (!task) throw new HttpError(404, 'NOT_FOUND', 'Task not found')
  return task
}

function ownTask(ctx: Ctx, id: string) {
  const org = requireApprovedOrg(ctx)
  const task = taskOrThrow(id)
  if (task.organizationId !== org.id) throw new HttpError(404, 'NOT_FOUND', 'Task not found')
  return task
}

/** A PENDING application on a task that has started is CANCELLED (docs/api.md 5.6). */
function effectiveStatus(a: DbApplication) {
  if (a.status === 'PENDING') {
    const task = getDb().tasks.find((t) => t.id === a.taskId)
    if (task && started(task)) {
      a.status = 'CANCELLED'
    }
  }
  return a.status
}

function appsFor(taskId: string) {
  return getDb().applications.filter((a) => a.taskId === taskId)
}
function acceptedCount(taskId: string) {
  return appsFor(taskId).filter((a) => effectiveStatus(a) === 'ACCEPTED').length
}

function notify(userId: string, type: NotificationType, message: string, link: string | null) {
  getDb().notifications.unshift({ id: newId('n'), userId, type, message, link, readAt: null, createdAt: nowIso() })
}

// ------------------------------------------------------------------ serializers

function sessionUser(u: DbUser): SessionUser {
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    name: u.role === 'ORGANIZATION' ? (orgOf(u.id)?.name ?? u.name) : u.name,
    organizationStatus: u.role === 'ORGANIZATION' ? (orgOf(u.id)?.status ?? null) : null,
  }
}

function orgSummary(o: DbOrganization) {
  return { id: o.id, name: o.name, logoUrl: o.logoUrl }
}
function orgPublic(o: DbOrganization) {
  return { ...orgSummary(o), description: o.description, websiteUrl: o.websiteUrl }
}
function orgFull(o: DbOrganization): Organization {
  return {
    ...orgPublic(o),
    email: o.email,
    phone: o.phone,
    location: o.location,
    licenseNumber: o.licenseNumber,
    hasLicenseFile: o.hasLicenseFile,
    status: o.status,
    statusReason: o.statusReason,
    createdAt: o.createdAt,
  }
}

function taskSummary(t: DbTask): TaskSummary {
  return {
    id: t.id,
    title: t.title,
    category: t.category,
    location: t.location,
    startsAt: t.startsAt,
    endsAt: t.endsAt,
    seats: t.seats,
    acceptedCount: acceptedCount(t.id),
    status: t.status,
    organization: orgSummary(orgOf(t.organizationId)!),
  }
}

function orgTask(t: DbTask): OrganizationTask {
  return {
    ...taskSummary(t),
    pendingCount: appsFor(t.id).filter((a) => effectiveStatus(a) === 'PENDING').length,
    hasApplications: t.hasApplications,
    statusReason: t.statusReason,
  }
}

function taskDetail(t: DbTask, viewer: DbUser | null): TaskDetail {
  const mine = viewer?.role === 'VOLUNTEER' ? appsFor(t.id).find((a) => a.volunteerId === viewer.id) : undefined
  return {
    ...taskSummary(t),
    description: t.description,
    extraInfo: t.extraInfo,
    statusReason: t.statusReason,
    questions: t.questions,
    hasApplications: t.hasApplications,
    organization: orgPublic(orgOf(t.organizationId)!),
    myApplication: mine ? { id: mine.id, status: effectiveStatus(mine) } : null,
  }
}

function application(a: DbApplication): Application {
  const task = getDb().tasks.find((t) => t.id === a.taskId)!
  const status = effectiveStatus(a)
  return {
    id: a.id,
    taskId: a.taskId,
    status,
    rejectionReason: a.rejectionReason,
    attendedAt: a.attendedAt,
    absent: status === 'ACCEPTED' && ended(task) && !a.attendedAt,
    createdAt: a.createdAt,
  }
}

function volunteerStats(volunteerId: string) {
  const db = getDb()
  let totalHours = 0
  let attendedCount = 0
  let absentCount = 0
  const orgs = new Set<string>()
  for (const a of db.applications.filter((x) => x.volunteerId === volunteerId)) {
    const task = db.tasks.find((t) => t.id === a.taskId)!
    if (a.attendedAt) {
      attendedCount += 1
      totalHours += durationHours(task.startsAt, task.endsAt)
      orgs.add(task.organizationId)
    } else if (effectiveStatus(a) === 'ACCEPTED' && ended(task)) {
      absentCount += 1
    }
  }
  return { totalHours: Math.round(totalHours * 100) / 100, attendedCount, absentCount, organizations: orgs.size }
}

function volunteerProfile(id: string): VolunteerProfile {
  const db = getDb()
  const u = db.users.find((x) => x.id === id)!
  const v = db.volunteers.find((x) => x.id === id)!
  const { totalHours, attendedCount, absentCount } = volunteerStats(id)
  return {
    id,
    name: u.name,
    email: u.email,
    phone: v.phone,
    bio: v.bio,
    skills: v.skills,
    photoUrl: v.photoUrl,
    location: v.location,
    stats: { totalHours, attendedCount, absentCount },
    badges: db.badges.filter((b) => b.volunteerId === id).map((b) => ({ code: b.code, awardedAt: b.awardedAt })),
  }
}

function hasTimeConflict(a: DbApplication) {
  const db = getDb()
  const task = db.tasks.find((t) => t.id === a.taskId)!
  return db.applications.some((other) => {
    if (other.id === a.id || other.volunteerId !== a.volunteerId || effectiveStatus(other) !== 'ACCEPTED') return false
    const t = db.tasks.find((x) => x.id === other.taskId)!
    return Date.parse(t.startsAt) < Date.parse(task.endsAt) && Date.parse(task.startsAt) < Date.parse(t.endsAt)
  })
}

function awardBadges(volunteerId: string) {
  const db = getDb()
  const stats = volunteerStats(volunteerId)
  const metric = { attendedTasks: stats.attendedCount, hours: stats.totalHours, organizations: stats.organizations }
  for (const [code, rule] of Object.entries(BADGES) as [BadgeCode, (typeof BADGES)[BadgeCode]][]) {
    if (db.badges.some((b) => b.volunteerId === volunteerId && b.code === code)) continue
    if (metric[rule.metric] >= rule.target) {
      db.badges.push({ volunteerId, code, awardedAt: nowIso(), seenAt: null })
      notify(volunteerId, 'BADGE_AWARDED', `You earned the “${rule.name}” badge.`, '/volunteer/impact')
    }
  }
}

function cancelOpenApplications(tasks: DbTask[], notifyType: NotificationType, message: (t: DbTask) => string) {
  for (const task of tasks) {
    if (ended(task)) continue
    for (const a of appsFor(task.id)) {
      const s = effectiveStatus(a)
      if ((s === 'PENDING' || s === 'ACCEPTED') && !a.attendedAt) {
        a.status = 'CANCELLED'
        notify(a.volunteerId, notifyType, message(task), '/volunteer/applications')
      }
    }
  }
}

function checkFile(file: File | undefined, imagesOnly = false) {
  if (!file) throw new HttpError(400, 'BAD_REQUEST', 'File is required')
  if (file.size > MAX_FILE_BYTES) throw new HttpError(413, 'FILE_TOO_LARGE', 'File larger than 5MB')
  const allowed: readonly string[] = imagesOnly ? ['image/jpeg', 'image/png'] : ALLOWED_FILE_TYPES
  if (!allowed.includes(file.type)) throw new HttpError(415, 'UNSUPPORTED_FILE_TYPE', 'Unsupported file type')
  return URL.createObjectURL(file)
}

const licenseFiles = new Map<string, string>()

function sampleLicense(o: DbOrganization) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 600"><rect width="840" height="600" fill="#f8f5ef"/><rect x="24" y="24" width="792" height="552" fill="none" stroke="#17483d" stroke-width="4" rx="18"/><text x="420" y="120" font-family="Georgia,serif" font-size="40" text-anchor="middle" fill="#17483d">Certificate of Registration</text><text x="420" y="170" font-family="Arial" font-size="18" text-anchor="middle" fill="#65756f">DEMO DOCUMENT – NOT A REAL LICENCE</text><text x="420" y="270" font-family="Georgia,serif" font-size="34" text-anchor="middle" fill="#142d29">${o.name}</text><text x="420" y="330" font-family="Arial" font-size="22" text-anchor="middle" fill="#142d29">Licence no. ${o.licenseNumber}</text><text x="420" y="380" font-family="Arial" font-size="18" text-anchor="middle" fill="#65756f">${o.location.address}</text><circle cx="680" cy="480" r="56" fill="none" stroke="#f08f65" stroke-width="5"/><text x="680" y="488" font-family="Arial" font-size="18" text-anchor="middle" fill="#f08f65">SEAL</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

// ------------------------------------------------------------------ rate limits (assistants)
const hits = new Map<string, number[]>()
function rateLimit(key: string, limit: number) {
  const hourAgo = now() - 3_600_000
  const list = (hits.get(key) ?? []).filter((t) => t > hourAgo)
  if (list.length >= limit) throw new HttpError(429, 'RATE_LIMITED', 'Too many requests')
  list.push(now())
  hits.set(key, list)
}

// ------------------------------------------------------------------ mock "AI"
const STOP = new Set('the a an is are do does can i my me to of for in on at and or there any will be with what how should bring need have it this that you your we'.split(' '))
const SYNONYMS: Record<string, string[]> = {
  park: ['parking', 'car park', 'lot'],
  parking: ['parking', 'car park', 'lot'],
  car: ['parking', 'car', 'shuttle', 'transportation'],
  bring: ['bring', 'provided', 'wear'],
  wear: ['wear', 'clothes', 'shoes'],
  friend: ['friend'],
  transport: ['transportation', 'shuttle'],
  transportation: ['transportation', 'shuttle'],
  bus: ['transportation', 'shuttle'],
  experience: ['experience', 'training', 'no experience'],
  age: ['older', 'age'],
  old: ['older', 'age'],
  food: ['snack', 'water', 'tea'],
  eat: ['snack', 'water', 'tea'],
  late: ['arrive', 'early'],
  time: ['arrive', 'early'],
}

function mockAnswer(task: DbTask, question: string) {
  const org = orgOf(task.organizationId)!
  const source = [task.extraInfo ?? '', task.description, org.description].join(' ')
  const sentences = source.split(/(?<=[.!?])\s+/).filter(Boolean)
  const words = question.toLowerCase().replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w))
  const needles = new Set<string>()
  for (const w of words) {
    needles.add(w.replace(/s$/, ''))
    for (const s of SYNONYMS[w] ?? []) needles.add(s)
  }
  const scored = sentences
    .map((s) => ({ s, score: [...needles].filter((n) => s.toLowerCase().includes(n)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
  if (!scored.length) return null
  return scored
    .slice(0, 2)
    .map((x) => x.s)
    .join(' ')
}

function buildStats(org: DbOrganization, period: '30d' | 'all'): Stats {
  const db = getDb()
  const from = now() - 30 * 86_400_000
  const tasks = db.tasks.filter(
    (t) => t.organizationId === org.id && (period === 'all' || (Date.parse(t.startsAt) >= from && started(t))),
  )
  const byWeekday = Array.from({ length: 7 }, (_, weekday) => ({ weekday, applications: 0 }))
  const byHour = Array.from({ length: 24 }, (_, hour) => ({ hour, applications: 0 }))
  let applications = 0
  let accepted = 0
  let rejected = 0
  let attended = 0
  let absent = 0
  let totalHours = 0
  const taskBreakdown = tasks
    .slice()
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    .map((t) => {
      const apps = appsFor(t.id).map(application)
      const row = {
        taskId: t.id,
        title: t.title,
        startsAt: t.startsAt,
        seats: t.seats,
        applications: apps.length,
        accepted: apps.filter((a) => a.status === 'ACCEPTED').length,
        attended: apps.filter((a) => a.attendedAt).length,
        absent: apps.filter((a) => a.absent).length,
      }
      const start = new Date(t.startsAt)
      byWeekday[start.getDay()].applications += row.applications
      byHour[start.getHours()].applications += row.applications
      applications += row.applications
      accepted += row.accepted
      rejected += apps.filter((a) => a.status === 'REJECTED').length
      attended += row.attended
      absent += row.absent
      totalHours += row.attended * durationHours(t.startsAt, t.endsAt)
      return row
    })
  return {
    period,
    tasks: tasks.length,
    applications,
    accepted,
    rejected,
    acceptanceRate: applications ? accepted / applications : null,
    attended,
    absent,
    attendanceRate: attended + absent ? attended / (attended + absent) : null,
    totalHours: Math.round(totalHours * 10) / 10,
    byWeekday,
    byHour,
    taskBreakdown,
  }
}

function buildAnalysis(stats: Stats) {
  const topDay = stats.byWeekday.reduce((a, b) => (b.applications > a.applications ? b : a))
  const topHour = stats.byHour.reduce((a, b) => (b.applications > a.applications ? b : a))
  const att = Math.round((stats.attendanceRate ?? 0) * 100)
  const acc = Math.round((stats.acceptanceRate ?? 0) * 100)
  const scope = stats.period === '30d' ? 'In the last 30 days' : 'Since you joined'
  const summary = `${scope} you ran ${stats.tasks} tasks that drew ${stats.applications} applications. You accepted ${acc}% of applicants, and ${att}% of accepted volunteers showed up, giving ${stats.totalHours} verified volunteer hours. ${WEEKDAYS[topDay.weekday]} tasks attract the most applications, especially those starting around ${formatHourOfDay(topHour.hour)}.`
  const recommendations = [
    `Schedule your larger tasks on ${WEEKDAYS[topDay.weekday]}s around ${formatHourOfDay(topHour.hour)}, when volunteers apply most.`,
    att < 90
      ? `About ${100 - att}% of accepted volunteers did not attend. Accept one or two extra applicants for popular tasks and remind volunteers the day before.`
      : 'Attendance is strong. Keep confirming details in the task’s extra information so volunteers arrive prepared.',
    acc < 70
      ? 'Many applicants are turned away. Add seats or split popular tasks into two shorter sessions so more people can take part.'
      : 'Most applicants are accepted. Add clear questions to your tasks to pick the best fit as demand grows.',
  ] as [string, string, string]
  return { summary, recommendations }
}

// ------------------------------------------------------------------ routes

type Handler = (ctx: Ctx) => { status?: number; body?: unknown } | void
const routes: [method: string, pattern: string, handler: Handler][] = []
const on = (method: string, pattern: string, handler: Handler) => routes.push([method, pattern, handler])

// 5.1 auth
on('GET', '/health', () => ({ body: { status: 'ok' } }))

on('POST', '/auth/login', ({ req }) => {
  const input = parse(loginSchema, req.body)
  const user = getDb().users.find((u) => u.email === input.email && u.password === input.password)
  if (!user) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Wrong email or password')
  return { body: { token: `mock-token.${user.id}`, user: sessionUser(user) } }
})

on('POST', '/auth/register/volunteer', ({ req }) => {
  const input = parse(registerVolunteerSchema, req.body)
  const db = getDb()
  if (db.users.some((u) => u.email === input.email)) throw new HttpError(409, 'EMAIL_TAKEN', 'Email taken')
  const id = newId('v')
  db.users.push({ id, email: input.email, password: input.password, role: 'VOLUNTEER', name: input.name })
  db.volunteers.push({ id, phone: input.phone, bio: null, skills: [], photoUrl: null, location: input.location })
  const user = db.users.at(-1)!
  return { status: 201, body: { token: `mock-token.${id}`, user: sessionUser(user) } }
})

on('POST', '/auth/register/organization', ({ req }) => {
  const input = parse(registerOrganizationSchema, req.body)
  const db = getDb()
  if (db.users.some((u) => u.email === input.email)) throw new HttpError(409, 'EMAIL_TAKEN', 'Email taken')
  const id = newId('o')
  db.users.push({ id, email: input.email, password: input.password, role: 'ORGANIZATION', name: input.name })
  db.organizations.push({
    id,
    name: input.name,
    email: input.email,
    phone: input.phone,
    location: input.location,
    description: input.description,
    websiteUrl: input.websiteUrl ?? null,
    licenseNumber: input.licenseNumber,
    hasLicenseFile: false,
    logoUrl: null,
    status: 'PENDING',
    statusReason: null,
    createdAt: nowIso(),
  })
  for (const admin of db.users.filter((u) => u.role === 'ADMIN')) {
    notify(admin.id, 'ORGANIZATION_PENDING', `${input.name} registered and is waiting for review.`, '/admin/organizations')
  }
  return { status: 201, body: { token: `mock-token.${id}`, user: sessionUser(db.users.at(-1)!) } }
})

on('GET', '/auth/me', (ctx) => ({ body: { user: sessionUser(requireUser(ctx)) } }))

// 5.2 volunteer
on('GET', '/volunteers/me', (ctx) => ({ body: volunteerProfile(requireUser(ctx, 'VOLUNTEER').id) }))

on('PATCH', '/volunteers/me', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const input = parse(updateVolunteerSchema, ctx.req.body)
  const v = getDb().volunteers.find((x) => x.id === user.id)!
  if (input.name) user.name = input.name
  if (input.phone) v.phone = input.phone
  if (input.bio !== undefined) v.bio = input.bio
  if (input.skills) v.skills = input.skills
  if (input.location) v.location = input.location
  return { body: volunteerProfile(user.id) }
})

on('GET', '/volunteers/me/applications', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const db = getDb()
  const items = db.applications
    .filter((a) => a.volunteerId === user.id)
    .map((a) => ({ ...application(a), task: taskSummary(db.tasks.find((t) => t.id === a.taskId)!) }))
    .sort((a, b) => Date.parse(b.task.startsAt) - Date.parse(a.task.startsAt))
  return { body: { items } }
})

on('GET', '/volunteers/me/badges', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const stats = volunteerStats(user.id)
  const metric = { attendedTasks: stats.attendedCount, hours: stats.totalHours, organizations: stats.organizations }
  const items = (Object.entries(BADGES) as [BadgeCode, (typeof BADGES)[BadgeCode]][]).map(([code, rule]) => {
    const earned = getDb().badges.find((b) => b.volunteerId === user.id && b.code === code)
    return {
      code,
      current: Math.min(metric[rule.metric], rule.target),
      target: rule.target,
      awardedAt: earned?.awardedAt ?? null,
      seenAt: earned?.seenAt ?? null,
    }
  })
  return { body: { items } }
})

on('POST', '/volunteers/me/badges/:code/seen', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const badge = getDb().badges.find((b) => b.volunteerId === user.id && b.code === ctx.params.code)
  if (!badge) throw new HttpError(404, 'NOT_FOUND', 'Badge not earned')
  badge.seenAt ??= nowIso()
  return { status: 204 }
})

on('PUT', '/volunteers/me/photo', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const url = checkFile(ctx.req.file, true)
  getDb().volunteers.find((x) => x.id === user.id)!.photoUrl = url
  return { body: { url } }
})

// 5.3 / 5.4 organization
on('GET', '/organizations/me', (ctx) => ({ body: orgFull(orgOf(requireUser(ctx, 'ORGANIZATION').id)!) }))

on('PATCH', '/organizations/me', (ctx) => {
  const org = orgOf(requireUser(ctx, 'ORGANIZATION').id)!
  const input = parse(updateOrganizationSchema, ctx.req.body)
  if (org.status === 'SUSPENDED') throw new HttpError(409, 'INVALID_STATE', 'Suspended organizations cannot edit')
  if (org.status === 'APPROVED' && input.licenseNumber !== undefined && input.licenseNumber !== org.licenseNumber) {
    throw new HttpError(409, 'FIELD_LOCKED', 'Licence number is locked once approved')
  }
  Object.assign(org, Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined)))
  const user = getDb().users.find((u) => u.id === org.id)!
  user.name = org.name
  return { body: orgFull(org) }
})

on('POST', '/organizations/me/resubmit', (ctx) => {
  const org = orgOf(requireUser(ctx, 'ORGANIZATION').id)!
  if (org.status !== 'REJECTED') throw new HttpError(409, 'INVALID_STATE', 'Only rejected organizations can resubmit')
  org.status = 'PENDING'
  org.statusReason = null
  for (const admin of getDb().users.filter((u) => u.role === 'ADMIN')) {
    notify(admin.id, 'ORGANIZATION_PENDING', `${org.name} resubmitted and is waiting for review.`, '/admin/organizations')
  }
  return { body: orgFull(org) }
})

on('GET', '/organizations/me/tasks', (ctx) => {
  const org = requireApprovedOrg(ctx)
  const items = getDb()
    .tasks.filter((t) => t.organizationId === org.id)
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    .map(orgTask)
  return { body: { items } }
})

on('PUT', '/organizations/me/license', (ctx) => {
  const org = orgOf(requireUser(ctx, 'ORGANIZATION').id)!
  licenseFiles.set(org.id, checkFile(ctx.req.file))
  org.hasLicenseFile = true
  return { status: 204 }
})

on('PUT', '/organizations/me/logo', (ctx) => {
  const org = orgOf(requireUser(ctx, 'ORGANIZATION').id)!
  org.logoUrl = checkFile(ctx.req.file, true)
  return { body: { url: org.logoUrl } }
})

on('GET', '/organizations/:id/license', (ctx) => {
  const user = requireUser(ctx, 'ADMIN', 'ORGANIZATION')
  if (user.role === 'ORGANIZATION' && user.id !== ctx.params.id) throw new HttpError(404, 'NOT_FOUND', 'Not found')
  const org = orgOf(ctx.params.id)
  if (!org || !org.hasLicenseFile) throw new HttpError(404, 'NOT_FOUND', 'No licence file')
  return { body: { url: licenseFiles.get(org.id) ?? sampleLicense(org) } }
})

// 5.5 tasks
on('GET', '/tasks', (ctx) => {
  const category = ctx.query.get('category')
  const items = getDb()
    .tasks.filter(
      (t) =>
        t.status === 'PUBLISHED' &&
        orgOf(t.organizationId)?.status === 'APPROVED' &&
        !started(t) &&
        (!category || t.category === category),
    )
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .map(taskSummary)
  return { body: { items } }
})

on('GET', '/tasks/:id', (ctx) => {
  const task = taskOrThrow(ctx.params.id)
  const visible = task.status === 'PUBLISHED' && orgOf(task.organizationId)?.status === 'APPROVED'
  if (!visible) {
    const u = ctx.user
    const allowed =
      u &&
      (u.role === 'ADMIN' ||
        u.id === task.organizationId ||
        (u.role === 'VOLUNTEER' && appsFor(task.id).some((a) => a.volunteerId === u.id)))
    if (!allowed) throw new HttpError(404, 'NOT_FOUND', 'Task not found')
  }
  return { body: taskDetail(task, ctx.user) }
})

function validateTaskTimes(startsAt: string, endsAt: string) {
  const s = new Date(startsAt)
  const e = new Date(endsAt)
  if (e <= s) throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid input', [{ path: ['endsAt'], message: 'End time must be after the start time' }])
  if (s.toDateString() !== e.toDateString())
    throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid input', [{ path: ['endsAt'], message: 'The task must start and end on the same day' }])
  if (s.getTime() <= now()) throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid input', [{ path: ['startsAt'], message: 'The start time must be in the future' }])
}

on('POST', '/tasks', (ctx) => {
  const org = requireApprovedOrg(ctx)
  const input = parse(createTaskSchema, ctx.req.body)
  validateTaskTimes(input.startsAt, input.endsAt)
  const task: DbTask = {
    id: newId('t'),
    organizationId: org.id,
    ...input,
    questions: input.questions.map((q) => ({ ...q, id: newId('q') })),
    status: 'PUBLISHED',
    statusReason: null,
    hasApplications: false,
    createdAt: nowIso(),
  }
  getDb().tasks.push(task)
  return { status: 201, body: taskDetail(task, ctx.user) }
})

on('PATCH', '/tasks/:id', (ctx) => {
  const task = ownTask(ctx, ctx.params.id)
  const input = parse(updateTaskSchema, ctx.req.body)
  if (started(task) || task.status !== 'PUBLISHED') throw new HttpError(409, 'TASK_NOT_OPEN', 'Task is not open')
  const changed = Object.entries(input).filter(([, v]) => v !== undefined)
  if (task.hasApplications) {
    const locked = changed.find(([k, v]) => !['description', 'extraInfo', 'seats'].includes(k) && JSON.stringify(v) !== JSON.stringify((task as Record<string, unknown>)[k]))
    if (locked && locked[0] !== 'questions') throw new HttpError(409, 'FIELD_LOCKED', `${locked[0]} is locked`)
    if (locked && locked[0] === 'questions') {
      const before = task.questions.map(({ text, type, options, required }) => ({ text, type, options, required }))
      if (JSON.stringify(before) !== JSON.stringify(input.questions)) throw new HttpError(409, 'FIELD_LOCKED', 'questions are locked')
    }
  }
  if (input.seats !== undefined && input.seats < acceptedCount(task.id)) {
    throw new HttpError(409, 'SEATS_BELOW_ACCEPTED', 'Seats below accepted')
  }
  const nextStart = input.startsAt ?? task.startsAt
  const nextEnd = input.endsAt ?? task.endsAt
  if (input.startsAt || input.endsAt) validateTaskTimes(nextStart, nextEnd)
  const { questions, ...rest } = input
  Object.assign(task, Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)))
  if (questions && !task.hasApplications) task.questions = questions.map((q) => ({ ...q, id: newId('q') }))
  return { body: taskDetail(task, ctx.user) }
})

on('DELETE', '/tasks/:id', (ctx) => {
  const task = ownTask(ctx, ctx.params.id)
  if (task.hasApplications) throw new HttpError(409, 'TASK_HAS_APPLICATIONS', 'Task has applications')
  const db = getDb()
  db.tasks = db.tasks.filter((t) => t.id !== task.id)
  return { status: 204 }
})

on('POST', '/tasks/:id/cancel', (ctx) => {
  const task = ownTask(ctx, ctx.params.id)
  if (started(task) || task.status !== 'PUBLISHED') throw new HttpError(409, 'TASK_NOT_OPEN', 'Task is not open')
  task.status = 'CANCELLED'
  const org = orgOf(task.organizationId)!
  cancelOpenApplications([task], 'TASK_CANCELLED', (t) => `${org.name} cancelled “${t.title}”. Your application was cancelled.`)
  return { body: taskDetail(task, ctx.user) }
})

// 5.6 applications
on('POST', '/tasks/:taskId/applications', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const task = taskOrThrow(ctx.params.taskId)
  const input = parse(applySchema, ctx.req.body)
  if (task.status !== 'PUBLISHED' || started(task) || orgOf(task.organizationId)?.status !== 'APPROVED') {
    throw new HttpError(409, 'TASK_NOT_OPEN', 'Task is not open')
  }
  const existing = appsFor(task.id).find((a) => a.volunteerId === user.id)
  if (existing) {
    const s = effectiveStatus(existing)
    if (s === 'PENDING' || s === 'ACCEPTED') throw new HttpError(409, 'ALREADY_APPLIED', 'Already applied')
    if (s === 'REJECTED') throw new HttpError(409, 'APPLICATION_REJECTED', 'Previously rejected')
  }
  if (acceptedCount(task.id) >= task.seats) throw new HttpError(409, 'TASK_FULL', 'Task is full')
  for (const q of task.questions) {
    const answer = input.answers.find((a) => a.questionId === q.id)
    const issue = (message: string) => new HttpError(400, 'VALIDATION_ERROR', 'Invalid input', [{ path: ['answers', q.id], message }])
    if (!answer) {
      if (q.required) throw issue('This question is required')
      continue
    }
    if (q.type === 'YES_NO' && !['yes', 'no'].includes(answer.value)) throw issue('Answer yes or no')
    if (q.type === 'CHOICE' && !q.options.includes(answer.value)) throw issue('Pick one of the options')
  }
  task.hasApplications = true
  let app: DbApplication
  if (existing) {
    existing.status = 'PENDING'
    existing.answers = input.answers
    existing.rejectionReason = null
    existing.createdAt = nowIso()
    app = existing
  } else {
    app = {
      id: newId('a'),
      taskId: task.id,
      volunteerId: user.id,
      status: 'PENDING',
      rejectionReason: null,
      attendedAt: null,
      answers: input.answers,
      qrToken: null,
      shortCode: null,
      createdAt: nowIso(),
    }
    getDb().applications.push(app)
  }
  notify(task.organizationId, 'APPLICATION_RECEIVED', `${user.name} applied to “${task.title}”.`, `/org/tasks/${task.id}`)
  return { status: 201, body: application(app) }
})

on('GET', '/tasks/:taskId/applications', (ctx) => {
  const task = ownTask(ctx, ctx.params.taskId)
  const items: Applicant[] = appsFor(task.id).map((a) => ({
    ...application(a),
    volunteer: volunteerProfile(a.volunteerId),
    answers: a.answers.map((ans) => ({
      ...ans,
      question: task.questions.find((q) => q.id === ans.questionId)?.text ?? 'Question',
    })),
    hasTimeConflict: effectiveStatus(a) === 'PENDING' && hasTimeConflict(a),
  }))
  return { body: { items } }
})

function appForOrg(ctx: Ctx) {
  const org = requireApprovedOrg(ctx)
  const app = getDb().applications.find((a) => a.id === ctx.params.id)
  const task = app && getDb().tasks.find((t) => t.id === app.taskId)
  if (!app || !task || task.organizationId !== org.id) throw new HttpError(404, 'NOT_FOUND', 'Application not found')
  return { app, task, org }
}

on('POST', '/applications/:id/accept', (ctx) => {
  const { app, task, org } = appForOrg(ctx)
  if (effectiveStatus(app) !== 'PENDING') throw new HttpError(409, 'INVALID_STATE', 'Not pending')
  if (started(task) || task.status !== 'PUBLISHED') throw new HttpError(409, 'TASK_NOT_OPEN', 'Task is not open')
  if (acceptedCount(task.id) >= task.seats) throw new HttpError(409, 'TASK_FULL', 'Task is full')
  if (hasTimeConflict(app)) throw new HttpError(409, 'TIME_CONFLICT', 'Time conflict')
  app.status = 'ACCEPTED'
  const seq = getDb().applications.indexOf(app) + 101
  app.qrToken = `qr.${task.id}.${app.volunteerId}.${Date.now().toString(36)}`
  app.shortCode = makeShortCode(seq + Date.now() % 997)
  notify(app.volunteerId, 'APPLICATION_ACCEPTED', `${org.name} accepted you for “${task.title}”.`, '/volunteer/applications')
  return { body: application(app) }
})

on('POST', '/applications/:id/reject', (ctx) => {
  const { app, task, org } = appForOrg(ctx)
  const input = parse(rejectApplicationSchema, ctx.req.body)
  if (effectiveStatus(app) !== 'PENDING') throw new HttpError(409, 'INVALID_STATE', 'Not pending')
  if (started(task) || task.status !== 'PUBLISHED') throw new HttpError(409, 'TASK_NOT_OPEN', 'Task is not open')
  app.status = 'REJECTED'
  app.rejectionReason = input.reason ?? null
  notify(app.volunteerId, 'APPLICATION_REJECTED', `${org.name} did not accept your application for “${task.title}”.`, '/volunteer/applications')
  return { body: application(app) }
})

on('POST', '/applications/:id/withdraw', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const app = getDb().applications.find((a) => a.id === ctx.params.id && a.volunteerId === user.id)
  if (!app) throw new HttpError(404, 'NOT_FOUND', 'Application not found')
  const task = taskOrThrow(app.taskId)
  const s = effectiveStatus(app)
  if (s !== 'PENDING' && s !== 'ACCEPTED') throw new HttpError(409, 'INVALID_STATE', 'Cannot withdraw')
  if (started(task)) throw new HttpError(409, 'TASK_NOT_OPEN', 'Task has started')
  app.status = 'WITHDRAWN'
  app.qrToken = null
  app.shortCode = null
  if (s === 'ACCEPTED') {
    notify(task.organizationId, 'APPLICATION_WITHDRAWN', `${user.name} withdrew from “${task.title}”. A seat is open again.`, `/org/tasks/${task.id}`)
  }
  return { body: application(app) }
})

// 5.7 attendance
on('GET', '/applications/:id/qr', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const app = getDb().applications.find((a) => a.id === ctx.params.id && a.volunteerId === user.id)
  if (!app) throw new HttpError(404, 'NOT_FOUND', 'Application not found')
  if (effectiveStatus(app) !== 'ACCEPTED' || !app.qrToken || !app.shortCode) throw new HttpError(409, 'INVALID_STATE', 'Not accepted')
  return { body: { qrToken: app.qrToken, shortCode: app.shortCode } }
})

on('POST', '/tasks/:taskId/attendance', (ctx) => {
  const task = ownTask(ctx, ctx.params.taskId)
  const input = parse(recordAttendanceSchema, ctx.req.body)
  const app = appsFor(task.id).find((a) =>
    'qrToken' in input ? a.qrToken === input.qrToken : a.shortCode === input.shortCode,
  )
  if (!app || effectiveStatus(app) !== 'ACCEPTED') throw new HttpError(404, 'INVALID_CODE', 'Code does not belong to this task')
  if (app.attendedAt) throw new HttpError(409, 'ALREADY_ATTENDED', 'Already attended')
  const opens = Date.parse(task.startsAt) - SCAN_OPENS_MINUTES_BEFORE * 60_000
  const inWindow = now() >= opens && now() <= Date.parse(task.endsAt)
  if (!inWindow && !getDb().settings.relaxScanWindow) throw new HttpError(409, 'OUTSIDE_SCAN_WINDOW', 'Outside scan window')
  app.attendedAt = nowIso()
  const hours = durationHours(task.startsAt, task.endsAt)
  const u = getDb().users.find((x) => x.id === app.volunteerId)!
  const v = getDb().volunteers.find((x) => x.id === app.volunteerId)!
  notify(app.volunteerId, 'ATTENDANCE_RECORDED', `Your attendance at “${task.title}” was recorded: ${hours} hours added.`, '/volunteer/impact')
  awardBadges(app.volunteerId)
  return { body: { applicationId: app.id, volunteer: { id: u.id, name: u.name, photoUrl: v.photoUrl }, attendedAt: app.attendedAt, hours } }
})

// 5.8 admin
on('GET', '/admin/organizations', (ctx) => {
  requireUser(ctx, 'ADMIN')
  const status = ctx.query.get('status')
  const db = getDb()
  const items = db.organizations
    .filter((o) => !status || o.status === status)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((o) => ({ ...orgFull(o), taskCount: db.tasks.filter((t) => t.organizationId === o.id).length }))
  return { body: { items } }
})

function adminOrg(ctx: Ctx, required: DbOrganization['status']) {
  requireUser(ctx, 'ADMIN')
  const org = orgOf(ctx.params.id)
  if (!org) throw new HttpError(404, 'NOT_FOUND', 'Not found')
  if (org.status !== required) throw new HttpError(409, 'INVALID_STATE', 'Wrong status')
  return org
}

on('POST', '/admin/organizations/:id/approve', (ctx) => {
  const org = adminOrg(ctx, 'PENDING')
  org.status = 'APPROVED'
  org.statusReason = null
  notify(org.id, 'ORGANIZATION_APPROVED', 'Your organization was approved. You can now publish tasks.', '/org')
  return { body: orgFull(org) }
})
on('POST', '/admin/organizations/:id/reject', (ctx) => {
  const org = adminOrg(ctx, 'PENDING')
  const { reason } = parse(reasonSchema, ctx.req.body)
  org.status = 'REJECTED'
  org.statusReason = reason
  notify(org.id, 'ORGANIZATION_REJECTED', 'Your organization was not approved. See the reason and resubmit.', '/org/status')
  return { body: orgFull(org) }
})
on('POST', '/admin/organizations/:id/suspend', (ctx) => {
  const org = adminOrg(ctx, 'APPROVED')
  const { reason } = parse(reasonSchema, ctx.req.body)
  org.status = 'SUSPENDED'
  org.statusReason = reason
  const tasks = getDb().tasks.filter((t) => t.organizationId === org.id)
  cancelOpenApplications(tasks, 'TASK_CANCELLED', (t) => `“${t.title}” is no longer available. Your application was cancelled.`)
  notify(org.id, 'ORGANIZATION_SUSPENDED', 'Your organization was suspended. See the reason on your status page.', '/org/status')
  return { body: orgFull(org) }
})
on('POST', '/admin/organizations/:id/reactivate', (ctx) => {
  const org = adminOrg(ctx, 'SUSPENDED')
  org.status = 'APPROVED'
  org.statusReason = null
  notify(org.id, 'ORGANIZATION_APPROVED', 'Your organization was reactivated.', '/org')
  return { body: orgFull(org) }
})

on('GET', '/admin/tasks', (ctx) => {
  requireUser(ctx, 'ADMIN')
  const items = getDb()
    .tasks.slice()
    .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    .map(orgTask)
  return { body: { items } }
})
on('POST', '/admin/tasks/:id/suspend', (ctx) => {
  requireUser(ctx, 'ADMIN')
  const task = taskOrThrow(ctx.params.id)
  const { reason } = parse(reasonSchema, ctx.req.body)
  if (task.status !== 'PUBLISHED') throw new HttpError(409, 'INVALID_STATE', 'Wrong status')
  task.status = 'SUSPENDED'
  task.statusReason = reason
  cancelOpenApplications([task], 'TASK_SUSPENDED', (t) => `“${t.title}” was suspended by LIVO. Your application was cancelled.`)
  notify(task.organizationId, 'TASK_SUSPENDED', `“${task.title}” was suspended: ${reason}`, `/org/tasks/${task.id}`)
  return { body: orgTask(task) }
})
on('POST', '/admin/tasks/:id/reactivate', (ctx) => {
  requireUser(ctx, 'ADMIN')
  const task = taskOrThrow(ctx.params.id)
  if (task.status !== 'SUSPENDED') throw new HttpError(409, 'INVALID_STATE', 'Wrong status')
  task.status = 'PUBLISHED'
  task.statusReason = null
  return { body: orgTask(task) }
})

// 5.9 notifications
on('GET', '/notifications', (ctx) => {
  const user = requireUser(ctx)
  const mine = getDb()
    .notifications.filter((n) => n.userId === user.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  return {
    body: {
      items: mine.slice(0, 50).map(({ userId: _u, ...n }) => n),
      unreadCount: mine.filter((n) => !n.readAt).length,
    },
  }
})
on('POST', '/notifications/read-all', (ctx) => {
  const user = requireUser(ctx)
  for (const n of getDb().notifications) if (n.userId === user.id && !n.readAt) n.readAt = nowIso()
  return { status: 204 }
})
on('POST', '/notifications/:id/read', (ctx) => {
  const user = requireUser(ctx)
  const n = getDb().notifications.find((x) => x.id === ctx.params.id && x.userId === user.id)
  if (!n) throw new HttpError(404, 'NOT_FOUND', 'Not found')
  n.readAt ??= nowIso()
  return { status: 204 }
})

// 5.10 AI assistants
on('POST', '/tasks/:taskId/ask', (ctx) => {
  const user = requireUser(ctx, 'VOLUNTEER')
  const task = taskOrThrow(ctx.params.taskId)
  const { question } = parse(askSchema, ctx.req.body)
  rateLimit(`ask:${user.id}`, ASK_LIMIT_PER_HOUR)
  const org = orgOf(task.organizationId)!
  const answer = mockAnswer(task, question)
  if (answer) return { body: { answered: true, answer, contact: null } }
  return {
    body: {
      answered: false,
      answer: `I couldn’t find this in the details ${org.name} shared for this task. Please ask the organization directly.`,
      contact: { phone: org.phone, email: org.email },
    },
  }
})

on('GET', '/organizations/me/stats', (ctx) => {
  const org = requireApprovedOrg(ctx)
  const period = ctx.query.get('period') === 'all' ? 'all' : '30d'
  return { body: buildStats(org, period) }
})

on('POST', '/organizations/me/stats/analysis', (ctx) => {
  const org = requireApprovedOrg(ctx)
  const period = ctx.query.get('period') === 'all' ? 'all' : '30d'
  const stats = buildStats(org, period)
  if (stats.applications === 0) throw new HttpError(409, 'NOT_ENOUGH_DATA', 'No applications in this period')
  rateLimit(`analysis:${org.id}`, ANALYSIS_LIMIT_PER_HOUR)
  return { body: buildAnalysis(stats) }
})

// ------------------------------------------------------------------ dispatcher

function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/')
  const s = path.split('/')
  if (p.length !== s.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(s[i])
    else if (p[i] !== s[i]) return null
  }
  return params
}

const SLOW = new Set(['/ask', '/analysis'])

export async function handleMockRequest(req: MockRequest): Promise<RawResponse> {
  const [pathname, search = ''] = req.path.split('?')
  const slow = [...SLOW].some((s) => pathname.endsWith(s))
  await new Promise((r) => setTimeout(r, slow ? 1100 + Math.random() * 700 : 180 + Math.random() * 320))

  const db = getDb()
  const userId = req.token?.startsWith('mock-token.') ? req.token.slice('mock-token.'.length) : null
  const user = userId ? (db.users.find((u) => u.id === userId) ?? null) : null

  for (const [method, pattern, handler] of routes) {
    if (method !== req.method) continue
    const params = match(pattern, pathname)
    if (!params) continue
    try {
      if (req.token && !user) throw new HttpError(401, 'UNAUTHENTICATED', 'Token expired')
      const result = handler({ req, params, query: new URLSearchParams(search), user }) ?? {}
      if (req.method !== 'GET') save()
      else save() // reads can cancel stale PENDING applications
      // JSON round-trip, as a real network response would be.
      const body = result.body === undefined ? undefined : JSON.parse(JSON.stringify(result.body))
      return { status: result.status ?? 200, body }
    } catch (error) {
      if (error instanceof HttpError) {
        return { status: error.status, body: { error: { code: error.code, message: error.message, details: error.details } } }
      }
      console.error('[mock server]', error)
      return { status: 500, body: { error: { code: 'INTERNAL_ERROR', message: 'Mock server error' } } }
    }
  }
  return { status: 404, body: { error: { code: 'NOT_FOUND', message: `No mock for ${req.method} ${pathname}` } } }
}

// ------------------------------------------------------------------ demo helpers (used by the demo panel only)

export function demoSettings() {
  return getDb().settings
}
export function setRelaxScanWindow(value: boolean) {
  getDb().settings.relaxScanWindow = value
  save()
}
/** Accepted, not yet attended codes for a task, for the scanner's demo shortcut. */
export function demoCodesForTask(taskId: string) {
  const db = getDb()
  return db.applications
    .filter((a) => a.taskId === taskId && effectiveStatus(a) === 'ACCEPTED' && a.shortCode)
    .map((a) => ({
      name: db.users.find((u) => u.id === a.volunteerId)?.name ?? 'Volunteer',
      shortCode: a.shortCode!,
      qrToken: a.qrToken!,
      attended: Boolean(a.attendedAt),
    }))
}
