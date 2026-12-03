import { Mail, Menu, Phone, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { homeFor, useAuth } from '../../features/auth/AuthProvider.tsx'
import { cn } from '../../lib/cn.ts'
import { Logo } from '../shared/Logo.tsx'
import { ButtonLink } from '../ui/Button.tsx'
import { NotificationBell, UserMenu } from './UserControls.tsx'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/explore', label: 'Find Opportunities' },
  { to: '/for-organizations', label: 'For Organizations' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About' },
]

export function Navbar() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => setOpen(false), [location.pathname])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition duration-300',
        scrolled ? 'border-b border-line/80 bg-cream/85 shadow-[0_6px_24px_-18px_rgb(20_45_41/0.4)] backdrop-blur-xl' : 'bg-cream',
      )}
    >
      <div className="wrap flex h-[72px] items-center gap-6">
        <Logo />
        <nav className="ms-auto hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-4 py-2 text-[15px] font-medium transition',
                  isActive ? 'bg-sage-200/70 text-forest-800' : 'text-ink/80 hover:bg-sage-100 hover:text-forest-800',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2 lg:ms-6">
          {user ? (
            <>
              <NotificationBell />
              <ButtonLink to={homeFor(user)} variant="primary" size="sm" className="hidden sm:inline-flex">
                Dashboard
              </ButtonLink>
              <UserMenu />
            </>
          ) : (
            <>
              <ButtonLink to="/login" variant="secondary" size="sm" className="hidden border-forest-700/30 sm:inline-flex">
                Sign In
              </ButtonLink>
              <ButtonLink to="/register" variant="primary" size="sm" className="hidden sm:inline-flex">
                Get Started
              </ButtonLink>
            </>
          )}
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-full text-forest-800 hover:bg-sage-100 lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-x-0 top-[72px] bottom-0 z-40 flex flex-col overflow-y-auto bg-cream px-4 pt-4 pb-8 lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn('border-b border-line py-4 font-display text-2xl font-semibold', isActive ? 'text-forest-700' : 'text-ink')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-8 grid gap-3">
            {user ? (
              <ButtonLink to={homeFor(user)} size="lg">
                Go to dashboard
              </ButtonLink>
            ) : (
              <>
                <ButtonLink to="/register" size="lg">
                  Get Started
                </ButtonLink>
                <ButtonLink to="/login" variant="secondary" size="lg">
                  Sign In
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export function Footer() {
  return (
    <footer className="bg-forest-900 text-sage-200">
      <div className="wrap grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo light className="h-10" />
          <p className="mt-4 font-display text-lg font-semibold text-white">
            Connect through <span className="text-coral-400">kindness.</span>
          </p>
          <p className="mt-2 text-sm leading-relaxed text-sage-300">
            Short, local volunteering tasks from approved organizations, with hours verified by QR code.
          </p>
        </div>
        <FooterCol
          title="Platform"
          links={[
            ['/explore', 'Find opportunities'],
            ['/how-it-works', 'How it works'],
            ['/about', 'About LIVO'],
          ]}
        />
        <FooterCol
          title="Volunteers"
          links={[
            ['/register/volunteer', 'Create an account'],
            ['/volunteer/applications', 'My applications'],
            ['/volunteer/impact', 'Hours & badges'],
          ]}
        />
        <FooterCol
          title="Organizations"
          links={[
            ['/for-organizations', 'Why LIVO'],
            ['/register/organization', 'Register your organization'],
            ['/login', 'Organization sign in'],
          ]}
        />
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-col gap-4 py-6 text-sm text-sage-300 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} LIVO. Built for the hackathon.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="mailto:hello@livo.example" className="inline-flex items-center gap-1.5 hover:text-white">
              <Mail className="size-4" /> hello@livo.example
            </a>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-4" /> Phone coming soon
            </span>
            <Link to="/privacy" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="font-display text-sm font-bold tracking-wide text-white uppercase">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map(([to, label]) => (
          <li key={to}>
            <Link to={to} className="text-sage-300 transition hover:text-white">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PublicLayout() {
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main id="main" className="flex-1">
        {/* Keyed by path, so each page fades in when you move to it. */}
        <div key={pathname} className="page-in">
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  )
}
