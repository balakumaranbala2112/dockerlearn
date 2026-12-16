import { Bookmark, CheckCircle2, Circle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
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
        <ul className="space-y-1.5 border-l border-border pl-3">
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="block py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Key Concepts
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {keyConcepts.map((concept) => (
            <Badge key={concept} variant="secondary" className="font-normal text-xs">
              {concept}
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-border pt-4">
        <button
          type="button"
          onClick={() => toggleLessonComplete(lessonId)}
          className="flex w-full items-center justify-between rounded-md border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {isCompleted ? (
              <CheckCircle2 className="h-4 w-4 text-success" />
            ) : (
              <Circle className="h-4 w-4 text-muted-foreground" />
            )}
            {isCompleted ? 'Completed' : 'Mark as Complete'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => toggleBookmark(lessonId)}
          className="flex w-full items-center justify-between rounded-md border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Bookmark
              className={
                isBookmarked ? 'h-4 w-4 fill-brand text-brand' : 'h-4 w-4 text-muted-foreground'
              }
            />
            {isBookmarked ? 'Bookmarked' : 'Bookmark Lesson'}
          </span>
        </button>
      </div>

      <div className="rounded-md border border-border bg-surface p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Course Progress</span>
          <span className="font-mono font-semibold text-foreground">{overallPercent}%</span>
        </div>
        <Progress value={overallPercent} className="h-2" />
        <p className="text-xs text-muted-foreground">
          {completedLessonIds.length} of {TOTAL_LESSONS} lessons completed
        </p>
      </div>
    </div>
  );
}
