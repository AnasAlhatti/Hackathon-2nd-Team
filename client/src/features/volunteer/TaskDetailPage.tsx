import type { TaskDetail } from '@volunteer-hours/shared'
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Hourglass,
  Info,
  ListChecks,
  MapPin,
  QrCode,
  Share2,
  TriangleAlert,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { CategoryIcon, CategoryPill, TaskStatusPill } from '../../components/shared/meta.tsx'
import { SeatsMeter } from '../../components/shared/TaskCard.tsx'
import { MiniMap } from '../../components/shared/TaskMap.tsx'
import { Button, ButtonLink } from '../../components/ui/Button.tsx'
import { Avatar } from '../../components/ui/Misc.tsx'
import { Modal } from '../../components/ui/Modal.tsx'
import { ErrorState, Skeleton } from '../../components/ui/States.tsx'
import { useToast } from '../../components/ui/Toast.tsx'
import { isApiError } from '../../lib/api.ts'
import { applicationApi } from '../../lib/endpoints.ts'
import { durationHours, formatHours, formatLongDay, formatTimeRange, startsIn } from '../../lib/format.ts'
import { useAction, useTask } from '../../lib/queries.ts'
import { taskPhoto } from '../../lib/taskPhoto.ts'
import { useAuth } from '../auth/AuthProvider.tsx'
import { ApplyDialog } from './ApplyDialog.tsx'
import { AskAssistant } from './AskAssistant.tsx'

export default function TaskDetailPage() {
  const { id = '' } = useParams()
  const { data: task, isLoading, error, refetch } = useTask(id)

  if (isLoading) return <DetailSkeleton />
  if (error || !task) {
    return (
      <div className="wrap py-16">
        {isApiError(error, 'NOT_FOUND') ? (
          <div className="mx-auto max-w-md text-center">
            <h1 className="text-3xl font-bold text-ink">This task is not available</h1>
            <p className="mt-3 text-muted">It may have started, been cancelled or removed.</p>
            <ButtonLink to="/explore" className="mt-6">
              Find other tasks
            </ButtonLink>
          </div>
        ) : (
          <ErrorState error={error} onRetry={() => void refetch()} />
        )}
      </div>
    )
  }
  return <TaskDetailView task={task} />
}

