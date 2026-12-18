import * as React from 'react';
import { Microscope } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GoDeeperProps {
  id?: string;
  title?: string;
  summary?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

/** Inline continuous "Behind the Scenes" section for deeper technical context. */
export function GoDeeper({
  id,
  title = 'Behind the Scenes',
  summary = 'How Docker and Linux handle this internally',
  children,
}: GoDeeperProps) {
  return (
    <section
      id={id}
      className="my-8 scroll-mt-20 rounded-2xl bg-surface/80 p-5 sm:p-6"
    >
      <div className="mb-3 flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background text-brand">
          <Microscope className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-base font-bold text-foreground">{title}</h3>
          {summary && <p className="text-[13px] text-muted-foreground">{summary}</p>}
        </div>
      </div>

      <div
        className={cn(
          'lesson-prose space-y-3 text-base leading-[1.7] text-prose [&>p]:my-2 [&_code]:[overflow-wrap:anywhere]'
        )}
      >
        {children}
      </div>
    </section>
  );
}
