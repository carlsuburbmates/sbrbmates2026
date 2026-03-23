-- ============================================================
-- Suburbmates — Schema Addendum (Task #2)
-- Paste into Supabase Studio → SQL Editor
-- Safe to run multiple times (IF NOT EXISTS guards)
-- ============================================================

alter table public.profiles
  add column if not exists cover_image_url text,
  add column if not exists social_links    jsonb not null default '[]'::jsonb;
