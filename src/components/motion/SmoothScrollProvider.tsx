import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { useReducedMotion } from 'framer-motion';
import { registerLenisInstance } from '@/lib/scroll';

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const { pathname, hash } = useLocation();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (prefersReducedMotion || typeof window === 'undefined') {
      lenisRef.current = null;
      registerLenisInstance(null);
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
      prevent: (node) => Boolean(node.closest('[role="dialog"], .overflow-y-auto, pre')),
    });
    lenisRef.current = lenis;
    registerLenisInstance(lenis);

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenisRef.current = null;
      registerLenisInstance(null);
      lenis.destroy();
    };
  }, [prefersReducedMotion]);

  // Reset scroll cleanly when navigating to a new route without a hash anchor
  useEffect(() => {
    if (!hash) {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true, force: true });
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return <>{children}</>;
}
