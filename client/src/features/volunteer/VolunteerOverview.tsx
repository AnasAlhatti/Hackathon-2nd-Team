import { BADGES } from '@volunteer-hours/shared'
import { ArrowRight, CalendarCheck2, Clock3, Compass, Hourglass, MapPin, QrCode, Sparkles, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { CategoryIcon } from '../../components/shared/meta.tsx'
import { TaskCard, TaskCardSkeleton } from '../../components/shared/TaskCard.tsx'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { Words } from '../../components/ui/Motion.tsx'
import { Card, ProgressBar, StatCard } from '../../components/ui/Misc.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { formatHours, formatNumber, formatRelativeDay, formatTimeRange, startsIn } from '../../lib/format.ts'
import { distanceKm } from '../../lib/geo.ts'
import { useBadges, useMyApplications, useTasks, useVolunteerProfile } from '../../lib/queries.ts'
import { BadgeCelebration, BadgeMedal, nextBadge } from './badges.tsx'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function VolunteerOverview() {
  const profile = useVolunteerProfile()
  const apps = useMyApplications()
  const badges = useBadges()
  const tasks = useTasks()

  const upcoming = useMemo(
    () =>
      (apps.data?.items ?? [])
        .filter((a) => a.status === 'ACCEPTED' && !a.attendedAt && Date.parse(a.task.endsAt) > Date.now())
        .sort((a, b) => Date.parse(a.task.startsAt) - Date.parse(b.task.startsAt)),
    [apps.data],
  )
  const pending = (apps.data?.items ?? []).filter((a) => a.status === 'PENDING')
  const recommended = useMemo(() => {
    if (!tasks.data || !profile.data) return []
    const applied = new Set((apps.data?.items ?? []).map((a) => a.taskId))
    const home = profile.data.location
    return tasks.data.items
      .filter((t) => !applied.has(t.id) && t.acceptedCount < t.seats)
      .map((t) => ({ t, km: distanceKm(home, t.location) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 3)
  }, [tasks.data, profile.data, apps.data])

  if (profile.error) return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />

  const next = upcoming[0]
  const nb = badges.data ? nextBadge(badges.data.items) : undefined
  const earnedCount = badges.data?.items.filter((b) => b.awardedAt).length ?? 0

  return (
    <div className="flex flex-col gap-8">
      <BadgeCelebration />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-muted">{greeting()},</p>
          {profile.data ? <h1 className="text-3xl font-bold text-ink"><Words text={profile.data.name.split(' ')[0]} /></h1> : <Skeleton className="mt-1 h-9 w-40" />}
        </div>
        <ButtonLink to="/explore" icon={<Compass className="size-4" />}>
          Find a task
        </ButtonLink>
      </div>

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard tone="dark" label="Verified hours" value={profile.data ? formatNumber(profile.data.stats.totalHours) : '—'} icon={<Clock3 className="size-5" />} hint="Added after each QR check-in" />
        <StatCard label="Tasks attended" value={profile.data?.stats.attendedCount ?? '—'} icon={<CalendarCheck2 className="size-5" />} hint={profile.data ? `${profile.data.stats.absentCount} missed` : undefined} />
        <StatCard label="Badges earned" value={`${earnedCount} / 5`} icon={<Trophy className="size-5" />} tone="coral" hint={<Link to="/volunteer/impact" className="font-semibold text-forest-700 hover:underline">See all badges</Link>} />
        <StatCard label="Waiting for review" value={pending.length} icon={<Hourglass className="size-5" />} hint={<Link to="/volunteer/applications" className="font-semibold text-forest-700 hover:underline">My applications</Link>} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Up next */}
        <section aria-labelledby="next-title">
          <h2 id="next-title" className="mb-3 text-lg font-bold text-ink">
            Up next
          </h2>
          {apps.isLoading ? (
            <Skeleton className="h-52 rounded-card" />
          ) : next ? (
            <div className="relative overflow-hidden rounded-card bg-forest-800 p-6 text-white">
              <div className="absolute -end-10 -top-10 size-40 rounded-full bg-leaf-500/25 blur-2xl" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-500/20 px-2.5 py-1 text-xs font-bold text-coral-400">
                    {startsIn(next.task.startsAt, next.task.endsAt)}
                  </span>
                  <p className="mt-3 font-display text-2xl font-bold">{next.task.title}</p>
                  <p className="mt-1 text-sm text-sage-200">{next.task.organization.name}</p>
                  <div className="mt-4 grid gap-1.5 text-sm text-sage-100">
                    <span className="flex items-center gap-2">
                      <CalendarCheck2 className="size-4 text-coral-400" />
                      {formatRelativeDay(next.task.startsAt)} · {formatTimeRange(next.task.startsAt, next.task.endsAt)}
                    </span>
                    <span className="flex items-center gap-2">
                      <MapPin className="size-4 text-coral-400" />
                      {next.task.location.address}
                    </span>
                  </div>
                </div>
                <Link
                  to={`/volunteer/applications/${next.id}/qr`}
                  className="group flex shrink-0 flex-col items-center gap-2 rounded-2xl bg-white p-4 text-forest-800 transition hover:-translate-y-0.5"
                >
                  <QrCode className="size-16" />
                  <span className="inline-flex items-center gap-1 text-sm font-bold">
                    My QR code <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </div>
              {upcoming.length > 1 && <p className="relative mt-5 border-t border-white/10 pt-4 text-sm text-sage-200">+ {upcoming.length - 1} more confirmed {upcoming.length === 2 ? 'task' : 'tasks'}</p>}
            </div>
          ) : (
            <EmptyState icon={<CalendarCheck2 className="size-6" />} title="Nothing confirmed yet" body="When an organization accepts you, the task and your QR code appear here." action={<ButtonLink to="/explore" size="sm">Browse tasks</ButtonLink>} />
          )}
        </section>

        {/* Next badge */}
        <section aria-labelledby="badge-title">
          <h2 id="badge-title" className="mb-3 text-lg font-bold text-ink">
            Next milestone
          </h2>
          <Card className="flex h-[calc(100%-2.25rem)] flex-col p-6">
            {badges.isLoading ? (
              <Skeleton className="h-32" />
            ) : nb ? (
              <>
                <div className="flex items-center gap-4">
                  <BadgeMedal code={nb.code} earned={false} size="lg" />
                  <div>
                    <p className="font-display text-lg font-bold text-ink">{BADGES[nb.code].name}</p>
                    <p className="text-sm text-muted">
                      {formatNumber(nb.current)} of {nb.target} {BADGES[nb.code].metric === 'hours' ? 'hours' : BADGES[nb.code].metric === 'organizations' ? 'organizations' : 'tasks'}
                    </p>
                  </div>
                </div>
                <ProgressBar value={nb.current} max={nb.target} tone="coral" className="mt-5" />
                <p className="mt-3 text-sm text-muted">
                  {nb.target - nb.current <= 1 && BADGES[nb.code].metric === 'attendedTasks' ? 'Just one more task to go!' : 'Keep going, every task counts.'}
                </p>
              </>
            ) : (
              <div className="flex flex-col items-center text-center">
                <Sparkles className="size-8 text-coral-500" />
                <p className="mt-2 font-semibold text-ink">You have every badge. Amazing!</p>
              </div>
            )}
            <Link to="/volunteer/impact" className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-forest-700 hover:underline">
              Hours & badges <ArrowRight className="size-4" />
            </Link>
          </Card>
        </section>
      </div>

      {pending.length > 0 && (
        <section aria-labelledby="pending-title">
          <h2 id="pending-title" className="mb-3 text-lg font-bold text-ink">
            Waiting for the organization
          </h2>
          <div className="stagger grid gap-3 md:grid-cols-2">
            {pending.map((a) => (
              <Link key={a.id} to={`/tasks/${a.taskId}`} className="flex items-center gap-4 rounded-card border border-line bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
                <CategoryIcon category={a.task.category} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-ink">{a.task.title}</p>
                  <p className="text-sm text-muted">
                    {formatRelativeDay(a.task.startsAt)} · {formatHours((Date.parse(a.task.endsAt) - Date.parse(a.task.startsAt)) / 3_600_000)}
                  </p>
                </div>
                <span className="rounded-full bg-[#fdf1d8] px-2.5 py-1 text-xs font-semibold text-[#8a5a00]">Pending</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="rec-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="rec-title" className="text-lg font-bold text-ink">
            Recommended near you
          </h2>
          <Link to="/explore" className="text-sm font-semibold text-forest-700 hover:underline">
            See all
          </Link>
        </div>
        {tasks.isLoading || profile.isLoading ? (
          <div className="stagger grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <TaskCardSkeleton key={i} />
            ))}
          </div>
        ) : recommended.length ? (
          <div className="stagger grid gap-4 md:grid-cols-3">
            {recommended.map(({ t, km }) => (
              <TaskCard key={t.id} task={t} distanceKm={km} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<Compass className="size-6" />} title="No new tasks nearby right now" body="Check back soon, organizations publish new tasks every week." />
        )}
      </section>
    </div>
  )
}
