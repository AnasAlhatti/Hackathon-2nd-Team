import type { TaskCategory } from '@volunteer-hours/shared'
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Building2,
  CalendarClock,
  Clock3,
  FileCheck2,
  Heart,
  MapPin,
  MapPinned,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import photoEducation from '../../assets/brand/photo-education.webp'
import photoElderly from '../../assets/brand/photo-elderly.webp'
import photoEnvironment from '../../assets/brand/photo-environment.webp'
import photoFood from '../../assets/brand/photo-food.webp'
import { CATEGORIES } from '../../components/shared/meta.tsx'
import { TaskCard, TaskCardSkeleton } from '../../components/shared/TaskCard.tsx'
import { ButtonLink } from '../../components/ui/Button.tsx'
import { Chip } from '../../components/ui/Chip.tsx'
import { Words } from '../../components/ui/Motion.tsx'
import { EmptyState, ErrorState } from '../../components/ui/States.tsx'
import { cn } from '../../lib/cn.ts'
import { formatRelativeDay, formatTimeRange } from '../../lib/format.ts'
import { useTasks } from '../../lib/queries.ts'
import { applyFilters, DEFAULT_FILTERS, TIME_OPTIONS } from '../volunteer/taskFilters.ts'
import { ORG_BENEFITS, STEPS } from './content.ts'
import { AnalysisPreview, AssistantPreview, FloatingTaskSkeleton, ImpactPreview, MapPreview, OrgDashboardPreview, QrPreview } from './Previews.tsx'

