import 'dotenv/config'
import { defineConfig } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Empty is fine for `prisma generate`; migrations need the real URL.
    url: process.env.DATABASE_URL ?? '',
  },
})
