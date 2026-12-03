import { randomUUID } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { once } from 'node:events'
import pg from 'pg'
import { after } from 'node:test'
import 'dotenv/config'

const testUrl = process.env.TEST_DATABASE_URL
if (!testUrl) throw new Error('Set TEST_DATABASE_URL to an isolated database or run npm run test:local -w server.')
function target(value: string) {
  const url = new URL(value)
  return [url.hostname.replace('-pooler.', '.'), url.port || '5432', url.pathname].join('/')
}
if (process.env.DATABASE_URL && target(testUrl) === target(process.env.DATABASE_URL)) {
  throw new Error('TEST_DATABASE_URL must be isolated from DATABASE_URL')
}
const schema = 'livo_test_' + randomUUID().replaceAll('-', '')
process.env.DATABASE_URL = testUrl
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = randomUUID()
process.env.LIVO_TEST_SCHEMA = schema
process.env.GEMINI_API_KEY = 'fixture-key'
for (const key of ['AWS_ENDPOINT_URL_S3','AWS_ACCESS_KEY_ID','AWS_SECRET_ACCESS_KEY','STORAGE_BUCKET']) delete process.env[key]

let ready: Promise<void> | undefined
after(async () => {
  if (!ready) return
  const { getDb } = await import('../src/lib/db.ts')
  await getDb().$disconnect()
  const db = new pg.Client({connectionString: testUrl})
  await db.connect()
  try {
    // This name is generated above and belongs exclusively to this test process.
    await db.query('DROP SCHEMA ' + schema + ' CASCADE')
  } finally { await db.end() }
})
async function migrate() {
  const db = new pg.Client({ connectionString: testUrl })
  await db.connect()
  try {
    await db.query('CREATE SCHEMA ' + schema)
    await db.query('SET search_path TO ' + schema)
    const migrations = new URL('../prisma/migrations/', import.meta.url)
    for (const name of (await readdir(migrations)).sort()) {
      if (/^\d/.test(name)) await db.query(await readFile(new URL(name + '/migration.sql', migrations), 'utf8'))
    }
  } finally { await db.end() }
}

export async function startApi(port = 0) {
  await (ready ??= migrate())
  const { app } = await import('../src/app.ts')
  const server = app.listen(port, '127.0.0.1')
  await once(server, 'listening')
  const baseUrl = 'http://127.0.0.1:' + (server.address() as { port: number }).port
  async function request(path: string, method = 'GET', body?: unknown, token?: string) {
    const headers = new Headers()
    if (token) headers.set('Authorization', 'Bearer ' + token)
    const multipart = body instanceof FormData
    if (body !== undefined && !multipart) headers.set('Content-Type', 'application/json')
    const result = await fetch(baseUrl + path, { method, headers, body: multipart ? body : JSON.stringify(body) })
    const raw = await result.text()
    return { status: result.status, body: raw ? JSON.parse(raw) : null }
  }
  return { request, baseUrl, async adminToken() {
    const { seedAdmin } = await import('../src/modules/auth/service.ts')
    const email = randomUUID() + '@example.test'
    const password = randomUUID()
    await seedAdmin(email, password)
    const response = await request('/api/auth/login', 'POST', {email, password})
    if (response.status !== 200) throw new Error('Admin fixture login failed')
    return response.body.token as string
  }, close: () => new Promise<void>((resolve, reject) => server.close(e => e ? reject(e) : resolve())) }
}
