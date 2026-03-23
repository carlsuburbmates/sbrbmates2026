-- ============================================================
-- Suburbmates — Supabase Database Schema
-- Run this in Supabase Studio → SQL Editor
-- ============================================================

-- Enable UUID extension (usually already enabled)
create extension if not exists "pgcrypto";

-- ============================================================
-- PROFILES — Creator accounts (linked to auth.users)
-- ============================================================
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  name         text not null,
  bio          text,
  avatar_url   text,
  slug         text unique not null,
  region_id    text,                          -- matches REGIONS slug (e.g. 'inner-metro')
  has_abn      boolean not null default false,
  is_featured  boolean not null default false,
  status       text not null default 'draft' check (status in ('draft', 'published')),
  created_at   timestamptz not null default now()
);

-- RLS
alter table public.profiles enable row level security;

-- Anyone can read published profiles
create policy "Public can read published profiles"
  on public.profiles for select
  using (status = 'published');

-- Creators can read their own (even draft)
create policy "Creators can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Creators can insert their own profile
create policy "Creators can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Creators can update their own profile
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
  external_url   text not null,              -- never exposed directly to browser
  category       text not null,              -- matches CATEGORIES slug
  category_other text,                       -- only populated when category = 'other'
  published      boolean not null default false,
  created_at     timestamptz not null default now()
);

-- RLS
alter table public.products enable row level security;

-- Anyone can read published products
create policy "Public can read published products"
  on public.products for select
  using (published = true);

-- Creators can read all their own products (including drafts)
create policy "Creators can read own products"
  on public.products for select
  using (
    exists (
      select 1 from public.profiles
      where id = products.profile_id and id = auth.uid()
    )
  );

-- Creators can insert products for their own profile
create policy "Creators can insert own products"
  on public.products for insert
  with check (
    exists (
      select 1 from public.profiles
      where id = products.profile_id and id = auth.uid()
    )
  );

-- Creators can update their own products
create policy "Creators can update own products"
  on public.products for update
  using (
    exists (
      select 1 from public.profiles
      where id = products.profile_id and id = auth.uid()
    )
  );

-- Creators can delete their own products
create policy "Creators can delete own products"
  on public.products for delete
  using (
    exists (
      select 1 from public.profiles
      where id = products.profile_id and id = auth.uid()
    )
  );

-- ============================================================
-- OUTBOUND_CLICKS — Click tracking (written by API server)
-- ============================================================
create table if not exists public.outbound_clicks (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  clicked_at  timestamptz not null default now()
);

-- RLS — service role only (API server uses anon key but with insert policy)
alter table public.outbound_clicks enable row level security;

-- Allow anon to insert (tracked server-side via API, not direct browser access)
create policy "Anon can insert clicks"
  on public.outbound_clicks for insert
  with check (true);

-- Creators can read click counts for their own products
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
-- INDEXES for performance
-- ============================================================
create index if not exists idx_profiles_slug on public.profiles(slug);
create index if not exists idx_profiles_region on public.profiles(region_id);
create index if not exists idx_profiles_status on public.profiles(status);
create index if not exists idx_products_profile_id on public.products(profile_id);
create index if not exists idx_products_category on public.products(category);
create index if not exists idx_outbound_clicks_product_id on public.outbound_clicks(product_id);

-- ============================================================
-- Auto-create profile on signup (optional trigger)
-- Removes the need for a separate profile creation step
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

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
