import { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCurrentLessonId } from './LessonContext';
import { useLearningStore } from '@/stores/useLearningStore';
import { cn } from '@/lib/utils';

export interface KnowledgeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface KnowledgeCheckProps {
  questions: KnowledgeQuestion[];
  id?: string;
  lessonId?: string;
}

export function KnowledgeCheck({
  questions,
  id = 'knowledge-check',
  lessonId: explicitLessonId,
}: KnowledgeCheckProps) {
  const contextLessonId = useCurrentLessonId();
  const lessonId = explicitLessonId ?? contextLessonId;

  const { quizProgress, saveQuizAnswers, clearQuizAnswers } = useLearningStore();
  const [localAnswers, setLocalAnswers] = useState<Record<number, number>>({});

  const selectedAnswers = lessonId
    ? quizProgress[lessonId]?.answers ?? {}
    : localAnswers;

  const handleSelect = (qIdx: number, optIdx: number) => {
    const nextAnswers = { ...selectedAnswers, [qIdx]: optIdx };
    if (lessonId) {
      const nextCorrect = questions.filter(
        (q, idx) => nextAnswers[idx] === q.correctIndex
      ).length;
      saveQuizAnswers(lessonId, nextAnswers, nextCorrect, questions.length);
    } else {
      setLocalAnswers(nextAnswers);
    }
  };

  const handleReset = () => {
    if (lessonId) {
      clearQuizAnswers(lessonId);
    } else {
      setLocalAnswers({});
    }
  };

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = questions.filter(
    (q, idx) => selectedAnswers[idx] === q.correctIndex
  ).length;

  return (
    <section id={id} className="my-8 scroll-mt-20">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-surface/60 py-3">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-foreground">
            <HelpCircle className="h-3.5 w-3.5 text-brand" />
            <span>Knowledge Check</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            {answeredCount > 0 && (
              <span className="font-mono text-[11px] text-muted-foreground">
                {correctCount}/{questions.length} correct
              </span>
            )}
            {answeredCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={handleReset}
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {questions.map((q, qIdx) => {
            const chosen = selectedAnswers[qIdx];
            const isAnswered = chosen !== undefined;
            const isCorrect = chosen === q.correctIndex;

            return (
              <div key={q.question} className="space-y-3 p-5">
                <p className="text-sm font-medium text-foreground">
                  <span className="mr-2 font-mono text-xs text-brand">Q{qIdx + 1}.</span>
                  {q.question}
                </p>

                <div className="space-y-2">
                  {q.options.map((option, optIdx) => {
                    const isThisChosen = chosen === optIdx;
                    const isThisCorrect = optIdx === q.correctIndex;

                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleSelect(qIdx, optIdx)}
                        className={cn(
                          'flex w-full items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer',
                          !isAnswered &&
                            'border-border bg-background hover:border-foreground/25 hover:bg-surface',
                          isAnswered &&
                            isThisCorrect &&
                            'border-emerald-500/50 bg-emerald-500/10 text-foreground',
                          isAnswered &&
                            isThisChosen &&
                            !isThisCorrect &&
                            'border-destructive/50 bg-destructive/10 text-foreground',
                          isAnswered &&
                            !isThisChosen &&
                            !isThisCorrect &&
                            'border-border bg-background/50 text-muted-foreground opacity-70'
                        )}
                      >
                        <span>{option}</span>
                        {isAnswered && isThisCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        )}
                        {isAnswered && isThisChosen && !isThisCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-destructive" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    className={cn(
                      'rounded-md border px-3.5 py-2.5 text-xs leading-relaxed',
                      isCorrect
                        ? 'border-emerald-500/30 bg-emerald-500/5 text-foreground'
                        : 'border-amber-500/30 bg-amber-500/5 text-foreground'
                    )}
                  >
                    <span className="font-semibold">
                      {isCorrect ? 'Correct: ' : 'Not quite: '}
                    </span>
                    <span className="text-muted-foreground">{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </section>
  );
}
