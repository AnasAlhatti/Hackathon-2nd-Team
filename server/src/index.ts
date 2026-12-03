import { fileURLToPath } from 'node:url'
import type { Health } from '@volunteer-hours/shared'
import express from 'express'
import { config } from './lib/config.ts'
import { errorHandler, notFound } from './middleware/errorHandler.ts'

const app = express()
app.use(express.json())

app.get('/api/health', (_req, res) => {
  const body: Health = { status: 'ok' }
  res.json(body)
})

app.use('/api', notFound)

// In production this server also serves the built client. Every other path
// returns index.html so React Router can handle it.
const clientDir = fileURLToPath(new URL('../../client/dist', import.meta.url))
app.use(express.static(clientDir))
app.get('/{*path}', (_req, res) => {
  res.sendFile('index.html', { root: clientDir })
})

app.use(errorHandler)

app.listen(config.PORT, (error) => {
  if (error) throw error
  console.log(`Server listening on http://localhost:${config.PORT}`)
})
