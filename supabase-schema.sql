  -- Run this in Supabase SQL Editor.
  -- Creates the table used by the app's Supabase upsert/read flow.

  create table if not exists public.app_state (
    id text primary key,
    state jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

  create index if not exists app_state_updated_at_idx
    on public.app_state (updated_at desc);

  alter table public.app_state enable row level security;

  -- Demo-friendly policies so the app can read/write with anon key.
  -- Tighten these later by scoping rows per authenticated user.
  drop policy if exists "app_state_select_all" on public.app_state;
  create policy "app_state_select_all"
    on public.app_state
    for select
    to anon, authenticated
    using (true);

  drop policy if exists "app_state_insert_all" on public.app_state;
  create policy "app_state_insert_all"
    on public.app_state
    for insert
    to anon, authenticated
    with check (true);

  drop policy if exists "app_state_update_all" on public.app_state;
  create policy "app_state_update_all"
    on public.app_state
    for update
    to anon, authenticated
    using (true)
    with check (true);
