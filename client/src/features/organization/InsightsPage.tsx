import { ANALYSIS_LIMIT_PER_HOUR, type Analysis, type Stats, type StatsPeriod } from '@volunteer-hours/shared'
import { useMutation } from '@tanstack/react-query'
import { BarChart3, CalendarCheck2, CheckCircle2, Clock3, Inbox, Sparkles, UserCheck, UserX } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button.tsx'
import { Card, PageHeader, StatCard, Tabs } from '../../components/ui/Misc.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { isApiError } from '../../lib/api.ts'
import { cn } from '../../lib/cn.ts'
import { organizationApi } from '../../lib/endpoints.ts'
import { errorMessage } from '../../lib/errors.ts'
import { formatDay, formatHourOfDay, formatNumber, formatPercent, WEEKDAYS } from '../../lib/format.ts'
import { useStats } from '../../lib/queries.ts'

export default function InsightsPage() {
  const [period, setPeriod] = useState<StatsPeriod>('30d')
  const { data, isLoading, error, refetch } = useStats(period)

  return (
    <>
      <PageHeader
        title="Insights"
        description="How your tasks perform: applications, acceptance, attendance and the times volunteers prefer."
        actions={
          <Tabs
            value={period}
            onChange={setPeriod}
            items={[
              { value: '30d', label: 'Last 30 days' },
              { value: 'all', label: 'All time' },
            ]}
          />
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isLoading || !data ? (
        <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-card" />
          ))}
        </div>
      ) : (
        <StatsView stats={data} period={period} />
      )}
    </>
  )
}

function StatsView({ stats, period }: { stats: Stats; period: StatsPeriod }) {
  return (
    <div className="grid gap-6">
      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Applications" value={stats.applications} icon={<Inbox className="size-5" />} hint={`Across ${stats.tasks} ${stats.tasks === 1 ? 'task' : 'tasks'}`} />
        <StatCard label="Acceptance rate" value={formatPercent(stats.acceptanceRate)} icon={<UserCheck className="size-5" />} hint={`${stats.accepted} accepted · ${stats.rejected} declined`} />
        <StatCard label="Attendance rate" value={formatPercent(stats.attendanceRate)} icon={<CalendarCheck2 className="size-5" />} tone="coral" hint={`${stats.attended} attended · ${stats.absent} absent`} />
        <StatCard label="Verified hours" value={formatNumber(stats.totalHours)} icon={<Clock3 className="size-5" />} tone="dark" hint="Given by your volunteers" />
      </div>

      <AnalysisCard key={period} period={period} />

      {stats.applications === 0 ? (
        <EmptyState icon={<BarChart3 className="size-6" />} title="No applications in this period yet" body="Charts appear as soon as volunteers start applying to your tasks." />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5">
              <h2 className="font-bold text-ink">From application to attendance</h2>
              <Funnel stats={stats} />
            </Card>
            <Card className="p-5 lg:col-span-2">
              <h2 className="font-bold text-ink">Busiest days</h2>
              <p className="text-sm text-muted">Applications by the weekday the task starts.</p>
              <Bars
                data={WEEKDAYS.map((name, weekday) => ({ label: name.slice(0, 3), full: name, value: stats.byWeekday.find((d) => d.weekday === weekday)?.applications ?? 0 }))}
              />
            </Card>
          </div>
          <Card className="p-5">
            <h2 className="font-bold text-ink">Busiest hours</h2>
            <p className="text-sm text-muted">Applications by the hour the task starts.</p>
            <Bars data={hourRange(stats).map((hour) => ({ label: formatHourOfDay(hour).replace(' ', ''), full: formatHourOfDay(hour), value: stats.byHour.find((h) => h.hour === hour)?.applications ?? 0 }))} compact />
          </Card>
          <Breakdown stats={stats} />
        </>
      )}
    </div>
  )
}

