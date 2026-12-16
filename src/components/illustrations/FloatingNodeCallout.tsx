import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Terminal, X } from 'lucide-react';

export interface HotspotDetails {
  title: string;
  subtitle?: string;
  description: string;
  details?: string[];
  cliCommand?: string;
}

interface FloatingNodeCalloutProps {
  node: HotspotDetails | null;
  onClose: () => void;
}

export function FloatingNodeCallout({ node, onClose }: FloatingNodeCalloutProps) {
  useEffect(() => {
    if (!node) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [node, onClose]);

  return (
    <AnimatePresence>
      {node && (
        <motion.div
          role="dialog"
          aria-label={node.title}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.18 }}
          className="relative mx-auto mt-3 max-w-2xl rounded-2xl bg-surface-elevated p-5 shadow-lg ring-1 ring-foreground/8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close component callout"
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-surface hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="pr-8">
            <div className="flex flex-wrap items-baseline gap-2">
              <h4 className="font-display text-base font-bold text-foreground">{node.title}</h4>
              {node.subtitle && (
                <span className="font-mono text-xs text-muted-foreground">{node.subtitle}</span>
              )}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-prose">{node.description}</p>
          </div>

          {node.details && node.details.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
              {node.details.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          {node.cliCommand && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-code-bg px-3 py-1.5 font-mono text-xs text-foreground">
              <Terminal className="h-3.5 w-3.5 text-brand shrink-0" />
              <span>{node.cliCommand}</span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
