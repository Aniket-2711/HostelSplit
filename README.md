# HostelSplit
Shared expenses for hostel groups: equal, exact and percentage splits, balances, minimum-transfer settle-up and activity.

## Architecture
Next.js (`frontend`) signs in with Supabase Auth and calls Express (`backend`), which queries Postgres as the signed-in user, so row-level security applies.

## Setup
1. The base tables, policies and triggers live in your Supabase project (not in this repository). Run `backend/supabase/migrations` 002 then 003 in the SQL Editor.
2. Copy each `.env.example` to `.env` (backend) / `.env.local` (frontend) and fill it in.
3. In each folder: `npm install`, then `npm run dev`. Tests: `npm test` in `backend`.

## API (all under /api/groups, Bearer token)
`GET|POST /`, `PATCH /:id`, `GET /:id/ledger`, `GET /:id/activity`, `POST /:id/members`, `POST /:id/members/:uid`,
`POST /:id/expenses`, `PUT|DELETE /:id/expenses/:eid`, `POST /:id/settlements`

## Deploy
- Backend (e.g. Render): root `backend`, build `npm install && npm run build`, start `npm start`, set the backend variables.
- Frontend (e.g. Vercel): root `frontend`, set the frontend variables, `NEXT_PUBLIC_API_URL` to the backend URL.
- Set `FRONTEND_URL` to the Vercel URL. In Supabase Auth URL settings, set the Site URL and allow `<site>/reset-password`.

## Demo script (2 minutes)
Sign in, create a group, invite a friend, add one expense of each split type, show balances, mark a payment paid, show activity and settings.
