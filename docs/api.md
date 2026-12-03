# Livo: توثيق الـ API

هذا الملف هو **الاتفاق بين الفرونت والباك**. نفس الأشكال مكتوبة بـ Zod في `shared/src/` وتُستورد من `@volunteer-hours/shared`.

**أي تغيير يتم في هذا الملف وفي `shared/` معًا، بنفس الـ commit، ويُبلَّغ الطرف الآخر.**
سلوك المنصة وقواعدها في [scenario.md](scenario.md).

---

## 1. كيف تستعمله

**الفرونت:** تستطيع البدء قبل جاهزية الباك ببيانات وهمية من نفس الأنواع:

```ts
import { taskListSchema, type TaskList } from '@volunteer-hours/shared'

const mock: TaskList = { items: [] } // TypeScript يتأكد أن الشكل صحيح
const real = taskListSchema.parse(await response.json())
```

**الباك:** تفحص المدخلات بنفس الـ schema، وترمي الأخطاء بـ `HttpError`:

```ts
const input = applySchema.parse(req.body) // الخطأ يتحول تلقائيًا إلى 400
throw new HttpError(409, 'TASK_FULL', 'This task is full')
```

## 2. قواعد عامة

- كل الروابط تبدأ بـ `/api`، والبيانات JSON (ما عدا رفع الملفات).
- المعرّفات (`id`) نصوص.
- التواريخ ISO 8601، مثل `2026-12-05T13:00:00Z`. الفرونت يعرضها بالتوقيت المحلي.
- المنطقة الزمنية للقواعد (نفس اليوم، أيام وساعات الإحصائيات): `Asia/Jerusalem`.
- القوائم ترجع دائمًا `{ "items": [...] }`، ولا يوجد تقسيم صفحات.
- **الدخول:** الترويسة `Authorization: Bearer <token>`. التوكن JWT صالح 7 أيام، والخروج بحذفه من المتصفح.
- رسائل الأخطاء والإشعارات بالإنجليزية.

### رموز الصلاحية

| الرمز | المعنى |
|---|---|
| عام | بدون دخول |
| مسجّل | أي دور |
| متطوع | `VOLUNTEER` |
| جمعية | `ORGANIZATION` بأي حالة |
| جمعية معتمدة | حالتها `APPROVED`، وإلا `403 ORGANIZATION_NOT_APPROVED` |
| أدمن | `ADMIN` |

"جمعية" تعني دائمًا **صاحبة المورد** نفسه. مورد جمعية أخرى يرجع `404`.

### شكل الخطأ

```json
{ "error": { "code": "TASK_FULL", "message": "This task is full" } }
```

الفرونت يعتمد على `code` وليس على نص الرسالة.

| الحالة | `code` | متى |
|---|---|---|
| 400 | `VALIDATION_ERROR` | مدخلات غير صحيحة، و `details` فيها مشاكل Zod |
| 400 | `BAD_REQUEST` | طلب تالف |
| 401 | `UNAUTHENTICATED` | لا توكن أو منتهي |
| 401 | `INVALID_CREDENTIALS` | إيميل أو كلمة مرور خطأ |
| 403 | `FORBIDDEN` | الدور لا يسمح |
| 403 | `ORGANIZATION_NOT_APPROVED` | الجمعية غير معتمدة |
| 404 | `NOT_FOUND` | غير موجود أو ليس لك |
| 404 | `INVALID_CODE` | رمز QR أو كود لا يخص هذه المهمة |
| 409 | `EMAIL_TAKEN` | الإيميل مستعمل |
| 409 | `INVALID_STATE` | العملية لا تناسب الحالة الحالية |
| 409 | `TASK_NOT_OPEN` | المهمة بدأت أو ملغاة أو موقوفة |
| 409 | `TASK_FULL` | المقاعد ممتلئة |
| 409 | `TIME_CONFLICT` | المتطوع مقبول في مهمة بنفس الوقت |
| 409 | `ALREADY_APPLIED` | له طلب قائم |
| 409 | `APPLICATION_REJECTED` | رُفض سابقًا على هذه المهمة |
| 409 | `TASK_HAS_APPLICATIONS` | لا تُحذف مهمة لها طلبات |
| 409 | `FIELD_LOCKED` | حقل مقفل بعد وصول طلبات |
| 409 | `SEATS_BELOW_ACCEPTED` | المقاعد أقل من المقبولين |
| 409 | `ALREADY_ATTENDED` | الحضور مسجّل من قبل |
| 409 | `OUTSIDE_SCAN_WINDOW` | خارج وقت المسح |
| 409 | `NOT_ENOUGH_DATA` | لا بيانات كافية للتحليل |
| 413 | `FILE_TOO_LARGE` | أكبر من 5MB |
| 415 | `UNSUPPORTED_FILE_TYPE` | ليس JPG أو PNG أو PDF |
| 429 | `RATE_LIMITED` | تجاوز حد المساعد |
| 503 | `AI_UNAVAILABLE` | تعطل Claude API |
| 500 | `INTERNAL_ERROR` | خطأ في السيرفر |

