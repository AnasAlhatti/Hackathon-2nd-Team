import { Router } from 'express'
import { registerVolunteerSchema, registerOrganizationSchema, loginSchema } from '@volunteer-hours/shared'
import { login, register } from './service.ts'
import { session } from '../../middleware/auth.ts'

export const authRouter = Router()
authRouter.post('/auth/register/volunteer', async (req, res) => {
  res.status(201).json(await register(registerVolunteerSchema.parse(req.body)))
})
authRouter.post('/auth/register/organization', async (req, res) => {
  res.status(201).json(await register(registerOrganizationSchema.parse(req.body)))
})
authRouter.post('/auth/login', async (req, res) => {
  const {email, password} = loginSchema.parse(req.body)
  res.json(await login(email, password))
})
authRouter.get('/auth/me', async (req, res) => {
  res.json({user: (await session(req)).user})
})
