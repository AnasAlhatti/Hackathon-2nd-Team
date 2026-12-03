import { z } from 'zod'

export const idSchema = z.string().min(1)
export const dateTimeSchema = z.iso.datetime({ offset: true })
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email())
export const passwordSchema = z.string().min(8).max(72)
export const phoneSchema = z.string().trim().min(7).max(20)

export const healthSchema = z.object({ status: z.literal('ok') })
export type Health = z.infer<typeof healthSchema>

export const locationSchema = z.object({
  address: z.string().trim().min(1).max(300),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  placeId: z.string().nullable(),
})
export type Location = z.infer<typeof locationSchema>

export const roleSchema = z.enum(['ADMIN', 'ORGANIZATION', 'VOLUNTEER'])
export type Role = z.infer<typeof roleSchema>

export const organizationStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
])
export type OrganizationStatus = z.infer<typeof organizationStatusSchema>

export const taskStatusSchema = z.enum(['PUBLISHED', 'CANCELLED', 'SUSPENDED'])
export type TaskStatus = z.infer<typeof taskStatusSchema>

export const taskCategorySchema = z.enum([
  'FOOD',
  'EDUCATION',
  'HEALTH',
  'ENVIRONMENT',
  'ELDERLY',
  'OTHER',
])
export type TaskCategory = z.infer<typeof taskCategorySchema>

export const questionTypeSchema = z.enum(['SHORT_TEXT', 'YES_NO', 'CHOICE'])
export type QuestionType = z.infer<typeof questionTypeSchema>

export const applicationStatusSchema = z.enum([
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
  'CANCELLED',
])
export type ApplicationStatus = z.infer<typeof applicationStatusSchema>

export const errorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'BAD_REQUEST',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'ORGANIZATION_NOT_APPROVED',
  'NOT_FOUND',
  'EMAIL_TAKEN',
  'INVALID_STATE',
  'TASK_NOT_OPEN',
  'TASK_FULL',
  'TIME_CONFLICT',
  'ALREADY_APPLIED',
  'APPLICATION_REJECTED',
  'TASK_HAS_APPLICATIONS',
  'FIELD_LOCKED',
  'SEATS_BELOW_ACCEPTED',
  'INVALID_CODE',
  'ALREADY_ATTENDED',
  'OUTSIDE_SCAN_WINDOW',
  'NOT_ENOUGH_DATA',
  'FILE_TOO_LARGE',
  'UNSUPPORTED_FILE_TYPE',
  'RATE_LIMITED',
  'AI_UNAVAILABLE',
  'INTERNAL_ERROR',
])
export type ErrorCode = z.infer<typeof errorCodeSchema>

export const apiErrorSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
  }),
})
export type ApiError = z.infer<typeof apiErrorSchema>

export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
] as const
export const fileUrlSchema = z.object({ url: z.url() })
export type FileUrl = z.infer<typeof fileUrlSchema>
