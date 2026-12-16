import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { highlightCodeToHtml, normalizeLanguage } from '@/lib/shiki';
import { copyTextToClipboard } from '@/lib/copyText';
import { lookupDockerFlag } from '@/data/commands';
import { useThemeStore } from '@/stores/useThemeStore';
import { cn } from '@/lib/utils';
import {
  annotateShikiDockerFlags,
  DockerFlagTooltipCard,
  InteractiveDockerText,
  type ActiveFlagTooltip,
} from './DockerFlagTooltip';

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  highlightLines?: number[];
  className?: string;
}

/** Wraps highlighted Shiki .line spans with warm line highlights when highlightLines is provided. */
function applyLineHighlights(html: string, highlightSet: Set<number>): string {
  if (highlightSet.size === 0 || !html) return html;
  let lineNum = 0;
  return html.replace(/<span class="line">/g, () => {
    lineNum += 1;
    if (highlightSet.has(lineNum)) {
      return '<span class="line inline-block w-full bg-brand-subtle/60 px-2 -mx-2 rounded-sm border-l-2 border-brand">';
    }
    return '<span class="line">';
  });
}

export function CodeBlock({
  code,
  language = 'text',
  filename,
  highlightLines,
  className,
}: CodeBlockProps) {
  const theme = useThemeStore((s) => s.theme);
  const [copied, setCopied] = useState(false);
  const [highlightedHtml, setHighlightedHtml] = useState<string>('');
  const [activeTooltip, setActiveTooltip] = useState<ActiveFlagTooltip | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const trimmedCode = code.replace(/\n$/, '');
  const displayLang = normalizeLanguage(language);

  const highlightSet = useMemo(() => new Set(highlightLines ?? []), [highlightLines]);

  useEffect(() => {
    let active = true;
    highlightCodeToHtml(trimmedCode, language, theme)
      .then((html) => {
        if (active) setHighlightedHtml(html);
      })
      .catch(() => {
        if (active) setHighlightedHtml('');
      });
    return () => {
      active = false;
    };
  }, [trimmedCode, language, theme]);

  const finalHtml = useMemo(() => {
    const withHighlights = applyLineHighlights(highlightedHtml, highlightSet);
    return annotateShikiDockerFlags(withHighlights, trimmedCode);
  }, [highlightedHtml, highlightSet, trimmedCode]);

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

  const handleMouseOver = (e: React.MouseEvent<HTMLDivElement>) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-docker-flag]');
    if (btn?.dataset.dockerFlag) {
      activateFlag(btn.dataset.dockerFlag, btn);
    }
  };

  const handleMouseOut = (e: React.MouseEvent<HTMLDivElement>) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-docker-flag]');
    if (btn) {
      deactivateFlag();
    }
  };

  const handleFocusIn = (e: React.FocusEvent<HTMLDivElement>) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-docker-flag]');
    if (btn?.dataset.dockerFlag) {
      activateFlag(btn.dataset.dockerFlag, btn);
    }
  };

  const handleFocusOut = (e: React.FocusEvent<HTMLDivElement>) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-docker-flag]');
    if (btn) {
      deactivateFlag();
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-docker-flag]');
    if (btn?.dataset.dockerFlag) {
      activateFlag(btn.dataset.dockerFlag, btn);
    }
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(trimmedCode);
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
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <FileCode2 className="h-4 w-4 text-brand" />
          <span className="font-mono font-semibold text-foreground">
            {filename ?? displayLang}
          </span>
          {filename && displayLang !== 'text' && (
            <span className="rounded-full bg-background/80 px-2 py-0.5 font-mono text-xs uppercase text-muted-foreground">
              {displayLang}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'Copied code to clipboard' : 'Copy code'}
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

      {finalHtml ? (
        <div
          onMouseOver={handleMouseOver}
          onMouseOut={handleMouseOut}
          onFocus={handleFocusIn}
          onBlur={handleFocusOut}
          onClick={handleClick}
          className="overflow-x-auto rounded-b-2xl p-4 text-sm leading-6 [&>pre]:!bg-transparent [&>pre]:!m-0 [&>pre]:!p-0 [&_code]:font-mono"
          dangerouslySetInnerHTML={{ __html: finalHtml }}
        />
      ) : (
        <pre className="overflow-x-auto rounded-b-2xl p-4 font-mono text-sm leading-6 text-foreground">
          <code>
            {trimmedCode.split('\n').map((line, i) => {
              const isHighlighted = highlightSet.has(i + 1);
              return (
                <span
                  key={i}
                  className={cn(
                    'block',
                    isHighlighted && 'bg-brand-subtle/60 px-2 -mx-2 rounded-sm'
                  )}
                >
                  {line ? (
                    <InteractiveDockerText
                      text={line}
                      onActivateFlag={activateFlag}
                      onDeactivateFlag={deactivateFlag}
                    />
                  ) : (
                    ' '
                  )}
                </span>
              );
            })}
          </code>
        </pre>
      )}

      <DockerFlagTooltipCard tooltip={activeTooltip} containerRect={containerRect} />
    </div>
  );
}
