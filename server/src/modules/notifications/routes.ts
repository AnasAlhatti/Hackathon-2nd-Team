import { idSchema } from '@volunteer-hours/shared'
import { Router } from 'express'
import { session } from '../../middleware/auth.ts'
import { listNotifications, markRead } from './service.ts'

export const notificationsRouter = Router()

notificationsRouter.get('/notifications', async (req, res) => {
  const actor = await session(req)
  res.json(await listNotifications(actor.userId))
})

notificationsRouter.post('/notifications/:id/read', async (req, res) => {
  const actor = await session(req)
  await markRead(actor.userId, idSchema.parse(req.params.id))
  res.sendStatus(204)
})

notificationsRouter.post('/notifications/read-all', async (req, res) => {
  const actor = await session(req)
  await markRead(actor.userId)
  res.sendStatus(204)
})
