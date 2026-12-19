-- ============================================================
-- KEMUTNEWS: Non-Intrusive Brand Partnership & Ad Slots
-- ============================================================

create table if not exists brand_ads (
  id uuid primary key default uuid_generate_v4(),
  brand_name text not null,
  title text not null,
  description text,
  badge_label text not null default 'Mitra Brand',
  image_url text,
  target_url text not null,
  cta_text text not null default 'Kunjungi Mitra',
  placement text not null default 'homepage_sidebar',
  is_active boolean not null default true,
  priority integer not null default 0,
  start_date date,
  end_date date,
  view_count integer not null default 0,
  click_count integer not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_brand_ads_active_placement
  on brand_ads (is_active, placement, priority desc, created_at desc);

alter table brand_ads enable row level security;

drop policy if exists "Public read active brand_ads" on brand_ads;
create policy "Public read active brand_ads"
  on brand_ads for select
  using (is_active = true);

drop policy if exists "Authenticated manage brand_ads" on brand_ads;
create policy "Authenticated manage brand_ads"
  on brand_ads for all
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Fungsi aman untuk mencatat jumlah klik dari pengunjung tanpa memberi izin UPDATE anonim ke tabel
create or replace function increment_brand_ad_click(ad_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update brand_ads
  set click_count = coalesce(click_count, 0) + 1
  where id = ad_id and is_active = true;
end;
$$;

grant execute on function increment_brand_ad_click(uuid) to anon, authenticated;
