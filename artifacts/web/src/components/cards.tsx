import { Link } from 'react-router-dom';
import { Profile, Product } from '@/lib/supabase';
import { CATEGORIES, REGIONS } from '@/lib/constants';
import { Badge } from './ui-elements';
import { ShieldCheck, ArrowUpRight, Star } from 'lucide-react';

export function CreatorCard({ profile }: { profile: Profile & { products?: { category: string }[] } }) {
  const region = REGIONS.find(r => r.slug === profile.region_id)?.name;
  
  // Get unique categories from products
  const productCategories = profile.products 
    ? Array.from(new Set(profile.products.map(p => p.category)))
    : [];
    
  const catNames = productCategories
    .map(c => CATEGORIES.find(cat => cat.slug === c)?.name || c)
    .slice(0, 2);

  return (
    <Link to={`/creator/${profile.slug}`}>
      <div className="group bg-card brutalist-border p-4 hover:border-primary transition-colors cursor-pointer h-full flex flex-col relative overflow-hidden">
        {profile.is_featured && (
          <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-1 flex items-center gap-1 z-10">
            <Star className="w-3 h-3 fill-current" /> FEATURED
          </div>
        )}
        
        <div className="flex items-start gap-4 mb-4">
          <div className="w-16 h-16 shrink-0 bg-secondary brutalist-border overflow-hidden">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.name} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display text-2xl text-muted-foreground bg-secondary">
                {profile.name.charAt(0)}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-lg font-bold truncate group-hover:text-primary transition-colors flex items-center gap-1">
              {profile.name}
              {profile.has_abn && <ShieldCheck className="w-4 h-4 text-primary shrink-0" />}
            </h3>
            {region && <p className="text-xs text-muted-foreground uppercase tracking-widest mt-1">{region}</p>}
          </div>
        </div>
        
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">
          {profile.bio || "Melbourne based creator."}
        </p>
        
        <div className="flex flex-wrap gap-2 mt-auto">
          {catNames.length > 0 ? (
            catNames.map(c => <Badge key={c} variant="outline">{c}</Badge>)
          ) : (
            <Badge variant="outline">CREATOR</Badge>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductCard({ product, creatorName }: { product: Product, creatorName?: string }) {
  const categoryName = CATEGORIES.find(c => c.slug === product.category)?.name || product.category;
  const displayCategory = product.category === 'other' && product.category_other ? product.category_other : categoryName;

  return (
    <div className="bg-card brutalist-border flex flex-col h-full group">
      <div className="aspect-video w-full bg-secondary overflow-hidden relative border-b border-border">
        {product.image_url ? (
          <img src={product.image_url} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="w-full h-full flex items-center justify-center opacity-10">
            <img src={`${import.meta.env.BASE_URL}images/logo-mark.png`} alt="Placeholder" className="w-12 h-12 invert dark:invert-0" />
          </div>
        )}
        <div className="absolute top-2 left-2">
          <Badge variant="primary">{displayCategory}</Badge>
        </div>
      </div>
      
      <div className="p-4 flex flex-col flex-1">
        <h4 className="font-bold text-base line-clamp-1 mb-1">{product.title}</h4>
        {creatorName && <p className="text-xs text-muted-foreground mb-2">by {creatorName}</p>}
        <p className="text-xs text-muted-foreground line-clamp-2 mb-4 flex-1">
          {product.description}
        </p>
        
        {/* CRITICAL: Outbound link goes through API redirect */}
        <a 
          href={`/api/redirect?productId=${product.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full px-4 py-2 bg-secondary text-foreground text-xs font-bold uppercase tracking-widest text-center brutalist-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors flex items-center justify-center gap-2 mt-auto"
        >
          View / Get <ArrowUpRight className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}
