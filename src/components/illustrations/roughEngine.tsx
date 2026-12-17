import { useMemo } from 'react';
import rough from 'roughjs';

const gen = rough.generator();

/**
 * Deterministic positive 32-bit FNV-1a integer seed so RoughJS geometry
 * stays completely stable across React re-renders.
 */
export function hashSeed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

/**
 * Excalidraw roundness type 3 adaptive corner radius path.
 */
export function roundedRectPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 14
): string {
  const w = Math.max(4, width);
  const h = Math.max(4, height);
  const r = Math.min(radius, w * 0.28, h * 0.28);
  if (r <= 1) {
    return `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`;
  }
  return [
    `M ${x + r} ${y}`,
    `L ${x + w - r} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + r}`,
    `L ${x + w} ${y + h - r}`,
    `Q ${x + w} ${y + h} ${x + w - r} ${y + h}`,
    `L ${x + r} ${y + h}`,
    `Q ${x} ${y + h} ${x} ${y + h - r}`,
    `L ${x} ${y + r}`,
    `Q ${x} ${y} ${x + r} ${y}`,
    'Z',
  ].join(' ');
}

interface PathOp {
  d: string;
  stroke: string;
  strokeWidth: number;
  fill: string;
}

function renderOps(
  ops: PathOp[],
  opts: {
    stroke?: string;
    strokeWidth?: number;
    strokeDasharray?: string;
    fill?: string;
    fillOpacity?: number;
    strokeOpacity?: number;
  }
) {
  return ops.map((op, i) => {
    const isFill = op.fill && op.fill !== 'none';
    const isStroke = op.stroke && op.stroke !== 'none';
    return (
      <path
        key={i}
        d={op.d}
        fill={isFill ? (opts.fill ?? op.fill) : 'none'}
        fillOpacity={isFill ? opts.fillOpacity : undefined}
        stroke={isStroke ? (opts.stroke ?? op.stroke) : 'none'}
        strokeWidth={isStroke ? (opts.strokeWidth ?? op.strokeWidth) : 0}
        strokeOpacity={isStroke ? opts.strokeOpacity : undefined}
        strokeDasharray={isStroke ? opts.strokeDasharray : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  });
}

export function SketchBox({
  x,
  y,
  width,
  height,
  radius = 14,
  fill = 'none',
  fillOpacity = 1,
  stroke = 'var(--foreground)',
  strokeWidth = 2,
  strokeOpacity = 1,
  dashed = false,
  dashArray = '8 6',
  roughness = 1,
  bowing = 0.65,
  seedKey,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  radius?: number;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  dashed?: boolean;
  dashArray?: string;
  roughness?: number;
  bowing?: number;
  seedKey?: string;
}) {
  const ops = useMemo(() => {
    const d = roundedRectPath(x, y, width, height, radius);
    const seed = hashSeed(seedKey ?? `box:${x}:${y}:${width}:${height}:${radius}:${dashed ? 1 : 0}`);
    const hasFill = Boolean(fill && fill !== 'none' && fill !== 'transparent');
    const hasStroke = Boolean(stroke && stroke !== 'none' && strokeWidth > 0);
    const drawable = gen.path(d, {
      roughness,
      bowing,
      seed,
      fillStyle: 'solid',
      fill: hasFill ? '__FILL__' : undefined,
      stroke: hasStroke ? '__STROKE__' : 'none',
      strokeWidth,
      disableMultiStroke: dashed,
      disableMultiStrokeFill: true,
    });
    return gen.toPaths(drawable) as PathOp[];
  }, [x, y, width, height, radius, fill, stroke, strokeWidth, dashed, roughness, bowing, seedKey]);

  return (
    <g>
      {renderOps(ops, {
        fill: fill === 'transparent' ? 'none' : fill,
        fillOpacity,
        stroke: strokeWidth > 0 ? stroke : 'none',
        strokeWidth,
        strokeOpacity,
        strokeDasharray: dashed ? dashArray : undefined,
      })}
    </g>
  );
}

export function SketchEllipse({
  cx,
  cy,
  width,
  height,
  fill = 'none',
  fillOpacity = 1,
  stroke = 'var(--foreground)',
  strokeWidth = 2,
  dashed = false,
  roughness = 1,
  seedKey,
}: {
  cx: number;
  cy: number;
  width: number;
  height: number;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
  roughness?: number;
  seedKey?: string;
}) {
  const ops = useMemo(() => {
    const seed = hashSeed(seedKey ?? `ellipse:${cx}:${cy}:${width}:${height}`);
    const hasFill = Boolean(fill && fill !== 'none' && fill !== 'transparent');
    const hasStroke = Boolean(stroke && stroke !== 'none' && strokeWidth > 0);
    const drawable = gen.ellipse(cx, cy, width, height, {
      roughness,
      bowing: 0.65,
      seed,
      fillStyle: 'solid',
      fill: hasFill ? '__FILL__' : undefined,
      stroke: hasStroke ? '__STROKE__' : 'none',
      strokeWidth,
      disableMultiStroke: dashed,
      disableMultiStrokeFill: true,
    });
    return gen.toPaths(drawable) as PathOp[];
  }, [cx, cy, width, height, fill, stroke, strokeWidth, dashed, roughness, seedKey]);

  return (
    <g>
      {renderOps(ops, {
        fill: fill === 'transparent' ? 'none' : fill,
        fillOpacity,
        stroke: strokeWidth > 0 ? stroke : 'none',
        strokeWidth,
        strokeDasharray: dashed ? '6 5' : undefined,
      })}
    </g>
  );
}

export function SketchPath({
  d,
  fill = 'none',
  fillOpacity = 1,
  stroke = 'var(--foreground)',
  strokeWidth = 2,
  strokeOpacity = 1,
  dashed = false,
  dashArray = '8 6',
  roughness = 1,
  bowing = 0.7,
  disableMultiStroke = false,
  seedKey,
}: {
  d: string;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  dashed?: boolean;
  dashArray?: string;
  roughness?: number;
  bowing?: number;
  disableMultiStroke?: boolean;
  seedKey?: string;
}) {
  const ops = useMemo(() => {
    const seed = hashSeed(seedKey ?? `path:${d}`);
    const hasFill = Boolean(fill && fill !== 'none' && fill !== 'transparent');
    const hasStroke = Boolean(stroke && stroke !== 'none' && strokeWidth > 0);
    const drawable = gen.path(d, {
      roughness,
      bowing,
      seed,
      fillStyle: 'solid',
      fill: hasFill ? '__FILL__' : undefined,
      stroke: hasStroke ? '__STROKE__' : 'none',
      strokeWidth,
      disableMultiStroke: dashed || disableMultiStroke,
      disableMultiStrokeFill: true,
    });
    return gen.toPaths(drawable) as PathOp[];
  }, [d, fill, stroke, strokeWidth, dashed, roughness, bowing, disableMultiStroke, seedKey]);

  return (
    <g>
      {renderOps(ops, {
        fill: fill === 'transparent' ? 'none' : fill,
        fillOpacity,
        stroke: strokeWidth > 0 ? stroke : 'none',
        strokeWidth,
        strokeOpacity,
        strokeDasharray: dashed ? dashArray : undefined,
      })}
    </g>
  );
}

export function SketchLine({
  x1,
  y1,
  x2,
  y2,
  stroke = 'var(--foreground)',
  strokeWidth = 2,
  strokeOpacity = 1,
  dashed = false,
  dashArray = '6 5',
  roughness = 1,
  seedKey,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke?: string;
  strokeWidth?: number;
  strokeOpacity?: number;
  dashed?: boolean;
  dashArray?: string;
  roughness?: number;
  seedKey?: string;
}) {
  const ops = useMemo(() => {
    const seed = hashSeed(seedKey ?? `line:${x1}:${y1}:${x2}:${y2}`);
    const drawable = gen.line(x1, y1, x2, y2, {
      roughness,
      bowing: 0.65,
      seed,
      stroke: '__STROKE__',
      strokeWidth,
      disableMultiStroke: dashed,
    });
    return gen.toPaths(drawable) as PathOp[];
  }, [x1, y1, x2, y2, strokeWidth, dashed, roughness, seedKey]);

  return (
    <g>
      {renderOps(ops, {
        stroke,
        strokeWidth,
        strokeOpacity,
        strokeDasharray: dashed ? dashArray : undefined,
      })}
    </g>
  );
}

/**
 * Computes two open V-wings forming a crisp Excalidraw-style arrowhead at tip (tx, ty)
 * pointing along the angle from (fx, fy) -> (tx, ty).
 */
export function buildArrowheadPath(fx: number, fy: number, tx: number, ty: number, size = 10): string {
  const angle = Math.atan2(ty - fy, tx - fx);
  const wing = Math.PI / 6; // 30 deg wing angle
  const xA = tx - size * Math.cos(angle - wing);
  const yA = ty - size * Math.sin(angle - wing);
  const xB = tx - size * Math.cos(angle + wing);
  const yB = ty - size * Math.sin(angle + wing);
  return `M ${xA.toFixed(1)} ${yA.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)} L ${xB.toFixed(1)} ${yB.toFixed(1)}`;
}
