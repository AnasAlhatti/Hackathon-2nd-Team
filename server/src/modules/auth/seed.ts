import { getDb } from '../../lib/db.ts'
import { seedAdmin } from './service.ts'

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD for the admin seed')
try {
  await seedAdmin(ADMIN_EMAIL, ADMIN_PASSWORD)
  console.log('Admin account ready')
} finally {
  await getDb().$disconnect()
}
