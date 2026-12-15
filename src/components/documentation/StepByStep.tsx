export interface StepItem {
  title: string;
  description: string;
  code?: string;
}

interface StepByStepProps {
  steps: StepItem[];
  title?: string;
}

export function StepByStep({ steps, title }: StepByStepProps) {
  return (
    <div className="my-6 space-y-3">
      {title && <h3 className="text-sm font-semibold tracking-tight text-foreground">{title}</h3>}
      <ol className="space-y-4">
        {steps.map((step, idx) => (
          <li key={step.title} className="relative flex gap-3.5">
            <div className="flex flex-col items-center">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand/30 bg-brand-subtle font-mono text-[11px] font-semibold text-brand">
                {idx + 1}
              </span>
              {idx < steps.length - 1 && (
                <span className="mt-1 h-full w-px bg-border" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1 pb-2 space-y-1.5">
              <h4 className="text-sm font-medium text-foreground">{step.title}</h4>
              <p className="text-xs leading-relaxed text-muted-foreground">{step.description}</p>
              {step.code && (
                <pre className="mt-2 overflow-x-auto rounded border border-code-border bg-code-bg px-3 py-2 font-mono text-[11px] text-foreground">
                  <code>{step.code}</code>
                </pre>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
