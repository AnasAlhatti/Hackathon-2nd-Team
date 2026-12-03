import { z } from 'zod'
import { dateTimeSchema, idSchema } from './common.ts'

export const ASK_LIMIT_PER_HOUR = 10
export const ANALYSIS_LIMIT_PER_HOUR = 5

export const contactSchema = z.object({ phone: z.string(), email: z.string() })
export type Contact = z.infer<typeof contactSchema>

export const askSchema = z.object({
  question: z.string().trim().min(1).max(500),
})
export type Ask = z.infer<typeof askSchema>

export const askResponseSchema = z.object({
  answered: z.boolean(),
  answer: z.string(),
  contact: contactSchema.nullable(), // set when answered is false
})
export type AskResponse = z.infer<typeof askResponseSchema>

export const statsPeriodSchema = z.enum(['30d', 'all'])
export type StatsPeriod = z.infer<typeof statsPeriodSchema>

export const statsQuerySchema = z.object({ period: statsPeriodSchema })
export type StatsQuery = z.infer<typeof statsQuerySchema>

const count = z.number().int()

export const statsSchema = z.object({
  period: statsPeriodSchema,
  tasks: count,
  applications: count,
  accepted: count,
  rejected: count,
  acceptanceRate: z.number().min(0).max(1).nullable(),
  attended: count,
  absent: count,
  attendanceRate: z.number().min(0).max(1).nullable(),
  totalHours: z.number(),
  byWeekday: z.array(z.object({ weekday: count, applications: count })),
  byHour: z.array(z.object({ hour: count, applications: count })),
  taskBreakdown: z.array(
    z.object({
      taskId: idSchema,
      title: z.string(),
      startsAt: dateTimeSchema,
      seats: count,
      applications: count,
      accepted: count,
      attended: count,
      absent: count,
    }),
  ),
})
export type Stats = z.infer<typeof statsSchema>

export const analysisSchema = z.object({
  summary: z.string(),
  recommendations: z.array(z.string()).length(3),
})
export type Analysis = z.infer<typeof analysisSchema>
