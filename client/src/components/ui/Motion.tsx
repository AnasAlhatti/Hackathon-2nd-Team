import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/**
 * Splits a line into words that slide up one after another from behind a mask.
 * `delay` (seconds) is when the first word starts; `step` is the gap between words.
 * `trigger="reveal"` waits until the closest `[data-reveal]` ancestor scrolls into view.
 */
export function Words({ text, delay = 0, step = 0.08, trigger = 'mount' }: { text: string; delay?: number; step?: number; trigger?: 'mount' | 'reveal' }) {
  const words = text.split(' ')
  return (
    <>
      {words.map((word, i) => {
        const d = `${delay + i * step}s`
        return (
          <Fragment key={i}>
            <span className="word-mask">
              {trigger === 'mount' ? (
                <span className="word animate-word-up" style={{ animationDelay: d }}>
                  {word}
                </span>
              ) : (
                <span className="word reveal-word" style={{ '--d': d } as CSSProperties}>
                  {word}
                </span>
              )}
            </span>
            {i < words.length - 1 && ' '}
          </Fragment>
        )
      })}
    </>
  )
}

const NUMBER = /^(\D*?)(\d[\d,]*(?:\.\d+)?)(\D*)$/

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * A number that counts up to its value once it is on screen: 44, "75%", "1,250", "4.5 h".
 * Anything that is not a plain number ("—", "3 / 5", an element) is shown as is.
 */
export function CountUp({ value, duration = 1400 }: { value: ReactNode; duration?: number }) {
  const match = typeof value === 'number' || typeof value === 'string' ? NUMBER.exec(String(value)) : null
  if (!match) return <>{value}</>
  const [, prefix, digits, suffix] = match
  return <CountUpNumber prefix={prefix} digits={digits} suffix={suffix} duration={duration} />
}

function CountUpNumber({ prefix, digits, suffix, duration }: { prefix: string; digits: string; suffix: string; duration: number }) {
  const target = Number(digits.replace(/,/g, ''))
  const decimals = digits.split('.')[1]?.length ?? 0
  const grouped = digits.includes(',')
  const ref = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? target : 0))
  const shownRef = useRef(shown)

  // Wait until the number is on screen.
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) {
      const id = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(id)
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setVisible(true)
        io.disconnect()
      }
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!visible) return
    const from = shownRef.current
    if (from === target || prefersReducedMotion()) {
      shownRef.current = target
      const id = requestAnimationFrame(() => setShown(target))
      return () => cancelAnimationFrame(id)
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 4)
      const next = from + (target - from) * eased
      shownRef.current = next
      setShown(next)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [visible, target, duration])

  const text = shown.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: grouped })
  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {text}
      {suffix}
    </span>
  )
}
