import { randomUUID } from 'node:crypto'
import type { Organization, UpdateOrganization } from '@volunteer-hours/shared'
import type { Organization as OrganizationRow } from '../../generated/prisma/client.ts'
import { getDb } from '../../lib/db.ts'
import { discardFile, putFile, signedUrl } from '../../lib/storage.ts'
import { serializable } from '../../lib/transaction.ts'
import { HttpError } from '../../middleware/errorHandler.ts'

export const organizationUser = { user: { select: { email: true } } } as const

export async function presentOrganization(row: OrganizationRow & { user: { email: string } }): Promise<Organization> {
  return {
    id: row.id, name: row.name, email: row.user.email, phone: row.phone,
    description: row.description, websiteUrl: row.websiteUrl, logoUrl: await signedUrl(row.logoKey),
    location: { address: row.address, lat: row.lat, lng: row.lng, placeId: row.placeId },
    licenseNumber: row.licenseNumber, hasLicenseFile: row.licenseFileKey !== null,
    status: row.status, statusReason: row.statusReason, createdAt: row.createdAt.toISOString(),
  }
}

function missingOrganization() {
  return new HttpError(404, 'NOT_FOUND', 'Organization not found')
}

function checkEditable(row: OrganizationRow) {
  if (row.status === 'SUSPENDED') throw new HttpError(409, 'INVALID_STATE', 'A suspended organization cannot edit its profile')
}

export async function getOrganization(id: string) {
  const row = await getDb().organization.findUnique({ where: { id }, include: organizationUser })
  if (!row) throw missingOrganization()
  return presentOrganization(row)
}

export async function updateOrganization(id: string, { location, ...fields }: UpdateOrganization) {
  const result = await serializable(async db => {
    const row = await db.organization.findUnique({ where: { id } })
    if (!row) throw missingOrganization()
    checkEditable(row)
    if (row.status === 'APPROVED' && fields.licenseNumber !== undefined && fields.licenseNumber !== row.licenseNumber) {
      throw new HttpError(409, 'FIELD_LOCKED', 'The approved license number is locked')
    }
    return db.organization.update({ where: { id }, data: { ...fields, ...location }, include: organizationUser })
  })
  return presentOrganization(result)
}

export async function resubmitOrganization(id: string) {
  const result = await serializable(async db => {
    const row = await db.organization.findUnique({ where: { id } })
    if (!row) throw missingOrganization()
    if (row.status !== 'REJECTED') throw new HttpError(409, 'INVALID_STATE', 'Only rejected organizations can resubmit')
    const admins = await db.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } })
    await db.notification.createMany({ data: admins.map(admin => ({
      userId: admin.id, type: 'ORGANIZATION_PENDING', message: row.name + ' resubmitted for review.',
    })) })
    return db.organization.update({ where: { id }, data: { status: 'PENDING', statusReason: null }, include: organizationUser })
  })
  return presentOrganization(result)
}

export async function licenseUrl(id: string) {
  const row = await getDb().organization.findUnique({ where: { id }, select: { licenseFileKey: true } })
  if (!row?.licenseFileKey) throw new HttpError(404, 'NOT_FOUND', 'License file not found')
  return { url: await signedUrl(row.licenseFileKey) }
}

export type FileKind = 'license' | 'logo' | 'photo'

export async function replaceFile(id: string, kind: FileKind, file: Express.Multer.File) {
  const key = kind + '/' + id + '/' + randomUUID()
  await putFile(key, file)
  let previous: string | null
  try {
    previous = await serializable(async db => {
      if (kind === 'photo') {
        const row = await db.volunteer.findUnique({ where: { id }, select: { photoKey: true } })
        if (!row) throw new HttpError(404, 'NOT_FOUND', 'Volunteer not found')
        await db.volunteer.update({ where: { id }, data: { photoKey: key } })
        return row.photoKey
      }
      const row = await db.organization.findUnique({ where: { id } })
      if (!row) throw missingOrganization()
      checkEditable(row)
      const field = kind === 'license' ? 'licenseFileKey' : 'logoKey'
      await db.organization.update({ where: { id }, data: { [field]: key } })
      return row[field]
    })
  } catch (error) {
    if (error instanceof HttpError) await discardFile(key)
    throw error
  }
  await discardFile(previous)
  return kind === 'license' ? null : { url: await signedUrl(key) }
}
