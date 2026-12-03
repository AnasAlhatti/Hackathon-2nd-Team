import net from 'node:net'
import { PrismaNeon } from '@prisma/adapter-neon'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client.ts'
import { config } from './config.ts'

// Node gives each address only a fraction of a second to connect before trying
// the next one. On a slow network every attempt fails and queries return 500.
net.setDefaultAutoSelectFamilyAttemptTimeout(5000)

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
