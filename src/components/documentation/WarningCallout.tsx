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
        'my-5 rounded-lg border border-amber-500/30 border-l-4 border-l-amber-500 bg-amber-500/10 p-4',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="space-y-1 text-xs leading-relaxed text-foreground">
          <div className="font-semibold">{title}</div>
          <div className="text-muted-foreground [&>p]:m-0">{children}</div>
        </div>
      </div>
    </aside>
  );
}
