import type { OrganizationSummary, TaskSummary } from '@volunteer-hours/shared'
import { BadgeCheck, CalendarDays, Clock3, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { cn } from '../../lib/cn.ts'
import { durationHours, formatHours, formatRelativeDay, formatTimeRange } from '../../lib/format.ts'
import { formatDistance } from '../../lib/geo.ts'
import { taskPhoto } from '../../lib/taskPhoto.ts'
import { Avatar } from '../ui/Misc.tsx'
import { CategoryIcon, CategoryPill } from './meta.tsx'

export function OrgLine({ organization, className }: { organization: OrganizationSummary; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2 text-sm text-muted', className)}>
      <Avatar name={organization.name} src={organization.logoUrl} size={22} className="rounded-md" />
      <span className="truncate font-medium text-ink/80">{organization.name}</span>
      <BadgeCheck className="size-4 shrink-0 text-leaf-500" aria-label="Approved organization" />
    </span>
  )
}

/** "3 / 5 volunteers confirmed" (scenario §8). */
export function SeatsMeter({ seats, acceptedCount, compact }: { seats: number; acceptedCount: number; compact?: boolean }) {
  const full = acceptedCount >= seats
  const pct = Math.min(100, (acceptedCount / seats) * 100)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className="font-semibold text-ink">
          {acceptedCount} / {seats} <span className="font-normal text-muted">{compact ? 'confirmed' : 'volunteers confirmed'}</span>
        </span>
        {full ? <span className="font-semibold text-coral-700">Full</span> : <span className="text-muted">{seats - acceptedCount} open</span>}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-sage-100">
        <div className={cn('h-full origin-left animate-grow-x rounded-full', full ? 'bg-coral-500' : 'bg-leaf-500')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

type TaskCardProps = {
  task: TaskSummary
  distanceKm?: number | null
  active?: boolean
  onHover?: (id: string | null) => void
  className?: string
}

export function TaskCard({ task, distanceKm, active, onHover, className }: TaskCardProps) {
  const hours = durationHours(task.startsAt, task.endsAt)
  return (
    <Link
      to={`/tasks/${task.id}`}
      onMouseEnter={() => onHover?.(task.id)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(task.id)}
      className={cn(
        'group flex flex-col gap-4 rounded-card border bg-white p-5 shadow-soft transition duration-300 ease-out-soft hover:-translate-y-1.5 hover:shadow-float',
        active ? 'border-forest-500 ring-4 ring-sage-200' : 'border-line hover:border-sage-300',
        className,
      )}
    >
      <img src={taskPhoto(task)} alt="" loading="lazy" className="-mx-5 -mt-5 h-40 w-[calc(100%+2.5rem)] max-w-none rounded-t-card object-cover" />
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex shrink-0 transition duration-300 ease-out-soft group-hover:scale-110 group-hover:-rotate-6">
          <CategoryIcon category={task.category} />
        </span>
        <CategoryPill category={task.category} />
      </div>
      <div className="min-w-0">
        <h3 className="text-[17px] font-bold leading-snug text-ink transition group-hover:text-forest-600">{task.title}</h3>
        <OrgLine organization={task.organization} className="mt-1.5 max-w-full" />
      </div>
      <dl className="grid gap-2 text-sm text-muted">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-4 shrink-0 text-forest-500" />
          <dt className="sr-only">Date</dt>
          <dd>
            <span className="font-medium text-ink">{formatRelativeDay(task.startsAt)}</span> · {formatTimeRange(task.startsAt, task.endsAt)}
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <Clock3 className="size-4 shrink-0 text-forest-500" />
          <dt className="sr-only">Duration</dt>
          <dd>{formatHours(hours)}</dd>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <MapPin className="size-4 shrink-0 text-forest-500" />
          <dt className="sr-only">Location</dt>
          <dd className="truncate">
            {task.location.address}
            {distanceKm != null && <span className="text-forest-600"> · {formatDistance(distanceKm)}</span>}
          </dd>
        </div>
      </dl>
      <div className="mt-auto">
        <SeatsMeter seats={task.seats} acceptedCount={task.acceptedCount} compact />
      </div>
    </Link>
  )
}

export function TaskCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-card border border-line bg-white p-5">
      <div className="flex justify-between">
        <div className="skeleton size-11 rounded-xl" />
        <div className="skeleton h-6 w-20 rounded-full" />
      </div>
      <div className="skeleton h-5 w-3/4" />
      <div className="skeleton h-4 w-1/2" />
      <div className="space-y-2">
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton h-4 w-1/3" />
        <div className="skeleton h-4 w-3/4" />
      </div>
      <div className="skeleton h-2 w-full rounded-full" />
    </div>
  )
}
