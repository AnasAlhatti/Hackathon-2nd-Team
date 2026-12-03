# Livo backend handoff

Use Node 24 and run commands from the repository root. Install with `npm ci`, then run `npm run dev`. The Vite frontend on port 5173 forwards relative `/api` requests to Express on port 3000. The production Express service serves the same routes and the built React client.

## Configuration

Set `DATABASE_URL` and a random `JWT_SECRET` of at least 32 characters in `server/.env`. Set `GEMINI_API_KEY` for both assistants. The default Gemini model can be overridden with `GEMINI_MODEL`. For uploads, configure a private S3-compatible bucket with the five storage variables listed in [.env.example](.env.example). Set the corresponding variables in Render. The Maps browser key belongs to the frontend.

To bootstrap an admin on the intended database, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then run `npm run seed:admin -w server`. Repeated runs preserve an existing admin’s credentials. The seed rejects an email belonging to another role.

## Frontend integration

Use the schemas and endpoint tables in the [API contract](../docs/api.md). Send JSON using `Content-Type: application/json` and attach `Authorization: Bearer <token>` to signed-in requests.

| Flow | Request and expected response | Representative failure |
|---|---|---|
| Sign in | Register a volunteer, then POST `/api/auth/login` with their email and password. Pass the returned token to GET `/api/auth/me` for `{ user }`. | An expired token yields 401 `UNAUTHENTICATED`. |
| Publish on the map | An admin approves the pending organization. It can then POST `/api/tasks`. GET `/api/tasks` returns the new task in `items` with its coordinates and confirmed count. | An unapproved organization receives 403 `ORGANIZATION_NOT_APPROVED`. |
| Apply and scan | Apply with the task’s answers, accept as its owner, fetch the volunteer’s QR, then POST its token or short code to the task’s attendance endpoint during the scan window. The response includes the credited duration. | A duplicate scan yields 409 `ALREADY_ATTENDED`. |
| Private files and notifications | Upload a single multipart field named `file`. The license upload returns 204; the owner and admin can retrieve a temporary URL. Each account reads its own notifications. | Another organization receives 404 for the private license. |
| Assistants | Send a volunteer’s question to the task’s `ask` endpoint. Organizations fetch `stats` separately from `stats/analysis` for the chosen period. | Provider failure yields 503 `AI_UNAVAILABLE`. The question endpoint includes organization contact details in the error. |

## Verification

- `npm run test:local -w server` starts disposable PostgreSQL on loopback, applies the committed migration, runs HTTP tests, and stops the database.
- `npm test -w server` uses a dedicated PostgreSQL `TEST_DATABASE_URL`. Tests create and remove their own generated schemas. Use a separate database target from the application.
- `npm run build` and `npm run lint` verify the workspace. After building, `npm run test:local -w server -- test/frontend-smoke.ts` verifies Vite proxying and Express serving the built frontend. This smoke test needs port 3000 available.
- Use the existing Render build command `npm install --include=dev && npm run build` and start command `npm run start`. Verify the database migration status before applying any future reviewed migrations.
