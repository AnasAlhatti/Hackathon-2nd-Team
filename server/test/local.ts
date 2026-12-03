import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:net'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import EmbeddedPostgres from 'embedded-postgres'

const socket = createServer()
socket.listen(0, '127.0.0.1')
await once(socket, 'listening')
const { port } = socket.address() as { port: number }
await new Promise<void>((resolve) => socket.close(() => resolve()))
const password = randomUUID()
const pg = new EmbeddedPostgres({
  databaseDir: await mkdtemp(join(tmpdir(), 'livo-pg-')),
  port, user: 'postgres', password, persistent: false, autoRehydrateSymlinks: true,
  postgresFlags: ['-h', '127.0.0.1'],
  onLog: () => {},
})
await pg.initialise()
await pg.start()
try {
  const files = process.argv.slice(2)
  const child = spawn(process.execPath, [
    '--import', 'tsx', '--test', ...(files.length ? files : ['test/*.test.ts']),
  ], {
    stdio: 'inherit',
    env: { ...process.env, TEST_DATABASE_URL: `postgresql://postgres:${password}@127.0.0.1:${port}/postgres` },
  })
  const [code] = await once(child, 'exit')
  process.exitCode = code ?? 1
} finally {
  await pg.stop()
}
