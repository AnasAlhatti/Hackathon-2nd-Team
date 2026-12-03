import { Router } from 'express'
import { idSchema, recordAttendanceSchema } from '@volunteer-hours/shared'
import { requireRole } from '../../middleware/auth.ts'
import { qr, record } from './service.ts'

export const attendanceRouter = Router()

attendanceRouter.get('/applications/:id/qr', async (req, res) => {
  const viewer = await requireRole(req, 'VOLUNTEER')
  res.json(await qr(idSchema.parse(req.params.id), viewer.volunteerId!))
})

attendanceRouter.post('/tasks/:taskId/attendance', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  res.json(await record(idSchema.parse(req.params.taskId), viewer.organizationId!, recordAttendanceSchema.parse(req.body)))
})