function hourRange(stats: Stats) {
  const used = stats.byHour.filter((h) => h.applications > 0).map((h) => h.hour)
  const from = Math.max(0, Math.min(7, ...used) - 1)
  const to = Math.min(23, Math.max(20, ...used) + 1)
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

function Funnel({ stats }: { stats: Stats }) {
  const steps = [
    { label: 'Applied', value: stats.applications, icon: Inbox },
    { label: 'Accepted', value: stats.accepted, icon: UserCheck },
    { label: 'Attended', value: stats.attended, icon: CheckCircle2 },
    { label: 'Absent', value: stats.absent, icon: UserX },
  ]
  const max = Math.max(1, stats.applications)
  return (
    <ul className="mt-5 grid gap-4">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-medium text-ink">
              <s.icon className={cn('size-4', i === 3 ? 'text-coral-600' : 'text-forest-600')} /> {s.label}
            </span>
            <span className="font-bold text-ink">{s.value}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-sage-100">
            <div className={cn('h-full origin-left animate-grow-x rounded-full', i === 3 ? 'bg-coral-400' : 'bg-gradient-to-r from-leaf-500 to-forest-600')} style={{ width: `${(s.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function Bars({ data, compact }: { data: { label: string; full: string; value: number }[]; compact?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  const top = data.reduce((best, d) => (d.value > best.value ? d : best), data[0])
  return (
    <div className="mt-5">
      <div className={cn('flex h-44 items-end', compact ? 'gap-1' : 'gap-3')} role="list">
        {data.map((d) => {
          const peak = d.value > 0 && d === top
          return (
            <div key={d.full} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" role="listitem" aria-label={`${d.full}: ${d.value} applications`}>
              <span className={cn('text-xs font-semibold opacity-0 transition group-hover:opacity-100', peak ? 'text-coral-700 opacity-100' : 'text-muted')}>{d.value}</span>
              <div
                className={cn('w-full origin-bottom animate-grow-y rounded-t-lg transition-[height] duration-700 ease-out-soft', peak ? 'bg-coral-500' : d.value ? 'bg-forest-600/80 group-hover:bg-forest-600' : 'bg-sage-100')}
                style={{ height: `${Math.max(4, (d.value / max) * 100)}%` }}
              />
            </div>
          )
        })}
      </div>
      <div className={cn('mt-2 flex border-t border-line pt-2', compact ? 'gap-1' : 'gap-3')}>
        {data.map((d, i) => (
          <span key={d.full} className={cn('min-w-0 flex-1 truncate text-center text-[11px] text-muted', compact && i % 2 === 1 && 'invisible sm:visible')}>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  )
}

function Breakdown({ stats }: { stats: Stats }) {
  return (
    <Card className="overflow-hidden">
      <div className="p-5 pb-3">
        <h2 className="font-bold text-ink">Task by task</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-y border-line bg-cream/70 text-start text-xs tracking-wide text-muted uppercase">
              <th className="px-5 py-2.5 text-start font-semibold">Task</th>
              <th className="px-3 py-2.5 text-end font-semibold">Seats</th>
              <th className="px-3 py-2.5 text-end font-semibold">Applied</th>
              <th className="px-3 py-2.5 text-end font-semibold">Accepted</th>
              <th className="px-3 py-2.5 text-end font-semibold">Attended</th>
              <th className="px-5 py-2.5 text-end font-semibold">Absent</th>
            </tr>
          </thead>
          <tbody>
            {stats.taskBreakdown.map((row) => (
              <tr key={row.taskId} className="border-b border-line last:border-0 hover:bg-sage-50/60">
                <td className="px-5 py-3">
                  <p className="font-semibold text-ink">{row.title}</p>
                  <p className="text-xs text-muted">{formatDay(row.startsAt)}</p>
                </td>
                <td className="px-3 py-3 text-end">{row.seats}</td>
                <td className="px-3 py-3 text-end">{row.applications}</td>
                <td className="px-3 py-3 text-end">{row.accepted}</td>
                <td className="px-3 py-3 text-end font-semibold text-[#1d6b45]">{row.attended}</td>
                <td className={cn('px-5 py-3 text-end', row.absent > 0 && 'font-semibold text-coral-700')}>{row.absent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

function AnalysisCard({ period }: { period: StatsPeriod }) {
  const analyze = useMutation<Analysis>({ mutationFn: () => organizationApi.analyze(period) })
  const err = analyze.error

  return (
    <div className="relative overflow-hidden rounded-panel bg-forest-800 p-6 text-white sm:p-7">
      <div className="absolute -end-20 -top-24 size-72 rounded-full bg-leaf-500/20 blur-3xl" />
      <div className="relative">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-coral-500 text-forest-950">
              <Sparkles className="size-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold">AI performance review</h2>
              <p className="text-sm text-sage-200">A short summary and three recommendations, based only on the numbers on this page.</p>
            </div>
          </div>
          <Button variant="coral" loading={analyze.isPending} onClick={() => analyze.mutate()}>
            {analyze.data ? 'Analyze again' : 'Analyze our performance'}
          </Button>
        </div>

        {analyze.isPending && (
          <div className="mt-6 grid gap-2.5" aria-live="polite">
            <p className="text-sm text-sage-200">Reading your numbers…</p>
            <div className="h-3 w-full animate-pulse rounded-full bg-white/10" />
            <div className="h-3 w-5/6 animate-pulse rounded-full bg-white/10" />
            <div className="h-3 w-2/3 animate-pulse rounded-full bg-white/10" />
          </div>
        )}

        {!analyze.isPending && err && (
          <p className="mt-6 rounded-xl bg-white/10 px-4 py-3 text-sm text-sage-100" role="alert">
            {isApiError(err, 'NOT_ENOUGH_DATA')
              ? 'There are no applications in this period yet, so there is nothing to analyze.'
              : isApiError(err, 'RATE_LIMITED')
                ? `You can run up to ${ANALYSIS_LIMIT_PER_HOUR} analyses per hour. Please try again later.`
                : isApiError(err, 'AI_UNAVAILABLE')
                  ? 'The AI review is unavailable right now. The numbers on this page are still accurate.'
                  : errorMessage(err)}
          </p>
        )}

        {!analyze.isPending && analyze.data && (
          <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
            <p className="text-[15px] leading-relaxed text-sage-50">{analyze.data.summary}</p>
            <ol className="stagger grid gap-3">
              {analyze.data.recommendations.map((r, i) => (
                <li key={i} className="flex gap-3 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/10">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-coral-500 text-sm font-bold text-forest-950">{i + 1}</span>
                  <p className="text-sm text-white">{r}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  )
}
