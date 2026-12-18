import * as React from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useInRouterContext, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface FloatingPortalProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  id?: string;
  role?: 'tooltip' | 'dialog';
  onClose?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  gap?: number;
  viewportPadding?: number;
  className?: string;
  children: React.ReactNode;
}

function RouterLocationWatcher({ onRouteChange }: { onRouteChange: () => void }) {
  const location = useLocation();
  const prevRef = useRef(`${location.pathname}${location.search}`);

  useEffect(() => {
    const nextKey = `${location.pathname}${location.search}`;
    if (prevRef.current !== nextKey) {
      prevRef.current = nextKey;
      onRouteChange();
    }
  }, [location.pathname, location.search, onRouteChange]);

  return null;
}

/**
 * Renders floating popovers/tooltips in a document.body portal with position: fixed
 * so overflow-x-clip / overflow-hidden layout columns never clip tooltip edges.
 */
export function FloatingPortal({
  open,
  anchorEl,
  id,
  role = 'tooltip',
  onClose,
  onMouseEnter,
  onMouseLeave,
  gap = 8,
  viewportPadding = 12,
  className,
  children,
}: FloatingPortalProps) {
  const portalRef = useRef<HTMLDivElement>(null);
  const inRouter = useInRouterContext();
  const [coords, setCoords] = useState<{ top: number; left: number; ready: boolean }>({
    top: viewportPadding,
    left: viewportPadding,
    ready: false,
  });

  const recomputePosition = useCallback(() => {
    if (!open || !anchorEl || !portalRef.current || typeof window === 'undefined') return;
    const anchorRect = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Close cleanly if anchor scrolled outside the visible viewport
    if (anchorRect.width === 0 && anchorRect.height === 0) return;
    if (anchorRect.bottom < 8 || anchorRect.top > vh - 8) {
      onClose?.();
      return;
    }

    const tipRect = portalRef.current.getBoundingClientRect();
    const width = tipRect.width || 272;
    const height = tipRect.height || 100;

    // Prefer above anchor; flip below when room above is tighter than needed
    const spaceAbove = anchorRect.top - viewportPadding;
    const spaceBelow = vh - anchorRect.bottom - viewportPadding;
    const preferBelow = spaceAbove < height + gap && spaceBelow >= spaceAbove;

    let top = preferBelow ? anchorRect.bottom + gap : anchorRect.top - gap - height;
    top = Math.max(viewportPadding, Math.min(vh - viewportPadding - height, top));

    const anchorCenter = anchorRect.left + anchorRect.width / 2;
    const left = Math.max(
      viewportPadding,
      Math.min(vw - viewportPadding - width, anchorCenter - width / 2)
    );

    setCoords({ top: Math.round(top), left: Math.round(left), ready: true });
  }, [open, anchorEl, gap, viewportPadding, onClose]);

  useLayoutEffect(() => {
    if (!open || !anchorEl) {
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    recomputePosition();
  }, [open, anchorEl, children, recomputePosition]);

  useEffect(() => {
    if (!open || !anchorEl) return;

    const ro =
      typeof ResizeObserver !== 'undefined' && portalRef.current
        ? new ResizeObserver(() => recomputePosition())
        : null;
    if (ro && portalRef.current) {
      ro.observe(portalRef.current);
    }

    const handleScrollOrResize = () => recomputePosition();
    window.addEventListener('scroll', handleScrollOrResize, { capture: true, passive: true });
    window.addEventListener('resize', handleScrollOrResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (anchorEl.contains(target) || portalRef.current?.contains(target)) return;
      onClose?.();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', handleScrollOrResize, { capture: true });
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open, anchorEl, recomputePosition, onClose]);

  if (!open || !anchorEl || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <>
      {inRouter && onClose && <RouterLocationWatcher onRouteChange={onClose} />}
      <div
        ref={portalRef}
        id={id}
        role={role}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        style={{
          position: 'fixed',
          top: `${coords.top}px`,
          left: `${coords.left}px`,
          zIndex: 'var(--z-tooltip)',
          opacity: coords.ready ? 1 : 0,
        }}
        className={cn(
          'pointer-events-auto max-w-[calc(100vw-24px)] rounded-2xl bg-popover p-3.5 text-left text-popover-foreground shadow-xl ring-1 ring-inset ring-foreground/10 transition-opacity duration-150 motion-reduce:transition-none',
          className
        )}
      >
        {children}
      </div>
    </>,
    document.body
  );
}
