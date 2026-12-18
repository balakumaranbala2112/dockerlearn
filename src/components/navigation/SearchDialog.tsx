import * as React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  FileText,
  Search,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { ALL_LESSONS, getLessonUrl } from '@/data/curriculum/chapters';
import { DOCKER_COMMANDS } from '@/data/commands';
import { GLOSSARY } from '@/data/glossary';
import { useLearningStore } from '@/stores/useLearningStore';
import {
  extractMatchSnippet,
  getSearchIndex,
  type SearchableLesson,
} from '@/lib/searchIndex';
import { cn } from '@/lib/utils';

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ResultKind = 'lesson' | 'command' | 'glossary' | 'tool';

interface UnifiedSearchResult {
  id: string;
  kind: ResultKind;
  title: string;
  subtitle: string;
  to: string;
  score: number;
  lessonMeta?: {
    number: number;
    completed: boolean;
    bookmarked: boolean;
  };
}

const INTERACTIVE_TOOLS = [
  {
    id: 'tool-dockerfile',
    title: 'Dockerfile Builder',
    subtitle: '7 stacks · multi-stage, .dockerignore, Bad vs Good comparison',
    to: '/tools/dockerfile-builder',
    keywords: 'dockerfile builder python node go rust java php dotnet',
  },
  {
    id: 'tool-terminal',
    title: 'Simulated Docker Terminal',
    subtitle: 'In-browser docker CLI + live container/network topology',
    to: '/tools/terminal',
    keywords: 'terminal sandbox simulator run ps logs playground',
  },
  {
    id: 'tool-cache',
    title: 'Layer Cache Simulator',
    subtitle: 'Reorder Dockerfile lines and watch cache hits & cascades',
    to: '/tools/cache-simulator',
    keywords: 'layer cache simulator invalidation buildkit',
  },
  {
    id: 'tool-builders',
    title: 'Visual Command & Compose Builders',
    subtitle: 'Interactive docker run flag composer + Compose YAML stack builder',
    to: '/tools/builders',
    keywords: 'docker run compose builder yaml generator',
  },
  {
    id: 'tool-challenges',
    title: 'Break-It / Fix-It Challenges',
    subtitle: 'Diagnose and repair broken Dockerfiles and Compose incidents',
    to: '/challenges',
    keywords: 'challenges debug sadservers exit 137 fix bug',
  },
  {
    id: 'tool-projects',
    title: 'Guided Practical Labs',
    subtitle: '8 interactive projects from Nginx and MERN to AWS EC2',
    to: '/projects',
    keywords: 'projects labs nginx mern ec2 mongo compose',
  },
  {
    id: 'tool-guides',
    title: 'Docker Field Guides',
    subtitle: 'Operational playbooks for runtimes, exit codes, multi-arch Buildx, BuildKit, and signing',
    to: '/guides',
    keywords: 'guides playbooks colima orbstack exit 137 buildx multiarch bake cosign rootless',
  },
  {
    id: 'tool-glossary',
    title: 'Docker Glossary',
    subtitle: 'Plain-English container definitions',
    to: '/glossary',
    keywords: 'glossary definitions terms dictionary',
  },
  {
    id: 'tool-cheatsheet',
    title: 'Printable Docker Cheat Sheet',
    subtitle: 'Single-page desk reference & PDF export',
    to: '/cheatsheet',
    keywords: 'cheatsheet pdf print commands reference',
  },
  {
    id: 'tool-profile',
    title: 'Learner Profile, Badges & Share Card',
    subtitle: 'View achievements, edit profile privacy, and export PNG card',
    to: '/profile',
    keywords: 'profile badges achievements png share card account',
  },
];

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [indexedLessons, setIndexedLessons] = useState<SearchableLesson[] | null>(null);
  const [indexing, setIndexing] = useState(false);

  const navigate = useNavigate();
  const { completedLessonIds, bookmarkedLessonIds } = useLearningStore();

  useEffect(() => {
    if (!open || indexedLessons) return;
    let active = true;
    setIndexing(true);
    getSearchIndex()
      .then((data) => {
        if (active) {
          setIndexedLessons(data);
          setIndexing(false);
        }
      })
      .catch(() => {
        if (active) setIndexing(false);
      });
    return () => {
      active = false;
    };
  }, [open, indexedLessons]);

  const results: UnifiedSearchResult[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [
        ...INTERACTIVE_TOOLS.slice(0, 3).map((t) => ({
          id: t.id,
          kind: 'tool' as const,
          title: t.title,
          subtitle: t.subtitle,
          to: t.to,
          score: 100,
        })),
        ...ALL_LESSONS.slice(0, 7).map((lesson) => ({
          id: lesson.id,
          kind: 'lesson' as const,
          title: lesson.title,
          subtitle: `Ch ${lesson.chapterNumber} · ${lesson.chapterTitle}: ${lesson.summary}`,
          to: getLessonUrl(lesson.chapterSlug, lesson.slug),
          score: 0,
          lessonMeta: {
            number: lesson.number,
            completed: completedLessonIds.includes(lesson.id),
            bookmarked: bookmarkedLessonIds.includes(lesson.id),
          },
        })),
      ];
    }

    const scored: UnifiedSearchResult[] = [];

    // 1. Interactive tools
    for (const t of INTERACTIVE_TOOLS) {
      let score = 0;
      if (t.title.toLowerCase().includes(q)) score += 75;
      if (t.keywords.includes(q)) score += 45;
      if (score > 0) {
        scored.push({
          id: t.id,
          kind: 'tool',
          title: t.title,
          subtitle: t.subtitle,
          to: t.to,
          score,
        });
      }
    }

    // 2. CLI Commands
    for (const cmd of DOCKER_COMMANDS) {
      let score = 0;
      if (cmd.command.toLowerCase().includes(q)) score += 70;
      if (
        cmd.example.toLowerCase().includes(q) ||
        cmd.explanation.toLowerCase().includes(q) ||
        cmd.flags.some((f) => f.flag.toLowerCase().includes(q) || f.explanation.toLowerCase().includes(q))
      ) {
        score += 35;
      }
      if (score > 0) {
        scored.push({
          id: `cmd-${cmd.id}`,
          kind: 'command',
          title: cmd.command,
          subtitle: `${cmd.category} · ${cmd.explanation}`,
          to: `/commands?id=${encodeURIComponent(cmd.id)}`,
          score,
        });
      }
    }

    // 3. Glossary entries
    for (const g of Object.values(GLOSSARY)) {
      let score = 0;
      if (g.label.toLowerCase().includes(q) || g.term.toLowerCase().includes(q)) score += 65;
      if (g.short.toLowerCase().includes(q)) score += 25;
      if (score > 0) {
        scored.push({
          id: `gloss-${g.term}`,
          kind: 'glossary',
          title: g.label,
          subtitle: `${g.category} · ${g.short}`,
          to: '/glossary',
          score,
        });
      }
    }

    // 4. Lessons
    const source = indexedLessons ?? ALL_LESSONS.map((lesson) => ({ lesson, plainText: '' }));
    for (const { lesson, plainText } of source) {
      let score = 0;
      if (String(lesson.number) === q) score += 100;
      if (lesson.title.toLowerCase().includes(q)) score += 60;
      if (lesson.keyConcepts.some((k) => k.toLowerCase().includes(q))) score += 40;
      if (lesson.chapterTitle.toLowerCase().includes(q)) score += 25;
      if (lesson.summary.toLowerCase().includes(q)) score += 20;

      const contentMatch = plainText.toLowerCase().includes(q);
      if (contentMatch) score += 10;

      if (score > 0) {
        const snippet = contentMatch ? extractMatchSnippet(plainText, q) : null;
        scored.push({
          id: lesson.id,
          kind: 'lesson',
          title: lesson.title,
          subtitle: `Ch ${lesson.chapterNumber} · ${lesson.chapterTitle}: ${snippet ?? lesson.summary}`,
          to: getLessonUrl(lesson.chapterSlug, lesson.slug),
          score,
          lessonMeta: {
            number: lesson.number,
            completed: completedLessonIds.includes(lesson.id),
            bookmarked: bookmarkedLessonIds.includes(lesson.id),
          },
        });
      }
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, 18);
  }, [query, indexedLessons, completedLessonIds, bookmarkedLessonIds]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const handleNavigate = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = results[activeIndex];
      if (target) handleNavigate(target.to);
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
        <Dialog.Content
          onKeyDown={handleKeyDown}
          aria-describedby={undefined}
          className="fixed left-1/2 top-[11%] z-50 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-2xl"
        >
          <Dialog.Title className="sr-only">Search DockerLearn</Dialog.Title>
          <div className="flex items-center bg-surface/65 px-3.5">
            <Search className="mr-2.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lessons, docker commands, glossary terms, or tools..."
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close search"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="max-h-[420px] overflow-y-auto p-2 docs-scrollbar">
            {results.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                {indexing
                  ? 'Indexing lessons, commands & glossary...'
                  : `No lessons, commands, glossary terms, or tools found matching "${query}".`}
              </div>
            ) : (
              <div className="space-y-0.5">
                <div className="flex items-center justify-between px-2.5 py-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <span>
                    {query.trim() ? `Matches (${results.length})` : 'Tools & Quick Jump'}
                  </span>
                  {indexing && <span className="font-mono text-xs">Indexing full text...</span>}
                </div>

                {results.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const Icon =
                    item.kind === 'tool'
                      ? Wrench
                      : item.kind === 'command'
                      ? Terminal
                      : item.kind === 'glossary'
                      ? BookOpen
                      : FileText;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleNavigate(item.to)}
                      className={cn(
                        'flex w-full items-start justify-between gap-3 rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer',
                        isActive ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                      )}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.lessonMeta && (
                              <span className="font-mono text-xs text-muted-foreground">
                                {String(item.lessonMeta.number).padStart(2, '0')}
                              </span>
                            )}
                            <span className="truncate text-sm font-medium">{item.title}</span>
                            <span className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-xs text-muted-foreground capitalize">
                              {item.kind}
                            </span>
                            {item.lessonMeta?.completed && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                            )}
                            {item.lessonMeta?.bookmarked && (
                              <Bookmark className="h-3.5 w-3.5 shrink-0 fill-brand text-brand" />
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={cn(
                          'mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground transition-opacity',
                          isActive ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between bg-surface px-3.5 py-2.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-3">
              <span>
                <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs">
                  ↑↓
                </kbd>{' '}
                Navigate
              </span>
              <span>
                <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs">
                  ↵
                </kbd>{' '}
                Open
              </span>
            </div>
            <span className="font-mono text-xs">
              Lessons · CLI · Glossary · Tools
            </span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
