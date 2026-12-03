# Livo: API documentation

This file is the **contract between frontend and backend**. The same shapes are written as Zod schemas in `shared/src/` and imported from `@volunteer-hours/shared`.

**Change this file and `shared/` together, in the same commit, and tell the other side.**
Product behaviour and rules are in [scenario.md](scenario.md) (Arabic).

---

## 1. How to use it

**Frontend:** you can start before the backend is ready, using mock data of the same types:

```ts
import { taskListSchema, type TaskList } from '@volunteer-hours/shared'

const mock: TaskList = { items: [] } // TypeScript checks the shape
const real = taskListSchema.parse(await response.json())
```

**Backend:** validate input with the same schema, and throw errors with `HttpError`:

```ts
const input = applySchema.parse(req.body) // a failure becomes a 400 automatically
throw new HttpError(409, 'TASK_FULL', 'This task is full')
```

## 2. General rules

- All routes start with `/api`. Data is JSON, except file uploads.
- Identifiers (`id`) are strings.
- Dates are ISO 8601, e.g. `2026-12-05T13:00:00Z`. The frontend shows them in local time.
- Time zone used by the rules (same-day check, statistics weekdays and hours): `Asia/Jerusalem`.
- Lists always return `{ "items": [...] }`. There is no pagination.
- **Authentication:** header `Authorization: Bearer <token>`. The token is a JWT valid for 7 days; signing out means deleting it in the browser.
- Error and notification messages are in English.

### Access levels

| Level | Meaning |
|---|---|
| Public | No sign-in |
| Signed in | Any role |
| Volunteer | `VOLUNTEER` |
| Organization | `ORGANIZATION` in any status |
| Approved organization | Status is `APPROVED`, otherwise `403 ORGANIZATION_NOT_APPROVED` |
| Admin | `ADMIN` |

"Organization" always means the **owner** of the resource. Another organization's resource returns `404`.

### Error shape

```json
{ "error": { "code": "TASK_FULL", "message": "This task is full" } }
```

The frontend relies on `code`, not on the message text.

| Status | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid input; `details` holds the Zod issues |
| 400 | `BAD_REQUEST` | Malformed request |
| 401 | `UNAUTHENTICATED` | Token missing or expired |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password |
| 403 | `FORBIDDEN` | The role is not allowed |
| 403 | `ORGANIZATION_NOT_APPROVED` | The organization is not approved |
| 404 | `NOT_FOUND` | Does not exist, or is not yours |
| 404 | `INVALID_CODE` | QR token or short code does not belong to this task |
| 409 | `EMAIL_TAKEN` | Email already in use |
| 409 | `INVALID_STATE` | The action does not fit the current status |
| 409 | `TASK_NOT_OPEN` | The task has started, or is cancelled or suspended |
| 409 | `TASK_FULL` | No free seats |
| 409 | `TIME_CONFLICT` | The volunteer is accepted on a task at the same time |
| 409 | `ALREADY_APPLIED` | An active application exists |
| 409 | `APPLICATION_REJECTED` | Previously rejected for this task |
| 409 | `TASK_HAS_APPLICATIONS` | A task with applications cannot be deleted |
| 409 | `FIELD_LOCKED` | The field is locked after applications arrived |
| 409 | `SEATS_BELOW_ACCEPTED` | Seats fewer than accepted volunteers |
| 409 | `ALREADY_ATTENDED` | Attendance already recorded |
| 409 | `OUTSIDE_SCAN_WINDOW` | Outside the scanning time |
| 409 | `NOT_ENOUGH_DATA` | Not enough data to analyze |
| 413 | `FILE_TOO_LARGE` | Larger than 5MB |
| 415 | `UNSUPPORTED_FILE_TYPE` | Not JPG, PNG or PDF |
| 429 | `RATE_LIMITED` | Assistant limit exceeded |
| 503 | `AI_UNAVAILABLE` | The Claude API failed |
| 500 | `INTERNAL_ERROR` | Server error |

## 3. Enums

