import { Link, useLocation } from 'wouter';
import { Search, Menu, X, User } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export function Layout({ children }: { children: React.ReactNode }) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [, setLocation] = useLocation();
  const { session } = useAuth();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/browse?q=${encodeURIComponent(searchQuery)}`);
      setIsSearchOpen(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground font-sans relative selection:bg-primary selection:text-primary-foreground">
      
      {/* STICKY NAV */}
      <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="w-full max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          
          <div className="flex items-center gap-4">
            <Link href="/" className="font-display font-bold text-2xl tracking-tighter text-foreground hover:text-primary transition-colors flex items-center gap-2">
              <img src={`${import.meta.env.BASE_URL}images/logo-mark.png`} alt="Suburbmates" className="w-6 h-6 invert dark:invert-0" />
              SUBURBMATES
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-6 text-sm font-semibold tracking-wide uppercase">
            <Link href="/browse" className="hover:text-primary transition-colors">Directory</Link>
            <Link href="/dashboard" className="hover:text-primary transition-colors">
              {session ? 'Dashboard' : 'Creator Login'}
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="p-2 hover:text-primary transition-colors"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>
            <button 
              className="md:hidden p-2 hover:text-primary transition-colors"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Search */}
        <AnimatePresence>
          {isSearchOpen && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-border overflow-hidden bg-secondary"
            >
              <div className="max-w-7xl mx-auto px-4 py-4">
                <form onSubmit={handleSearch} className="relative flex items-center">
                  <Search className="w-5 h-5 absolute left-3 text-muted-foreground" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Search creators, drops, tags..."
                    className="w-full bg-background border border-border p-3 pl-10 focus:outline-none focus:border-primary font-medium"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button type="submit" className="absolute right-3 text-xs font-bold uppercase tracking-widest text-primary hover:text-foreground">
                    Go
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 top-16 z-40 bg-background border-t border-border md:hidden flex flex-col"
          >
            <nav className="flex flex-col p-6 gap-6 font-display text-2xl uppercase tracking-wider">
              <Link href="/" onClick={() => setIsMenuOpen(false)} className="hover:text-primary pb-4 border-b border-border">Home</Link>
              <Link href="/browse" onClick={() => setIsMenuOpen(false)} className="hover:text-primary pb-4 border-b border-border">Directory</Link>
              <Link href="/dashboard" onClick={() => setIsMenuOpen(false)} className="hover:text-primary pb-4 border-b border-border flex items-center gap-3">
                <User className="w-6 h-6" />
                {session ? 'Dashboard' : 'Creator Login'}
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-7xl mx-auto flex flex-col pt-4 pb-20">
        {children}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-border bg-card py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h2 className="font-display text-2xl font-bold mb-4">SUBURBMATES</h2>
            <p className="text-muted-foreground text-sm max-w-sm">
              The underground digital creator directory for Melbourne. Discover local talent, drops, and tools. Support your region.
            </p>
          </div>
          <div className="flex gap-12 md:justify-end">
            <div className="flex flex-col gap-2 text-sm">
              <span className="font-bold uppercase tracking-wider text-muted-foreground mb-2">Explore</span>
              <Link href="/browse" className="hover:text-primary">All Creators</Link>
              <Link href="/browse?region=inner-metro" className="hover:text-primary">Inner Metro</Link>
              <Link href="/browse?region=northern" className="hover:text-primary">Northside</Link>
            </div>
            <div className="flex flex-col gap-2 text-sm">
              <span className="font-bold uppercase tracking-wider text-muted-foreground mb-2">Connect</span>
              <Link href="/auth/signup" className="hover:text-primary">Join Directory</Link>
              <Link href="/dashboard" className="hover:text-primary">Dashboard</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
