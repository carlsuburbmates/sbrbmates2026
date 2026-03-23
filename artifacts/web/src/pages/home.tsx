import { Link } from 'react-router-dom';
import { useState } from 'react';
import { REGIONS, CATEGORIES } from '@/lib/constants';
import { useDirectoryStats, useProfiles, useRegionCapacity, useJoinWaitlist } from '@/hooks/use-directory';
import { CreatorCard } from '@/components/cards';
import { Badge, Button, Input } from '@/components/ui-elements';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

function WaitlistForm({ regionSlug, regionName, onClose }: { regionSlug: string; regionName: string; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const joinWaitlist = useJoinWaitlist();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    try {
      await joinWaitlist.mutateAsync({ email, regionId: regionSlug });
      setSubmitted(true);
      toast({ title: "You're on the list!", description: "We'll notify you when a spot opens in " + regionName + "." });
    } catch {
      toast({ title: "Error", description: "Could not join waitlist. Try again.", variant: "destructive" });
    }
  };

  if (submitted) {
    return (
      <div className="py-4 text-center">
        <p className="text-primary font-bold uppercase tracking-widest text-xs">You're on the list.</p>
        <button onClick={onClose} className="mt-2 text-xs text-muted-foreground hover:text-foreground underline">Close</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 mt-3">
      <Input
        type="email"
        required
        placeholder="your@email.com"
        value={email}
        onChange={e => setEmail(e.target.value)}
        className="text-xs"
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={joinWaitlist.isPending} className="flex-1 text-xs py-1">
          {joinWaitlist.isPending ? "..." : "NOTIFY ME"}
        </Button>
        <button type="button" onClick={onClose} className="text-xs text-muted-foreground hover:text-foreground px-2">
          Cancel
        </button>
      </div>
    </form>
  );
}

function RegionTile({ slug, name, index }: { slug: string; name: string; index: number }) {
  const { data: capacity } = useRegionCapacity(slug);
  const [showWaitlist, setShowWaitlist] = useState(false);
  const isFull = capacity?.isFull ?? false;

  if (isFull) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
        className="bg-card brutalist-border p-4 border-muted-foreground/30 relative"
      >
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{name}</span>
          <Badge variant="outline" className="text-[9px] px-1 py-0 border-muted-foreground/40 text-muted-foreground">FULL</Badge>
        </div>
        <AnimatePresence>
          {showWaitlist ? (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              <WaitlistForm regionSlug={slug} regionName={name} onClose={() => setShowWaitlist(false)} />
            </motion.div>
          ) : (
            <button
              onClick={() => setShowWaitlist(true)}
              className="mt-1 text-[10px] font-bold uppercase tracking-widest text-primary hover:underline"
            >
              Join Waitlist
            </button>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  return (
    <Link to={`/browse?region=${slug}`}>
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
        className="bg-secondary/50 brutalist-border p-4 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors cursor-pointer text-center group"
      >
        <span className="text-xs font-bold uppercase tracking-widest group-hover:text-primary-foreground">{name}</span>
      </motion.div>
    </Link>
  );
}

export default function Home() {
  const { data: stats } = useDirectoryStats();
  const { data: profiles, isLoading } = useProfiles();

  return (
    <div className="flex flex-col gap-8 md:gap-12 px-4 py-6 md:py-8">

      {/* STATS BAR */}
      <div className="flex items-center gap-2 sm:gap-4 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-4 overflow-x-auto no-scrollbar whitespace-nowrap">
        <span className="flex items-center gap-2 shrink-0">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" /> LIVE DIRECTORY
        </span>
        <span className="opacity-30 shrink-0">/</span>
        <span className="shrink-0">{stats?.creators || 0} CREATORS</span>
        <span className="opacity-30 shrink-0">/</span>
        <span className="shrink-0">{stats?.products || 0} ACTIVE DROPS</span>
      </div>

      {/* HERO */}
      <section>
        <div className="mb-6 md:mb-8">
          <h1 className="text-[6vw] sm:text-5xl md:text-7xl font-display font-black leading-none sm:leading-[0.9]">
            DISCOVER<br />MELBOURNE'S<br /><span className="text-primary">UNDERGROUND.</span>
          </h1>
          <p className="mt-4 text-muted-foreground max-w-lg font-medium text-sm sm:text-base">
            The curated registry of digital creators, tools, and drops. Zero algorithms, pure discovery. Find your next collaborator by region or discipline.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 mt-8 md:mt-12">
          {/* Regions — waitlist CTA shows per-tile when full */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl">Browse by Region</h2>
              <Link to="/browse"><Button variant="ghost" className="px-0 py-0 h-auto text-[10px]">View All</Button></Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {REGIONS.map((r, i) => (
                <RegionTile key={r.id} slug={r.slug} name={r.name} index={i} />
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
                <Link key={c.id} to={`/browse?category=${c.slug}`}>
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
      <section className="mt-2 md:mt-8">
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
            <p className="text-sm text-muted-foreground mb-6 max-w-md">
              The spotlight is wide open. Claim your region's featured slot to dominate the front page.
            </p>
            <Link to="/auth/signup"><Button>Claim a Spot</Button></Link>
          </div>
        )}
      </section>

      {/* ALL CREATORS PREVIEW */}
      <section className="mt-2 md:mt-8">
        <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
          <h2 className="text-2xl">THE DIRECTORY</h2>
          <Link to="/browse"><Button variant="outline" className="py-2 px-4 h-auto">EXPLORE ALL</Button></Link>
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
