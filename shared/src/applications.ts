import { z } from 'zod'
import { applicationStatusSchema, dateTimeSchema, idSchema } from './common.ts'
import { taskSummarySchema } from './tasks.ts'
import { volunteerProfileSchema } from './volunteers.ts'

export const applySchema = z.object({
  answers: z.array(
    z.object({ questionId: idSchema, value: z.string().trim().min(1).max(500) }),
  ),
})
export type Apply = z.infer<typeof applySchema>

export const applicationSchema = z.object({
  id: idSchema,
  taskId: idSchema,
  status: applicationStatusSchema,
  rejectionReason: z.string().nullable(),
  attendedAt: dateTimeSchema.nullable(),
  absent: z.boolean(),
  createdAt: dateTimeSchema,
})
export type Application = z.infer<typeof applicationSchema>

export const myApplicationListSchema = z.object({
  items: z.array(applicationSchema.extend({ task: taskSummarySchema })),
})
export type MyApplicationList = z.infer<typeof myApplicationListSchema>

export const applicantSchema = applicationSchema.extend({
  volunteer: volunteerProfileSchema,
  answers: z.array(
    z.object({ questionId: idSchema, question: z.string(), value: z.string() }),
  ),
  hasTimeConflict: z.boolean(),
})
export type Applicant = z.infer<typeof applicantSchema>

export const applicantListSchema = z.object({ items: z.array(applicantSchema) })
export type ApplicantList = z.infer<typeof applicantListSchema>

export const rejectApplicationSchema = z.object({
  reason: z.string().trim().min(1).max(500).optional(),
})
export type RejectApplication = z.infer<typeof rejectApplicationSchema>
