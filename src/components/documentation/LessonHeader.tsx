import { Bookmark, CheckCircle2, Circle, Clock } from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChapterMotif } from './ChapterMotif';
import { TOTAL_LESSONS, getLessonUrl } from '@/data/curriculum/chapters';
import { getChapterTheme } from '@/lib/chapterThemes';
import type { DifficultyLevel } from '@/data/curriculum/types';
import { useLearningStore } from '@/stores/useLearningStore';

interface LessonHeaderProps {
  lessonId: string;
  lessonNumber: number;
  title: string;
  summary: string;
  readingTimeMinutes: number;
  chapterNumber: string;
  chapterTitle: string;
  chapterSlug: string;
  firstChapterLessonSlug: string;
  level: DifficultyLevel;
}

export function LessonHeader({
  lessonId,
  lessonNumber,
  title,
  summary,
  readingTimeMinutes,
  chapterNumber,
  chapterTitle,
  chapterSlug,
  firstChapterLessonSlug,
  level,
}: LessonHeaderProps) {
  const {
    completedLessonIds,
    bookmarkedLessonIds,
    toggleLessonComplete,
    toggleBookmark,
  } = useLearningStore();

  const isCompleted = completedLessonIds.includes(lessonId);
  const isBookmarked = bookmarkedLessonIds.includes(lessonId);
  const chapterTheme = getChapterTheme(chapterNumber);

  return (
    <header className="space-y-4">
      <Breadcrumbs
        items={[
          { label: 'Docs', to: '/docs' },
          {
            label: `Chapter ${chapterNumber} — ${chapterTitle}`,
            to: getLessonUrl(chapterSlug, firstChapterLessonSlug),
          },
          { label: `${String(lessonNumber).padStart(2, '0')}. ${title}` },
        ]}
      />

      <div
        className="rounded-xl border border-border p-5 sm:p-7"
        style={{
          borderTopWidth: '4px',
          borderTopColor: chapterTheme.accentVar,
          background: `linear-gradient(180deg, ${chapterTheme.subtleVar} 0%, var(--card) 58%)`,
        }}
      >
        <div className="flex flex-col-reverse gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center rounded-md border px-2.5 py-0.5 font-mono text-xs font-semibold"
                style={{
                  backgroundColor: chapterTheme.subtleVar,
                  color: chapterTheme.accentVar,
                  borderColor: 'currentColor',
                }}
              >
                Chapter {chapterNumber}
              </span>
              <Badge variant="outline" className="bg-background/80 font-mono text-xs">
                Topic {String(lessonNumber).padStart(2, '0')} / {TOTAL_LESSONS}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {level}
              </Badge>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {readingTimeMinutes} min read
              </span>
            </div>

            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl sm:leading-tight">
              {title}
            </h1>

            <p className="text-base leading-relaxed text-prose sm:text-lg">{summary}</p>
          </div>

          <ChapterMotif
            chapterNumber={chapterNumber}
            className="h-14 w-14 sm:h-20 sm:w-20"
          />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-border/70 pt-4">
          <Button
            type="button"
            variant={isCompleted ? 'outline' : 'brand'}
            size="sm"
            onClick={() => toggleLessonComplete(lessonId)}
            style={
              !isCompleted
                ? {
                    backgroundColor: chapterTheme.accentVar,
                    color: 'var(--chapter-btn-fg)',
                  }
                : undefined
            }
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-success" />
                Completed
              </>
            ) : (
              <>
                <Circle className="h-4 w-4" />
                Mark Complete
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => toggleBookmark(lessonId)}
            className="bg-background/80"
          >
            <Bookmark
              className={isBookmarked ? 'h-4 w-4 fill-brand text-brand' : 'h-4 w-4'}
            />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </Button>
        </div>
      </div>
    </header>
  );
}
