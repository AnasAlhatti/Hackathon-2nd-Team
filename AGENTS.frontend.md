# Frontend agent instructions

You are working for a **frontend** developer on Livo. This file is complete: the
shared project rules come first, then the frontend rules. Also read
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

## Frontend rules

### Boundaries

| Path | Rule |
|---|---|
| `client/` | Yours. |
| `server/` (including `prisma/`) | **Never edit.** Reading is fine. |
| `shared/`, `docs/api.md` | The contract. **Do not change on your own** (see below). |
| `AGENTS*.md`, `CLAUDE.md`, `docs/scenario.md`, `.gitignore`, `.node-version`, root `package.json` | Only if your developer explicitly asks. |

- There are two frontend developers. At the start, ask which features are yours
  and stay inside them. Ask before editing the other developer's feature folder.
- `client/src/App.tsx`, `client/src/components/` and `client/src/lib/` are used by
  both: keep changes there small, and tell your developer so they can warn the
  other one.

### When you need something from the backend

Do not fix or work around it in `server/`. Stop and give your developer a short
message to send to the backend team:

- the endpoint or schema involved,
- what you expected from `docs/api.md` and what you got or need,
- the proposed change.

A contract change is made only after both sides agree, in one commit that updates
`shared/` and `docs/api.md` together. Meanwhile, continue with mock data.

### Building

- Features live in `client/src/features/<auth|volunteer|organization|admin>/`.
- Import types and Zod schemas from `@volunteer-hours/shared`. Never redefine an
  API shape in the client.
- All requests go through `client/src/lib/`. It adds
  `Authorization: Bearer <token>`, parses responses with the shared schemas and
  reads the error shape. Decide what to show from `error.code`, not the message.
- If an endpoint is not ready, use mock data typed with the shared types, kept in
  one place per feature so it is easy to remove.
- Handle loading, empty and error states on every page that fetches data.
- The UI is in English. Style with Tailwind classes. Volunteer pages must work on
  a phone screen, and so must the QR scanner.
- Import routing from `react-router`.
- File and image URLs from the API are temporary: do not store them.
- Business rules are enforced by the server. The UI may hide or disable actions,
  but still handle the error the server returns.
- Anything in the client is public. Never put a secret there. The only key is the
  Google Maps browser key, in `client/.env.local` as `VITE_GOOGLE_MAPS_API_KEY`,
  restricted by domain in Google Cloud.
- Never call the Claude API from the client.

### Git

- Work on your own branch, `frontend/<feature>`, and merge through a pull request.
  Do not push to `main`.
- Pull `main` before starting and before opening a pull request.
- Do not commit or push unless your developer asks.
- Add libraries with `npm install <name> -w client`.
- Before committing: `npm run build` and `npm run lint` must pass, and the changed
  files must all be inside your area.
