/**
 * Static miniature UI previews used on marketing pages. They show what the
 * product screens look like; the numbers in them are illustrative examples.
 */
import { BadgeCheck, Bot, CalendarDays, Check, MapPin, QrCode, ScanLine, Sparkles, Users } from 'lucide-react'
import { cn } from '../../lib/cn.ts'
import { Avatar } from '../../components/ui/Misc.tsx'
import { CategoryIcon } from '../../components/shared/meta.tsx'

export function AssistantPreview({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3 rounded-2xl border border-line bg-cream/70 p-4', className)}>
      <div className="flex items-center gap-2 border-b border-line pb-3">
        <span className="flex size-8 items-center justify-center rounded-xl bg-forest-700 text-coral-400">
          <Bot className="size-4" />
        </span>
        <div>
          <p className="text-sm font-bold text-ink">Task assistant</p>
          <p className="text-[11px] text-muted">Answers only from what the organization shared</p>
        </div>
      </div>
      <div className="ms-auto max-w-[80%] rounded-2xl rounded-ee-md bg-forest-700 px-3.5 py-2 text-sm text-white">Is there parking nearby?</div>
      <div className="max-w-[88%] rounded-2xl rounded-es-md border border-line bg-white px-3.5 py-2 text-sm text-ink shadow-soft">
        Yes. Parking is available in the lot behind the building on Al-Quds Street.
      </div>
      <div className="ms-auto max-w-[80%] rounded-2xl rounded-ee-md bg-forest-700 px-3.5 py-2 text-sm text-white">Do they pay for my bus?</div>
      <div className="max-w-[88%] rounded-2xl rounded-es-md border border-coral-100 bg-coral-50 px-3.5 py-2 text-sm text-ink">
        That isn’t in the task details, so I won’t guess. Please ask Al-Khair Charity directly.
      </div>
      <div className="flex flex-wrap gap-1.5 pt-1">
        {['What should I bring?', 'Can I bring a friend?', 'Do I need experience?'].map((q) => (
          <span key={q} className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-medium text-forest-700">
            {q}
          </span>
        ))}
      </div>
    </div>
  )
}

