-- Run in Supabase SQL Editor. This schema is a starter; review RLS before production.
create extension if not exists pgcrypto;
create extension if not exists citext;

create table if not exists public.startups (
  id text primary key,
  name text not null,
  handle text,
  category text not null default 'Other',
  description text,
  followers bigint not null default 0 check (followers >= 0),
  growth text,
  founded text,
  stage text,
  location text,
  website text,
  founder text,
  "founderHandle" text,
  signal text,
  verified boolean not null default false,
  "lastChecked" text,
  sources text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists startups_category_idx on public.startups(category);
create index if not exists startups_followers_idx on public.startups(followers desc);
create index if not exists startups_name_idx on public.startups using gin (to_tsvector('english', coalesce(name,'') || ' ' || coalesce(description,'')));

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  company text,
  use_case text,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key,
  name text not null,
  tagline text not null,
  description text not null,
  stage text not null default 'In development',
  image_urls text[] not null default '{}',
  video_urls text[] not null default '{}',
  social_urls text[] not null default '{}',
  published boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_published_order_idx
  on public.projects(published, sort_order);

create table if not exists public.project_signups (
  id uuid primary key default gen_random_uuid(),
  project_id text references public.projects(id) on delete set null,
  project_name text not null,
  email citext not null,
  consented_at timestamptz not null,
  consent_source text not null,
  unsubscribe_token text not null unique,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(project_id, email)
);

create index if not exists project_signups_active_idx
  on public.project_signups(project_id, consented_at desc)
  where unsubscribed_at is null;

create table if not exists public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  project_id text references public.projects(id) on delete set null,
  project_name text not null,
  subject text not null,
  message text not null,
  status text not null check (status in ('sending', 'sent', 'partial', 'failed')),
  target_count integer not null check (target_count >= 0),
  sent_count integer not null default 0 check (sent_count >= 0),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists email_campaigns_recent_idx
  on public.email_campaigns(created_at desc);

insert into public.projects
  (id, name, tagline, description, stage, published, sort_order)
values
  ('flosser', 'FLOSSER', 'A project in the IAH portfolio',
   'FLOSSER is part of Infinity Axis Holding''s growing project portfolio. More details will be shared as the project develops.',
   'In development', true, 1),
  ('nfc-rfid-security', 'NFC & RFID security', 'Protection for connected, everyday products',
   'Research and development focused on protecting NFC and RFID-enabled products and the information they carry.',
   'Research & development', true, 2),
  ('edc-leather', 'EDC & leather goods', 'Purposeful products for everyday carry',
   'Designing practical EDC and leather products, including concepts with an emphasis on protection and thoughtful details.',
   'In development', true, 3),
  ('games', 'Games', 'Interactive ideas and experiences',
   'IAH explores game concepts alongside physical products, security technology, and new startup ideas.',
   'Exploration', true, 4)
on conflict (id) do nothing;

-- Public read-only directory access. Only enable if all columns are intended to be public.
alter table public.startups enable row level security;
drop policy if exists "Public can read startups" on public.startups;
create policy "Public can read startups" on public.startups for select to anon, authenticated using (true);

-- Do not expose lead records to public clients.
alter table public.leads enable row level security;
-- Inserts are performed by the server route using the configured key.
-- For production, use a server-only SUPABASE_SERVICE_ROLE_KEY in a server route,
-- never expose it with a NEXT_PUBLIC_ prefix, and add rate limiting / abuse protection.

alter table public.projects enable row level security;
drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
  on public.projects for select to anon, authenticated using (published = true);

alter table public.project_signups enable row level security;
-- Email contacts are read and written only by server routes using the service role key.
alter table public.email_campaigns enable row level security;
-- Campaign records are only accessible to server routes using the service role key.

insert into storage.buckets (id, name, public)
values ('project-media', 'project-media', true)
on conflict (id) do nothing;

drop policy if exists "Public can read project media" on storage.objects;
create policy "Public can read project media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'project-media');
