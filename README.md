<p align="center">
  <img src="client/src/assets/brand/livo-logo.png" alt="Livo" width="320">
</p>

<h3 align="center">Got an hour? Spend it on something good.</h3>

<p align="center">
  A volunteering platform that connects organizations with people who have an hour or two,<br>
  with attendance verified by QR code.
</p>

<p align="center">
  <a href="https://livo-wxcg.onrender.com"><b>Live site</b></a> ·
  <a href="docs/api.md">API docs</a> ·
  <a href="docs/scenario.md">Product scenario (Arabic)</a> ·
  <a href="#getting-started">Getting started</a>
</p>

<p align="center">
  <img src="client/src/assets/tasks/olive-trees.webp" alt="Livo volunteers planting olive trees" width="720">
</p>

---

## The idea

Many people want to volunteer but only have a little time, while traditional volunteering asks for long commitments. Organizations have small tasks and no quick way to find help, and attendance is usually tracked by hand.

Livo offers short tasks pinned on a map. A volunteer applies, the organization accepts, and attendance is recorded by scanning a personal QR code. Hours and badges are counted only from that verified attendance.

```mermaid
flowchart LR
  A[Organization registers] --> B[Admin approves]
  B --> C[Task published on the map]
  C --> D[Volunteer applies]
  D --> E[Organization accepts]
  E --> F[QR scan on the day]
  F --> G[Verified hours and badges]
```

## Features

| Volunteer | Organization | Admin |
|---|---|---|
| Browse tasks on a map and in a list | Publish tasks with custom questions | Approve or reject organizations |
| Filter by cause, time, date and distance | Accept or reject applicants | Suspend and reactivate organizations and tasks |
| Apply and answer the task's questions | Scan QR codes or type a short code | |
| Personal QR code for each accepted task | Performance numbers with an AI summary | |
| Hours, history and badges | In-app notifications | |
| Ask the AI assistant about a task | | |

Rules enforced by the server:

- A task never accepts more volunteers than it needs.
- A volunteer cannot be accepted on two overlapping tasks.
- Attendance is recorded only by QR code or its short code, from 30 minutes before the start until the end.
- Badges are awarded automatically from recorded attendance.

## Tech stack

| Area | Tools |
|---|---|
| Language | TypeScript on both sides |
| Frontend | React 19, Vite, React Router, TanStack Query, Tailwind CSS 4, Lucide icons |
| Maps | Google Maps Platform (Maps JavaScript API, Places API) via `@vis.gl/react-google-maps` |
| QR | `qrcode.react` to display, `html5-qrcode` to scan |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL on Neon, Prisma 7 |
| Validation and contract | Zod schemas shared by client and server |
| Auth | JWT (`jose`) and `bcryptjs`, with volunteer, organization and admin roles |
| AI | Google Gemini API, called only from the server |
| Files | Multer and an S3-compatible bucket (optional, needs configuration) |
| Testing and linting | Node test runner, embedded PostgreSQL, Oxlint |
| Hosting | Render (one web service) |
| Workflow | GitHub pull requests, AI coding assistants, dbdiagram.io |

## Architecture

```mermaid
flowchart LR
  Browser["React app"] -- "/api (JSON + JWT)" --> API["Express API"]
  API -- Prisma --> DB[("Neon PostgreSQL")]
  API -- "selected facts only" --> AI["Gemini API"]
  API -. optional .-> S3["S3 storage"]
  Browser --> Maps["Google Maps"]
  Shared["shared/ (Zod contract)"] -.-> Browser
  Shared -.-> API
```

In production, Express serves both the API and the built React app.

The AI assistants never access the database. The server reads only what the signed-in user may see and sends those facts to the model.

### Project structure

```
.
├── client/                 React frontend
│   └── src/
│       ├── features/       public, auth, volunteer, organization, admin
│       ├── components/     shared UI components
│       ├── lib/            API client, queries and helpers
│       └── mocks/          optional in-browser mock API
├── server/                 Express backend
│   ├── prisma/             database schema and migrations
│   ├── src/
│   │   ├── modules/        auth, admin, organizations, volunteers, tasks,
│   │   │                   applications, attendance, badges, notifications, ai
│   │   ├── middleware/     authentication and error handling
│   │   ├── lib/            config, database and storage
│   │   └── scripts/        demo data seed
│   └── test/               HTTP integration tests
├── shared/                 types and Zod schemas used by both sides
└── docs/                   API contract, scenario, diagrams and plans
```

