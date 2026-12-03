import { BADGES, type BadgeCode, type BadgeProgress } from '@volunteer-hours/shared'
import { Footprints, Handshake, Heart, Medal, Trophy, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button.tsx'
import { Modal } from '../../components/ui/Modal.tsx'
import { cn } from '../../lib/cn.ts'
import { volunteerApi } from '../../lib/endpoints.ts'
import { useAction, useBadges } from '../../lib/queries.ts'

export const BADGE_META: Record<BadgeCode, { icon: LucideIcon; describe: string; unit: string }> = {
  FIRST_STEP: { icon: Footprints, describe: 'Attend your first task', unit: 'task' },
  COMMITTED_VOLUNTEER: { icon: Medal, describe: 'Attend 5 tasks', unit: 'tasks' },
  COMMUNITY_HERO: { icon: Trophy, describe: 'Attend 10 tasks', unit: 'tasks' },
  BIG_HEART: { icon: Heart, describe: 'Give 50 hours', unit: 'hours' },
  FRIEND_OF_MANY: { icon: Handshake, describe: 'Volunteer with 3 organizations', unit: 'organizations' },
}

export function BadgeMedal({ code, earned, size = 'md' }: { code: BadgeCode; earned: boolean; size?: 'md' | 'lg' | 'xl' }) {
  const Icon = BADGE_META[code].icon
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full',
        size === 'md' && 'size-12',
        size === 'lg' && 'size-16',
        size === 'xl' && 'size-24',
        earned ? 'bg-gradient-to-br from-coral-400 to-coral-600 text-white shadow-[0_10px_24px_-10px_rgb(217_106_64/0.8)]' : 'bg-sage-100 text-sage-400',
      )}
    >
      {earned && <span className="absolute inset-1 rounded-full border-2 border-white/40" />}
      <Icon className={size === 'xl' ? 'size-11' : size === 'lg' ? 'size-7' : 'size-5'} />
    </span>
  )
}

export function nextBadge(items: BadgeProgress[]) {
  return items
    .filter((b) => !b.awardedAt)
    .sort((a, b) => b.current / b.target - a.current / a.target)[0]
}

/** Shows a congratulation for badges that were earned but not seen yet, then marks them seen. */
export function BadgeCelebration() {
  const { data } = useBadges()
  const [dismissed, setDismissed] = useState<string[]>([])
  const seen = useAction((code: BadgeCode) => volunteerApi.markBadgeSeen(code), { silentError: true })
  const unseen = data?.items.find((b) => b.awardedAt && !b.seenAt && !dismissed.includes(b.code))

  if (!unseen) return null
  const close = () => {
    setDismissed((d) => [...d, unseen.code])
    seen.mutate(unseen.code)
  }
  return (
    <Modal key={unseen.code} open onClose={close} title="You earned a new badge!" size="sm">
      <div className="flex flex-col items-center py-2 text-center">
        <div className="animate-pop">
          <BadgeMedal code={unseen.code} earned size="xl" />
        </div>
        <p className="mt-5 font-display text-2xl font-bold text-ink">{BADGES[unseen.code].name}</p>
        <p className="mt-1 text-muted">{BADGE_META[unseen.code].describe}. Thank you for showing up for your community.</p>
        <Button className="mt-6 w-full" onClick={close}>
          Wonderful
        </Button>
      </div>
    </Modal>
  )
}
