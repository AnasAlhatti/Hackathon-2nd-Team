import { Router } from 'express'
import { badgeCodeSchema } from '@volunteer-hours/shared'
import { requireRole } from '../../middleware/auth.ts'
import { badges, markSeen } from './service.ts'

export const badgesRouter = Router()

badgesRouter.get('/volunteers/me/badges', async (req, res) => {
  const viewer = await requireRole(req, 'VOLUNTEER')
  res.json({ items: await badges(viewer.volunteerId!) })
})

badgesRouter.post('/volunteers/me/badges/:code/seen', async (req, res) => {
  const viewer = await requireRole(req, 'VOLUNTEER')
  await markSeen(viewer.volunteerId!, badgeCodeSchema.parse(req.params.code))
  res.sendStatus(204)
})