| Type | Values |
|---|---|
| `Role` | `ADMIN` `ORGANIZATION` `VOLUNTEER` |
| `OrganizationStatus` | `PENDING` `APPROVED` `REJECTED` `SUSPENDED` |
| `TaskStatus` | `PUBLISHED` `CANCELLED` `SUSPENDED` |
| `TaskCategory` | `FOOD` `EDUCATION` `HEALTH` `ENVIRONMENT` `ELDERLY` `OTHER` |
| `QuestionType` | `SHORT_TEXT` `YES_NO` `CHOICE` |
| `ApplicationStatus` | `PENDING` `ACCEPTED` `REJECTED` `WITHDRAWN` `CANCELLED` |
| `BadgeCode` | `FIRST_STEP` `COMMITTED_VOLUNTEER` `COMMUNITY_HERO` `BIG_HEART` `FRIEND_OF_MANY` |

Badge names and conditions are in the `BADGES` constant in `shared/src/badges.ts`.

## 4. Data shapes

`?` marks a field that is optional to send; `| null` means the value may be empty.

```ts
Location = { address: string, lat: number, lng: number, placeId: string | null }

SessionUser = {
  id, email, role: Role, name: string,
  organizationStatus: OrganizationStatus | null   // organizations only
}

VolunteerProfile = {
  id, name, email, phone,
  bio: string | null, skills: string[], photoUrl: string | null,
  location: Location,
  stats: { totalHours: number, attendedCount: number, absentCount: number },
  badges: { code: BadgeCode, awardedAt }[]
}

OrganizationSummary = { id, name, logoUrl: string | null }
OrganizationPublic  = OrganizationSummary & { description, websiteUrl: string | null }
Organization        = OrganizationPublic & {
  email, phone, location: Location, licenseNumber, hasLicenseFile: boolean,
  status: OrganizationStatus, statusReason: string | null, createdAt
}

Question = { id, text, type: QuestionType, options: string[], required: boolean }

TaskSummary = {
  id, title, category: TaskCategory, location: Location,
  startsAt, endsAt,
  seats: number, acceptedCount: number,        // "3 / 5 volunteers confirmed"
  status: TaskStatus, organization: OrganizationSummary
}
TaskDetail = TaskSummary & {
  description, extraInfo: string | null, statusReason: string | null,
  questions: Question[], hasApplications: boolean,
  organization: OrganizationPublic,
  myApplication: { id, status: ApplicationStatus } | null   // for a signed-in volunteer
}
OrganizationTask = TaskSummary & {
  pendingCount: number, hasApplications: boolean, statusReason: string | null
}

Application = {
  id, taskId, status: ApplicationStatus,
  rejectionReason: string | null, attendedAt: string | null,
  absent: boolean,                              // computed
  createdAt
}
Applicant = Application & {
  volunteer: VolunteerProfile,
  answers: { questionId, question: string, value: string }[],
  hasTimeConflict: boolean
}

Notification = {
  id, type: NotificationType, message: string,
  link: string | null, readAt: string | null, createdAt
}
```

---

## 5. Endpoints

### 5.1 Authentication (`auth`)

| Method and path | Access | Sends | Returns | Specific errors |
|---|---|---|---|---|
| `GET /api/health` | Public | | `{ status: "ok" }` | |
| `POST /api/auth/register/volunteer` | Public | `RegisterVolunteer` | `201` `{ token, user }` | `EMAIL_TAKEN` |
| `POST /api/auth/register/organization` | Public | `RegisterOrganization` | `201` `{ token, user }` | `EMAIL_TAKEN` |
| `POST /api/auth/login` | Public | `{ email, password }` | `{ token, user }` | `INVALID_CREDENTIALS` |
| `GET /api/auth/me` | Signed in | | `{ user: SessionUser }` | |

```ts
RegisterVolunteer    = { email, password /* 8-72 */, name, phone, location }
RegisterOrganization = { email, password, name, phone, location,
                         description, licenseNumber, websiteUrl? }
```

