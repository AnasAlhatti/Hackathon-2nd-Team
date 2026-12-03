import type { UpdateVolunteer, VolunteerProfile } from '@volunteer-hours/shared'
import type { Prisma } from '../../generated/prisma/client.ts'
import { getDb } from '../../lib/db.ts'
import { signedUrl } from '../../lib/storage.ts'
import { HttpError } from '../../middleware/errorHandler.ts'
import { metrics, participationSelect } from '../badges/service.ts'
import { location, summary, summaryInclude } from '../tasks/service.ts'
import { applicationView } from '../applications/view.ts'

export const volunteerInclude = {
  user: { select: { email: true } },
  applications: { select: participationSelect }, badges: { select: { badge: true, awardedAt: true } },
} as const

export async function profileView(row: Prisma.VolunteerGetPayload<{ include: typeof volunteerInclude }>): Promise<VolunteerProfile> {
  const counts = metrics(row.applications)
  return { id: row.id, name: row.name, email: row.user.email, phone: row.phone, bio: row.bio,
    skills: row.skills, photoUrl: await signedUrl(row.photoKey), location: location(row),
    stats: { totalHours: counts.hours, attendedCount: counts.attendedTasks, absentCount: counts.absentCount },
    badges: row.badges.map(item => ({ code: item.badge, awardedAt: item.awardedAt.toISOString() })) }
}

export async function volunteerProfile(id: string) {
  const row = await getDb().volunteer.findUnique({ where: { id }, include: volunteerInclude })
  if (!row) throw new HttpError(404, 'NOT_FOUND', 'Volunteer not found')
  return profileView(row)
}

export async function updateVolunteer(id: string, input: UpdateVolunteer) {
  const { location, ...fields } = input
  const row = await getDb().volunteer.update({ where: { id }, data: { ...fields, ...location }, include: volunteerInclude })
  return profileView(row)
}

export async function myApplications(volunteerId: string) {
  const rows = await getDb().application.findMany({
    where: { volunteerId }, include: { task: { include: summaryInclude } }, orderBy: { createdAt: 'desc' },
  })
  return Promise.all(rows.map(async row => ({ ...applicationView(row, row.task), task: await summary(row.task) })))
}
