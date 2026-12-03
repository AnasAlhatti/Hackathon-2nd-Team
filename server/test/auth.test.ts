import test from 'node:test'
import assert from 'node:assert/strict'
import { authResponseSchema } from '@volunteer-hours/shared'
import { startApi } from './harness.ts'
import bcrypt from 'bcryptjs'

test('an existing account using bcrypt can sign in', async t => {
  const api = await startApi()
  t.after(api.close)
  const {getDb} = await import('../src/lib/db.ts')
  const email = 'existing@example.test'
  const password = 'existing-password'
  await getDb().user.create({data:{email, passwordHash: await bcrypt.hash(password, 10), role:'ADMIN'}})
  const result = await api.request('/api/auth/login','POST',{email,password})
  assert.equal(result.status,200)
  assert.equal(result.body.user.role,'ADMIN')
})

test('a volunteer registers and receives a public session', async t => {
  const api = await startApi()
  t.after(api.close)
  const input = { email: 'leila@example.test', password: 'livo-test-password', name: 'Leila', phone: '12345678',
    location: { address: 'Community hall', lat: 31.78, lng: 35.22, placeId: null } }
  const registered = await api.request('/api/auth/register/volunteer', 'POST', input)
  assert.equal(registered.status, 201)
  const { user, token } = authResponseSchema.parse(registered.body)
  assert.equal(user.role, 'VOLUNTEER')
  assert.equal(JSON.stringify(registered.body).includes('passwordHash'), false)
  assert.deepEqual((await api.request('/api/auth/me', 'GET', undefined, token)).body, {user})
  const duplicate = await api.request('/api/auth/register/volunteer', 'POST', input)
  assert.equal(duplicate.body.error.code, 'EMAIL_TAKEN')
  const login = await api.request('/api/auth/login', 'POST', {email:input.email, password:input.password})
  assert.deepEqual(login.body.user, user)
  assert.equal((await api.request('/api/auth/login', 'POST', {email:input.email, password:'wrong'})).body.error.code, 'INVALID_CREDENTIALS')
  t.mock.timers.enable({apis:['Date'], now: Date.now() + 8 * 86_400_000})
  assert.equal((await api.request('/api/auth/me', 'GET', undefined, token)).body.error.code, 'UNAUTHENTICATED')
})
