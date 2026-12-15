import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getLessonUrl } from '@/data/curriculum/chapters';
import type { FlattenedLesson } from '@/data/curriculum/types';

interface PreviousNextNavigationProps {
  previous: FlattenedLesson | null;
  next: FlattenedLesson | null;
}

export function PreviousNextNavigation({
  previous,
  next,
}: PreviousNextNavigationProps) {
  return (
    <nav
      aria-label="Lesson pagination"
      className="mt-8 grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-2"
    >
      {previous ? (
        <Link
          to={getLessonUrl(previous.chapterSlug, previous.slug)}
          className="group flex flex-col rounded-lg border border-border bg-card p-4 transition-colors hover:border-foreground/25"
        >
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
            Previous
          </span>
          <span className="mt-1 text-sm font-medium text-foreground">
            {String(previous.number).padStart(2, '0')}. {previous.title}
          </span>
          <span className="mt-0.5 text-[11px] text-muted-foreground">
            Ch {previous.chapterNumber} · {previous.chapterTitle}
          </span>
        </Link>
      ) : (
        <div />
      )}

      {next ? (
        <Link
          to={getLessonUrl(next.chapterSlug, next.slug)}
          className="group flex flex-col items-end rounded-lg border border-border bg-card p-4 text-right transition-colors hover:border-foreground/25"
        >
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            Next
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="mt-1 text-sm font-medium text-foreground">
            {String(next.number).padStart(2, '0')}. {next.title}
          </span>
          <span className="mt-0.5 text-[11px] text-muted-foreground">
            Ch {next.chapterNumber} · {next.chapterTitle}
          </span>
        </Link>
      ) : (
        <div />
      )}
    </nav>
  );
}
