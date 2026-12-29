-- Vision Board 2027 · Esquema de tabla opcional para Supabase
-- Ejecuta este script en el Editor SQL de Supabase después de crear tu proyecto.
-- Nota: Si prefieres Firebase Auth + Cloud Firestore, configura el adaptador desde la app.

create table if not exists public.visionboard_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Activa seguridad a nivel de fila (Row Level Security)
alter table public.visionboard_workspaces enable row level security;

-- Política: cada usuario solo puede leer su propio espacio
drop policy if exists "Users can read their own Vision Board" on public.visionboard_workspaces;
create policy "Users can read their own Vision Board"
  on public.visionboard_workspaces for select
  using (auth.uid() = user_id);

-- Política: cada usuario solo puede insertar su propio espacio
drop policy if exists "Users can insert their own Vision Board" on public.visionboard_workspaces;
create policy "Users can insert their own Vision Board"
  on public.visionboard_workspaces for insert
  with check (auth.uid() = user_id);

-- Política: cada usuario solo puede actualizar su propio espacio
drop policy if exists "Users can update their own Vision Board" on public.visionboard_workspaces;
create policy "Users can update their own Vision Board"
  on public.visionboard_workspaces for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Política: cada usuario solo puede eliminar su propio espacio
drop policy if exists "Users can delete their own Vision Board" on public.visionboard_workspaces;
create policy "Users can delete their own Vision Board"
  on public.visionboard_workspaces for delete
  using (auth.uid() = user_id);

-- Índice para consultar rápidamente las últimas actualizaciones
create index if not exists visionboard_workspaces_updated_at_idx
  on public.visionboard_workspaces(updated_at desc);