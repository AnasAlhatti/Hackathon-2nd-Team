# Shareable Volunteering Certificate: Implementation Plan

For one backend developer and one frontend developer. Give your coding agent this file plus `AGENTS.md` and your side's rules.

**Goal:** after verified attendance, a volunteer gets a certificate page with its own link that anyone can open to verify it, share it, or save it as PDF.

**Architecture:** a certificate is not stored. It is a read-only view of an application that has `attendedAt` set, and its ID is the application ID (a random UUID). One new public endpoint serves it; the client renders it. **No database change and no migration.**

## Decisions

| Topic | Decision |
|---|---|
| When it exists | As soon as attendance is recorded |
| Who can open it | Anyone with the link, without signing in |
| What it shows | Volunteer name, task title and category, organization name and logo, address, date, hours, verification time |
| What it never shows | Email, phone, photo, other tasks |
| Suspended organization or task later | The certificate stays valid; past attendance is kept |
| PDF | The browser's print dialog (`window.print()`), no new library |
| QR on the certificate | `qrcode.react`, containing the certificate page URL |
| Language | English, like the rest of the UI |

## Global constraints

- Follow `AGENTS.md`: your side only; `shared/` and `docs/api.md` change together.
- Work on branches `backend/certificates` and `frontend/certificates`; merge through pull requests.
- Before each commit: `npm run build` and `npm run lint` pass.

## Order

```
Task 1 (backend: contract)  → merge first
        ├── Task 2 (backend: endpoint)
        └── Task 3 (frontend: page)     both in parallel
Task 4 (together: check on the live site)
```

## Review focus

1. A link for an application without attendance, or a wrong ID: a friendly "certificate not found" page, no crash.
2. Long task and organization names, and Turkish or Arabic characters: they wrap, nothing overflows.
3. Phone screen: readable, no horizontal scrolling.
4. Printing: exactly one landscape page, without header, footer or buttons.
5. Opening the link signed out, on another device: works.

---

## Task 1: Contract (backend developer, about the first thing to do)

**Files:**
- Create: `shared/src/certificates.ts`
- Modify: `shared/src/index.ts` (add `export * from './certificates.ts'`), `docs/api.md`, `docs/scenario.md`

**Produces:**

```ts
// shared/src/certificates.ts
export const certificateSchema = z.object({
  id: idSchema,                       // the application ID
  volunteerName: z.string(),
  task: z.object({
    id: idSchema,
    title: z.string(),
    category: taskCategorySchema,
    address: z.string(),
    startsAt: dateTimeSchema,
    endsAt: dateTimeSchema,
  }),
  organization: organizationSummarySchema,   // { id, name, logoUrl }
  hours: z.number(),
  attendedAt: dateTimeSchema,
})
export type Certificate = z.infer<typeof certificateSchema>
```

- [ ] Add the file and the export.
- [ ] In `docs/api.md`, add section `5.11 Certificates`: `GET /api/certificates/:applicationId`, access **Public**, returns `Certificate`, error `404 NOT_FOUND` both for an unknown ID and for an application without attendance. Add the folder `certificates` to the table in section 6.
- [ ] In `docs/scenario.md`, add under section 10: after attendance the volunteer gets a certificate with a public link showing name, task, organization, date and hours only.
- [ ] `npm run build` passes. Commit, open a pull request, merge, and tell the frontend developer to pull.

## Task 2: Endpoint (backend developer)

**Files:**
- Create: `server/src/modules/certificates/service.ts`, `server/src/modules/certificates/routes.ts`, `server/test/certificates.test.ts`
- Modify: `server/src/app.ts` (mount `certificatesRouter` **above** `app.use('/api', notFound)`), `server/src/modules/attendance/service.ts`

**Interfaces:**
- Consumes: `certificateSchema`, `duration(task)` from `modules/tasks/service.ts`, `signedUrl(key)` from `lib/storage.ts`.
- Produces: `certificate(applicationId: string): Promise<Certificate>` and `certificatesRouter`.

- [ ] **Write the failing test** in `server/test/certificates.test.ts`, using `startApi()` from `./harness.ts` and the setup style of `core.test.ts` (register, approve, publish, apply, accept, then move the clock with `t.mock.timers` and record attendance). Test name: `a certificate exists only for recorded attendance and exposes no contact data`. Assertions:

