import { Link } from 'wouter';
import { REGIONS, CATEGORIES } from '@/lib/constants';
import { useDirectoryStats, useProfiles } from '@/hooks/use-directory';
import { CreatorCard } from '@/components/cards';
import { Badge, Button } from '@/components/ui-elements';
import { motion } from 'framer-motion';

export default function Home() {
  const { data: stats } = useDirectoryStats();
  const { data: profiles, isLoading } = useProfiles();

  return (
    <div className="flex flex-col gap-12 px-4 py-8">
      
      {/* STATS BAR */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-4">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" /> LIVE DIRECTORY
        </span>
        <span className="opacity-30">/</span>
        <span>{stats?.creators || 0} CREATORS</span>
        <span className="opacity-30">/</span>
        <span>{stats?.products || 0} ACTIVE DROPS</span>
      </div>

      {/* HERO TILES */}
      <section>
        <div className="mb-8">
          <h1 className="text-5xl md:text-7xl font-display font-black leading-[0.9]">
            DISCOVER<br/>MELBOURNE'S<br/><span className="text-primary">UNDERGROUND.</span>
          </h1>
          <p className="mt-4 text-muted-foreground max-w-lg font-medium">
            The curated registry of digital creators, tools, and drops. Zero algorithms, pure discovery. Find your next collaborator by region or discipline.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
          {/* Regions */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl">Browse by Region</h2>
              <Link href="/browse"><Button variant="ghost" className="px-0 py-0 h-auto text-[10px]">View All</Button></Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {REGIONS.map((r, i) => (
                <Link key={r.id} href={`/browse?region=${r.slug}`}>
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                    className="bg-secondary/50 brutalist-border p-4 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors cursor-pointer text-center group"
                  >
                    <span className="text-xs font-bold uppercase tracking-widest group-hover:text-primary-foreground">{r.name}</span>
                  </motion.div>
                </Link>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
             <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl">Browse by Category</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((c, i) => (
                <Link key={c.id} href={`/browse?category=${c.slug}`}>
                  <motion.div 
                     initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (i * 0.05) + 0.2 }}
                    className="bg-card brutalist-border p-4 hover:border-foreground transition-colors cursor-pointer text-center"
                  >
                    <span className="text-xs font-bold uppercase tracking-widest">{c.name}</span>
                  </motion.div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED CREATORS */}
      <section className="mt-8">
        <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
          <h2 className="text-2xl flex items-center gap-2">
            FEATURED <Badge variant="primary">SPOTLIGHT</Badge>
          </h2>
        </div>
        
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <div key={i} className="h-48 bg-secondary animate-pulse brutalist-border" />)}
          </div>
        ) : profiles?.featured.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
             {profiles.featured.slice(0, 6).map(p => (
               <CreatorCard key={p.id} profile={p} />
             ))}
          </div>
        ) : (
          <div className="py-12 border-2 border-dashed border-border flex flex-col items-center justify-center text-center px-4">
            <h3 className="text-xl font-display mb-2">NO FEATURED CREATORS YET</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-md">The spotlight is wide open. Claim your region's featured slot to dominate the front page.</p>
            <Link href="/auth/signup"><Button>Claim a Spot</Button></Link>
          </div>
        )}
      </section>
      
      {/* ALL CREATORS PREVIEW */}
      <section className="mt-8">
         <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
          <h2 className="text-2xl">THE DIRECTORY</h2>
          <Link href="/browse"><Button variant="outline" className="py-2 px-4 h-auto">EXPLORE ALL</Button></Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
           {profiles?.all.slice(0, 8).map(p => (
             <CreatorCard key={p.id} profile={p} />
           ))}
        </div>
      </section>

    </div>
  );
}