## 3. القيم الثابتة

| النوع | القيم |
|---|---|
| `Role` | `ADMIN` `ORGANIZATION` `VOLUNTEER` |
| `OrganizationStatus` | `PENDING` `APPROVED` `REJECTED` `SUSPENDED` |
| `TaskStatus` | `PUBLISHED` `CANCELLED` `SUSPENDED` |
| `TaskCategory` | `FOOD` `EDUCATION` `HEALTH` `ENVIRONMENT` `ELDERLY` `OTHER` |
| `QuestionType` | `SHORT_TEXT` `YES_NO` `CHOICE` |
| `ApplicationStatus` | `PENDING` `ACCEPTED` `REJECTED` `WITHDRAWN` `CANCELLED` |
| `BadgeCode` | `FIRST_STEP` `COMMITTED_VOLUNTEER` `COMMUNITY_HERO` `BIG_HEART` `FRIEND_OF_MANY` |

أسماء الشارات وشروطها في الثابت `BADGES` داخل `shared/src/badges.ts`.

## 4. أشكال البيانات

`?` تعني حقلًا اختياريًا في الإرسال، و `| null` تعني أن القيمة قد تكون فارغة.

```ts
Location = { address: string, lat: number, lng: number, placeId: string | null }

SessionUser = {
  id, email, role: Role, name: string,
  organizationStatus: OrganizationStatus | null   // للجمعيات فقط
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
  myApplication: { id, status: ApplicationStatus } | null   // للمتطوع المسجّل
}
OrganizationTask = TaskSummary & {
  pendingCount: number, hasApplications: boolean, statusReason: string | null
}

Application = {
  id, taskId, status: ApplicationStatus,
  rejectionReason: string | null, attendedAt: string | null,
  absent: boolean,                              // محسوبة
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

## 5. الروابط

### 5.1 الدخول (`auth`)

| الطريقة والرابط | الصلاحية | يرسل | يرجع | أخطاء خاصة |
|---|---|---|---|---|
| `GET /api/health` | عام | | `{ status: "ok" }` | |
| `POST /api/auth/register/volunteer` | عام | `RegisterVolunteer` | `201` `{ token, user }` | `EMAIL_TAKEN` |
| `POST /api/auth/register/organization` | عام | `RegisterOrganization` | `201` `{ token, user }` | `EMAIL_TAKEN` |
| `POST /api/auth/login` | عام | `{ email, password }` | `{ token, user }` | `INVALID_CREDENTIALS` |
| `GET /api/auth/me` | مسجّل | | `{ user: SessionUser }` | |

```ts
RegisterVolunteer    = { email, password /* 8-72 */, name, phone, location }
RegisterOrganization = { email, password, name, phone, location,
                         description, licenseNumber, websiteUrl? }
```

ملف الترخيص والشعار يُرفعان **بعد التسجيل** من روابط الملفات. الجمعية الجديدة `PENDING`، ويصل إشعار للأدمن.

### 5.2 المتطوع (`volunteers`, `badges`)

| الطريقة والرابط | الصلاحية | يرسل | يرجع |
|---|---|---|---|
| `GET /api/volunteers/me` | متطوع | | `VolunteerProfile` |
| `PATCH /api/volunteers/me` | متطوع | `{ name?, phone?, bio?, skills?, location? }` | `VolunteerProfile` |
| `GET /api/volunteers/me/applications` | متطوع | | `{ items: (Application & { task: TaskSummary })[] }` |
| `GET /api/volunteers/me/badges` | متطوع | | `{ items: BadgeProgress[] }` |
| `POST /api/volunteers/me/badges/:code/seen` | متطوع | | `204` |

```ts
BadgeProgress = { code, current: number, target: number,
                  awardedAt: string | null, seenAt: string | null }
