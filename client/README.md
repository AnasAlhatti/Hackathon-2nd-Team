# LIVO frontend

React 19, Vite, React Router 8, Tailwind CSS 4, TanStack Query. It follows
`docs/api.md` and `shared/` exactly: every request and response is typed and
parsed with the shared Zod schemas.

## Run it

From the repository root:

```bash
npm install
npm run dev        # client on http://localhost:5173
```

The app starts in **mock mode**: it needs no backend and no database.
Use the **Demo** button (bottom right) to switch between demo accounts.

| Account | Email | Password |
|---|---|---|
| Volunteer (Laila Haddad) | `laila@livo.demo` | `demo1234` |
| Organization, approved (Al-Khair Charity) | `alkhair@livo.demo` | `demo1234` |
| Organization, pending review (Hope Medical Aid) | `hope@livo.demo` | `demo1234` |
| Admin | `admin@livo.demo` | `demo1234` |

These accounts exist only inside the mock server in the browser.

Before committing: `npm run build` and `npm run lint` from the root.

## Settings

Copy `client/.env.example` to `client/.env.local`. Everything in it is public.

| Variable | Meaning |
|---|---|
| `VITE_API_MODE` | `mock` (default): in-browser demo backend. `real`: the Express API. |
| `VITE_API_BASE_URL` | Default `/api`. In dev, Vite proxies `/api` to `http://localhost:3000`. |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps browser key, restricted by domain. Without it a labelled demo map is shown and the location picker offers a list of demo places. |
| `VITE_GOOGLE_MAPS_MAP_ID` | Optional map ID for Advanced Markers (default `DEMO_MAP_ID`). |

The Maps key needs the **Maps JavaScript API** and **Places API (New)**.

### Switching to the real backend

1. Start the server (`npm run dev` runs both).
2. In `client/.env.local` set `VITE_API_MODE=real`.
3. Restart Vite. Nothing else changes: the pages call the same functions in
   `src/lib/endpoints.ts`.

## How it is organized

```
src/
  config/env.ts            Reads the VITE_ variables
  lib/api.ts               The one request helper: token, JSON/FormData, schema parsing, ApiError
  lib/endpoints.ts         One function per endpoint in docs/api.md
  lib/queries.ts           React Query hooks; every mutation refreshes all queries
  lib/errors.ts            Message per error code (the UI never shows server text)
  mocks/                   Mock backend (mock mode only, loaded lazily)
  components/ui/           Buttons, fields, modal, toast, states
  components/shared/       Task card, map, location picker, QR scanner, licence viewer, notifications
  components/layout/       Public layout, dashboard layout, route guards
  features/
    public/                Home, How it works, For organizations, About, legal pages
    auth/                  Sign in, register volunteer / organization, session
    volunteer/             Explore and map, task page, assistant, applications, QR pass, hours and badges, profile
    organization/          Status, dashboard, tasks, task form, applicants, QR check-in, insights, profile
    admin/                 Overview, organization approval, task moderation
```

Every page that loads data has loading, empty and error states. What the UI
shows for an error is chosen by `error.code`.

## What is simulated in mock mode

- **The backend**: `src/mocks/server.ts` implements every endpoint of
  `docs/api.md` with the same rules and error codes (seats, time conflicts,
  locked fields, scan window, badges, notifications, rate limits). Data is kept
  in `localStorage` (`livo.mockdb`) and reseeded after 12 hours or with
  **Reset demo data**.
- **AI answers**: the task assistant and the performance review use simple
  templates and keyword matching. The real answers come from Claude through the
  backend; the client never calls the Claude API.
- **The map**: without a Maps key, a demo map plots the real coordinates.
- **QR check-in**: one task (“Soup Kitchen Lunch Service”, Al-Khair Charity) is in progress, so scanning
  works right away. The scan page shows demo chips that simulate a volunteer’s
  QR code, and the Demo panel can allow check-in at any time.

## Notes for the backend team

Nothing here changes the contract. These are the points the frontend relies on:

1. **Notification `link`** is a frontend path. The client navigates to it as is.
   The mock uses:
   - volunteer: `/volunteer/applications`, `/volunteer/impact`
   - organization: `/org/tasks/:id`, `/org`, `/org/status`
   - admin: `/admin/organizations`
2. **`VALIDATION_ERROR` details** are read as Zod issues (`{ path, message }[]`)
   to highlight fields.
3. **Times**: the task form builds `startsAt` and `endsAt` from the browser’s
   local time. The same-day rule is checked in `Asia/Jerusalem` on the server,
   which matches for users in Palestine.
4. **Licence files** are shown in an `<iframe>` from the temporary `url`, with an
   “Open in a new tab” link. File storage must not send `X-Frame-Options: DENY`
   for that preview to work.
5. **The organization’s own task page** uses `GET /api/tasks/:id` (owner can see
   cancelled and suspended tasks) together with
   `GET /api/tasks/:id/applications`.
6. **Volunteer location** for distances comes from the browser (never sent or
   stored) or, if denied, from the profile `location`.

## Not built yet (waiting for the contract)

These ideas from the original brief are not in `docs/api.md`, so they are left
out until both sides agree on endpoints: smart time matching, AI task
decomposition, volunteer rescue suggestions, remote tasks, saved tasks,
reports, and extra impact metrics.
