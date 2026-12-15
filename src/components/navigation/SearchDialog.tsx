import * as React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Search, FileText, ArrowRight, CheckCircle2, Bookmark, X } from 'lucide-react';
import { ALL_LESSONS, getLessonUrl } from '@/data/curriculum/chapters';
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

interface SearchResultItem {
  lesson: (typeof ALL_LESSONS)[number];
  snippet: string | null;
  score: number;
}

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

  const results: SearchResultItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return ALL_LESSONS.slice(0, 10).map((lesson) => ({
        lesson,
        snippet: null,
        score: 0,
      }));
    }

    const source = indexedLessons ?? ALL_LESSONS.map((lesson) => ({ lesson, plainText: '' }));
    const scored: SearchResultItem[] = [];

    for (const item of source) {
      const { lesson, plainText } = item;
      let score = 0;

      if (String(lesson.number) === q) score += 100;
      if (lesson.title.toLowerCase().includes(q)) score += 60;
      if (lesson.keyConcepts.some((k) => k.toLowerCase().includes(q))) score += 40;
      if (lesson.chapterTitle.toLowerCase().includes(q)) score += 25;
      if (lesson.summary.toLowerCase().includes(q)) score += 20;

      const contentMatch = plainText.toLowerCase().includes(q);
      if (contentMatch) score += 10;

      if (score > 0) {
        scored.push({
          lesson,
          snippet: contentMatch ? extractMatchSnippet(plainText, q) : null,
          score,
        });
      }
    }

    return scored.sort((a, b) => b.score - a.score).slice(0, 16);
  }, [query, indexedLessons]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
    }
  }, [open]);

  const handleSelect = (chapterSlug: string, lessonSlug: string) => {
    onOpenChange(false);
    navigate(getLessonUrl(chapterSlug, lessonSlug));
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
      if (target) {
        handleSelect(target.lesson.chapterSlug, target.lesson.slug);
      }
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
        <Dialog.Content
          onKeyDown={handleKeyDown}
          aria-describedby={undefined}
          className="fixed left-1/2 top-[11%] z-50 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-xl"
        >
          <Dialog.Title className="sr-only">Search DockerLearn Documentation</Dialog.Title>
          <div className="flex items-center border-b border-border px-3.5">
            <Search className="mr-2.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles, concepts, commands, and full lesson content (e.g. cgroups, DNAT, OverlayFS)..."
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close search"
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <div className="max-h-[420px] overflow-y-auto p-2 docs-scrollbar">
            {results.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                {indexing
                  ? 'Indexing all 74 lessons...'
                  : `No lessons or content found matching "${query}".`}
              </div>
            ) : (
              <div className="space-y-0.5">
                <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  <span>
                    {query.trim()
                      ? `Matches (${results.length})`
                      : 'Suggested Curriculum Topics'}
                  </span>
                  {indexing && <span className="font-mono text-[10px]">Indexing full text...</span>}
                </div>
                {results.map(({ lesson, snippet }, idx) => {
                  const isCompleted = completedLessonIds.includes(lesson.id);
                  const isBookmarked = bookmarkedLessonIds.includes(lesson.id);
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelect(lesson.chapterSlug, lesson.slug)}
                      className={cn(
                        'flex w-full items-start justify-between gap-3 rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer',
                        isActive ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60'
                      )}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <FileText className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">
                              {String(lesson.number).padStart(2, '0')}
                            </span>
                            <span className="truncate text-sm font-medium">{lesson.title}</span>
                            {isCompleted && (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            )}
                            {isBookmarked && (
                              <Bookmark className="h-3 w-3 shrink-0 fill-brand text-brand" />
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            Ch {lesson.chapterNumber} · {lesson.chapterTitle} —{' '}
                            {snippet ?? lesson.summary}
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

          <div className="flex items-center justify-between border-t border-border bg-surface px-3.5 py-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-3">
              <span>
                <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono">
                  ↑↓
                </kbd>{' '}
                Navigate
              </span>
              <span>
                <kbd className="rounded border border-border bg-background px-1 py-0.5 font-mono">
                  ↵
                </kbd>{' '}
                Open
              </span>
            </div>
            <span className="font-mono text-[10px]">
              {indexedLessons ? '74 lessons indexed' : 'Press Esc to close'}
            </span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