```ts
const path = '/api/certificates/' + applicationId
// accepted, not yet attended
assert.equal((await api.request(path)).status, 404)
// after attendance, without any token
const result = await api.request(path)
assert.equal(result.status, 200)
const body = certificateSchema.parse(result.body)
assert.equal(body.id, applicationId)
assert.equal(body.hours, 2)                       // for a two hour task
assert.deepEqual(Object.keys(result.body).sort(),
  ['attendedAt', 'hours', 'id', 'organization', 'task', 'volunteerName'])
assert.ok(!JSON.stringify(result.body).includes(volunteerEmail))
assert.ok(!JSON.stringify(result.body).includes(volunteerPhone))
// unknown ID
assert.equal((await api.request('/api/certificates/unknown')).body.error.code, 'NOT_FOUND')
```

- [ ] Run `npm run test:local -w server -- test/certificates.test.ts`. Expected: fails with 404 after attendance.
- [ ] Implement the service: find the application with `{ id, attendedAt: { not: null } }`, select only the fields in the contract, throw `HttpError(404, 'NOT_FOUND', 'Certificate not found')` otherwise.
- [ ] Add the route `GET /certificates/:applicationId` with no authentication; parse the ID with `idSchema`.
- [ ] In `attendance/service.ts`, change the `link` of the `ATTENDANCE_RECORDED` notification to `'/certificates/' + app.id`.
- [ ] Run the test again, then `npm run test:local -w server`. Expected: all pass.
- [ ] Commit, open a pull request.

## Task 3: Certificate page (frontend developer)

Can start right after Task 1 is merged, using mock data until Task 2 is live.

**Files:**
- Create: `client/src/features/volunteer/CertificatePage.tsx`
- Modify: `client/src/lib/endpoints.ts`, `client/src/lib/queries.ts`, `client/src/App.tsx`, `client/src/features/volunteer/MyApplicationsPage.tsx`, `client/src/features/volunteer/QrPage.tsx`, `client/src/mocks/server.ts`, `client/src/index.css`

**Produces:**
- `certificateApi.get(id: string)` in `endpoints.ts`: `request('/certificates/' + id, { schema: certificateSchema })`
- `qk.certificate(id)` and `useCertificate(id: string)` in `queries.ts`
- Route `certificates/:id` inside the `PublicLayout` group in `App.tsx`, above the `*` route

- [ ] Add the endpoint, query and route.
- [ ] Add the mock handler `on('GET', '/certificates/:id', ...)` in `mocks/server.ts`, returning 404 `NOT_FOUND` when the application has no `attendedAt`.
- [ ] Build `CertificatePage`: a landscape card with the LIVO logo, "Certificate of Volunteering", the volunteer's name large, task title, organization name and logo, address, date, "N verified hours", "Attendance verified on <date>", the certificate ID, and a QR of `window.location.href` with the caption "Scan to verify".
- [ ] States: loading skeleton; on `NOT_FOUND` show "This certificate doesn't exist" with a link to `/explore`; other errors use `ErrorState`.
- [ ] Buttons: **Share** (`navigator.share`, falling back to copying the link with a toast) and **Save as PDF** (`window.print()`).
- [ ] Print styles in `index.css`: `@page { size: A4 landscape; margin: 0 }`, hide the layout header, footer and buttons, keep background colors (`print-color-adjust: exact`).
- [ ] Entry points: a **Certificate** button on rows with `attendedAt` in `MyApplicationsPage` (the row already has the application ID `a.id`), and on the attended state of `QrPage`.
- [ ] Check by hand: the five points under "Review focus".
- [ ] `npm run build` and `npm run lint` pass. Commit, open a pull request.

## Task 4: Check together after merging

- [ ] On the live site: sign in as an organization, record a volunteer's attendance, open the volunteer's notification, and land on the certificate.
- [ ] Open the same link in a private window on a phone: it loads without signing in.
- [ ] Save as PDF gives one clean page.

Demo data: after `npm run seed:demo -w server -- --reset` (project lead only, the database is shared), `layla@demo.livo.test` already has attended tasks, so she has certificates immediately.
