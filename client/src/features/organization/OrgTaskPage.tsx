import type { Applicant, TaskDetail } from '@volunteer-hours/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ScanLine,
  Trash2,
  UserX,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApplicationStatusPill, CategoryPill, TaskStatusPill } from '../../components/shared/meta.tsx'
import { SeatsMeter } from '../../components/shared/TaskCard.tsx'
import { MiniMap } from '../../components/shared/TaskMap.tsx'
import { Button, ButtonLink } from '../../components/ui/Button.tsx'
import { Field, Textarea } from '../../components/ui/Field.tsx'
import { Avatar, Card, Tabs } from '../../components/ui/Misc.tsx'
import { Modal } from '../../components/ui/Modal.tsx'
import { EmptyState, ErrorState, PageLoader, Skeleton } from '../../components/ui/States.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { applicationApi, taskApi } from '../../lib/endpoints.ts'
import { errorMessage } from '../../lib/errors.ts'
import { durationHours, formatHours, formatLongDay, formatNumber, formatTime, formatTimeRange, timeAgo } from '../../lib/format.ts'
import { invalidateAll, useAction, useApplicants, useTask } from '../../lib/queries.ts'
import { hasStarted, isScanWindow, taskPhase } from './taskPhase.ts'

type TabKey = 'pending' | 'accepted' | 'other'

