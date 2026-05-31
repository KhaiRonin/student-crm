# Student CRM

My submission for the **SINC full stack developer competence test** — a small CRM for an education admissions team. Clients chat with the team; sales staff manage conversations and deals; managers oversee the pipeline and reassign work.

**Live app:** https://student-crm-blz.pages.dev  
**API:** https://student-crm-api.sinc-crm.workers.dev  
**Repo:** https://github.com/KhaiRonin/student-crm

---

## What I built

| Role | Capabilities |
| --- | --- |
| **Client** | Sign up / log in, start conversations, send messages, view own deals |
| **Sales** | Assign and reply to chats, create clients & deals, move deals through pipeline stages |
| **Manager** | Full visibility, reassign conversations and deal owners, dashboard overview |

**Included in the MVP**

- Supabase Auth with role-based profiles (`client`, `sales`, `manager`)
- Realtime chat (Supabase Realtime + TanStack Query)
- Deal pipeline board backed by Postgres (stage history recorded on every move)
- Dashboard with live counts from the database
- Backend role checks on every protected route (Hono middleware + service-layer guards)
- Deployed frontend (Cloudflare Pages) and API (Cloudflare Workers)

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | Vite, React 19, TypeScript, React Router, TanStack Query |
| UI | Tailwind CSS v4, Radix primitives (shadcn-style components) |
| API | Cloudflare Workers, Hono |
| Data | Supabase Postgres, Auth, Realtime |
| Deploy | Cloudflare Pages + Workers |

---

## Architecture (short)

```
Browser (React SPA)
    │  Supabase Auth (JWT)
    ├──────────────────────────► Supabase Realtime (messages, deals)
    │
    └─ REST /api/* ────────────► Cloudflare Worker (Hono)
                                      │
                                      └─ Supabase (service role + user token verify)
```

- The **Worker** validates the Supabase JWT, loads the user profile, and enforces role rules before any mutation.
- The **frontend** uses the publishable Supabase key for auth/realtime; business data goes through the Worker API.
- **RLS policies** (`003_rls.sql`) restrict direct client access; the Worker uses the service role for authorized queries.

---

## Run locally

### Prerequisites

- Node.js 20+
- A Supabase project
- Cloudflare account (only for deploy)

### 1. Database

Run migrations in order against your Supabase SQL editor:

1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_realtime.sql`
3. `supabase/migrations/003_rls.sql`

### 2. Environment

Copy examples and fill in your keys:

```bash
cp frontend/.env.example frontend/.env
cp worker/.dev.vars.example worker/.dev.vars
```

**Frontend** (`frontend/.env`):

```env
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
VITE_API_URL=
```

Leave `VITE_API_URL` empty in dev — Vite proxies `/api` to the Worker.

**Worker** (`worker/.dev.vars`):

```env
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
SUPABASE_ANON_KEY=<anon-key>
FRONTEND_URL=http://localhost:5173
```

> If the legacy JWT anon key fails, use the Supabase **publishable key** (`sb_publishable_...`) in the frontend.

### 3. Install & start

```bash
npm install
npm install --prefix frontend
npm install --prefix worker
npm run dev
```

- App: http://localhost:5173  
- API: http://localhost:8787  

### 4. Seed demo users

```powershell
$env:SUPABASE_URL="https://<project>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
npm run seed
```

| Role | Email | Password |
| --- | --- | --- |
| Client | `client@demo.local` | `Demo1234!` |
| Sales | `sales@demo.local` | `Demo1234!` |
| Manager | `manager@demo.local` | `Demo1234!` |

Public signup creates **client** accounts only; sales and manager users come from the seed script.

---

## Deploy

See **[DEPLOY.md](./DEPLOY.md)** for the full Cloudflare flow. Quick version:

```bash
npx wrangler login
npm run setup:cloudflare-secrets
npm run deploy:worker

# set VITE_* env vars, then:
npm run deploy:frontend

# update FRONTEND_URL in worker/wrangler.jsonc to your Pages URL, then:
npm run deploy:worker
```

---

## Project layout

```txt
frontend/src/
  features/auth/     Auth provider, protected routes
  pages/             Login, dashboard, clients, conversations, pipeline, deals
  components/        Layout shell, UI primitives
worker/src/
  routes/            REST handlers (clients, conversations, deals, dashboard)
  middleware/        JWT + profile auth
  services/          Role checks and business logic
supabase/migrations/ Schema, realtime publication, RLS
scripts/             Seed users, Cloudflare secret setup
```

---

## API overview

All protected routes require:

```txt
Authorization: Bearer <supabase_access_token>
```

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/me` | Current user profile |
| GET/POST | `/api/clients` | List / create clients |
| GET | `/api/clients/:id` | Client detail + deals + activity |
| GET/POST | `/api/conversations` | List / start threads |
| PATCH | `/api/conversations/:id/assign` | Assign or reassign owner |
| POST | `/api/conversations/:id/messages` | Send message |
| GET/POST | `/api/deals` | List / create deals |
| PATCH | `/api/deals/:id/stage` | Move pipeline stage (writes history) |
| PATCH | `/api/deals/:id/owner` | Reassign deal owner |
| GET | `/api/dashboard` | Aggregated stats |

Full contract from the original brief: [`api.md`](./api.md).

---

## Original test specification

The employer brief files are kept in the repo for reference:

- [`requirements.md`](./requirements.md) · [`architecture.md`](./architecture.md) · [`database.md`](./database.md) · [`api.md`](./api.md) · [`evaluation.md`](./evaluation.md)

---

## License

MIT — built as a competence test submission.
