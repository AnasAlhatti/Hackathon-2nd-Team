import type { Notification } from '@volunteer-hours/shared'
import { Bell, CheckCheck, LayoutDashboard, LogOut, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { homeFor, useAuth } from '../../features/auth/AuthProvider.tsx'
import { cn } from '../../lib/cn.ts'
import { notificationApi } from '../../lib/endpoints.ts'
import { timeAgo } from '../../lib/format.ts'
import { useAction, useNotifications } from '../../lib/queries.ts'
import { Avatar } from '../ui/Misc.tsx'

function useClickOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])
  return ref
}

export function notificationsPath(role: string | undefined) {
  if (role === 'ADMIN') return '/admin/notifications'
  if (role === 'ORGANIZATION') return '/org/notifications'
  return '/volunteer/notifications'
}

export function NotificationBell({ dark }: { dark?: boolean }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useClickOutside(open, () => setOpen(false))
  const navigate = useNavigate()
  const { data } = useNotifications(Boolean(user))
  const read = useAction((id: string) => notificationApi.read(id), { silentError: true })
  const readAll = useAction(() => notificationApi.readAll(), { silentError: true })
  const unread = data?.unreadCount ?? 0

  const openNotification = (n: Notification) => {
    if (!n.readAt) read.mutate(n.id)
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        className={cn(
          'relative inline-flex size-10 items-center justify-center rounded-full transition',
          dark ? 'text-white hover:bg-white/10' : 'text-forest-700 hover:bg-sage-100',
        )}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute top-1.5 end-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-coral-500 px-1 text-[10px] font-bold text-forest-950 ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute end-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] animate-pop overflow-hidden rounded-2xl border border-line bg-white text-ink shadow-float">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-display font-bold">Notifications</p>
            {unread > 0 && (
              <button type="button" onClick={() => readAll.mutate(undefined)} className="inline-flex items-center gap-1 text-xs font-semibold text-forest-600 hover:underline">
                <CheckCheck className="size-3.5" /> Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {!data?.items.length && <li className="px-4 py-8 text-center text-sm text-muted">You are all caught up.</li>}
            {data?.items.slice(0, 6).map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => openNotification(n)} className="flex w-full gap-3 px-4 py-3 text-start transition hover:bg-sage-50">
                  <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : 'bg-coral-500')} />
                  <span className="min-w-0">
                    <span className={cn('block text-sm', n.readAt ? 'text-muted' : 'font-medium text-ink')}>{n.message}</span>
                    <span className="mt-0.5 block text-xs text-muted">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link to={notificationsPath(user?.role)} onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm font-semibold text-forest-700 hover:bg-sage-50">
            See all notifications
          </Link>
        </div>
      )}
    </div>
  )
}

export function UserMenu({ dark }: { dark?: boolean }) {
  const { user, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useClickOutside(open, () => setOpen(false))
  const navigate = useNavigate()
  if (!user) return null
  const profilePath = user.role === 'VOLUNTEER' ? '/volunteer/profile' : user.role === 'ORGANIZATION' ? '/org/profile' : null
  const roleLabel = user.role === 'VOLUNTEER' ? 'Volunteer' : user.role === 'ORGANIZATION' ? 'Organization' : 'Admin'

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Account menu"
        className={cn('flex items-center gap-2 rounded-full p-1 pe-1 transition', dark ? 'hover:bg-white/10' : 'hover:bg-sage-100')}
      >
        <Avatar name={user.name} size={34} />
      </button>
      {open && (
        <div className="absolute end-0 top-full z-50 mt-2 w-60 animate-pop overflow-hidden rounded-2xl border border-line bg-white p-1.5 text-ink shadow-float">
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted">
              {roleLabel} · {user.email}
            </p>
          </div>
          <div className="my-1 h-px bg-line" />
          <MenuItem icon={<LayoutDashboard className="size-4" />} onClick={() => (setOpen(false), navigate(homeFor(user)))}>
            Dashboard
          </MenuItem>
          {profilePath && (
            <MenuItem icon={<UserRound className="size-4" />} onClick={() => (setOpen(false), navigate(profilePath))}>
              Profile
            </MenuItem>
          )}
          <MenuItem
            icon={<LogOut className="size-4" />}
            onClick={() => {
              setOpen(false)
              signOut()
              navigate('/')
            }}
          >
            Sign out
          </MenuItem>
        </div>
      )}
    </div>
  )
}

function MenuItem({ icon, children, onClick }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-sage-50">
      <span className="text-forest-600">{icon}</span>
      {children}
    </button>
  )
}
