import { Link, useLocation } from 'react-router-dom';
import { Award, Bookmark, CheckCircle2, ChevronDown, ChevronRight, Folder, FolderOpen } from 'lucide-react';
import { CHAPTERS, getLessonUrl } from '@/data/curriculum/chapters';
import { getChapterTheme } from '@/lib/chapterThemes';
import { useLearningStore } from '@/stores/useLearningStore';
import { cn } from '@/lib/utils';

interface ChapterSidebarProps {
  currentLessonId?: string;
  onNavigate?: () => void;
}

export function ChapterSidebar({ currentLessonId, onNavigate }: ChapterSidebarProps) {
  const location = useLocation();
  const {
    completedLessonIds,
    bookmarkedLessonIds,
    expandedChapterIds,
    chapterTestProgress,
    toggleChapterExpanded,
  } = useLearningStore();

  const expandedSet = new Set(Array.isArray(expandedChapterIds) ? expandedChapterIds : []);

  return (
    <div className="flex h-full flex-col">
      <nav
        aria-label="Curriculum chapters"
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1.5 docs-scrollbar"
      >
        {CHAPTERS.map((chapter) => {
          const isExpanded = expandedSet.has(chapter.id);
          const completedInChapter = chapter.lessons.filter((l) =>
            completedLessonIds.includes(l.id)
          ).length;
          const chapterTheme = getChapterTheme(chapter.number);
          const FolderIcon = isExpanded ? FolderOpen : Folder;

          return (
            <div key={chapter.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleChapterExpanded(chapter.id)}
                aria-expanded={isExpanded}
                className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs font-semibold text-foreground hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <FolderIcon
                    className="h-4 w-4 shrink-0"
                    style={{ color: chapterTheme.accentVar }}
                    aria-hidden="true"
                  />
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: chapterTheme.accentVar }}
                  >
                    {chapter.number}
                  </span>
                  <span className="truncate">{chapter.shortTitle}</span>
                </div>
                <span className="shrink-0 font-mono text-xs font-normal text-muted-foreground">
                  {completedInChapter}/{chapter.lessons.length}
                </span>
              </button>

              {isExpanded && (
                <ul className="ml-4 pl-2.5 space-y-0.5 py-0.5">
                  {chapter.lessons.map((lesson) => {
                    const isActive = lesson.id === currentLessonId;
                    const isDone = completedLessonIds.includes(lesson.id);
                    const isSaved = bookmarkedLessonIds.includes(lesson.id);

                    return (
                      <li key={lesson.id}>
                        <Link
                          to={getLessonUrl(chapter.slug, lesson.slug)}
                          onClick={onNavigate}
                          style={
                            isActive
                              ? { color: chapterTheme.accentVar }
                              : undefined
                          }
                          className={cn(
                            'group flex min-h-[34px] items-center justify-between gap-2 rounded-md px-2 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            isActive
                              ? 'font-semibold'
                              : 'text-prose/85 hover:text-foreground'
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                'font-mono text-xs shrink-0',
                                isActive ? '' : 'text-muted-foreground'
                              )}
                            >
                              {String(lesson.number).padStart(2, '0')}
                            </span>
                            <span className="truncate">{lesson.title}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1">
                            {isSaved && (
                              <Bookmark className="h-3.5 w-3.5 fill-current text-brand" />
                            )}
                            {isDone && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                            )}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                  <li className="pt-1">
                    <Link
                      to={`/quiz/${chapter.slug}`}
                      onClick={onNavigate}
                      className={cn(
                        'flex min-h-[34px] items-center justify-between gap-2 rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        location.pathname === `/quiz/${chapter.slug}`
                          ? 'text-foreground font-semibold'
                          : 'text-brand hover:underline'
                      )}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Award className="h-3.5 w-3.5 shrink-0" />
                        <span>Chapter Final Test</span>
                      </span>
                      {chapterTestProgress[chapter.id]?.passed && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
                      )}
                    </Link>
                  </li>
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
