import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, ChevronDown, ChevronRight, CheckCircle2, Search } from 'lucide-react';
import { CHAPTERS, getLessonUrl } from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';
import { cn } from '@/lib/utils';

type SidebarViewFilter = 'all' | 'bookmarked' | 'completed';

interface ChapterSidebarProps {
  currentLessonId?: string;
  onNavigate?: () => void;
}

export function ChapterSidebar({ currentLessonId, onNavigate }: ChapterSidebarProps) {
  const [filter, setFilter] = useState('');
  const [viewFilter, setViewFilter] = useState<SidebarViewFilter>('all');
  const {
    completedLessonIds,
    bookmarkedLessonIds,
    expandedChapterIds,
    toggleChapterExpanded,
  } = useLearningStore();

  const filteredChapters = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return CHAPTERS.map((chapter) => {
      const chapterMatchesQuery =
        !q ||
        chapter.shortTitle.toLowerCase().includes(q) ||
        chapter.number.includes(q);

      const matchingLessons = chapter.lessons.filter((lesson) => {
        if (viewFilter === 'bookmarked' && !bookmarkedLessonIds.includes(lesson.id)) {
          return false;
        }
        if (viewFilter === 'completed' && !completedLessonIds.includes(lesson.id)) {
          return false;
        }
        if (!q) return true;
        return (
          chapterMatchesQuery ||
          lesson.title.toLowerCase().includes(q) ||
          String(lesson.number).includes(q)
        );
      });

      if (matchingLessons.length > 0) {
        return { ...chapter, lessons: matchingLessons };
      }
      return null;
    }).filter((c): c is NonNullable<typeof c> => c !== null);
  }, [filter, viewFilter, bookmarkedLessonIds, completedLessonIds]);

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter 74 topics..."
            aria-label="Filter curriculum topics"
            className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-background p-0.5 text-[11px]">
          {(['all', 'bookmarked', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setViewFilter(tab)}
              className={cn(
                'rounded px-1.5 py-1 font-medium capitalize transition-colors cursor-pointer',
                viewFilter === tab
                  ? 'bg-accent text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <nav
        aria-label="Curriculum chapters"
        className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1.5 docs-scrollbar"
      >
        {filteredChapters.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">
            {viewFilter === 'bookmarked'
              ? 'No bookmarked topics yet.'
              : viewFilter === 'completed'
              ? 'No completed topics yet.'
              : 'No matching topics found.'}
          </p>
        ) : (
          filteredChapters.map((chapter) => {
            const isFiltered = filter.trim().length > 0 || viewFilter !== 'all';
            const isExpanded = isFiltered || expandedChapterIds.includes(chapter.id);
            const fullChapter = CHAPTERS.find((c) => c.id === chapter.id) ?? chapter;
            const completedInChapter = fullChapter.lessons.filter((l) =>
              completedLessonIds.includes(l.id)
            ).length;

            return (
              <div key={chapter.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleChapterExpanded(chapter.id)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs font-semibold text-foreground hover:bg-accent/70 transition-colors cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="font-mono text-[11px] text-brand">{chapter.number}</span>
                    <span className="truncate">{chapter.shortTitle}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] font-normal text-muted-foreground">
                    {completedInChapter}/{fullChapter.lessons.length}
                  </span>
                </button>

                {isExpanded && (
                  <ul className="ml-3 border-l border-border pl-2 space-y-0.5 py-0.5">
                    {chapter.lessons.map((lesson) => {
                      const isActive = lesson.id === currentLessonId;
                      const isDone = completedLessonIds.includes(lesson.id);
                      const isSaved = bookmarkedLessonIds.includes(lesson.id);

                      return (
                        <li key={lesson.id}>
                          <Link
                            to={getLessonUrl(chapter.slug, lesson.slug)}
                            onClick={onNavigate}
                            className={cn(
                              'group flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors',
                              isActive
                                ? 'bg-brand-subtle font-medium text-brand'
                                : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <span
                                className={cn(
                                  'font-mono text-[10px] shrink-0',
                                  isActive ? 'text-brand' : 'text-muted-foreground/75'
                                )}
                              >
                                {String(lesson.number).padStart(2, '0')}
                              </span>
                              <span className="truncate">{lesson.title}</span>
                            </span>
                            <span className="flex shrink-0 items-center gap-1">
                              {isSaved && (
                                <Bookmark className="h-3 w-3 fill-brand text-brand" />
                              )}
                              {isDone ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              ) : isActive ? (
                                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                              ) : null}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </nav>
    </div>
  );
}
