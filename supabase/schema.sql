-- ============================================================
-- Suburbmates — Supabase Database Schema
-- Run this in Supabase Studio → SQL Editor
-- ============================================================

create extension if not exists "pgcrypto";

-- ============================================================
-- REGIONS — Melbourne metro regions (seed data)
-- ============================================================
create table if not exists public.regions (
  id                serial primary key,
  name              text not null,
  slug              text unique not null,
  featured_slots_cap integer not null default 3
);

-- Seed the 6 regions
insert into public.regions (slug, name, featured_slots_cap) values
  ('inner-metro',     'Inner Metro',      3),
  ('inner-south-east','Inner South-east', 3),
  ('western',         'Western',          3),
  ('northern',        'Northern',         3),
  ('eastern',         'Eastern',          3),
  ('southern',        'Southern',         3)
on conflict (slug) do nothing;

-- RLS — read-only for everyone
alter table public.regions enable row level security;
create policy "Anyone can read regions"
  on public.regions for select using (true);

-- ============================================================
-- PROFILES — Creator accounts (linked to auth.users)
-- ============================================================
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  name         text not null,
  bio          text,
  avatar_url   text,
  slug         text unique not null,
  region_id    text references public.regions(slug),
  has_abn      boolean not null default false,
  is_featured  boolean not null default false,
  status       text not null default 'draft' check (status in ('draft', 'published')),
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Public can read published profiles"
  on public.profiles for select
  using (status = 'published');

create policy "Creators can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Creators can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Creators can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================================
-- PRODUCTS — Creator drops / offers
-- ============================================================
create table if not exists public.products (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles(id) on delete cascade,
  title          text not null,
  description    text,
  image_url      text,
  external_url   text not null,
  category       text not null,
  category_other text,
  published      boolean not null default false,
  created_at     timestamptz not null default now()
);

alter table public.products enable row level security;

create policy "Public can read published products"
  on public.products for select
  using (published = true);

create policy "Creators can read own products"
  on public.products for select
  using (
    exists (
      select 1 from public.profiles
      where id = products.profile_id and id = auth.uid()
    )
  );

create policy "Creators can insert own products"
  on public.products for insert
  with check (
    exists (
      select 1 from public.profiles
      where id = products.profile_id and id = auth.uid()
    )
  );

create policy "Creators can update own products"
  on public.products for update
  using (
    exists (
      select 1 from public.profiles
      where id = products.profile_id and id = auth.uid()
    )
  );

create policy "Creators can delete own products"
  on public.products for delete
  using (
    exists (
      select 1 from public.profiles
      where id = products.profile_id and id = auth.uid()
    )
  );

-- ============================================================
-- OUTBOUND_CLICKS — Click tracking (server-side only)
-- ============================================================
create table if not exists public.outbound_clicks (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  created_at  timestamptz not null default now()
);

alter table public.outbound_clicks enable row level security;

create policy "Anon can insert clicks"
  on public.outbound_clicks for insert
  with check (true);

create policy "Creators can read own product clicks"
  on public.outbound_clicks for select
  using (
    exists (
      select 1 from public.products p
      join public.profiles pr on p.profile_id = pr.id
      where p.id = outbound_clicks.product_id and pr.id = auth.uid()
    )
  );

-- ============================================================
-- WAITLIST — Email capture when featured slots are full
-- ============================================================
create table if not exists public.waitlist (
  id         uuid primary key default gen_random_uuid(),
  email      text not null,
  region_id  text references public.regions(slug),
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

create policy "Anyone can join waitlist"
  on public.waitlist for insert
  with check (true);

-- ============================================================
-- INDEXES
-- ============================================================
create index if not exists idx_profiles_slug      on public.profiles(slug);
create index if not exists idx_profiles_region    on public.profiles(region_id);
create index if not exists idx_profiles_status    on public.profiles(status);
create index if not exists idx_products_profile   on public.products(profile_id);
create index if not exists idx_products_category  on public.products(category);
create index if not exists idx_clicks_product     on public.outbound_clicks(product_id);

-- ============================================================
-- TRIGGER: Auto-create profile on signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, slug)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    lower(regexp_replace(
      coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
      '[^a-z0-9]+', '-', 'g'
    )) || '-' || substr(new.id::text, 1, 6)
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
