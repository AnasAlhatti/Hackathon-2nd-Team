import { PrismaNeon } from '@prisma/adapter-neon'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.ts'
import { config } from './config.ts'

let client: PrismaClient | undefined

export function getDb(): PrismaClient {
  if (!config.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. See server/.env.example.')
  }
  client ??= new PrismaClient({
    adapter: process.env.NODE_ENV === 'test'
      ? new PrismaPg({ connectionString: config.DATABASE_URL, idleTimeoutMillis: 100 }, { schema: process.env.LIVO_TEST_SCHEMA })
      : new PrismaNeon({ connectionString: config.DATABASE_URL }),
  })
  return client
}
