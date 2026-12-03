import type { OrganizationTask } from '@volunteer-hours/shared'
import { CalendarDays, ClipboardList, MapPin, Plus, ScanLine, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { CategoryIcon, TaskStatusPill } from '../../components/shared/meta.tsx'
import { SeatsMeter } from '../../components/shared/TaskCard.tsx'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { Input } from '../../components/ui/Field.tsx'
import { PageHeader, Tabs } from '../../components/ui/Misc.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { formatRelativeDay, formatTimeRange } from '../../lib/format.ts'
import { useOrgTasks } from '../../lib/queries.ts'
import { isScanWindow, taskPhase, type TaskPhase } from './taskPhase.ts'

type TabKey = 'active' | 'ended' | 'closed'
const tabOf = (p: TaskPhase): TabKey => (p === 'upcoming' || p === 'live' ? 'active' : p)

export default function OrgTasksPage() {
  const { data, isLoading, error, refetch } = useOrgTasks()
  const [tab, setTab] = useState<TabKey>('active')
  const [q, setQ] = useState('')

  const groups = useMemo(() => {
    const g: Record<TabKey, OrganizationTask[]> = { active: [], ended: [], closed: [] }
    for (const t of data?.items ?? []) g[tabOf(taskPhase(t))].push(t)
    g.active.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    g.ended.sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    g.closed.sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    return g
  }, [data])

  const items = groups[tab].filter((t) => t.title.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Everything you have published, with applications and check-ins."
        actions={
          <ButtonLink to="/org/tasks/new" icon={<Plus className="size-4" />}>
            New task
          </ButtonLink>
        }
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'active', label: 'Upcoming & live', count: data ? groups.active.length : undefined },
            { value: 'ended', label: 'Ended', count: data ? groups.ended.length : undefined },
            { value: 'closed', label: 'Cancelled & suspended', count: data ? groups.closed.length : undefined },
          ]}
        />
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tasks" className="ps-10" aria-label="Search tasks" />
        </div>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" />}
          title={q ? 'No tasks match your search' : tab === 'active' ? 'No upcoming tasks' : 'Nothing here yet'}
          body={tab === 'active' && !q ? 'Create a task in a minute: title, time, place and how many volunteers you need.' : undefined}
          action={tab === 'active' && !q ? <ButtonLink to="/org/tasks/new" size="sm">Create a task</ButtonLink> : undefined}
        />
      ) : (
        <ul className="stagger grid gap-3">
          {items.map((t) => (
            <li key={t.id} className="group relative flex flex-col gap-4 rounded-card border border-line bg-white p-4 shadow-soft transition hover:shadow-lift sm:flex-row sm:items-center sm:p-5">
              <CategoryIcon category={t.category} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/org/tasks/${t.id}`} className="font-display text-[17px] font-bold text-ink after:absolute after:inset-0 group-hover:text-forest-600">
                    {t.title}
                  </Link>
                  <TaskStatusPill status={t.status} startsAt={t.startsAt} endsAt={t.endsAt} />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-4 text-forest-500" />
                    {formatRelativeDay(t.startsAt)} · {formatTimeRange(t.startsAt, t.endsAt)}
                  </span>
                  <span className="flex min-w-0 items-center gap-1.5">
                    <MapPin className="size-4 shrink-0 text-forest-500" />
                    <span className="truncate">{t.location.address}</span>
                  </span>
                </div>
                {t.statusReason && <p className="mt-2 text-sm text-coral-700">Reason: {t.statusReason}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-4 sm:w-64 sm:justify-end">
                <div className="flex-1 sm:max-w-40">
                  <SeatsMeter seats={t.seats} acceptedCount={t.acceptedCount} compact />
                </div>
                {t.pendingCount > 0 && taskPhase(t) === 'upcoming' && (
                  <span className="rounded-full bg-coral-100 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-coral-700">{t.pendingCount} to review</span>
                )}
                {isScanWindow(t) && (
                  <ButtonLink to={`/org/tasks/${t.id}/scan`} size="sm" variant="coral" icon={<ScanLine className="size-4" />} className="relative z-10">
                    Scan
                  </ButtonLink>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
