import { ArrowRight, BadgeCheck, Bell, Building2, ClipboardList, QrCode, ShieldCheck, UserRound } from 'lucide-react'
import photoFood from '../../assets/brand/photo-food.webp'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { Words } from '../../components/ui/Motion.tsx'
import { STEPS } from './content.ts'

const ORG_STEPS = [
  { icon: Building2, title: 'Register', body: 'Create your organization account with your licence number and upload your licence document.' },
  { icon: ShieldCheck, title: 'Get approved', body: 'The LIVO team reviews your request. You will see the decision and any reason on your status page.' },
  { icon: ClipboardList, title: 'Publish tasks', body: 'Add the time, place, seats, extra information and up to five questions for applicants.' },
  { icon: UserRound, title: 'Choose volunteers', body: 'Read each applicant’s profile and answers, then accept or reject. Seats never overbook.' },
  { icon: QrCode, title: 'Scan on the day', body: 'Scan each volunteer’s personal QR code, or type the short code if the camera is unavailable.' },
]

export default function HowItWorksPage() {
  return (
    <>
      <section className="bg-forest-800 text-white">
        <div className="wrap grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-sm font-bold tracking-[0.14em] text-coral-400 uppercase">How it works</p>
            <h1 className="mt-3 text-4xl font-extrabold sm:text-6xl"><Words text="Volunteering that fits a free hour" step={0.07} /></h1>
            <p className="mt-5 max-w-lg text-lg text-sage-100">
              Organizations publish short tasks with a time and a place. Volunteers apply, get accepted, check in with a QR code and collect verified
              hours.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to="/explore" variant="light" size="lg">
                Find a task <ArrowRight className="size-5" />
              </ButtonLink>
              <ButtonLink to="/register/organization" variant="outline-light" size="lg">
                Register an organization
              </ButtonLink>
            </div>
          </div>
          <img src={photoFood} alt="Volunteers handing food boxes to neighbours" className="aspect-[4/3] w-full rounded-panel object-cover" />
        </div>
      </section>

      <section className="py-20" aria-labelledby="vol-steps">
        <div className="wrap">
          <h2 id="vol-steps" data-reveal className="text-3xl font-bold text-ink sm:text-4xl">
            For volunteers
          </h2>
          <ol className="stagger mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-card border border-line bg-white p-6 shadow-soft">
                <span className="font-display text-5xl font-extrabold text-sage-200">0{i + 1}</span>
                <span className="absolute top-6 end-6 flex size-11 items-center justify-center rounded-xl bg-forest-700 text-white">
                  <s.icon className="size-5" />
                </span>
                <p className="mt-4 font-display text-xl font-bold text-ink">{s.title}</p>
                <p className="mt-2 text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
          <div data-reveal className="mt-8 grid gap-4 rounded-card bg-sage-100 p-6 text-forest-800 md:grid-cols-3">
            <p className="flex items-start gap-3">
              <Bell className="mt-0.5 size-5 shrink-0" /> You get a notification when you are accepted, rejected, or a task is cancelled.
            </p>
            <p className="flex items-start gap-3">
              <BadgeCheck className="mt-0.5 size-5 shrink-0" /> Withdraw any time before the task starts and your seat opens for someone else.
            </p>
            <p className="flex items-start gap-3">
              <QrCode className="mt-0.5 size-5 shrink-0" /> Scanning opens 30 minutes before the start and closes when the task ends.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-20" aria-labelledby="org-steps">
        <div className="wrap">
          <h2 id="org-steps" data-reveal className="text-3xl font-bold text-ink sm:text-4xl">
            For organizations
          </h2>
          <ol className="stagger mt-10 grid gap-4 lg:grid-cols-5">
            {ORG_STEPS.map((s, i) => (
              <li key={s.title} className="rounded-card border border-line bg-cream/60 p-5">
                <span className="flex size-10 items-center justify-center rounded-xl bg-coral-100 text-coral-700">
                  <s.icon className="size-5" />
                </span>
                <p className="mt-4 font-display font-bold text-ink">
                  <span className="me-1.5 text-sage-400">{i + 1}.</span>
                  {s.title}
                </p>
                <p className="mt-1.5 text-sm text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  )
}
