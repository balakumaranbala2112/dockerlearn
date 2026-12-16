export interface MultipleChoiceQuestion {
  type?: 'multiple-choice';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicId?: string;
}

export interface MultiSelectQuestion {
  type: 'multi-select';
  question: string;
  options: string[];
  correctIndices: number[];
  explanation: string;
  topicId?: string;
}

export interface OrderStepsQuestion {
  type: 'order-steps';
  question: string;
  steps: string[];
  correctOrder: number[];
  explanation: string;
  topicId?: string;
}

export interface FillCommandQuestion {
  type: 'fill-command';
  question: string;
  template: string;
  answer: string;
  acceptableAnswers?: string[];
  placeholder?: string;
  hint?: string;
  explanation: string;
  topicId?: string;
}

export interface SpotBugQuestion {
  type: 'spot-bug';
  question: string;
  lines: string[];
  buggyLineIndex: number;
  fixHint?: string;
  explanation: string;
  topicId?: string;
}

export type KnowledgeQuestion =
  | MultipleChoiceQuestion
  | MultiSelectQuestion
  | OrderStepsQuestion
  | FillCommandQuestion
  | SpotBugQuestion;

export type QuizAnswerRecord =
  | number
  | { kind: 'multi-select'; selected: number[]; submitted: boolean }
  | { kind: 'order-steps'; order: number[]; submitted: boolean }
  | { kind: 'fill-command'; value: string; submitted: boolean };

export function getQuestionType(q: KnowledgeQuestion): NonNullable<KnowledgeQuestion['type']> {
  return q.type ?? 'multiple-choice';
}

export function normalizeCommandInput(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

export function isQuestionAnswered(q: KnowledgeQuestion, answer: unknown): boolean {
  if (answer === undefined || answer === null) return false;
  const kind = getQuestionType(q);
  if (kind === 'multiple-choice' || kind === 'spot-bug') {
    return typeof answer === 'number';
  }
  if (typeof answer === 'object' && answer !== null && 'submitted' in answer) {
    return Boolean((answer as { submitted: boolean }).submitted);
  }
  return false;
}

export function isQuestionCorrect(q: KnowledgeQuestion, answer: unknown): boolean {
  if (!isQuestionAnswered(q, answer)) return false;

  switch (q.type) {
    case undefined:
    case 'multiple-choice':
      return typeof answer === 'number' && answer === q.correctIndex;

    case 'spot-bug':
      return typeof answer === 'number' && answer === q.buggyLineIndex;

    case 'multi-select': {
      if (typeof answer !== 'object' || answer === null || !('selected' in answer)) return false;
      const selected = [...new Set((answer as { selected: number[] }).selected)].sort(
        (a, b) => a - b
      );
      const expected = [...new Set(q.correctIndices)].sort((a, b) => a - b);
      return (
        selected.length === expected.length &&
        selected.every((val, idx) => val === expected[idx])
      );
    }

    case 'order-steps': {
      if (typeof answer !== 'object' || answer === null || !('order' in answer)) return false;
      const order = (answer as { order: number[] }).order;
      return (
        order.length === q.correctOrder.length &&
        order.every((val, idx) => val === q.correctOrder[idx])
      );
    }

    case 'fill-command': {
      if (typeof answer !== 'object' || answer === null || !('value' in answer)) return false;
      const normalized = normalizeCommandInput((answer as { value: string }).value);
      const valid = [q.answer, ...(q.acceptableAnswers ?? [])].map(normalizeCommandInput);
      return valid.includes(normalized);
    }
  }
}

export function evaluateQuizQuestions(
  questions: KnowledgeQuestion[],
  answers: Record<number, unknown>
): {
  answeredCount: number;
  correctCount: number;
  missedQuestionIndices: number[];
  correctQuestionIndices: number[];
  missedTopicIds: string[];
} {
  let answeredCount = 0;
  let correctCount = 0;
  const missedQuestionIndices: number[] = [];
  const correctQuestionIndices: number[] = [];
  const missedTopicSet = new Set<string>();

  questions.forEach((q, idx) => {
    const ans = answers[idx];
    if (!isQuestionAnswered(q, ans)) return;
    answeredCount += 1;
    if (isQuestionCorrect(q, ans)) {
      correctCount += 1;
      correctQuestionIndices.push(idx);
    } else {
      missedQuestionIndices.push(idx);
      if (q.topicId) {
        missedTopicSet.add(q.topicId);
      }
    }
  });

  return {
    answeredCount,
    correctCount,
    missedQuestionIndices,
    correctQuestionIndices,
    missedTopicIds: [...missedTopicSet],
  };
}
