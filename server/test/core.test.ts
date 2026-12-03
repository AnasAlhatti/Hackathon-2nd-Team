import assert from 'node:assert/strict'
import test from 'node:test'
import { startApi } from './harness.ts'
import { randomUUID } from 'node:crypto'
import { applicantListSchema, badgeListSchema, taskDetailSchema, volunteerProfileSchema } from '@volunteer-hours/shared'

test('two organizations cannot accept the same volunteer for overlapping tasks', async t => {
  const api = await startApi()
  t.after(api.close)
  const admin = await api.adminToken()
  const location = { address: 'Community Hall', lat: 31.8, lng: 35.2, placeId: null }
  const account = { name: 'Demo account', password: 'demo-password', phone: '12345678', location }
  const volunteer = (await api.request('/api/auth/register/volunteer', 'POST', {
    ...account, email: randomUUID() + '@example.test',
  })).body.token
  const starts = new Date()
  starts.setUTCDate(starts.getUTCDate() + 1)
  starts.setUTCHours(9, 0, 0, 0)
  const end = +starts + 7_200_000
  const entries = []
  for (let i = 0; i < 2; i++) {
    const org = (await api.request('/api/auth/register/organization', 'POST', {
      ...account, email: randomUUID() + '@example.test', description: 'Meals', licenseNumber: '12345',
    })).body.token
    const owner = (await api.request('/api/organizations/me', 'GET', undefined, org)).body.id
    assert.equal((await api.request('/api/admin/organizations/' + owner + '/approve', 'POST', {}, admin)).status, 200)
    const task = (await api.request('/api/tasks', 'POST', {title:'Meal delivery', description:'Deliver meals',
      location, startsAt: starts.toISOString(), endsAt: new Date(end).toISOString(), extraInfo:null,
      category:'FOOD', questions:[], seats:3},org)).body
    const applications = '/api/tasks/' + task.id + '/applications'
    const duplicates = await Promise.all([1, 2].map(() => api.request(applications, 'POST', {answers:[]}, volunteer)))
    assert.deepEqual(duplicates.map(r => r.status).sort(), [201,409])
    assert.equal(duplicates.find(r => r.status === 409)?.body.error.code,'ALREADY_APPLIED')
    const applicationId = duplicates.find(r => r.status === 201)!.body.id
    entries.push({org, taskId:task.id, path:'/api/applications/' + applicationId})
  }
  const results = await Promise.all(entries.map(e => api.request(e.path + '/accept', 'POST', {}, e.org)))
  assert.deepEqual(results.map(r => r.status).sort(), [200,409])
  assert.equal(results.find(r => r.status === 409)?.body.error.code, 'TIME_CONFLICT')
  const accepted = entries[results.findIndex(r => r.status === 200)]
  const code = (await api.request(accepted.path + '/qr', 'GET', undefined, volunteer)).body
  const scan = () => api.request('/api/tasks/' + accepted.taskId + '/attendance', 'POST', {shortCode:code.shortCode}, accepted.org)
  t.mock.timers.enable({apis:['Date'],now:end + 1})
  assert.equal((await scan()).body.error.code,'OUTSIDE_SCAN_WINDOW')
  t.mock.timers.reset()
  t.mock.timers.enable({apis:['Date'],now:end})
  assert.equal((await scan()).body.hours,2)
  assert.equal((await api.request('/api/volunteers/me','GET',undefined,volunteer)).body.stats.totalHours,2)
})

test('task mutations, volunteer profiles and attendance require a session', async (t) => {
  const api = await startApi()
  t.after(() => api.close())
  for (const [path, method] of [
    ['/api/tasks', 'POST'],
    ['/api/volunteers/me', 'GET'],
    ['/api/tasks/demo/applications', 'POST'],
    ['/api/applications/demo/qr', 'GET'],
    ['/api/tasks/demo/attendance', 'POST'],
    ['/api/volunteers/me/badges', 'GET'],
  ]) {
    const response = await api.request(path, method)
    assert.equal(response.status, 401, path)
    assert.equal(response.body.error.code, 'UNAUTHENTICATED')
  }
})

