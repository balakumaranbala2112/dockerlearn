import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  ALL_LESSONS,
  CHAPTERS,
  TOTAL_CHAPTERS,
  TOTAL_LESSONS,
  getLessonUrl,
} from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ProgressPage() {
  useDocumentTitle('Learning Progress | DockerLearn');
  const {
    completedLessonIds,
    bookmarkedLessonIds,
    recentlyViewed,
    quizProgress,
    toggleBookmark,
    resetProgress,
  } = useLearningStore();

  const overallPercent = Math.round((completedLessonIds.length / TOTAL_LESSONS) * 100);
  const completedChaptersCount = CHAPTERS.filter((ch) =>
    ch.lessons.every((l) => completedLessonIds.includes(l.id))
  ).length;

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

  const nextUncompletedLesson =
    ALL_LESSONS.find((l) => !completedLessonIds.includes(l.id)) ?? ALL_LESSONS[0];
  const resumeLesson = recentLessons[0] ?? nextUncompletedLesson;

  const hasAnyActivity =
    completedLessonIds.length > 0 ||
    bookmarkedLessonIds.length > 0 ||
    recentlyViewed.length > 0 ||
    quizEntries.length > 0;

  return (
    <PageContainer>
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <Badge variant="brand" className="font-mono">
            LocalStorage Progress
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learning Progress</h1>
          <p className="text-sm text-muted-foreground">
            Track completed chapters, lessons, knowledge check accuracy, bookmarks, and recent
            activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="brand" size="sm">
            <Link to={getLessonUrl(resumeLesson.chapterSlug, resumeLesson.slug)}>
              <Play className="h-3.5 w-3.5" />
              {recentLessons.length > 0 ? 'Continue Learning' : 'Start Chapter 01'}
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetProgress}
            disabled={!hasAnyActivity}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Overall Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-2xl font-bold">{overallPercent}%</span>
              <span className="font-mono text-xs text-muted-foreground">
                {completedLessonIds.length} / {TOTAL_LESSONS}
              </span>
            </div>
            <Progress value={overallPercent} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Completed Chapters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-2xl font-bold">
              {completedChaptersCount} / {TOTAL_CHAPTERS}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Chapters at 100% completion
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Bookmarked Lessons
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-mono text-2xl font-bold">{bookmarkedLessons.length}</div>
            <p className="mt-1 text-xs text-muted-foreground">Saved for quick review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <span>Knowledge Checks</span>
              <HelpCircle className="h-3.5 w-3.5 text-brand" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-2xl font-bold">{quizAccuracy}%</span>
              <span className="font-mono text-xs text-muted-foreground">
                {totalQuizCorrect}/{totalQuizQuestions} pts
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {quizEntries.length} lesson quizzes attempted
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Chapter Breakdown */}
      <div className="mb-8 space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">Chapter Breakdown</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {CHAPTERS.map((chapter) => {
            const doneCount = chapter.lessons.filter((l) =>
              completedLessonIds.includes(l.id)
            ).length;
            const pct = Math.round((doneCount / chapter.lessons.length) * 100);
            return (
              <Card key={chapter.id}>
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={getLessonUrl(chapter.slug, chapter.lessons[0].slug)}
                      className="text-sm font-medium hover:text-brand transition-colors truncate"
                    >
                      <span className="mr-1.5 font-mono text-xs text-brand">{chapter.number}</span>
                      {chapter.shortTitle}
                    </Link>
                    <span className="font-mono text-xs text-muted-foreground shrink-0">
                      {doneCount}/{chapter.lessons.length}
                    </span>
                  </div>
                  <Progress value={pct} className="h-1.5" />
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Bookmarked */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bookmark className="h-4 w-4 text-brand" />
              Bookmarked Lessons
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bookmarkedLessons.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No lessons bookmarked yet. Click Bookmark on any lesson page to save it here.
              </p>
            ) : (
              <ul className="space-y-2">
                {bookmarkedLessons.map((lesson) => (
                  <li key={lesson.id} className="flex items-center gap-2">
                    <Link
                      to={getLessonUrl(lesson.chapterSlug, lesson.slug)}
                      className="flex min-w-0 flex-1 items-center justify-between rounded-md border border-border px-3 py-2 text-xs hover:bg-accent transition-colors"
                    >
                      <span className="truncate">
                        <span className="mr-2 font-mono text-muted-foreground">
                          {String(lesson.number).padStart(2, '0')}
                        </span>
                        <span className="font-medium">{lesson.title}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(lesson.id)}
                      aria-label={`Remove bookmark for ${lesson.title}`}
                      className="rounded-md border border-border p-2 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recently Viewed */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-brand" />
              Recently Viewed Lessons
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentLessons.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  You have not opened any documentation lessons yet.
                </p>
                <Button asChild variant="outline" size="sm">
                  <Link to="/docs">Start Chapter 01</Link>
                </Button>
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
                        className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs hover:bg-accent transition-colors"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span className="font-mono text-muted-foreground">
                            {String(lesson.number).padStart(2, '0')}
                          </span>
                          <span className="truncate font-medium">{lesson.title}</span>
                          {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />}
                        </span>
                        <span className="ml-2 flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground">
                          {quiz && (
                            <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px]">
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
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
