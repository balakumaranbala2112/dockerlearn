import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { BookOpen } from 'lucide-react';
import { getGlossaryEntry } from '@/data/glossary';

interface GlossaryTermProps {
  term: string;
  children?: React.ReactNode;
}

export function GlossaryTerm({ term, children }: GlossaryTermProps) {
  const entry = getGlossaryEntry(term);
  const [open, setOpen] = useState(false);
  const [shiftX, setShiftX] = useState(0);
  const containerRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!open || !tooltipRef.current) {
      setShiftX(0);
      return;
    }
    const rect = tooltipRef.current.getBoundingClientRect();
    const pad = 12;
    let delta = 0;
    if (rect.left < pad) delta = pad - rect.left;
    else if (rect.right > window.innerWidth - pad) delta = window.innerWidth - pad - rect.right;
    setShiftX(delta);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!entry) {
    return <span className="font-medium text-foreground">{children ?? term}</span>;
  }

  return (
    <span
      ref={containerRef}
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        className="inline items-baseline underline decoration-dotted decoration-brand/70 underline-offset-4 font-medium text-foreground hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs cursor-help"
      >
        {children ?? entry.label}
      </button>

      {open && (
        <span
          ref={tooltipRef}
          role="tooltip"
          style={shiftX !== 0 ? { transform: `translateX(calc(-50% + ${shiftX}px))` } : undefined}
          className="absolute bottom-full left-1/2 z-30 mb-2 w-72 max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-xl border border-border bg-popover p-3.5 text-left shadow-lg"
        >
          <span className="flex items-center justify-between gap-2 pb-1.5">
            <span className="flex items-center gap-1.5 font-display text-xs font-bold text-brand">
              <BookOpen className="h-3.5 w-3.5" />
              {entry.label}
            </span>
            <span className="font-mono text-xs text-muted-foreground">{entry.category}</span>
          </span>
          <span className="mt-2 block text-xs leading-relaxed text-prose font-normal">
            {entry.short}
          </span>
        </span>
      )}
    </span>
  );
}
