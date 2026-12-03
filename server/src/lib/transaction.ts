import { Prisma } from '../generated/prisma/client.ts'
import { getDb } from './db.ts'
import { setTimeout as delay } from 'node:timers/promises'

export async function serializable<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getDb().$transaction(work, { isolationLevel: 'Serializable' })
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2034' || attempt >= 4) throw error
      await delay((2 ** attempt) * 10 + Math.random() * 10)
    }
  }
}
