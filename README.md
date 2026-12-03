# Livo

Livo helps volunteers find local tasks, apply for a spot, and record their hours. Organizations publish tasks and check volunteers in with a QR code. Administrators review organizations and moderate listings.

## What you can do

| Role | Features |
| --- | --- |
| Volunteer | Browse tasks on a map, ask questions about a task, apply, track applications, show a check-in QR code, and view hours and badges. |
| Organization | Register and submit a license, publish tasks after approval, review applicants, record attendance, and view insights. |
| Administrator | Review organization registrations, approve or reject organizations, and suspend or reactivate organizations and tasks. |

## Architecture

```mermaid
flowchart LR
    Browser[React frontend] -->|Real mode /api| API[Express API]
    Browser -->|Mock mode| Demo[In-browser demo]
    Browser --> Maps[Google Maps and Places]
    API -->|Prisma| DB[Neon PostgreSQL]
    API --> Storage[Private object storage]
    API --> Gemini[Gemini API]
    Schemas[Shared Zod schemas] -.-> Browser
    Schemas -.-> API
```

- **Frontend.** React, TypeScript, Vite, React Router, Tailwind CSS, and TanStack Query. The request helper attaches the session token and validates API responses with shared schemas. The map uses Google Maps when configured and plots task coordinates on a schematic map otherwise.
- **Backend.** Express routes validate requests and call feature services. Services enforce roles, ownership, organization approval, and scheduling rules. Account passwords are hashed with bcrypt and sessions use signed JWTs. Transactions protect seat limits, overlapping acceptances, and duplicate check-ins.
- **Data.** PostgreSQL stores accounts, tasks, applications, attendance timestamps, badges, and notifications. Hours and available seats are derived from the records. Prisma manages the schema and migrations. Private uploads use S3-compatible storage and temporary signed URLs.

| Path | Contents |
| --- | --- |
| `client/` | Role-based screens, API client, maps, QR tools, and browser demo data. |
| `server/src/modules/` | Express routes and services for auth, admin, organizations, volunteers, tasks, applications, attendance, badges, notifications, and AI. |
| `server/prisma/` | PostgreSQL schema and versioned migrations. |
| `server/test/` | HTTP integration tests and a frontend proxy smoke test. |
| `shared/` | Zod schemas and TypeScript types published to the workspaces as `@volunteer-hours/shared`. |
| `docs/` | Product scenario and API contract. |

## Quick start

Use **Node.js 24** and npm. Run these commands from the repository root on `main`, which includes both workspaces and the database demo seed.

```sh
npm ci
```

Installation generates the Prisma Client. Create `server/.env` from [the server template](server/.env.example) and set `DATABASE_URL` to a development Neon PostgreSQL database and `JWT_SECRET` to a random secret of at least 32 characters. Keep the real values in your local environment or your host's environment settings.

For a new development database, apply the committed migrations:

```sh
npm exec -w server -- prisma migrate deploy
npm run dev
```

Open the frontend at `http://localhost:5173`. Vite forwards relative `/api` requests to Express on port 3000. The backend health check is `GET /api/health`.

### Frontend modes and maps

Copy [the frontend template](client/.env.example) to `client/.env.local` when you need to set a mode or enable maps.

| Variable | Behavior |
| --- | --- |
| `VITE_API_MODE` | Defaults to `real` on `main`. Set `mock` for a self-contained browser demo. Start just the frontend with `npm run dev -w client` in mock mode. |
| `VITE_API_BASE_URL` | Defaults to `/api`. Use this for local Vite proxying and same-origin deployment. |
| `VITE_GOOGLE_MAPS_API_KEY` | Enables Google Maps and place suggestions. Use a domain-restricted browser key. With an empty value, the frontend displays the fallback map. |
| `VITE_GOOGLE_MAPS_MAP_ID` | Optional. Defaults to `DEMO_MAP_ID`. |

Restart Vite after changing local settings. For a deployed build, set the `VITE_*` variables before building. These values are visible to the browser.

### Admin and demo data

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`, then run:

```sh
npm run seed:admin -w server
```

The script creates an administrator in the database configured by `DATABASE_URL`. Sign in through the normal login screen. Rerunning the script preserves an existing admin's password.

For sample organizations, volunteers, tasks, and attendance in **real mode**, use a dedicated demo database and set `DEMO_PASSWORD` to a password of at least eight characters:

```sh
npm run seed:demo -w server -- --no-images
```

Omit `--no-images` when object storage is configured and you want sample logos and portraits. The seed refuses to overwrite existing demo data unless explicitly run with `--reset`, which replaces those records. Browser mock mode already includes its own sample data.

### Optional server services

| Variables | Purpose |
| --- | --- |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Enable the two server-side assistants. The model defaults to `gemini-3.5-flash-lite`. |
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `STORAGE_BUCKET` | Connect a private S3-compatible bucket for organization licenses and images. |
| `TEST_DATABASE_URL` | Run the integration suite against a dedicated PostgreSQL target. |

## Gemini assistants

- **Task Q&A.** Express checks whether the volunteer can see the task. It sends the question and selected task and organization facts to Gemini. When the information is missing, the API returns the organization's contact details as a fallback. Contact details are added by Express.
- **Organization insights.** Express calculates statistics from the organization's records. Gemini receives aggregate numbers and writes a summary and three recommendations. The numerical dashboard works independently of Gemini.

The server requests structured JSON and validates replies with Zod. In browser mock mode, the frontend simulates both assistants.

## API, tests, and deployment

The [API contract](docs/api.md) lists routes, request and response schemas, errors, and permissions. Protected endpoints use `Authorization: Bearer <token>`. A typical integration starts with `POST /api/auth/login`, then calls `GET /api/auth/me` with the returned token. See the [backend handoff](server/README.md) for worked flows.

```sh
npm run lint
npm run build
npm run test:local -w server
npm run test:local -w server -- test/frontend-smoke.ts
```

The local suite starts disposable PostgreSQL and applies the committed migrations. To use a separate PostgreSQL instance, set `TEST_DATABASE_URL` and run `npm test -w server`. Run the frontend smoke test after building, with port 3000 free.

For Render, deploy as one web service. Express serves both the built React app and the API.

| Render setting | Value |
| --- | --- |
| Build command | `npm install --include=dev && npm run build` |
| Start command | `npm run start` |
| Health check path | `/api/health` |

Set the server's database and JWT variables in Render, plus Gemini and object storage settings for those features. Set frontend values before the build when using a Maps key or overriding API mode. Apply reviewed schema changes with `prisma migrate deploy` against the deployment database before starting the updated service.

For implementation details, see the [project scenario](docs/scenario.md), [API contract](docs/api.md), and [Prisma schema](server/prisma/schema.prisma).
