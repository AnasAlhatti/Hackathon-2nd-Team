/**
 * Demo controls, shown only in mock mode (VITE_API_MODE=mock).
 * NOT an authentication mechanism: it signs in with the fictional demo accounts
 * through the normal login endpoint of the mock server.
 */
import { useQueryClient } from '@tanstack/react-query'
import { FlaskConical, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { homeFor, useAuth } from '../features/auth/AuthProvider.tsx'
import { authApi } from '../lib/endpoints.ts'
import { invalidateAll } from '../lib/queries.ts'
import { resetDb } from '../mocks/db.ts'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../mocks/seed.ts'
import { demoSettings, setRelaxScanWindow } from '../mocks/server.ts'
import { cn } from '../lib/cn.ts'
import { useToast } from './ui/Toast.tsx'

export default function DemoPanel() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [relaxed, setRelaxed] = useState(() => demoSettings().relaxScanWindow)
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const client = useQueryClient()
  const toast = useToast()

  const switchTo = async (email: string) => {
    setBusy(email)
    try {
      const res = await authApi.login({ email, password: DEMO_PASSWORD })
      signIn(res)
      setOpen(false)
      navigate(homeFor(res.user))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="fixed end-4 bottom-4 z-[55] flex flex-col items-end">
      {open ? (
        <div className="w-[min(20rem,calc(100vw-2rem))] animate-pop rounded-2xl border border-line bg-white p-4 shadow-float">
          <div className="mb-3 flex items-center justify-between">
            <p className="flex items-center gap-2 font-display font-bold text-ink">
              <FlaskConical className="size-4 text-coral-600" /> Demo mode
            </p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close demo panel" className="rounded-full p-1 text-muted hover:bg-sage-100">
              <X className="size-4" />
            </button>
          </div>
          <p className="mb-3 text-xs leading-relaxed text-muted">
            Fictional data, stored in this browser. No backend is running. Password for every demo account: <code className="font-semibold text-ink">{DEMO_PASSWORD}</code>
          </p>
          <div className="grid gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={busy !== null}
                onClick={() => void switchTo(acc.email)}
                className={cn(
                  'flex flex-col rounded-xl border px-3 py-2 text-start transition hover:border-forest-500 hover:bg-sage-50 disabled:opacity-60',
                  user?.email === acc.email ? 'border-forest-500 bg-sage-50' : 'border-line',
                )}
              >
                <span className="text-sm font-semibold text-ink">
                  {acc.label} · {acc.name}
                </span>
                <span className="text-xs text-muted">{busy === acc.email ? 'Signing in…' : acc.note}</span>
              </button>
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-xl bg-sage-50 p-3 text-xs text-ink">
            <input
              type="checkbox"
              className="mt-0.5 accent-forest-700"
              checked={relaxed}
              onChange={(e) => {
                setRelaxRelaxed(e.target.checked)
              }}
            />
            <span>
              <span className="font-semibold">Allow QR check-in at any time</span>
              <span className="block text-muted">Skips the “30 minutes before start” rule so a newly accepted volunteer can be scanned on stage.</span>
            </span>
          </label>
          <button
            type="button"
            onClick={async () => {
              resetDb()
              setRelaxed(false)
              await invalidateAll(client)
              toast.show('info', 'Demo data reset', 'Everything is back to the starting point.')
            }}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2 text-sm font-semibold text-forest-700 hover:bg-sage-50"
          >
            <RotateCcw className="size-4" /> Reset demo data
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-white/95 px-3.5 py-2 text-xs font-bold text-forest-800 shadow-lift backdrop-blur transition hover:-translate-y-px"
        >
          <FlaskConical className="size-4 text-coral-600" />
          Demo
        </button>
      )}
    </div>
  )

  function setRelaxRelaxed(value: boolean) {
    setRelaxScanWindow(value)
    setRelaxed(value)
  }
}
