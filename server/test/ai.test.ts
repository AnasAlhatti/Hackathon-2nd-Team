import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { startApi } from './harness.ts'

test('assistants require a session even when input is missing', async (t) => {
  const api = await startApi()
  t.after(() => api.close())
  for (const [path, method] of [
    ['/api/tasks/task/ask', 'POST'],
    ['/api/organizations/me/stats', 'GET'],
    ['/api/organizations/me/stats/analysis', 'POST'],
  ]) {
    const res = await api.request(path, method)
    assert.equal(res.status, 401, path)
    assert.equal(res.body.error.code, 'UNAUTHENTICATED')
  }
})

test('assistants scope questions and statistics to the session and degrade on provider errors', async (t) => {
  process.env.GEMINI_API_KEY = 'test-key'
  const api = await startApi()
  t.after(() => api.close())
  const { getDb } = await import('../src/lib/db.ts')
  const db = getDb()
  const identity = randomUUID()
  const location = { address: 'Main Street', lat: 40, lng: 28, placeId: null }
  const account = { phone: '5551234567', password: 'test-password', location }
  const volunteer = await api.request('/api/auth/register/volunteer', 'POST', {
    ...account, name: 'Test Volunteer', email: identity + '-v@example.org',
  })
  assert.equal(volunteer.status, 201)
  const email = identity + '-o@example.org'
  const org = await api.request('/api/auth/register/organization', 'POST', {
    ...account, email, name: 'Help Center', licenseNumber: 'PRIVATE-LICENSE', description: 'A local charity.',
  })
  assert.equal(org.status, 201)
  const statsPath = '/api/organizations/me/stats'
  assert.equal((await api.request(statsPath + '?period=all', 'GET', undefined, org.body.token)).status, 403)
  const organization = await db.organization.update({
    where: { userId: org.body.user.id }, data: { status: 'APPROVED' },
  })
  const person = await db.volunteer.findUniqueOrThrow({ where: { userId: volunteer.body.user.id } })
  // Saturday 23:00 UTC falls on Sunday in Jerusalem in both winter and summer.
  const saturday = new Date()
  saturday.setUTCDate(saturday.getUTCDate() - saturday.getUTCDay() - 1)
  saturday.setUTCHours(23, 0, 0, 0)
  const task = await db.task.create({ data: {
    ...location, title: 'Meal Delivery', description: 'Carry meals.', category: 'FOOD',
    extraInfo: 'Parking is free.', startsAt: saturday,
    endsAt: new Date(+saturday + 3_600_000), seats: 3, organizationId: organization.id,
  } })
  const analysis = () => api.request(statsPath + '/analysis?period=30d', 'POST', {}, org.body.token)
  const stats = () => api.request(statsPath + '?period=30d', 'GET', undefined, org.body.token)
  assert.equal((await analysis()).body.error.code, 'NOT_ENOUGH_DATA')

  const actualFetch = globalThis.fetch
  let reply: unknown = { answered: true, answer: 'Parking is free.' }
  let providerCalls = 0
  let providerRequest = ''
  t.mock.method(globalThis, 'fetch', async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
    if (!String(url).startsWith('https://generativelanguage.googleapis.com/')) return actualFetch(url, init)
    providerCalls++
    providerRequest = String(init?.body)
    if (reply === null) throw new Error('Provider offline')
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(reply) }] } }] })
  })
  const ask = () => api.request('/api/tasks/' + task.id + '/ask', 'POST', { question: 'Is parking free?' }, volunteer.body.token)
  assert.deepEqual((await ask()).body, { answered: true, answer: 'Parking is free.', contact: null })
  assert.match(providerRequest, /Parking is free/)
  assert.ok(!providerRequest.includes('PRIVATE-LICENSE'))
  assert.ok(!providerRequest.includes(email))
  const contact = { phone: account.phone, email }
  reply = { answered: false, answer: 'Ask the organization directly.' }
  assert.deepEqual((await ask()).body, { answered: false, answer: 'Ask the organization directly.', contact })
  reply = null
  const failed = await ask()
  assert.equal(failed.status, 503)
  assert.deepEqual(failed.body.error.details, { contact })
  await db.task.update({ where: { id: task.id }, data: { status: 'SUSPENDED' } })
  assert.equal((await ask()).status, 404)
  assert.equal(providerCalls, 3)
  await db.application.create({ data: {
    taskId: task.id, volunteerId: person.id, status: 'ACCEPTED', attendedAt: task.startsAt,
  } })
  const counts = (await stats()).body
  assert.equal(counts.tasks, 1)
  assert.equal(counts.byWeekday[0].applications, 1)
  assert.equal(counts.byHour[23].applications, 0)
  assert.equal(counts.accepted, 1)
  assert.equal(counts.attended, 1)
  assert.equal(counts.absent, 0)
  assert.equal(counts.totalHours, 1)
  assert.equal(counts.attendanceRate, 1)
  assert.equal((await analysis()).body.error.code, 'AI_UNAVAILABLE')
  reply = { summary: 'One volunteer attended.', recommendations: ['Plan ahead.', 'Repeat the task.', 'Track demand.'] }
  assert.deepEqual((await analysis()).body, reply)
  assert.ok(!providerRequest.includes(task.id))
  for (let i = 0; i < 3; i++) assert.equal((await analysis()).status, 200)
  assert.equal((await analysis()).body.error.code, 'RATE_LIMITED')
  reply = { answered: false, answer: 'Ask the organization directly.' }
  for (let i = 0; i < 7; i++) assert.equal((await ask()).status, 200)
  assert.equal((await ask()).body.error.code, 'RATE_LIMITED')
})
