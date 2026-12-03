import type { ApplicationStatus, CreateTask, ListTasksQuery, Location, QuestionInput, TaskDetail, TaskSummary, UpdateTask } from '@volunteer-hours/shared'
import { ZodError } from 'zod'
import type { Prisma } from '../../generated/prisma/client.ts'
import { getDb } from '../../lib/db.ts'
import { signedUrl } from '../../lib/storage.ts'
import { serializable } from '../../lib/transaction.ts'
import { HttpError } from '../../middleware/errorHandler.ts'

export const summaryInclude = {
  organization: { select: { id: true, name: true, logoKey: true, description: true, websiteUrl: true, status: true } },
  _count: { select: { applications: { where: { status: 'ACCEPTED' } } } },
} as const

type SummaryRow = Prisma.TaskGetPayload<{ include: typeof summaryInclude }>
type Viewer = { role: string, organizationId: string | null, volunteerId: string | null }

export function location({address, lat, lng, placeId}: Location): Location {
  return { address, lat, lng, placeId }
}

export function effectiveStatus(status: ApplicationStatus, startsAt: Date): ApplicationStatus {
  return status === 'PENDING' && startsAt.getTime() <= Date.now() ? 'CANCELLED' : status
}

export function duration(task: { startsAt: Date, endsAt: Date }) {
  return (task.endsAt.getTime() - task.startsAt.getTime()) / 3_600_000
}

export async function summary(task: SummaryRow): Promise<TaskSummary> {
  const org = task.organization
  return {
    id: task.id, title: task.title, category: task.category, location: location(task),
    startsAt: task.startsAt.toISOString(), endsAt: task.endsAt.toISOString(), seats: task.seats,
    acceptedCount: task._count.applications, status: task.status,
    organization: { id: org.id, name: org.name, logoUrl: await signedUrl(org.logoKey) },
  }
}

export async function publicTasks(query: ListTasksQuery) {
  const rows = await getDb().task.findMany({
    where: { category: query.category, status: 'PUBLISHED', startsAt: { gt: new Date() }, organization: { status: 'APPROVED' } },
    include: summaryInclude, orderBy: { startsAt: 'asc' },
  })
  return Promise.all(rows.map(summary))
}

const dashboardInclude = { ...summaryInclude, applications: { select: { status: true } } } as const
async function dashboardTask(row: Prisma.TaskGetPayload<{ include: typeof dashboardInclude }>) {
  return {
    ...await summary(row), hasApplications: row.applications.length > 0,
    pendingCount: row.applications.filter(app => effectiveStatus(app.status, row.startsAt) === 'PENDING').length,
    statusReason: row.statusReason,
  }
}

export async function organizationTasks(organizationId?: string) {
  const rows = await getDb().task.findMany({ where: { organizationId }, include: dashboardInclude, orderBy: { startsAt: 'desc' } })
  return Promise.all(rows.map(dashboardTask))
}

export async function organizationTask(id: string) {
  const row = await getDb().task.findUnique({ where: { id }, include: dashboardInclude })
  if (!row) throw new HttpError(404, 'NOT_FOUND', 'Task not found')
  return dashboardTask(row)
}

export async function taskDetail(id: string, viewer?: Viewer | null): Promise<TaskDetail> {
  const row = await getDb().task.findUnique({
    where: { id },
    include: { ...summaryInclude, questions: { orderBy: { position: 'asc' } },
      applications: { select: { id: true, volunteerId: true, status: true } } },
  })
  if (!row) throw new HttpError(404, 'NOT_FOUND', 'Task not found')
  const mine = row.applications.find(app => app.volunteerId === viewer?.volunteerId)
  if ((row.status !== 'PUBLISHED' || row.organization.status !== 'APPROVED') &&
      viewer?.role !== 'ADMIN' && viewer?.organizationId !== row.organizationId && !mine) {
    throw new HttpError(404, 'NOT_FOUND', 'Task not found')
  }
  const base = await summary(row)
  return {
    ...base, organization: { ...base.organization, description: row.organization.description, websiteUrl: row.organization.websiteUrl },
    questions: row.questions.map(({ id, text, type, options, required }) => ({ id, text, type, options, required })),
    description: row.description, extraInfo: row.extraInfo, statusReason: row.statusReason,
    hasApplications: row.applications.length > 0, myApplication: mine ? { id: mine.id, status: effectiveStatus(mine.status, row.startsAt) } : null,
  }
}

