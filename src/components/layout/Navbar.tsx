import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Search, X, CheckCircle2 } from 'lucide-react';
import { PRIMARY_NAV_LINKS } from '@/data/navigation/navLinks';
import { TOTAL_LESSONS } from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';
import { ThemeToggle } from './ThemeToggle';
import { SearchDialog } from '@/components/navigation/SearchDialog';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut';
import { cn } from '@/lib/utils';

export function Navbar() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const completedCount = useLearningStore((s) => s.completedLessonIds.length);

  useKeyboardShortcut('k', () => setSearchOpen((prev) => !prev));

  return (
    <>
      <header className="sticky top-0 z-40 h-14 w-full border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-md border border-brand/30 bg-brand-subtle text-brand">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <rect x="3" y="10" width="5" height="4" rx="0.5" />
                  <rect x="9.5" y="10" width="5" height="4" rx="0.5" />
                  <rect x="16" y="10" width="5" height="4" rx="0.5" />
                  <rect x="9.5" y="4.5" width="5" height="4" rx="0.5" />
                  <path d="M2 16.5c1.5 2 4 3 10 3s8.5-1 10-3" />
                </svg>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-semibold tracking-tight">DockerLearn</span>
                <span className="hidden rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
                  v1.0
                </span>
              </div>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
              {PRIMARY_NAV_LINKS.map((item) => {
                const isActive = item.matchPrefix
                  ? location.pathname.startsWith(item.matchPrefix)
                  : location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-accent text-foreground'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-8 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground cursor-pointer sm:w-52 lg:w-64 justify-between"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Search documentation...</span>
              </span>
              <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/progress"
              title="View learning progress"
              className="hidden items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:flex"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
              <span className="font-mono">
                {completedCount}/{TOTAL_LESSONS}
              </span>
            </Link>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-b border-border bg-background px-4 py-3 md:hidden">
            <nav aria-label="Mobile Primary" className="flex flex-col space-y-1">
              {PRIMARY_NAV_LINKS.map((item) => {
                const isActive = item.matchPrefix
                  ? location.pathname.startsWith(item.matchPrefix)
                  : location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-accent text-foreground'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
