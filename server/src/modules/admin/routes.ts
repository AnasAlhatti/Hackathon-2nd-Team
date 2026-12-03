import { adminOrganizationsQuerySchema, idSchema, reasonSchema } from '@volunteer-hours/shared'
import { Router } from 'express'
import { requireRole } from '../../middleware/auth.ts'
import { organizationTasks } from '../tasks/service.ts'
import { listOrganizations, moderateOrganization, moderateTask } from './service.ts'

export const adminRouter = Router()

adminRouter.use('/admin', async (req, _res, next) => {
  await requireRole(req, 'ADMIN')
  next()
})

adminRouter.get('/admin/organizations', async (req, res) => {
  const { status } = adminOrganizationsQuerySchema.parse(req.query)
  res.json({ items: await listOrganizations(status) })
})

for (const action of ['approve', 'reject', 'suspend', 'reactivate'] as const) {
  adminRouter.post('/admin/organizations/:id/' + action, async (req, res) => {
    const reason = action === 'suspend' || action === 'reject' ? reasonSchema.parse(req.body).reason : null
    res.json(await moderateOrganization(idSchema.parse(req.params.id), action, reason))
  })
}

adminRouter.get('/admin/tasks', async (_req, res) => {
  res.json({ items: await organizationTasks() })
})

for (const action of ['suspend', 'reactivate'] as const) {
  adminRouter.post('/admin/tasks/:id/' + action, async (req, res) => {
    const reason = action === 'suspend' ? reasonSchema.parse(req.body).reason : null
    res.json(await moderateTask(idSchema.parse(req.params.id), action, reason))
  })
}
