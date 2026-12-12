-- ============================================================
-- KEMUTNEWS 2.0 — Hybrid Editorial System & Dynamic Article Builder
-- Additive, non-destructive migration for Supabase (PostgreSQL)
-- Safe to run multiple times (uses IF NOT EXISTS / OR REPLACE).
-- ============================================================

-- 1. Extend existing `articles` table safely
alter table articles add column if not exists subheadline text;
alter table articles add column if not exists tags jsonb default '[]'::jsonb;
alter table articles add column if not exists image_caption text;
alter table articles add column if not exists image_credit text;
alter table articles add column if not exists seo_title text;
alter table articles add column if not exists meta_description text;
alter table articles add column if not exists canonical_url text;
alter table articles add column if not exists editorial_status text default 'published';
alter table articles add column if not exists template_key text;
alter table articles add column if not exists blocks jsonb default '[]'::jsonb;
alter table articles add column if not exists sources jsonb default '[]'::jsonb;
alter table articles add column if not exists checklist jsonb default '{}'::jsonb;
alter table articles add column if not exists update_history jsonb default '[]'::jsonb;
alter table articles add column if not exists scheduled_at timestamptz;
alter table articles add column if not exists updated_at timestamptz default now();

create index if not exists idx_articles_status on articles(editorial_status);
create index if not exists idx_articles_scheduled on articles(scheduled_at);

-- 2. Custom & reusable editorial templates
create table if not exists article_templates (
  id uuid primary key default uuid_generate_v4(),
  key text unique not null,
  name text not null,
  description text,
  category_slug text,
  recommended_length text,
  blocks jsonb not null default '[]'::jsonb,
  is_system boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Article revision history
create table if not exists article_revisions (
  id uuid primary key default uuid_generate_v4(),
  article_id uuid references articles(id) on delete cascade not null,
  version_number int not null default 1,
  title text not null,
  subheadline text,
  excerpt text,
  content text,
  blocks jsonb default '[]'::jsonb,
  editorial_status text,
  editor_email text,
  change_note text,
  created_at timestamptz default now()
);

create index if not exists idx_article_revisions_article on article_revisions(article_id, created_at desc);

-- 4. Editorial reviews & workflow comments
create table if not exists editorial_reviews (
  id uuid primary key default uuid_generate_v4(),
  article_id uuid references articles(id) on delete cascade not null,
  from_status text,
  to_status text not null,
  reviewer_email text,
  notes text,
  checklist jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_editorial_reviews_article on editorial_reviews(article_id, created_at desc);

-- 5. Media asset metadata index
create table if not exists media_assets (
  id uuid primary key default uuid_generate_v4(),
  storage_path text unique not null,
  public_url text not null,
  folder text default 'articles',
  file_name text not null,
  alt_text text,
  caption text,
  credit text,
  mime_type text,
  uploaded_by text,
  created_at timestamptz default now()
);

-- 6. Row Level Security
alter table article_templates enable row level security;
alter table article_revisions enable row level security;
alter table editorial_reviews enable row level security;
alter table media_assets enable row level security;

-- Update public read policy on articles so unpublished drafts are protected
drop policy if exists "Public read articles" on articles;
create policy "Public read published articles" on articles
  for select using (
    auth.role() = 'authenticated'
    or (
      (editorial_status is null or editorial_status = 'published')
      and (scheduled_at is null or scheduled_at <= now())
    )
  );

drop policy if exists "Public read templates" on article_templates;
create policy "Public read templates" on article_templates
  for select using (true);

drop policy if exists "Authenticated manage templates" on article_templates;
create policy "Authenticated manage templates" on article_templates
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated manage revisions" on article_revisions;
create policy "Authenticated manage revisions" on article_revisions
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated manage reviews" on editorial_reviews;
create policy "Authenticated manage reviews" on editorial_reviews
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Public read media_assets" on media_assets;
create policy "Public read media_assets" on media_assets
  for select using (true);

drop policy if exists "Authenticated manage media_assets" on media_assets;
create policy "Authenticated manage media_assets" on media_assets
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
