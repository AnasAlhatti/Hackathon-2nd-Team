import { Html5Qrcode } from 'html5-qrcode'
import { CameraOff } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '../../lib/cn.ts'
import { Spinner } from '../ui/States.tsx'

type CameraState = 'starting' | 'running' | 'denied' | 'unavailable'

/**
 * Camera QR scanner (html5-qrcode). Calls onScan once per distinct code;
 * the same code is ignored for a few seconds to avoid duplicate requests.
 */
export function QrScanner({ onScan, paused, className }: { onScan: (text: string) => void; paused?: boolean; className?: string }) {
  const elementId = `qr-${useId().replace(/:/g, '')}`
  const [state, setState] = useState<CameraState>('starting')
  const onScanRef = useRef(onScan)
  const pausedRef = useRef(paused)
  const last = useRef<{ text: string; at: number } | null>(null)

  useEffect(() => {
    onScanRef.current = onScan
    pausedRef.current = paused
  }, [onScan, paused])

  useEffect(() => {
    const scanner = new Html5Qrcode(elementId, { verbose: false })
    let stopped = false
    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: (w, h) => ({ width: Math.min(w, h) * 0.7, height: Math.min(w, h) * 0.7 }) },
        (text) => {
          if (pausedRef.current) return
          const now = Date.now()
          if (last.current && last.current.text === text && now - last.current.at < 4000) return
          last.current = { text, at: now }
          onScanRef.current(text)
        },
        () => {},
      )
      .then(() => {
        if (!stopped) setState('running')
      })
      .catch((err: unknown) => {
        const msg = String(err)
        setState(/permission|notallowed|denied/i.test(msg) ? 'denied' : 'unavailable')
      })
    return () => {
      stopped = true
      if (scanner.isScanning) void scanner.stop().then(() => scanner.clear()).catch(() => {})
    }
  }, [elementId])

  return (
    <div className={cn('relative overflow-hidden rounded-panel bg-forest-950', className)}>
      <div id={elementId} className="size-full [&_video]:size-full [&_video]:object-cover" />
      {state === 'running' && (
        <div className="pointer-events-none absolute inset-[15%] rounded-3xl border-2 border-white/80">
          <span className="absolute inset-x-4 h-0.5 animate-scan rounded-full bg-coral-400 shadow-[0_0_16px_rgb(245_160_131)]" />
        </div>
      )}
      {state === 'starting' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-sage-200">
          <Spinner className="size-7" />
          <p className="text-sm">Starting the camera… allow access when asked.</p>
        </div>
      )}
      {(state === 'denied' || state === 'unavailable') && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center text-sage-200">
          <CameraOff className="size-8 text-coral-400" />
          <p className="font-semibold text-white">{state === 'denied' ? 'Camera access was blocked' : 'No camera available'}</p>
          <p className="max-w-xs text-sm">
            {state === 'denied'
              ? 'Allow camera access in your browser settings, or type the volunteer’s 6-character code below.'
              : 'Type the 6-character code shown under the volunteer’s QR code instead.'}
          </p>
        </div>
      )}
    </div>
  )
}
