import * as React from 'react';
import { Play } from 'lucide-react';
import { TerminalBlock } from './TerminalBlock';

interface TryItBlockProps {
  id?: string;
  title?: string;
  goal: string;
  command: string;
  output?: string;
  children?: React.ReactNode;
}

export function TryItBlock({
  id = 'try-it',
  title = 'Try It Yourself',
  goal,
  command,
  output,
  children,
}: TryItBlockProps) {
  return (
    <section
      id={id}
      className="my-7 scroll-mt-20 rounded-xl border border-success/30 bg-success-subtle/30 p-5 sm:p-6 space-y-3"
    >
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-success">
        <Play className="h-4 w-4" />
        <span>{title}</span>
      </div>
      <p className="text-base font-medium text-foreground">{goal}</p>
      <TerminalBlock title="Run this command" command={command} output={output} className="my-2" />
      {children && <div className="text-sm leading-relaxed text-prose">{children}</div>}
    </section>
  );
}
