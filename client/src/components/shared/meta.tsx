import type { ApplicationStatus, OrganizationStatus, TaskCategory, TaskStatus } from '@volunteer-hours/shared'
import { BookOpen, HandHeart, HeartPulse, Leaf, Sparkles, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn.ts'
import { Pill, type PillTone } from '../ui/Misc.tsx'

export const CATEGORIES: { value: TaskCategory; label: string; icon: LucideIcon; tint: string; ink: string }[] = [
  { value: 'FOOD', label: 'Food', icon: UtensilsCrossed, tint: 'bg-coral-100', ink: 'text-coral-700' },
  { value: 'EDUCATION', label: 'Education', icon: BookOpen, tint: 'bg-[#e4eef7]', ink: 'text-[#2b5c86]' },
  { value: 'HEALTH', label: 'Health', icon: HeartPulse, tint: 'bg-[#fbe5e5]', ink: 'text-[#a33a3a]' },
  { value: 'ENVIRONMENT', label: 'Environment', icon: Leaf, tint: 'bg-[#e3f2e8]', ink: 'text-[#1d6b45]' },
  { value: 'ELDERLY', label: 'Elderly', icon: HandHeart, tint: 'bg-[#f6ecd9]', ink: 'text-[#8a5a00]' },
  { value: 'OTHER', label: 'Other', icon: Sparkles, tint: 'bg-sage-100', ink: 'text-forest-700' },
]

export function categoryMeta(category: TaskCategory) {
  return CATEGORIES.find((c) => c.value === category) ?? CATEGORIES[5]
}

export function CategoryIcon({ category, className, size = 'md' }: { category: TaskCategory; className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const meta = categoryMeta(category)
  const Icon = meta.icon
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        meta.tint,
        meta.ink,
        size === 'sm' && 'size-8 rounded-lg',
        size === 'md' && 'size-11 rounded-xl',
        size === 'lg' && 'size-14 rounded-2xl',
        className,
      )}
    >
      <Icon className={size === 'lg' ? 'size-7' : size === 'md' ? 'size-5' : 'size-4'} />
    </span>
  )
}

export function CategoryPill({ category }: { category: TaskCategory }) {
  const meta = categoryMeta(category)
  const Icon = meta.icon
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', meta.tint, meta.ink)}>
      <Icon className="size-3.5" />
      {meta.label}
    </span>
  )
}

const applicationTones: Record<ApplicationStatus, [PillTone, string]> = {
  PENDING: ['amber', 'Pending'],
  ACCEPTED: ['green', 'Accepted'],
  REJECTED: ['red', 'Not accepted'],
  WITHDRAWN: ['gray', 'Withdrawn'],
  CANCELLED: ['gray', 'Cancelled'],
}

export function ApplicationStatusPill({ status, attended, absent }: { status: ApplicationStatus; attended?: boolean; absent?: boolean }) {
  if (attended) return <Pill tone="dark">Attended</Pill>
  if (absent) return <Pill tone="coral">Absent</Pill>
  const [tone, label] = applicationTones[status]
  return <Pill tone={tone}>{label}</Pill>
}

const orgTones: Record<OrganizationStatus, [PillTone, string]> = {
  PENDING: ['amber', 'Pending review'],
  APPROVED: ['green', 'Approved'],
  REJECTED: ['red', 'Rejected'],
  SUSPENDED: ['coral', 'Suspended'],
}

export function OrganizationStatusPill({ status }: { status: OrganizationStatus }) {
  const [tone, label] = orgTones[status]
  return <Pill tone={tone}>{label}</Pill>
}

export function TaskStatusPill({ status, startsAt, endsAt }: { status: TaskStatus; startsAt: string; endsAt: string }) {
  if (status === 'CANCELLED') return <Pill tone="gray">Cancelled</Pill>
  if (status === 'SUSPENDED') return <Pill tone="coral">Suspended</Pill>
  const now = Date.now()
  if (now >= Date.parse(endsAt)) return <Pill tone="gray">Ended</Pill>
  if (now >= Date.parse(startsAt))
    return (
      <Pill tone="coral" icon={<span className="size-1.5 animate-pulse rounded-full bg-coral-600" />}>
        In progress
      </Pill>
    )
  return <Pill tone="green">Open</Pill>
}
