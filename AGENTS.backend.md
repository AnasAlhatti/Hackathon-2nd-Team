# Backend agent rules

You are working for a **backend** developer on Livo. Read `AGENTS.md` (shared
rules) first; this file adds the backend boundaries. Also read
`docs/scenario.md` and `docs/api.md` before building a feature.

## Boundaries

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

## When the contract is wrong or missing something

Do not return a different shape than `docs/api.md`, and do not fix anything in
`client/`. Stop and give your developer a short message to send to the frontend
team:

- the endpoint or schema involved,
- the problem,
- the proposed change.

A contract change is made only after both sides agree, in one commit that updates
`shared/` and `docs/api.md` together.

## Building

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
- AI: call the Claude API from the server only, and follow the AI rules in
  `AGENTS.md`.

## Database

- Only one person changes the schema at a time: tell your developer before editing
  `schema.prisma`.
- Every schema change gets a migration (`npm run db:migrate -w server`), committed
  with the code. Never edit or delete a migration that is already on `main`.
- Ask before running anything that resets or deletes data. The Neon database may
  be shared.

## Git

- Work on your own branch, `backend/<feature>`, and merge through a pull request.
  Do not push to `main`.
- Pull `main` before starting and before opening a pull request.
- Do not commit or push unless your developer asks.
- Add libraries with `npm install <name> -w server`.
- Before committing: `npm run build` and `npm run lint` must pass, and the changed
  files must all be inside your area.
