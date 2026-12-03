import { PrismaNeon } from '@prisma/adapter-neon'
import { PrismaClient } from '../generated/prisma/client.ts'
import { config } from './config.ts'

let client: PrismaClient | undefined

export function getDb(): PrismaClient {
  if (!config.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. See server/.env.example.')
  }
  client ??= new PrismaClient({
    adapter: new PrismaNeon({ connectionString: config.DATABASE_URL }),
  })
  return client
}
