import { Router } from 'express'
import { createTaskSchema, idSchema, listTasksQuerySchema, updateTaskSchema } from '@volunteer-hours/shared'
import { optionalSession, requireRole } from '../../middleware/auth.ts'
import { cancelTask, createTask, deleteTask, organizationTasks, publicTasks, taskDetail, updateTask } from './service.ts'

export const tasksRouter = Router()

tasksRouter.get('/tasks', async (req, res) => {
  res.json({ items: await publicTasks(listTasksQuerySchema.parse(req.query)) })
})

tasksRouter.get('/tasks/:id', async (req, res) => {
  res.json(await taskDetail(idSchema.parse(req.params.id), await optionalSession(req)))
})

tasksRouter.post('/tasks', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  res.status(201).json(await createTask(createTaskSchema.parse(req.body), viewer))
})

tasksRouter.patch('/tasks/:id', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  res.json(await updateTask(idSchema.parse(req.params.id), updateTaskSchema.parse(req.body), viewer))
})

tasksRouter.delete('/tasks/:id', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  await deleteTask(idSchema.parse(req.params.id), viewer.organizationId!)
  res.sendStatus(204)
})

tasksRouter.post('/tasks/:id/cancel', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  res.json(await cancelTask(idSchema.parse(req.params.id), viewer))
})

tasksRouter.get('/organizations/me/tasks', async (req, res) => {
  const viewer = await requireRole(req, 'APPROVED')
  res.json({ items: await organizationTasks(viewer.organizationId!) })
})
