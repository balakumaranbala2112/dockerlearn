import { useCallback, useRef, useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { copyTextToClipboard } from '@/lib/copyText';
import { lookupDockerFlag } from '@/data/commands';
import { cn } from '@/lib/utils';
import {
  DockerFlagTooltipCard,
  InteractiveDockerText,
  type ActiveFlagTooltip,
} from './DockerFlagTooltip';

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
  const [activeTooltip, setActiveTooltip] = useState<ActiveFlagTooltip | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanCommand = command.trim();

  const activateFlag = useCallback((flagToken: string, el: HTMLElement) => {
    const def = lookupDockerFlag(flagToken);
    if (!def) return;
    const r = el.getBoundingClientRect();
    setActiveTooltip({
      def,
      rect: { left: r.left, top: r.top, bottom: r.bottom, width: r.width },
    });
  }, []);

  const deactivateFlag = useCallback(() => {
    setActiveTooltip(null);
  }, []);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(cleanCommand);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const containerRect = activeTooltip && containerRef.current ? containerRef.current.getBoundingClientRect() : null;

  return (
    <div
      ref={containerRef}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setActiveTooltip(null);
      }}
      className={cn(
        'relative my-6 rounded-2xl bg-code-bg',
        className
      )}
    >
      <div className="flex items-center justify-between rounded-t-2xl bg-surface/80 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <Terminal className="h-4 w-4 text-brand" />
          <span className="font-mono">{title}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'Copied command to clipboard' : 'Copy terminal command'}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-success" />
              <span className="text-success">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <div className="overflow-x-auto rounded-b-2xl p-4 font-mono text-sm leading-6">
        <div className="flex items-start gap-2.5 text-foreground">
          <span className="select-none font-bold text-brand">$</span>
          <pre className="whitespace-pre-wrap break-all">
            <InteractiveDockerText
              text={cleanCommand}
              onActivateFlag={activateFlag}
              onDeactivateFlag={deactivateFlag}
            />
          </pre>
        </div>
        {output && (
          <pre className="mt-3 rounded-xl bg-background/60 p-3 whitespace-pre-wrap text-xs leading-6 text-muted-foreground">
            {output.trim()}
          </pre>
        )}
      </div>

      <DockerFlagTooltipCard tooltip={activeTooltip} containerRect={containerRect} />
    </div>
  );
}