function TaskDetailView({ task }: { task: TaskDetail }) {
  const navigate = useNavigate()
  const toast = useToast()
  const hours = durationHours(task.startsAt, task.endsAt)

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: task.title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.show('success', 'Link copied')
      }
    } catch {
      /* user cancelled */
    }
  }

  return (
    <div className="pb-20">
      <div className="border-b border-line bg-white">
        <div className="wrap py-8 sm:py-10">
          <button type="button" onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline">
            <ArrowLeft className="size-4" /> Back
          </button>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <CategoryIcon category={task.category} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryPill category={task.category} />
                <TaskStatusPill status={task.status} startsAt={task.startsAt} endsAt={task.endsAt} />
              </div>
              <h1 className="mt-3 text-3xl font-bold text-ink sm:text-[40px] sm:leading-tight">{task.title}</h1>
              <p className="mt-2 flex items-center gap-2 text-muted">
                <Avatar name={task.organization.name} src={task.organization.logoUrl} size={24} className="rounded-md" />
                <span className="font-medium text-ink/80">{task.organization.name}</span>
                <BadgeCheck className="size-4 text-leaf-500" aria-label="Approved organization" />
              </p>
            </div>
            <Button variant="secondary" size="sm" icon={<Share2 className="size-4" />} onClick={() => void share()}>
              Share
            </Button>
          </div>
        </div>
      </div>

      <div className="wrap grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-8">
          {task.status !== 'PUBLISHED' && (
            <div className="flex gap-3 rounded-card border border-coral-100 bg-coral-50 p-4 text-sm text-ink" role="status">
              <TriangleAlert className="size-5 shrink-0 text-coral-600" />
              <div>
                <p className="font-semibold">{task.status === 'CANCELLED' ? 'This task was cancelled by the organization.' : 'This task was suspended by LIVO.'}</p>
                {task.statusReason && <p className="mt-0.5 text-muted">{task.statusReason}</p>}
              </div>
            </div>
          )}

          <img src={taskPhoto(task)} alt="" className="aspect-[16/8] w-full rounded-card object-cover shadow-soft" />

          <dl className="grid gap-3 sm:grid-cols-3">
            <InfoTile icon={<CalendarDays className="size-5" />} label="Date" value={formatLongDay(task.startsAt)} />
            <InfoTile icon={<Clock3 className="size-5" />} label="Time" value={formatTimeRange(task.startsAt, task.endsAt)} />
            <InfoTile icon={<Hourglass className="size-5" />} label="Duration" value={`${formatHours(hours)} of verified hours`} />
          </dl>

          <section aria-labelledby="about-task">
            <h2 id="about-task" className="text-xl font-bold text-ink">
              About this task
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed whitespace-pre-line text-ink/85">{task.description}</p>
          </section>

          {task.extraInfo && (
            <section aria-labelledby="good-to-know" className="rounded-card border border-line bg-white p-5 shadow-soft">
              <h2 id="good-to-know" className="flex items-center gap-2 text-lg font-bold text-ink">
                <Info className="size-5 text-forest-600" /> Good to know
              </h2>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-ink/85">{task.extraInfo}</p>
            </section>
          )}

          <section aria-labelledby="where" className="grid gap-4">
            <h2 id="where" className="text-xl font-bold text-ink">
              Where
            </h2>
            <p className="flex items-center gap-2 text-ink/85">
              <MapPin className="size-5 text-forest-600" /> {task.location.address}
            </p>
            <MiniMap location={task.location} className="h-56" />
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${task.location.lat},${task.location.lng}${task.location.placeId ? `&query_place_id=${task.location.placeId}` : ''}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline"
            >
              Open in Google Maps <ExternalLink className="size-3.5" />
            </a>
          </section>

          <AskAssistant taskId={task.id} organizationName={task.organization.name} />

          <section aria-labelledby="org" className="rounded-card border border-line bg-white p-5 shadow-soft">
            <h2 id="org" className="text-lg font-bold text-ink">
              About the organization
            </h2>
            <div className="mt-4 flex items-start gap-4">
              <Avatar name={task.organization.name} src={task.organization.logoUrl} size={52} className="rounded-xl" />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-semibold text-ink">
                  {task.organization.name} <BadgeCheck className="size-4 text-leaf-500" />
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{task.organization.description}</p>
                {task.organization.websiteUrl && (
                  <a href={task.organization.websiteUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-forest-700 hover:underline">
                    Website <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <ApplyCard task={task} />
        </aside>
      </div>
    </div>
  )
}

function InfoTile({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-card border border-line bg-white p-4 shadow-soft">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-muted">{label}</dt>
        <dd className="mt-0.5 font-semibold text-ink">{value}</dd>
      </div>
    </div>
  )
}

function ApplyCard({ task }: { task: TaskDetail }) {
  const { user } = useAuth()
  const [applyOpen, setApplyOpen] = useState(false)
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const apply = useAction((answers: { questionId: string; value: string }[]) => applicationApi.apply(task.id, { answers }), {
    success: 'Application sent. The organization will review it soon.',
    silentError: true,
    onSuccess: () => setApplyOpen(false),
  })
  const withdraw = useAction((applicationId: string) => applicationApi.withdraw(applicationId), {
    success: 'You withdrew. Your seat is free for someone else.',
    onSuccess: () => setWithdrawOpen(false),
  })

  const now = Date.now()
  const hasStarted = now >= Date.parse(task.startsAt)
  const full = task.acceptedCount >= task.seats
  const open = task.status === 'PUBLISHED' && !hasStarted
  const mine = task.myApplication
  const canReapply = !mine || mine.status === 'WITHDRAWN' || mine.status === 'CANCELLED'

  let body: React.ReactNode
  if (!user) {
    body = (
      <ButtonLink to={`/login?next=/tasks/${task.id}`} size="lg" className="w-full">
        Sign in to apply
      </ButtonLink>
    )
  } else if (user.role !== 'VOLUNTEER') {
    body = <p className="rounded-xl bg-sage-50 p-3 text-sm text-forest-700">Only volunteer accounts can apply to tasks.</p>
  } else if (mine?.status === 'PENDING') {
    body = (
      <StatusBlock icon={<Hourglass className="size-5" />} tone="amber" title="Application sent" body="The organization will accept or reject it before the task starts.">
        {open && (
          <Button variant="secondary" className="w-full" onClick={() => setWithdrawOpen(true)}>
            Withdraw application
          </Button>
        )}
      </StatusBlock>
    )
  } else if (mine?.status === 'ACCEPTED') {
    body = (
      <StatusBlock icon={<CheckCircle2 className="size-5" />} tone="green" title="You’re in!" body="Show your personal QR code when you arrive.">
        <ButtonLink to={`/volunteer/applications/${mine.id}/qr`} className="w-full" icon={<QrCode className="size-4" />}>
          Show my QR code
        </ButtonLink>
        {open && (
          <Button variant="ghost" className="w-full" onClick={() => setWithdrawOpen(true)}>
            I can’t make it
          </Button>
        )}
      </StatusBlock>
    )
  } else if (mine?.status === 'REJECTED') {
    body = <StatusBlock icon={<XCircle className="size-5" />} tone="red" title="Not accepted this time" body="You can’t apply to this task again, but there are many others waiting." />
  } else if (!open) {
    body = <p className="rounded-xl bg-sage-50 p-3 text-sm text-muted">{hasStarted ? 'Applications closed when the task started.' : 'This task is not accepting applications.'}</p>
  } else if (full) {
    body = (
      <div className="grid gap-2">
        <Button size="lg" className="w-full" disabled>
          All seats are taken
        </Button>
        <p className="text-center text-xs text-muted">If someone withdraws, applications open again.</p>
      </div>
    )
  } else if (canReapply) {
    body = (
      <div className="grid gap-2">
        <Button size="lg" className="w-full" onClick={() => (apply.reset(), setApplyOpen(true))}>
          {mine ? 'Apply again' : task.questions.length ? 'Apply' : 'Apply in one click'}
        </Button>
        <p className="text-center text-xs text-muted">The organization reviews every application.</p>
      </div>
    )
  }

  return (
    <div className="rounded-panel border border-line bg-white p-6 shadow-lift">
      <p className="text-sm font-medium text-muted">{startsIn(task.startsAt, task.endsAt)}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">
        {formatHours(durationHours(task.startsAt, task.endsAt))} <span className="text-base font-medium text-muted">to give</span>
      </p>
      <div className="my-5">
        <SeatsMeter seats={task.seats} acceptedCount={task.acceptedCount} />
      </div>
      {task.questions.length > 0 && canReapply && open && (
        <p className="mb-4 flex items-center gap-2 text-sm text-muted">
          <ListChecks className="size-4 text-forest-600" /> {task.questions.length} short {task.questions.length === 1 ? 'question' : 'questions'} from the organization
        </p>
      )}
      {body}
      <ApplyDialog
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={task.title}
        questions={task.questions}
        loading={apply.isPending}
        error={apply.error}
        onSubmit={(answers) => apply.mutate(answers)}
      />
      <Modal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title="Withdraw from this task?"
        description="Your seat will open for another volunteer. You can apply again later if seats are still available."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdrawOpen(false)}>
              Keep my place
            </Button>
            <Button variant="danger" loading={withdraw.isPending} onClick={() => mine && withdraw.mutate(mine.id)}>
              Withdraw
            </Button>
          </>
        }
      />
    </div>
  )
}

function StatusBlock({ icon, tone, title, body, children }: { icon: React.ReactNode; tone: 'green' | 'amber' | 'red'; title: string; body: string; children?: React.ReactNode }) {
  const tones = { green: 'bg-[#e3f2e8] text-[#1d6b45]', amber: 'bg-[#fdf1d8] text-[#8a5a00]', red: 'bg-[#fde4e1] text-[#a1251b]' }
  return (
    <div className="grid gap-3">
      <div className={`flex gap-3 rounded-xl p-3.5 ${tones[tone]}`}>
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm opacity-90">{body}</p>
        </div>
      </div>
      {children}
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="wrap grid gap-8 py-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Skeleton className="h-14 w-14 rounded-2xl" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-1/3" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
        <Skeleton className="h-32" />
      </div>
      <Skeleton className="h-72 rounded-panel" />
    </div>
  )
}
