import { ArrowRight, Ban, Building2, ClipboardList, Clock3, ShieldCheck, Users } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { OrganizationStatusPill } from '../../components/shared/meta.tsx'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { Card, PageHeader, StatCard } from '../../components/ui/Misc.tsx'
import { ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { formatRelativeDay, timeAgo } from '../../lib/format.ts'
import { useAdminOrganizations, useAdminTasks } from '../../lib/queries.ts'

export default function AdminOverview() {
  const orgs = useAdminOrganizations()
  const tasks = useAdminTasks()

  const o = useMemo(() => {
    const items = orgs.data?.items ?? []
    return {
      pending: items.filter((x) => x.status === 'PENDING').sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
      approved: items.filter((x) => x.status === 'APPROVED').length,
      suspended: items.filter((x) => x.status === 'SUSPENDED').length,
    }
  }, [orgs.data])
  const t = useMemo(() => {
    const items = tasks.data?.items ?? []
    const active = items.filter((x) => x.status === 'PUBLISHED' && Date.parse(x.endsAt) > Date.now()).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    return {
      active,
      suspended: items.filter((x) => x.status === 'SUSPENDED').length,
      seatsOpen: active.reduce((n, x) => n + Math.max(0, x.seats - x.acceptedCount), 0),
    }
  }, [tasks.data])

  if (orgs.error) return <ErrorState error={orgs.error} onRetry={() => void orgs.refetch()} />
  const loading = orgs.isLoading || tasks.isLoading

  return (
    <>
      <PageHeader title="Admin overview" description="Approve organizations and keep tasks safe for volunteers." />
      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard tone="coral" label="Waiting for approval" value={loading ? '—' : o.pending.length} icon={<Clock3 className="size-5" />} hint={<Link to="/admin/organizations" className="font-semibold text-forest-700 hover:underline">Review now</Link>} />
        <StatCard label="Approved organizations" value={loading ? '—' : o.approved} icon={<ShieldCheck className="size-5" />} hint={o.suspended ? `${o.suspended} suspended` : undefined} />
        <StatCard label="Active tasks" value={loading ? '—' : t.active.length} icon={<ClipboardList className="size-5" />} hint={t.suspended ? `${t.suspended} suspended` : undefined} />
        <StatCard tone="dark" label="Open seats" value={loading ? '—' : t.seatsOpen} icon={<Users className="size-5" />} hint="On active tasks" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="pending-title">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="pending-title" className="text-lg font-bold text-ink">
              Waiting for approval
            </h2>
            <Link to="/admin/organizations" className="text-sm font-semibold text-forest-700 hover:underline">
              All organizations
            </Link>
          </div>
          <Card className="p-2">
            {loading ? (
              <Skeleton className="m-2 h-40" />
            ) : o.pending.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-10 text-center">
                <ShieldCheck className="size-8 text-leaf-500" />
                <p className="mt-2 font-semibold text-ink">All caught up</p>
                <p className="text-sm text-muted">New registrations appear here.</p>
              </div>
            ) : (
              <ul>
                {o.pending.slice(0, 6).map((org) => (
                  <li key={org.id}>
                    <Link to="/admin/organizations" className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-sage-50">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700">
                        <Building2 className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink">{org.name}</p>
                        <p className="text-xs text-muted">
                          Registered {timeAgo(org.createdAt)} · {org.hasLicenseFile ? 'Licence uploaded' : 'No licence yet'}
                        </p>
                      </div>
                      <OrganizationStatusPill status={org.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="tasks-title">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="tasks-title" className="text-lg font-bold text-ink">
              Coming up
            </h2>
            <Link to="/admin/tasks" className="text-sm font-semibold text-forest-700 hover:underline">
              All tasks
            </Link>
          </div>
          <Card className="p-2">
            {loading ? (
              <Skeleton className="m-2 h-40" />
            ) : t.active.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-muted">No active tasks.</p>
            ) : (
              <ul>
                {t.active.slice(0, 6).map((task) => (
                  <li key={task.id}>
                    <Link to={`/tasks/${task.id}`} className="flex items-center gap-3 rounded-xl p-3 transition hover:bg-sage-50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink">{task.title}</p>
                        <p className="text-xs text-muted">
                          {task.organization.name} · {formatRelativeDay(task.startsAt)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-muted">
                        {task.acceptedCount}/{task.seats}
                      </span>
                      <ArrowRight className="size-4 text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {t.suspended > 0 && (
            <ButtonLink to="/admin/tasks" variant="ghost" size="sm" className="mt-3" icon={<Ban className="size-4" />}>
              {t.suspended} suspended {t.suspended === 1 ? 'task' : 'tasks'}
            </ButtonLink>
          )}
        </section>
      </div>
    </>
  )
}
