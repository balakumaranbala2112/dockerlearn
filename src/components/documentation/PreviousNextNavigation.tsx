import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  MessageSquarePlus,
} from 'lucide-react';
import { getLessonUrl } from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';
import { getLessonSourceMeta } from '@/content/registry';
import {
  getGitHubEditLessonUrl,
  getGitHubRequestChangesUrl,
  isGitHubConfigured,
} from '@/config/site';
import type { FlattenedLesson } from '@/data/curriculum/types';

interface PreviousNextNavigationProps {
  lessonId?: string;
  lessonTitle?: string;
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
  lessonId,
  lessonTitle,
  previous,
  next,
  currentChapter,
}: PreviousNextNavigationProps) {
  const chapterTestProgress = useLearningStore((s) => s.chapterTestProgress);
  const showChapterTestPrompt =
    Boolean(currentChapter) &&
    (!next || next.chapterNumber !== currentChapter?.number);
  const testPassed = currentChapter ? chapterTestProgress[currentChapter.id]?.passed : false;

  const sourceMeta = lessonId ? getLessonSourceMeta(lessonId) : undefined;
  const githubConfigured = isGitHubConfigured();
  const editUrl = sourceMeta
    ? getGitHubEditLessonUrl(sourceMeta.chapterFolder, sourceMeta.fileName)
    : '#github-config';
  const currentHref =
    typeof window !== 'undefined' ? window.location.href : 'https://dockerlearn.local';
  const requestChangesUrl = getGitHubRequestChangesUrl(
    lessonTitle ?? 'DockerLearn Lesson',
    currentHref
  );

  return (
    <div className="mt-14 space-y-6">
      {/* End-of-lesson GitHub actions (borderless) */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-5">
          <a
            href={githubConfigured ? editUrl : '#github-config'}
            target={githubConfigured ? '_blank' : undefined}
            rel={githubConfigured ? 'noreferrer' : undefined}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium hover:text-foreground transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Edit this page</span>
          </a>
          <a
            href={githubConfigured ? requestChangesUrl : '#github-config'}
            target={githubConfigured ? '_blank' : undefined}
            rel={githubConfigured ? 'noreferrer' : undefined}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium hover:text-foreground transition-colors"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            <span>Request changes</span>
          </a>
        </div>
        <span>Progress is saved locally in your browser</span>
      </div>

      {showChapterTestPrompt && currentChapter && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl bg-brand-subtle/60 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
              <Award className="h-4 w-4" />
              <span>Chapter {currentChapter.number} Checkpoint</span>
              {testPassed && <CheckCircle2 className="h-4 w-4 text-success" />}
            </div>
            <p className="text-sm font-medium text-foreground">
              {testPassed
                ? `You passed the Chapter ${currentChapter.number} Final Test. Retake it anytime.`
                : `Finished Chapter ${currentChapter.number} (${currentChapter.shortTitle})? Try the 10-question Chapter Test.`}
            </p>
          </div>
          <Link
            to={`/quiz/${currentChapter.slug}`}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-background px-5 py-2 text-xs font-semibold text-foreground hover:bg-accent transition-colors"
          >
            <span>{testPassed ? 'Review Final Test' : 'Take Final Test'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <nav aria-label="Lesson pagination" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {previous ? (
          <Link
            to={getLessonUrl(previous.chapterSlug, previous.slug)}
            className="group flex flex-col rounded-2xl bg-surface p-5 transition-colors hover:bg-accent"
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
            className="group flex flex-col items-end rounded-2xl bg-surface p-5 text-right transition-colors hover:bg-accent"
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
