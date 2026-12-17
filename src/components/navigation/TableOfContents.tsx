import { Bookmark, CheckCircle2, Circle } from 'lucide-react';
import { ReadingProgress } from '@/components/documentation/ReadingProgress';
import { useLearningStore } from '@/stores/useLearningStore';
import { TOTAL_LESSONS } from '@/data/curriculum/chapters';
import { getChapterTheme } from '@/lib/chapterThemes';

export interface TocSection {
  id: string;
  label: string;
}

interface TableOfContentsProps {
  lessonId: string;
  chapterNumber: string;
  sections: TocSection[];
  keyConcepts: string[];
  readingProgress: number;
}

export function TableOfContents({
  lessonId,
  chapterNumber,
  sections,
  keyConcepts,
  readingProgress,
}: TableOfContentsProps) {
  const {
    completedLessonIds,
    bookmarkedLessonIds,
    toggleLessonComplete,
    toggleBookmark,
  } = useLearningStore();

  const isCompleted = completedLessonIds.includes(lessonId);
  const isBookmarked = bookmarkedLessonIds.includes(lessonId);
  const overallPercent = Math.round((completedLessonIds.length / TOTAL_LESSONS) * 100);
  const chapterTheme = getChapterTheme(chapterNumber);

  return (
    <div className="space-y-6 py-6 px-4 text-xs">
      <ReadingProgress value={readingProgress} accentColor={chapterTheme.accentVar} />

      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          On This Page
        </h4>
        <ul className="space-y-1.5">
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="block py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Key Concepts
        </h4>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {keyConcepts.map((concept) => (
            <li key={concept} className="leading-relaxed">
              {concept}
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-1 pt-1">
        <button
          type="button"
          onClick={() => toggleLessonComplete(lessonId)}
          className="flex min-h-[36px] w-full items-center gap-2 rounded-md py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          {isCompleted ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
          ) : (
            <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
          <span>{isCompleted ? 'Completed' : 'Mark as Complete'}</span>
        </button>

        <button
          type="button"
          onClick={() => toggleBookmark(lessonId)}
          className="flex min-h-[36px] w-full items-center gap-2 rounded-md py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <Bookmark
            className={
              isBookmarked
                ? 'h-4 w-4 shrink-0 fill-brand text-brand'
                : 'h-4 w-4 shrink-0 text-muted-foreground'
            }
          />
          <span>{isBookmarked ? 'Bookmarked' : 'Bookmark Lesson'}</span>
        </button>
      </div>

      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Course Progress</span>
          <span className="font-mono font-semibold text-foreground">{overallPercent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Course progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={overallPercent}
          className="h-1 w-full overflow-hidden rounded-full bg-secondary"
        >
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${overallPercent}%`, backgroundColor: chapterTheme.accentVar }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {completedLessonIds.length} of {TOTAL_LESSONS} lessons completed
        </p>
      </div>
    </div>
  );
}
