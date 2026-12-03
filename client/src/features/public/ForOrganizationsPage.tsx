import { ArrowRight, Check } from 'lucide-react'
import photoElderly from '../../assets/brand/photo-elderly.webp'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { Words } from '../../components/ui/Motion.tsx'
import { ORG_BENEFITS } from './content.ts'
import { AnalysisPreview, OrgDashboardPreview, QrPreview } from './Previews.tsx'

export default function ForOrganizationsPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-forest-800 text-white">
        <img src={photoElderly} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-900 via-forest-900/90 to-forest-900/40" />
        <div className="wrap py-20 lg:py-28">
          <p className="text-sm font-bold tracking-[0.14em] text-coral-400 uppercase">For organizations</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-extrabold sm:text-6xl"><Words text="Find helping hands for your next task" step={0.07} /></h1>
          <p className="mt-5 max-w-xl text-lg text-sage-100">
            Publish short volunteering tasks, choose who joins, confirm attendance with a QR scan and see what works, all from one workspace.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink to="/register/organization" variant="coral" size="lg">
              Register Your Organization <ArrowRight className="size-5" />
            </ButtonLink>
            <ButtonLink to="/login" variant="outline-light" size="lg">
              Sign in
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="py-20" aria-labelledby="benefits">
        <div className="wrap grid items-center gap-14 lg:grid-cols-2">
          <div>
            <h2 id="benefits" data-reveal className="text-3xl font-bold text-ink sm:text-4xl">
              Everything to run small tasks well
            </h2>
            <ul className="stagger mt-8 grid gap-6">
              {ORG_BENEFITS.map((b) => (
                <li key={b.title} className="flex gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-forest-700">
                    <b.icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-display text-lg font-bold text-ink">{b.title}</span>
                    <span className="mt-1 block text-muted">{b.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <OrgDashboardPreview />
        </div>
      </section>

      <section className="bg-white py-20" aria-labelledby="rules">
        <div className="wrap grid gap-10 lg:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <h2 id="rules" data-reveal className="text-3xl font-bold text-ink">
              Clear rules that protect your time
            </h2>
            <ul className="stagger mt-6 grid gap-3 text-ink/85">
              {[
                'You accept every volunteer yourself. Nothing is automatic.',
                'Seats never overbook, and volunteers with a clashing task are flagged.',
                'After the first application, time and place are locked so volunteers can rely on them.',
                'Cancel before the start and every applicant is notified.',
                'Hours count only for volunteers you scan on site.',
              ].map((t) => (
                <li key={t} className="flex gap-2.5">
                  <Check className="mt-0.5 size-5 shrink-0 text-leaf-500" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <AnalysisPreview />
          <div className="flex flex-col gap-4">
            <QrPreview />
            <div className="rounded-card bg-forest-800 p-6 text-white">
              <p className="font-display text-xl font-bold">Free for organizations</p>
              <p className="mt-2 text-sm text-sage-200">Register, wait for approval, and publish your first task.</p>
              <ButtonLink to="/register/organization" variant="coral" size="sm" className="mt-5">
                Get started
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
