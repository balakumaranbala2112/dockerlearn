import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Award, CheckCircle2, RotateCcw, Sparkles, Target } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { KnowledgeCheck } from '@/components/documentation/KnowledgeCheck';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ALL_LESSONS, CHAPTERS, getLessonUrl } from '@/data/curriculum/chapters';
import { getChapterFinalTest } from '@/data/quizzes/chapterTests';
import { getChapterTheme } from '@/lib/chapterThemes';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ChapterTestPage() {
  const { chapterSlug } = useParams<{ chapterSlug: string }>();
  const test = chapterSlug ? getChapterFinalTest(chapterSlug) : undefined;
  const chapter = CHAPTERS.find((c) => c.slug === chapterSlug);

  useDocumentTitle(
    test ? `${test.title} | DockerLearn` : 'Chapter Final Test | DockerLearn'
  );

  const {
    chapterTestProgress,
    saveChapterTestAnswers,
    clearChapterTestAnswers,
    xp,
  } = useLearningStore();

  if (!test || !chapter) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-xl py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold">Chapter Final Test Not Found</h1>
          <p className="text-sm text-muted-foreground">
            Choose any chapter from the documentation or progress page to take its final test.
          </p>
          <Button asChild variant="brand">
            <Link to="/progress">Go to Progress</Link>
          </Button>
        </div>
      </PageContainer>
    );
  }

  const attempt = chapterTestProgress[chapter.id];
  const answeredCount = attempt ? Object.keys(attempt.answers).length : 0;
  const nextChapter = CHAPTERS.find((c) => Number(c.number) === Number(chapter.number) + 1);
  const theme = getChapterTheme(chapter.number);
  const missedLessons = (attempt?.missedTopicIds ?? [])
    .map((id) => ALL_LESSONS.find((l) => l.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <PageContainer>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={getLessonUrl(chapter.slug, chapter.lessons[0].slug)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Ch {chapter.number} · {chapter.shortTitle}
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1 font-mono text-xs">
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              {xp} XP
            </Badge>
            {attempt?.passed && (
              <Badge variant="brand" className="gap-1 text-xs">
                <Award className="h-3.5 w-3.5" />
                Passed ({attempt.correctCount}/{attempt.totalCount})
              </Badge>
            )}
          </div>
        </div>

        <header
          className="rounded-2xl border p-6 sm:p-8"
          style={{
            borderColor: `color-mix(in srgb, ${theme.accentVar} 28%, var(--border))`,
            background: `linear-gradient(135deg, color-mix(in srgb, ${theme.subtleVar} 55%, var(--card)), var(--card))`,
          }}
        >
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge
              variant="outline"
              style={{ borderColor: theme.accentVar, color: theme.accentVar }}
              className="font-mono text-xs"
            >
              Chapter {chapter.number} Assessment
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {test.questions.length} Mixed Questions · Pass at {test.passingScore}/
              {test.questions.length} (+100 XP)
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl text-foreground">
            {test.title}
          </h1>
          <p className="mt-2 text-sm text-prose sm:text-base max-w-2xl">
            Test your grasp of {chapter.shortTitle.toLowerCase()} across single-choice,
            multi-select, step ordering, CLI commands, and bug-spotting scenarios.
          </p>
        </header>

        {attempt && answeredCount === test.questions.length && (
          <Card
            className={
              attempt.passed
                ? 'border-success/40 bg-success-subtle/30'
                : 'border-warning/40 bg-warning-subtle/30'
            }
          >
            <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                {attempt.passed ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-success" />
                    <span>Chapter {chapter.number} Mastery Unlocked!</span>
                  </>
                ) : (
                  <>
                    <Target className="h-5 w-5 text-warning" />
                    <span>Keep Practicing ({attempt.correctCount}/{attempt.totalCount})</span>
                  </>
                )}
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => clearChapterTestAnswers(chapter.id)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retake Test
              </Button>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-prose">
              <p>
                {attempt.passed
                  ? `You scored ${attempt.correctCount}/${attempt.totalCount} and earned the Chapter ${chapter.number} Final Test badge.`
                  : `You need at least ${test.passingScore}/${attempt.totalCount} to pass. Review the highlighted weak topics below and retry cleanly.`}
              </p>

              {missedLessons.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Topics to Review From Missed Questions
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {missedLessons.map((lesson) => (
                      <Link
                        key={lesson.id}
                        to={getLessonUrl(lesson.chapterSlug, lesson.slug)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent transition-colors"
                      >
                        <span className="font-mono text-muted-foreground">
                          {String(lesson.number).padStart(2, '0')}
                        </span>
                        <span>{lesson.title}</span>
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {attempt.passed && nextChapter && (
                <div className="pt-1">
                  <Button asChild size="sm" variant="brand">
                    <Link to={getLessonUrl(nextChapter.slug, nextChapter.lessons[0].slug)}>
                      Continue to Chapter {nextChapter.number} · {nextChapter.shortTitle}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <KnowledgeCheck
          id="chapter-final-test"
          title={`Chapter ${chapter.number} Final Test`}
          questions={test.questions}
          chapterId={chapter.id}
          storedAnswers={attempt?.answers}
          onChapterTestSubmit={(answers, correctCount, totalCount, missedTopicIds, correctIndices) =>
            saveChapterTestAnswers(
              chapter.id,
              answers,
              correctCount,
              totalCount,
              missedTopicIds,
              correctIndices
            )
          }
          onChapterTestReset={() => clearChapterTestAnswers(chapter.id)}
        />
      </div>
    </PageContainer>
  );
}
