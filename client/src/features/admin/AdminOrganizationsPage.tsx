import type { AdminOrganization, OrganizationStatus } from '@volunteer-hours/shared'
import { Building2, Check, ExternalLink, Mail, MapPin, Phone, RotateCcw, Search, ShieldOff, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { LicenseViewer } from '../../components/shared/LicenseViewer.tsx'
import { OrganizationStatusPill } from '../../components/shared/meta.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Input } from '../../components/ui/Field.tsx'
import { PageHeader, Tabs } from '../../components/ui/Misc.tsx'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { adminApi } from '../../lib/endpoints.ts'
import { formatFullDate } from '../../lib/format.ts'
import { useAction, useAdminOrganizations } from '../../lib/queries.ts'
import { ReasonDialog } from './ReasonDialog.tsx'

type TabKey = OrganizationStatus | 'ALL'
const TABS: TabKey[] = ['PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED', 'ALL']
const LABELS: Record<TabKey, string> = { PENDING: 'Pending', APPROVED: 'Approved', SUSPENDED: 'Suspended', REJECTED: 'Rejected', ALL: 'All' }

export default function AdminOrganizationsPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('status')?.toUpperCase() as TabKey | undefined
  const tab: TabKey = raw && TABS.includes(raw) ? raw : 'PENDING'
  const [q, setQ] = useState('')
  const [dialog, setDialog] = useState<{ kind: 'reject' | 'suspend'; org: AdminOrganization } | null>(null)
  // One request for all organizations gives the counts for every tab.
  const { data, isLoading, error, refetch } = useAdminOrganizations()

  const approve = useAction((id: string) => adminApi.approve(id), { success: (o) => `${o.name} is approved` })
  const reactivate = useAction((id: string) => adminApi.reactivate(id), { success: (o) => `${o.name} is active again` })
  const reject = useAction(({ id, reason }: { id: string; reason: string }) => adminApi.reject(id, reason), { success: 'Organization rejected', onSuccess: () => setDialog(null) })
  const suspend = useAction(({ id, reason }: { id: string; reason: string }) => adminApi.suspend(id, reason), { success: 'Organization suspended', onSuccess: () => setDialog(null) })

  const counts = useMemo(() => {
    const c: Record<TabKey, number> = { PENDING: 0, APPROVED: 0, SUSPENDED: 0, REJECTED: 0, ALL: 0 }
    for (const o of data?.items ?? []) {
      c[o.status] += 1
      c.ALL += 1
    }
    return c
  }, [data])

  const term = q.trim().toLowerCase()
  const items = (data?.items ?? [])
    .filter((o) => tab === 'ALL' || o.status === tab)
    .filter((o) => !term || o.name.toLowerCase().includes(term) || o.email.toLowerCase().includes(term) || o.licenseNumber.toLowerCase().includes(term))
    .sort((a, b) => (tab === 'PENDING' ? Date.parse(a.createdAt) - Date.parse(b.createdAt) : Date.parse(b.createdAt) - Date.parse(a.createdAt)))

  return (
    <>
      <PageHeader title="Organizations" description="Review new organizations and their licences, and keep the platform trustworthy." />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onChange={(v) => setParams(v === 'PENDING' ? {} : { status: v.toLowerCase() }, { replace: true })} items={TABS.map((t) => ({ value: t, label: LABELS[t], count: data ? counts[t] : undefined }))} />
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or licence no." className="ps-10" aria-label="Search organizations" />
        </div>
      </div>

      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 rounded-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={<Building2 className="size-6" />} title={term ? 'No organizations match your search' : tab === 'PENDING' ? 'No organizations waiting for review' : `No ${LABELS[tab].toLowerCase()} organizations`} body={tab === 'PENDING' && !term ? 'You will get a notification when a new organization registers.' : undefined} />
      ) : (
        <ul className="stagger grid gap-3">
          {items.map((o) => (
            <li key={o.id} className="rounded-card border border-line bg-white p-5 shadow-soft">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-1 gap-4">
                  {o.logoUrl ? (
                    <img src={o.logoUrl} alt="" className="size-14 shrink-0 rounded-2xl border border-line object-cover" />
                  ) : (
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-sage-100 text-forest-700">
                      <Building2 className="size-6" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-lg font-bold text-ink">{o.name}</p>
                      <OrganizationStatusPill status={o.status} />
                    </div>
                    <p className="text-sm text-muted">
                      Registered {formatFullDate(o.createdAt)} · Licence no. <span className="font-semibold text-ink">{o.licenseNumber}</span> · {o.taskCount} {o.taskCount === 1 ? 'task' : 'tasks'}
                    </p>
                    <p className="mt-2 line-clamp-2 text-sm text-ink/80">{o.description}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                      <a href={`mailto:${o.email}`} className="inline-flex items-center gap-1.5 hover:text-forest-700">
                        <Mail className="size-3.5" /> {o.email}
                      </a>
                      <a href={`tel:${o.phone}`} className="inline-flex items-center gap-1.5 hover:text-forest-700">
                        <Phone className="size-3.5" /> {o.phone}
                      </a>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3.5" /> {o.location.address}
                      </span>
                      {o.websiteUrl && (
                        <a href={o.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-forest-700">
                          <ExternalLink className="size-3.5" /> Website
                        </a>
                      )}
                    </div>
                    {o.statusReason && (o.status === 'REJECTED' || o.status === 'SUSPENDED') && (
                      <p className="mt-3 rounded-xl bg-cream px-3 py-2 text-sm text-ink/80">
                        <span className="font-semibold">Reason:</span> {o.statusReason}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 lg:w-48 lg:flex-col lg:items-stretch">
                  {o.hasLicenseFile ? <LicenseViewer organizationId={o.id} name={o.name} /> : <span className="text-sm text-coral-700">No licence file uploaded</span>}
                  {o.status === 'PENDING' && (
                    <>
                      <Button size="sm" icon={<Check className="size-4" />} loading={approve.isPending && approve.variables === o.id} onClick={() => approve.mutate(o.id)}>
                        Approve
                      </Button>
                      <Button size="sm" variant="ghost" icon={<X className="size-4" />} onClick={() => setDialog({ kind: 'reject', org: o })}>
                        Reject
                      </Button>
                    </>
                  )}
                  {o.status === 'APPROVED' && (
                    <Button size="sm" variant="ghost" icon={<ShieldOff className="size-4" />} onClick={() => setDialog({ kind: 'suspend', org: o })}>
                      Suspend
                    </Button>
                  )}
                  {o.status === 'SUSPENDED' && (
                    <Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" />} loading={reactivate.isPending && reactivate.variables === o.id} onClick={() => reactivate.mutate(o.id)}>
                      Reactivate
                    </Button>
                  )}
                  {o.status === 'REJECTED' && <span className="text-xs text-muted">Waiting for the organization to resubmit.</span>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ReasonDialog
        key={`reject-${dialog?.org.id}`}
        open={dialog?.kind === 'reject'}
        title={`Reject ${dialog?.org.name ?? ''}?`}
        description="They can fix their details and resubmit."
        confirmLabel="Reject"
        placeholder="e.g. The licence image is unreadable. Please upload a clear copy."
        loading={reject.isPending}
        onClose={() => setDialog(null)}
        onConfirm={(reason) => dialog && reject.mutate({ id: dialog.org.id, reason })}
      />
      <ReasonDialog
        key={`suspend-${dialog?.org.id}`}
        open={dialog?.kind === 'suspend'}
        title={`Suspend ${dialog?.org.name ?? ''}?`}
        description="Their tasks are hidden, and pending and accepted applications on tasks that have not ended are cancelled. Past attendance is kept."
        confirmLabel="Suspend"
        loading={suspend.isPending}
        onClose={() => setDialog(null)}
        onConfirm={(reason) => dialog && suspend.mutate({ id: dialog.org.id, reason })}
      />
    </>
  )
}
