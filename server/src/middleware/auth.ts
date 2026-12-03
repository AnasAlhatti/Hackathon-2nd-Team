import type { Request } from 'express'
import type { Role } from '@volunteer-hours/shared'
import { authenticate } from '../modules/auth/service.ts'
import { HttpError } from './errorHandler.ts'

export async function session(req: Request) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') ?? '')
  if (!match) throw new HttpError(401, 'UNAUTHENTICATED', 'A bearer token is required')
  return authenticate(match[1])
}
export function optionalSession(req: Request) {
  return req.get('authorization') === undefined ? null : session(req)
}
export async function requireRole(req: Request, role: Role | 'APPROVED') {
  const actor = await session(req)
  if (actor.role !== (role === 'APPROVED' ? 'ORGANIZATION' : role))
    throw new HttpError(403, 'FORBIDDEN', 'Role is not allowed')
  if (role === 'APPROVED' && actor.organizationStatus !== 'APPROVED')
    throw new HttpError(403, 'ORGANIZATION_NOT_APPROVED', 'Organization approval is required')
  return actor
}
