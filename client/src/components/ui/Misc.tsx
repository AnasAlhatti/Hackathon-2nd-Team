import type { ReactNode } from 'react'
import { cn } from '../../lib/cn.ts'
import { initials } from '../../lib/format.ts'
import { CountUp, Words } from './Motion.tsx'

export type PillTone = 'green' | 'sage' | 'coral' | 'amber' | 'red' | 'gray' | 'dark'

const tones: Record<PillTone, string> = {
  green: 'bg-[#e3f2e8] text-[#1d6b45]',
  sage: 'bg-sage-100 text-forest-700',
  coral: 'bg-coral-100 text-coral-700',
  amber: 'bg-[#fdf1d8] text-[#8a5a00]',
  red: 'bg-[#fde4e1] text-[#a1251b]',
  gray: 'bg-[#eef0ee] text-[#4d5a55]',
  dark: 'bg-forest-800 text-white',
}

export function Pill({ tone = 'sage', icon, children, className }: { tone?: PillTone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold', tones[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-card border border-line bg-white shadow-soft', className)}>{children}</div>
}

const avatarColors = ['bg-sage-200 text-forest-800', 'bg-coral-100 text-coral-700', 'bg-[#dfeee6] text-[#1d6b45]', 'bg-[#e9efe2] text-[#4a6a2c]', 'bg-forest-700 text-white']

export function Avatar({ name, src, size = 40, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const color = avatarColors[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % avatarColors.length]
  return src ? (
    <img src={src} alt="" width={size} height={size} className={cn('shrink-0 rounded-full object-cover', className)} style={{ width: size, height: size }} />
  ) : (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold', color, className)}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.36) }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

export function ProgressBar({ value, max, className, tone = 'green' }: { value: number; max: number; className?: string; tone?: 'green' | 'coral' }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div className={cn('h-2 overflow-hidden rounded-full bg-sage-100', className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div
        className={cn('h-full origin-left animate-grow-x rounded-full transition-[width] duration-700 ease-out-soft', tone === 'green' ? 'bg-gradient-to-r from-leaf-500 to-forest-600' : 'bg-coral-500')}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
  className,
}: {
  value: T
  onChange: (value: T) => void
  items: { value: T; label: string; count?: number }[]
  className?: string
}) {
  return (
    <div className={cn('scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1', className)} role="tablist">
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition',
              active ? 'bg-forest-700 text-white' : 'text-muted hover:bg-white hover:text-ink',
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span className={cn('rounded-full px-1.5 text-xs', active ? 'bg-white/20' : 'bg-sage-100 text-forest-700')}>{item.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = 'sage',
  className,
}: {
  label: string
  value: ReactNode
  icon?: ReactNode
  hint?: ReactNode
  tone?: 'sage' | 'coral' | 'dark'
  className?: string
}) {
  return (
    <div
      className={cn(
        'group flex flex-col gap-3 rounded-card border p-5 transition duration-300 ease-out-soft hover:-translate-y-1',
        tone === 'dark' ? 'border-forest-700 bg-forest-800 text-white hover:shadow-float' : 'border-line bg-white shadow-soft hover:shadow-lift',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className={cn('text-sm font-medium', tone === 'dark' ? 'text-sage-300' : 'text-muted')}>{label}</p>
        {icon && (
          <span
            className={cn(
              'flex size-9 items-center justify-center rounded-xl transition duration-300 ease-out-soft group-hover:scale-110 group-hover:-rotate-8',
              tone === 'coral' ? 'bg-coral-100 text-coral-700' : tone === 'dark' ? 'bg-white/10 text-coral-400' : 'bg-sage-100 text-forest-700',
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <p className="font-display text-3xl font-bold tracking-tight">
        <CountUp value={value} />
      </p>
      {hint && <p className={cn('text-[13px]', tone === 'dark' ? 'text-sage-300' : 'text-muted')}>{hint}</p>}
    </div>
  )
}

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <h1 className="text-2xl font-bold text-ink sm:text-[28px]">
          <Words text={title} step={0.06} />
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  )
}
