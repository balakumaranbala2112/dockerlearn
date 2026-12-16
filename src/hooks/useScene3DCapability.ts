import { useEffect, useState } from 'react';

export type Scene3DFallbackReason = 'reduced-motion' | 'mobile' | 'low-power' | 'no-webgl' | null;

export interface Scene3DCapability {
  canRender3D: boolean;
  reason: Scene3DFallbackReason;
}

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

function evaluateCapability(): Scene3DCapability {
  if (typeof window === 'undefined') {
    return { canRender3D: false, reason: 'no-webgl' };
  }

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return { canRender3D: false, reason: 'reduced-motion' };
  }

  if (window.innerWidth < 768) {
    return { canRender3D: false, reason: 'mobile' };
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (
    (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) ||
    (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) ||
    nav.connection?.saveData
  ) {
    return { canRender3D: false, reason: 'low-power' };
  }

  if (!detectWebGL()) {
    return { canRender3D: false, reason: 'no-webgl' };
  }

  return { canRender3D: true, reason: null };
}

/**
 * Determines whether heavy 3D WebGL scenes may lazy-load.
 * Falls back to crisp static SVGs on mobile (<768px), reduced motion, low-power devices, or missing WebGL.
 */
export function useScene3DCapability(): Scene3DCapability {
  const [cap, setCap] = useState<Scene3DCapability>(() => evaluateCapability());

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setCap(evaluateCapability());

    window.addEventListener('resize', update);
    mq.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq.removeEventListener?.('change', update);
    };
  }, []);

  return cap;
}
