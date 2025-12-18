create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (owner_id, name)
);

create table if not exists public.note_tags (
  note_id uuid not null references public.notes(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, tag_id)
);

alter table public.tags enable row level security;
alter table public.note_tags enable row level security;

drop policy if exists "tags_select_own" on public.tags;
create policy "tags_select_own"
on public.tags
for select
using (owner_id = auth.uid());

drop policy if exists "tags_insert_own" on public.tags;
create policy "tags_insert_own"
on public.tags
for insert
with check (owner_id = auth.uid());

drop policy if exists "tags_update_own" on public.tags;
create policy "tags_update_own"
on public.tags
for update
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "tags_delete_own" on public.tags;
create policy "tags_delete_own"
on public.tags
for delete
using (owner_id = auth.uid());

drop policy if exists "note_tags_select_own" on public.note_tags;
create policy "note_tags_select_own"
on public.note_tags
for select
using (
  exists (
    select 1
    from public.notes n
    where n.id = note_tags.note_id
      and n.owner_id = auth.uid()
  )
  and exists (
    select 1
    from public.tags t
    where t.id = note_tags.tag_id
      and t.owner_id = auth.uid()
  )
);

drop policy if exists "note_tags_insert_own" on public.note_tags;
create policy "note_tags_insert_own"
on public.note_tags
for insert
with check (
  exists (
    select 1
    from public.notes n
    where n.id = note_tags.note_id
      and n.owner_id = auth.uid()
  )
  and exists (
    select 1
    from public.tags t
    where t.id = note_tags.tag_id
      and t.owner_id = auth.uid()
  )
);

drop policy if exists "note_tags_delete_own" on public.note_tags;
create policy "note_tags_delete_own"
on public.note_tags
for delete
using (
  exists (
    select 1
    from public.notes n
    where n.id = note_tags.note_id
      and n.owner_id = auth.uid()
  )
  and exists (
    select 1
    from public.tags t
    where t.id = note_tags.tag_id
      and t.owner_id = auth.uid()
  )
);
