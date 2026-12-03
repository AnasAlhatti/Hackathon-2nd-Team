import { z } from 'zod'
import { badgeCodeSchema } from './badges.ts'
import {
  dateTimeSchema,
  idSchema,
  locationSchema,
  phoneSchema,
} from './common.ts'

export const volunteerStatsSchema = z.object({
  totalHours: z.number(),
  attendedCount: z.number().int(),
  absentCount: z.number().int(),
})
export type VolunteerStats = z.infer<typeof volunteerStatsSchema>

export const volunteerProfileSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  bio: z.string().nullable(),
  skills: z.array(z.string()),
  photoUrl: z.url().nullable(),
  location: locationSchema,
  stats: volunteerStatsSchema,
  badges: z.array(
    z.object({ code: badgeCodeSchema, awardedAt: dateTimeSchema }),
  ),
})
export type VolunteerProfile = z.infer<typeof volunteerProfileSchema>

export const updateVolunteerSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    phone: phoneSchema,
    bio: z.string().trim().max(500).nullable(),
    skills: z.array(z.string().trim().min(1).max(40)).max(10),
    location: locationSchema,
  })
  .partial()
export type UpdateVolunteer = z.infer<typeof updateVolunteerSchema>
