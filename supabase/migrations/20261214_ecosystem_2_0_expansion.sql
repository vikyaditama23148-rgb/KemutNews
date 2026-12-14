-- ============================================================
-- KEMUTNEWS 2.0 — International Digital Publishing & Knowledge Ecosystem
-- Safe, additive, non-destructive PostgreSQL migration for Supabase.
-- Preserves all existing tables, rows, URLs, and auth policies.
-- ============================================================

-- 1. Extended columns on articles (hybrid divisions, 14 types, i18n, SEO, graph links)
alter table articles add column if not exists division text default 'newsroom';
alter table articles add column if not exists article_type text default 'straight_news';
alter table articles add column if not exists focus_keyword text;
alter table articles add column if not exists language text default 'id';
alter table articles add column if not exists robots_directive text default 'index, follow';
alter table articles add column if not exists topic_slugs jsonb default '[]'::jsonb;
alter table articles add column if not exists entity_slugs jsonb default '[]'::jsonb;
alter table articles add column if not exists translation_slug text;
alter table articles add column if not exists translation_lang text;

create index if not exists idx_articles_division on articles(division);
create index if not exists idx_articles_language on articles(language);

-- 2. Extended columns on authors (Author Authority System)
alter table authors add column if not exists slug text;
alter table authors add column if not exists expertise text;
alter table authors add column if not exists affiliation text;
alter table authors add column if not exists credentials text;
alter table authors add column if not exists social_links jsonb default '{}'::jsonb;
alter table authors add column if not exists joined_at date default current_date;

create unique index if not exists idx_authors_slug on authors(slug) where slug is not null;

-- 3. Extended SEO columns on categories
alter table categories add column if not exists seo_title text;
alter table categories add column if not exists meta_description text;
alter table categories add column if not exists division text default 'newsroom';

-- 4. Topic Clusters (Topical Authority)
create table if not exists topics (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  description text,
  division text default 'knowledge',
  subtopics jsonb default '[]'::jsonb,
  seo_title text,
  meta_description text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 5. Knowledge Graph Entities
create table if not exists entities (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name text not null,
  entity_type text default 'concept',
  summary text,
  description text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_entities_type on entities(entity_type);

-- 6. SEO 301/302 Redirects
create table if not exists redirects (
  id uuid primary key default uuid_generate_v4(),
  source_path text unique not null,
  target_path text not null,
  status_code int not null default 301,
  hits int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz default now()
);

-- 7. Newsroom Role-Based Access Control (RBAC)
create table if not exists newsroom_roles (
  id uuid primary key default uuid_generate_v4(),
  email text unique not null,
  display_name text,
  role_key text not null default 'editor',
  can_publish boolean not null default true,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 8. Row Level Security
alter table topics enable row level security;
alter table entities enable row level security;
alter table redirects enable row level security;
alter table newsroom_roles enable row level security;

drop policy if exists "Public read topics" on topics;
create policy "Public read topics" on topics for select using (true);
drop policy if exists "Authenticated manage topics" on topics;
create policy "Authenticated manage topics" on topics
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public read entities" on entities;
create policy "Public read entities" on entities for select using (true);
drop policy if exists "Authenticated manage entities" on entities;
create policy "Authenticated manage entities" on entities
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public read active redirects" on redirects;
create policy "Public read active redirects" on redirects for select using (true);
drop policy if exists "Authenticated manage redirects" on redirects;
create policy "Authenticated manage redirects" on redirects
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated manage newsroom_roles" on newsroom_roles;
create policy "Authenticated manage newsroom_roles" on newsroom_roles
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
