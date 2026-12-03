import { z } from 'zod'
import { dateTimeSchema, idSchema } from './common.ts'

export const notificationTypeSchema = z.enum([
  'APPLICATION_RECEIVED',
  'APPLICATION_ACCEPTED',
  'APPLICATION_REJECTED',
  'APPLICATION_WITHDRAWN',
  'TASK_CANCELLED',
  'TASK_SUSPENDED',
  'ATTENDANCE_RECORDED',
  'BADGE_AWARDED',
  'ORGANIZATION_PENDING',
  'ORGANIZATION_APPROVED',
  'ORGANIZATION_REJECTED',
  'ORGANIZATION_SUSPENDED',
])
export type NotificationType = z.infer<typeof notificationTypeSchema>

export const notificationSchema = z.object({
  id: idSchema,
  type: notificationTypeSchema,
  message: z.string(),
  link: z.string().nullable(),
  readAt: dateTimeSchema.nullable(),
  createdAt: dateTimeSchema,
})
export type Notification = z.infer<typeof notificationSchema>

export const notificationListSchema = z.object({
  items: z.array(notificationSchema),
  unreadCount: z.number().int(),
})
export type NotificationList = z.infer<typeof notificationListSchema>
