import { Code2 } from 'lucide-react';
import { CodeBlock } from '@/components/documentation/CodeBlock';
import { useLearningStore, type PreferredStack } from '@/stores/useLearningStore';
import { cn } from '@/lib/utils';

interface StackVariant {
  filename: string;
  language: string;
  code: string;
  note?: string;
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
  title = 'Stack-Specific Example (Synced With My Stack)',
  node,
  python,
  go,
}: StackExamplesProps) {
  const { preferredStack, setPreferredStack } = useLearningStore();
  const active = preferredStack === 'python' ? python : preferredStack === 'go' ? go : node;

  return (
    <div className="my-7 overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface/70 px-4 py-2.5">
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
          <Code2 className="h-3.5 w-3.5 text-brand" />
          <span>{title}</span>
        </span>
        <div className="flex items-center gap-1" role="group" aria-label="Select preferred stack">
          {STACK_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreferredStack(item.id)}
              className={cn(
                'rounded px-2.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer',
                preferredStack === item.id
                  ? 'bg-brand text-brand-foreground'
                  : 'border border-border bg-background text-muted-foreground hover:text-foreground'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-2">
        {active.note && <p className="text-xs text-muted-foreground">{active.note}</p>}
        <CodeBlock filename={active.filename} language={active.language} code={active.code} />
      </div>
    </div>
  );
}
