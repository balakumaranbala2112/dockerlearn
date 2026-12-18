import * as React from 'react';
import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Microscope } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useLearningStore } from '@/stores/useLearningStore';
import { cn } from '@/lib/utils';

interface GoDeeperProps {
  id?: string;
  title?: string;
  summary?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export function GoDeeper({
  id,
  title = 'Under the Hood',
  summary = 'Optional deep-dive into OS & kernel details',
  children,
  defaultOpen = false,
}: GoDeeperProps) {
  const readingDepth = useLearningStore((s) => s.readingDepth);
  const [open, setOpen] = useState(defaultOpen || readingDepth === 'internals');

  useEffect(() => {
    setOpen(defaultOpen || readingDepth === 'internals');
  }, [readingDepth, defaultOpen]);

  return (
    <section
      id={id}
      className="my-7 scroll-mt-20 overflow-hidden rounded-xl border border-border bg-card"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 bg-surface/70 px-4 py-3.5 text-left transition-colors hover:bg-accent/60 cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-brand">
            <Microscope className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-foreground">{title}</span>
              <Badge variant="outline" className="text-xs">
                Go Deeper
              </Badge>
            </div>
            <p className="truncate text-xs text-muted-foreground">{summary}</p>
          </div>
        </div>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
      </button>

      {open && (
        <div
          className={cn(
            ' px-5 py-4 text-sm leading-relaxed text-prose space-y-3 [&>p]:my-2 [&_code]:[overflow-wrap:anywhere]'
          )}
        >
          {children}
        </div>
      )}
    </section>
  );
}
