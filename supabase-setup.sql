-- Run this in Supabase SQL Editor

-- 1) Notes table
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2) Update updated_at automatically
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_notes_updated_at on public.notes;
create trigger set_notes_updated_at
before update on public.notes
for each row
execute function public.set_updated_at();

-- 3) Enable RLS
alter table public.notes enable row level security;

-- 4) Policies (private notes)
-- Users can only see their own notes
drop policy if exists "notes_select_own" on public.notes;
create policy "notes_select_own"
on public.notes
for select
using (owner_id = auth.uid());

-- Users can insert notes only for themselves
drop policy if exists "notes_insert_own" on public.notes;
create policy "notes_insert_own"
on public.notes
for insert
with check (owner_id = auth.uid());

-- Users can update only their notes
drop policy if exists "notes_update_own" on public.notes;
create policy "notes_update_own"
on public.notes
for update
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

-- Users can delete only their notes
drop policy if exists "notes_delete_own" on public.notes;
create policy "notes_delete_own"
on public.notes
for delete
using (owner_id = auth.uid());

-- 5) Realtime
-- In Supabase Dashboard: Database -> Replication -> enable realtime for table "notes"
