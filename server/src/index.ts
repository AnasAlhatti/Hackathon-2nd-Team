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
app.use(errorHandler)

app.listen(config.PORT, (error) => {
  if (error) throw error
  console.log(`Server listening on http://localhost:${config.PORT}`)
})
