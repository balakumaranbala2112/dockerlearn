import { CodeBlock } from '@/components/documentation/CodeBlock';
import { useLearningStore, type PreferredStack } from '@/stores/useLearningStore';
import { cn } from '@/lib/utils';

interface StackVariant {
  filename: string;
  language: string;
  code: string;
  note?: string;
  highlightLines?: number[];
}

interface StackExamplesProps {
  title?: string;
  node: StackVariant;
  python: StackVariant;
  go: StackVariant;
}

const STACK_LABELS: { id: PreferredStack; label: string }[] = [
  { id: 'node', label: 'Node.js' },
  { id: 'python', label: 'Python' },
  { id: 'go', label: 'Go' },
];

export function StackExamples({
  title = 'Stack Example',
  node,
  python,
  go,
}: StackExamplesProps) {
  const { preferredStack, setPreferredStack } = useLearningStore();
  const active = preferredStack === 'python' ? python : preferredStack === 'go' ? go : node;
  const activeLabel =
    preferredStack === 'python' ? 'Python' : preferredStack === 'go' ? 'Go' : 'Node.js';

  return (
    <div className="my-8 rounded-2xl bg-surface/75 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-display text-sm font-bold text-foreground">{title}</span>
          <p className="text-xs text-muted-foreground">
            Showing examples for <span className="font-semibold text-foreground">{activeLabel}</span>
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-full bg-background/80 p-1"
          role="group"
          aria-label="Select stack examples"
        >
          {STACK_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreferredStack(item.id)}
              className={cn(
                'min-h-[32px] rounded-full px-3 py-1 font-mono text-xs font-medium transition-colors cursor-pointer',
                preferredStack === item.id
                  ? 'bg-brand text-brand-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {active.note && (
        <p className="mt-3 text-sm leading-relaxed text-prose">{active.note}</p>
      )}

      <CodeBlock
        filename={active.filename}
        language={active.language}
        code={active.code}
        highlightLines={active.highlightLines}
        className="mb-0 mt-3"
      />
    </div>
  );
}
