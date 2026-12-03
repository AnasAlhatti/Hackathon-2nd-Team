import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn.ts'
import { Spinner } from './States.tsx'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'coral' | 'danger' | 'light' | 'outline-light'
export type ButtonSize = 'sm' | 'md' | 'lg'

const base =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition duration-200 ease-out-soft hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'btn-shine bg-forest-700 text-white shadow-[0_8px_20px_-10px_rgb(23_72_61/0.7)] hover:bg-forest-600 hover:shadow-[0_14px_28px_-12px_rgb(23_72_61/0.75)]',
  secondary: 'border border-line bg-white text-ink hover:border-sage-300 hover:bg-sage-50',
  ghost: 'text-forest-700 hover:bg-sage-100',
  coral: 'btn-shine bg-coral-500 text-forest-950 shadow-[0_8px_20px_-10px_rgb(240_143_101/0.9)] hover:bg-coral-400 hover:shadow-[0_14px_28px_-12px_rgb(240_143_101/0.95)]',
  danger: 'bg-[#b42318] text-white hover:bg-[#9a1d14]',
  light: 'bg-white text-forest-800 hover:bg-cream',
  'outline-light': 'border border-white/50 text-white hover:border-white hover:bg-white/10',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-13 px-7 text-base',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(base, variants[variant], sizes[size], className)
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: ReactNode
}

export function Button({ variant, size, loading, icon, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} {...rest}>
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
    </button>
  )
}

type ButtonLinkProps = LinkProps & { variant?: ButtonVariant; size?: ButtonSize; icon?: ReactNode }

export function ButtonLink({ variant, size, icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, typeof className === 'string' ? className : undefined)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}

export function IconButton({ className, label, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-full text-forest-700 transition hover:bg-sage-100 active:scale-95',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
