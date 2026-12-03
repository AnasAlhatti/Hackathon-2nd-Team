# AGENTS.md

Canonical instruction file for this repository, shared by all coding agents
(Claude Code, Codex, Cursor, and others). Claude Code reaches it through the
`@AGENTS.md` import in `CLAUDE.md`. Repository guidance belongs here, while
tool-specific pointer files contain no duplicate guidance.

## Project knowledge

<!--
Fill this in as the project develops. Keep it under a page so stale context does
not burden every session. When an agent makes the same mistake twice, record the
correction here.
-->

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
