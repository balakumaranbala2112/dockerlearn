import React from 'react';
import { Flag } from 'lucide-react';
import {
  lookupDockerFlag,
  type FlagTooltipDefinition,
} from '@/data/commands';

export interface ActiveFlagTooltip {
  def: FlagTooltipDefinition;
  rect: { left: number; top: number; bottom: number; width: number };
}

function escapeHtmlAttr(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
 * turning recognized flags on `docker ...` lines into hover/focus tooltip buttons.
 */
export function InteractiveDockerText({
  text,
  onActivateFlag,
  onDeactivateFlag,
}: {
  text: string;
  onActivateFlag: (flag: string, el: HTMLElement) => void;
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
          onMouseEnter={(e) => onActivateFlag(flagToken, e.currentTarget)}
          onMouseLeave={onDeactivateFlag}
          onFocus={(e) => onActivateFlag(flagToken, e.currentTarget)}
          onBlur={onDeactivateFlag}
          onClick={(e) => onActivateFlag(flagToken, e.currentTarget)}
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

/** Floating accessible tooltip anchored relative to the container holding interactive code. */
export function DockerFlagTooltipCard({
  tooltip,
  containerRect,
}: {
  tooltip: ActiveFlagTooltip | null;
  containerRect: DOMRect | null;
}) {
  if (!tooltip || !containerRect) return null;

  const relLeft = tooltip.rect.left - containerRect.left + tooltip.rect.width / 2;
  const clampedLeft = Math.max(132, Math.min(containerRect.width - 132, relLeft));
  const topAbove = tooltip.rect.top - containerRect.top;
  const showBelow = topAbove < 96;
  const topPos = showBelow ? tooltip.rect.bottom - containerRect.top + 8 : topAbove - 8;

  return (
    <div
      role="tooltip"
      style={{
        left: `${clampedLeft}px`,
        top: `${topPos}px`,
        transform: showBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
      }}
      className="pointer-events-none absolute z-40 w-64 rounded-2xl bg-popover p-3.5 text-left shadow-xl ring-1 ring-inset ring-foreground/10 sm:w-72"
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold text-brand">
        <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <code className="font-mono">{tooltip.def.flag}</code>
      </div>
      <p className="mt-1 text-xs font-semibold text-foreground">{tooltip.def.title}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {tooltip.def.explanation}
      </p>
    </div>
  );
}
