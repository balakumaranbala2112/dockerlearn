import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Info,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { CheatSheetDownloadDialog } from '@/components/commands/CheatSheetDownloadDialog';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  COMMAND_CATEGORIES as CATEGORIES,
  DOCKER_COMMANDS as COMMANDS,
  type CommandCategory,
  type CommandEntry,
} from '@/data/commands';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { buildPageResourceJsonLd } from '@/lib/seoSchemas';

export function CommandReferencePage() {
  useDocumentTitle(
    'Docker Command Reference | DockerLearn',
    'Browse 138 Docker and Docker Compose commands with flag explanations, examples, expected outputs, and PDF/Markdown cheat sheet export.',
    {
      canonicalPath: '/commands',
      jsonLd: buildPageResourceJsonLd({
        name: 'Docker Command Reference',
        description:
          'Browse 138 Docker and Docker Compose commands with flag explanations, examples, and expected outputs.',
        path: '/commands',
        resourceType: 'CLI Reference',
      }),
    },
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState<CommandCategory>('All');
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'az'>('default');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<CommandEntry | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Sync deep link like /commands?id=docker-ps-all or ?q=...
  useEffect(() => {
    const idParam = searchParams.get('id');
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setQuery(qParam);
    }
    if (idParam) {
      const match = COMMANDS.find((c) => c.id === idParam || c.command === idParam);
      if (match) setSelectedEntry(match);
    }
  }, [searchParams]);

  const categoryCounts = useMemo(() => {
    const map = new Map<CommandCategory, number>();
    map.set('All', COMMANDS.length);
    for (const entry of COMMANDS) {
      map.set(entry.category, (map.get(entry.category) ?? 0) + 1);
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMANDS.filter((entry) => {
      const matchesCategory = activeCategory === 'All' || entry.category === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        entry.command.toLowerCase().includes(q) ||
        entry.explanation.toLowerCase().includes(q) ||
        entry.syntax.toLowerCase().includes(q) ||
        entry.example.toLowerCase().includes(q) ||
        entry.flags.some(
          (f) =>
            f.flag.toLowerCase().includes(q) || f.explanation.toLowerCase().includes(q),
        )
      );
    });
  }, [activeCategory, query]);

  const groupedSections = useMemo(() => {
    const sortEntries = (list: CommandEntry[]) =>
      sortBy === 'az' ? [...list].sort((a, b) => a.command.localeCompare(b.command)) : list;

    if (activeCategory !== 'All' || query.trim()) {
      return [
        {
          title: activeCategory === 'All' ? 'Matching Commands' : activeCategory,
          items: sortEntries(filtered),
        },
      ];
    }
    return CATEGORIES.filter((c): c is Exclude<CommandCategory, 'All'> => c !== 'All')
      .map((cat) => ({
        title: cat,
        items: sortEntries(filtered.filter((item) => item.category === cat)),
      }))
      .filter((section) => section.items.length > 0);
  }, [activeCategory, filtered, query, sortBy]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const openPopover = (entry: CommandEntry, triggerEl?: HTMLButtonElement | null) => {
    if (triggerEl) triggerRef.current = triggerEl;
    setSelectedEntry(entry);
  };

  const closePopover = () => {
    setSelectedEntry(null);
    if (searchParams.has('id')) {
      const next = new URLSearchParams(searchParams);
      next.delete('id');
      setSearchParams(next, { replace: true });
    }
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  useEffect(() => {
    if (!selectedEntry) return;
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePopover();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEntry]);

  const jumpToRelated = (relatedText: string) => {
    const match = COMMANDS.find(
      (c) =>
        c.id === relatedText ||
        c.command.toLowerCase() === relatedText.toLowerCase(),
    );
    if (match) {
      setSelectedEntry(match);
    } else {
      setSelectedEntry(null);
      setActiveCategory('All');
      setQuery(relatedText);
    }
  };

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="space-y-10">
        {/* Editorial Intro (borderless) */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Verified Docker CLI Reference
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {COMMANDS.length} Docker CLI commands &amp; flag variants
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Browse commands across images, containers, run flags, logs, networking, storage,
              Buildx, Compose, system cleanup, debugging, and contexts. Click any info icon for flag
              details, sample output, common mistakes, and one-click terminal practice.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDownloadOpen(true)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 cursor-pointer sm:self-end"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download cheat sheet</span>
          </button>
        </header>

        {/* Search & Category Filter Band */}
        <div className="space-y-4 rounded-3xl bg-surface/75 p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <label htmlFor="cli-search-input" className="sr-only">
                Filter Docker CLI commands and flags
              </label>
              <input
                id="cli-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search command, flag (--tail, --read-only), or purpose..."
                className="min-h-[44px] w-full rounded-xl bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[13px] font-medium text-muted-foreground">
              <span>
                Showing <strong className="text-foreground">{filtered.length}</strong> of{' '}
                {COMMANDS.length}
              </span>
              <div className="inline-flex items-center gap-1 rounded-lg bg-background p-1" role="group" aria-label="Sort commands">
                <button
                  type="button"
                  onClick={() => setSortBy('default')}
                  className={`rounded-md px-2.5 py-1 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                    sortBy === 'default' ? 'bg-surface text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Grouped
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy('az')}
                  className={`rounded-md px-2.5 py-1 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                    sortBy === 'az' ? 'bg-surface text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  A-Z
                </button>
              </div>
              {(activeCategory !== 'All' || query) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setQuery('');
                  }}
                  className="min-h-[36px] rounded-lg bg-background px-3 py-1.5 text-[13px] font-semibold text-primary hover:bg-muted/70 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Command categories"
            className="flex flex-wrap gap-1.5"
          >
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(category)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background/85 text-muted-foreground hover:bg-background hover:text-foreground'
                  }`}
                >
                  <span>{category}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-xs ${
                      active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-surface text-muted-foreground'
                    }`}
                  >
                    {categoryCounts.get(category) ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grouped Command Rows */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-surface/65 p-10 text-center space-y-3">
            <p className="text-base font-semibold text-foreground">
              No commands match &ldquo;{query}&rdquo; in {activeCategory}
            </p>
            <p className="text-sm text-muted-foreground">
              Try clearing the category filter or searching by subcommand like ps, prune, buildx, or compose.
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            {groupedSections.map((section) => (
              <section key={section.title} aria-label={section.title} className="space-y-3">
                <div className="flex items-baseline justify-between gap-2 px-1">
                  <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
                    {section.title}
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground">
                    {section.items.length} commands
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {section.items.map((item) => {
                    const isCopied = copiedId === item.id;
                    const isOpen = selectedEntry?.id === item.id;
                    const isFlagsExpanded = Boolean(expandedCards[item.id]);
                    return (
                      <article
                        key={item.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl bg-surface/65 p-5 transition-colors hover:bg-surface"
                      >
                        <div className="min-w-0 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <Terminal className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                              <code className="font-mono text-sm font-bold text-foreground break-all">
                                {item.command}
                              </code>
                              <span className="rounded-full bg-background px-2.5 py-0.5 text-[12.5px] font-medium text-muted-foreground">
                                {item.category}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => openPopover(item, e.currentTarget)}
                              aria-label={`Inspect details and flags for ${item.command}`}
                              aria-haspopup="dialog"
                              aria-expanded={isOpen}
                              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                                isOpen
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-primary/12 text-primary hover:bg-primary hover:text-primary-foreground'
                              }`}
                            >
                              <Info className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="overflow-x-auto rounded-lg bg-background/80 px-3 py-1.5 font-mono text-[12.5px] text-muted-foreground">
                            {item.syntax}
                          </div>

                          <p className="text-sm leading-relaxed text-prose">
                            {item.explanation}
                          </p>

                          <div className="overflow-x-auto rounded-xl bg-code-bg px-3.5 py-2.5">
                            <code className="font-mono text-[12.5px] text-foreground">
                              $ {item.example}
                            </code>
                          </div>

                          {isFlagsExpanded && (
                            <div className="space-y-2 rounded-xl bg-background/90 p-3.5 text-[13px]">
                              <div className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Flags &amp; Details
                              </div>
                              {item.flags.length > 0 ? (
                                <ul className="space-y-1.5">
                                  {item.flags.map((fl) => (
                                    <li key={fl.flag} className="leading-snug">
                                      <code className="font-mono font-semibold text-primary">
                                        {fl.takesValue ? `${fl.flag} ${fl.takesValue}` : fl.flag}
                                      </code>{' '}
                                      <span className="text-prose">{fl.explanation}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-muted-foreground">No additional flags required.</p>
                              )}
                              {item.commonMistakes && (
                                <p className="pt-1 text-[12.5px] text-amber-800 dark:text-amber-300">
                                  <strong>Watch out: </strong>
                                  {item.commonMistakes}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopy(item.id, item.example)}
                              aria-label={`Copy ${item.command} example`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-background px-3 py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                  <span className="text-emerald-700 dark:text-emerald-300">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            <Link
                              to={`/tools/terminal?cmd=${encodeURIComponent(item.example)}`}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-background px-3 py-1.5 text-[13px] font-semibold text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                            >
                              <span>Try in terminal</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCards((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id],
                              }))
                            }
                            aria-expanded={isFlagsExpanded}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          >
                            <span>
                              Flags ({item.flags.length})
                            </span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform ${
                                isFlagsExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Accessible Command Detail Popover / Dialog */}
      {selectedEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px] sm:p-6"
          onClick={closePopover}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="command-popover-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-background p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary">
                  {selectedEntry.category}
                </span>
                <h2
                  id="command-popover-title"
                  className="font-mono text-xl font-bold text-foreground sm:text-2xl"
                >
                  {selectedEntry.command}
                </h2>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closePopover}
                aria-label="Close command details"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-surface text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Plain-English Purpose */}
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Purpose
                </p>
                <p className="text-base leading-relaxed text-foreground">
                  {selectedEntry.explanation}
                </p>
              </div>

              {/* Syntax */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Syntax
                </p>
                <pre className="overflow-x-auto rounded-2xl bg-surface p-3.5 font-mono text-xs text-foreground">
                  {selectedEntry.syntax}
                </pre>
              </div>

              {/* Flags Breakdown */}
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Flags &amp; Arguments
                </p>
                {selectedEntry.flags.length === 0 ? (
                  <p className="rounded-2xl bg-surface/60 p-3.5 text-sm text-muted-foreground">
                    No extra option flags required for this usage; takes positional targets directly.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {selectedEntry.flags.map((f) => (
                      <li
                        key={f.flag}
                        className="flex flex-col gap-1 rounded-2xl bg-surface/75 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-3"
                      >
                        <code className="shrink-0 font-mono text-xs font-bold text-primary">
                          {f.flag}
                          {f.takesValue ? ` ${f.takesValue}` : ''}
                        </code>
                        <span className="text-sm leading-relaxed text-foreground">
                          {f.explanation}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Example + Sample Output */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Example &amp; Expected Output
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy(`${selectedEntry.id}-modal`, selectedEntry.example)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-surface px-3 py-1 text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                  >
                    {copiedId === `${selectedEntry.id}-modal` ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy example
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-2 rounded-2xl bg-zinc-950 p-4 font-mono text-xs text-zinc-100 dark:bg-zinc-900">
                  <div className="text-amber-300">$ {selectedEntry.example}</div>
                  <pre className="overflow-x-auto whitespace-pre-wrap text-zinc-300 leading-relaxed">
                    {selectedEntry.output}
                  </pre>
                </div>
              </div>

              {/* Common Mistakes */}
              <div className="rounded-2xl bg-amber-500/12 p-4 space-y-1.5">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  Common mistake to avoid
                </p>
                <p className="text-sm leading-relaxed text-foreground">
                  {selectedEntry.commonMistakes}
                </p>
              </div>

              {/* Related Commands */}
              {selectedEntry.relatedCommands.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Related commands
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedEntry.relatedCommands.map((rel) => (
                      <button
                        key={rel}
                        type="button"
                        onClick={() => jumpToRelated(rel)}
                        className="min-h-[36px] rounded-xl bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-foreground hover:bg-primary/12 hover:text-primary transition-colors cursor-pointer"
                      >
                        {rel}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closePopover}
                  className="min-h-[44px] rounded-xl bg-surface px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted cursor-pointer"
                >
                  Close
                </button>
                <Link
                  to={`/tools/terminal?cmd=${encodeURIComponent(selectedEntry.example)}`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  <Terminal className="h-4 w-4" aria-hidden="true" />
                  <span>Try in terminal</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
      <CheatSheetDownloadDialog open={downloadOpen} onOpenChange={setDownloadOpen} />
    </PageContainer>
  );
}
