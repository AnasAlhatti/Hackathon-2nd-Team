import { BADGES } from '@volunteer-hours/shared'
import { Building2, CalendarCheck2, Clock3, Copy, Share2, UserX } from 'lucide-react'
import { useMemo } from 'react'
import { categoryMeta, CATEGORIES } from '../../components/shared/meta.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Card, PageHeader, ProgressBar } from '../../components/ui/Misc.tsx'
import { CountUp } from '../../components/ui/Motion.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { cn } from '../../lib/cn.ts'
import { durationHours, formatFullDate, formatHours, formatNumber } from '../../lib/format.ts'
import { useBadges, useMyApplications, useVolunteerProfile } from '../../lib/queries.ts'
import { BADGE_META, BadgeCelebration, BadgeMedal } from './badges.tsx'

export default function ImpactPage() {
  const profile = useVolunteerProfile()
  const badges = useBadges()
  const apps = useMyApplications()
  const toast = useToast()

  // Hours shown here come from recorded attendance only (server-confirmed).
  const attended = useMemo(
    () =>
      (apps.data?.items ?? [])
        .filter((a) => a.attendedAt)
        .sort((a, b) => Date.parse(b.task.startsAt) - Date.parse(a.task.startsAt)),
    [apps.data],
  )
  const organizations = new Set(attended.map((a) => a.task.organization.id)).size
  const byCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const a of attended) map.set(a.task.category, (map.get(a.task.category) ?? 0) + durationHours(a.task.startsAt, a.task.endsAt))
    return CATEGORIES.map((c) => ({ ...c, hours: map.get(c.value) ?? 0 })).filter((c) => c.hours > 0).sort((a, b) => b.hours - a.hours)
  }, [attended])
  const maxCat = Math.max(1, ...byCategory.map((c) => c.hours))

  if (profile.error) return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
  const stats = profile.data?.stats

  const summary = stats
    ? `I have given ${formatNumber(stats.totalHours)} verified volunteer hours across ${stats.attendedCount} tasks with ${organizations} organizations on LIVO.`
    : ''
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: 'My LIVO impact', text: summary })
      else {
        await navigator.clipboard.writeText(summary)
        toast.show('success', 'Summary copied', 'Paste it anywhere to share your impact.')
      }
    } catch {
      /* cancelled */
    }
  }

  return (
    <>
      <BadgeCelebration />
      <PageHeader
        title="Hours & badges"
        description="Your verified contribution across every organization. Hours are added only after a QR check-in."
        actions={
          <Button variant="secondary" icon={typeof navigator !== 'undefined' && 'share' in navigator ? <Share2 className="size-4" /> : <Copy className="size-4" />} onClick={() => void share()} disabled={!stats}>
            Share my impact
          </Button>
        }
      />

      {/* Passport header */}
      <div className="relative overflow-hidden rounded-panel bg-forest-800 p-6 text-white sm:p-8">
        <div className="absolute -end-16 -top-20 size-64 rounded-full bg-leaf-500/20 blur-3xl" />
        <div className="absolute -start-10 -bottom-24 size-56 rounded-full bg-coral-500/15 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1.1fr_2fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold text-sage-300">Total verified hours</p>
            {stats ? (
              <p className="font-display text-6xl font-extrabold tracking-tight sm:text-7xl">
                <CountUp value={formatNumber(stats.totalHours)} duration={1200} />
                <span className="ms-2 text-2xl font-bold text-coral-400">h</span>
              </p>
            ) : (
              <Skeleton className="mt-2 h-16 w-40 bg-white/10" />
            )}
            <p className="mt-2 text-sm text-sage-200">{profile.data?.name}</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <PassportStat icon={<CalendarCheck2 className="size-5" />} value={stats?.attendedCount} label="Tasks attended" />
            <PassportStat icon={<Building2 className="size-5" />} value={apps.data ? organizations : undefined} label="Organizations" />
            <PassportStat icon={<UserX className="size-5" />} value={stats?.absentCount} label="Missed" />
          </div>
        </div>
      </div>

      {/* Badges */}
      <section className="mt-8" aria-labelledby="badges-title">
        <h2 id="badges-title" className="mb-4 text-lg font-bold text-ink">
          Badges
        </h2>
        {badges.error ? (
          <ErrorState error={badges.error} onRetry={() => void badges.refetch()} />
        ) : (
          <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
            {(badges.data?.items ?? []).map((b) => {
              const earned = Boolean(b.awardedAt)
              return (
                <Card key={b.code} className={cn('flex flex-col items-center p-4 text-center sm:p-5', earned && 'border-coral-100 bg-gradient-to-b from-coral-50 to-white')}>
                  <BadgeMedal code={b.code} earned={earned} size="lg" />
                  <p className="mt-3 font-display font-bold text-ink">{BADGES[b.code].name}</p>
                  <p className="text-xs text-muted">{BADGE_META[b.code].describe}</p>
                  {earned ? (
                    <p className="mt-3 text-xs font-semibold text-coral-700">Earned {formatFullDate(b.awardedAt!)}</p>
                  ) : (
                    <div className="mt-3 w-full">
                      <ProgressBar value={b.current} max={b.target} />
                      <p className="mt-1.5 text-xs text-muted">
                        {formatNumber(b.current)} / {b.target} {BADGE_META[b.code].unit}
                      </p>
                    </div>
                  )}
                </Card>
              )
            })}
            {badges.isLoading && [0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-44 rounded-card" />)}
          </div>
        )}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        {/* Hours by cause */}
        <section aria-labelledby="cause-title">
          <h2 id="cause-title" className="mb-4 text-lg font-bold text-ink">
            Hours by cause
          </h2>
          <Card className="p-5">
            {byCategory.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Your first check-in will show up here.</p>
            ) : (
              <ul className="grid gap-4">
                {byCategory.map((c) => (
                  <li key={c.value}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium text-ink">
                        <c.icon className={cn('size-4', c.ink)} /> {c.label}
                      </span>
                      <span className="font-semibold text-ink">{formatHours(c.hours)}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-sage-100">
                      <div className="h-full origin-left animate-grow-x rounded-full bg-gradient-to-r from-leaf-500 to-forest-600" style={{ width: `${(c.hours / maxCat) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        {/* Timeline */}
        <section aria-labelledby="history-title">
          <h2 id="history-title" className="mb-4 text-lg font-bold text-ink">
            Volunteering history
          </h2>
          {apps.isLoading ? (
            <Skeleton className="h-64 rounded-card" />
          ) : attended.length === 0 ? (
            <EmptyState icon={<Clock3 className="size-6" />} title="No attended tasks yet" body="After your first QR check-in, each task you attend is listed here." />
          ) : (
            <Card className="p-5">
              <ol className="relative grid gap-5 ps-6">
                <span className="absolute top-2 bottom-2 start-[7px] w-px bg-sage-200" aria-hidden="true" />
                {attended.map((a) => {
                  const meta = categoryMeta(a.task.category)
                  return (
                    <li key={a.id} className="relative">
                      <span className={cn('absolute top-1.5 -start-6 size-3.5 rounded-full border-2 border-white ring-2', meta.tint, 'ring-sage-200')} />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-semibold text-ink">{a.task.title}</p>
                        <span className="text-sm font-bold text-forest-700">+{formatHours(durationHours(a.task.startsAt, a.task.endsAt))}</span>
                      </div>
                      <p className="text-sm text-muted">
                        {a.task.organization.name} · {formatFullDate(a.task.startsAt)}
                      </p>
                    </li>
                  )
                })}
              </ol>
            </Card>
          )}
        </section>
      </div>
    </>
  )
}

function PassportStat({ icon, value, label }: { icon: React.ReactNode; value: number | undefined; label: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
      <span className="text-coral-400">{icon}</span>
      <p className="mt-2 font-display text-3xl font-bold">
        <CountUp value={value ?? '—'} />
      </p>
      <p className="text-xs text-sage-300">{label}</p>
    </div>
  )
}
