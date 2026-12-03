import type { ReactNode } from 'react'
import photoEnvironment from '../../assets/brand/photo-environment.webp'

export function AuthShell({ title, subtitle, children, aside }: { title: string; subtitle?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="py-10 sm:py-14">
      <div className="wrap grid items-stretch gap-8 lg:grid-cols-[1fr_0.9fr]">
        <div className="mx-auto w-full max-w-xl rounded-panel border border-line bg-white p-6 shadow-soft sm:p-10">
          <h1 className="text-3xl font-bold text-ink">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
        <div className="relative isolate hidden overflow-hidden rounded-panel bg-forest-800 p-10 text-white lg:flex lg:flex-col lg:justify-end">
          <img src={photoEnvironment} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/95 via-forest-900/50 to-transparent" />
          {aside ?? (
            <>
              <p className="font-display text-3xl font-bold leading-tight">
                Small actions.
                <br />
                <span className="text-coral-400">Big impact.</span>
              </p>
              <p className="mt-3 max-w-sm text-sage-100">Short volunteering tasks near you, with every hour verified.</p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
