# Backend agent instructions

You are working for a **backend** developer on Livo. This file is complete: the
shared project rules come first, then the backend rules. Also read
`docs/scenario.md` and `docs/api.md` before building a feature.

The shared part is a copy of `AGENTS.md`. Do not delete or replace `AGENTS.md`.

## Project knowledge

Livo, a volunteering platform, built for a hackathon by
a team of 4, split between frontend and backend. `docs/scenario.md` is the source of
truth for product behaviour and `docs/api.md` for the API; `idea_scenario.md` and
`plan_version_1.md` are older drafts. This is a small project: prefer a
solid, simple base over scaling work.

### Stack

| Area | Choice |
|---|---|
| Language | TypeScript (frontend and backend) |
| Frontend | React, Vite, React Router, Tailwind CSS |
| Backend | Node.js, Express |
| Database | Neon (PostgreSQL) with Prisma |
| Input validation | Zod |
| Auth | JWT and bcrypt, built in-house; roles: admin, organization, volunteer |
| Map | Google Maps Platform (fallback if no billing card: Leaflet) |
| QR | `qrcode.react` to display, `html5-qrcode` to scan |
| AI | Claude API (Sonnet), called from the backend only |
| Hosting | Render |

### Commands

Run from the repository root. Requires Node.js `>=22.22.0` (24 recommended).

- Install: `npm install` (also generates the Prisma client)
- Dev: `npm run dev` (client on port 5173, server on 3000; Vite proxies `/api`)
- Build: `npm run build` (type-checks all packages, builds the client)
- Start server: `npm run start`
- Migrate database: `npm run db:migrate -w server`
- Test:
- Lint: `npm run lint`

The database needs `server/.env`; copy `server/.env.example`. The server starts
without it as long as no route queries the database.

### Conventions

- Do not use Playwright (or other browser automation) unless the user asks for
  it; it takes too long.

- The repository is public. Keys and connection strings live in `.env` locally
  and in Render environment variables, never in the code.
- The UI is in English (left-to-right).

### Working together

- Read `docs/scenario.md` and the relevant part of `docs/api.md` before building a
  feature.
- `docs/api.md` and `shared/src/` are the contract between frontend and backend.
  Change both in the same commit and tell the other side.
- Frontend work can start before the backend: use mock data typed with the shared
  types.
- Build first, since everything depends on it: auth with its middleware, the
  client request helper, and the initial database migration.
- A change to `schema.prisma` needs a migration, committed with the code. Tell the
  team, so others do not create a conflicting one.
- Pull before starting and before pushing. Do not commit or push unless the person
  you work for asks.
- Editing this file: add short, shared facts under the matching section. Do not
  remove or rewrite other people's entries, and keep personal preferences out.

### Architecture

One repository, organized by feature:

```
client/                    Frontend (Vite + React)
  src/
    main.tsx
    App.tsx                Page routes
    features/
      auth/                Sign up and sign in
      volunteer/           Map, task page, QR code, profile
      organization/        Tasks, applicants, QR scanning
      admin/               Organization approval
    components/            Shared UI components
    lib/                   API client and auth state

server/                    Backend (Express)
  prisma/schema.prisma     Database schema
  src/
    index.ts               Server entry point
    modules/
      auth/
      admin/
      volunteers/
      organizations/
      tasks/
      applications/
      attendance/
      badges/
      notifications/
      ai/
    middleware/            Auth, roles, error handling
    lib/                   Database client and config

shared/                    TypeScript types and Zod schemas used by both sides
package.json               Commands for the whole project
```

- Each folder in `server/src/modules/` has a `routes` file (endpoints) and a
  `service` file (business rules and database access).
- Data shapes exchanged between client and server are defined in `shared/`.
- Report API errors by throwing `HttpError` from
  `server/src/middleware/errorHandler.ts`.
- `shared` is imported as `@volunteer-hours/shared`.
- Get the database client with `getDb()` from `server/src/lib/db.ts`.
- Deployment: one Render web service; the server serves `client/dist`. Build
  command `npm install --include=dev && npm run build`, start command
  `npm run start`.

### Platform rules

- Business rules are enforced on the server: no more accepted volunteers than a
  task needs, no overlapping tasks for one volunteer, attendance recorded only by
  QR scan, badges counted only from recorded attendance.
- AI assistants: the user and organization IDs come from the session token, not
  from the model. Tools return only selected fields. The model never gets a
  general SQL tool or direct database access.

### Things agents get wrong

- Prisma 7: the database URL goes in `server/prisma.config.ts`, not in
  `schema.prisma`. Import the client from `server/src/generated/prisma/`.
- React Router 8: import from `react-router`; `react-router-dom` is gone.

## Backend rules

### Boundaries

| Path | Rule |
|---|---|
| `server/` (including `prisma/`) | Yours. |
| `client/` | **Never edit.** Reading is fine. |
| `shared/`, `docs/api.md` | The contract. **Do not change on your own** (see below). |
| `AGENTS*.md`, `CLAUDE.md`, `docs/scenario.md`, `.gitignore`, `.node-version`, root `package.json` | Only if your developer explicitly asks. |

- There are two backend developers. At the start, ask which modules are yours and
  stay inside them. Ask before editing the other developer's module.
- `server/src/index.ts`, `server/src/middleware/`, `server/src/lib/` and
  `server/prisma/schema.prisma` are used by both: keep changes there small, and
  tell your developer so they can warn the other one.

### When the contract is wrong or missing something

Do not return a different shape than `docs/api.md`, and do not fix anything in
`client/`. Stop and give your developer a short message to send to the frontend
team:

- the endpoint or schema involved,
- the problem,
- the proposed change.

A contract change is made only after both sides agree, in one commit that updates
`shared/` and `docs/api.md` together.

### Building

- Each module in `server/src/modules/<name>/` has a `routes` file and a `service`
  file.
- Mount new routers in `server/src/index.ts` **above** `app.use('/api', notFound)`,
  otherwise they return 404.
- Validate every input with the schemas from `@volunteer-hours/shared`.
- Throw `HttpError` with a code from `docs/api.md`. Express 5 catches errors from
  async handlers, so no wrapper is needed.
- Check role **and ownership** on every protected route. Another user's or
  organization's resource returns 404. Take IDs from the token, never from the
  request body.
- Never return `passwordHash`, and return only the fields in the contract.
- Get the database client with `getDb()`. Accepting an application must run in a
  transaction so seats and time conflicts hold.
- Hours, absence and seat counts are computed, never stored.
- Secrets live in `server/.env`. Add each new variable name, without its value, to
  `server/.env.example`, and tell your developer to set it on Render.
- AI: call the Claude API from the server only, and follow the AI rules under
  "Platform rules" above.

### Database

- Only one person changes the schema at a time: tell your developer before editing
  `schema.prisma`.
- Every schema change gets a migration (`npm run db:migrate -w server`), committed
  with the code. Never edit or delete a migration that is already on `main`.
- Ask before running anything that resets or deletes data. The Neon database may
  be shared.

### Git

- Work on your own branch, `backend/<feature>`, and merge through a pull request.
  Do not push to `main`.
- Pull `main` before starting and before opening a pull request.
- Do not commit or push unless your developer asks.
- Add libraries with `npm install <name> -w server`.
- Before committing: `npm run build` and `npm run lint` must pass, and the changed
  files must all be inside your area.
