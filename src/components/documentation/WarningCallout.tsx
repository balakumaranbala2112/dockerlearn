import * as React from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WarningCalloutProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function WarningCallout({
  title = 'Common Pitfall',
  children,
  className,
}: WarningCalloutProps) {
  return (
    <aside
      className={cn(
        'my-6 rounded-xl border border-warning/30 border-l-4 border-l-warning bg-warning-subtle/65 p-4 sm:p-5',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div className="min-w-0 flex-1 space-y-1.5 text-sm leading-relaxed text-prose [&_code]:[overflow-wrap:anywhere]">
          <div className="font-display text-sm font-bold text-foreground">{title}</div>
          <div className="[&>p]:my-1">{children}</div>
        </div>
      </div>
    </aside>
  );
}
