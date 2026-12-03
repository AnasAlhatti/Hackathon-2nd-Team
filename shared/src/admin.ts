import { z } from 'zod'
import { organizationStatusSchema } from './common.ts'
import { organizationSchema } from './organizations.ts'
import { organizationTaskSchema } from './tasks.ts'

export const reasonSchema = z.object({
  reason: z.string().trim().min(1).max(500),
})
export type Reason = z.infer<typeof reasonSchema>

export const adminOrganizationsQuerySchema = z.object({
  status: organizationStatusSchema.optional(),
})
export type AdminOrganizationsQuery = z.infer<
  typeof adminOrganizationsQuerySchema
>

export const adminOrganizationSchema = organizationSchema.extend({
  taskCount: z.number().int(),
})
export type AdminOrganization = z.infer<typeof adminOrganizationSchema>

export const adminOrganizationListSchema = z.object({
  items: z.array(adminOrganizationSchema),
})
export type AdminOrganizationList = z.infer<typeof adminOrganizationListSchema>

export const adminTaskListSchema = z.object({
  items: z.array(organizationTaskSchema),
})
export type AdminTaskList = z.infer<typeof adminTaskListSchema>
