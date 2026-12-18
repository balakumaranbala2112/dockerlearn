import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  HelpCircle,
  Play,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Progress } from '@/components/ui/progress';
import { useLearningStore } from '@/stores/useLearningStore';
import {
  ALL_LESSONS,
  CHAPTERS,
  TOTAL_LESSONS,
  getLessonUrl,
} from '@/data/curriculum/chapters';
import { computeEarnedBadges } from '@/data/quizzes/badges';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

export function ProgressPage() {
  useDocumentTitle(
    'My progress | DockerLearn',
    'Track completed Docker lessons, bookmarked guides, chapter test scores, and export or import progress locally.',
    { noIndex: true },
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const {
    completedLessonIds,
    bookmarkedLessonIds,
    recentlyViewed,
    quizProgress,
    chapterTestProgress,
    completedLabIds,
    completedChallengeIds,
    xp,
    streakDays,
    toggleBookmark,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useLearningStore();

  const badges = computeEarnedBadges({
    completedLessonIds,
    chapterTestProgress,
    xp,
    streakDays,
  });
  const chapterBadges = badges.filter((b) => Boolean(b.chapterNumber));
  const earnedBadgeCount = chapterBadges.filter((b) => b.tier !== 'locked').length;

  const overallPercent = Math.round((completedLessonIds.length / TOTAL_LESSONS) * 100);
  const bookmarkedLessons = ALL_LESSONS.filter((l) => bookmarkedLessonIds.includes(l.id));
  const recentLessons = recentlyViewed
    .map((entry) => {
      const lesson = ALL_LESSONS.find((l) => l.id === entry.lessonId);
      return lesson ? { ...lesson, visitedAt: entry.visitedAt } : null;
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const quizEntries = Object.values(quizProgress);
  const totalQuizCorrect = quizEntries.reduce((acc, q) => acc + q.correctCount, 0);
  const totalQuizQuestions = quizEntries.reduce((acc, q) => acc + q.totalCount, 0);
  const quizAccuracy =
    totalQuizQuestions > 0 ? Math.round((totalQuizCorrect / totalQuizQuestions) * 100) : 0;

  const passedTestsCount = CHAPTERS.filter((c) => chapterTestProgress[c.id]?.passed).length;

  const weakTopicMap = new Map<
    string,
    { lesson: (typeof ALL_LESSONS)[number]; missedCount: number; source: string }
  >();

  for (const [lessonId, attempt] of Object.entries(quizProgress)) {
    const missedCount = attempt.missedQuestionIndices?.length ?? 0;
    if (missedCount > 0) {
      const lesson = ALL_LESSONS.find((l) => l.id === lessonId);
      if (lesson) {
        weakTopicMap.set(lessonId, {
          lesson,
          missedCount,
          source: `${missedCount} missed in lesson quiz`,
        });
      }
    }
  }

  for (const [chapterId, attempt] of Object.entries(chapterTestProgress)) {
    for (const topicId of attempt.missedTopicIds ?? []) {
      const lesson = ALL_LESSONS.find((l) => l.id === topicId);
      if (!lesson) continue;
      const existing = weakTopicMap.get(topicId);
      const chapterNum = chapterId.replace('chapter-', '');
      if (existing) {
        weakTopicMap.set(topicId, {
          ...existing,
          missedCount: existing.missedCount + 1,
          source: `${existing.source} · Ch ${chapterNum} Final Test`,
        });
      } else {
        weakTopicMap.set(topicId, {
          lesson,
          missedCount: 1,
          source: `Missed on Ch ${chapterNum} Final Test`,
        });
      }
    }
  }

  const weakTopics = [...weakTopicMap.values()].sort(
    (a, b) => b.missedCount - a.missedCount || a.lesson.number - b.lesson.number
  );

  const nextUncompletedLesson =
    ALL_LESSONS.find((l) => !completedLessonIds.includes(l.id)) ?? ALL_LESSONS[0];
  const resumeLesson = recentLessons[0] ?? nextUncompletedLesson;

  const hasAnyActivity =
    completedLessonIds.length > 0 ||
    bookmarkedLessonIds.length > 0 ||
    recentlyViewed.length > 0 ||
    quizEntries.length > 0 ||
    Object.keys(chapterTestProgress).length > 0 ||
    completedLabIds.length > 0;

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dockerlearn-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({
      kind: 'ok',
      text: 'Progress exported as JSON.',
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const result = importProgressJson(raw);
      if (result.ok) {
        setStatusMessage({
          kind: 'ok',
          text: 'Progress backup restored cleanly in this browser.',
        });
      } else {
        setStatusMessage({
          kind: 'err',
          text: result.error ?? 'Could not import JSON file.',
        });
      }
    } catch {
      setStatusMessage({ kind: 'err', text: 'Could not read selected file.' });
    }
    e.target.value = '';
  };

  return (
    <PageContainer className="py-14 lg:py-20">
      <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
            Saved Locally In This Browser
          </p>
          <h1 className="type-h1 text-foreground">My progress</h1>
          <p className="lesson-prose text-prose">
            Every chapter, visual diagram, and lab is open without an account. Your completed
            lessons, bookmarks, and check results live in this browser, and you can export or
            import a JSON backup anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={getLessonUrl(resumeLesson.chapterSlug, resumeLesson.slug)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-brand px-5 py-2 text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{recentLessons.length > 0 ? 'Continue Learning' : 'Start Chapter 01'}</span>
          </Link>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-brand" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-brand" />
            <span>Import JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="sr-only"
            aria-label="Import progress JSON file"
          />

          <button
            type="button"
            onClick={() => {
              resetProgress();
              setStatusMessage({ kind: 'ok', text: 'Local progress cleared.' });
            }}
            disabled={!hasAnyActivity}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-45 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className={cn(
            'mb-8 rounded-2xl px-4 py-3 text-sm font-medium',
            statusMessage.kind === 'ok'
              ? 'bg-success-subtle text-success'
              : 'bg-danger-subtle text-danger'
          )}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Calm Tonal Summary Strip (No XP/Streak Headlines) */}
      <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-surface p-6 space-y-3">
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Lessons Completed
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-foreground">{overallPercent}%</span>
            <span className="font-mono text-sm text-muted-foreground">
              {completedLessonIds.length} / {TOTAL_LESSONS}
            </span>
          </div>
          <Progress value={overallPercent} />
        </div>

        <div className="rounded-2xl bg-surface p-6 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Chapter Final Tests</span>
            <Award className="h-4 w-4 text-brand" />
          </div>
          <div className="font-mono text-3xl font-bold text-foreground">
            {passedTestsCount} / {CHAPTERS.length}
          </div>
          <p className="text-xs text-muted-foreground">
            {completedLabIds.length} / 8 guided projects &amp; {completedChallengeIds.length} / 6 challenges saved locally
          </p>
        </div>

        <div className="rounded-2xl bg-surface p-6 space-y-2">
          <div className="flex items-center justify-between font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Knowledge Check Accuracy</span>
            <HelpCircle className="h-4 w-4 text-brand" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold text-foreground">{quizAccuracy}%</span>
            <span className="font-mono text-xs text-muted-foreground">
              {totalQuizCorrect}/{totalQuizQuestions} answered right
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {quizEntries.length} lesson checks attempted
          </p>
        </div>
      </div>

      {/* Review Weak Topics */}
      <div className="mb-10 rounded-3xl bg-surface/75 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <span>Topics to Revisit</span>
          </h2>
          {weakTopics.length > 0 && (
            <span className="rounded-full bg-background px-3 py-0.5 font-mono text-xs text-muted-foreground">
              {weakTopics.length} flagged
            </span>
          )}
        </div>

        {weakTopics.length === 0 ? (
          <p className="text-sm leading-relaxed text-prose">
            No missed questions right now. Any lesson where you miss a check or chapter test
            question will appear here so you can jump back quickly.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {weakTopics.map(({ lesson, source }) => (
              <Link
                key={lesson.id}
                to={getLessonUrl(lesson.chapterSlug, lesson.slug)}
                className="flex items-center justify-between gap-3 rounded-2xl bg-warning-subtle/60 px-4 py-3 text-xs hover:bg-accent transition-colors"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-foreground">
                    <span className="mr-1.5 font-mono text-muted-foreground">
                      {String(lesson.number).padStart(2, '0')}
                    </span>
                    {lesson.title}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-muted-foreground">{source}</div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-warning" />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Chapter Badges */}
      <div className="mb-10 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="type-h2 text-foreground">Chapter Badges</h2>
          <span className="font-mono text-xs text-muted-foreground">
            {earnedBadgeCount} / {chapterBadges.length} unlocked
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-3">
          {chapterBadges.map((badge) => (
            <div
              key={badge.id}
              className={cn(
                'rounded-2xl p-4 space-y-1.5',
                badge.tier === 'gold'
                  ? 'bg-success-subtle/75 text-foreground'
                  : badge.tier === 'earned'
                  ? 'bg-brand-subtle/60 text-foreground'
                  : 'bg-surface/65 text-muted-foreground'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-foreground">
                  {badge.chapterNumber}. {badge.title}
                </span>
                <span className="font-mono text-xs font-semibold uppercase">
                  {badge.tier === 'gold' ? 'Gold' : badge.tier === 'earned' ? 'Earned' : 'Locked'}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-prose">{badge.hint}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Chapter Breakdown & Final Tests */}
      <div className="mb-10 space-y-4">
        <h2 className="type-h2 text-foreground">Chapter Breakdown &amp; Tests</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {CHAPTERS.map((chapter) => {
            const doneCount = chapter.lessons.filter((l) =>
              completedLessonIds.includes(l.id)
            ).length;
            const pct = Math.round((doneCount / chapter.lessons.length) * 100);
            const testAttempt = chapterTestProgress[chapter.id];
            return (
              <div key={chapter.id} className="rounded-2xl bg-surface p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={getLessonUrl(chapter.slug, chapter.lessons[0].slug)}
                    className="truncate text-sm font-semibold text-foreground hover:text-brand transition-colors"
                  >
                    <span className="mr-1.5 font-mono text-xs text-brand">{chapter.number}</span>
                    {chapter.shortTitle}
                  </Link>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">
                    {doneCount}/{chapter.lessons.length}
                  </span>
                </div>
                <Progress value={pct} className="h-1.5" />
                <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
                  <span className="font-mono text-muted-foreground">
                    {testAttempt
                      ? `Test: ${testAttempt.correctCount}/${testAttempt.totalCount}`
                      : 'Final Test: 10 Qs'}
                  </span>
                  <Link
                    to={`/quiz/${chapter.slug}`}
                    className={cn(
                      'inline-flex items-center gap-1 font-semibold transition-colors',
                      testAttempt?.passed
                        ? 'text-success hover:underline'
                        : 'text-brand hover:underline'
                    )}
                  >
                    {testAttempt?.passed ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Passed</span>
                      </>
                    ) : (
                      <>
                        <Award className="h-3.5 w-3.5" />
                        <span>Take Test</span>
                      </>
                    )}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bookmarked */}
        <div className="rounded-3xl bg-surface p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <Bookmark className="h-4 w-4 text-brand" />
            <span>Bookmarked Lessons</span>
          </h3>
          {bookmarkedLessons.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No lessons bookmarked yet. Click Bookmark on any lesson page to save it here.
            </p>
          ) : (
            <ul className="space-y-2">
              {bookmarkedLessons.map((lesson) => (
                <li key={lesson.id} className="flex items-center gap-2">
                  <Link
                    to={getLessonUrl(lesson.chapterSlug, lesson.slug)}
                    className="flex min-w-0 flex-1 items-center justify-between rounded-xl bg-background/75 px-3.5 py-2.5 text-xs hover:bg-accent transition-colors"
                  >
                    <span className="truncate">
                      <span className="mr-2 font-mono text-muted-foreground">
                        {String(lesson.number).padStart(2, '0')}
                      </span>
                      <span className="font-medium text-foreground">{lesson.title}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(lesson.id)}
                    aria-label={`Remove bookmark for ${lesson.title}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-background/75 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recently Viewed */}
        <div className="rounded-3xl bg-surface p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <Clock className="h-4 w-4 text-brand" />
            <span>Recently Viewed Lessons</span>
          </h3>
          {recentLessons.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                You have not opened any documentation lessons yet.
              </p>
              <Link
                to="/docs"
                className="inline-flex min-h-[36px] items-center rounded-full bg-background px-4 py-1.5 text-xs font-semibold text-foreground hover:bg-accent"
              >
                Start Chapter 01
              </Link>
            </div>
          ) : (
            <ul className="space-y-2">
              {recentLessons.map((lesson) => {
                const done = completedLessonIds.includes(lesson.id);
                const quiz = quizProgress[lesson.id];
                return (
                  <li key={lesson.id}>
                    <Link
                      to={getLessonUrl(lesson.chapterSlug, lesson.slug)}
                      className="flex items-center justify-between rounded-xl bg-background/75 px-3.5 py-2.5 text-xs hover:bg-accent transition-colors"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span className="font-mono text-muted-foreground">
                          {String(lesson.number).padStart(2, '0')}
                        </span>
                        <span className="truncate font-medium text-foreground">{lesson.title}</span>
                        {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />}
                      </span>
                      <span className="ml-2 flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                        {quiz && (
                          <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-xs">
                            Quiz {quiz.correctCount}/{quiz.totalCount}
                          </span>
                        )}
                        <span>Ch {lesson.chapterNumber}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
