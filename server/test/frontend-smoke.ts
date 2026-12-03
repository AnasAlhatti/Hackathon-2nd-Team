import assert from 'node:assert/strict'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { startApi } from './harness.ts'
import { meResponseSchema, taskListSchema } from '@volunteer-hours/shared'

// Run after the workspace build: npm run test:local -w server -- test/frontend-smoke.ts
test('Vite forwards the frontend handoff and Express serves the same API with the built client', async t => {
  const api = await startApi(3000)
  t.after(api.close)
  const vite = await createServer({
    root: fileURLToPath(new URL('../../client/', import.meta.url)),
    server: { host: '127.0.0.1', port: 0 }, logLevel: 'error',
  })
  await vite.listen()
  t.after(() => vite.close())
  const address = vite.httpServer!.address()
  assert.ok(address && typeof address === 'object')
  const proxy = 'http://127.0.0.1:' + address.port
  assert.deepEqual(await (await fetch(proxy + '/api/health')).json(), {status: 'ok'})
  const profile = { email: 'demo@example.test', password: 'demo-password', name: 'Demo volunteer',
    phone: '12345678', location: {address: 'Community Hall', lat: 31.78, lng: 35.22, placeId: null} }
  const registered = await fetch(proxy + '/api/auth/register/volunteer', {
    method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify(profile),
  })
  assert.equal(registered.status, 201)
  const login = await fetch(proxy + '/api/auth/login', {method:'POST', headers:{'content-type':'application/json'},
    body: JSON.stringify({email:profile.email,password:profile.password})})
  assert.equal(login.status, 200)
  const {token} = await login.json()
  for (const origin of [proxy, api.baseUrl]) {
    const page = await fetch(origin + '/volunteer')
    assert.match(await page.text(), /id="root"/)
    const session = await fetch(origin + '/api/auth/me', {headers:{authorization:'Bearer ' + token}})
    assert.equal(meResponseSchema.parse(await session.json()).user.email, profile.email)
    assert.deepEqual(taskListSchema.parse(await (await fetch(origin + '/api/tasks')).json()).items, [])
  }
})
