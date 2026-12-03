import { SCAN_OPENS_MINUTES_BEFORE, type RecordAttendance } from '@volunteer-hours/shared'
import { getDb } from '../../lib/db.ts'
import { signedUrl } from '../../lib/storage.ts'
import { serializable } from '../../lib/transaction.ts'
import { HttpError } from '../../middleware/errorHandler.ts'
import { awardBadges } from '../badges/service.ts'
import { duration, ownedTask } from '../tasks/service.ts'

export async function qr(id: string, volunteerId: string) {
  const app = await getDb().application.findFirst({ where: { id, volunteerId }, select: { status: true, shortCode: true, qrToken: true } })
  if (!app) throw new HttpError(404, 'NOT_FOUND', 'Application not found')
  if (app.status !== 'ACCEPTED' || !app.shortCode || !app.qrToken) throw new HttpError(409, 'INVALID_STATE', 'Only an accepted application has a QR code')
  return { shortCode: app.shortCode, qrToken: app.qrToken }
}

export async function record(taskId: string, organizationId: string, code: RecordAttendance) {
  const result = await serializable(async tx => {
    const task = await ownedTask(tx, taskId, organizationId)
    const app = await tx.application.findFirst({ where: { taskId, status: 'ACCEPTED', ...code }, include: {
      volunteer: { select: { id: true, userId: true, name: true, photoKey: true } },
    } })
    if (!app || task.status !== 'PUBLISHED') throw new HttpError(404, 'INVALID_CODE', 'Code not valid for this task')
    if (app.attendedAt) throw new HttpError(409, 'ALREADY_ATTENDED', 'Attendance has already been recorded')
    const now = new Date()
    if (now.getTime() < task.startsAt.getTime() - SCAN_OPENS_MINUTES_BEFORE * 60_000 || now > task.endsAt) {
      throw new HttpError(409, 'OUTSIDE_SCAN_WINDOW', 'Scanning is available from 30 minutes before the start until the end')
    }
    await tx.application.update({ where: { id: app.id }, data: { attendedAt: now } })
    await tx.notification.create({ data: { userId: app.volunteer.userId, type: 'ATTENDANCE_RECORDED', message: 'Attendance recorded for ' + task.title + '.', link: '/tasks/' + taskId } })
    await awardBadges(tx, app.volunteer.id, app.volunteer.userId)
    return { applicationId: app.id, volunteer: app.volunteer, attendedAt: now.toISOString(), hours: duration(task) }
  })
  const { id, name, photoKey } = result.volunteer
  return { ...result, volunteer: { id, name, photoUrl: await signedUrl(photoKey) } }
}
