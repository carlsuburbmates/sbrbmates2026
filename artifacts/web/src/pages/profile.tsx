import { useParams } from 'react-router-dom';
import { useProfile } from '@/hooks/use-directory';
import { REGIONS } from '@/lib/constants';
import { ProductCard } from '@/components/cards';
import { Badge } from '@/components/ui-elements';
import { ShieldCheck, Star, MapPin } from 'lucide-react';
import NotFound from './not-found';

export default function CreatorProfile() {
  const { slug } = useParams<{ slug: string }>();
  const { data: profile, isLoading, error } = useProfile(slug || '');

  if (isLoading) return <div className="p-8 text-center uppercase tracking-widest animate-pulse">Loading Profile...</div>;
  if (error || !profile) return <NotFound />;

  const region = REGIONS.find(r => r.slug === profile.region_id)?.name;
  const publishedProducts = profile.products?.filter(p => p.published) || [];

  return (
    <div className="flex flex-col gap-12 px-4 py-8">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row gap-8 items-start md:items-center bg-card brutalist-border p-6 md:p-10 relative overflow-hidden">
        {profile.is_featured && (
          <div className="absolute top-0 right-0 bg-primary text-primary-foreground font-bold px-4 py-2 uppercase tracking-widest text-xs flex items-center gap-2">
            <Star className="w-4 h-4 fill-current" /> FEATURED
          </div>
        )}

        <div className="w-32 h-32 md:w-48 md:h-48 shrink-0 bg-secondary brutalist-border">
           {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display text-6xl text-muted-foreground">
                {profile.name.charAt(0)}
              </div>
            )}
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="text-4xl md:text-6xl font-display font-black break-words">{profile.name}</h1>
            {profile.has_abn && (
              <Badge variant="outline" className="border-primary text-primary flex items-center gap-1 text-xs px-2 py-1">
                <ShieldCheck className="w-3 h-3" /> VERIFIED ABN
              </Badge>
            )}
          </div>
          
          {region && (
            <div className="flex items-center gap-1 text-muted-foreground uppercase tracking-widest text-sm mb-6">
              <MapPin className="w-4 h-4" /> {region}
            </div>
          )}

          <p className="text-lg max-w-2xl whitespace-pre-wrap leading-relaxed">
            {profile.bio || "No bio provided."}
          </p>
        </div>
      </div>

      {/* DROPS / PRODUCTS */}
      <div>
        <h2 className="text-3xl border-b border-border pb-4 mb-8">ACTIVE DROPS <span className="text-muted-foreground text-xl">({publishedProducts.length})</span></h2>
        
        {publishedProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="py-20 text-center brutalist-border border-dashed text-muted-foreground uppercase tracking-widest">
            This creator hasn't published any drops yet.
          </div>
        )}
      </div>

    </div>
  );
}