The license file and logo are uploaded **after registration** through the file endpoints. A new organization is `PENDING`, and the admin is notified.

### 5.2 Volunteer (`volunteers`, `badges`)

| Method and path | Access | Sends | Returns |
|---|---|---|---|
| `GET /api/volunteers/me` | Volunteer | | `VolunteerProfile` |
| `PATCH /api/volunteers/me` | Volunteer | `{ name?, phone?, bio?, skills?, location? }` | `VolunteerProfile` |
| `GET /api/volunteers/me/applications` | Volunteer | | `{ items: (Application & { task: TaskSummary })[] }` |
| `GET /api/volunteers/me/badges` | Volunteer | | `{ items: BadgeProgress[] }` |
| `POST /api/volunteers/me/badges/:code/seen` | Volunteer | | `204` |

```ts
BadgeProgress = { code, current: number, target: number,
                  awardedAt: string | null, seenAt: string | null }
```

- `badges` returns **all** five badges, earned or not.
- A badge with `awardedAt` set and `seenAt = null`: the frontend shows the congratulation, then calls `seen`.
- `skills`: up to 10.

### 5.3 Organization (`organizations`)

| Method and path | Access | Sends | Returns | Specific errors |
|---|---|---|---|---|
| `GET /api/organizations/me` | Organization | | `Organization` | |
| `PATCH /api/organizations/me` | Organization | `{ name?, phone?, location?, description?, licenseNumber?, websiteUrl? }` | `Organization` | `FIELD_LOCKED`, `INVALID_STATE` |
| `POST /api/organizations/me/resubmit` | Organization | | `Organization` | `INVALID_STATE` |
| `GET /api/organizations/me/tasks` | Approved organization | | `{ items: OrganizationTask[] }` | |

- `licenseNumber` is locked once approved (`FIELD_LOCKED`).
- A suspended organization cannot edit (`INVALID_STATE`).
- `resubmit` is only for a rejected organization, which goes back to `PENDING`.

### 5.4 Files

| Method and path | Access | Sends | Returns |
|---|---|---|---|
| `PUT /api/organizations/me/license` | Organization | file | `204` |
| `GET /api/organizations/:id/license` | Admin, or the organization itself | | `{ url }` |
| `PUT /api/organizations/me/logo` | Organization | file (JPG/PNG) | `{ url }` |
| `PUT /api/volunteers/me/photo` | Volunteer | file (JPG/PNG) | `{ url }` |

- Upload as `multipart/form-data`, field name `file`, 5MB limit.
- Returned links (`url`, `logoUrl`, `photoUrl`) are **temporary**; do not store them in the frontend.
- Errors: `FILE_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE`.

### 5.5 Tasks (`tasks`)

| Method and path | Access | Sends | Returns | Specific errors |
|---|---|---|---|---|
| `GET /api/tasks?category=` | Public | | `{ items: TaskSummary[] }` | |
| `GET /api/tasks/:id` | Public (token optional) | | `TaskDetail` | |
| `POST /api/tasks` | Approved organization | `CreateTask` | `201` `TaskDetail` | |
| `PATCH /api/tasks/:id` | Approved organization | any fields of `CreateTask` | `TaskDetail` | `FIELD_LOCKED`, `SEATS_BELOW_ACCEPTED`, `TASK_NOT_OPEN` |
| `DELETE /api/tasks/:id` | Approved organization | | `204` | `TASK_HAS_APPLICATIONS` |
| `POST /api/tasks/:id/cancel` | Approved organization | | `TaskDetail` | `TASK_NOT_OPEN` |

```ts
CreateTask = {
  title /* 3-120 */, description, category, extraInfo: string | null,
  location, startsAt, endsAt, seats /* 1-1000 */,
  questions: { text, type, options: string[], required: boolean }[]  // 0-5
}
```

