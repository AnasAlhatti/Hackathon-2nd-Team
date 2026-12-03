import { SHORT_CODE_LENGTH, type AttendanceResult, type RecordAttendance } from '@volunteer-hours/shared'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock3, Keyboard, ShieldAlert, Sparkles, XCircle } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { QrScanner } from '../../components/shared/QrScanner.tsx'
import { Button } from '../../components/ui/Button.tsx'
import { Avatar, Card, ProgressBar } from '../../components/ui/Misc.tsx'
import { ErrorState, PageLoader } from '../../components/ui/States.tsx'
import { env } from '../../config/env.ts'
import { isApiError, type ClientErrorCode } from '../../lib/api.ts'
import { cn } from '../../lib/cn.ts'
import { attendanceApi } from '../../lib/endpoints.ts'
import { errorMessage } from '../../lib/errors.ts'
import { formatHours, formatTime, formatTimeRange } from '../../lib/format.ts'
import { invalidateAll, useApplicants, useTask } from '../../lib/queries.ts'
import { isScanWindow, scanOpensAt } from './taskPhase.ts'

type Outcome = { kind: 'ok'; data: AttendanceResult } | { kind: 'error'; code: ClientErrorCode | null; message: string }
type DemoCode = { name: string; shortCode: string; qrToken: string; attended: boolean }

const ERROR_COPY: Partial<Record<ClientErrorCode, { title: string; tone: 'amber' | 'red' }>> = {
  ALREADY_ATTENDED: { title: 'Already checked in', tone: 'amber' },
  INVALID_CODE: { title: 'Not a code for this task', tone: 'red' },
  OUTSIDE_SCAN_WINDOW: { title: 'Check-in is closed right now', tone: 'amber' },
  VALIDATION_ERROR: { title: 'That code is not valid', tone: 'red' },
}

