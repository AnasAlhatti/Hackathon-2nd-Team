import { z } from 'zod'
import {
  dateTimeSchema,
  idSchema,
  locationSchema,
  organizationStatusSchema,
  phoneSchema,
} from './common.ts'

export const organizationSummarySchema = z.object({
  id: idSchema,
  name: z.string(),
  logoUrl: z.url().nullable(),
})
export type OrganizationSummary = z.infer<typeof organizationSummarySchema>

export const organizationPublicSchema = organizationSummarySchema.extend({
  description: z.string(),
  websiteUrl: z.url().nullable(),
})
export type OrganizationPublic = z.infer<typeof organizationPublicSchema>

export const organizationSchema = organizationPublicSchema.extend({
  email: z.string(),
  phone: z.string(),
  location: locationSchema,
  licenseNumber: z.string(),
  hasLicenseFile: z.boolean(),
  status: organizationStatusSchema,
  statusReason: z.string().nullable(),
  createdAt: dateTimeSchema,
})
export type Organization = z.infer<typeof organizationSchema>

export const updateOrganizationSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    phone: phoneSchema,
    location: locationSchema,
    description: z.string().trim().min(1).max(2000),
    licenseNumber: z.string().trim().min(1).max(100),
    websiteUrl: z.url().nullable(),
  })
  .partial()
export type UpdateOrganization = z.infer<typeof updateOrganizationSchema>
