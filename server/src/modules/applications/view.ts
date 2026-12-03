import type { Application } from '@volunteer-hours/shared'
import type { ApplicationModel } from '../../generated/prisma/models.ts'
import { effectiveStatus } from '../tasks/service.ts'

export function applicationView(app: ApplicationModel, task: { startsAt: Date, endsAt: Date }): Application {
  return {
    id: app.id, taskId: app.taskId, status: effectiveStatus(app.status, task.startsAt), rejectionReason: app.rejectionReason,
    attendedAt: app.attendedAt?.toISOString() ?? null, createdAt: app.createdAt.toISOString(),
    absent: app.status === 'ACCEPTED' && !app.attendedAt && task.endsAt.getTime() < Date.now(),
  }
}
