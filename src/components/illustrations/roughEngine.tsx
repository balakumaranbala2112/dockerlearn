/**
 * Precision 2D geometric SVG shape engine.
 * Replaces sketchy/handwritten RoughJS strokes with crisp technical shapes
 * aligned to DockerLearn's IBM Plex Sans + JetBrains Mono diagram design system.
 */

export function hashSeed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

export function roundedRectPath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 10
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

export function SketchBox({
  x,
  y,
  width,
  height,
  radius = 10,
  fill = 'none',
  fillOpacity = 1,
  stroke = 'var(--border)',
  strokeWidth = 1.6,
  strokeOpacity = 1,
  dashed = false,
  dashArray = '6 5',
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
  const rx = Math.min(radius, Math.max(2, width * 0.25), Math.max(2, height * 0.25));
  return (
    <rect
      x={x}
      y={y}
      width={Math.max(1, width)}
      height={Math.max(1, height)}
      rx={rx}
      fill={fill === 'transparent' ? 'none' : fill}
      fillOpacity={fill === 'none' || fill === 'transparent' ? undefined : fillOpacity}
      stroke={strokeWidth > 0 ? stroke : 'none'}
      strokeWidth={strokeWidth > 0 ? Math.min(strokeWidth, 2.25) : 0}
      strokeOpacity={strokeOpacity}
      strokeDasharray={dashed ? dashArray : undefined}
    />
  );
}

export function SketchEllipse({
  cx,
  cy,
  width,
  height,
  fill = 'none',
  fillOpacity = 1,
  stroke = 'var(--border)',
  strokeWidth = 1.6,
  dashed = false,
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
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={Math.max(1, width / 2)}
      ry={Math.max(1, height / 2)}
      fill={fill === 'transparent' ? 'none' : fill}
      fillOpacity={fill === 'none' || fill === 'transparent' ? undefined : fillOpacity}
      stroke={strokeWidth > 0 ? stroke : 'none'}
      strokeWidth={strokeWidth > 0 ? Math.min(strokeWidth, 2.25) : 0}
      strokeDasharray={dashed ? '5 4' : undefined}
    />
  );
}

export function SketchPath({
  d,
  fill = 'none',
  fillOpacity = 1,
  stroke = 'var(--border)',
  strokeWidth = 1.6,
  strokeOpacity = 1,
  dashed = false,
  dashArray = '6 5',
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
  return (
    <path
      d={d}
      fill={fill === 'transparent' ? 'none' : fill}
      fillOpacity={fill === 'none' || fill === 'transparent' ? undefined : fillOpacity}
      stroke={strokeWidth > 0 ? stroke : 'none'}
      strokeWidth={strokeWidth > 0 ? Math.min(strokeWidth, 2.25) : 0}
      strokeOpacity={strokeOpacity}
      strokeDasharray={dashed ? dashArray : undefined}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function SketchLine({
  x1,
  y1,
  x2,
  y2,
  stroke = 'var(--border)',
  strokeWidth = 1.6,
  strokeOpacity = 1,
  dashed = false,
  dashArray = '5 4',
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
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={stroke}
      strokeWidth={Math.min(strokeWidth, 2.25)}
      strokeOpacity={strokeOpacity}
      strokeDasharray={dashed ? dashArray : undefined}
      strokeLinecap="round"
    />
  );
}

/** Computes crisp precision geometric open/dart arrowhead wing path at tip (tx, ty). */
export function buildArrowheadPath(fx: number, fy: number, tx: number, ty: number, size = 9): string {
  const angle = Math.atan2(ty - fy, tx - fx);
  const wing = Math.PI / 6.5;
  const xA = tx - size * Math.cos(angle - wing);
  const yA = ty - size * Math.sin(angle - wing);
  const xB = tx - size * Math.cos(angle + wing);
  const yB = ty - size * Math.sin(angle + wing);
  return `M ${xA.toFixed(1)} ${yA.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)} L ${xB.toFixed(1)} ${yB.toFixed(1)}`;
}
