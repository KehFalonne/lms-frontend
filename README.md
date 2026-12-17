# GU-LMS Frontend

The Gracious University Learning Management System web client. It connects to
the separately maintained Django backend through the REST API and authenticated
WebSocket endpoints.

## Stack

| Layer         | Technology                                 |
| ------------- | ------------------------------------------ |
| Framework     | Next.js 16 App Router                     |
| Language      | TypeScript 5                               |
| Styling       | Tailwind CSS                               |
| Client state  | Zustand · TanStack Query                   |
| Forms         | React Hook Form · Zod                      |
| Icons         | Lucide React                               |
| Charts        | Recharts                                   |
| Live updates  | WebSocket notifications                    |
| Tests         | Vitest · React Testing Library             |

## Prerequisites

- Node.js compatible with the installed Next.js version.
- A running GU-LMS backend at `http://localhost:8000`, or the full Docker
  Compose stack in the combined local workspace. The compose file is not part
  of this frontend repository.

## Run the frontend locally

```bash
npm ci
```

Copy the example environment file, then start the dev server:

```powershell
Copy-Item .env.example .env.local
npm run dev
```

On macOS/Linux, use:

```bash
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The Blackboard app root redirects to `/login`;
the public university website runs separately at `http://localhost:3001`.
If running the backend on another host, update
`NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` in `.env.local`; the backend must
allow the frontend origin through CORS.

## Routes and feature areas

- `/` redirects to `/login`. The public landing page lives in the separate
  `../website` Next.js project.
- `/login`, `/forgot-password`, and `/reset-password` are authentication flows.
- `(dashboard)` contains student learning routes such as courses, assessments,
  assignments, grades, calendar, and profile.
- `(admin)`, `(lecturer)`, `(staff)`, and `/invigilator` contain role-specific
  workspaces. Authenticated route access is gated by roles and permissions.

Feature-specific API clients, hooks, types, and components live in
`src/features/`; route composition lives in `src/app/`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend REST API base URL |
| `NEXT_PUBLIC_WS_URL` | Backend WebSocket base URL |
| `NEXT_PUBLIC_SITE_URL` | Public HTTPS origin for canonical SEO URLs and sitemap |

`NEXT_PUBLIC_SITE_URL` is used by this app for canonical SEO URLs and sitemap
metadata. The public website has its own site URL configuration in
`../website/.env.example`.

## SEO and privacy

The separate `website` project provides public metadata, university structured
data, robots.txt, and the public sitemap. The Blackboard app asks crawlers not
to index its routes. These crawler directives do not replace authentication or
API authorization.

## Checks

```bash
npm run test:run
npm run lint
npm run build
```
