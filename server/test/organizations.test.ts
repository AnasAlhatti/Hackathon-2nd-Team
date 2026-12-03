import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { test } from 'node:test'
import { startApi } from './harness.ts'

test('organization approval, private files, notifications and status transitions', async t => {
  const api = await startApi()
  t.after(() => api.close())
  const storage = createServer((req, res) => { req.resume(); res.writeHead(200); res.end() })
  storage.listen(0, '127.0.0.1')
  await once(storage, 'listening')
  t.after(() => storage.close())
  const address = storage.address()
  assert.ok(address && typeof address === 'object')
  for (const [key, value] of Object.entries({
    AWS_ENDPOINT_URL_S3: 'http://127.0.0.1:' + address.port,
    AWS_ACCESS_KEY_ID: 'test', AWS_SECRET_ACCESS_KEY: 'test',
    AWS_REGION: 'eu-central-1', STORAGE_BUCKET: 'test-files',
  })) {
    const prior = process.env[key]
    process.env[key] = value
    t.after(() => { if (prior === undefined) delete process.env[key]; else process.env[key] = prior })
  }
  const input = { email: 'org@example.com', password: 'password1', name: 'Local Org',
    phone: '12345678', description: 'Food network', licenseNumber: '555',
    location: { address: 'City Hall', lat: 0, lng: 0, placeId: null } }
  async function register(email: string) {
    const result = await api.request('/api/auth/register/organization', 'POST', { ...input, email })
    assert.equal(result.status, 201)
    return result.body.token
  }
  const admin = await api.adminToken()
  const token = await register(input.email)
  const other = await register('other@example.com')
  const profile = await api.request('/api/organizations/me', 'GET', undefined, token)
  assert.equal(profile.body.hasLicenseFile, false)
  assert.equal(profile.body.email, input.email)
  const id = profile.body.id
  const org = '/api/admin/organizations/' + id
  const license = '/api/organizations/' + id + '/license'
  const upload = async (file: Blob, path = 'license') => {
    const form = new FormData()
    form.set('file', file, 'attachment')
    return fetch(api.baseUrl + '/api/organizations/me/' + path, {
      method: 'PUT', headers: { Authorization: 'Bearer ' + token }, body: form,
    })
  }
  const pdf = new Blob(['%PDF-1.4\n'], { type: 'application/pdf' })
  const oversized = await upload(new Blob([new Uint8Array(5 * 1024 * 1024 + 1)], { type: 'application/pdf' }))
  assert.equal(oversized.status, 413)
  assert.equal((await upload(pdf, 'logo')).status, 415)
  assert.equal((await upload(new Blob(['fake'], { type: 'image/jpeg' }), 'logo')).status, 415)
  assert.equal((await upload(pdf)).status, 204)
  assert.equal((await api.request(license, 'GET', undefined, other)).status, 404)
  const file = await api.request(license, 'GET', undefined, admin)
  assert.ok(new URL(file.body.url).searchParams.has('X-Amz-Signature'))
  assert.equal((await api.request(org + '/reject', 'POST', {reason:'Missing details'}, admin)).body.status, 'REJECTED')
  assert.equal((await api.request('/api/organizations/me/resubmit', 'POST', {}, token)).body.status, 'PENDING')
  assert.equal((await api.request(org + '/approve', 'POST', {}, admin)).body.status, 'APPROVED')
  const result = await api.request('/api/organizations/me', 'PATCH', { licenseNumber:'new' }, token)
  assert.equal(result.body.error.code, 'FIELD_LOCKED')
  assert.equal((await api.request(org + '/suspend', 'POST', { reason:'Review' }, admin)).body.status, 'SUSPENDED')
  assert.equal((await api.request('/api/organizations/me', 'PATCH', {name:'Edit'}, token)).body.error.code, 'INVALID_STATE')
  assert.equal((await api.request(org + '/reactivate', 'POST', {}, admin)).body.status, 'APPROVED')
  const list = await api.request('/api/notifications', 'GET', undefined, token)
  assert.ok(list.body.unreadCount >= 3)
  const read = '/api/notifications/' + list.body.items[0].id + '/read'
  assert.equal((await api.request(read, 'POST', {}, other)).status, 404)
  assert.equal((await api.request(read, 'POST', {}, token)).status, 204)
  assert.equal((await api.request('/api/notifications/read-all', 'POST', {}, token)).status, 204)
  assert.equal((await api.request('/api/notifications', 'GET', undefined, token)).body.unreadCount, 0)
})
