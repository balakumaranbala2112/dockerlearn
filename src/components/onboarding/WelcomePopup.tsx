import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';
import { useLearningStore } from '@/stores/useLearningStore';

export const WELCOME_POPUP_STORAGE_KEY = 'dockerlearn-welcome-dismissed';
const START_TOUR_EVENT = 'dockerlearn:start-tour';

export function triggerWebsiteTour() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(START_TOUR_EVENT));
}

interface TourStep {
  id: string;
  title: string;
  description: string;
  targetSelector?: string;
  linkLabel?: string;
  linkTo?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to DockerLearn',
    description:
      'DockerLearn teaches containers from first principles to production using visual 2D diagrams, interactive labs, and 74 beginner-friendly lessons. Take a quick 10-step look around.',
  },
  {
    id: 'documentation',
    title: 'Documentation & Chapters',
    description:
      'Browse all 9 chapters and 74 visual lessons in a persistent 3-column workspace with interactive diagrams, multi-stack code examples, and knowledge checks.',
    targetSelector: '[data-tour-id="tour-docs"]',
    linkLabel: 'Open Chapters',
    linkTo: '/docs',
  },
  {
    id: 'playground',
    title: 'Interactive Playground',
    description:
      'Experiment safely inside your browser with the Dockerfile Builder, Build & Run Visualizer, Layer Cache Simulator, and Simulated Docker Terminal.',
    targetSelector: '[data-tour-id="tour-playground"]',
    linkLabel: 'Open Playground',
    linkTo: '/tools',
  },
  {
    id: 'projects',
    title: 'Guided Hands-On Projects',
    description:
      'Build 8 progressive Docker projects step by step and watch each command teach its own step-specific container, network, or volume architecture.',
    targetSelector: '[data-tour-id="tour-projects"]',
    linkLabel: 'Explore Projects',
    linkTo: '/projects',
  },
  {
    id: 'commands',
    title: 'CLI Command Reference',
    description:
      'Search 138 verified Docker and Compose commands with plain-English flag explanations, realistic sample outputs, and one-click terminal practice.',
    targetSelector: '[data-tour-id="tour-commands"]',
    linkLabel: 'Browse Commands',
    linkTo: '/commands',
  },
  {
    id: 'guides',
    title: 'Setup & Engineering Guides',
    description:
      'Step-by-step installation instructions for Windows WSL2, macOS, Ubuntu, Debian, Fedora, and RHEL, plus debugging playbooks and Buildx guides.',
    targetSelector: '[data-tour-id="tour-guides"]',
    linkLabel: 'Open Guides',
    linkTo: '/guides',
  },
  {
    id: 'cheatsheet',
    title: 'Printable Cheat Sheets',
    description:
      'Customize and download clean two-column A4 PDF or Markdown command cheat sheets tailored to the Docker categories you need.',
    targetSelector: '[data-tour-id="tour-cheatsheet"]',
    linkLabel: 'Open Cheat Sheet',
    linkTo: '/cheatsheet',
  },
  {
    id: 'challenges',
    title: 'Break-It / Fix-It Challenges',
    description:
      'Diagnose realistic broken Dockerfiles, Compose race conditions, and container port mistakes with instant structural validation.',
    targetSelector: '[data-tour-id="tour-challenges"]',
    linkLabel: 'Try Challenges',
    linkTo: '/challenges',
  },
  {
    id: 'profile',
    title: 'Optional Profile & Cloud Sync',
    description:
      'Every lesson is open without an account. Whenever you want multi-device progress sync or a shareable /u/username profile, sign in here.',
    targetSelector: '[data-tour-id="tour-profile"]',
    linkLabel: 'Open Profile',
    linkTo: '/profile',
  },
  {
    id: 'progress',
    title: 'My Progress & Badges',
    description:
      'Track completed lessons, chapter tests, project milestones, and achievement badges, or export/import your browser progress anytime. Replay this tour anytime from the footer or progress menu.',
    targetSelector: '[data-tour-id="tour-progress"]',
    linkLabel: 'View My Progress',
    linkTo: '/progress',
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function WelcomePopup() {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const completedCount = useLearningStore((s) => s.completedLessonIds.length);
  const recentCount = useLearningStore((s) => s.recentlyViewed.length);

  const [visible, setVisible] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1440, height: 900 });

  const currentStep = TOUR_STEPS[stepIdx] ?? TOUR_STEPS[0];

  // Auto-open on first visit when entering homepage (never interrupt deep-linked routes)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (completedCount > 0 || recentCount > 0) return;
    if (location.pathname !== '/') return;

    try {
      const dismissed = window.localStorage.getItem(WELCOME_POPUP_STORAGE_KEY);
      if (dismissed !== '1') {
        setStepIdx(0);
        setVisible(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [completedCount, recentCount, location.pathname]);

  // Listen for explicit "Replay tour" triggers anywhere across all routes
  useEffect(() => {
    const handleStart = () => {
      setStepIdx(0);
      setVisible(true);
    };
    window.addEventListener(START_TOUR_EVENT, handleStart);
    return () => window.removeEventListener(START_TOUR_EVENT, handleStart);
  }, []);

  const dismiss = useCallback(() => {
    setVisible(false);
    setTargetRect(null);
    try {
      window.localStorage.setItem(WELCOME_POPUP_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const measureTarget = useCallback(() => {
    if (typeof window === 'undefined') return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });

    if (!visible || !currentStep.targetSelector) {
      setTargetRect(null);
      return;
    }

    const candidates = Array.from(document.querySelectorAll(currentStep.targetSelector));
    const el = candidates.find((candidate) => {
      const rect = candidate.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    if (!el) {
      setTargetRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      el.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
    const updated = el.getBoundingClientRect();
    setTargetRect({
      top: Math.max(4, updated.top),
      left: Math.max(4, updated.left),
      width: Math.min(updated.width, window.innerWidth - 8),
      height: Math.min(updated.height, window.innerHeight - 8),
    });
  }, [visible, currentStep.targetSelector, prefersReducedMotion]);

  useLayoutEffect(() => {
    measureTarget();
    if (!visible) return;
    const onResizeOrScroll = () => measureTarget();
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, { passive: true });
    const timer = window.setTimeout(measureTarget, 180);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll);
      window.clearTimeout(timer);
    };
  }, [visible, stepIdx, measureTarget]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismiss();
      } else if (e.key === 'ArrowRight') {
        if (stepIdx + 1 < TOUR_STEPS.length) setStepIdx((s) => s + 1);
      } else if (e.key === 'ArrowLeft') {
        if (stepIdx > 0) setStepIdx((s) => s - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, stepIdx, dismiss]);

  if (!visible || typeof document === 'undefined') return null;

  const pct = Math.round(((stepIdx + 1) / TOUR_STEPS.length) * 100);
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  const margin = 16;
  const cardWidth = Math.min(390, Math.max(280, viewport.width - margin * 2));
  const estCardHeight = 290;
  const canFloatNearTarget = Boolean(targetRect && viewport.width >= 640);

  let tooltipStyle: React.CSSProperties = {};
  if (canFloatNearTarget && targetRect) {
    const spaceBelow = viewport.height - (targetRect.top + targetRect.height + 14);
    const spaceAbove = targetRect.top - 14;
    const placeAbove = spaceBelow < estCardHeight && spaceAbove >= spaceBelow;
    const rawLeft = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    const clampedLeft = Math.max(margin, Math.min(rawLeft, viewport.width - cardWidth - margin));

    if (placeAbove) {
      const topPos = Math.max(margin, targetRect.top - estCardHeight - 14);
      tooltipStyle = {
        position: 'fixed',
        top: topPos,
        left: clampedLeft,
        width: cardWidth,
      };
    } else {
      const maxTop = Math.max(margin, viewport.height - estCardHeight - margin);
      const topPos = Math.min(maxTop, targetRect.top + targetRect.height + 14);
      tooltipStyle = {
        position: 'fixed',
        top: topPos,
        left: clampedLeft,
        width: cardWidth,
      };
    }
  }

  // Portaled directly to document.body so parent stacking contexts (transform/backdrop-blur/overflow)
  // in Navbar, DocsLayout, or PageTransition never clip or overlap the tour dialog.
  return createPortal(
    <div
      className="fixed inset-0 z-[100] pointer-events-auto print:hidden"
      aria-live="polite"
      data-tour-portal="true"
    >
      {targetRect ? (
        <>
          <div onClick={dismiss} aria-hidden="true" className="fixed inset-0 bg-transparent" />
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              top: targetRect.top - 5,
              left: targetRect.left - 6,
              width: targetRect.width + 12,
              height: targetRect.height + 10,
              boxShadow: '0 0 0 9999px rgba(15, 13, 12, 0.56)',
            }}
            className="pointer-events-none rounded-xl ring-2 ring-brand transition-all duration-200"
          />
        </>
      ) : (
        <div
          onClick={dismiss}
          aria-hidden="true"
          className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        />
      )}

      <div
        className={
          canFloatNearTarget
            ? 'pointer-events-none fixed inset-0'
            : 'pointer-events-none fixed inset-0 flex items-end justify-center p-4 sm:items-center'
        }
      >
        <motion.section
          role="dialog"
          aria-modal="true"
          aria-labelledby="guided-tour-title"
          aria-describedby="guided-tour-desc"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          style={canFloatNearTarget ? tooltipStyle : undefined}
          className="pointer-events-auto max-h-[calc(100vh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl bg-popover p-5 shadow-2xl ring-1 ring-foreground/15"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-brand" aria-hidden="true" />
              <span className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-brand">
                Step {stepIdx + 1} of {TOUR_STEPS.length}
              </span>
            </div>

            <button
              type="button"
              onClick={dismiss}
              aria-label="Close website tour"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-brand transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>

          <h2 id="guided-tour-title" className="mt-3.5 font-display text-lg font-bold text-foreground">
            {currentStep.title}
          </h2>
          <p id="guided-tour-desc" className="mt-1.5 text-sm leading-relaxed text-prose">
            {currentStep.description}
          </p>

          {currentStep.linkTo && currentStep.linkLabel && (
            <div className="mt-3">
              <Link
                to={currentStep.linkTo}
                onClick={dismiss}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
              >
                <span>{currentStep.linkLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={dismiss}
              className="inline-flex min-h-[40px] items-center rounded-xl px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground hover:bg-surface hover:text-foreground transition-colors cursor-pointer"
            >
              Skip tour
            </button>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-surface px-3.5 py-1.5 text-[13px] font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isLast) {
                    dismiss();
                  } else {
                    setStepIdx((s) => Math.min(TOUR_STEPS.length - 1, s + 1));
                  }
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-[13px] font-semibold text-brand-foreground hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>{isLast ? 'Finish Tour' : 'Next'}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.section>
      </div>
    </div>,
    document.body,
  );
}
