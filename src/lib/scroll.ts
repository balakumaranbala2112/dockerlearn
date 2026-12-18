import type Lenis from 'lenis';

let activeLenis: Lenis | null = null;

export function registerLenisInstance(instance: Lenis | null): void {
  activeLenis = instance;
}

/**
 * Scrolls cleanly to the top of the viewport using the active Lenis instance
 * when enabled, preventing native smooth scroll from fighting Lenis RAF updates.
 */
export function scrollToTop(immediate = false): void {
  if (typeof window === 'undefined') return;
  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate, force: true });
    return;
  }
  window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
}

/**
 * Scrolls smoothly to an element using the active Lenis instance when available.
 */
export function scrollToElement(el: HTMLElement | null, offset = -88): void {
  if (!el || typeof window === 'undefined') return;
  if (activeLenis) {
    activeLenis.scrollTo(el, { offset, force: true });
    return;
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