export default function HomePage() {
  return (
    <>
      <Hero />
      <TimeMatch />
      <HowItWorks />
      <SmartFeatures />
      <ImpactBand />
      <ForOrganizations />
      <Trust />
      <FinalCta />
    </>
  )
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  const { data } = useTasks()
  const next = data?.items.find((t) => t.acceptedCount < t.seats)

  return (
    <section className="relative isolate overflow-hidden bg-forest-800" aria-labelledby="hero-title">
      {/* Photograph on the right, green panel with the logo’s curve on the left */}
      <img
        src={photoFood}
        alt="LIVO volunteers handing out food boxes to neighbours"
        className="absolute inset-y-0 end-0 -z-10 h-full w-full animate-hero-zoom object-cover object-[70%_center] lg:w-[64%]"
        fetchPriority="high"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950/90 via-forest-900/60 to-forest-900/20 lg:hidden" />
      <svg className="absolute inset-y-0 start-0 -z-10 hidden h-full w-[60%] lg:block" viewBox="0 0 800 800" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="hero-panel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#17483d" />
            <stop offset="1" stopColor="#0e3730" />
          </linearGradient>
        </defs>
        <path d="M0 0 H640 C 520 180, 520 300, 600 430 C 690 580, 640 720, 560 800 H0 Z" fill="url(#hero-panel)" />
        <path d="M640 0 C 520 180, 520 300, 600 430 C 690 580, 640 720, 560 800" fill="none" stroke="#43866d" strokeOpacity="0.55" strokeWidth="3" />
      </svg>
      <div className="pointer-events-none absolute -start-24 -top-24 -z-10 size-80 animate-drift rounded-full bg-leaf-500/25 blur-3xl" />
      <div className="pointer-events-none absolute end-[12%] bottom-[8%] -z-10 size-72 animate-drift rounded-full bg-coral-500/15 blur-3xl [animation-delay:-7s]" />

      <div className="wrap grid min-h-[calc(100svh-72px)] items-center gap-10 py-14 lg:min-h-[640px] lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div className="max-w-xl text-white">
          <span className="inline-flex animate-rise items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm font-medium backdrop-blur">
            <Heart className="size-4 animate-[pulse-heart_1.6s_ease-in-out_1s_3] fill-coral-400 text-coral-400" /> Volunteer in your free time
          </span>
          <h1 id="hero-title" className="mt-6 font-display text-[44px] leading-[1.02] font-extrabold tracking-tight sm:text-6xl lg:text-[68px]">
            <Words text="Small actions." delay={0.2} step={0.12} />
            <br />
            <span className="relative inline-block text-coral-400">
              <Words text="Big impact." delay={0.5} step={0.12} />
              <svg className="pointer-events-none absolute inset-x-0 -bottom-2 h-3 w-full overflow-visible" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M3 8 C 60 2, 140 2, 200 6 S 280 10, 297 4"
                  pathLength={1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray="1"
                  className="animate-draw [animation-delay:1.05s]"
                />
              </svg>
            </span>
          </h1>
          <p className="mt-6 max-w-lg animate-[rise_0.8s_0.85s_both_var(--ease-out-soft)] text-lg leading-relaxed text-sage-100">
            Turn your free time into meaningful change. Discover short volunteering tasks from approved organizations that fit your schedule, your
            neighbourhood and what you care about.
          </p>
          <div className="mt-8 flex animate-[rise_0.8s_1s_both_var(--ease-out-soft)] flex-col gap-3 sm:flex-row">
            <ButtonLink to="/explore" variant="light" size="lg" icon={null}>
              Find My Opportunity <ArrowRight className="size-5" />
            </ButtonLink>
            <ButtonLink to="/how-it-works" variant="outline-light" size="lg">
              See How It Works
            </ButtonLink>
          </div>
        </div>

        <div className="relative hidden h-full min-h-[420px] lg:block">
          <div className="absolute end-0 top-[14%] animate-[rise_0.9s_0.25s_both_var(--ease-out-soft)]">
            <div className="animate-float [animation-delay:1.2s]">
            {next ? (
              <Link
                to={`/tasks/${next.id}`}
                className="group block w-80 rounded-3xl border border-white/60 bg-white/92 p-5 shadow-float backdrop-blur-xl transition hover:-translate-y-0.5"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f2e8] px-2.5 py-1 text-xs font-bold text-[#1d6b45]">
                  <span className="size-1.5 rounded-full bg-[#1d9b5c]" /> Next opportunity
                </span>
                <p className="mt-3 font-display text-xl font-bold text-ink">{next.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                  {next.organization.name} <BadgeCheck className="size-4 text-leaf-500" />
                </p>
                <div className="mt-4 grid gap-2 text-sm text-ink/80">
                  <span className="flex items-center gap-2">
                    <CalendarClock className="size-4 text-forest-500" />
                    {formatRelativeDay(next.startsAt)}, {formatTimeRange(next.startsAt, next.endsAt)}
                  </span>
                  <span className="flex items-center gap-2">
                    <MapPin className="size-4 text-forest-500" />
                    <span className="truncate">{next.location.address}</span>
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                  <span className="flex items-center gap-2 text-sm">
                    <Users className="size-4 text-forest-500" />
                    <span className="font-semibold text-ink">{next.seats - next.acceptedCount} seats left</span>
                  </span>
                  <span className="flex size-9 items-center justify-center rounded-full bg-forest-700 text-white transition group-hover:translate-x-0.5">
                    <ArrowRight className="size-4" />
                  </span>
                </div>
              </Link>
            ) : (
              <FloatingTaskSkeleton />
            )}
            </div>
          </div>
          <div className="absolute start-[8%] bottom-[10%] animate-[rise_0.9s_0.45s_both_var(--ease-out-soft)]">
            <div className="animate-float rounded-2xl border border-white/60 bg-white/92 px-4 py-3 shadow-float backdrop-blur-xl [animation-delay:2.6s]">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <QrCode className="size-5 text-forest-600" /> Hours verified by QR check-in
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Facts strip: what the platform guarantees (no invented user counts) */}
      <div className="wrap relative pb-8 lg:-mt-6">
        <ul className="stagger grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-white/15 bg-white/10 text-white backdrop-blur-md lg:grid-cols-4">
          {[
            [Clock3, 'Tasks of 1 to 2 hours', 'Fit volunteering into a free afternoon'],
            [ShieldCheck, 'Approved organizations', 'Every organization is reviewed first'],
            [ScanLine, 'QR-verified hours', 'Attendance confirmed on site'],
            [Sparkles, 'Badges that grow', 'All your hours in one profile'],
          ].map(([Icon, title, body]) => {
            const I = Icon as typeof Clock3
            return (
              <li key={title as string} className="flex items-start gap-3 bg-forest-900/40 p-4 sm:p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-coral-400">
                  <I className="size-5" />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">{title as string}</span>
                  <span className="mt-0.5 hidden text-[13px] text-sage-300 sm:block">{body as string}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ time match */

function TimeMatch() {
  const { data, isLoading, error, refetch } = useTasks()
  const [maxHours, setMaxHours] = useState<number | null>(2)
  const [category, setCategory] = useState<TaskCategory | 'ALL'>('ALL')

  const results = useMemo(
    () => applyFilters(data?.items ?? [], { ...DEFAULT_FILTERS, maxHours, category }, null).slice(0, 6),
    [data, maxHours, category],
  )
  const exploreLink = `/explore?${new URLSearchParams({
    ...(maxHours ? { hours: String(maxHours) } : {}),
    ...(category !== 'ALL' ? { category } : {}),
  }).toString()}`

  return (
    <section className="py-20 sm:py-24" aria-labelledby="time-title">
      <div className="wrap">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl" data-reveal>
            <p className="text-sm font-bold tracking-[0.14em] text-coral-600 uppercase">Find your fit</p>
            <h2 id="time-title" className="mt-3 text-4xl font-bold text-ink sm:text-5xl">
              <Words text="How much time can you give today?" trigger="reveal" step={0.06} />
            </h2>
            <p className="mt-4 text-lg text-muted">Pick the time you have. We show upcoming tasks from approved organizations that fit inside it.</p>
          </div>
          <Link to={exploreLink} data-reveal data-reveal-delay="1" className="group inline-flex items-center gap-2 font-semibold text-forest-700">
            View all opportunities <ArrowRight className="size-4 transition group-hover:translate-x-1" />
          </Link>
        </div>

        <div data-reveal data-reveal-delay="1" className="mt-10 rounded-panel border border-line bg-white p-4 shadow-soft sm:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1" role="group" aria-label="Time available">
              {TIME_OPTIONS.map((o) => (
                <Chip key={o.label} active={maxHours === o.value} onClick={() => setMaxHours(o.value)} icon={<Clock3 className="size-4" />}>
                  {o.label}
                </Chip>
              ))}
            </div>
            <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1" role="group" aria-label="Category">
              <Chip active={category === 'ALL'} onClick={() => setCategory('ALL')}>
                All causes
              </Chip>
              {CATEGORIES.map((c) => (
                <Chip key={c.value} active={category === c.value} onClick={() => setCategory(c.value)} icon={<c.icon className="size-4" />}>
                  {c.label}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6">
          {error ? (
            <ErrorState error={error} onRetry={() => void refetch()} />
          ) : isLoading ? (
            <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <TaskCardSkeleton key={i} />
              ))}
            </div>
          ) : results.length ? (
            <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((t) => (
                <TaskCard key={t.id} task={t} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<CalendarClock className="size-6" />}
              title="No tasks fit this combination yet"
              body="Try a longer time or another cause. New tasks are published every week."
              action={
                <button type="button" className="font-semibold text-forest-700 hover:underline" onClick={() => (setMaxHours(null), setCategory('ALL'))}>
                  Show all tasks
                </button>
              }
            />
          )}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ how it works */

function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-white py-20 sm:py-24" aria-labelledby="how-title">
      <div className="wrap grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="relative" data-reveal="left">
          <img src={photoEnvironment} alt="Volunteers planting olive trees in a park" className="aspect-[4/3] w-full rounded-panel object-cover" loading="lazy" />
          <div className="absolute -bottom-6 start-6 flex animate-float items-center gap-3 rounded-2xl border border-line bg-white p-4 shadow-lift sm:start-8">
            <span className="flex size-11 items-center justify-center rounded-xl bg-coral-100 text-coral-700">
              <Clock3 className="size-5" />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-ink">2 h 30 min</p>
              <p className="text-xs text-muted">Olive Tree Planting · Birzeit</p>
            </div>
          </div>
        </div>
        <div>
          <div data-reveal>
            <p className="text-sm font-bold tracking-[0.14em] text-coral-600 uppercase">How LIVO works</p>
            <h2 id="how-title" className="mt-3 text-4xl font-bold text-ink sm:text-5xl">
              <Words text="From free hour to verified impact" trigger="reveal" step={0.06} />
            </h2>
            <p className="mt-4 text-lg text-muted">A simple journey from finding a task to seeing your contribution count.</p>
          </div>
          <ol className="stagger relative mt-10 grid gap-7">
            <span className="reveal-line absolute top-6 bottom-6 start-6 w-px bg-gradient-to-b from-sage-300 via-sage-300 to-coral-400" aria-hidden="true" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative flex gap-5">
                <span className={cn('relative z-10 flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-soft', i === 3 ? 'bg-coral-500 text-forest-950' : 'bg-forest-700 text-white')}>
                  <s.icon className="size-5" />
                </span>
                <div className="pt-1">
                  <p className="font-display text-lg font-bold text-ink">
                    <span className="me-2 text-sage-400">0{i + 1}</span>
                    {s.title}
                  </p>
                  <p className="mt-1 text-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ smart features (bento) */

function SmartFeatures() {
  return (
    <section className="py-20 sm:py-24" aria-labelledby="smart-title">
      <div className="wrap">
        <div className="max-w-2xl" data-reveal>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-700 px-3 py-1 text-xs font-bold text-white">
            <Sparkles className="size-3.5 animate-[pulse-heart_1.6s_ease-in-out_infinite] text-coral-400" /> AI-powered
          </span>
          <h2 id="smart-title" className="mt-4 text-4xl font-bold text-ink sm:text-5xl">
            <Words text="Smarter volunteering." trigger="reveal" step={0.07} />{' '}
            <span className="text-forest-500">
              <Words text="Greater impact." trigger="reveal" delay={0.2} step={0.07} />
            </span>
          </h2>
          <p className="mt-4 text-lg text-muted">Helpful tools for both sides, built to answer from real data and never to guess.</p>
        </div>

        <div className="stagger mt-12 grid gap-5 lg:grid-cols-6 lg:grid-rows-[auto_auto]">
          <article className="group flex flex-col gap-6 rounded-panel border border-line bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift sm:p-8 lg:col-span-3 lg:row-span-2">
            <div>
              <span className="flex size-11 items-center justify-center rounded-xl bg-forest-700 text-coral-400">
                <Bot className="size-5" />
              </span>
              <h3 className="mt-5 text-2xl font-bold text-ink">Ask before you apply</h3>
              <p className="mt-2 text-muted">
                Every task page has an assistant that answers questions like “Is there parking?” using only what the organization wrote. If the answer
                isn’t there, it gives you their contact details instead of inventing one.
              </p>
            </div>
            <AssistantPreview className="mt-auto" />
          </article>

          <article className="group flex flex-col gap-5 rounded-panel bg-forest-800 p-6 text-white transition hover:-translate-y-0.5 sm:p-8 lg:col-span-3">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <div className="sm:w-1/2">
                <span className="flex size-11 items-center justify-center rounded-xl bg-white/10 text-coral-400">
                  <Sparkles className="size-5" />
                </span>
                <h3 className="mt-5 text-2xl font-bold">“Analyze our performance”</h3>
                <p className="mt-2 text-sage-200">
                  Organizations get their numbers, a plain-language summary and three recommendations to improve attendance and reach.
                </p>
              </div>
              <AnalysisPreview className="sm:w-1/2" />
            </div>
          </article>

          <article className="flex flex-col gap-4 rounded-panel border border-line bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift lg:col-span-3 xl:col-span-3">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-sage-100 text-forest-700">
                  <MapPinned className="size-5" />
                </span>
                <h3 className="text-xl font-bold text-ink">Tasks on the map</h3>
                <p className="text-sm text-muted">See what’s happening near you, with seats left on every pin.</p>
                <MapPreview className="mt-auto h-32" />
              </div>
              <div className="flex flex-col gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-coral-100 text-coral-700">
                  <ScanLine className="size-5" />
                </span>
                <h3 className="text-xl font-bold text-ink">QR check-in</h3>
                <p className="text-sm text-muted">A personal code for each task. Scanned on arrival, hours added instantly.</p>
                <QrPreview className="mt-auto" />
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ impact band */

function ImpactBand() {
  return (
    <section id="impact" className="relative isolate overflow-hidden bg-forest-900 py-20 text-white sm:py-24" aria-labelledby="impact-title">
      <img src={photoElderly} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-25" loading="lazy" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-950 via-forest-900/95 to-forest-900/70" />
      <div className="wrap grid items-center gap-12 lg:grid-cols-2">
        <div data-reveal="left">
          <p className="text-sm font-bold tracking-[0.14em] text-coral-400 uppercase">Your impact matters</p>
          <h2 id="impact-title" className="mt-3 text-4xl font-bold sm:text-5xl">
            <Words text="Every hour counted." trigger="reveal" step={0.08} /> <br className="hidden sm:block" />
            <Words text="Every hour verified." trigger="reveal" delay={0.3} step={0.08} />
          </h2>
          <p className="mt-5 max-w-lg text-lg text-sage-200">
            Volunteer with any organization on LIVO and your hours land in one profile. They are added only after the organization scans your QR code
            on site, so your record is something you can trust and share.
          </p>
          <ul className="stagger mt-8 grid gap-3 text-sage-100 sm:grid-cols-2">
            {['Verified hours across organizations', 'Badges for milestones you reach', 'A history of every task you attended', 'Progress toward your next badge'].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <BadgeCheck className="size-5 shrink-0 text-coral-400" />
                {t}
              </li>
            ))}
          </ul>
          <ButtonLink to="/register/volunteer" variant="coral" size="lg" className="mt-9">
            Start Volunteering <ArrowRight className="size-5" />
          </ButtonLink>
        </div>
        <div data-reveal="right" data-reveal-delay="1" className="lg:ms-auto lg:w-full lg:max-w-md">
          <ImpactPreview />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ for organizations */

function ForOrganizations() {
  return (
    <section id="organizations" className="bg-white py-20 sm:py-24" aria-labelledby="orgs-title">
      <div className="wrap grid items-center gap-14 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <div data-reveal>
            <p className="text-sm font-bold tracking-[0.14em] text-coral-600 uppercase">For organizations</p>
            <h2 id="orgs-title" className="mt-3 text-4xl font-bold text-ink sm:text-5xl">
              <Words text="Small tasks get done when the right people see them" trigger="reveal" step={0.05} />
            </h2>
          </div>
          <ul className="stagger mt-10 grid gap-6 sm:grid-cols-2">
            {ORG_BENEFITS.map((b) => (
              <li key={b.title} className="group">
                <span className="flex size-11 items-center justify-center rounded-xl bg-sage-100 text-forest-700 transition duration-300 ease-out-soft group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-forest-700 group-hover:text-white">
                  <b.icon className="size-5" />
                </span>
                <p className="mt-3 font-display text-lg font-bold text-ink">{b.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">{b.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <ButtonLink to="/register/organization" size="lg" icon={<Building2 className="size-5" />}>
              Register Your Organization
            </ButtonLink>
            <ButtonLink to="/for-organizations" variant="secondary" size="lg">
              Learn more
            </ButtonLink>
          </div>
        </div>
        <div data-reveal="right" data-reveal-delay="1">
          <OrgDashboardPreview />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ trust */

function Trust() {
  const items = [
    { icon: ShieldCheck, title: 'Approved organizations', body: 'Each organization submits its licence and is reviewed by the LIVO team before it can publish.' },
    { icon: FileCheck2, title: 'Clear task details', body: 'Time, place, seats and requirements are shown up front, with “3 / 5 volunteers confirmed” on every task.' },
    { icon: QrCode, title: 'QR-based attendance', body: 'Hours are recorded only when the organization scans your personal code on site.' },
    { icon: BadgeCheck, title: 'Organization-confirmed impact', body: 'Badges come from recorded attendance only and are never removed once earned.' },
    { icon: Bot, title: 'Responsible AI', body: 'Assistants answer from the organization’s own information and say so when they don’t know.' },
  ]
  return (
    <section className="py-20 sm:py-24" aria-labelledby="trust-title">
      <div className="wrap">
        <div className="mx-auto max-w-2xl text-center" data-reveal>
          <p className="text-sm font-bold tracking-[0.14em] text-coral-600 uppercase">Trust & verification</p>
          <h2 id="trust-title" className="mt-3 text-4xl font-bold text-ink sm:text-5xl">
            <Words text="Built on trust, from sign-up to check-in" trigger="reveal" step={0.06} />
          </h2>
        </div>
        <div className="stagger mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {items.map((it) => (
            <div key={it.title} className="group rounded-card border border-line bg-white p-5 shadow-soft transition duration-300 ease-out-soft hover:-translate-y-1.5 hover:border-sage-300 hover:shadow-lift">
              <span className="flex size-10 items-center justify-center rounded-xl bg-forest-700 text-white transition duration-300 ease-out-soft group-hover:scale-110 group-hover:-rotate-6 group-hover:bg-coral-500 group-hover:text-forest-950">
                <it.icon className="size-5" />
              </span>
              <p className="mt-4 font-display font-bold text-ink">{it.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{it.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ final CTA */

function FinalCta() {
  return (
    <section className="pb-20 sm:pb-24" aria-labelledby="cta-title">
      <div className="wrap">
        <div data-reveal="zoom" className="relative isolate overflow-hidden rounded-[2rem] bg-forest-800 px-6 py-16 text-center text-white sm:px-12 sm:py-20">
          <img src={photoEducation} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-30" loading="lazy" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-forest-900/70 to-forest-900/95" />
          <div className="pointer-events-none absolute -top-20 -end-20 -z-10 size-72 animate-drift rounded-full bg-coral-500/20 blur-3xl" />
          <h2 id="cta-title" className="mx-auto max-w-3xl text-4xl font-bold sm:text-5xl">
            <Words text="Together, we create a better tomorrow." trigger="reveal" delay={0.2} step={0.07} />
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-sage-100">Your time matters. Give what you can, when you can.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink to="/register/volunteer" variant="coral" size="lg">
              Start Volunteering
            </ButtonLink>
            <ButtonLink to="/register/organization" variant="outline-light" size="lg">
              Join as an Organization
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  )
}
