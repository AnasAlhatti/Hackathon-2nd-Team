import { z } from 'zod'
import { dateTimeSchema, idSchema } from './common.ts'

export const SCAN_OPENS_MINUTES_BEFORE = 30
export const SHORT_CODE_LENGTH = 6

export const qrSchema = z.object({
  qrToken: z.string(),
  shortCode: z.string().length(SHORT_CODE_LENGTH),
})
export type Qr = z.infer<typeof qrSchema>

// Exactly one of the two.
export const recordAttendanceSchema = z.union([
  z.strictObject({ qrToken: z.string().min(1) }),
  z.strictObject({
    shortCode: z.string().trim().toUpperCase().length(SHORT_CODE_LENGTH),
  }),
])
export type RecordAttendance = z.infer<typeof recordAttendanceSchema>

export const attendanceResultSchema = z.object({
  applicationId: idSchema,
  volunteer: z.object({
    id: idSchema,
    name: z.string(),
    photoUrl: z.url().nullable(),
  }),
  attendedAt: dateTimeSchema,
  hours: z.number(),
})
export type AttendanceResult = z.infer<typeof attendanceResultSchema>