export function AnalysisPreview({ className }: { className?: string }) {
  const bars = [18, 26, 22, 30, 41, 64, 92]
  return (
    <div className={cn('flex flex-col gap-4 rounded-2xl border border-line bg-white p-4', className)}>
      <div className="grid grid-cols-3 gap-2">
        {[
          ['Applications', '86'],
          ['Attendance', '91%'],
          ['Hours', '142'],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-sage-50 p-2.5">
            <p className="text-[10px] font-medium text-muted">{label}</p>
            <p className="font-display text-lg font-bold text-ink">{value}</p>
          </div>
        ))}
      </div>
      <div className="flex h-20 items-end gap-1.5">
        {bars.map((h, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <div className={cn('w-full rounded-md', i === 6 ? 'bg-coral-500' : 'bg-sage-300')} style={{ height: `${h}%` }} />
            <span className="text-[9px] text-muted">{'SMTWTFS'[i]}</span>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-forest-800 p-3 text-[12.5px] leading-relaxed text-sage-100">
        <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-coral-400 uppercase">
          <Sparkles className="size-3.5" /> Recommendation
        </p>
        Saturday tasks around 3 PM draw the most applications. Schedule your larger tasks then.
      </div>
    </div>
  )
}

export function MapPreview({ className }: { className?: string }) {
  const pins = [
    { left: '22%', top: '34%', label: '9:00' },
    { left: '58%', top: '24%', label: '3:00', active: true },
    { left: '72%', top: '62%', label: '10:00' },
    { left: '36%', top: '70%', label: '4:00' },
  ]
  return (
    <div className={cn('relative overflow-hidden rounded-2xl border border-line bg-[#eef3ec]', className)}>
      <svg className="absolute inset-0 size-full" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-10 70 C 80 50, 160 110, 310 80" stroke="#fff" strokeWidth="8" fill="none" />
        <path d="M110 -10 C 130 70, 90 140, 140 210" stroke="#fff" strokeWidth="7" fill="none" />
        <path d="M-10 150 C 100 130, 200 170, 310 140" stroke="#fff" strokeWidth="6" fill="none" />
        <ellipse cx="240" cy="110" rx="34" ry="20" fill="#d3e6d4" />
      </svg>
      {pins.map((p) => (
        <span
          key={p.label}
          className={cn(
            'absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white px-2 py-0.5 text-[11px] font-bold shadow-lift',
            p.active ? 'bg-forest-700 text-white' : 'bg-white text-forest-800',
          )}
          style={{ left: p.left, top: p.top }}
        >
          {p.label}
        </span>
      ))}
      <span className="absolute top-[52%] left-[48%] size-3.5 animate-pulse-ring rounded-full border-[3px] border-white bg-coral-500" />
    </div>
  )
}

export function QrPreview({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-4 rounded-2xl border border-line bg-white p-4', className)}>
      <div className="relative flex size-20 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-white">
        <QrCode className="size-12" />
        <span className="absolute inset-x-2 top-1/2 h-0.5 animate-scan rounded-full bg-coral-400" />
      </div>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-sm font-bold text-ink">
          <Check className="size-4 text-leaf-500" /> Checked in
        </p>
        <p className="text-xs text-muted">Laila H. · 2 hours added</p>
        <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-sage-100 px-2 py-0.5 font-mono text-[11px] font-bold tracking-widest text-forest-700">
          <ScanLine className="size-3" /> LV7K2Q
        </p>
      </div>
    </div>
  )
}

export function OrgDashboardPreview({ className }: { className?: string }) {
  const rows = [
    { title: 'Saturday Meal Distribution', when: 'Sat · 3:00 PM', seats: [3, 5], pending: 2, cat: 'FOOD' as const },
    { title: 'Food Package Preparation', when: 'Tomorrow · 10:00 AM', seats: [2, 8], pending: 1, cat: 'FOOD' as const },
    { title: 'Forms & Translation Help', when: 'Sun · 11:00 AM', seats: [1, 3], pending: 0, cat: 'OTHER' as const },
  ]
  return (
    <div className={cn('overflow-hidden rounded-panel border border-line bg-white shadow-float', className)}>
      <div className="flex items-center gap-2 border-b border-line bg-[#f4f6f2] px-4 py-3">
        <span className="size-2.5 rounded-full bg-[#e2a59a]" />
        <span className="size-2.5 rounded-full bg-[#e8cf91]" />
        <span className="size-2.5 rounded-full bg-sage-300" />
        <span className="ms-3 rounded-md bg-white px-3 py-0.5 text-[11px] text-muted">livo · Organization workspace</span>
      </div>
      <div className="grid gap-4 p-4 sm:p-5">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            ['Open tasks', '6', CalendarDays],
            ['Waiting review', '3', Users],
            ['Hours this month', '58', BadgeCheck],
          ].map(([label, value, Icon]) => {
            const I = Icon as typeof Users
            return (
              <div key={label as string} className="rounded-xl border border-line p-3">
                <I className="size-4 text-forest-500" />
                <p className="mt-2 font-display text-xl font-bold text-ink">{value as string}</p>
                <p className="text-[11px] text-muted">{label as string}</p>
              </div>
            )
          })}
        </div>
        <div className="divide-y divide-line rounded-xl border border-line">
          {rows.map((r) => (
            <div key={r.title} className="flex items-center gap-3 px-3 py-2.5">
              <CategoryIcon category={r.cat} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">{r.title}</p>
                <p className="text-[11px] text-muted">
                  {r.when} · {r.seats[0]} / {r.seats[1]} confirmed
                </p>
              </div>
              {r.pending > 0 ? (
                <span className="rounded-full bg-[#fdf1d8] px-2 py-0.5 text-[11px] font-semibold text-[#8a5a00]">{r.pending} to review</span>
              ) : (
                <span className="rounded-full bg-[#e3f2e8] px-2 py-0.5 text-[11px] font-semibold text-[#1d6b45]">Up to date</span>
              )}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-sage-50 p-3">
          <Avatar name="Maya Saleh" size={32} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-ink">Maya Saleh applied</p>
            <p className="truncate text-[11px] text-muted">“Do you have a car?” · Yes</p>
          </div>
          <span className="rounded-full bg-forest-700 px-3 py-1 text-[11px] font-semibold text-white">Accept</span>
        </div>
      </div>
    </div>
  )
}

export function ImpactPreview({ className }: { className?: string }) {
  const badges = [
    { name: 'First Step', done: true },
    { name: 'Committed', done: true },
    { name: 'Friend of Many', done: true },
    { name: 'Community Hero', done: false, progress: '9/10' },
  ]
  return (
    <div className={cn('rounded-panel border border-white/10 bg-white/[0.06] p-5 backdrop-blur-md sm:p-6', className)}>
      <div className="flex items-center gap-3">
        <Avatar name="Laila Haddad" size={44} />
        <div>
          <p className="font-display font-bold text-white">Laila Haddad</p>
          <p className="text-xs text-sage-300">Example volunteer profile</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {[
          ['17.5', 'verified hours'],
          ['9', 'tasks attended'],
          ['4', 'organizations'],
        ].map(([v, l]) => (
          <div key={l} className="rounded-2xl bg-white/[0.07] p-3">
            <p className="font-display text-2xl font-bold text-white">{v}</p>
            <p className="text-[11px] text-sage-300">{l}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        {badges.map((b) => (
          <div key={b.name} className={cn('flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold', b.done ? 'bg-coral-500/15 text-coral-400' : 'bg-white/5 text-sage-300')}>
            <Sparkles className="size-3.5" />
            <span className="flex-1 truncate">{b.name}</span>
            {b.progress && <span className="text-white">{b.progress}</span>}
          </div>
        ))}
      </div>
      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-[11px] text-sage-300">
          <span>Next badge: Community Hero</span>
          <span className="font-semibold text-white">1 task to go</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-[90%] rounded-full bg-gradient-to-r from-coral-500 to-coral-400" />
        </div>
      </div>
    </div>
  )
}

export function FloatingTaskSkeleton() {
  return (
    <div className="w-72 rounded-3xl border border-white/60 bg-white/90 p-5 shadow-float backdrop-blur-xl">
      <div className="skeleton h-5 w-24 rounded-full" />
      <div className="skeleton mt-4 h-6 w-3/4" />
      <div className="skeleton mt-3 h-4 w-2/3" />
      <div className="skeleton mt-2 h-4 w-1/2" />
    </div>
  )
}

export function PinIcon() {
  return <MapPin className="size-4" />
}
