import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, type Profile, type Product } from '@/lib/supabase';
import { getDailyDateString, hashForSort } from '@/lib/utils';
import { REGIONS } from '@/lib/constants';

// --- STATS ---
export function useDirectoryStats() {
  return useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const { count: creatorCount, error: err1 } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'published');
        
      const { count: productCount, error: err2 } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('published', true);

      if (err1 || err2) throw new Error('Failed to fetch stats');
      return { creators: creatorCount || 0, products: productCount || 0 };
    }
  });
}

// --- PROFILES ---
export function useProfiles(filters?: { region?: string; category?: string }) {
  return useQuery({
    queryKey: ['profiles', filters],
    queryFn: async () => {
      let query = supabase.from('profiles').select('*, products(id, category)').eq('status', 'published');
      
      if (filters?.region) {
        query = query.eq('region_id', filters.region);
      }
      
      const { data, error } = await query;
      if (error) throw error;

      let profiles = data as (Profile & { products: { id: string, category: string }[] })[];

      // Client-side category filtering since it's on the relation
      if (filters?.category) {
        profiles = profiles.filter(p => 
          p.products.some(prod => prod.category === filters.category)
        );
      }

      // Separate featured and sort non-featured
      const featured = profiles.filter(p => p.is_featured);
      const nonFeatured = profiles.filter(p => !p.is_featured);

      // Featured: randomise on every page load (spec §13.3)
      for (let i = featured.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [featured[i], featured[j]] = [featured[j], featured[i]];
      }

      // Non-featured: deterministic daily shuffle
      const day = getDailyDateString();
      nonFeatured.sort((a, b) => hashForSort(day + a.id) - hashForSort(day + b.id));

      return { featured, all: [...featured, ...nonFeatured] };
    }
  });
}

export function useProfile(slug: string) {
  return useQuery({
    queryKey: ['profile', slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*, products(*)')
        .eq('slug', slug)
        .single();
      if (error) throw error;
      return data as Profile & { products: Product[] };
    },
    enabled: !!slug
  });
}

export function useMyProfile(userId: string | undefined) {
  return useQuery({
    queryKey: ['profile', 'me', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (error && error.code !== 'PGRST116') throw error;
      return data as Profile | null;
    },
    enabled: !!userId
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (updates: Partial<Profile> & { id: string }) => {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(updates)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['profile', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['profile', data.slug] });
    }
  });
}

// --- PRODUCTS ---
export function useMyProducts(profileId: string | undefined) {
  return useQuery({
    queryKey: ['products', 'me', profileId],
    queryFn: async () => {
      if (!profileId) return [];
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('profile_id', profileId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Product[];
    },
    enabled: !!profileId
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (product: Omit<Product, 'id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('products')
        .insert(product)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    }
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Product> & { id: string }) => {
      const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    }
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    }
  });
}

// --- WAITLIST ---
export function useRegionCapacity(regionSlug: string) {
  return useQuery({
    queryKey: ['region-capacity', regionSlug],
    queryFn: async () => {
      const region = REGIONS.find(r => r.slug === regionSlug);
      if (!region) return { isFull: false, count: 0, cap: 3 };
      
      const { count, error } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('region_id', regionSlug)
        .eq('is_featured', true);
        
      if (error) throw error;
      return { isFull: (count || 0) >= region.featuredSlotsCap, count: count || 0, cap: region.featuredSlotsCap };
    }
  });
}

export function useJoinWaitlist() {
  return useMutation({
    mutationFn: async ({ email, regionId }: { email: string; regionId: string }) => {
      const { error } = await supabase
        .from('waitlist')
        .insert({ email, region_id: regionId });
      if (error) throw error;
    }
  });
}
