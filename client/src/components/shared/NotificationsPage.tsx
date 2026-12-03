import type { Notification, NotificationType } from '@volunteer-hours/shared'
import {
  Ban,
  Bell,
  BellRing,
  Building2,
  CalendarX2,
  CheckCheck,
  CircleCheck,
  CircleX,
  Inbox,
  QrCode,
  Trophy,
  UserMinus,
  type LucideIcon,
} from 'lucide-react'
import { useNavigate } from 'react-router'
import { cn } from '../../lib/cn.ts'
import { notificationApi } from '../../lib/endpoints.ts'
import { timeAgo } from '../../lib/format.ts'
import { useAction, useNotifications } from '../../lib/queries.ts'
import { Button } from '../ui/Button.tsx'
import { Card, PageHeader } from '../ui/Misc.tsx'
import { EmptyState, ErrorState, Skeleton } from '../ui/States.tsx'

const TYPE_META: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  APPLICATION_RECEIVED: { icon: Inbox, tone: 'bg-sage-100 text-forest-700' },
  APPLICATION_ACCEPTED: { icon: CircleCheck, tone: 'bg-[#e3f2e8] text-[#1d6b45]' },
  APPLICATION_REJECTED: { icon: CircleX, tone: 'bg-[#fde4e1] text-[#a1251b]' },
  APPLICATION_WITHDRAWN: { icon: UserMinus, tone: 'bg-[#fdf1d8] text-[#8a5a00]' },
  TASK_CANCELLED: { icon: CalendarX2, tone: 'bg-[#eef0ee] text-[#4d5a55]' },
  TASK_SUSPENDED: { icon: Ban, tone: 'bg-coral-100 text-coral-700' },
  ATTENDANCE_RECORDED: { icon: QrCode, tone: 'bg-forest-700 text-white' },
  BADGE_AWARDED: { icon: Trophy, tone: 'bg-coral-500 text-white' },
  ORGANIZATION_PENDING: { icon: Building2, tone: 'bg-[#fdf1d8] text-[#8a5a00]' },
  ORGANIZATION_APPROVED: { icon: CircleCheck, tone: 'bg-[#e3f2e8] text-[#1d6b45]' },
  ORGANIZATION_REJECTED: { icon: CircleX, tone: 'bg-[#fde4e1] text-[#a1251b]' },
  ORGANIZATION_SUSPENDED: { icon: Ban, tone: 'bg-coral-100 text-coral-700' },
}

export default function NotificationsPage() {
  const { data, isLoading, error, refetch } = useNotifications(true)
  const navigate = useNavigate()
  const read = useAction((id: string) => notificationApi.read(id), { silentError: true })
  const readAll = useAction(() => notificationApi.readAll(), { success: 'All notifications marked as read' })

  const open = (n: Notification) => {
    if (!n.readAt) read.mutate(n.id)
    if (n.link) navigate(n.link)
  }

  const items = data?.items ?? []
  const unread = items.filter((n) => !n.readAt)
  const earlier = items.filter((n) => n.readAt)

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        description="The latest 50 updates about your account."
        actions={
          data && data.unreadCount > 0 ? (
            <Button variant="secondary" icon={<CheckCheck className="size-4" />} loading={readAll.isPending} onClick={() => readAll.mutate(undefined)}>
              Mark all as read
            </Button>
          ) : undefined
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : isLoading ? (
        <div className="grid gap-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={<Bell className="size-6" />} title="No notifications yet" body="Updates about applications, tasks and badges will appear here." />
      ) : (
        <div className="grid gap-6">
          {unread.length > 0 && <Group title={`New · ${unread.length}`} items={unread} onOpen={open} />}
          {earlier.length > 0 && <Group title="Earlier" items={earlier} onOpen={open} />}
        </div>
      )}
    </div>
  )
}

function Group({ title, items, onOpen }: { title: string; items: Notification[]; onOpen: (n: Notification) => void }) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-bold tracking-wide text-muted uppercase">{title}</h2>
      <Card className="stagger divide-y divide-line overflow-hidden">
        {items.map((n) => {
          const meta = TYPE_META[n.type] ?? { icon: BellRing, tone: 'bg-sage-100 text-forest-700' }
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => onOpen(n)}
              className={cn('flex w-full items-start gap-4 px-4 py-4 text-start transition hover:bg-sage-50 sm:px-5', !n.readAt && 'bg-sage-50/60')}
            >
              <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', meta.tone)}>
                <meta.icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block text-[15px]', n.readAt ? 'text-ink/80' : 'font-semibold text-ink')}>{n.message}</span>
                <span className="mt-0.5 block text-xs text-muted">
                  {timeAgo(n.createdAt)}
                  {n.link && ' · Open'}
                </span>
              </span>
              {!n.readAt && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-coral-500" aria-label="Unread" />}
            </button>
          )
        })}
      </Card>
    </section>
  )
}
