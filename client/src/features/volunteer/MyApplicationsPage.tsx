import type { MyApplicationList } from '@volunteer-hours/shared'
import { CalendarDays, ClipboardList, MapPin, QrCode } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ApplicationStatusPill, CategoryIcon } from '../../components/shared/meta.tsx'
import { Button, ButtonLink } from '../../components/ui/Button.tsx'
import { PageHeader, Tabs } from '../../components/ui/Misc.tsx'
import { Modal } from '../../components/ui/Modal.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { applicationApi } from '../../lib/endpoints.ts'
import { formatRelativeDay, formatTimeRange, startsIn } from '../../lib/format.ts'
import { useAction, useMyApplications } from '../../lib/queries.ts'

type Item = MyApplicationList['items'][number]
type TabKey = 'upcoming' | 'pending' | 'past' | 'closed'

function bucket(a: Item): TabKey {
  const ended = Date.parse(a.task.endsAt) <= Date.now()
  if (a.status === 'ACCEPTED') return ended || a.attendedAt ? 'past' : 'upcoming'
  if (a.status === 'PENDING') return 'pending'
  return 'closed'
}

export default function MyApplicationsPage() {
  const { data, isLoading, error, refetch } = useMyApplications()
  const [tab, setTab] = useState<TabKey>('upcoming')
  const [withdrawing, setWithdrawing] = useState<Item | null>(null)
  const withdraw = useAction((id: string) => applicationApi.withdraw(id), {
    success: 'You withdrew from the task.',
    onSuccess: () => setWithdrawing(null),
  })

  const groups = useMemo(() => {
    const g: Record<TabKey, Item[]> = { upcoming: [], pending: [], past: [], closed: [] }
    for (const a of data?.items ?? []) g[bucket(a)].push(a)
    g.upcoming.sort((a, b) => Date.parse(a.task.startsAt) - Date.parse(b.task.startsAt))
    g.pending.sort((a, b) => Date.parse(a.task.startsAt) - Date.parse(b.task.startsAt))
    return g
  }, [data])

  const items = groups[tab]

  return (
    <>
      <PageHeader title="My applications" description="Track every task you applied to, from pending to attended." actions={<ButtonLink to="/explore" variant="secondary">Find more tasks</ButtonLink>} />
      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-5"
        items={[
          { value: 'upcoming', label: 'Confirmed', count: data ? groups.upcoming.length : undefined },
          { value: 'pending', label: 'Pending', count: data ? groups.pending.length : undefined },
          { value: 'past', label: 'Past', count: data ? groups.past.length : undefined },
          { value: 'closed', label: 'Closed', count: data ? groups.closed.length : undefined },
        ]}
      />
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 rounded-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="size-6" />}
          title={tab === 'upcoming' ? 'No confirmed tasks yet' : tab === 'pending' ? 'No pending applications' : tab === 'past' ? 'No past tasks yet' : 'Nothing here'}
          body={tab === 'upcoming' ? 'Apply to a task and it will show up here once the organization accepts you.' : undefined}
          action={tab !== 'closed' ? <ButtonLink to="/explore" size="sm">Browse tasks</ButtonLink> : undefined}
        />
      ) : (
        <ul className="stagger grid gap-3">
          {items.map((a) => {
            const started = Date.parse(a.task.startsAt) <= Date.now()
            const canWithdraw = (a.status === 'PENDING' || a.status === 'ACCEPTED') && !started
            return (
              <li key={a.id} className="flex flex-col gap-4 rounded-card border border-line bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:p-5">
                <CategoryIcon category={a.task.category} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/tasks/${a.taskId}`} className="font-display text-[17px] font-bold text-ink hover:text-forest-600">
                      {a.task.title}
                    </Link>
                    <ApplicationStatusPill status={a.status} attended={Boolean(a.attendedAt)} absent={a.absent} />
                  </div>
                  <p className="mt-0.5 text-sm text-muted">{a.task.organization.name}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="flex items-center gap-1.5">
                      <CalendarDays className="size-4 text-forest-500" />
                      {formatRelativeDay(a.task.startsAt)} · {formatTimeRange(a.task.startsAt, a.task.endsAt)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="size-4 text-forest-500" />
                      {a.task.location.address}
                    </span>
                  </div>
                  {a.status === 'REJECTED' && a.rejectionReason && <p className="mt-2 rounded-lg bg-[#fde4e1]/60 px-3 py-1.5 text-sm text-[#7a2a22]">“{a.rejectionReason}”</p>}
                  {a.status === 'CANCELLED' && <p className="mt-2 text-sm text-muted">This task was cancelled, suspended, or started before your application was reviewed.</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                  {tab === 'upcoming' && (
                    <>
                      <span className="text-xs font-semibold text-coral-700">{startsIn(a.task.startsAt, a.task.endsAt)}</span>
                      <ButtonLink to={`/volunteer/applications/${a.id}/qr`} size="sm" icon={<QrCode className="size-4" />}>
                        QR code
                      </ButtonLink>
                    </>
                  )}
                  {canWithdraw && (
                    <Button size="sm" variant="ghost" onClick={() => setWithdrawing(a)}>
                      Withdraw
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <Modal
        open={Boolean(withdrawing)}
        onClose={() => setWithdrawing(null)}
        size="sm"
        title="Withdraw from this task?"
        description={withdrawing ? `“${withdrawing.task.title}”. Your seat will open for another volunteer.` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdrawing(null)}>
              Keep my place
            </Button>
            <Button variant="danger" loading={withdraw.isPending} onClick={() => withdrawing && withdraw.mutate(withdrawing.id)}>
              Withdraw
            </Button>
          </>
        }
      />
    </>
  )
}
