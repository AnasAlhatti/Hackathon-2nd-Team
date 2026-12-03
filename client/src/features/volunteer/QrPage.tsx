import { SCAN_OPENS_MINUTES_BEFORE } from '@volunteer-hours/shared'
import { ArrowLeft, CalendarDays, CheckCircle2, Info, MapPin, Sun } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { LogoMark } from '../../components/shared/Logo.tsx'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { ErrorState, PageLoader } from '../../components/ui/States.tsx'
import { useQueryClient } from '@tanstack/react-query'
import { isApiError } from '../../lib/api.ts'
import { durationHours, formatHours, formatLongDay, formatTime, formatTimeRange, startsIn } from '../../lib/format.ts'
import { qk, useMyApplications, useQr } from '../../lib/queries.ts'

export default function QrPage() {
  const { id = '' } = useParams()
  const client = useQueryClient()
  const apps = useMyApplications()
  const app = apps.data?.items.find((a) => a.id === id)
  const qr = useQr(id)

  // Refresh every few seconds so the page turns green as soon as the organization scans.
  useEffect(() => {
    if (!app || app.attendedAt) return
    const timer = setInterval(() => void client.invalidateQueries({ queryKey: qk.myApplications }), 4000)
    return () => clearInterval(timer)
  }, [app, client])

  if (apps.isLoading) return <PageLoader />
  if (!app) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg font-semibold text-ink">We could not find this application.</p>
        <ButtonLink to="/volunteer/applications" className="mt-5">
          My applications
        </ButtonLink>
      </div>
    )
  }

  const attended = Boolean(app.attendedAt)
  const opensAt = new Date(Date.parse(app.task.startsAt) - SCAN_OPENS_MINUTES_BEFORE * 60_000).toISOString()
  const scanOpen = Date.now() >= Date.parse(opensAt) && Date.now() <= Date.parse(app.task.endsAt)

  return (
    <div className="mx-auto max-w-md">
      <Link to="/volunteer/applications" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 hover:underline">
        <ArrowLeft className="size-4" /> My applications
      </Link>

      <div className="overflow-hidden rounded-[2rem] bg-white shadow-float ring-1 ring-line">
        <div className="relative bg-forest-800 px-6 pt-6 pb-16 text-white">
          <div className="flex items-center justify-between">
            <LogoMark className="h-7" />
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sage-100">Personal check-in pass</span>
          </div>
          <p className="mt-5 font-display text-2xl font-bold">{app.task.title}</p>
          <p className="text-sm text-sage-200">{app.task.organization.name}</p>
        </div>

        <div className="-mt-10 px-6">
          <div className="relative mx-auto flex w-fit flex-col items-center rounded-3xl bg-white p-5 shadow-lift ring-1 ring-line">
            {attended ? (
              <div className="flex size-[220px] flex-col items-center justify-center text-center">
                <span className="flex size-20 animate-pop items-center justify-center rounded-full bg-[#e3f2e8] text-[#1d9b5c]">
                  <CheckCircle2 className="size-11" />
                </span>
                <p className="mt-4 font-display text-xl font-bold text-ink">You’re checked in</p>
                <p className="text-sm text-muted">at {formatTime(app.attendedAt!)}</p>
              </div>
            ) : qr.isLoading ? (
              <div className="skeleton size-[220px] rounded-2xl" />
            ) : qr.error ? (
              <div className="w-[220px]">
                {isApiError(qr.error, 'INVALID_STATE') ? (
                  <p className="py-10 text-center text-sm text-muted">A QR code is available only for accepted applications.</p>
                ) : (
                  <ErrorState error={qr.error} onRetry={() => void qr.refetch()} />
                )}
              </div>
            ) : qr.data ? (
              <>
                {/* The QR image contains only the qrToken text (docs/api.md 5.7). */}
                <QRCodeSVG value={qr.data.qrToken} size={220} level="M" fgColor="#0e3730" marginSize={0} title="Your check-in QR code" />
                <p className="mt-4 text-xs font-medium text-muted">Or tell them your code</p>
                <p className="mt-1 font-mono text-3xl font-bold tracking-[0.3em] text-forest-800" aria-label={`Short code ${qr.data.shortCode.split('').join(' ')}`}>
                  {qr.data.shortCode}
                </p>
              </>
            ) : null}
          </div>
        </div>

        <div className="grid gap-3 px-6 pt-6 pb-7 text-sm">
          {attended ? (
            <p className="rounded-xl bg-[#e3f2e8] p-3 text-[#1d6b45]">
              {formatHours(durationHours(app.task.startsAt, app.task.endsAt))} will be added to your verified hours. Thank you for showing up!
            </p>
          ) : (
            <p className={`flex items-start gap-2 rounded-xl p-3 ${scanOpen ? 'bg-coral-50 text-coral-700' : 'bg-sage-50 text-forest-700'}`}>
              <Info className="mt-0.5 size-4 shrink-0" />
              {scanOpen
                ? 'Check-in is open. Show this screen to the organizer at the entrance.'
                : `Check-in opens at ${formatTime(opensAt)}, 30 minutes before the start. ${startsIn(app.task.startsAt, app.task.endsAt)}.`}
            </p>
          )}
          <p className="flex items-center gap-2 text-ink/80">
            <CalendarDays className="size-4 text-forest-500" /> {formatLongDay(app.task.startsAt)} · {formatTimeRange(app.task.startsAt, app.task.endsAt)}
          </p>
          <p className="flex items-center gap-2 text-ink/80">
            <MapPin className="size-4 text-forest-500" /> {app.task.location.address}
          </p>
          {!attended && (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Sun className="size-3.5" /> Turn up your screen brightness for faster scanning.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
