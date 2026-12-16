import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Award, CheckCircle2 } from 'lucide-react';
import { getLessonUrl } from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';
import type { FlattenedLesson } from '@/data/curriculum/types';

interface PreviousNextNavigationProps {
  previous: FlattenedLesson | null;
  next: FlattenedLesson | null;
  currentChapter?: {
    id: string;
    number: string;
    slug: string;
    shortTitle: string;
  };
}

export function PreviousNextNavigation({
  previous,
  next,
  currentChapter,
}: PreviousNextNavigationProps) {
  const chapterTestProgress = useLearningStore((s) => s.chapterTestProgress);
  const showChapterTestPrompt =
    Boolean(currentChapter) &&
    (!next || next.chapterNumber !== currentChapter?.number);
  const testPassed = currentChapter ? chapterTestProgress[currentChapter.id]?.passed : false;

  return (
    <div className="mt-10 space-y-5 border-t border-border pt-6">
      {showChapterTestPrompt && currentChapter && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-brand/30 bg-brand-subtle/35 p-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
              <Award className="h-4 w-4" />
              <span>Chapter {currentChapter.number} Checkpoint</span>
              {testPassed && <CheckCircle2 className="h-4 w-4 text-success" />}
            </div>
            <p className="text-sm font-medium text-foreground">
              {testPassed
                ? `You passed the Chapter ${currentChapter.number} Final Test! You can retake it anytime.`
                : `Finished Chapter ${currentChapter.number} (${currentChapter.shortTitle})? Take the 10-question Final Test (+100 XP).`}
            </p>
          </div>
          <Link
            to={`/quiz/${currentChapter.slug}`}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-brand/40 bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
          >
            {testPassed ? 'Review Final Test' : 'Take Final Test'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <nav
        aria-label="Lesson pagination"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {previous ? (
          <Link
            to={getLessonUrl(previous.chapterSlug, previous.slug)}
            className="group flex flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/25"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              Previous
            </span>
            <span className="mt-1.5 font-display text-base font-semibold text-foreground">
              {String(previous.number).padStart(2, '0')}. {previous.title}
            </span>
            <span className="mt-0.5 text-xs text-muted-foreground">
              Ch {previous.chapterNumber} · {previous.chapterTitle}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {next ? (
          <Link
            to={getLessonUrl(next.chapterSlug, next.slug)}
            className="group flex flex-col items-end rounded-xl border border-border bg-card p-4 text-right transition-colors hover:border-foreground/25"
          >
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              Next
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1.5 font-display text-base font-semibold text-foreground">
              {String(next.number).padStart(2, '0')}. {next.title}
            </span>
            <span className="mt-0.5 text-xs text-muted-foreground">
              Ch {next.chapterNumber} · {next.chapterTitle}
            </span>
          </Link>
        ) : (
          <div />
        )}
      </nav>
    </div>
  );
}
