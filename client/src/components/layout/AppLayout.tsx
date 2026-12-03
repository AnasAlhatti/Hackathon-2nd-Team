import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  Compass,
  Gauge,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../features/auth/AuthProvider.tsx'
import { cn } from '../../lib/cn.ts'
import { useNotifications } from '../../lib/queries.ts'
import { Logo } from '../shared/Logo.tsx'
import { Avatar } from '../ui/Misc.tsx'
import { NotificationBell, UserMenu } from './UserControls.tsx'

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; badge?: 'notifications' }

const VOLUNTEER_NAV: NavItem[] = [
  { to: '/volunteer', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/explore', label: 'Find tasks', icon: Compass },
  { to: '/volunteer/applications', label: 'My applications', icon: ClipboardList },
  { to: '/volunteer/impact', label: 'Hours & badges', icon: Sparkles },
  { to: '/volunteer/notifications', label: 'Notifications', icon: Bell, badge: 'notifications' },
  { to: '/volunteer/profile', label: 'Profile', icon: UserRound },
]

const ORG_NAV: NavItem[] = [
  { to: '/org', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/org/tasks', label: 'Tasks', icon: ListChecks, end: true },
  { to: '/org/tasks/new', label: 'New task', icon: PlusCircle },
  { to: '/org/insights', label: 'Insights', icon: BarChart3 },
  { to: '/org/notifications', label: 'Notifications', icon: Bell, badge: 'notifications' },
  { to: '/org/profile', label: 'Organization profile', icon: Building2 },
]

const ORG_PENDING_NAV: NavItem[] = [
  { to: '/org/status', label: 'Application status', icon: ShieldCheck },
  { to: '/org/profile', label: 'Organization profile', icon: Building2 },
  { to: '/org/notifications', label: 'Notifications', icon: Bell, badge: 'notifications' },
]

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: Gauge, end: true },
  { to: '/admin/organizations', label: 'Organizations', icon: Building2 },
  { to: '/admin/tasks', label: 'Task moderation', icon: ListChecks },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell, badge: 'notifications' },
]

function navFor(role: string, orgStatus: string | null) {
  if (role === 'ADMIN') return ADMIN_NAV
  if (role === 'ORGANIZATION') return orgStatus === 'APPROVED' ? ORG_NAV : ORG_PENDING_NAV
  return VOLUNTEER_NAV
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const { data } = useNotifications(Boolean(user))
  if (!user) return null
  const items = navFor(user.role, user.organizationStatus)
  const roleLabel = user.role === 'VOLUNTEER' ? 'Volunteer' : user.role === 'ORGANIZATION' ? 'Organization' : 'Administrator'

  return (
    <div className="flex h-full flex-col bg-forest-900 text-sage-200">
      <div className="flex h-[72px] items-center px-6">
        <Logo light to="/" className="h-8" />
      </div>
      <p className="px-6 pt-2 pb-3 text-[11px] font-bold tracking-[0.14em] text-sage-400 uppercase">{roleLabel} workspace</p>
      <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Dashboard">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition',
                isActive ? 'bg-white/10 text-white shadow-[inset_3px_0_0_var(--color-coral-500)]' : 'text-sage-300 hover:bg-white/5 hover:text-white',
              )
            }
          >
            <item.icon className="size-[18px] shrink-0" />
            <span className="flex-1">{item.label}</span>
            {item.badge === 'notifications' && (data?.unreadCount ?? 0) > 0 && (
              <span className="rounded-full bg-coral-500 px-1.5 text-[11px] font-bold text-forest-950">{data?.unreadCount}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
        <Avatar name={user.name} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs text-sage-400">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            signOut()
            navigate('/')
          }}
          className="rounded-lg p-2 text-sage-300 transition hover:bg-white/10 hover:text-white"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  )
}

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setOpen(false), [location.pathname])

  return (
    <div className="min-h-dvh bg-[#f4f6f2] lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-dvh lg:block">
        <Sidebar />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-forest-950/50" onClick={() => setOpen(false)} aria-label="Close navigation" />
          <div className="relative h-full w-[min(18rem,85vw)] animate-[rise_0.3s_ease-out]">
            <Sidebar onNavigate={() => setOpen(false)} />
            <button type="button" onClick={() => setOpen(false)} className="absolute top-5 -end-12 rounded-full bg-white p-2 text-forest-800" aria-label="Close navigation">
              <X className="size-5" />
            </button>
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-10">
          <button type="button" onClick={() => setOpen(true)} className="-ms-2 rounded-full p-2 text-forest-800 hover:bg-sage-100 lg:hidden" aria-label="Open navigation">
            <Menu className="size-6" />
          </button>
          <div className="lg:hidden">
            <Logo className="h-7" />
          </div>
          <div className="ms-auto flex items-center gap-1">
            <NotificationBell />
            <UserMenu />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          {/* Keyed by path, so each page fades in when you move to it. */}
          <div key={location.pathname} className="page-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
