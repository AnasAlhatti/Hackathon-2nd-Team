# Frontend agent rules

You are working for a **frontend** developer on Livo. Read `AGENTS.md` (shared
rules) first; this file adds the frontend boundaries. Also read
`docs/scenario.md` and `docs/api.md` before building a feature.

## Boundaries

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

## When you need something from the backend

Do not fix or work around it in `server/`. Stop and give your developer a short
message to send to the backend team:

- the endpoint or schema involved,
- what you expected from `docs/api.md` and what you got or need,
- the proposed change.

A contract change is made only after both sides agree, in one commit that updates
`shared/` and `docs/api.md` together. Meanwhile, continue with mock data.

## Building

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

## Git

- Work on your own branch, `frontend/<feature>`, and merge through a pull request.
  Do not push to `main`.
- Pull `main` before starting and before opening a pull request.
- Do not commit or push unless your developer asks.
- Add libraries with `npm install <name> -w client`.
- Before committing: `npm run build` and `npm run lint` must pass, and the changed
  files must all be inside your area.
