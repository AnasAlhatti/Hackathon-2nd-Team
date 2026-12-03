import { askSchema, idSchema, statsQuerySchema } from '@volunteer-hours/shared'
import { Router } from 'express'
import { requireRole } from '../../middleware/auth.ts'
import { analyze, ask, getStats } from './service.ts'

export const aiRouter = Router()

aiRouter.post('/tasks/:taskId/ask', async (req, res) => {
  const { volunteerId } = await requireRole(req, 'VOLUNTEER')
  const taskId = idSchema.parse(req.params.taskId)
  const { question } = askSchema.parse(req.body)
  res.json(await ask(volunteerId!, taskId, question))
})

aiRouter.get('/organizations/me/stats', async (req, res) => {
  const { organizationId } = await requireRole(req, 'APPROVED')
  const { period } = statsQuerySchema.parse(req.query)
  res.json(await getStats(organizationId!, period))
})

aiRouter.post('/organizations/me/stats/analysis', async (req, res) => {
  const { organizationId } = await requireRole(req, 'APPROVED')
  const { period } = statsQuerySchema.parse(req.query)
  res.json(await analyze(organizationId!, period))
})