## Database

```mermaid
erDiagram
  User ||--o| Volunteer : has
  User ||--o| Organization : has
  User ||--o{ Notification : receives
  Organization ||--o{ Task : publishes
  Task ||--o{ TaskQuestion : asks
  Task ||--o{ Application : gets
  Volunteer ||--o{ Application : sends
  Application ||--o{ Answer : contains
  TaskQuestion ||--o{ Answer : answered_by
  Volunteer ||--o{ VolunteerBadge : earns
```

The full schema is in [server/prisma/schema.prisma](server/prisma/schema.prisma). For a visual diagram, paste [docs/livo.dbml](docs/livo.dbml) into [dbdiagram.io](https://dbdiagram.io).

## Getting started

### Requirements

- Node.js `22.22` or newer (24 recommended)
- A PostgreSQL database on [Neon](https://neon.com)

### Setup

```bash
git clone https://github.com/AnasAlhatti/Hackathon-2nd-Team.git
cd Hackathon-2nd-Team
npm install

cp server/.env.example server/.env
cp client/.env.example client/.env.local
```

Fill in the environment files (see below), then create the tables and start the app:

```bash
npm run db:migrate -w server
npm run dev
```

Open <http://localhost:5173>. The API runs on port 3000 and Vite forwards `/api` to it.

> If your team shares one database, the tables may already exist. Never accept a database reset without checking with the others.

### Environment variables

`server/.env` (secret, never commit):

| Variable | Needed for |
|---|---|
| `DATABASE_URL` | Neon connection string. Required |
| `JWT_SECRET` | Sign-in. Required, at least 32 characters (`openssl rand -base64 48`) |
| `GEMINI_API_KEY` | AI assistants |
| `GEMINI_MODEL` | Optional model override |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Creating the first admin |
| `DEMO_PASSWORD` | Demo data, at least 8 characters |
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `STORAGE_BUCKET` | File uploads |

`client/.env.local` (shipped to the browser, so no secrets):

| Variable | Needed for |
|---|---|
| `VITE_GOOGLE_MAPS_API_KEY` | Live map and address suggestions. Without it a demo map is shown. Restrict the key by website in Google Cloud |
| `VITE_API_MODE` | `real` (default) or `mock` to run the frontend without a backend |

### Admin and demo data

```bash
npm run seed:admin -w server               # create the admin account
npm run seed:demo -w server                # organizations, volunteers and tasks
npm run seed:demo -w server -- --add       # add only the demo accounts still missing
npm run seed:demo -w server -- --reset     # delete demo data and recreate it
```

Demo data covers Palestine and Istanbul. Demo accounts end in `@demo.livo.test` (for example `layla@demo.livo.test` as a volunteer and `zad@demo.livo.test` as an organization) and use `DEMO_PASSWORD`. Task dates are relative to the moment you run the script.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | Run client and server with reload |
| `npm run build` | Type-check everything and build the client |
| `npm run start` | Start the production server |
| `npm run lint` | Lint all packages |
| `npm run test:local -w server` | Run backend tests on a temporary local PostgreSQL |
| `npm run db:migrate -w server` | Create and apply a migration |

## Deployment (Render)

| Setting | Value |
|---|---|
| Build command | `npm install --include=dev && npm run build` |
| Start command | `npm run start` |
| Environment | `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `VITE_GOOGLE_MAPS_API_KEY` |

`VITE_` variables are read at build time, so rebuild after changing them.

## Working on the project

- [AGENTS.md](AGENTS.md): shared rules for developers and coding agents
- [AGENTS.frontend.md](AGENTS.frontend.md) and [AGENTS.backend.md](AGENTS.backend.md): boundaries for each side
- [docs/api.md](docs/api.md): the contract between frontend and backend
- Work on a branch and merge through a pull request

## Roadmap

- Shareable, verifiable volunteering certificate ([plan](docs/certificate-plan.md))
- Chat with the organization's statistics assistant
