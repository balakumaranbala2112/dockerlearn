import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bug,
  CheckCircle2,
  CheckSquare,
  HelpCircle,
  ListOrdered,
  RotateCcw,
  Square,
  Terminal,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCurrentLessonId } from './LessonContext';
import { useLearningStore } from '@/stores/useLearningStore';
import {
  evaluateQuizQuestions,
  getQuestionType,
  isQuestionAnswered,
  isQuestionCorrect,
  type FillCommandQuestion,
  type KnowledgeQuestion,
  type MultiSelectQuestion,
  type OrderStepsQuestion,
  type SpotBugQuestion,
} from '@/lib/quiz';
import { cn } from '@/lib/utils';

export type { KnowledgeQuestion };

function FormattedInlineText({ text }: { text: string }) {
  if (!text.includes('`')) return <>{text}</>;
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) =>
        part.startsWith('`') && part.endsWith('`') && part.length >= 2 ? (
          <code
            key={idx}
            className="mx-0.5 rounded border border-border/70 bg-surface px-1.5 py-0.5 font-mono text-[0.9em] text-foreground"
          >
            {part.slice(1, -1)}
          </code>
        ) : (
          <span key={idx}>{part}</span>
        )
      )}
    </>
  );
}

interface KnowledgeCheckProps {
  questions: KnowledgeQuestion[];
  id?: string;
  lessonId?: string;
  title?: string;
  chapterId?: string;
  onChapterTestSubmit?: (
    answers: Record<number, unknown>,
    correctCount: number,
    totalCount: number,
    missedTopicIds: string[],
    correctQuestionIndices: number[]
  ) => void;
  storedAnswers?: Record<number, unknown>;
  onChapterTestReset?: () => void;
}

const TYPE_META: Record<
  NonNullable<KnowledgeQuestion['type']>,
  { label: string; icon: typeof HelpCircle }
> = {
  'multiple-choice': { label: 'Single Choice', icon: HelpCircle },
  'multi-select': { label: 'Select All That Apply', icon: CheckSquare },
  'order-steps': { label: 'Order the Steps', icon: ListOrdered },
  'fill-command': { label: 'Fill the Command', icon: Terminal },
  'spot-bug': { label: 'Spot the Bug', icon: Bug },
};

