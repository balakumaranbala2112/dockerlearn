import * as React from 'react';
import { Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ArchitectureDiagramProps {
  title: string;
  filename?: string;
  caption?: string;
  children: React.ReactNode;
  className?: string;
}

export function ArchitectureDiagram({
  title,
  filename,
  caption,
  children,
  className,
}: ArchitectureDiagramProps) {
  return (
    <figure className={cn('my-6 overflow-hidden rounded-lg border border-border bg-card', className)}>
      <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Layers className="h-3.5 w-3.5 text-brand" />
          <span>{title}</span>
        </div>
        {filename && (
          <span className="font-mono text-[11px] text-muted-foreground">{filename}</span>
        )}
      </div>
      <div className="bg-diagram-grid p-4 sm:p-6">{children}</div>
      {caption && (
        <figcaption className="border-t border-border bg-surface/60 px-4 py-2.5 text-xs text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
