import { useParams } from 'react-router-dom';
import { useProfile } from '@/hooks/use-directory';
import { REGIONS } from '@/lib/constants';
import { ProductCard } from '@/components/cards';
import { Badge } from '@/components/ui-elements';
import { ShieldCheck, Star, MapPin, ExternalLink } from 'lucide-react';
import NotFound from './not-found';

export default function CreatorProfile() {
  const { slug } = useParams<{ slug: string }>();
  const { data: profile, isLoading, error } = useProfile(slug || '');

  if (isLoading) return <div className="p-8 text-center uppercase tracking-widest animate-pulse">Loading Profile...</div>;
  if (error || !profile) return <NotFound />;

  const region = REGIONS.find(r => r.slug === profile.region_id)?.name;
  const publishedProducts = profile.products?.filter(p => p.published) || [];
  const socialLinks = Array.isArray(profile.social_links)
    ? profile.social_links
        .filter(l => l.label?.trim() && /^https?:\/\/.+/.test(l.url?.trim() ?? ''))
        .slice(0, 2)
    : [];

  return (
    <div className="flex flex-col gap-8 md:gap-12 px-4 py-6 md:py-8">

      {/* COVER IMAGE — bleeds to screen edges on mobile */}
      {profile.cover_image_url && (
        <div className="-mx-4 md:mx-0 w-[calc(100%+2rem)] md:w-full aspect-[3/1] max-h-56 md:max-h-64 overflow-hidden bg-secondary brutalist-border">
          <img src={profile.cover_image_url} alt="Cover" className="w-full h-full object-cover" />
        </div>
      )}

      {/* HEADER */}
      <div className={`flex flex-col md:flex-row gap-6 md:gap-8 items-start md:items-center brutalist-border p-4 md:p-10 relative overflow-hidden ${profile.is_featured ? 'bg-[rgba(181,255,77,0.05)]' : 'bg-card'}`}>
        {profile.is_featured && (
          <div className="absolute top-0 right-0 bg-primary text-primary-foreground font-bold px-4 py-2 uppercase tracking-widest text-xs flex items-center gap-2">
            <Star className="w-4 h-4 fill-current" /> FEATURED
          </div>
        )}

        {/* CIRCULAR AVATAR */}
        <div className="w-32 h-32 md:w-40 md:h-40 shrink-0 bg-secondary rounded-full overflow-hidden border-4 border-border">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt={profile.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-display text-5xl text-muted-foreground">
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
            <div className="flex items-center gap-1 text-muted-foreground uppercase tracking-widest text-sm mb-4">
              <MapPin className="w-4 h-4" /> {region}
            </div>
          )}

          {/* BIO — clamped to 3 lines on mobile */}
          <p className="text-lg max-w-2xl leading-relaxed line-clamp-3 md:line-clamp-none">
            {profile.bio || "No bio provided."}
          </p>

          {/* SOCIAL LINKS — max 2 */}
          {socialLinks.length > 0 && (
            <div className="flex flex-wrap gap-3 mt-4">
              {socialLinks.map((link, i) => (
                <a
                  key={i}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-widest border border-border hover:border-primary hover:text-primary transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                  {link.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* DROPS / PRODUCTS */}
      <div>
        <h2 className="text-2xl md:text-3xl border-b border-border pb-4 mb-6 md:mb-8">
          ACTIVE DROPS <span className="text-muted-foreground text-lg md:text-xl">({publishedProducts.length})</span>
        </h2>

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
