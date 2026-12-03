import { z } from 'zod'
import {
  emailSchema,
  idSchema,
  locationSchema,
  organizationStatusSchema,
  passwordSchema,
  phoneSchema,
  roleSchema,
} from './common.ts'

export const registerVolunteerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(2).max(100),
  phone: phoneSchema,
  location: locationSchema,
})
export type RegisterVolunteer = z.infer<typeof registerVolunteerSchema>

export const registerOrganizationSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(2).max(150),
  phone: phoneSchema,
  location: locationSchema,
  description: z.string().trim().min(1).max(2000),
  licenseNumber: z.string().trim().min(1).max(100),
  websiteUrl: z.url().optional(),
})
export type RegisterOrganization = z.infer<typeof registerOrganizationSchema>

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
})
export type Login = z.infer<typeof loginSchema>

export const sessionUserSchema = z.object({
  id: idSchema,
  email: z.string(),
  role: roleSchema,
  name: z.string(),
  organizationStatus: organizationStatusSchema.nullable(),
})
export type SessionUser = z.infer<typeof sessionUserSchema>

export const authResponseSchema = z.object({
  token: z.string(),
  user: sessionUserSchema,
})
export type AuthResponse = z.infer<typeof authResponseSchema>

export const meResponseSchema = z.object({ user: sessionUserSchema })
export type MeResponse = z.infer<typeof meResponseSchema>
