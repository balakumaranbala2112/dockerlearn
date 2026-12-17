import * as React from 'react';
import { MessageSquareQuote } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StoryHookProps {
  id?: string;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function StoryHook({
  id = 'the-problem',
  title = 'The Real-World Problem',
  children,
  className,
}: StoryHookProps) {
  return (
    <section
      id={id}
      className={cn(
        'my-8 scroll-mt-20 space-y-2.5',
        className
      )}
    >
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
        <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
        <span>{title}</span>
      </div>
      <div className="lesson-prose space-y-3 [&>p]:my-2">{children}</div>
    </section>
  );
}