```

- `badges` ترجع **كل** الشارات الخمس، المكتسبة وغيرها.
- شارة لها `awardedAt` و `seenAt = null`: يعرض الفرونت التهنئة ثم ينادي `seen`.
- `skills` حتى 10.

### 5.3 الجمعية (`organizations`)

| الطريقة والرابط | الصلاحية | يرسل | يرجع | أخطاء خاصة |
|---|---|---|---|---|
| `GET /api/organizations/me` | جمعية | | `Organization` | |
| `PATCH /api/organizations/me` | جمعية | `{ name?, phone?, location?, description?, licenseNumber?, websiteUrl? }` | `Organization` | `FIELD_LOCKED`, `INVALID_STATE` |
| `POST /api/organizations/me/resubmit` | جمعية | | `Organization` | `INVALID_STATE` |
| `GET /api/organizations/me/tasks` | جمعية معتمدة | | `{ items: OrganizationTask[] }` | |

- `licenseNumber` يُقفل بعد الاعتماد (`FIELD_LOCKED`).
- الموقوفة لا تعدّل (`INVALID_STATE`).
- `resubmit` للمرفوضة فقط، فتعود `PENDING`.

### 5.4 الملفات

| الطريقة والرابط | الصلاحية | يرسل | يرجع |
|---|---|---|---|
| `PUT /api/organizations/me/license` | جمعية | ملف | `204` |
| `GET /api/organizations/:id/license` | أدمن، أو الجمعية نفسها | | `{ url }` |
| `PUT /api/organizations/me/logo` | جمعية | ملف (JPG/PNG) | `{ url }` |
| `PUT /api/volunteers/me/photo` | متطوع | ملف (JPG/PNG) | `{ url }` |

- الرفع `multipart/form-data` باسم الحقل `file`، وحد 5MB.
- الروابط الراجعة (`url`, `logoUrl`, `photoUrl`) **مؤقتة**، فلا تُخزَّن في الفرونت.
- أخطاء: `FILE_TOO_LARGE`, `UNSUPPORTED_FILE_TYPE`.

### 5.5 المهام (`tasks`)

| الطريقة والرابط | الصلاحية | يرسل | يرجع | أخطاء خاصة |
|---|---|---|---|---|
| `GET /api/tasks?category=` | عام | | `{ items: TaskSummary[] }` | |
| `GET /api/tasks/:id` | عام (التوكن اختياري) | | `TaskDetail` | |
| `POST /api/tasks` | جمعية معتمدة | `CreateTask` | `201` `TaskDetail` | |
| `PATCH /api/tasks/:id` | جمعية معتمدة | أي حقول من `CreateTask` | `TaskDetail` | `FIELD_LOCKED`, `SEATS_BELOW_ACCEPTED`, `TASK_NOT_OPEN` |
| `DELETE /api/tasks/:id` | جمعية معتمدة | | `204` | `TASK_HAS_APPLICATIONS` |
| `POST /api/tasks/:id/cancel` | جمعية معتمدة | | `TaskDetail` | `TASK_NOT_OPEN` |

```ts
CreateTask = {
  title /* 3-120 */, description, category, extraInfo: string | null,
  location, startsAt, endsAt, seats /* 1-1000 */,
  questions: { text, type, options: string[], required: boolean }[]  // 0-5
}
```

- `GET /api/tasks`: المهام `PUBLISHED` من جمعيات معتمدة **ولم تبدأ بعد**.
- `GET /api/tasks/:id`: المهمة الملغاة أو الموقوفة أو لجمعية غير معتمدة تظهر فقط لصاحبتها والأدمن ومن قدّم عليها، وللبقية `404`.
- الفحص: `endsAt` بعد `startsAt`، وفي نفس اليوم، و `startsAt` في المستقبل.
- `CHOICE` يحتاج خيارين على الأقل، وباقي الأنواع `options: []`.
- **بعد أول طلب** (حتى لو انسحب صاحبه) يُسمح فقط بـ `description` و `extraInfo` و `seats`، والباقي `FIELD_LOCKED`.
- التعديل والإلغاء قبل بداية المهمة فقط.
- الإلغاء يحوّل الطلبات المنتظرة والمقبولة إلى `CANCELLED` ويرسل إشعارات.

### 5.6 الطلبات (`applications`)

| الطريقة والرابط | الصلاحية | يرسل | يرجع | أخطاء خاصة |
|---|---|---|---|---|
| `POST /api/tasks/:taskId/applications` | متطوع | `{ answers: { questionId, value }[] }` | `201` `Application` | `TASK_NOT_OPEN`, `TASK_FULL`, `ALREADY_APPLIED`, `APPLICATION_REJECTED` |
| `GET /api/tasks/:taskId/applications` | جمعية معتمدة | | `{ items: Applicant[] }` | |
| `POST /api/applications/:id/accept` | جمعية معتمدة | | `Application` | `INVALID_STATE`, `TASK_NOT_OPEN`, `TASK_FULL`, `TIME_CONFLICT` |
| `POST /api/applications/:id/reject` | جمعية معتمدة | `{ reason? }` | `Application` | `INVALID_STATE`, `TASK_NOT_OPEN` |
| `POST /api/applications/:id/withdraw` | متطوع | | `Application` | `INVALID_STATE`, `TASK_NOT_OPEN` |

- الإجابات: كل سؤال إجباري له جواب. `YES_NO` قيمته `"yes"` أو `"no"`، و `CHOICE` قيمته أحد الخيارات.
- القبول والرفض للطلب `PENDING` فقط. الانسحاب من `PENDING` أو `ACCEPTED` قبل بداية المهمة.
- بعد `WITHDRAWN` أو `CANCELLED` يستطيع التقديم من جديد (إن كانت المهمة مفتوحة)، ويُعاد استعمال نفس الطلب بأجوبة جديدة.
- **القبول يجب أن يكون داخل transaction** حتى لا يتجاوز العدد.
- الطلب `PENDING` لمهمة بدأت يرجع `CANCELLED`.
- `absent` تكون `true` إذا كان الطلب `ACCEPTED` وانتهت المهمة و `attendedAt` فارغ.

### 5.7 الحضور (`attendance`)

| الطريقة والرابط | الصلاحية | يرسل | يرجع | أخطاء خاصة |
|---|---|---|---|---|
| `GET /api/applications/:id/qr` | متطوع | | `{ qrToken, shortCode }` | `INVALID_STATE` |
| `POST /api/tasks/:taskId/attendance` | جمعية معتمدة | `{ qrToken }` **أو** `{ shortCode }` | `AttendanceResult` | `INVALID_CODE`, `ALREADY_ATTENDED`, `OUTSIDE_SCAN_WINDOW` |

```ts
AttendanceResult = { applicationId, volunteer: { id, name, photoUrl },
                     attendedAt, hours: number }
