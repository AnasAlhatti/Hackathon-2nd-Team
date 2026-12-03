import { Router } from 'express'
import { updateVolunteerSchema } from '@volunteer-hours/shared'
import { requireRole } from '../../middleware/auth.ts'
import { myApplications, updateVolunteer, volunteerProfile } from './service.ts'

export const volunteersRouter = Router()

volunteersRouter.get('/volunteers/me', async (req, res) => {
  const viewer = await requireRole(req, 'VOLUNTEER')
  res.json(await volunteerProfile(viewer.volunteerId!))
})

volunteersRouter.patch('/volunteers/me', async (req, res) => {
  const viewer = await requireRole(req, 'VOLUNTEER')
  res.json(await updateVolunteer(viewer.volunteerId!, updateVolunteerSchema.parse(req.body)))
})

volunteersRouter.get('/volunteers/me/applications', async (req, res) => {
  const viewer = await requireRole(req, 'VOLUNTEER')
  res.json({ items: await myApplications(viewer.volunteerId!) })
})
