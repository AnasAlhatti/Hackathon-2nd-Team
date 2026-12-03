import { fileURLToPath } from 'node:url'
import type { Health } from '@volunteer-hours/shared'
import express from 'express'
import { authRouter } from './modules/auth/routes.ts'
import { adminRouter } from './modules/admin/routes.ts'
import { organizationsRouter } from './modules/organizations/routes.ts'
import { notificationsRouter } from './modules/notifications/routes.ts'
import { tasksRouter } from './modules/tasks/routes.ts'
import { applicationsRouter } from './modules/applications/routes.ts'
import { attendanceRouter } from './modules/attendance/routes.ts'
import { badgesRouter } from './modules/badges/routes.ts'
import { volunteersRouter } from './modules/volunteers/routes.ts'
import { aiRouter } from './modules/ai/routes.ts'

import { errorHandler, notFound } from './middleware/errorHandler.ts'

export const app = express()
app.use(express.json())

app.get('/api/health', (_req, res) => {
  const body: Health = { status: 'ok' }
  res.json(body)
})

app.use('/api', authRouter, adminRouter, organizationsRouter, notificationsRouter,
  tasksRouter, applicationsRouter, attendanceRouter, badgesRouter, volunteersRouter, aiRouter)
app.use('/api', notFound)

// In production this server also serves the built client. Every other path
// returns index.html so React Router can handle it.
const clientDir = fileURLToPath(new URL('../../client/dist', import.meta.url))
app.use(express.static(clientDir))
app.get('/{*path}', (_req, res) => {
  res.sendFile('index.html', { root: clientDir })
})

app.use(errorHandler)
