# Supabase Demo: My Notes (Next.js)

## What this demo shows

- Email/password auth (Supabase Auth)
- Private notes per user (Postgres + RLS)
- Realtime updates via `postgres_changes`

## Setup checklist (Supabase)

- Create the table + RLS policies
  - Option A: Run `supabase-setup.sql` in **Supabase SQL Editor**
  - Option B: Use Supabase CLI migrations (see below)
- Enable realtime for the table
  - Dashboard: **Database -> Replication**
  - Enable realtime for `public.notes`
- Enable email auth
  - Dashboard: **Authentication -> Providers**
  - Enable **Email** (and optionally disable confirmations for quicker demo)

## Local env

This repo uses `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Run

- Install deps: `npm i`
- Start: `npm run dev`
- Visit `http://localhost:3000/login`

## Data model

Table: `public.notes`

Columns:

- `id` (uuid)
- `owner_id` (uuid, auth.users)
- `title` (text)
- `body` (text)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)
