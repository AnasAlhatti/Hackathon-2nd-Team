import { z } from 'zod'
import { dateTimeSchema } from './common.ts'

export const badgeCodeSchema = z.enum([
  'FIRST_STEP',
  'COMMITTED_VOLUNTEER',
  'COMMUNITY_HERO',
  'BIG_HEART',
  'FRIEND_OF_MANY',
])
export type BadgeCode = z.infer<typeof badgeCodeSchema>

type BadgeRule = {
  name: string
  metric: 'attendedTasks' | 'hours' | 'organizations'
  target: number
}

export const BADGES: Record<BadgeCode, BadgeRule> = {
  FIRST_STEP: { name: 'First Step', metric: 'attendedTasks', target: 1 },
  COMMITTED_VOLUNTEER: {
    name: 'Committed Volunteer',
    metric: 'attendedTasks',
    target: 5,
  },
  COMMUNITY_HERO: { name: 'Community Hero', metric: 'attendedTasks', target: 10 },
  BIG_HEART: { name: 'Big Heart', metric: 'hours', target: 50 },
  FRIEND_OF_MANY: { name: 'Friend of Many', metric: 'organizations', target: 3 },
}

export const badgeProgressSchema = z.object({
  code: badgeCodeSchema,
  current: z.number(),
  target: z.number(),
  awardedAt: dateTimeSchema.nullable(),
  seenAt: dateTimeSchema.nullable(),
})
export type BadgeProgress = z.infer<typeof badgeProgressSchema>

export const badgeListSchema = z.object({ items: z.array(badgeProgressSchema) })
export type BadgeList = z.infer<typeof badgeListSchema>
