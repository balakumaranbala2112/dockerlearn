import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';

interface PlaygroundCalloutProps {
  title: string;
  description: string;
  to: string;
  buttonLabel?: string;
}

export function PlaygroundCallout({
  title,
  description,
  to,
  buttonLabel = 'Try it',
}: PlaygroundCalloutProps) {
  return (
    <aside
      aria-label={title}
      className="my-8 flex flex-col gap-4 rounded-2xl bg-surface/85 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          Interactive Playground
        </p>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>

      <Link
        to={to}
        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:self-center"
      >
        <span>{buttonLabel}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </aside>
  );
}