```

- `qrToken` و `shortCode` يُنشآن عند القبول. رمز QR يحتوي نص `qrToken` فقط.
- `shortCode` من 6 حروف وأرقام كبيرة.
- المسح من 30 دقيقة قبل البداية حتى نهاية المهمة.
- `hours` = مدة المهمة كاملة بالساعات (ساعة ونصف = `1.5`).
- بعد التسجيل: تُفحص الشارات وتُمنح، ويُرسل إشعار.

### 5.8 الأدمن (`admin`)

| الطريقة والرابط | يرسل | يرجع | الحالة المطلوبة |
|---|---|---|---|
| `GET /api/admin/organizations?status=` | | `{ items: (Organization & { taskCount })[] }` | |
| `POST /api/admin/organizations/:id/approve` | | `Organization` | `PENDING` |
| `POST /api/admin/organizations/:id/reject` | `{ reason }` | `Organization` | `PENDING` |
| `POST /api/admin/organizations/:id/suspend` | `{ reason }` | `Organization` | `APPROVED` |
| `POST /api/admin/organizations/:id/reactivate` | | `Organization` | `SUSPENDED` |
| `GET /api/admin/tasks` | | `{ items: OrganizationTask[] }` | |
| `POST /api/admin/tasks/:id/suspend` | `{ reason }` | `OrganizationTask` | `PUBLISHED` |
| `POST /api/admin/tasks/:id/reactivate` | | `OrganizationTask` | `SUSPENDED` |

- كلها للأدمن فقط. الحالة الخطأ ترجع `INVALID_STATE`.
- إيقاف جمعية أو مهمة يحوّل الطلبات `PENDING` و `ACCEPTED` (بلا حضور، لمهام لم تنتهِ) إلى `CANCELLED`، ويرسل إشعارات. الحضور السابق لا يتأثر.

### 5.9 الإشعارات (`notifications`)

| الطريقة والرابط | الصلاحية | يرجع |
|---|---|---|
| `GET /api/notifications` | مسجّل | `{ items: Notification[], unreadCount }` |
| `POST /api/notifications/:id/read` | مسجّل | `204` |
| `POST /api/notifications/read-all` | مسجّل | `204` |

آخر 50، الأحدث أولًا. الفرونت يعيد الطلب كل 30 ثانية.

| `type` | المستلم |
|---|---|
| `APPLICATION_RECEIVED`, `APPLICATION_WITHDRAWN` (انسحاب مقبول) | الجمعية |
| `APPLICATION_ACCEPTED`, `APPLICATION_REJECTED`, `TASK_CANCELLED`, `ATTENDANCE_RECORDED`, `BADGE_AWARDED` | المتطوع |
| `TASK_SUSPENDED` | الجمعية، ومن قدّم على المهمة |
| `ORGANIZATION_APPROVED`, `ORGANIZATION_REJECTED`, `ORGANIZATION_SUSPENDED` | الجمعية |
| `ORGANIZATION_PENDING` | الأدمن |

### 5.10 المساعدان الذكيان (`ai`)

| الطريقة والرابط | الصلاحية | يرسل | يرجع | أخطاء خاصة |
|---|---|---|---|---|
| `POST /api/tasks/:taskId/ask` | متطوع | `{ question /* حتى 500 */ }` | `AskResponse` | `RATE_LIMITED` (10/ساعة), `AI_UNAVAILABLE` |
| `GET /api/organizations/me/stats?period=30d\|all` | جمعية معتمدة | | `Stats` | |
| `POST /api/organizations/me/stats/analysis?period=30d\|all` | جمعية معتمدة | | `Analysis` | `NOT_ENOUGH_DATA`, `RATE_LIMITED` (5/ساعة), `AI_UNAVAILABLE` |

```ts
AskResponse = { answered: boolean, answer: string,
                contact: { phone, email } | null }   // عندما answered = false

