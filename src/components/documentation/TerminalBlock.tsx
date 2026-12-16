import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TerminalBlockProps {
  command: string;
  output?: string;
  title?: string;
  className?: string;
}

export function TerminalBlock({
  command,
  output,
  title = 'Terminal',
  className,
}: TerminalBlockProps) {
  const [copied, setCopied] = useState(false);
  const cleanCommand = command.trim();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className={cn(
        'my-6 overflow-hidden rounded-xl border border-code-border bg-code-bg shadow-2xs',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-code-border bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Terminal className="h-4 w-4 text-brand" />
          <span className="font-mono">{title}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy terminal command"
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-success" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto p-4 font-mono text-sm leading-6">
        <div className="flex items-start gap-2.5 text-foreground">
          <span className="select-none font-bold text-brand">$</span>
          <pre className="whitespace-pre-wrap break-all">{cleanCommand}</pre>
        </div>
        {output && (
          <pre className="mt-3 border-t border-code-border pt-3 whitespace-pre-wrap text-xs leading-6 text-muted-foreground">
            {output.trim()}
          </pre>
        )}
      </div>
    </div>
  );
}
