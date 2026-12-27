-- =============================================================================
-- Apex Atelier — 3D Car Configurator (Supabase PostgreSQL Schema)
-- Single source of truth: vehicles, options, saved_configurations & RLS
-- =============================================================================
-- Run this script FIRST in the Supabase SQL Editor, then run supabase/seed.sql.
-- Safe to re-run (idempotent).

create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. Tables
-- =============================================================================

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  brand text not null,
  name text not null,
  year integer not null check (year >= 1900 and year <= 2100),
  base_price numeric(15, 2) not null check (base_price >= 0),
  model_url text not null,
  specs jsonb not null default '{}'::jsonb,
  camera_presets jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_vehicles_is_active on public.vehicles(is_active);
create index if not exists idx_vehicles_slug on public.vehicles(slug);

create table if not exists public.options (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid references public.vehicles(id) on delete cascade,
  category text not null check (
    category in (
      'paint',
      'finish',
      'trim',
      'tint',
      'wheel',
      'caliper',
      'interior_seat',
      'interior_trim',
      'studio'
    )
  ),
  name text not null,
  code text not null,
  price numeric(15, 2) not null default 0 check (price >= 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_options_unique_global_code
  on public.options(category, code)
  where vehicle_id is null;

create index if not exists idx_options_category on public.options(category);
create index if not exists idx_options_vehicle_id on public.options(vehicle_id);

create table if not exists public.saved_configurations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  selected_options jsonb not null default '{}'::jsonb,
  total_price numeric(15, 2) not null check (total_price >= 0),
  thumbnail_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_configurations_user_id on public.saved_configurations(user_id);
create index if not exists idx_saved_configurations_vehicle_id on public.saved_configurations(vehicle_id);

-- Automatically maintain updated_at on row updates
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_saved_configurations_updated_at on public.saved_configurations;
create trigger trg_saved_configurations_updated_at
  before update on public.saved_configurations
  for each row
  execute function public.handle_updated_at();

-- =============================================================================
-- 2. Row Level Security (RLS)
-- =============================================================================

alter table public.vehicles enable row level security;
alter table public.options enable row level security;
alter table public.saved_configurations enable row level security;

-- vehicles: public SELECT only for active vehicles
drop policy if exists "Public can read vehicles" on public.vehicles;
drop policy if exists "Public can read active vehicles" on public.vehicles;
create policy "Public can read active vehicles"
  on public.vehicles
  for select
  to anon, authenticated
  using (is_active = true);

-- options: public SELECT only
drop policy if exists "Public can read options" on public.options;
create policy "Public can read options"
  on public.options
  for select
  to anon, authenticated
  using (true);

-- saved_configurations: authenticated owners only
drop policy if exists "Users can view own configurations" on public.saved_configurations;
create policy "Users can view own configurations"
  on public.saved_configurations
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own configurations" on public.saved_configurations;
create policy "Users can insert own configurations"
  on public.saved_configurations
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own configurations" on public.saved_configurations;
create policy "Users can update own configurations"
  on public.saved_configurations
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own configurations" on public.saved_configurations;
create policy "Users can delete own configurations"
  on public.saved_configurations
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- =============================================================================
-- 3. Storage Buckets & Policies (models + optional thumbnails)
-- =============================================================================

insert into storage.buckets (id, name, public)
values
  ('models', 'models', true),
  ('thumbnails', 'thumbnails', true)
on conflict (id) do update set public = excluded.public;

-- Public read access to 3D .glb assets in `models`
drop policy if exists "Public read models bucket" on storage.objects;
create policy "Public read models bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'models');

-- Public read access to saved configuration thumbnails
drop policy if exists "Public read thumbnails bucket" on storage.objects;
create policy "Public read thumbnails bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'thumbnails');

-- Authenticated users can manage thumbnails under their own user_id folder
drop policy if exists "Users upload own thumbnails" on storage.objects;
create policy "Users upload own thumbnails"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update own thumbnails" on storage.objects;
create policy "Users update own thumbnails"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete own thumbnails" on storage.objects;
create policy "Users delete own thumbnails"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'thumbnails'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
