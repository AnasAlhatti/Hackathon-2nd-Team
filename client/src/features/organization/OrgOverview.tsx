import { ArrowRight, BarChart3, CalendarClock, ClipboardCheck, Clock3, Plus, ScanLine, UserCheck, Users } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { CategoryIcon } from '../../components/shared/meta.tsx'
import { SeatsMeter } from '../../components/shared/TaskCard.tsx'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { Words } from '../../components/ui/Motion.tsx'
import { Card, StatCard } from '../../components/ui/Misc.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { formatNumber, formatPercent, formatRelativeDay, formatTimeRange, startsIn } from '../../lib/format.ts'
import { useOrganization, useOrgTasks, useStats } from '../../lib/queries.ts'
import { isScanWindow, taskPhase } from './taskPhase.ts'

export default function OrgOverview() {
  const org = useOrganization()
  const tasks = useOrgTasks()
  const stats = useStats('30d')

  const groups = useMemo(() => {
    const items = tasks.data?.items ?? []
    const upcoming = items.filter((t) => taskPhase(t) === 'upcoming').sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    const scanNow = items.filter((t) => isScanWindow(t)).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    const review = upcoming.filter((t) => t.pendingCount > 0)
    return {
      upcoming,
      scanNow,
      review,
      pending: review.reduce((n, t) => n + t.pendingCount, 0),
      confirmed: upcoming.reduce((n, t) => n + t.acceptedCount, 0),
      openSeats: upcoming.reduce((n, t) => n + Math.max(0, t.seats - t.acceptedCount), 0),
    }
  }, [tasks.data])

  if (tasks.error) return <ErrorState error={tasks.error} onRetry={() => void tasks.refetch()} />

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted">Organization dashboard</p>
          {org.data ? <h1 className="text-3xl font-bold text-ink"><Words text={org.data.name} step={0.08} /></h1> : <Skeleton className="mt-1 h-9 w-56" />}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink to="/org/insights" variant="secondary" icon={<BarChart3 className="size-4" />}>
            Insights
          </ButtonLink>
          <ButtonLink to="/org/tasks/new" icon={<Plus className="size-4" />}>
            New task
          </ButtonLink>
        </div>
      </div>

      {/* Check-in open now */}
      {groups.scanNow.map((t) => (
        <div key={t.id} className="relative overflow-hidden rounded-card bg-forest-800 p-5 text-white sm:p-6">
          <div className="absolute -end-12 -top-16 size-48 rounded-full bg-coral-500/20 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
            <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-coral-500 text-forest-950">
              <span className="absolute inset-0 animate-pulse-ring rounded-2xl" />
              <ScanLine className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold tracking-wide text-coral-400 uppercase">Check-in is open · {startsIn(t.startsAt, t.endsAt)}</p>
              <p className="mt-1 truncate font-display text-xl font-bold">{t.title}</p>
              <p className="text-sm text-sage-200">
                {formatTimeRange(t.startsAt, t.endsAt)} · {t.acceptedCount} confirmed {t.acceptedCount === 1 ? 'volunteer' : 'volunteers'}
              </p>
            </div>
            <ButtonLink to={`/org/tasks/${t.id}/scan`} variant="coral" icon={<ScanLine className="size-4" />}>
              Scan volunteers
            </ButtonLink>
          </div>
        </div>
      ))}

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Applications to review" value={tasks.data ? groups.pending : '—'} icon={<ClipboardCheck className="size-5" />} tone="coral" hint={groups.review.length ? `Across ${groups.review.length} ${groups.review.length === 1 ? 'task' : 'tasks'}` : 'All caught up'} />
        <StatCard label="Upcoming tasks" value={tasks.data ? groups.upcoming.length : '—'} icon={<CalendarClock className="size-5" />} hint={tasks.data ? `${groups.openSeats} open seats` : undefined} />
        <StatCard label="Confirmed volunteers" value={tasks.data ? groups.confirmed : '—'} icon={<Users className="size-5" />} hint="For upcoming tasks" />
        <StatCard
          tone="dark"
          label="Verified hours · 30 days"
          value={stats.data ? formatNumber(stats.data.totalHours) : '—'}
          icon={<Clock3 className="size-5" />}
          hint={stats.data ? `Attendance rate ${formatPercent(stats.data.attendanceRate)}` : undefined}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section aria-labelledby="up-title">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="up-title" className="text-lg font-bold text-ink">
              Upcoming tasks
            </h2>
            <Link to="/org/tasks" className="text-sm font-semibold text-forest-700 hover:underline">
              All tasks
            </Link>
          </div>
          {tasks.isLoading ? (
            <div className="grid gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-24 rounded-card" />
              ))}
            </div>
          ) : groups.upcoming.length === 0 ? (
            <EmptyState icon={<CalendarClock className="size-6" />} title="No upcoming tasks" body="Publish a task and volunteers nearby will see it on the map right away." action={<ButtonLink to="/org/tasks/new" size="sm">Create a task</ButtonLink>} />
          ) : (
            <ul className="stagger grid gap-3">
              {groups.upcoming.slice(0, 5).map((t) => (
                <li key={t.id}>
                  <Link to={`/org/tasks/${t.id}`} className="group flex items-center gap-4 rounded-card border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
                    <CategoryIcon category={t.category} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink group-hover:text-forest-600">{t.title}</p>
                      <p className="text-sm text-muted">
                        {formatRelativeDay(t.startsAt)} · {formatTimeRange(t.startsAt, t.endsAt)}
                      </p>
                      <div className="mt-2 max-w-xs">
                        <SeatsMeter seats={t.seats} acceptedCount={t.acceptedCount} compact />
                      </div>
                    </div>
                    {t.pendingCount > 0 && (
                      <span className="shrink-0 rounded-full bg-coral-100 px-2.5 py-1 text-xs font-bold text-coral-700">{t.pendingCount} new</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="review-title">
            <h2 id="review-title" className="mb-3 text-lg font-bold text-ink">
              Needs your review
            </h2>
            <Card className="p-2">
              {tasks.isLoading ? (
                <Skeleton className="m-2 h-24" />
              ) : groups.review.length === 0 ? (
                <div className="flex flex-col items-center px-4 py-8 text-center">
                  <UserCheck className="size-7 text-leaf-500" />
                  <p className="mt-2 font-semibold text-ink">No applications waiting</p>
                  <p className="text-sm text-muted">New applications appear here.</p>
                </div>
              ) : (
                <ul>
                  {groups.review.map((t) => (
                    <li key={t.id}>
                      <Link to={`/org/tasks/${t.id}`} className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-sage-50">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-coral-100 text-sm font-bold text-coral-700">{t.pendingCount}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{t.title}</p>
                          <p className="text-xs text-muted">{formatRelativeDay(t.startsAt)}</p>
                        </div>
                        <ArrowRight className="size-4 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <Link to="/org/insights" className="group rounded-card border border-line bg-gradient-to-br from-sage-50 to-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-forest-700 text-white">
                <BarChart3 className="size-5" />
              </span>
              <div className="flex-1">
                <p className="font-semibold text-ink">Last 30 days</p>
                <p className="text-sm text-muted">
                  {stats.data ? `${stats.data.applications} applications · ${formatPercent(stats.data.acceptanceRate)} accepted` : 'Loading…'}
                </p>
              </div>
              <ArrowRight className="size-4 text-muted transition group-hover:translate-x-0.5" />
            </div>
            <p className="mt-3 text-sm text-forest-700">Get an AI summary and three practical recommendations.</p>
          </Link>
        </div>
      </div>
    </div>
  )
}
