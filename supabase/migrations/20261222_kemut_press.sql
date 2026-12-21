-- ============================================================
-- KEMUT PRESS — Digital Newspaper Publishing Studio Schema
-- Additive, isolated, non-destructive migration for Supabase.
-- ============================================================

-- 1. Newspaper Publications (Single Article & Multi-Article Editions)
create table if not exists press_publications (
  id uuid primary key default uuid_generate_v4(),
  mode text not null check (mode in ('single', 'edition')) default 'single',
  title text not null,
  edition_title text,
  edition_number text,
  volume_label text default 'Edisi Digital & Cetak',
  publication_date date not null default current_date,
  status text not null check (status in ('draft', 'published', 'archived')) default 'draft',
  paper_size text not null check (paper_size in ('A4', 'A3')) default 'A4',
  orientation text not null check (orientation in ('portrait', 'landscape')) default 'portrait',
  archetype text not null default 'auto',
  template_key text not null default 'modern_editorial',
  primary_article_id uuid references articles(id) on delete set null,
  layout_config jsonb not null default '{}'::jsonb,
  snapshot_pages jsonb,
  cover_image_url text,
  created_by text,
  published_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_press_publications_mode_status
  on press_publications (mode, status, updated_at desc);

-- 2. Edition-to-Article References (preserves single source of truth in `articles`)
create table if not exists press_publication_articles (
  id uuid primary key default uuid_generate_v4(),
  publication_id uuid references press_publications(id) on delete cascade not null,
  article_id uuid references articles(id) on delete set null,
  article_slug text,
  cached_title text not null,
  position integer not null default 0,
  role text not null check (role in ('headline', 'supporting', 'section')) default 'section',
  section_label text,
  custom_headline text,
  custom_subheadline text,
  article_layout_override text,
  source_updated_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists idx_press_pub_articles_order
  on press_publication_articles (publication_id, position asc);

-- 3. Reusable Newspaper Templates
create table if not exists press_templates (
  id uuid primary key default uuid_generate_v4(),
  key text unique not null,
  name text not null,
  description text,
  archetype text not null default 'multi_column',
  config jsonb not null default '{}'::jsonb,
  is_system boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 4. Export History & Generated Asset Records
create table if not exists press_exports (
  id uuid primary key default uuid_generate_v4(),
  publication_id uuid references press_publications(id) on delete set null,
  publication_title text not null,
  format text not null,
  paper_size text,
  page_count integer not null default 1,
  file_name text not null,
  file_size_bytes integer,
  storage_url text,
  exported_by text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_press_exports_created
  on press_exports (created_at desc);

-- 5. Studio Global Settings
create table if not exists press_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY (Private Editorial Studio)
-- Public visitors cannot access unpublished newspaper drafts,
-- export history, or internal publishing configurations.
-- ============================================================
alter table press_publications enable row level security;
alter table press_publication_articles enable row level security;
alter table press_templates enable row level security;
alter table press_exports enable row level security;
alter table press_settings enable row level security;

drop policy if exists "Authenticated manage press_publications" on press_publications;
create policy "Authenticated manage press_publications" on press_publications
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated manage press_publication_articles" on press_publication_articles;
create policy "Authenticated manage press_publication_articles" on press_publication_articles
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated manage press_templates" on press_templates;
create policy "Authenticated manage press_templates" on press_templates
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated manage press_exports" on press_exports;
create policy "Authenticated manage press_exports" on press_exports
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated manage press_settings" on press_settings;
create policy "Authenticated manage press_settings" on press_settings
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