export default function OrgTaskPage() {
  const { id = '' } = useParams()
  const task = useTask(id)
  const applicants = useApplicants(id)
  const [tab, setTab] = useState<TabKey | null>(null)
  const [rejecting, setRejecting] = useState<Applicant | null>(null)
  const [reason, setReason] = useState('')
  const [confirm, setConfirm] = useState<'cancel' | 'delete' | null>(null)
  const navigate = useNavigate()
  const client = useQueryClient()
  const toast = useToast()

  const accept = useAction((appId: string) => applicationApi.accept(appId), { success: 'Volunteer accepted. They have been notified.' })
  const reject = useAction(({ appId, reason }: { appId: string; reason?: string }) => applicationApi.reject(appId, reason), {
    success: 'Application declined',
    onSuccess: () => {
      setRejecting(null)
      setReason('')
    },
  })
  const cancel = useAction(() => taskApi.cancel(id), { success: 'Task cancelled. Volunteers have been notified.', onSuccess: () => setConfirm(null) })
  // Leave the page before refreshing, so the deleted task is not fetched again.
  const remove = useMutation({
    mutationFn: () => taskApi.remove(id),
    onSuccess: () => {
      navigate('/org/tasks', { replace: true })
      toast.show('success', 'Task deleted')
      void invalidateAll(client)
    },
    onError: (e) => toast.show('error', errorMessage(e)),
  })

  const groups = useMemo(() => {
    const items = applicants.data?.items ?? []
    return {
      pending: items.filter((a) => a.status === 'PENDING').sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)),
      accepted: items.filter((a) => a.status === 'ACCEPTED').sort((a, b) => Number(Boolean(a.attendedAt)) - Number(Boolean(b.attendedAt))),
      other: items.filter((a) => a.status !== 'PENDING' && a.status !== 'ACCEPTED'),
    }
  }, [applicants.data])

  if (task.isLoading) return <PageLoader />
  if (task.error || !task.data) return <ErrorState error={task.error} onRetry={() => void task.refetch()} />
  const t = task.data
  const phase = taskPhase(t)
  const started = hasStarted(t)
  const full = t.acceptedCount >= t.seats
  const attendedCount = groups.accepted.filter((a) => a.attendedAt).length
  const activeTab: TabKey = tab ?? (groups.pending.length > 0 && !started ? 'pending' : 'accepted')
  const list = groups[activeTab]

  return (
    <>
      <Link to="/org/tasks" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline">
        <ArrowLeft className="size-4" /> Tasks
      </Link>

      {/* Header */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryPill category={t.category} />
            <TaskStatusPill status={t.status} startsAt={t.startsAt} endsAt={t.endsAt} />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-ink sm:text-[28px]">{t.title}</h1>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-4 text-forest-500" /> {formatLongDay(t.startsAt)} · {formatTimeRange(t.startsAt, t.endsAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock3 className="size-4 text-forest-500" /> {formatHours(durationHours(t.startsAt, t.endsAt))}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4 text-forest-500" /> {t.location.address}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          {(phase === 'upcoming' || phase === 'live') && (
            <ButtonLink to={`/org/tasks/${t.id}/scan`} variant={isScanWindow(t) ? 'coral' : 'secondary'} icon={<ScanLine className="size-4" />}>
              Scan attendance
            </ButtonLink>
          )}
          {phase === 'upcoming' && (
            <ButtonLink to={`/org/tasks/${t.id}/edit`} variant="secondary" icon={<Pencil className="size-4" />}>
              Edit
            </ButtonLink>
          )}
          <ButtonLink to={`/tasks/${t.id}`} variant="ghost" icon={<ExternalLink className="size-4" />}>
            Public page
          </ButtonLink>
        </div>
      </div>

      {t.status !== 'PUBLISHED' && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-coral-100 bg-coral-50 p-4 text-sm text-coral-700">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            {t.status === 'CANCELLED' ? 'You cancelled this task. Applicants were notified.' : 'This task was suspended by the LIVO team and is hidden from volunteers.'}
            {t.statusReason && <span className="block text-ink">Reason: {t.statusReason}</span>}
          </p>
        </div>
      )}

      {/* Numbers */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 sm:col-span-2">
          <p className="mb-2 text-sm font-medium text-muted">Seats</p>
          <SeatsMeter seats={t.seats} acceptedCount={t.acceptedCount} />
        </Card>
        <Card className="p-4">
          <p className="text-sm font-medium text-muted">Waiting for review</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{applicants.data ? groups.pending.length : '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm font-medium text-muted">Checked in</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">
            {applicants.data ? attendedCount : '—'}
            <span className="text-base font-semibold text-muted"> / {t.acceptedCount}</span>
          </p>
        </Card>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_340px]">
        {/* Applicants */}
        <section aria-labelledby="applicants-title">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="applicants-title" className="text-lg font-bold text-ink">
              Applicants
            </h2>
            <Tabs
              value={activeTab}
              onChange={setTab}
              items={[
                { value: 'pending', label: 'To review', count: applicants.data ? groups.pending.length : undefined },
                { value: 'accepted', label: 'Accepted', count: applicants.data ? groups.accepted.length : undefined },
                { value: 'other', label: 'Other', count: applicants.data ? groups.other.length : undefined },
              ]}
            />
          </div>
          {activeTab === 'pending' && groups.pending.length > 0 && full && !started && (
            <p className="mb-3 rounded-xl bg-sage-50 px-4 py-2.5 text-sm text-forest-700">All seats are filled. Add seats from Edit to accept more volunteers.</p>
          )}
          {applicants.error ? (
            <ErrorState error={applicants.error} onRetry={() => void applicants.refetch()} />
          ) : applicants.isLoading ? (
            <div className="grid gap-3">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-40 rounded-card" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <EmptyState
              icon={<Users className="size-6" />}
              title={activeTab === 'pending' ? 'No applications to review' : activeTab === 'accepted' ? 'No accepted volunteers yet' : 'Nothing here'}
              body={activeTab === 'pending' ? 'New applications appear here, and you get a notification for each one.' : undefined}
            />
          ) : (
            <ul className="stagger grid gap-3">
              {list.map((a) => (
                <ApplicantCard
                  key={a.id}
                  a={a}
                  task={t}
                  canDecide={a.status === 'PENDING' && !started && t.status === 'PUBLISHED'}
                  full={full}
                  busy={(accept.isPending && accept.variables === a.id) || (reject.isPending && reject.variables?.appId === a.id)}
                  onAccept={() => accept.mutate(a.id)}
                  onReject={() => setRejecting(a)}
                />
              ))}
            </ul>
          )}
        </section>

        {/* Details */}
        <aside className="grid content-start gap-4">
          <Card className="p-5">
            <h3 className="font-bold text-ink">Description</h3>
            <p className="mt-2 text-sm whitespace-pre-line text-ink/80">{t.description}</p>
            {t.extraInfo && (
              <>
                <h3 className="mt-5 font-bold text-ink">Good to know</h3>
                <p className="mt-2 text-sm whitespace-pre-line text-ink/80">{t.extraInfo}</p>
              </>
            )}
          </Card>
          {t.questions.length > 0 && (
            <Card className="p-5">
              <h3 className="font-bold text-ink">Questions for applicants</h3>
              <ol className="mt-3 grid list-decimal gap-2 ps-5 text-sm text-ink/80">
                {t.questions.map((q) => (
                  <li key={q.id}>
                    {q.text}
                    <span className="text-muted">
                      {' '}
                      · {q.type === 'YES_NO' ? 'Yes or no' : q.type === 'CHOICE' ? q.options.join(' / ') : 'Short answer'}
                      {q.required ? '' : ' · optional'}
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          )}
          <Card className="overflow-hidden">
            <MiniMap location={t.location} className="h-40" />
            <p className="p-4 text-sm text-ink/80">{t.location.address}</p>
          </Card>
          {phase === 'upcoming' && (
            <Card className="grid gap-2 p-5">
              <h3 className="font-bold text-ink">Manage</h3>
              <p className="text-sm text-muted">{t.hasApplications ? 'Cancelling notifies every pending and accepted volunteer.' : 'No one has applied yet, so you can delete this task.'}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={<XCircle className="size-4" />} onClick={() => setConfirm('cancel')}>
                  Cancel task
                </Button>
                {!t.hasApplications && (
                  <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setConfirm('delete')}>
                    Delete
                  </Button>
                )}
              </div>
            </Card>
          )}
        </aside>
      </div>

      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        size="sm"
        title={`Decline ${rejecting?.volunteer.name ?? ''}?`}
        description="They will be notified. A short, kind reason helps them find a better fit."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejecting(null)}>
              Back
            </Button>
            <Button variant="danger" loading={reject.isPending} onClick={() => rejecting && reject.mutate({ appId: rejecting.id, reason: reason.trim() || undefined })}>
              Decline
            </Button>
          </>
        }
      >
        <Field label="Reason" optional hint={`${reason.length} / 500`}>
          {(p) => <Textarea {...p} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. We need volunteers with a car for this task." />}
        </Field>
      </Modal>

      <Modal
        open={confirm === 'cancel'}
        onClose={() => setConfirm(null)}
        size="sm"
        title="Cancel this task?"
        description={`${groups.pending.length + groups.accepted.length} pending and accepted volunteers will be notified. This cannot be undone.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Keep task
            </Button>
            <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate(undefined)}>
              Cancel task
            </Button>
          </>
        }
      />
      <Modal
        open={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        size="sm"
        title="Delete this task?"
        description="It will be removed permanently. This cannot be undone."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Keep task
            </Button>
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
              Delete
            </Button>
          </>
        }
      />
    </>
  )
}

function ApplicantCard({
  a,
  task,
  canDecide,
  full,
  busy,
  onAccept,
  onReject,
}: {
  a: Applicant
  task: TaskDetail
  canDecide: boolean
  full: boolean
  busy: boolean
  onAccept: () => void
  onReject: () => void
}) {
  const v = a.volunteer
  const ended = Date.parse(task.endsAt) <= Date.now()
  return (
    <li className="rounded-card border border-line bg-white p-4 shadow-soft sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Avatar name={v.name} src={v.photoUrl} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-[17px] font-bold text-ink">{v.name}</p>
            {a.status !== 'PENDING' && <ApplicationStatusPill status={a.status} attended={Boolean(a.attendedAt)} absent={a.absent} />}
          </div>
          <p className="text-sm text-muted">
            Applied {timeAgo(a.createdAt)} · {formatNumber(v.stats.totalHours)} h verified · {v.stats.attendedCount} {v.stats.attendedCount === 1 ? 'task' : 'tasks'} attended
            {v.stats.absentCount > 0 && ` · ${v.stats.absentCount} missed`}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <a href={`tel:${v.phone}`} className="inline-flex items-center gap-1.5 text-forest-700 hover:underline">
              <Phone className="size-3.5" /> {v.phone}
            </a>
            <a href={`mailto:${v.email}`} className="inline-flex min-w-0 items-center gap-1.5 text-forest-700 hover:underline">
              <Mail className="size-3.5" /> <span className="truncate">{v.email}</span>
            </a>
          </div>
          {v.bio && <p className="mt-3 text-sm text-ink/80">{v.bio}</p>}
          {v.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {v.skills.map((s) => (
                <span key={s} className="rounded-full bg-sage-100 px-2.5 py-0.5 text-xs font-medium text-forest-800">
                  {s}
                </span>
              ))}
            </div>
          )}
          {a.answers.length > 0 && (
            <dl className="mt-4 grid gap-2 rounded-xl bg-cream p-3 text-sm">
              {a.answers.map((ans) => (
                <div key={ans.questionId}>
                  <dt className="text-muted">{ans.question}</dt>
                  <dd className="font-semibold text-ink">{ans.value === 'yes' ? 'Yes' : ans.value === 'no' ? 'No' : ans.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {a.hasTimeConflict && a.status === 'PENDING' && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#fdf1d8] px-3 py-2 text-sm text-[#6b4a00]">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" /> Already confirmed for another task at the same time, so they cannot be accepted.
            </p>
          )}
          {a.status === 'REJECTED' && a.rejectionReason && <p className="mt-3 text-sm text-muted">Your reason: “{a.rejectionReason}”</p>}
          {a.status === 'ACCEPTED' && (
            <p className="mt-3 flex items-center gap-2 text-sm">
              {a.attendedAt ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1d6b45]">
                  <CheckCircle2 className="size-4" /> Checked in at {formatTime(a.attendedAt)}
                </span>
              ) : a.absent || ended ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-coral-700">
                  <UserX className="size-4" /> Did not check in
                </span>
              ) : (
                <span className="text-muted">Not checked in yet</span>
              )}
            </p>
          )}
        </div>
        {canDecide && (
          <div className="flex shrink-0 gap-2 sm:flex-col">
            <Button size="sm" icon={<Check className="size-4" />} loading={busy} disabled={full || a.hasTimeConflict} onClick={onAccept} className="flex-1">
              Accept
            </Button>
            <Button size="sm" variant="secondary" icon={<X className="size-4" />} disabled={busy} onClick={onReject} className="flex-1">
              Decline
            </Button>
          </div>
        )}
      </div>
    </li>
  )
}
