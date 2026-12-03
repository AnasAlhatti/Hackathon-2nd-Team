import { BADGES, badgeCodeSchema, type BadgeCode } from '@volunteer-hours/shared'
import type { Prisma } from '../../generated/prisma/client.ts'
import { getDb } from '../../lib/db.ts'
import { HttpError } from '../../middleware/errorHandler.ts'
import { duration } from '../tasks/service.ts'

type Participation = { status: string, attendedAt: Date | null, task: { startsAt: Date, endsAt: Date, organizationId: string } }
export const participationSelect = { status: true, attendedAt: true, task: { select: { startsAt: true, endsAt: true, organizationId: true } } } as const
export function metrics(rows: Participation[]) {
  const attended = rows.filter(row => row.attendedAt !== null)
  return {
    attendedTasks: attended.length,
    hours: attended.reduce((sum, row) => sum + duration(row.task), 0),
    organizations: new Set(attended.map(row => row.task.organizationId)).size,
    absentCount: rows.filter(row => row.status === 'ACCEPTED' && !row.attendedAt && row.task.endsAt.getTime() < Date.now()).length,
  }
}

async function progress(tx: Prisma.TransactionClient, volunteerId: string) {
  const [history, awards] = await Promise.all([
    tx.application.findMany({ where: { volunteerId }, select: participationSelect }),
    tx.volunteerBadge.findMany({ where: { volunteerId } }),
  ])
  const counts = metrics(history)
  return badgeCodeSchema.options.map(code => {
    const award = awards.find(item => item.badge === code)
    const rule = BADGES[code]
    return { code, target: rule.target, current: counts[rule.metric],
      awardedAt: award?.awardedAt.toISOString() ?? null, seenAt: award?.seenAt?.toISOString() ?? null }
  })
}

export const badges = (volunteerId: string) => progress(getDb(), volunteerId)

export async function awardBadges(tx: Prisma.TransactionClient, volunteerId: string, userId: string) {
  const newlyEarned = (await progress(tx, volunteerId)).filter(item => !item.awardedAt && item.current >= item.target)
  for (const { code } of newlyEarned) {
    await tx.volunteerBadge.create({ data: { volunteerId, badge: code } })
    await tx.notification.create({ data: { userId, type: 'BADGE_AWARDED', message: 'You earned the ' + BADGES[code].name + ' badge.', link: '/profile' } })
  }
}

export async function markSeen(volunteerId: string, badge: BadgeCode) {
  const where = { volunteerId, badge }
  const result = await getDb().volunteerBadge.updateMany({ where: { ...where, seenAt: null }, data: { seenAt: new Date() } })
  if (!result.count && !await getDb().volunteerBadge.count({ where })) throw new HttpError(404, 'NOT_FOUND', 'Awarded badge not found')
}
