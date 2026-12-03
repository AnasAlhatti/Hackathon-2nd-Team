import { ArrowRight, Ban, CheckCircle2, Circle, Clock3, FileWarning, Mail, PartyPopper, RotateCw, ShieldCheck, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { checkLocalFile, FileDrop } from '../../components/shared/FileDrop.tsx'
import { OrganizationStatusPill } from '../../components/shared/meta.tsx'
import { Button, ButtonLink } from '../../components/ui/Button.tsx'
import { Card } from '../../components/ui/Misc.tsx'
import { ErrorState, InlineError, PageLoader } from '../../components/ui/States.tsx'
import { cn } from '../../lib/cn.ts'
import { organizationApi } from '../../lib/endpoints.ts'
import { formatFullDate } from '../../lib/format.ts'
import { useAction, useOrganization } from '../../lib/queries.ts'
import { useAuth } from '../auth/AuthProvider.tsx'

export default function OrgStatusPage() {
  const { data: org, isLoading, error, refetch, isFetching } = useOrganization()
  const { user, refresh } = useAuth()
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const resubmit = useAction(organizationApi.resubmit, { success: 'Sent for review again', onSuccess: () => void refresh() })
  const upload = useAction(organizationApi.uploadLicense, { success: 'Licence uploaded', onSuccess: () => setFile(null) })

  // Keep the session in step with the latest status, so route guards update.
  useEffect(() => {
    if (org && user && org.status !== user.organizationStatus) void refresh()
  }, [org, user, refresh])

  if (isLoading) return <PageLoader />
  if (error || !org) return <ErrorState error={error} onRetry={() => void refetch()} />

  const check = async () => {
    await refetch()
    await refresh()
  }

  const steps = [
    { label: 'Account created', done: true, detail: formatFullDate(org.createdAt) },
    { label: 'Licence uploaded', done: org.hasLicenseFile, detail: org.hasLicenseFile ? 'Received' : 'Needed for review' },
    { label: 'Reviewed by the LIVO team', done: org.status === 'APPROVED', current: org.status === 'PENDING', detail: org.status === 'PENDING' ? 'In progress' : org.status === 'APPROVED' ? 'Approved' : 'Not approved' },
    { label: 'Publish your first task', done: false, detail: 'Unlocked after approval' },
  ]

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">Organization status</p>
          <h1 className="text-2xl font-bold text-ink sm:text-[28px]">{org.name}</h1>
        </div>
        <OrganizationStatusPill status={org.status} />
      </div>

      {org.status === 'APPROVED' ? (
        <Card className="overflow-hidden">
          <div className="bg-forest-800 p-8 text-center text-white">
            <span className="mx-auto flex size-16 animate-pop items-center justify-center rounded-full bg-coral-500 text-forest-950">
              <PartyPopper className="size-8" />
            </span>
            <h2 className="mt-5 text-2xl font-bold">You’re approved!</h2>
            <p className="mx-auto mt-2 max-w-md text-sage-200">Volunteers can now find your tasks on the map. Publish your first task to get started.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button variant="coral" onClick={() => navigate('/org/tasks/new')}>
                Create a task
              </Button>
              <Button variant="outline-light" onClick={() => navigate('/org')}>
                Go to dashboard
              </Button>
            </div>
          </div>
        </Card>
      ) : org.status === 'PENDING' ? (
        <Card className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#fdf1d8] text-[#8a5a00]">
              <Clock3 className="size-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink">Your organization is under review</h2>
              <p className="mt-1 text-muted">The LIVO team checks every organization and its licence before it can publish tasks. You will get a notification as soon as there is a decision.</p>
            </div>
          </div>
          <ol className="mt-8 grid gap-0">
            {steps.map((s, i) => (
              <li key={s.label} className="relative flex gap-4 pb-6 last:pb-0">
                {i < steps.length - 1 && <span className={cn('absolute top-7 start-[13px] h-[calc(100%-1.75rem)] w-0.5', s.done ? 'bg-leaf-500' : 'bg-sage-200')} aria-hidden="true" />}
                <span className={cn('relative flex size-7 shrink-0 items-center justify-center rounded-full', s.done ? 'bg-leaf-500 text-white' : s.current ? 'bg-[#fdf1d8] text-[#8a5a00]' : 'bg-sage-100 text-sage-400')}>
                  {s.done ? <CheckCircle2 className="size-4" /> : s.current ? <span className="size-2.5 animate-pulse rounded-full bg-[#c98a00]" /> : <Circle className="size-3" />}
                </span>
                <div>
                  <p className={cn('font-semibold', s.done || s.current ? 'text-ink' : 'text-muted')}>{s.label}</p>
                  <p className="text-sm text-muted">{s.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-6">
            <Button variant="secondary" icon={<RotateCw className="size-4" />} loading={isFetching} onClick={() => void check()}>
              Check status
            </Button>
            <ButtonLink to="/org/profile" variant="ghost">
              Review my details
            </ButtonLink>
          </div>
        </Card>
      ) : org.status === 'REJECTED' ? (
        <Card className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#fde4e1] text-[#a1251b]">
              <XCircle className="size-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink">Your application was not approved</h2>
              <p className="mt-1 text-muted">You can fix the details below and send your organization for review again.</p>
            </div>
          </div>
          {org.statusReason && (
            <div className="mt-6 rounded-2xl border border-[#f6c9c3] bg-[#fdf3f1] p-4">
              <p className="text-xs font-bold tracking-wide text-[#a1251b] uppercase">Reason from the LIVO team</p>
              <p className="mt-1 text-ink">{org.statusReason}</p>
            </div>
          )}
          <ol className="mt-6 grid gap-3 text-sm text-ink">
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs font-bold text-forest-700">1</span>
              Update your organization details or licence number.
            </li>
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs font-bold text-forest-700">2</span>
              Upload a clear copy of your licence if it was unreadable.
            </li>
            <li className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs font-bold text-forest-700">3</span>
              Send it for review again.
            </li>
          </ol>
          <div className="mt-6 grid gap-3">
            <FileDrop
              id="license-file"
              file={file}
              accept="image/jpeg,image/png,application/pdf"
              label="Upload a new licence (optional)"
              invalid={Boolean(fileError)}
              onChange={(f) => {
                setFile(f)
                setFileError(checkLocalFile(f))
              }}
            />
            {fileError && <InlineError>{fileError}</InlineError>}
            {file && !fileError && (
              <Button variant="secondary" className="justify-self-start" loading={upload.isPending} onClick={() => upload.mutate(file)}>
                Upload licence
              </Button>
            )}
          </div>
          <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-6">
            <Button loading={resubmit.isPending} onClick={() => resubmit.mutate(undefined)} icon={<ShieldCheck className="size-4" />}>
              Send for review again
            </Button>
            <ButtonLink to="/org/profile" variant="secondary">
              Edit details
            </ButtonLink>
          </div>
        </Card>
      ) : (
        <Card className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-coral-100 text-coral-700">
              <Ban className="size-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink">Your organization is suspended</h2>
              <p className="mt-1 text-muted">Your tasks are hidden and open applications were cancelled. Past attendance and volunteer hours are kept.</p>
            </div>
          </div>
          {org.statusReason && (
            <div className="mt-6 rounded-2xl border border-coral-100 bg-coral-50 p-4">
              <p className="text-xs font-bold tracking-wide text-coral-700 uppercase">Reason</p>
              <p className="mt-1 text-ink">{org.statusReason}</p>
            </div>
          )}
          <p className="mt-6 flex items-center gap-2 text-sm text-muted">
            <Mail className="size-4" /> To discuss this decision, reply to the notification or contact the LIVO team.
          </p>
        </Card>
      )}

      {!org.hasLicenseFile && org.status === 'PENDING' && (
        <Card className="mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <FileWarning className="size-6 shrink-0 text-coral-600" />
          <div className="flex-1">
            <p className="font-semibold text-ink">We have not received your licence yet</p>
            <p className="text-sm text-muted">Upload it so the team can review your organization.</p>
          </div>
          <div className="grid gap-2 sm:w-72">
            <FileDrop
              id="license-missing"
              file={file}
              accept="image/jpeg,image/png,application/pdf"
              label="Choose licence file"
              invalid={Boolean(fileError)}
              onChange={(f) => {
                setFile(f)
                setFileError(checkLocalFile(f))
              }}
            />
            {fileError && <InlineError>{fileError}</InlineError>}
            {file && !fileError && (
              <Button size="sm" loading={upload.isPending} onClick={() => upload.mutate(file)} icon={<ArrowRight className="size-4" />}>
                Upload
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
