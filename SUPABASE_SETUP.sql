-- Vision Board 2027 · Supabase workspace table
-- Run this script in Supabase SQL Editor after creating a project.

create table if not exists public.visionboard_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.visionboard_workspaces enable row level security;

drop policy if exists "Users can read their own Vision Board" on public.visionboard_workspaces;
create policy "Users can read their own Vision Board"
  on public.visionboard_workspaces for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own Vision Board" on public.visionboard_workspaces;
create policy "Users can insert their own Vision Board"
  on public.visionboard_workspaces for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own Vision Board" on public.visionboard_workspaces;
create policy "Users can update their own Vision Board"
  on public.visionboard_workspaces for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own Vision Board" on public.visionboard_workspaces;
create policy "Users can delete their own Vision Board"
  on public.visionboard_workspaces for delete
  using (auth.uid() = user_id);

create index if not exists visionboard_workspaces_updated_at_idx
  on public.visionboard_workspaces(updated_at desc);
