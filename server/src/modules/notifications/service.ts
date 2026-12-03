import { getDb } from '../../lib/db.ts'
import { HttpError } from '../../middleware/errorHandler.ts'

export async function listNotifications(userId: string) {
  const db = getDb()
  const [items, unreadCount] = await db.$transaction([
    db.notification.findMany({ where: { userId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 50,
      select: { id: true, type: true, message: true, link: true, readAt: true, createdAt: true } }),
    db.notification.count({ where: { userId, readAt: null } }),
  ], { isolationLevel: 'RepeatableRead' })
  return { items, unreadCount }
}

export async function markRead(userId: string, id?: string) {
  const db = getDb()
  const result = await db.notification.updateMany({ where: { userId, id, readAt: null }, data: { readAt: new Date() } })
  if (id && result.count === 0 && !await db.notification.count({ where: { userId, id } })) {
    throw new HttpError(404, 'NOT_FOUND', 'Notification not found')
  }
}
