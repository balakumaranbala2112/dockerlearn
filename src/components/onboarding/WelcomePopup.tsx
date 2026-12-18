import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { CHAPTERS, getLessonUrl } from '@/data/curriculum/chapters';
import { useLearningStore } from '@/stores/useLearningStore';

export const WELCOME_POPUP_STORAGE_KEY = 'dockerlearn-welcome-dismissed';

export function WelcomePopup() {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const completedCount = useLearningStore((s) => s.completedLessonIds.length);
  const recentCount = useLearningStore((s) => s.recentlyViewed.length);
  const [visible, setVisible] = useState(false);

  const firstLessonUrl = getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Do not interrupt active learning sessions or returning visitors
    if (completedCount > 0 || recentCount > 0) return;
    if (location.pathname.startsWith('/docs/') || location.pathname.startsWith('/projects')) return;

    try {
      const dismissed = window.localStorage.getItem(WELCOME_POPUP_STORAGE_KEY);
      if (dismissed !== '1') {
        setVisible(true);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, [completedCount, recentCount, location.pathname]);

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(WELCOME_POPUP_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible]);

  if (!visible) return null;

  return (
    <motion.aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="welcome-popup-title"
      aria-describedby="welcome-popup-desc"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-sm rounded-2xl bg-popover p-5 shadow-2xl ring-1 ring-foreground/10 sm:left-auto sm:bottom-6 sm:right-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
          <span className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
            First Visit Guide
          </span>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Close welcome popup"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <h2 id="welcome-popup-title" className="mt-2 font-display text-lg font-bold text-foreground">
        Welcome to DockerLearn
      </h2>
      <p id="welcome-popup-desc" className="mt-1.5 text-sm leading-relaxed text-prose">
        Learn Docker step by step through visual explanations, interactive diagrams and practical projects.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Link
          to={firstLessonUrl}
          onClick={dismiss}
          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Start Learning</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={dismiss}
          className="inline-flex min-h-[40px] items-center justify-center rounded-full bg-surface px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          Explore First
        </button>
      </div>
    </motion.aside>
  );
}
