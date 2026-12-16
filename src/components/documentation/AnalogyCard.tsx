import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AnalogyCardProps {
  id?: string;
  title: string;
  metaphor: string;
  children: React.ReactNode;
  className?: string;
}

export function AnalogyCard({
  id,
  title,
  metaphor,
  children,
  className,
}: AnalogyCardProps) {
  return (
    <aside
      id={id}
      className={cn(
        'my-7 scroll-mt-20 rounded-xl border border-brand/25 bg-brand-subtle/35 p-5 sm:p-6',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <Sparkles className="h-4 w-4 shrink-0" />
          Think of It Like This
        </span>
        <span className="max-w-full rounded-md border border-brand/25 bg-background/80 px-2.5 py-0.5 font-mono text-xs font-medium text-foreground [overflow-wrap:anywhere]">
          {metaphor}
        </span>
      </div>
      <h3 className="font-display text-lg font-bold text-foreground mb-2">{title}</h3>
      <div className="lesson-prose space-y-3 [&>p]:my-2">{children}</div>
    </aside>
  );
}
