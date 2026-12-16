import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Search, X, CheckCircle2, Flame, Sparkles } from 'lucide-react';
import { PRIMARY_NAV_LINKS } from '@/data/navigation/navLinks';
import { TOTAL_LESSONS } from '@/data/curriculum/chapters';
import { useLearningStore, type PreferredStack } from '@/stores/useLearningStore';
import { ThemeToggle } from './ThemeToggle';
import { SearchDialog } from '@/components/navigation/SearchDialog';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut';
import { cn } from '@/lib/utils';

export function Navbar() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const completedCount = useLearningStore((s) => s.completedLessonIds.length);
  const xp = useLearningStore((s) => s.xp);
  const streakDays = useLearningStore((s) => s.streakDays);
  const preferredStack = useLearningStore((s) => s.preferredStack);
  const setPreferredStack = useLearningStore((s) => s.setPreferredStack);
  const percent = Math.round((completedCount / TOTAL_LESSONS) * 100);

  useKeyboardShortcut('k', () => setSearchOpen((prev) => !prev));

  return (
    <>
      <header className="sticky top-0 z-40 h-14 w-full border-b border-border bg-background/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand/30 bg-brand-subtle text-brand shadow-2xs">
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
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight">
                  DockerLearn
                </span>
                <span className="hidden rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-xs font-medium text-muted-foreground xl:inline-block">
                  9 Ch · 74 Topics
                </span>
              </div>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
              {PRIMARY_NAV_LINKS.map((item) => {
                const isActive = item.matchPrefix
                  ? location.pathname.startsWith(item.matchPrefix)
                  : location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-accent text-foreground font-semibold'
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
            <div className="hidden items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-xs md:flex">
              <span className="text-muted-foreground hidden xl:inline">My Stack:</span>
              <select
                aria-label="Select preferred stack"
                value={preferredStack}
                onChange={(e) => setPreferredStack(e.target.value as PreferredStack)}
                className="bg-transparent font-mono text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
              >
                <option value="node" className="bg-background text-foreground">Node.js</option>
                <option value="python" className="bg-background text-foreground">Python</option>
                <option value="go" className="bg-background text-foreground">Go</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search documentation"
              className="flex h-11 sm:h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 text-xs text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground cursor-pointer sm:w-44 lg:w-48 justify-between whitespace-nowrap"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline truncate">Search docs...</span>
              </span>
              <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs font-medium text-muted-foreground sm:inline-block">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/progress"
              title="View learning progress, XP & streak"
              className="hidden items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent sm:flex"
            >
              {streakDays > 0 ? (
                <span className="inline-flex items-center gap-1 text-warning font-mono">
                  <Flame className="h-3.5 w-3.5" />
                  {streakDays}d
                </span>
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
              )}
              {xp > 0 && (
                <span className="hidden items-center gap-1 text-brand font-mono md:inline-flex">
                  <Sparkles className="h-3 w-3" />
                  {xp} XP
                </span>
              )}
              <span className="font-mono text-muted-foreground">
                {completedCount}/{TOTAL_LESSONS} ({percent}%)
              </span>
            </Link>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="flex h-11 w-11 items-center justify-center rounded-md border border-border text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-b border-border bg-background px-4 py-3 shadow-md lg:hidden">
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
                        ? 'bg-accent text-foreground font-semibold'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs">
              <span className="font-medium text-muted-foreground">My Stack</span>
              <div className="flex gap-1">
                {(['node', 'python', 'go'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPreferredStack(st)}
                    className={cn(
                      'rounded px-2.5 py-1 font-mono text-xs capitalize cursor-pointer',
                      preferredStack === st
                        ? 'bg-brand text-brand-foreground font-semibold'
                        : 'border border-border bg-surface text-muted-foreground'
                    )}
                  >
                    {st === 'node' ? 'Node.js' : st === 'python' ? 'Python' : 'Go'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
