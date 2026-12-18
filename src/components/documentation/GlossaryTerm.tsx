import * as React from 'react';
import { useCallback, useId, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { getGlossaryEntry } from '@/data/glossary';
import { FloatingPortal } from '@/components/ui/FloatingPortal';

interface GlossaryTermProps {
  term: string;
  children?: React.ReactNode;
}

export function GlossaryTerm({ term, children }: GlossaryTermProps) {
  const entry = getGlossaryEntry(term);
  const tooltipId = useId();
  const [buttonEl, setButtonEl] = useState<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const open = hovered || focused || pinned;

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleHoverClose = useCallback(() => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setHovered(false);
      closeTimerRef.current = null;
    }, 150);
  }, [clearCloseTimer]);

  const closeAll = useCallback(() => {
    clearCloseTimer();
    setHovered(false);
    setFocused(false);
    setPinned(false);
  }, [clearCloseTimer]);

  if (!entry) {
    return <span className="font-medium text-foreground">{children ?? term}</span>;
  }

  return (
    <>
      <button
        ref={setButtonEl}
        type="button"
        onMouseEnter={() => {
          clearCloseTimer();
          setHovered(true);
        }}
        onMouseLeave={scheduleHoverClose}
        onFocus={() => {
          clearCloseTimer();
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onClick={() => {
          if (pinned) {
            closeAll();
          } else {
            clearCloseTimer();
            setPinned(true);
          }
        }}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        className="inline items-baseline underline decoration-dotted decoration-brand/70 underline-offset-4 font-medium text-foreground hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs cursor-help"
      >
        {children ?? entry.label}
      </button>

      <FloatingPortal
        open={open}
        anchorEl={buttonEl}
        id={tooltipId}
        role="tooltip"
        onClose={closeAll}
        onMouseEnter={clearCloseTimer}
        onMouseLeave={scheduleHoverClose}
        className="w-72"
      >
        <span className="flex items-center justify-between gap-2 pb-1.5">
          <span className="flex items-center gap-1.5 font-display text-[13px] font-bold text-brand">
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {entry.label}
          </span>
          <span className="font-mono text-[12.5px] text-muted-foreground">{entry.category}</span>
        </span>
        <span className="mt-1.5 block text-[13px] leading-relaxed text-prose font-normal">
          {entry.short}
        </span>
      </FloatingPortal>
    </>
  );
}