test('seat contention, QR attendance, badges and private task history through HTTP', async t => {
  const api = await startApi()
  t.after(() => api.close())
  const admin = await api.adminToken()
  const location = { address: 'Community Hall', lat: 31.8, lng: 35.2, placeId: null }
  async function register(role: 'organization' | 'volunteer') {
    const result = await api.request('/api/auth/register/' + role, 'POST', {
      email: randomUUID() + '@example.com', password: 'test-password', phone: '12345678',
      name: 'Local ' + role, location, description: 'Community garden', licenseNumber: 'GA-1234',
    })
    assert.equal(result.status, 201)
    return result.body.token as string
  }
  const org = await register('organization')
  const first = await register('volunteer')
  const second = await register('volunteer')
  const profile = await api.request('/api/organizations/me', 'GET', undefined, org)
  assert.equal((await api.request('/api/tasks', 'POST', {}, org)).body.error.code, 'ORGANIZATION_NOT_APPROVED')
  const approved = await api.request('/api/admin/organizations/' + profile.body.id + '/approve', 'POST', {}, admin)
  assert.equal(approved.status, 200, JSON.stringify(approved.body))

  const starts = new Date()
  starts.setUTCDate(starts.getUTCDate() + 1)
  starts.setUTCHours(10, 0, 0, 0)
  const input = { title: 'Community garden', description: 'Help plant vegetables', category: 'ENVIRONMENT',
    extraInfo: null, location, startsAt: starts.toISOString(), endsAt: new Date(+starts + 5_400_000).toISOString(),
    seats: 1, questions: [{ text: 'Available?', type: 'YES_NO', options: [], required: true }] }
  const created = await api.request('/api/tasks', 'POST', input, org)
  assert.equal(created.status, 201)
  const task = taskDetailSchema.parse(created.body)
  const visible = (await api.request('/api/tasks?category=ENVIRONMENT')).body.items
  assert.ok(visible.some((item: {id:string}) => item.id === task.id))
  const path = '/api/tasks/' + task.id
  const applications = path + '/applications'
  const answers = { answers: [{ questionId: task.questions[0].id, value: 'yes' }] }
  assert.equal((await api.request(applications, 'POST', { answers: [] }, first)).status, 400)
  const a = await api.request(applications, 'POST', answers, first)
  const b = await api.request(applications, 'POST', answers, second)
  assert.deepEqual([a.status, b.status], [201, 201])
  assert.equal((await api.request(path, 'PATCH', { title: 'New title' }, org)).body.error.code, 'FIELD_LOCKED')
  assert.equal((await api.request(path, 'DELETE', undefined, org)).body.error.code, 'TASK_HAS_APPLICATIONS')
  const appPaths = [a, b].map(app => '/api/applications/' + app.body.id)
  const raced = await Promise.all(appPaths.map(appPath => api.request(appPath + '/accept', 'POST', {}, org)))
  assert.deepEqual(raced.map(result => result.status).sort(), [200, 409])
  assert.equal(raced.find(result => result.status === 409)?.body.error.code, 'TASK_FULL')
  const winner = raced.findIndex(result => result.status === 200)
  const acceptedPath = appPaths[winner]
  const token = [first, second][winner]
  const other = [second, first][winner]
  assert.equal((await api.request(acceptedPath + '/qr', 'GET', undefined, other)).status, 404)
  const code = (await api.request(acceptedPath + '/qr', 'GET', undefined, token)).body
  assert.match(code.shortCode, /^[A-Z0-9]{6}$/)
  assert.equal((await api.request(path + '/attendance', 'POST', { qrToken: code.qrToken }, org)).body.error.code, 'OUTSIDE_SCAN_WINDOW')
  const applicants = applicantListSchema.parse((await api.request(applications, 'GET', undefined, org)).body)
  assert.equal(applicants.items.length, 2)

  const overlapping = await api.request('/api/tasks', 'POST', { ...input, questions: [] }, org)
  const overlapPath = '/api/tasks/' + overlapping.body.id
  const conflict = await api.request(overlapPath + '/applications', 'POST', { answers: [] }, token)
  const conflictPath = '/api/applications/' + conflict.body.id
  assert.equal((await api.request(conflictPath + '/accept', 'POST', {}, org)).body.error.code, 'TIME_CONFLICT')
  assert.equal((await api.request(conflictPath + '/withdraw', 'POST', {}, token)).body.status, 'WITHDRAWN')
  assert.equal((await api.request(overlapPath + '/applications', 'POST', { answers: [] }, token)).body.id, conflict.body.id)
  assert.equal((await api.request(overlapPath + '/cancel', 'POST', {}, org)).body.status, 'CANCELLED')
  assert.equal((await api.request(overlapPath)).status, 404)
  assert.equal((await api.request(overlapPath, 'GET', undefined, token)).body.myApplication.status, 'CANCELLED')

  t.mock.timers.enable({ apis: ['Date'], now: +starts - 30 * 60_000 })
  const scans = await Promise.all([ { qrToken: code.qrToken }, { shortCode: code.shortCode } ].map(
    body => api.request(path + '/attendance', 'POST', body, org),
  ))
  assert.equal(scans.find(result => result.status === 200)?.body.hours, 1.5)
  assert.equal(scans.find(result => result.status === 409)?.body.error.code, 'ALREADY_ATTENDED')
  const volunteer = volunteerProfileSchema.parse((await api.request('/api/volunteers/me', 'GET', undefined, token)).body)
  assert.deepEqual(volunteer.stats, { totalHours: 1.5, attendedCount: 1, absentCount: 0 })
  const badges = badgeListSchema.parse((await api.request('/api/volunteers/me/badges', 'GET', undefined, token)).body)
  assert.equal(badges.items.length, 5)
  assert.ok(badges.items.find(item => item.code === 'FIRST_STEP')?.awardedAt)
  assert.equal((await api.request('/api/volunteers/me/badges/FIRST_STEP/seen', 'POST', {}, token)).status, 204)
  t.mock.timers.setTime(+starts + 7_200_000)
  const history = await api.request('/api/volunteers/me/applications', 'GET', undefined, other)
  assert.equal(history.body.items[0].status, 'CANCELLED')
  assert.equal(history.body.items[0].absent, false)
})