Stats = {
  period, tasks, applications, accepted, rejected,
  acceptanceRate: number | null,        // accepted / applications، من 0 إلى 1
  attended, absent,
  attendanceRate: number | null,        // attended / (attended + absent)
  totalHours,
  byWeekday: { weekday /* 0 = الأحد */, applications }[],
  byHour: { hour /* 0-23 */, applications }[],
  taskBreakdown: { taskId, title, startsAt, seats,
                   applications, accepted, attended, absent }[]
}

Analysis = { summary: string, recommendations: string[] /* 3 */ }
```

- عند `AI_UNAVAILABLE` في `ask` يكون `details = { contact: { phone, email } }`.
- الأرقام (`Stats`) رابط منفصل، فتظهر حتى لو تعطل Claude.
- `NOT_ENOUGH_DATA`: لا يوجد أي طلب في الفترة.
- الفترة `30d`: المهام التي بدأت خلال آخر 30 يومًا. أيام وساعات الإقبال حسب وقت بداية المهمة.

---

## 6. من أين تبدأ

| مجلد الباك (`server/src/modules/`) | الأقسام | مجلد الفرونت (`client/src/features/`) |
|---|---|---|
| `auth` | 5.1 | `auth` |
| `volunteers`, `badges` | 5.2، 5.4 | `volunteer` |
| `organizations` | 5.3، 5.4 | `organization` |
| `tasks`, `applications`, `attendance` | 5.5 – 5.7 | `volunteer`, `organization` |
| `admin` | 5.8 | `admin` |
| `notifications` | 5.9 | `components` |
| `ai` | 5.10 | `volunteer`, `organization` |

**ابنوا هذا أولًا، لأن الكل يعتمد عليه:**
1. تسجيل الدخول و middleware فحص التوكن والدور (`server/src/middleware/`).
2. دالة طلبات في الفرونت تضيف التوكن وتقرأ شكل الخطأ (`client/src/lib/api.ts`).
3. أول migration للقاعدة.