- `GET /api/tasks`: `PUBLISHED` tasks of approved organizations that **have not started yet**.
- `GET /api/tasks/:id`: a cancelled or suspended task, or one of a non-approved organization, is visible only to its owner, the admin and its applicants; others get `404`.
- Validation: `endsAt` after `startsAt`, both on the same day, and `startsAt` in the future.
- `CHOICE` needs at least two options; other types send `options: []`.
- **After the first application** (even if later withdrawn) only `description`, `extraInfo` and `seats` can change; anything else is `FIELD_LOCKED`.
- Editing and cancelling are allowed only before the task starts.
- Cancelling turns pending and accepted applications into `CANCELLED` and sends notifications.

### 5.6 Applications (`applications`)

| Method and path | Access | Sends | Returns | Specific errors |
|---|---|---|---|---|
| `POST /api/tasks/:taskId/applications` | Volunteer | `{ answers: { questionId, value }[] }` | `201` `Application` | `TASK_NOT_OPEN`, `TASK_FULL`, `ALREADY_APPLIED`, `APPLICATION_REJECTED` |
| `GET /api/tasks/:taskId/applications` | Approved organization | | `{ items: Applicant[] }` | |
| `POST /api/applications/:id/accept` | Approved organization | | `Application` | `INVALID_STATE`, `TASK_NOT_OPEN`, `TASK_FULL`, `TIME_CONFLICT` |
| `POST /api/applications/:id/reject` | Approved organization | `{ reason? }` | `Application` | `INVALID_STATE`, `TASK_NOT_OPEN` |
| `POST /api/applications/:id/withdraw` | Volunteer | | `Application` | `INVALID_STATE`, `TASK_NOT_OPEN` |

- Answers: every required question needs one. `YES_NO` takes `"yes"` or `"no"`; `CHOICE` takes one of the options.
- Accept and reject work only on a `PENDING` application. Withdrawing works from `PENDING` or `ACCEPTED`, before the task starts.
- After `WITHDRAWN` or `CANCELLED` the volunteer can apply again (if the task is open); the same application is reused with new answers.
- **Accepting must run inside a transaction** so seats are never exceeded.
- A `PENDING` application on a task that has started is returned as `CANCELLED`.
- `absent` is `true` when the application is `ACCEPTED`, the task has ended and `attendedAt` is empty.

### 5.7 Attendance (`attendance`)

| Method and path | Access | Sends | Returns | Specific errors |
|---|---|---|---|---|
| `GET /api/applications/:id/qr` | Volunteer | | `{ qrToken, shortCode }` | `INVALID_STATE` |
| `POST /api/tasks/:taskId/attendance` | Approved organization | `{ qrToken }` **or** `{ shortCode }` | `AttendanceResult` | `INVALID_CODE`, `ALREADY_ATTENDED`, `OUTSIDE_SCAN_WINDOW` |

```ts
AttendanceResult = { applicationId, volunteer: { id, name, photoUrl },
                     attendedAt, hours: number }
```

- `qrToken` and `shortCode` are created on acceptance. The QR image contains only the `qrToken` text.
- `shortCode` is 6 uppercase letters and digits.
- Scanning is allowed from 30 minutes before the start until the task ends.
- `hours` is the full task duration in hours (an hour and a half = `1.5`).
- After recording: check and award badges, and send a notification.

### 5.8 Admin (`admin`)

| Method and path | Sends | Returns | Required status |
|---|---|---|---|
| `GET /api/admin/organizations?status=` | | `{ items: (Organization & { taskCount })[] }` | |
| `POST /api/admin/organizations/:id/approve` | | `Organization` | `PENDING` |
| `POST /api/admin/organizations/:id/reject` | `{ reason }` | `Organization` | `PENDING` |
| `POST /api/admin/organizations/:id/suspend` | `{ reason }` | `Organization` | `APPROVED` |
| `POST /api/admin/organizations/:id/reactivate` | | `Organization` | `SUSPENDED` |
| `GET /api/admin/tasks` | | `{ items: OrganizationTask[] }` | |
| `POST /api/admin/tasks/:id/suspend` | `{ reason }` | `OrganizationTask` | `PUBLISHED` |
| `POST /api/admin/tasks/:id/reactivate` | | `OrganizationTask` | `SUSPENDED` |

