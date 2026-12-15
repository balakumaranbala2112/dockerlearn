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
        'my-5 overflow-hidden rounded-lg border border-code-border bg-code-bg',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-code-border bg-surface px-3.5 py-2">
        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
          <Terminal className="h-3.5 w-3.5 text-brand" />
          <span className="font-mono">{title}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy terminal command"
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto p-4 font-mono text-xs leading-6">
        <div className="flex items-start gap-2 text-foreground">
          <span className="select-none text-brand">$</span>
          <pre className="whitespace-pre-wrap break-all">{cleanCommand}</pre>
        </div>
        {output && (
          <pre className="mt-3 border-t border-code-border pt-3 whitespace-pre-wrap text-[11px] leading-5 text-muted-foreground">
            {output.trim()}
          </pre>
        )}
      </div>
    </div>
  );
}