export function KnowledgeCheck({
  questions,
  id = 'knowledge-check',
  lessonId: explicitLessonId,
  title = 'Knowledge Check',
  chapterId,
  onChapterTestSubmit,
  storedAnswers,
  onChapterTestReset,
}: KnowledgeCheckProps) {
  const contextLessonId = useCurrentLessonId();
  const lessonId = chapterId ? undefined : explicitLessonId ?? contextLessonId;

  const { quizProgress, saveQuizAnswers, clearQuizAnswers } = useLearningStore();
  const [localAnswers, setLocalAnswers] = useState<Record<number, unknown>>({});

  // Local draft states for multi-step interactive questions before clicking Check
  const [multiDrafts, setMultiDrafts] = useState<Record<number, number[]>>({});
  const [orderDrafts, setOrderDrafts] = useState<Record<number, number[]>>({});
  const [commandDrafts, setCommandDrafts] = useState<Record<number, string>>({});

  const selectedAnswers: Record<number, unknown> = chapterId
    ? storedAnswers ?? {}
    : lessonId
    ? quizProgress[lessonId]?.answers ?? {}
    : localAnswers;

  const commitAnswers = (nextAnswers: Record<number, unknown>) => {
    const summary = evaluateQuizQuestions(questions, nextAnswers);
    if (chapterId && onChapterTestSubmit) {
      onChapterTestSubmit(
        nextAnswers,
        summary.correctCount,
        questions.length,
        summary.missedTopicIds,
        summary.correctQuestionIndices
      );
      return;
    }

    if (lessonId) {
      saveQuizAnswers(
        lessonId,
        nextAnswers,
        summary.correctCount,
        questions.length,
        summary.missedQuestionIndices,
        summary.correctQuestionIndices
      );
    } else {
      setLocalAnswers(nextAnswers);
    }
  };

  const handleReset = () => {
    setMultiDrafts({});
    setOrderDrafts({});
    setCommandDrafts({});
    if (chapterId && onChapterTestReset) {
      onChapterTestReset();
    } else if (lessonId) {
      clearQuizAnswers(lessonId);
    } else {
      setLocalAnswers({});
    }
  };

  const summary = evaluateQuizQuestions(questions, selectedAnswers);

  return (
    <section id={id} className="my-8 scroll-mt-20">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 bg-surface/70 py-3">
          <CardTitle className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
            <HelpCircle className="h-4 w-4 text-brand" />
            <span>{title}</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            {summary.answeredCount > 0 && (
              <span className="font-mono text-xs text-muted-foreground">
                {summary.correctCount}/{questions.length} correct
              </span>
            )}
            {summary.answeredCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2.5 text-xs"
                onClick={handleReset}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {questions.map((q, qIdx) => {
            const qType = getQuestionType(q);
            const rawAnswer = selectedAnswers[qIdx];
            const isAnswered = isQuestionAnswered(q, rawAnswer);
            const isCorrect = isQuestionCorrect(q, rawAnswer);
            const MetaIcon = TYPE_META[qType].icon;

            return (
              <div key={`${qType}-${qIdx}-${q.question}`} className="space-y-4 p-5 sm:p-6">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand">Q{qIdx + 1}</span>
                    <Badge variant="outline" className="gap-1 text-xs font-normal">
                      <MetaIcon className="h-3 w-3 text-muted-foreground" />
                      {TYPE_META[qType].label}
                    </Badge>
                  </div>
                  <p className="text-base font-semibold text-foreground leading-relaxed [overflow-wrap:anywhere]">
                    <FormattedInlineText text={q.question} />
                  </p>
                </div>

                {(q.type === undefined || q.type === 'multiple-choice') && (
                  <div className="space-y-2">
                    {q.options.map((option, optIdx) => {
                      const chosen = typeof rawAnswer === 'number' ? rawAnswer : undefined;
                      const isThisChosen = chosen === optIdx;
                      const isThisCorrect = optIdx === q.correctIndex;

                      return (
                        <button
                          key={`${optIdx}-${option}`}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => {
                            if (!isAnswered) commitAnswers({ ...selectedAnswers, [qIdx]: optIdx });
                          }}
                          className={cn(
                            'flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors',
                            !isAnswered &&
                              'cursor-pointer border-border bg-background text-prose hover:border-foreground/30 hover:bg-surface',
                            isAnswered && 'cursor-default',
                            isAnswered &&
                              isThisCorrect &&
                              'border-success/50 bg-success-subtle/60 text-foreground font-medium',
                            isAnswered &&
                              isThisChosen &&
                              !isThisCorrect &&
                              'border-danger/50 bg-danger-subtle/60 text-foreground',
                            isAnswered &&
                              !isThisChosen &&
                              !isThisCorrect &&
                              'border-border bg-background/50 text-muted-foreground opacity-75'
                          )}
                        >
                          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                            <FormattedInlineText text={option} />
                          </span>
                          {isAnswered && isThisCorrect && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                          )}
                          {isAnswered && isThisChosen && !isThisCorrect && (
                            <XCircle className="h-4 w-4 shrink-0 text-danger" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'multi-select' && (
                  <MultiSelectBlock
                    q={q}
                    isAnswered={isAnswered}
                    draft={
                      isAnswered && typeof rawAnswer === 'object' && rawAnswer && 'selected' in rawAnswer
                        ? (rawAnswer as { selected: number[] }).selected
                        : multiDrafts[qIdx] ?? []
                    }
                    onToggle={(optIdx) => {
                      const current = multiDrafts[qIdx] ?? [];
                      const next = current.includes(optIdx)
                        ? current.filter((i) => i !== optIdx)
                        : [...current, optIdx];
                      setMultiDrafts((prev) => ({ ...prev, [qIdx]: next }));
                    }}
                    onSubmit={() => {
                      const chosen = multiDrafts[qIdx] ?? [];
                      commitAnswers({
                        ...selectedAnswers,
                        [qIdx]: { kind: 'multi-select', selected: chosen, submitted: true },
                      });
                    }}
                  />
                )}

                {q.type === 'order-steps' && (
                  <OrderStepsBlock
                    q={q}
                    isAnswered={isAnswered}
                    order={
                      isAnswered && typeof rawAnswer === 'object' && rawAnswer && 'order' in rawAnswer
                        ? (rawAnswer as { order: number[] }).order
                        : orderDrafts[qIdx] ?? q.steps.map((_, i) => i)
                    }
                    onMove={(fromIdx, dir) => {
                      const base = [...(orderDrafts[qIdx] ?? q.steps.map((_, i) => i))];
                      const targetIdx = fromIdx + dir;
                      if (targetIdx < 0 || targetIdx >= base.length) return;
                      [base[fromIdx], base[targetIdx]] = [base[targetIdx], base[fromIdx]];
                      setOrderDrafts((prev) => ({ ...prev, [qIdx]: base }));
                    }}
                    onSubmit={() => {
                      const finalOrder = orderDrafts[qIdx] ?? q.steps.map((_, i) => i);
                      commitAnswers({
                        ...selectedAnswers,
                        [qIdx]: { kind: 'order-steps', order: finalOrder, submitted: true },
                      });
                    }}
                  />
                )}

                {q.type === 'fill-command' && (
                  <FillCommandBlock
                    q={q}
                    isAnswered={isAnswered}
                    isCorrect={isCorrect}
                    value={
                      isAnswered && typeof rawAnswer === 'object' && rawAnswer && 'value' in rawAnswer
                        ? (rawAnswer as { value: string }).value
                        : commandDrafts[qIdx] ?? ''
                    }
                    onChange={(val) =>
                      setCommandDrafts((prev) => ({ ...prev, [qIdx]: val }))
                    }
                    onSubmit={(val) => {
                      commitAnswers({
                        ...selectedAnswers,
                        [qIdx]: { kind: 'fill-command', value: val, submitted: true },
                      });
                    }}
                  />
                )}

                {q.type === 'spot-bug' && (
                  <SpotBugBlock
                    q={q}
                    isAnswered={isAnswered}
                    chosenLine={typeof rawAnswer === 'number' ? rawAnswer : undefined}
                    onSelectLine={(lineIdx) =>
                      commitAnswers({ ...selectedAnswers, [qIdx]: lineIdx })
                    }
                  />
                )}

                {isAnswered && (
                  <div
                    className={cn(
                      'rounded-lg border px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere]',
                      isCorrect
                        ? 'border-success/35 bg-success-subtle/40 text-prose'
                        : 'border-warning/35 bg-warning-subtle/40 text-prose'
                    )}
                  >
                    <span className="font-semibold text-foreground">
                      {isCorrect ? 'Correct: ' : 'Not quite: '}
                    </span>
                    <span>
                      <FormattedInlineText text={q.explanation} />
                    </span>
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

function MultiSelectBlock({
  q,
  isAnswered,
  draft,
  onToggle,
  onSubmit,
}: {
  q: MultiSelectQuestion;
  isAnswered: boolean;
  draft: number[];
  onToggle: (idx: number) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {q.options.map((option, optIdx) => {
          const isChecked = draft.includes(optIdx);
          const isExpected = q.correctIndices.includes(optIdx);

          return (
            <button
              key={`${optIdx}-${option}`}
              type="button"
              disabled={isAnswered}
              onClick={() => onToggle(optIdx)}
              className={cn(
                'flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors',
                !isAnswered && 'cursor-pointer',
                !isAnswered && !isChecked && 'border-border bg-background text-prose hover:bg-surface',
                !isAnswered && isChecked && 'border-brand/60 bg-brand-subtle/40 text-foreground font-medium',
                isAnswered && isExpected && 'border-success/50 bg-success-subtle/60 text-foreground font-medium',
                isAnswered && isChecked && !isExpected && 'border-danger/50 bg-danger-subtle/60 text-foreground',
                isAnswered && !isChecked && !isExpected && 'border-border bg-background/50 text-muted-foreground opacity-75'
              )}
            >
              <span className="flex min-w-0 flex-1 items-center gap-2.5 [overflow-wrap:anywhere]">
                {isChecked ? (
                  <CheckSquare className="h-4 w-4 shrink-0 text-brand" />
                ) : (
                  <Square className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span>
                  <FormattedInlineText text={option} />
                </span>
              </span>
              {isAnswered && isExpected && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />}
              {isAnswered && isChecked && !isExpected && (
                <XCircle className="h-4 w-4 shrink-0 text-danger" />
              )}
            </button>
          );
        })}
      </div>
      {!isAnswered && (
        <Button type="button" size="sm" variant="brand" onClick={onSubmit} disabled={draft.length === 0}>
          Check Selection
        </Button>
      )}
    </div>
  );
}

function OrderStepsBlock({
  q,
  isAnswered,
  order,
  onMove,
  onSubmit,
}: {
  q: OrderStepsQuestion;
  isAnswered: boolean;
  order: number[];
  onMove: (posIdx: number, dir: -1 | 1) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {order.map((stepIdx, posIdx) => {
          const isSlotCorrect = isAnswered && q.correctOrder[posIdx] === stepIdx;
          return (
            <div
              key={`${stepIdx}-${q.steps[stepIdx]}`}
              className={cn(
                'flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm',
                !isAnswered && 'border-border bg-background text-prose',
                isAnswered && isSlotCorrect && 'border-success/50 bg-success-subtle/50 text-foreground',
                isAnswered && !isSlotCorrect && 'border-danger/50 bg-danger-subtle/50 text-foreground'
              )}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface font-mono text-xs font-bold text-foreground border border-border">
                  {posIdx + 1}
                </span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <FormattedInlineText text={q.steps[stepIdx]} />
                </span>
              </div>
              {!isAnswered ? (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move step ${posIdx + 1} up`}
                    disabled={posIdx === 0}
                    onClick={() => onMove(posIdx, -1)}
                    className="rounded border border-border p-1.5 text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move step ${posIdx + 1} down`}
                    disabled={posIdx === order.length - 1}
                    onClick={() => onMove(posIdx, 1)}
                    className="rounded border border-border p-1.5 text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <span className="shrink-0 font-mono text-xs text-muted-foreground">
                  Expected #{q.correctOrder.indexOf(stepIdx) + 1}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {!isAnswered && (
        <Button type="button" size="sm" variant="brand" onClick={onSubmit}>
          Check Order
        </Button>
      )}
    </div>
  );
}

function FillCommandBlock({
  q,
  isAnswered,
  isCorrect,
  value,
  onChange,
  onSubmit,
}: {
  q: FillCommandQuestion;
  isAnswered: boolean;
  isCorrect: boolean;
  value: string;
  onChange: (val: string) => void;
  onSubmit: (val: string) => void;
}) {
  const parts = q.template.split('____');
  const prefix = parts[0] ?? '';
  const suffix = parts.slice(1).join('____');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!isAnswered && value.trim()) onSubmit(value);
      }}
      className="space-y-3"
    >
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-code-border bg-code-bg px-4 py-3 font-mono text-sm text-foreground">
        {prefix && <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{prefix}</span>}
        <input
          type="text"
          value={value}
          disabled={isAnswered}
          onChange={(e) => onChange(e.target.value)}
          placeholder={q.placeholder ?? 'flag / command'}
          aria-label="Command answer input"
          className={cn(
            'min-w-[130px] max-w-full flex-1 rounded border bg-background px-2.5 py-1 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring',
            !isAnswered && 'border-border',
            isAnswered && isCorrect && 'border-success bg-success-subtle/30',
            isAnswered && !isCorrect && 'border-danger bg-danger-subtle/30'
          )}
        />
        {suffix && <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{suffix}</span>}
      </div>

      {!isAnswered ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="sm" variant="brand" disabled={!value.trim()}>
            Check Command
          </Button>
          {q.hint && <span className="text-xs text-muted-foreground">Hint: {q.hint}</span>}
        </div>
      ) : (
        !isCorrect && (
          <p className="font-mono text-xs text-foreground">
            Expected answer: <code className="rounded bg-surface px-1.5 py-0.5">{q.answer}</code>
          </p>
        )
      )}
    </form>
  );
}

function SpotBugBlock({
  q,
  isAnswered,
  chosenLine,
  onSelectLine,
}: {
  q: SpotBugQuestion;
  isAnswered: boolean;
  chosenLine?: number;
  onSelectLine: (lineIdx: number) => void;
}) {
  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto rounded-lg border border-code-border bg-code-bg py-1.5 font-mono text-xs sm:text-sm">
        {q.lines.map((line, idx) => {
          const isThisBug = idx === q.buggyLineIndex;
          const isThisChosen = idx === chosenLine;

          return (
            <button
              key={`${idx}-${line}`}
              type="button"
              disabled={isAnswered}
              onClick={() => {
                if (!isAnswered) onSelectLine(idx);
              }}
              className={cn(
                'flex w-full items-center gap-3 px-3 py-1.5 text-left transition-colors',
                !isAnswered && 'cursor-pointer hover:bg-accent/70 text-foreground',
                isAnswered && 'cursor-default',
                isAnswered && isThisBug && 'bg-success-subtle/60 text-foreground font-semibold',
                isAnswered && isThisChosen && !isThisBug && 'bg-danger-subtle/60 text-foreground',
                isAnswered && !isThisBug && !isThisChosen && 'text-muted-foreground opacity-75'
              )}
            >
              <span className="w-5 shrink-0 select-none text-right text-muted-foreground">
                {idx + 1}
              </span>
              <code className="min-w-0 flex-1 whitespace-pre [overflow-wrap:anywhere]">{line}</code>
              {isAnswered && isThisBug && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
              )}
              {isAnswered && isThisChosen && !isThisBug && (
                <XCircle className="h-4 w-4 shrink-0 text-danger" />
              )}
            </button>
          );
        })}
      </div>
      {isAnswered && q.fixHint && (
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Fix: </span>
          <FormattedInlineText text={q.fixHint} />
        </p>
      )}
    </div>
  );
}
