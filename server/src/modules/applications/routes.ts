import { Router } from 'express'
import { applySchema, idSchema, rejectApplicationSchema } from '@volunteer-hours/shared'
import { requireRole } from '../../middleware/auth.ts'
import { applicants, apply, decide, withdraw } from './service.ts'

export const applicationsRouter = Router()

applicationsRouter.post('/tasks/:taskId/applications', async (req, res) => {
  const viewer = await requireRole(req, 'VOLUNTEER')
  res.status(201).json(await apply(idSchema.parse(req.params.taskId), viewer.volunteerId!, applySchema.parse(req.body)))
})

applicationsRouter.get('/tasks/:taskId/applications', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  res.json({ items: await applicants(idSchema.parse(req.params.taskId), viewer.organizationId!) })
})

applicationsRouter.post('/applications/:id/accept', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  res.json(await decide(idSchema.parse(req.params.id), viewer.organizationId!, 'accept'))
})

applicationsRouter.post('/applications/:id/reject', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  res.json(await decide(idSchema.parse(req.params.id), viewer.organizationId!, 'reject', rejectApplicationSchema.parse(req.body ?? {}).reason))
})

applicationsRouter.post('/applications/:id/withdraw', async (req, res) => {
  const viewer = await requireRole(req, 'VOLUNTEER')
  res.json(await withdraw(idSchema.parse(req.params.id), viewer.volunteerId!))
})
