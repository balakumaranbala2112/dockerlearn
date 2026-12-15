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
        'my-5 rounded-lg border border-brand/25 border-l-4 border-l-brand bg-brand-subtle/40 p-4',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        <div className="space-y-1 text-xs leading-relaxed text-foreground">
          <div className="font-semibold">{title}</div>
          <div className="text-muted-foreground [&>p]:m-0">{children}</div>
        </div>
      </div>
    </aside>
  );
}
