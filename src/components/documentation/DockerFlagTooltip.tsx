import React, { useCallback, useId, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import {
  lookupDockerFlag,
  type FlagTooltipDefinition,
} from '@/data/commands';
import { FloatingPortal } from '@/components/ui/FloatingPortal';

export interface ActiveFlagTooltip {
  def: FlagTooltipDefinition;
  anchorEl: HTMLElement;
  pinned: boolean;
}

function escapeHtmlAttr(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Shared hover/focus/tap tooltip controller with 150ms hover grace
 * so pointers can move cleanly onto the portal card without premature dismissal.
 */
export function useFlagTooltip() {
  const [activeTooltip, setActiveTooltip] = useState<ActiveFlagTooltip | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const activateFlag = useCallback(
    (flagToken: string, anchorEl: HTMLElement, pin = false) => {
      const def = lookupDockerFlag(flagToken);
      if (!def) return;
      clearCloseTimer();
      setActiveTooltip((prev) => {
        if (pin && prev?.anchorEl === anchorEl && prev.pinned) {
          return null;
        }
        return { def, anchorEl, pinned: pin || Boolean(prev?.anchorEl === anchorEl && prev.pinned) };
      });
    },
    [clearCloseTimer]
  );

  const scheduleDeactivate = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setActiveTooltip((prev) => (prev?.pinned ? prev : null));
      closeTimerRef.current = null;
    }, 150);
  }, [clearCloseTimer]);

  const closeImmediately = useCallback(() => {
    clearCloseTimer();
    setActiveTooltip(null);
  }, [clearCloseTimer]);

  return {
    activeTooltip,
    activateFlag,
    scheduleDeactivate,
    closeImmediately,
    clearCloseTimer,
  };
}

/**
 * Enhances Shiki HTML text segments (outside HTML tags) by wrapping verified Docker CLI flags
 * in accessible interactive <button data-docker-flag="..."> tokens.
 */
export function annotateShikiDockerFlags(html: string, rawCode: string): string {
  if (!html || !/(?:^|\s)docker\s+/m.test(rawCode)) return html;

  const segments = html.split(/(<[^>]+>)/g);
  const flagRegex = /(^|[\s"'=])(--[a-z][a-z0-9-]*|-[a-zA-Z]{1,3})(?=[\s"'=]|$)/g;

  return segments
    .map((seg) => {
      if (!seg || seg.startsWith('<')) return seg;
      return seg.replace(flagRegex, (full, prefix: string, flagToken: string) => {
        const def = lookupDockerFlag(flagToken);
        if (!def) return full;
        const safeFlag = escapeHtmlAttr(flagToken);
        return `${prefix}<button type="button" data-docker-flag="${safeFlag}" aria-label="Explain Docker flag ${safeFlag}: ${escapeHtmlAttr(def.title)}" class="inline rounded px-0.5 font-mono underline decoration-dotted decoration-brand/75 underline-offset-4 hover:bg-brand-subtle hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-help">${safeFlag}</button>`;
      });
    })
    .join('');
}

/**
 * Pure React token renderer for TerminalBlock and non-Shiki code fallbacks,
 * turning recognized flags on `docker ...` lines into hover/focus/tap tooltip buttons.
 */
export function InteractiveDockerText({
  text,
  onActivateFlag,
  onDeactivateFlag,
}: {
  text: string;
  onActivateFlag: (flag: string, el: HTMLElement, pin?: boolean) => void;
  onDeactivateFlag: () => void;
}) {
  if (!/(?:^|\s)docker\s+/m.test(text)) {
    return <>{text}</>;
  }

  const parts: React.ReactNode[] = [];
  const regex = /(^|[\s"'=])(--[a-z][a-z0-9-]*|-[a-zA-Z]{1,3})(?=[\s"'=]|$)/gm;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const prefix = match[1];
    const flagToken = match[2];
    const flagStart = match.index + prefix.length;
    const def = lookupDockerFlag(flagToken);

    if (flagStart > lastIndex) {
      parts.push(text.slice(lastIndex, flagStart));
    }

    if (def) {
      parts.push(
        <button
          key={`${flagStart}-${flagToken}`}
          type="button"
          data-docker-flag={flagToken}
          aria-label={`Explain Docker flag ${flagToken}: ${def.title}`}
          onMouseEnter={(e) => onActivateFlag(flagToken, e.currentTarget, false)}
          onMouseLeave={onDeactivateFlag}
          onFocus={(e) => onActivateFlag(flagToken, e.currentTarget, false)}
          onBlur={onDeactivateFlag}
          onClick={(e) => onActivateFlag(flagToken, e.currentTarget, true)}
          className="inline rounded px-0.5 font-mono underline decoration-dotted decoration-brand/75 underline-offset-4 hover:bg-brand-subtle hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-help"
        >
          {flagToken}
        </button>,
      );
    } else {
      parts.push(flagToken);
    }

    lastIndex = flagStart + flagToken.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
}

/** Floating accessible tooltip rendered via document.body portal above layout overflow boundaries. */
export function DockerFlagTooltipCard({
  tooltip,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: {
  tooltip: ActiveFlagTooltip | null;
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const tooltipId = useId();

  return (
    <FloatingPortal
      open={Boolean(tooltip)}
      anchorEl={tooltip?.anchorEl ?? null}
      id={tooltipId}
      role="tooltip"
      onClose={onClose}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="w-64 sm:w-72"
    >
      {tooltip && (
        <>
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-brand">
            <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <code className="font-mono">{tooltip.def.flag}</code>
          </div>
          <p className="mt-1 text-[13px] font-semibold text-foreground">{tooltip.def.title}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
            {tooltip.def.explanation}
          </p>
        </>
      )}
    </FloatingPortal>
  );
}
