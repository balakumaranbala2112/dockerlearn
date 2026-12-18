import { FormattedInlineText } from '@/lib/formatInlineCode';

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
    <div className="my-7 space-y-4">
      {title && (
        <h3 className="font-display text-base font-bold tracking-tight text-foreground">{title}</h3>
      )}
      <ol className="space-y-4">
        {steps.map((step, idx) => (
          <li key={step.title} className="relative flex gap-4">
            <div className="flex flex-col items-center">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-brand/30 bg-brand-subtle font-mono text-xs font-bold text-brand">
                {idx + 1}
              </span>
              {idx < steps.length - 1 && (
                <span className="mt-1.5 h-full w-px bg-border" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1 pb-2 space-y-1.5">
              <h4 className="font-display text-base font-semibold text-foreground">
                <FormattedInlineText text={step.title} />
              </h4>
              <p className="text-sm leading-relaxed text-prose">
                <FormattedInlineText text={step.description} />
              </p>
              {step.code && (
                <pre className="mt-2 overflow-x-auto rounded-lg border border-code-border bg-code-bg px-3.5 py-2.5 font-mono text-xs text-foreground">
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