export async function ownedTask(tx: Prisma.TransactionClient, id: string, organizationId: string) {
  const task = await tx.task.findFirst({ where: { id, organizationId }, include: { organization: { select: { status: true } } } })
  if (!task) throw new HttpError(404, 'NOT_FOUND', 'Task not found')
  if (task.organization.status !== 'APPROVED') throw new HttpError(403, 'ORGANIZATION_NOT_APPROVED', 'Approval required')
  return task
}

export function requireOpen(task: { startsAt: Date, status: string, organization: { status: string } }) {
  if (task.status !== 'PUBLISHED' || task.organization.status !== 'APPROVED' || task.startsAt.getTime() <= Date.now()) {
    throw new HttpError(409, 'TASK_NOT_OPEN', 'This task is no longer open')
  }
}

const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' })
function checkDates(start: Date, end: Date) {
  if (start.getTime() <= Date.now() || end <= start || localDay.format(start) !== localDay.format(end)) {
    throw new ZodError([{ code: 'custom', path: ['startsAt'], message: 'Choose a future start and a later end on the same day in Jerusalem' }])
  }
}
const questionRows = (questions: QuestionInput[]) => questions.map((question, position) => ({ ...question, position }))

export async function createTask(input: CreateTask, viewer: Viewer) {
  const { location, questions, ...fields } = input
  checkDates(new Date(input.startsAt), new Date(input.endsAt))
  const row = await serializable(async tx => {
    const org = await tx.organization.findFirst({ where: { id: viewer.organizationId!, status: 'APPROVED' }, select: { id: true } })
    if (!org) throw new HttpError(403, 'ORGANIZATION_NOT_APPROVED', 'Approval required')
    return tx.task.create({ data: { ...fields, ...location, organizationId: org.id, questions: { create: questionRows(questions) } }, select: { id: true } })
  })
  return taskDetail(row.id, viewer)
}

export async function updateTask(id: string, input: UpdateTask, viewer: Viewer) {
  await serializable(async tx => {
    const task = await ownedTask(tx, id, viewer.organizationId!)
    requireOpen(task)
    const total = await tx.application.count({ where: { taskId: id } })
    if (total && Object.keys(input).some(field => !['description', 'extraInfo', 'seats'].includes(field))) {
      throw new HttpError(409, 'FIELD_LOCKED', 'Only description, extra information and seats can change after an application')
    }
    if (input.seats !== undefined && input.seats < await tx.application.count({ where: { taskId: id, status: 'ACCEPTED' } })) {
      throw new HttpError(409, 'SEATS_BELOW_ACCEPTED', 'Seats must accommodate accepted volunteers')
    }
    checkDates(new Date(input.startsAt ?? task.startsAt), new Date(input.endsAt ?? task.endsAt))
    const { location, questions, ...fields } = input
    if (questions) await tx.taskQuestion.deleteMany({ where: { taskId: id } })
    await tx.task.update({ where: { id }, data: { ...fields, ...location, questions: questions ? { create: questionRows(questions) } : undefined } })
  })
  return taskDetail(id, viewer)
}

export async function deleteTask(id: string, organizationId: string) {
  await serializable(async tx => {
    const task = await ownedTask(tx, id, organizationId)
    if (await tx.application.count({ where: { taskId: id } })) throw new HttpError(409, 'TASK_HAS_APPLICATIONS', 'This task already has applications')
    requireOpen(task)
    await tx.task.delete({ where: { id } })
  })
}

export async function cancelTask(id: string, viewer: Viewer) {
  await serializable(async tx => {
    const task = await ownedTask(tx, id, viewer.organizationId!)
    requireOpen(task)
    const where = { taskId: id, status: { in: ['ACCEPTED', 'PENDING'] as ApplicationStatus[] } }
    const applicants = await tx.application.findMany({ where, select: { volunteer: { select: { userId: true } } } })
    await tx.task.update({ where: { id }, data: { status: 'CANCELLED' } })
    await tx.application.updateMany({ where, data: { status: 'CANCELLED', qrToken: null, shortCode: null } })
    await tx.notification.createMany({ data: applicants.map(({ volunteer }) => ({
      userId: volunteer.userId, type: 'TASK_CANCELLED', message: task.title + ' was cancelled.', link: '/tasks/' + id,
    })) })
  })
  return taskDetail(id, viewer)
}
