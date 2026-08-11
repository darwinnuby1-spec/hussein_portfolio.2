-- HUSSEIN PORTFOLIO — SUPABASE SETUP
-- Run in Supabase SQL Editor.
-- Safe to run more than once.
-- Owner: husseinreda447@gmail.com

create extension if not exists pgcrypto;

-- =========================================================
-- 1) Tables
-- =========================================================

create table if not exists public.site_settings (
  id integer primary key default 1,
  site_name text not null default 'HUSSEIN',
  role text not null default 'Video Editor & Graphic Designer',
  email text not null default 'husseinreda447@gmail.com',
  whatsapp text not null default '201156262423',
  instagram text not null default 'https://www.instagram.com/ae_hussein/',
  logo_url text not null default '',
  logo_path text not null default '',
  updated_at timestamptz not null default now(),
  constraint site_settings_singleton check (id = 1)
);

alter table public.site_settings add column if not exists site_name text;
alter table public.site_settings add column if not exists role text;
alter table public.site_settings add column if not exists email text;
alter table public.site_settings add column if not exists whatsapp text;
alter table public.site_settings add column if not exists instagram text;
alter table public.site_settings add column if not exists logo_url text;
alter table public.site_settings add column if not exists logo_path text;
alter table public.site_settings add column if not exists updated_at timestamptz;

update public.site_settings
set
  site_name = coalesce(nullif(site_name,''), 'HUSSEIN'),
  role = coalesce(nullif(role,''), 'Video Editor & Graphic Designer'),
  email = coalesce(nullif(email,''), 'husseinreda447@gmail.com'),
  whatsapp = coalesce(nullif(whatsapp,''), '201156262423'),
  instagram = coalesce(nullif(instagram,''), 'https://www.instagram.com/ae_hussein/'),
  logo_url = coalesce(logo_url,''),
  logo_path = coalesce(logo_path,''),
  updated_at = coalesce(updated_at, now())
where id = 1;

-- If this is a fresh table, insert the singleton row.
insert into public.site_settings
  (id, site_name, role, email, whatsapp, instagram, logo_url, logo_path)
values
  (1, 'HUSSEIN', 'Video Editor & Graphic Designer',
   'husseinreda447@gmail.com', '201156262423',
   'https://www.instagram.com/ae_hussein/', '', '')
on conflict (id) do nothing;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'video',
  cat text not null default '',
  year text not null default '2026',
  description text not null default '',
  media_type text not null check (media_type in ('video','image')),
  media_url text not null,
  media_path text not null,
  cover_url text not null default '',
  cover_path text not null default '',
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects add column if not exists published boolean not null default true;
alter table public.projects add column if not exists sort_order integer not null default 0;
alter table public.projects add column if not exists updated_at timestamptz not null default now();
alter table public.projects add column if not exists media_path text;
alter table public.projects add column if not exists cover_path text;
alter table public.projects add column if not exists category text;
alter table public.projects add column if not exists cat text;
alter table public.projects add column if not exists year text;
alter table public.projects add column if not exists description text;

-- Existing projects, if any, are intentionally not displayed unless published=true.
-- To start with a completely empty portfolio, delete old rows manually if needed:
-- delete from public.projects;

-- =========================================================
-- 2) Updated-at trigger
-- =========================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

-- =========================================================
-- 3) Row Level Security
-- =========================================================

alter table public.site_settings enable row level security;
alter table public.projects enable row level security;

-- Site settings are public-readable; only the owner can write.
drop policy if exists "public can read settings" on public.site_settings;
create policy "public can read settings"
on public.site_settings
for select
to anon, authenticated
using (true);

drop policy if exists "owner can insert settings" on public.site_settings;
create policy "owner can insert settings"
on public.site_settings
for insert
to authenticated
with check (lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com');

drop policy if exists "owner can update settings" on public.site_settings;
create policy "owner can update settings"
on public.site_settings
for update
to authenticated
using (lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com')
with check (lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com');

drop policy if exists "owner can delete settings" on public.site_settings;
create policy "owner can delete settings"
on public.site_settings
for delete
to authenticated
using (lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com');

-- Public/anonymous visitors can only SELECT published projects.
drop policy if exists "public can read published projects" on public.projects;
create policy "public can read published projects"
on public.projects
for select
to anon
using (published = true);

-- Authenticated users can read published projects, while the owner can read drafts too.
drop policy if exists "authenticated can read projects" on public.projects;
create policy "authenticated can read projects"
on public.projects
for select
to authenticated
using (
  published = true
  or lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com'
);

drop policy if exists "owner can insert projects" on public.projects;
create policy "owner can insert projects"
on public.projects
for insert
to authenticated
with check (lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com');

drop policy if exists "owner can update projects" on public.projects;
create policy "owner can update projects"
on public.projects
for update
to authenticated
using (lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com')
with check (lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com');

drop policy if exists "owner can delete projects" on public.projects;
create policy "owner can delete projects"
on public.projects
for delete
to authenticated
using (lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com');

-- =========================================================
-- 4) Storage bucket: portfolio
-- =========================================================

insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do update set public = true;

drop policy if exists "public can read portfolio files" on storage.objects;
create policy "public can read portfolio files"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'portfolio');

drop policy if exists "owner can upload portfolio files" on storage.objects;
create policy "owner can upload portfolio files"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'portfolio'
  and lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com'
);

drop policy if exists "owner can update portfolio files" on storage.objects;
create policy "owner can update portfolio files"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'portfolio'
  and lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com'
)
with check (
  bucket_id = 'portfolio'
  and lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com'
);

drop policy if exists "owner can delete portfolio files" on storage.objects;
create policy "owner can delete portfolio files"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'portfolio'
  and lower(coalesce(auth.jwt() ->> 'email','')) = 'husseinreda447@gmail.com'
);

-- =========================================================
-- 5) Recommended cleanup for the previous demo version
-- =========================================================
-- The new frontend never uses the old "portfolio-media" bucket.
-- If you already have demo rows/files from the previous version,
-- remove them from the old bucket and/or run:
-- delete from public.projects;
--
-- Do NOT put a service_role key in the frontend.
-- The Vercel build uses:
-- VITE_SUPABASE_URL
-- VITE_SUPABASE_PUBLISHABLE_KEY
