# Student CRM — Full Stack Competence Test

SINC full stack developer competence test implementation: Student CRM with auth, realtime chat, deal pipeline, and role-based permissions.

## Deployed URLs

- Frontend (Cloudflare Pages): https://student-crm-blz.pages.dev
- API (Cloudflare Worker): https://student-crm-api.sinc-crm.workers.dev

Quick deploy after `wrangler login`:

```bash
npm run setup:cloudflare-secrets
npm run deploy:worker
# set VITE_* env vars, then:
npm run deploy:frontend
```

## Demo Users

After running the seed script:

| Role | Email | Password |
| --- | --- | --- |
| Client | `client@demo.local` | `Demo1234!` |
| Sales | `sales@demo.local` | `Demo1234!` |
| Manager | `manager@demo.local` | `Demo1234!` |

## Stack

- Frontend: Vite, React, TypeScript, React Router, TanStack Query, shadcn-style UI, Tailwind CSS
- Backend: Cloudflare Workers, Hono
- Database/Auth/Realtime: Supabase Postgres, Supabase Auth, Supabase Realtime

## Local Setup

### 1. Supabase

1. Create a Supabase project.
2. Run SQL migrations in order:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_realtime.sql`
   - `supabase/migrations/003_rls.sql`
3. Copy project URL, publishable/anon key, and service role key.

### 2. Environment variables

Frontend (`frontend/.env`):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
VITE_API_URL=
```

Use the **publishable key** (`sb_publishable_...`) from Supabase if the legacy JWT anon key fails.

Worker (`worker/.dev.vars`):

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
FRONTEND_URL=http://localhost:5173
```

### 3. Install and run

```bash
npm install
npm install --prefix frontend
npm install --prefix worker
npm run dev
```

- Frontend: http://localhost:5173
- Worker API: http://localhost:8787

The Vite dev server proxies `/api` to the Worker.

### 4. Seed demo data

```bash
set SUPABASE_URL=https://your-project.supabase.co
set SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
npm run seed
```

## Cloudflare Deployment

### Worker

```bash
cd worker
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put SUPABASE_ANON_KEY
npx wrangler deploy
```

Set `FRONTEND_URL` in `wrangler.jsonc` to your Pages URL.

### Frontend (Pages)

```bash
cd frontend
npm run build
npx wrangler pages deploy dist
```

Set build env vars in Cloudflare Pages:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_URL=https://your-worker.example.workers.dev`

## Core Demo Flow

1. Client signs up or logs in with demo client account.
2. Client starts a chat from Conversations.
3. Sales user assigns the conversation to themselves.
4. Sales user creates a deal from the client page.
5. Deal appears on the Pipeline board.
6. Sales user moves the deal through stages.
7. Manager reassigns the deal owner.
8. Client sees profile, conversations, deals, and activity.

## API

Protected routes use:

```txt
Authorization: Bearer <supabase_access_token>
```

Main endpoints:

- `GET /api/me`
- `GET /api/clients`
- `POST /api/clients`
- `GET /api/clients/:clientId`
- `GET /api/conversations`
- `POST /api/conversations`
- `PATCH /api/conversations/:threadId/assign`
- `POST /api/conversations/:threadId/messages`
- `GET /api/deals`
- `POST /api/deals`
- `PATCH /api/deals/:dealId/stage`
- `PATCH /api/deals/:dealId/owner`
- `GET /api/dashboard`

See `api.md` for the full contract from the original test brief.

## Project Structure

```txt
frontend/          React SPA
worker/            Cloudflare Worker + Hono API
supabase/          SQL migrations and seed helpers
scripts/           Demo user/data seed script
```

## Submission Checklist

- [ ] Public GitHub repo with readable commits
- [ ] Deploy frontend to Cloudflare Pages
- [ ] Deploy API to Cloudflare Workers
- [ ] Update deployed URLs in this README
- [ ] Record short demo video (max 100 MB)
- [ ] Submit via [Google Form](https://forms.gle/DngbHjuZyfX4b3kr9)
- [ ] Book review meeting via [Calendar](https://calendar.app.google/gaVmDsdiUvNngbcK8)

Deadline: **1 June 2026**

## Original Brief

The original test specification files are included in this repo:

- `requirements.md`
- `architecture.md`
- `database.md`
- `api.md`
- `ui-wireframes.md`
- `evaluation.md`
