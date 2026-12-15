import { Bookmark, CheckCircle2, Circle, Clock } from 'lucide-react';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TOTAL_LESSONS, getLessonUrl } from '@/data/curriculum/chapters';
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

  return (
    <header className="space-y-4 border-b border-border pb-6">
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand" className="font-mono">
            Chapter {chapterNumber}
          </Badge>
          <Badge variant="outline" className="font-mono">
            Topic {String(lessonNumber).padStart(2, '0')} / {TOTAL_LESSONS}
          </Badge>
          <Badge variant="secondary">{level}</Badge>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          <span>{readingTimeMinutes} min read</span>
        </div>
      </div>

      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
      <p className="text-base leading-relaxed text-muted-foreground">{summary}</p>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button
          type="button"
          variant={isCompleted ? 'outline' : 'brand'}
          size="sm"
          onClick={() => toggleLessonComplete(lessonId)}
        >
          {isCompleted ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Completed
            </>
          ) : (
            <>
              <Circle className="h-3.5 w-3.5" />
              Mark Complete
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => toggleBookmark(lessonId)}
        >
          <Bookmark
            className={isBookmarked ? 'h-3.5 w-3.5 fill-brand text-brand' : 'h-3.5 w-3.5'}
          />
          {isBookmarked ? 'Bookmarked' : 'Bookmark'}
        </Button>
      </div>
    </header>
  );
}
