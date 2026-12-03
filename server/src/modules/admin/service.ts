import type { OrganizationStatus, NotificationType } from '@volunteer-hours/shared'
import type { Prisma } from '../../generated/prisma/client.ts'
import { getDb } from '../../lib/db.ts'
import { serializable } from '../../lib/transaction.ts'
import { HttpError } from '../../middleware/errorHandler.ts'
import { organizationUser, presentOrganization } from '../organizations/service.ts'
import { organizationTask } from '../tasks/service.ts'

export async function listOrganizations(status?: OrganizationStatus) {
  const organizations = await getDb().organization.findMany({ where: { status },
    include: { ...organizationUser, _count: { select: { tasks: true } } }, orderBy: { createdAt: 'desc' },
  })
  return Promise.all(organizations.map(async row => ({ ...await presentOrganization(row), taskCount: row._count.tasks })))
}

async function cancelApplications(db: Prisma.TransactionClient, scope: Prisma.TaskWhereInput) {
  const affected = await db.application.findMany({
    where: { task: { ...scope, endsAt: { gt: new Date() } }, status: { in: ['ACCEPTED', 'PENDING'] }, attendedAt: null },
    select: { id: true, task: { select: { title: true } }, volunteer: { select: { userId: true } } },
  })
  if (!affected.length) return
  await db.application.updateMany({ where: { id: { in: affected.map(row => row.id) } },
    data: { status: 'CANCELLED', qrToken: null, shortCode: null } })
  await db.notification.createMany({ data: affected.map(row => ({
    userId: row.volunteer.userId, type: 'TASK_SUSPENDED', message: 'Your application for ' + row.task.title + ' was cancelled due to suspension.',
  })) })
}

const organizationTransitions = {
  approve: ['PENDING', 'APPROVED', 'ORGANIZATION_APPROVED'],
  reject: ['PENDING', 'REJECTED', 'ORGANIZATION_REJECTED'],
  suspend: ['APPROVED', 'SUSPENDED', 'ORGANIZATION_SUSPENDED'],
  reactivate: ['SUSPENDED', 'APPROVED', 'ORGANIZATION_APPROVED'],
} as const satisfies Record<string, readonly [OrganizationStatus, OrganizationStatus, NotificationType]>

export async function moderateOrganization(id: string, action: keyof typeof organizationTransitions, reason: string | null = null) {
  const [expected, status, type] = organizationTransitions[action]
  const result = await serializable(async db => {
    const row = await db.organization.findUnique({ where: { id }, select: { status: true, userId: true } })
    if (!row) throw new HttpError(404, 'NOT_FOUND', 'Organization not found')
    if (row.status !== expected) throw new HttpError(409, 'INVALID_STATE', 'This action requires an organization with status ' + expected)
    const updated = await db.organization.update({ where: { id }, data: { status, statusReason: reason }, include: organizationUser })
    if (action === 'suspend') await cancelApplications(db, { organizationId: id })
    await db.notification.create({ data: { userId: row.userId, type,
      message: 'Your organization is now ' + status.toLowerCase() + '.' + (reason ? ' ' + reason : '') } })
    return updated
  })
  return presentOrganization(result)
}

export async function moderateTask(id: string, action: 'suspend' | 'reactivate', reason: string | null = null) {
  await serializable(async db => {
    const task = await db.task.findUnique({ where: { id }, select: {
      title: true, status: true, organization: { select: { userId: true } },
    } })
    if (!task) throw new HttpError(404, 'NOT_FOUND', 'Task not found')
    const expected = action === 'suspend' ? 'PUBLISHED' : 'SUSPENDED'
    if (task.status !== expected) throw new HttpError(409, 'INVALID_STATE', 'This action requires a task with status ' + expected)
    await db.task.update({ where: { id }, data: { status: action === 'suspend' ? 'SUSPENDED' : 'PUBLISHED', statusReason: reason } })
    if (action === 'suspend') {
      await cancelApplications(db, { id })
      await db.notification.create({ data: { userId: task.organization.userId, type: 'TASK_SUSPENDED',
        message: task.title + ' was suspended. ' + reason } })
    }
  })
  return organizationTask(id)
}
