import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn.ts'

export function Chip({
  active,
  icon,
  children,
  className,
  tone = 'light',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; icon?: ReactNode; tone?: 'light' | 'dark' }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition duration-200 hover:-translate-y-px active:scale-[0.97]',
        tone === 'light' &&
          (active ? 'border-forest-700 bg-forest-700 text-white shadow-[0_8px_18px_-10px_rgb(23_72_61/0.8)]' : 'border-line bg-white text-ink hover:border-sage-300 hover:bg-sage-50'),
        tone === 'dark' &&
          (active ? 'border-coral-400 bg-coral-500 text-forest-950' : 'border-white/20 bg-white/5 text-white hover:border-white/40 hover:bg-white/10'),
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}
