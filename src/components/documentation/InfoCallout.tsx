import * as React from 'react';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InfoCalloutProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function InfoCallout({
  title = 'Engineering Note',
  children,
  className,
}: InfoCalloutProps) {
  return (
    <aside
      className={cn(
        'my-6 rounded-xl border border-info/25 border-l-4 border-l-info bg-info-subtle/60 p-4 sm:p-5',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-info" />
        <div className="min-w-0 flex-1 space-y-1.5 text-sm leading-relaxed text-prose [&_code]:[overflow-wrap:anywhere]">
          <div className="font-display text-sm font-bold text-foreground">{title}</div>
          <div className="[&>p]:my-1">{children}</div>
        </div>
      </div>
    </aside>
  );
}
