import { createHash } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import { type RegisterOrganization, type RegisterVolunteer, type SessionUser, emailSchema, passwordSchema } from '@volunteer-hours/shared'
import { Prisma } from '../../generated/prisma/client.ts'
import { config } from '../../lib/config.ts'
import { getDb } from '../../lib/db.ts'
import { HttpError } from '../../middleware/errorHandler.ts'

const profiles = {
  volunteer: { select: { id: true, name: true } },
  organization: { select: { id: true, name: true, status: true } },
} as const
type Account = Prisma.UserGetPayload<{include: typeof profiles}>
function signingKey() {
  if (!config.JWT_SECRET) throw new Error('JWT_SECRET must be configured for authentication')
  return new TextEncoder().encode(config.JWT_SECRET)
}
// bcrypt's limit is in bytes, while the API accepts up to 72 characters.
// Tag prehashed encodings so ordinary bcrypt accounts remain interoperable.
const longPasswordTag = 'bcrypt-sha256:'
function digest(password: string) {
  return createHash('sha256').update(password).digest('base64')
}
function hashPassword(password: string) {
  return bcrypt.truncates(password)
    ? bcrypt.hash(digest(password), 12).then(hash => longPasswordTag + hash)
    : bcrypt.hash(password, 12)
}
function matchesPassword(password: string, stored: string) {
  if (stored.startsWith(longPasswordTag)) return bcrypt.compare(digest(password), stored.slice(longPasswordTag.length))
  return !bcrypt.truncates(password) && bcrypt.compare(password, stored)
}
function publicUser(user: Account): SessionUser {
  return { id: user.id, email: user.email, role: user.role,
    name: user.volunteer?.name ?? user.organization?.name ?? 'Admin',
    organizationStatus: user.organization?.status ?? null }
}
async function response(user: Account) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id).setIssuedAt().setExpirationTime('7d').sign(signingKey())
  return { token, user: publicUser(user) }
}
export async function register(input: RegisterVolunteer | RegisterOrganization) {
  signingKey()
  const { email, password, name, phone, location } = input
  const passwordHash = await hashPassword(password)
  const profile = { name, phone, ...location }
  try {
    const user = await getDb().$transaction(async tx => {
      if ('licenseNumber' in input) {
        const org = await tx.user.create({ data: { email, passwordHash, role: 'ORGANIZATION',
          organization: { create: { ...profile, licenseNumber: input.licenseNumber,
            description: input.description, websiteUrl: input.websiteUrl } } }, include: profiles })
        const admins = await tx.user.findMany({ where: {role: 'ADMIN'}, select: {id: true} })
        await tx.notification.createMany({data: admins.map(a => ({userId: a.id,
          type: 'ORGANIZATION_PENDING', message: org.organization!.name + ' is awaiting review.', link: '/admin'}))})
        return org
      }
      return tx.user.create({ data: { email, passwordHash, role: 'VOLUNTEER',
        volunteer: { create: { ...profile, skills: [] } } }, include: profiles })
    })
    return response(user)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
      throw new HttpError(409, 'EMAIL_TAKEN', 'Email already in use')
    throw error
  }
}
export async function login(email: string, password: string) {
  const user = await getDb().user.findUnique({ where: {email}, include: profiles })
  if (!user || !await matchesPassword(password, user.passwordHash))
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Wrong email or password')
  return response(user)
}
export async function authenticate(token: string) {
  const key = signingKey()
  let subject: string | undefined
  try {
    subject = (await jwtVerify(token, key, { algorithms: ['HS256'], requiredClaims: ['sub','exp'] })).payload.sub
  } catch { throw new HttpError(401, 'UNAUTHENTICATED', 'Invalid or expired token') }
  const user = await getDb().user.findUnique({where: {id: subject}, include: profiles})
  if (!user) throw new HttpError(401, 'UNAUTHENTICATED', 'Account unavailable')
  return { user: publicUser(user), userId: user.id, role: user.role, organizationId: user.organization?.id ?? null,
    volunteerId: user.volunteer?.id ?? null, organizationStatus: user.organization?.status ?? null }
}
export async function seedAdmin(rawEmail: string, password: string) {
  const email = emailSchema.parse(rawEmail)
  passwordSchema.parse(password)
  const existing = await getDb().user.upsert({where: {email}, update: {}, create: {
    role: 'ADMIN', email, passwordHash: await hashPassword(password) }})
  if (existing.role !== 'ADMIN') throw new Error('Admin seed email belongs to a different role')
}
