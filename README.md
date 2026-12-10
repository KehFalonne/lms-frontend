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

Open `http://localhost:3000`. If running the backend on another host, update
`NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` in `.env.local`; the backend must
allow the frontend origin through CORS.

## Routes and feature areas

- `/` is the public landing page.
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

`NEXT_PUBLIC_SITE_URL` may remain unset during local development. Configure it
before the production build once the public domain has been selected.

## SEO and privacy

The landing page provides page metadata and university structured data.
`robots.txt` excludes private route prefixes; authentication and signed-in route
layouts send `noindex` metadata. The sitemap includes only the public landing
page. These crawler directives do not replace authentication or API
authorization.

## Checks

```bash
npm run test:run
npm run lint
npm run build
```
