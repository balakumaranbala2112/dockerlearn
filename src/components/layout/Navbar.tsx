import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, Search, Star, X } from 'lucide-react';
import { CHAPTERS, TOTAL_LESSONS, getLessonByPath, getLessonUrl } from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';
import { ThemeToggle } from './ThemeToggle';
import { ChapterSidebar } from '@/components/navigation/ChapterSidebar';
import { SearchDialog } from '@/components/navigation/SearchDialog';
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut';
import { SITE_CONFIG, getGitHubRepoUrl, isGitHubConfigured } from '@/config/site';
import { cn } from '@/lib/utils';

const STAR_CACHE_KEY = 'dockerlearn-github-stars-v1';
const STAR_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function formatStarCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k`;
  }
  return String(count);
}

export function Navbar() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [progressOpen, setProgressOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [starCount, setStarCount] = useState<number | null>(null);

  const location = useLocation();
  const chaptersRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const completedLessonIds = useLearningStore((s) => s.completedLessonIds);
  const completedCount = completedLessonIds.length;
  const percent = Math.round((completedCount / TOTAL_LESSONS) * 100);

  // Determine current lesson ID when browsing /docs/:chapterSlug/:lessonSlug
  const docsMatch = /^\/docs\/([^/]+)(?:\/([^/]+))?/.exec(location.pathname);
  const activeLessonId = docsMatch ? getLessonByPath(docsMatch[1], docsMatch[2])?.lesson.id : undefined;

  useKeyboardShortcut('k', () => setSearchOpen((prev) => !prev));

  // Track scroll for borderless background tone shift
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus on route transition
  useEffect(() => {
    setChaptersOpen(false);
    setProgressOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close popovers on outside click or Escape
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (chaptersRef.current && !chaptersRef.current.contains(target)) {
        setChaptersOpen(false);
      }
      if (progressRef.current && !progressRef.current.contains(target)) {
        setProgressOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setChaptersOpen(false);
        setProgressOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Fetch GitHub star count with 1-hour cache; degrade gracefully when placeholder or offline
  useEffect(() => {
    if (!isGitHubConfigured()) {
      setStarCount(null);
      return;
    }

    const cacheKey = `${STAR_CACHE_KEY}:${SITE_CONFIG.githubOwner}/${SITE_CONFIG.githubRepo}`;
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { count: number; ts: number };
        if (typeof parsed.count === 'number' && Date.now() - parsed.ts < STAR_CACHE_TTL_MS) {
          setStarCount(parsed.count);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    const controller = new AbortController();
    fetch(
      `https://api.github.com/repos/${encodeURIComponent(SITE_CONFIG.githubOwner)}/${encodeURIComponent(SITE_CONFIG.githubRepo)}`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.stargazers_count === 'number') {
          setStarCount(data.stargazers_count);
          try {
            window.localStorage.setItem(
              cacheKey,
              JSON.stringify({ count: data.stargazers_count, ts: Date.now() })
            );
          } catch {
            // ignore storage errors
          }
        }
      })
      .catch(() => {
        // Degrade gracefully when offline or rate-limited
      });

    return () => controller.abort();
  }, []);

  const repoUrl = getGitHubRepoUrl();
  const githubConfigured = isGitHubConfigured();

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 h-14 w-full transition-colors duration-200 print:hidden',
          scrolled
            ? 'bg-surface/92 backdrop-blur-md shadow-[0_1px_16px_-6px_rgba(28,25,23,0.08)] dark:shadow-[0_1px_16px_-6px_rgba(0,0,0,0.4)]'
            : 'bg-background/85 backdrop-blur-xs'
        )}
      >
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Shipping Crate Logo + Chapters Menu */}
          <div className="flex items-center gap-5">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md py-1"
            >
              <svg
                viewBox="0 0 28 24"
                fill="none"
                aria-hidden="true"
                className="h-6 w-7 shrink-0 text-brand"
              >
                <rect x="2" y="13" width="11" height="8" rx="1.5" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.6" />
                <rect x="15" y="13" width="11" height="8" rx="1.5" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.6" />
                <rect x="8.5" y="3" width="11" height="8" rx="1.5" fill="currentColor" opacity="0.88" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <span className="font-display text-lg font-bold tracking-tight">
                {SITE_CONFIG.name}
              </span>
            </Link>

            <div ref={chaptersRef} className="relative hidden lg:block">
              <button
                type="button"
                aria-expanded={chaptersOpen}
                aria-haspopup="true"
                onClick={() => setChaptersOpen((prev) => !prev)}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors cursor-pointer',
                  chaptersOpen || location.pathname.startsWith('/docs')
                    ? 'bg-surface text-foreground'
                    : 'text-muted-foreground hover:bg-surface/80 hover:text-foreground'
                )}
              >
                <span>Chapters</span>
                <ChevronDown
                  className={cn('h-3.5 w-3.5 transition-transform', chaptersOpen && 'rotate-180')}
                />
              </button>

              {chaptersOpen && (
                <div
                  role="menu"
                  aria-label="Curriculum chapters"
                  className="absolute left-0 top-full mt-2 w-[32rem] rounded-2xl bg-popover p-4 shadow-xl ring-1 ring-foreground/8"
                >
                  <div className="mb-3 flex items-center justify-between px-2">
                    <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
                      9 Chapters · {TOTAL_LESSONS} Visual Lessons
                    </span>
                    <div className="flex items-center gap-3">
                      <Link
                        to="/guides"
                        className="text-[13px] font-semibold text-foreground/80 hover:text-brand hover:underline"
                      >
                        Field Guides
                      </Link>
                      <Link
                        to="/architecture"
                        className="text-[13px] font-semibold text-brand hover:underline"
                      >
                        Architecture Lab
                      </Link>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {CHAPTERS.map((ch) => (
                      <Link
                        key={ch.id}
                        to={getLessonUrl(ch.slug, ch.lessons[0].slug)}
                        className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-surface"
                      >
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: `var(--ch-${ch.number})` }}
                        />
                        <div className="min-w-0">
                          <div className="font-mono text-xs text-muted-foreground">
                            Chapter {ch.number}
                          </div>
                          <div className="truncate text-sm font-medium text-foreground">
                            {ch.title}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Search Pill, Tools, Commands, GitHub Star, Theme, Progress */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search documentation"
              className="flex min-h-[44px] sm:min-h-[36px] items-center justify-between gap-2.5 rounded-full bg-surface px-3.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground cursor-pointer sm:w-44 lg:w-52"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline truncate">Search...</span>
              </span>
              <kbd className="hidden rounded bg-background/80 px-1.5 py-0.5 font-mono text-xs font-medium text-muted-foreground sm:inline-block">
                ⌘K
              </kbd>
            </button>

            <nav aria-label="Secondary" className="hidden items-center gap-0.5 lg:flex">
              <Link
                to="/tools"
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  location.pathname.startsWith('/tools')
                    ? 'bg-surface text-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-surface/80 hover:text-foreground'
                )}
              >
                Playground
              </Link>
              <Link
                to="/commands"
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  location.pathname.startsWith('/commands')
                    ? 'bg-surface text-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-surface/80 hover:text-foreground'
                )}
              >
                Commands
              </Link>
              <Link
                to="/projects"
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  location.pathname.startsWith('/projects')
                    ? 'bg-surface text-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-surface/80 hover:text-foreground'
                )}
              >
                Projects
              </Link>
              <Link
                to="/challenges"
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  location.pathname.startsWith('/challenges')
                    ? 'bg-surface text-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-surface/80 hover:text-foreground'
                )}
              >
                Challenges
              </Link>
              <Link
                to="/guides"
                className={cn(
                  'rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  location.pathname.startsWith('/guides')
                    ? 'bg-surface text-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-surface/80 hover:text-foreground'
                )}
              >
                Guides
              </Link>
            </nav>

            {/* GitHub Star Button */}
            <a
              href={githubConfigured ? repoUrl : '#github-config'}
              target={githubConfigured ? '_blank' : undefined}
              rel={githubConfigured ? 'noreferrer' : undefined}
              title={
                githubConfigured
                  ? `Star ${SITE_CONFIG.githubOwner}/${SITE_CONFIG.githubRepo} on GitHub`
                  : 'Configure <OWNER>/<REPO> in src/config/site.ts'
              }
              className="hidden h-9 items-center gap-1.5 rounded-full bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent md:inline-flex"
            >
              <Star className="h-3.5 w-3.5 text-brand" />
              <span>Star</span>
              {starCount !== null && (
                <span className="rounded-full bg-background/80 px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                  {formatStarCount(starCount)}
                </span>
              )}
            </a>

            {/* Progress Menu */}
            <div ref={progressRef} className="relative hidden sm:block">
              <button
                type="button"
                aria-expanded={progressOpen}
                aria-haspopup="true"
                onClick={() => setProgressOpen((prev) => !prev)}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-full bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent cursor-pointer',
                  location.pathname.startsWith('/progress') && 'ring-1 ring-brand/40'
                )}
              >
                <span className="h-2 w-2 rounded-full bg-brand" />
                <span className="font-mono">{percent}%</span>
              </button>

              {progressOpen && (
                <div
                  role="menu"
                  aria-label="Learning progress"
                  className="absolute right-0 top-full mt-2 w-72 rounded-2xl bg-popover p-4 shadow-xl ring-1 ring-foreground/8"
                >
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span className="font-display text-sm font-bold text-foreground">
                        My progress
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {completedCount} / {TOTAL_LESSONS} lessons
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      All chapters are open without an account. Progress is saved in this browser.
                    </p>
                    <Link
                      to="/progress"
                      className="flex h-9 w-full items-center justify-center rounded-lg bg-brand text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90"
                    >
                      Open My progress
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-foreground hover:bg-surface lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Clean Mobile Drawer: Lessons list FIRST, then site links below */}
        {mobileMenuOpen && (
          <div className="max-h-[calc(100vh-3.5rem)] overflow-y-auto bg-background px-4 py-5 shadow-lg lg:hidden">
            <div className="space-y-2">
              <div className="px-2 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Lessons (9 Chapters)
              </div>
              <ChapterSidebar
                currentLessonId={activeLessonId}
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </div>

            <nav aria-label="Mobile Site Links" className="mt-6 flex flex-col space-y-1">
              <div className="px-2 pb-1 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Explore
              </div>
              <Link
                to="/tools"
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                Playground
              </Link>
              <Link
                to="/commands"
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                Commands
              </Link>
              <Link
                to="/projects"
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                Projects
              </Link>
              <Link
                to="/architecture"
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                Architecture Lab
              </Link>
              <Link
                to="/challenges"
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                Fix-It Challenges
              </Link>
              <Link
                to="/guides"
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                Field Guides
              </Link>
              <Link
                to="/glossary"
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                Docker Glossary
              </Link>
              <Link
                to="/cheatsheet"
                className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                Cheat Sheet
              </Link>
              <Link
                to="/progress"
                className="flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                <span>My progress</span>
                <span className="font-mono text-xs text-brand">
                  {completedCount}/{TOTAL_LESSONS} ({percent}%)
                </span>
              </Link>
              <a
                href={githubConfigured ? repoUrl : '#github-config'}
                target={githubConfigured ? '_blank' : undefined}
                rel={githubConfigured ? 'noreferrer' : undefined}
                className="flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-medium text-foreground hover:text-brand"
              >
                <span className="inline-flex items-center gap-2">
                  <Star className="h-4 w-4 text-brand" />
                  <span>Star</span>
                </span>
                {starCount !== null && (
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatStarCount(starCount)}
                  </span>
                )}
              </a>
              <div className="flex min-h-[44px] items-center justify-between px-3 text-sm font-medium text-foreground">
                <span>Theme</span>
                <ThemeToggle />
              </div>
            </nav>
          </div>
        )}
      </header>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