export default function ScanPage() {
  const { id = '' } = useParams()
  const task = useTask(id)
  const applicants = useApplicants(id)
  const client = useQueryClient()
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [code, setCode] = useState('')
  const [demoCodes, setDemoCodes] = useState<DemoCode[]>([])
  const boxRef = useRef<HTMLDivElement>(null)

  const record = useMutation({
    mutationFn: (body: RecordAttendance) => attendanceApi.record(id, body),
    onSuccess: (data) => {
      setOutcome({ kind: 'ok', data })
      setCode('')
      navigator.vibrate?.(60)
      void invalidateAll(client)
    },
    onError: (e) => setOutcome({ kind: 'error', code: isApiError(e) ? e.code : null, message: errorMessage(e) }),
  })

  // Clear the result after a moment so the next volunteer can be scanned.
  useEffect(() => {
    if (!outcome) return
    const timer = setTimeout(() => setOutcome(null), outcome.kind === 'ok' ? 3200 : 4200)
    return () => clearTimeout(timer)
  }, [outcome])

  // On a phone the code field sits below the scanner: bring the result into view.
  useEffect(() => {
    const box = boxRef.current
    if (!outcome || !box) return
    const r = box.getBoundingClientRect()
    if (r.top < 64 || r.bottom > window.innerHeight) box.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [outcome])

  // Demo only: codes of accepted volunteers, to simulate a scan without a second phone.
  useEffect(() => {
    if (!env.useMocks) return
    let live = true
    void import('../../mocks/server.ts').then((m) => live && setDemoCodes(m.demoCodesForTask(id)))
    return () => {
      live = false
    }
  }, [id, applicants.data])

  const accepted = useMemo(() => (applicants.data?.items ?? []).filter((a) => a.status === 'ACCEPTED'), [applicants.data])
  const attended = accepted.filter((a) => a.attendedAt).length

  if (task.isLoading) return <PageLoader />
  if (task.error || !task.data) return <ErrorState error={task.error} onRetry={() => void task.refetch()} />
  const t = task.data
  const open = isScanWindow(t)
  const before = Date.now() < scanOpensAt(t.startsAt)

  const submitCode = (e: FormEvent) => {
    e.preventDefault()
    const value = code.trim().toUpperCase()
    if (value.length !== SHORT_CODE_LENGTH) {
      setOutcome({ kind: 'error', code: 'VALIDATION_ERROR', message: `Codes have ${SHORT_CODE_LENGTH} letters and numbers.` })
      return
    }
    record.mutate({ shortCode: value })
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link to={`/org/tasks/${t.id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline">
        <ArrowLeft className="size-4" /> Back to the task
      </Link>
      <div className="mb-5 flex flex-col gap-1">
        <p className="text-sm font-medium text-muted">QR check-in</p>
        <h1 className="text-2xl font-bold text-ink">{t.title}</h1>
        <p className="text-sm text-muted">{formatTimeRange(t.startsAt, t.endsAt)}</p>
      </div>

      {!open && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-[#f3dca6] bg-[#fdf6e6] p-4 text-sm text-[#6b4a00]">
          <Clock3 className="mt-0.5 size-4 shrink-0" />
          <p>
            {t.status !== 'PUBLISHED'
              ? 'This task is not active, so check-in is closed.'
              : before
                ? `Check-in opens at ${formatTime(new Date(scanOpensAt(t.startsAt)).toISOString())}, 30 minutes before the start.`
                : 'This task has ended, so check-in is closed.'}
            {env.useMocks && t.status === 'PUBLISHED' && <span className="block text-[#8a6a20]">Demo: you can allow check-in at any time from the Demo panel.</span>}
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="grid content-start gap-4">
          <div ref={boxRef} className="relative scroll-mt-20 overflow-hidden rounded-[1.75rem] bg-forest-950 p-3 shadow-float">
            <QrScanner onScan={(text) => record.mutate({ qrToken: text })} paused={record.isPending || outcome !== null} className="aspect-square w-full overflow-hidden rounded-[1.25rem]" />
            {outcome && <OutcomePanel outcome={outcome} onNext={() => setOutcome(null)} />}
            {record.isPending && !outcome && (
              <div className="absolute inset-3 flex items-center justify-center rounded-[1.25rem] bg-forest-950/60 text-sm font-semibold text-white backdrop-blur-sm">Checking…</div>
            )}
          </div>

          <form onSubmit={submitCode} className="rounded-card border border-line bg-white p-4 shadow-soft">
            <label htmlFor="short-code" className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Keyboard className="size-4 text-forest-600" /> Camera not working? Enter the volunteer’s code
            </label>
            <div className="mt-3 flex gap-2">
              <input
                id="short-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, SHORT_CODE_LENGTH))}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                inputMode="text"
                placeholder="ABC123"
                className="h-12 w-full min-w-0 rounded-xl border border-line bg-white px-4 text-center font-mono text-xl font-bold tracking-[0.35em] text-ink uppercase outline-none placeholder:text-muted/50 focus:border-forest-500 focus:ring-4 focus:ring-sage-200"
              />
              <Button type="submit" size="lg" loading={record.isPending} disabled={code.length === 0}>
                Check in
              </Button>
            </div>
          </form>

          {env.useMocks && demoCodes.length > 0 && (
            <div className="rounded-card border border-dashed border-coral-300 bg-coral-50/60 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-coral-700">
                <Sparkles className="size-4" /> Demo: simulate a volunteer’s QR code
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {demoCodes.map((c) => (
                  <button
                    key={c.qrToken}
                    type="button"
                    disabled={record.isPending}
                    onClick={() => record.mutate({ qrToken: c.qrToken })}
                    className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition hover:-translate-y-px', c.attended ? 'border-line bg-white text-muted' : 'border-coral-200 bg-white text-ink hover:border-coral-400')}
                  >
                    {c.name}
                    <span className="font-mono text-xs text-muted">{c.shortCode}</span>
                    {c.attended && <CheckCircle2 className="size-3.5 text-[#1d9b5c]" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <Card className="flex flex-col p-5">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm font-medium text-muted">Checked in</p>
              <p className="font-display text-4xl font-bold text-ink">
                {attended}
                <span className="text-xl text-muted"> / {accepted.length}</span>
              </p>
            </div>
            {accepted.length > 0 && attended === accepted.length && <span className="rounded-full bg-[#e3f2e8] px-3 py-1 text-xs font-bold text-[#1d6b45]">Everyone is here</span>}
          </div>
          <ProgressBar value={attended} max={accepted.length || 1} className="mt-3" />
          <ul className="mt-5 grid gap-1">
            {accepted.length === 0 && <li className="py-6 text-center text-sm text-muted">No accepted volunteers for this task.</li>}
            {accepted.map((a) => (
              <li key={a.id} className="flex items-center gap-3 rounded-xl px-2 py-2">
                <Avatar name={a.volunteer.name} src={a.volunteer.photoUrl} size={36} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{a.volunteer.name}</span>
                {a.attendedAt ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d6b45]">
                    <CheckCircle2 className="size-4" /> {formatTime(a.attendedAt)}
                  </span>
                ) : (
                  <span className="text-xs text-muted">Waiting</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}

function OutcomePanel({ outcome, onNext }: { outcome: Outcome; onNext: () => void }) {
  if (outcome.kind === 'ok') {
    const v = outcome.data.volunteer
    return (
      <div className="absolute inset-3 flex animate-pop flex-col items-center justify-center rounded-[1.25rem] bg-[#1d9b5c] p-6 text-center text-white" role="status">
        <div className="relative">
          <Avatar name={v.name} src={v.photoUrl} size={88} className="ring-4 ring-white/40" />
          <span className="absolute -end-1 -bottom-1 flex size-9 items-center justify-center rounded-full bg-white text-[#1d9b5c]">
            <CheckCircle2 className="size-6" />
          </span>
        </div>
        <p className="mt-5 font-display text-2xl font-bold">{v.name}</p>
        <p className="mt-1 text-white/85">
          Checked in at {formatTime(outcome.data.attendedAt)} · +{formatHours(outcome.data.hours)}
        </p>
        <Button variant="light" size="sm" className="mt-6" onClick={onNext}>
          Scan next
        </Button>
      </div>
    )
  }
  const copy = (outcome.code && ERROR_COPY[outcome.code]) || { title: 'Could not check in', tone: 'red' as const }
  const Icon = copy.tone === 'amber' ? (outcome.code === 'OUTSIDE_SCAN_WINDOW' ? Clock3 : AlertTriangle) : outcome.code === 'INVALID_CODE' ? ShieldAlert : XCircle
  return (
    <div className={cn('absolute inset-3 flex animate-pop flex-col items-center justify-center rounded-[1.25rem] p-6 text-center', copy.tone === 'amber' ? 'bg-[#f2b33d] text-forest-950' : 'bg-[#c8463a] text-white')} role="alert">
      <Icon className="size-14" />
      <p className="mt-4 font-display text-2xl font-bold">{copy.title}</p>
      <p className="mt-1 max-w-xs text-sm opacity-90">{outcome.message}</p>
      <Button variant="light" size="sm" className="mt-6" onClick={onNext}>
        Try again
      </Button>
    </div>
  )
}