- All are admin only. A wrong status returns `INVALID_STATE`.
- Suspending an organization or task turns `PENDING` and `ACCEPTED` applications (without attendance, on tasks that have not ended) into `CANCELLED`, and sends notifications. Past attendance is not affected.

### 5.9 Notifications (`notifications`)

| Method and path | Access | Returns |
|---|---|---|
| `GET /api/notifications` | Signed in | `{ items: Notification[], unreadCount }` |
| `POST /api/notifications/:id/read` | Signed in | `204` |
| `POST /api/notifications/read-all` | Signed in | `204` |

The latest 50, newest first. The frontend refetches every 30 seconds.

| `type` | Recipient |
|---|---|
| `APPLICATION_RECEIVED`, `APPLICATION_WITHDRAWN` (an accepted volunteer withdrew) | Organization |
| `APPLICATION_ACCEPTED`, `APPLICATION_REJECTED`, `TASK_CANCELLED`, `ATTENDANCE_RECORDED`, `BADGE_AWARDED` | Volunteer |
| `TASK_SUSPENDED` | Organization, and the task's applicants |
| `ORGANIZATION_APPROVED`, `ORGANIZATION_REJECTED`, `ORGANIZATION_SUSPENDED` | Organization |
| `ORGANIZATION_PENDING` | Admin |

### 5.10 AI assistants (`ai`)

| Method and path | Access | Sends | Returns | Specific errors |
|---|---|---|---|---|
| `POST /api/tasks/:taskId/ask` | Volunteer | `{ question /* up to 500 */ }` | `AskResponse` | `RATE_LIMITED` (10/hour), `AI_UNAVAILABLE` |
| `GET /api/organizations/me/stats?period=30d\|all` | Approved organization | | `Stats` | |
| `POST /api/organizations/me/stats/analysis?period=30d\|all` | Approved organization | | `Analysis` | `NOT_ENOUGH_DATA`, `RATE_LIMITED` (5/hour), `AI_UNAVAILABLE` |

```ts
AskResponse = { answered: boolean, answer: string,
                contact: { phone, email } | null }   // set when answered = false

Stats = {
  period, tasks, applications, accepted, rejected,
  acceptanceRate: number | null,        // accepted / applications, 0 to 1
  attended, absent,
  attendanceRate: number | null,        // attended / (attended + absent)
  totalHours,
  byWeekday: { weekday /* 0 = Sunday */, applications }[],
  byHour: { hour /* 0-23 */, applications }[],
  taskBreakdown: { taskId, title, startsAt, seats,
                   applications, accepted, attended, absent }[]
}

Analysis = { summary: string, recommendations: string[] /* 3 */ }
```

- On `AI_UNAVAILABLE` from `ask`, `details = { contact: { phone, email } }`.
- The numbers (`Stats`) have their own endpoint, so they show even when Claude fails.
- `NOT_ENOUGH_DATA`: there are no applications in the period.
- Period `30d`: tasks that started in the last 30 days. Busiest weekdays and hours are based on task start time.

---

## 6. Where to start

| Backend folder (`server/src/modules/`) | Sections | Frontend folder (`client/src/features/`) |
|---|---|---|
| `auth` | 5.1 | `auth` |
| `volunteers`, `badges` | 5.2, 5.4 | `volunteer` |
| `organizations` | 5.3, 5.4 | `organization` |
| `tasks`, `applications`, `attendance` | 5.5 – 5.7 | `volunteer`, `organization` |
| `admin` | 5.8 | `admin` |
| `notifications` | 5.9 | `components` |
| `ai` | 5.10 | `volunteer`, `organization` |

**Build these first, because everything depends on them:**
1. Sign-in, and the middleware that checks token and role (`server/src/middleware/`).
2. A frontend request helper that adds the token and reads the error shape (`client/src/lib/api.ts`).
3. The first database migration.
