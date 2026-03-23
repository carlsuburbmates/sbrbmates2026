import { createClient } from '@supabase/supabase-js';

const envA = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const envB = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const isUrl = (v?: string) => typeof v === 'string' && v.startsWith('https://');

const supabaseUrl = isUrl(envA) ? envA : isUrl(envB) ? envB : undefined;
const supabaseAnonKey = isUrl(envA) ? envB : isUrl(envB) ? envA : undefined;

export const supabaseConfigured = !!supabaseUrl && !!supabaseAnonKey;

if (!supabaseConfigured) {
  console.warn('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — data fetching will be disabled.');
}

export const supabase = createClient(
  supabaseUrl ?? 'https://placeholder.supabase.co',
  supabaseAnonKey ?? 'placeholder-anon-key'
);

export type SocialLink = { label: string; url: string };

export type Profile = {
  id: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  cover_image_url: string | null;
  social_links: SocialLink[];
  slug: string;
  region_id: string | null;
  has_abn: boolean;
  is_featured: boolean;
  status: 'draft' | 'published';
  created_at: string;
};

export type Product = {
  id: string;
  profile_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  external_url: string;
  category: string;
  category_other: string | null;
  published: boolean;
  created_at: string;
};
