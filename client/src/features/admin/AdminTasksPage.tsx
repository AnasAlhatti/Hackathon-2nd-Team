import type { OrganizationTask } from '@volunteer-hours/shared'
import { CalendarDays, ClipboardList, RotateCcw, Search, ShieldOff } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { CategoryIcon, TaskStatusPill } from '../../components/shared/meta.tsx'
import { SeatsMeter } from '../../components/shared/TaskCard.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Input } from '../../components/ui/Field.tsx'
import { PageHeader, Tabs } from '../../components/ui/Misc.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { adminApi } from '../../lib/endpoints.ts'
import { formatRelativeDay, formatTimeRange } from '../../lib/format.ts'
import { useAction, useAdminTasks } from '../../lib/queries.ts'
import { ReasonDialog } from './ReasonDialog.tsx'

type TabKey = 'active' | 'suspended' | 'past'

function tabOf(t: OrganizationTask): TabKey {
  if (t.status === 'SUSPENDED') return 'suspended'
  if (t.status === 'PUBLISHED' && Date.parse(t.endsAt) > Date.now()) return 'active'
  return 'past'
}

export default function AdminTasksPage() {
  const { data, isLoading, error, refetch } = useAdminTasks()
  const [tab, setTab] = useState<TabKey>('active')
  const [q, setQ] = useState('')
  const [suspending, setSuspending] = useState<OrganizationTask | null>(null)

  const suspend = useAction(({ id, reason }: { id: string; reason: string }) => adminApi.suspendTask(id, reason), { success: 'Task suspended. Its applicants were notified.', onSuccess: () => setSuspending(null) })
  const reactivate = useAction((id: string) => adminApi.reactivateTask(id), { success: 'Task is visible again' })

  const groups = useMemo(() => {
    const g: Record<TabKey, OrganizationTask[]> = { active: [], suspended: [], past: [] }
    for (const t of data?.items ?? []) g[tabOf(t)].push(t)
    g.active.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    g.past.sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
    return g
  }, [data])

  const term = q.trim().toLowerCase()
  const items = groups[tab].filter((t) => !term || t.title.toLowerCase().includes(term) || t.organization.name.toLowerCase().includes(term))

  return (
    <>
      <PageHeader title="Tasks" description="Every task on LIVO. Suspend a task that breaks the rules; its applicants are notified." />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'active', label: 'Active', count: data ? groups.active.length : undefined },
            { value: 'suspended', label: 'Suspended', count: data ? groups.suspended.length : undefined },
            { value: 'past', label: 'Ended & cancelled', count: data ? groups.past.length : undefined },
          ]}
        />
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Task or organization" className="ps-10" aria-label="Search tasks" />
        </div>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={<ClipboardList className="size-6" />} title={term ? 'No tasks match your search' : 'No tasks here'} />
      ) : (
        <ul className="stagger grid gap-3">
          {items.map((t) => (
            <li key={t.id} className="flex flex-col gap-4 rounded-card border border-line bg-white p-4 shadow-soft sm:p-5 lg:flex-row lg:items-center">
              <CategoryIcon category={t.category} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/tasks/${t.id}`} className="font-display text-[17px] font-bold text-ink hover:text-forest-600">
                    {t.title}
                  </Link>
                  <TaskStatusPill status={t.status} startsAt={t.startsAt} endsAt={t.endsAt} />
                </div>
                <p className="mt-0.5 text-sm font-medium text-forest-700">{t.organization.name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                  <CalendarDays className="size-4 text-forest-500" /> {formatRelativeDay(t.startsAt)} · {formatTimeRange(t.startsAt, t.endsAt)}
                </p>
                {t.statusReason && <p className="mt-2 text-sm text-coral-700">Reason: {t.statusReason}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-4 lg:w-80 lg:justify-end">
                <div className="flex-1 lg:max-w-40">
                  <SeatsMeter seats={t.seats} acceptedCount={t.acceptedCount} compact />
                </div>
                {tab === 'active' && (
                  <Button size="sm" variant="ghost" icon={<ShieldOff className="size-4" />} onClick={() => setSuspending(t)}>
                    Suspend
                  </Button>
                )}
                {t.status === 'SUSPENDED' && (
                  <Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" />} loading={reactivate.isPending && reactivate.variables === t.id} onClick={() => reactivate.mutate(t.id)}>
                    Reactivate
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ReasonDialog
        key={suspending?.id ?? 'none'}
        open={Boolean(suspending)}
        title="Suspend this task?"
        description={suspending ? `“${suspending.title}” by ${suspending.organization.name} will be hidden, and its pending and accepted applications cancelled.` : undefined}
        confirmLabel="Suspend task"
        placeholder="e.g. The task asks volunteers for payment, which is not allowed."
        loading={suspend.isPending}
        onClose={() => setSuspending(null)}
        onConfirm={(reason) => suspending && suspend.mutate({ id: suspending.id, reason })}
      />
    </>
  )
}
