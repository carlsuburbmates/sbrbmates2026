import { useLocation } from 'wouter';
import { REGIONS, CATEGORIES } from '@/lib/constants';
import { useProfiles } from '@/hooks/use-directory';
import { CreatorCard } from '@/components/cards';
import { Badge } from '@/components/ui-elements';
import { useEffect, useState } from 'react';

export default function Browse() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const regionParam = searchParams.get('region');
  const categoryParam = searchParams.get('category');
  const queryParam = searchParams.get('q');

  const { data: profiles, isLoading } = useProfiles({ 
    region: regionParam || undefined, 
    category: categoryParam || undefined 
  });

  // Client side search filter
  const filteredProfiles = profiles?.all.filter(p => {
    if (!queryParam) return true;
    const q = queryParam.toLowerCase();
    return p.name.toLowerCase().includes(q) || 
           (p.bio && p.bio.toLowerCase().includes(q)) ||
           p.products?.some(prod => prod.category.toLowerCase().includes(q));
  }) || [];

  return (
    <div className="flex flex-col px-4 py-8">
      
      <div className="mb-8">
        <h1 className="text-4xl md:text-5xl mb-2">DIRECTORY</h1>
        {queryParam && <p className="text-muted-foreground uppercase tracking-widest text-sm">Searching for: <span className="text-foreground font-bold">"{queryParam}"</span></p>}
      </div>

      {/* HORIZONTAL FILTERS */}
      <div className="flex flex-col gap-4 mb-8">
        <div className="flex overflow-x-auto no-scrollbar gap-2 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
          <Badge variant="default" className="bg-transparent border-0 text-muted-foreground shrink-0 self-center">REGION</Badge>
          <a href="/browse" className={`shrink-0 text-xs font-bold uppercase tracking-widest px-4 py-2 brutalist-border transition-colors ${!regionParam ? 'bg-foreground text-background' : 'hover:border-foreground'}`}>
            All
          </a>
          {REGIONS.map(r => (
            <a 
              key={r.id} 
              href={`/browse?region=${r.slug}${categoryParam ? `&category=${categoryParam}` : ''}`}
              className={`shrink-0 text-xs font-bold uppercase tracking-widest px-4 py-2 brutalist-border transition-colors ${regionParam === r.slug ? 'bg-primary text-primary-foreground border-primary' : 'hover:border-foreground'}`}
            >
              {r.name}
            </a>
          ))}
        </div>

        <div className="flex overflow-x-auto no-scrollbar gap-2 pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
          <Badge variant="default" className="bg-transparent border-0 text-muted-foreground shrink-0 self-center">DISCIPLINE</Badge>
          <a href={`/browse${regionParam ? `?region=${regionParam}` : ''}`} className={`shrink-0 text-xs font-bold uppercase tracking-widest px-4 py-2 brutalist-border transition-colors ${!categoryParam ? 'bg-foreground text-background' : 'hover:border-foreground'}`}>
            All
          </a>
          {CATEGORIES.map(c => (
             <a 
             key={c.id} 
             href={`/browse?category=${c.slug}${regionParam ? `&region=${regionParam}` : ''}`}
             className={`shrink-0 text-xs font-bold uppercase tracking-widest px-4 py-2 brutalist-border transition-colors ${categoryParam === c.slug ? 'bg-foreground text-background border-foreground' : 'hover:border-foreground'}`}
           >
             {c.name}
           </a>
          ))}
        </div>
      </div>

      {/* GRID */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="h-64 bg-secondary animate-pulse brutalist-border" />)}
        </div>
      ) : filteredProfiles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProfiles.map(p => (
            <CreatorCard key={p.id} profile={p} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center flex flex-col items-center brutalist-border border-dashed">
          <h3 className="text-2xl mb-2">NO CREATORS FOUND</h3>
          <p className="text-muted-foreground uppercase tracking-widest text-sm">Try adjusting your filters.</p>
          <a href="/browse" className="mt-6 uppercase text-xs font-bold text-primary hover:underline">Reset Filters</a>
        </div>
      )}
    </div>
  );
}
