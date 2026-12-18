import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  GitPullRequest,
  Lightbulb,
  MessageSquarePlus,
} from 'lucide-react';
import { getLessonUrl } from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';
import {
  getGitHubIssueUrl,
  getGitHubRepoUrl,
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
  lessonTitle,
  previous,
  next,
  currentChapter,
}: PreviousNextNavigationProps) {
  const { completedLessonIds, chapterTestProgress } = useLearningStore();
  const showChapterTestPrompt =
    Boolean(currentChapter) &&
    (!next || next.chapterNumber !== currentChapter?.number);
  const testPassed = currentChapter ? chapterTestProgress[currentChapter.id]?.passed : false;

  const githubConfigured = isGitHubConfigured();
  const repoUrl = getGitHubRepoUrl();
  const currentHref =
    typeof window !== 'undefined' ? window.location.href : 'https://dockerlearn.local';
  const suggestImprovementUrl = getGitHubIssueUrl({
    title: `Suggestion: ${lessonTitle ?? 'DockerLearn Lesson'}`,
    labels: 'enhancement',
    body: `**Lesson:** ${lessonTitle ?? 'DockerLearn Lesson'}\n**URL:** ${currentHref}\n\n**Suggested improvement:**\n`,
  });
  const reportErrorUrl = getGitHubRequestChangesUrl(
    lessonTitle ?? 'DockerLearn Lesson',
    currentHref,
  );
  const requestTopicUrl = getGitHubIssueUrl({
    title: 'Topic request: ',
    labels: 'topic-request',
    body: `**Requested Docker concept or lab:**\n\n**Why it helps learners:**\n`,
  });

  const prevDone = previous ? completedLessonIds.includes(previous.id) : false;
  const nextDone = next ? completedLessonIds.includes(next.id) : false;

  return (
    <div className="mt-14 space-y-6">
      {/* Structured contribution actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-[13px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-5">
          <a
            href={githubConfigured ? suggestImprovementUrl : '#github-config'}
            target={githubConfigured ? '_blank' : undefined}
            rel={githubConfigured ? 'noreferrer' : undefined}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium hover:text-foreground transition-colors"
          >
            <Lightbulb className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            <span>Suggest an improvement</span>
          </a>
          <a
            href={githubConfigured ? reportErrorUrl : '#github-config'}
            target={githubConfigured ? '_blank' : undefined}
            rel={githubConfigured ? 'noreferrer' : undefined}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium hover:text-foreground transition-colors"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Report an error</span>
          </a>
          <a
            href={githubConfigured ? requestTopicUrl : '#github-config'}
            target={githubConfigured ? '_blank' : undefined}
            rel={githubConfigured ? 'noreferrer' : undefined}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium hover:text-foreground transition-colors"
          >
            <span>Request a topic</span>
          </a>
          <a
            href={githubConfigured ? `${repoUrl}/blob/main/CONTRIBUTING.md` : '#github-config'}
            target={githubConfigured ? '_blank' : undefined}
            rel={githubConfigured ? 'noreferrer' : undefined}
            className="inline-flex min-h-[36px] items-center gap-1.5 font-medium hover:text-foreground transition-colors"
          >
            <GitPullRequest className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Contribute to DockerLearn</span>
          </a>
        </div>
        <span>Changes reviewed via Pull Request &amp; CI</span>
      </div>

      {showChapterTestPrompt && currentChapter && (
        <div className="flex flex-col justify-between gap-4 rounded-xl bg-brand-subtle/55 p-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-[12.5px] font-bold uppercase tracking-wider text-brand">
              <Award className="h-4 w-4" aria-hidden="true" />
              <span>Chapter {currentChapter.number} Checkpoint</span>
              {testPassed && <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />}
            </div>
            <p className="text-sm font-medium text-foreground">
              {testPassed
                ? `You passed the Chapter ${currentChapter.number} Final Test. Retake it anytime.`
                : `Finished Chapter ${currentChapter.number} (${currentChapter.shortTitle})? Try the 10-question Chapter Test.`}
            </p>
          </div>
          <Link
            to={`/quiz/${currentChapter.slug}`}
            className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-background px-5 py-2 text-[13px] font-semibold text-foreground hover:bg-accent transition-colors"
          >
            <span>{testPassed ? 'Review Final Test' : 'Take Final Test'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Compact, Balanced Previous / Next Lesson Pagination */}
      <nav aria-label="Lesson pagination" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {previous ? (
          <Link
            to={getLessonUrl(previous.chapterSlug, previous.slug)}
            className="group flex h-full flex-col justify-between rounded-xl bg-surface p-4 text-left ring-1 ring-border/60 transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-center justify-between gap-2 text-[12.5px] font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                <span>Previous lesson</span>
              </span>
              {prevDone && (
                <span className="inline-flex items-center gap-1 font-mono text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Done
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[12.5px] font-semibold text-muted-foreground">
                #{String(previous.number).padStart(2, '0')}
              </span>
              <span className="font-display text-[15px] font-semibold leading-snug text-foreground line-clamp-2">
                {previous.title}
              </span>
            </div>

            <span className="mt-1.5 font-mono text-[12.5px] text-muted-foreground truncate">
              Ch {previous.chapterNumber} · {previous.chapterTitle}
            </span>
          </Link>
        ) : (
          <div className="hidden sm:flex h-full flex-col justify-center rounded-xl bg-surface/40 p-4 text-left ring-1 ring-border/40">
            <span className="font-mono text-[12.5px] font-medium text-muted-foreground">
              Start of curriculum
            </span>
            <span className="mt-1 text-sm text-muted-foreground">
              You are reading Lesson 01.
            </span>
          </div>
        )}

        {next ? (
          <Link
            to={getLessonUrl(next.chapterSlug, next.slug)}
            className="group flex h-full flex-col justify-between rounded-xl bg-brand-subtle/40 p-4 text-left ring-1 ring-brand/30 transition-colors hover:bg-brand-subtle/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-right"
          >
            <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-brand sm:flex-row-reverse">
              <span className="inline-flex items-center gap-1.5">
                <span>Next recommended</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
              {nextDone ? (
                <span className="inline-flex items-center gap-1 font-mono text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Done
                </span>
              ) : (
                <span className="font-mono text-brand/80">Continue</span>
              )}
            </div>

            <div className="mt-2.5 flex items-baseline gap-2 sm:justify-end">
              <span className="font-mono text-[12.5px] font-semibold text-brand">
                #{String(next.number).padStart(2, '0')}
              </span>
              <span className="font-display text-[15px] font-semibold leading-snug text-foreground line-clamp-2">
                {next.title}
              </span>
            </div>

            <span className="mt-1.5 font-mono text-[12.5px] text-muted-foreground truncate">
              Ch {next.chapterNumber} · {next.chapterTitle}
            </span>
          </Link>
        ) : (
          <Link
            to="/projects"
            className="group flex h-full flex-col justify-between rounded-xl bg-brand-subtle/40 p-4 text-left ring-1 ring-brand/30 transition-colors hover:bg-brand-subtle/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-right"
          >
            <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold text-brand sm:flex-row-reverse">
              <span className="inline-flex items-center gap-1.5">
                <span>Next recommended</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
              <span className="font-mono text-brand/80">Hands-on</span>
            </div>

            <div className="mt-2.5 font-display text-[15px] font-semibold text-foreground">
              Build the 8 Guided Projects
            </div>
            <span className="mt-1.5 font-mono text-[12.5px] text-muted-foreground">
              Apply every chapter end-to-end
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}
