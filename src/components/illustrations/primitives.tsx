import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type PrimitiveIconKind =
  | 'lock'
  | 'package'
  | 'container'
  | 'host'
  | 'cloud'
  | 'registry'
  | 'network'
  | 'volume'
  | 'terminal'
  | 'shield'
  | 'cpu'
  | 'layers'
  | 'server'
  | 'clock'
  | 'branch';

export function Lock({
  x = 0,
  y = 0,
  color = 'var(--muted-foreground)',
  size = 16,
}: {
  x?: number;
  y?: number;
  color?: string;
  size?: number;
}) {
  const scale = size / 16;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} stroke={color} strokeWidth="1.6" fill="none">
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.5 7V4.5a2.5 2.5 0 0 1 5 0V7" strokeLinecap="round" />
    </g>
  );
}

export function Package({
  x = 0,
  y = 0,
  color = 'var(--foreground)',
  size = 18,
}: {
  x?: number;
  y?: number;
  color?: string;
  size?: number;
}) {
  const scale = size / 18;
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      stroke={color}
      strokeWidth="1.6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 2L15.5 5.5v7L9 16l-6.5-3.5v-7L9 2z" />
      <path d="M2.5 5.5L9 9l6.5-3.5" />
      <path d="M9 9v7" />
    </g>
  );
}

export function WhaleFreeIcon({
  kind,
  x = 0,
  y = 0,
  color = 'currentColor',
  size = 18,
}: {
  kind: PrimitiveIconKind;
  x?: number;
  y?: number;
  color?: string;
  size?: number;
}) {
  const scale = size / 18;
  if (kind === 'lock') return <Lock x={x} y={y} color={color} size={size} />;
  if (kind === 'package') return <Package x={x} y={y} color={color} size={size} />;

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      stroke={color}
      strokeWidth="1.6"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'container' && (
        <>
          <rect x="2" y="4" width="14" height="10" rx="2" />
          <path d="M6 4v10M12 4v10" strokeOpacity="0.6" />
        </>
      )}
      {kind === 'host' && (
        <>
          <rect x="2" y="3" width="14" height="5" rx="1.5" />
          <rect x="2" y="10" width="14" height="5" rx="1.5" />
          <circle cx="5" cy="5.5" r="0.8" fill={color} />
          <circle cx="5" cy="12.5" r="0.8" fill={color} />
        </>
      )}
      {kind === 'cloud' && (
        <path d="M5.5 14h7.5a3 3 0 0 0 .4-5.97A4.2 4.2 0 0 0 5.3 6.6 3.2 3.2 0 0 0 5.5 14z" />
      )}
      {kind === 'registry' && (
        <>
          <ellipse cx="9" cy="4.5" rx="6" ry="2.2" />
          <path d="M3 4.5v9c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2v-9" />
          <path d="M3 9c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2" />
        </>
      )}
      {kind === 'network' && (
        <>
          <circle cx="9" cy="4" r="2" />
          <circle cx="4" cy="14" r="2" />
          <circle cx="14" cy="14" r="2" />
          <path d="M9 6v3M9 9l-4 3M9 9l4 3" />
        </>
      )}
      {kind === 'volume' && (
        <>
          <ellipse cx="9" cy="5" rx="5.5" ry="2" />
          <path d="M3.5 5v8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V5" />
        </>
      )}
      {kind === 'terminal' && (
        <>
          <rect x="2" y="3" width="14" height="12" rx="2" />
          <path d="M5 7l2.5 2L5 11M9.5 11.5h3" />
        </>
      )}
      {kind === 'shield' && (
        <path d="M9 2L15 4.5v4.3c0 3.7-2.6 6.2-6 7.2-3.4-1-6-3.5-6-7.2V4.5L9 2z" />
      )}
      {kind === 'cpu' && (
        <>
          <rect x="4.5" y="4.5" width="9" height="9" rx="1.5" />
          <path d="M7 2v2.5M11 2v2.5M7 13.5V16M11 13.5V16M2 7h2.5M2 11h2.5M13.5 7H16M13.5 11H16" />
        </>
      )}
      {kind === 'layers' && (
        <>
          <path d="M9 2.5L15.5 6 9 9.5 2.5 6 9 2.5z" />
          <path d="M2.5 9.5L9 13l6.5-3.5" />
          <path d="M2.5 12.5L9 16l6.5-3.5" />
        </>
      )}
      {kind === 'server' && (
        <>
          <rect x="3" y="2.5" width="12" height="13" rx="2" />
          <path d="M6 6.5h6M6 10h6" />
          <circle cx="9" cy="13" r="0.8" fill={color} />
        </>
      )}
      {kind === 'clock' && (
        <>
          <circle cx="9" cy="9" r="6.5" />
          <path d="M9 5.5v3.8l2.5 1.5" />
        </>
      )}
      {kind === 'branch' && (
        <>
          <circle cx="5" cy="4.5" r="1.8" />
          <circle cx="13" cy="6.5" r="1.8" />
          <circle cx="5" cy="13.5" r="1.8" />
          <path d="M5 6.3v5.4M5 10c0-2 8-1 8-1.7" />
        </>
      )}
    </g>
  );
}

export function Bracket({
  x,
  y,
  length,
  orientation = 'left',
  color = 'var(--muted-foreground)',
  label,
  sublabel,
}: {
  x: number;
  y: number;
  length: number;
  orientation?: 'left' | 'right' | 'top' | 'bottom';
  color?: string;
  label?: string;
  sublabel?: string;
}) {
  const tab = 9;
  let d = '';
  let labelX = x;
  let labelY = y;
  let anchor: 'start' | 'end' | 'middle' = 'middle';

  if (orientation === 'left') {
    d = `M ${x + tab} ${y} C ${x} ${y}, ${x} ${y + 8}, ${x} ${y + 14} L ${x} ${y + length - 14} C ${x} ${y + length - 8}, ${x} ${y + length}, ${x + tab} ${y + length}`;
    labelX = x - 12;
    labelY = y + length / 2;
    anchor = 'end';
  } else if (orientation === 'right') {
    d = `M ${x - tab} ${y} C ${x} ${y}, ${x} ${y + 8}, ${x} ${y + 14} L ${x} ${y + length - 14} C ${x} ${y + length - 8}, ${x} ${y + length}, ${x - tab} ${y + length}`;
    labelX = x + 14;
    labelY = y + length / 2;
    anchor = 'start';
  } else if (orientation === 'top') {
    d = `M ${x} ${y + tab} L ${x} ${y} L ${x + length} ${y} L ${x + length} ${y + tab}`;
    labelX = x + length / 2;
    labelY = y - 12;
    anchor = 'middle';
  } else {
    d = `M ${x} ${y - tab} L ${x} ${y} L ${x + length} ${y} L ${x + length} ${y - tab}`;
    labelX = x + length / 2;
    labelY = y + 22;
    anchor = 'middle';
  }

  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth="1.4" strokeOpacity="0.65" strokeLinecap="round" />
      {label && (
        <text
          x={labelX}
          y={sublabel ? labelY - 6 : labelY + 4}
          textAnchor={anchor}
          fill="var(--foreground)"
          fontSize="14.5"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          {label}
        </text>
      )}
      {sublabel && (
        <text
          x={labelX}
          y={labelY + 14}
          textAnchor={anchor}
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-sans)"
        >
          {sublabel}
        </text>
      )}
    </g>
  );
}

export function Label({
  fromX,
  fromY,
  toX,
  toY,
  title,
  subtitle,
  align = 'left',
  color = 'var(--muted-foreground)',
}: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  title: string;
  subtitle?: string;
  align?: 'left' | 'right' | 'center';
  color?: string;
}) {
  const anchor = align === 'right' ? 'end' : align === 'center' ? 'middle' : 'start';
  const isVertical = Math.abs(toX - fromX) < 6;
  const textX = isVertical
    ? toX
    : align === 'right'
    ? toX - 10
    : toX + 10;
  const titleY = isVertical ? toY + 18 : subtitle ? toY - 3 : toY + 5;
  const subY = isVertical ? toY + 37 : toY + 16;

  return (
    <g>
      <line
        x1={fromX}
        y1={fromY}
        x2={toX}
        y2={toY}
        stroke={color}
        strokeWidth="1.25"
        strokeOpacity="0.6"
        strokeDasharray="3 3"
      />
      <circle cx={fromX} cy={fromY} r="3" fill={color} />
      <text
        x={textX}
        y={titleY}
        textAnchor={anchor}
        fill="var(--foreground)"
        fontSize="14.5"
        fontWeight="600"
        fontFamily="var(--font-sans)"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={textX}
          y={subY}
          textAnchor={anchor}
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-sans)"
        >
          {subtitle}
        </text>
      )}
    </g>
  );
}

export function Layer({
  x,
  y,
  width,
  height = 56,
  label,
  sublabel,
  sizeLabel,
  fill = 'var(--surface-elevated)',
  stroke = 'var(--border)',
  accent = 'var(--brand)',
  dashed = false,
  locked = false,
  icon,
  active = false,
  dimmed = false,
  onClick,
}: {
  x: number;
  y: number;
  width: number;
  height?: number;
  label: string;
  sublabel?: string;
  sizeLabel?: string;
  fill?: string;
  stroke?: string;
  accent?: string;
  dashed?: boolean;
  locked?: boolean;
  icon?: PrimitiveIconKind;
  active?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
}) {
  const showStroke = dashed || active;
  const textLeft = icon ? x + 56 : x + 18;
  const centerY = y + height / 2;

  return (
    <g
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      style={{ cursor: onClick ? 'pointer' : 'default', opacity: dimmed ? 0.42 : 1 }}
      className="transition-opacity focus:outline-none"
    >
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx="14"
        fill={fill}
        filter="url(#dl-soft-shadow)"
        stroke={active ? 'var(--brand)' : showStroke ? stroke : 'none'}
        strokeWidth={active ? 2 : dashed ? 1.6 : 0}
        strokeDasharray={dashed ? '6 4' : undefined}
      />

      {icon && (
        <>
          <circle cx={x + 28} cy={centerY} r="16" fill="var(--background)" fillOpacity="0.72" />
          <WhaleFreeIcon kind={icon} x={x + 19} y={centerY - 9} color={accent} size={18} />
        </>
      )}

      <text
        x={textLeft}
        y={sublabel ? centerY - 3 : centerY + 5}
        fill="var(--foreground)"
        fontSize="14.5"
        fontWeight="700"
        fontFamily="var(--font-sans)"
      >
        {label}
      </text>

      {sublabel && (
        <text
          x={textLeft}
          y={centerY + 17}
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-sans)"
        >
          {sublabel}
        </text>
      )}

      {sizeLabel && (
        <text
          x={x + width - (locked ? 40 : 16)}
          y={centerY + 5}
          textAnchor="end"
          fill={accent}
          fontSize="14"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          {sizeLabel}
        </text>
      )}

      {locked && <Lock x={x + width - 30} y={centerY - 8} color={accent} size={16} />}
    </g>
  );
}

export function Stack({
  x,
  y,
  title,
  bracketSide = 'left',
  bracketLabel,
  bracketSublabel,
  height,
  children,
}: {
  x: number;
  y: number;
  title?: string;
  bracketSide?: 'left' | 'right' | 'none';
  bracketLabel?: string;
  bracketSublabel?: string;
  height?: number;
  children: React.ReactNode;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {title && (
        <text
          x="0"
          y="-12"
          fill="var(--foreground)"
          fontSize="15"
          fontWeight="700"
          fontFamily="var(--font-display)"
        >
          {title}
        </text>
      )}
      {children}
      {bracketSide === 'left' && height && bracketLabel && (
        <Bracket
          x={-16}
          y={4}
          length={height - 8}
          orientation="left"
          label={bracketLabel}
          sublabel={bracketSublabel}
        />
      )}
      {bracketSide === 'right' && height && bracketLabel && (
        <Bracket
          x={318}
          y={4}
          length={height - 8}
          orientation="right"
          label={bracketLabel}
          sublabel={bracketSublabel}
        />
      )}
    </g>
  );
}

export function Container({
  x,
  y,
  width = 190,
  height = 96,
  title,
  subtitle,
  writableLabel = 'writable layer',
  active = false,
  onClick,
}: {
  x: number;
  y: number;
  width?: number;
  height?: number;
  title: string;
  subtitle?: string;
  writableLabel?: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <g
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      {/* Main soft container body (no heavy rectangular stroke) */}
      <rect
        x={x}
        y={y + 18}
        width={width}
        height={height - 18}
        rx="14"
        fill="var(--surface-elevated)"
        filter="url(#dl-soft-shadow)"
        stroke={active ? 'var(--brand)' : 'none'}
        strokeWidth={active ? 2 : 0}
      />
      {/* Thin dashed writable lid sitting above */}
      <rect
        x={x + 10}
        y={y}
        width={width - 20}
        height={24}
        rx="8"
        fill="var(--brand-subtle)"
        stroke="var(--brand)"
        strokeWidth="1.4"
        strokeDasharray="4 3"
      />
      <text
        x={x + width / 2}
        y={y + 17}
        textAnchor="middle"
        fill="var(--brand)"
        fontSize="14"
        fontWeight="600"
        fontFamily="var(--font-mono)"
      >
        {writableLabel}
      </text>
      <text
        x={x + width / 2}
        y={y + 53}
        textAnchor="middle"
        fill="var(--foreground)"
        fontSize="15"
        fontWeight="700"
        fontFamily="var(--font-sans)"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={x + width / 2}
          y={y + 74}
          textAnchor="middle"
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-sans)"
        >
          {subtitle}
        </text>
      )}
    </g>
  );
}

export function Host({
  x,
  y,
  width,
  height,
  title,
  subtitle,
  children,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx="20" fill="var(--surface)" />
      <WhaleFreeIcon kind="host" x={x + 18} y={y + 15} color="var(--muted-foreground)" size={18} />
      <text
        x={x + 44}
        y={y + 29}
        fill="var(--foreground)"
        fontSize="14.5"
        fontWeight="700"
        fontFamily="var(--font-display)"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={x + width - 18}
          y={y + 29}
          textAnchor="end"
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-mono)"
        >
          {subtitle}
        </text>
      )}
      {children}
    </g>
  );
}

export function Cloud({
  x,
  y,
  width,
  height,
  title,
  subtitle,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  subtitle?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx="18"
        fill="var(--ch-09-subtle)"
        stroke="var(--ch-09)"
        strokeWidth="1.35"
        strokeDasharray="6 4"
      />
      <WhaleFreeIcon kind="cloud" x={x + 16} y={y + 15} color="var(--ch-09)" size={18} />
      <text
        x={x + 42}
        y={y + 29}
        fill="var(--foreground)"
        fontSize="14.5"
        fontWeight="600"
        fontFamily="var(--font-sans)"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={x + 18}
          y={y + 54}
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-sans)"
        >
          {subtitle}
        </text>
      )}
    </g>
  );
}

export function Registry({
  x,
  y,
  width = 190,
  height = 74,
  title,
  subtitle,
  active = false,
  onClick,
}: {
  x: number;
  y: number;
  width?: number;
  height?: number;
  title: string;
  subtitle?: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <Layer
      x={x}
      y={y}
      width={width}
      height={height}
      label={title}
      sublabel={subtitle}
      fill="var(--ch-03-subtle)"
      stroke="var(--ch-03)"
      accent="var(--ch-03)"
      icon="registry"
      locked
      active={active}
      onClick={onClick}
    />
  );
}

export function Network({
  x,
  y,
  width,
  height = 46,
  label,
  subnet,
}: {
  x: number;
  y: number;
  width: number;
  height?: number;
  label: string;
  subnet?: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx="999" fill="var(--ch-05-subtle)" />
      <WhaleFreeIcon kind="network" x={x + 18} y={y + height / 2 - 9} color="var(--ch-05)" size={18} />
      <text
        x={x + 44}
        y={y + height / 2 + 5}
        fill="var(--foreground)"
        fontSize="14.5"
        fontWeight="600"
        fontFamily="var(--font-sans)"
      >
        {label}
      </text>
      {subnet && (
        <text
          x={x + width - 18}
          y={y + height / 2 + 5}
          textAnchor="end"
          fill="var(--ch-05)"
          fontSize="14"
          fontFamily="var(--font-mono)"
        >
          {subnet}
        </text>
      )}
    </g>
  );
}

export function Volume({
  x,
  y,
  width = 190,
  height = 60,
  label,
  sublabel,
  active = false,
  onClick,
}: {
  x: number;
  y: number;
  width?: number;
  height?: number;
  label: string;
  sublabel?: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <Layer
      x={x}
      y={y}
      width={width}
      height={height}
      label={label}
      sublabel={sublabel}
      fill="var(--ch-06-subtle)"
      stroke="var(--ch-06)"
      accent="var(--ch-06)"
      icon="volume"
      active={active}
      onClick={onClick}
    />
  );
}

export function Arrow({
  d,
  x1,
  y1,
  x2,
  y2,
  label,
  active = true,
  dashed = false,
  color = 'var(--brand)',
  animatePacket = false,
}: {
  d?: string;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  label?: string;
  active?: boolean;
  dashed?: boolean;
  color?: string;
  animatePacket?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const pathD =
    d ??
    (x1 !== undefined && y1 !== undefined && x2 !== undefined && y2 !== undefined
      ? `M ${x1} ${y1} L ${x2} ${y2}`
      : '');

  const midX = x1 !== undefined && x2 !== undefined ? (x1 + x2) / 2 : 0;
  const midY = y1 !== undefined && y2 !== undefined ? (y1 + y2) / 2 : 0;
  const isVertical = x1 !== undefined && x2 !== undefined && Math.abs(x1 - x2) < 10;

  return (
    <g style={{ opacity: active ? 1 : 0.3 }} className="transition-opacity">
      <path
        d={pathD}
        fill="none"
        stroke={active ? color : 'var(--muted-foreground)'}
        strokeWidth={active ? 1.9 : 1.4}
        strokeDasharray={dashed ? '5 4' : undefined}
        markerEnd="url(#dl-arrow-head)"
      />
      {animatePacket && active && !prefersReduced && pathD && (
        <motion.circle
          r="4"
          fill={color}
          initial={{ offsetDistance: '0%' }}
          animate={{ offsetDistance: '100%' }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          style={{ offsetPath: `path("${pathD}")` }}
        />
      )}
      {label && !isVertical && (
        <>
          <rect
            x={midX - Math.max(28, label.length * 4.4 + 10)}
            y={midY - 24}
            width={Math.max(56, label.length * 8.8 + 20)}
            height={20}
            rx="10"
            fill="var(--background)"
            fillOpacity="0.92"
          />
          <text
            x={midX}
            y={midY - 10}
            textAnchor="middle"
            fill="var(--muted-foreground)"
            fontSize="14"
            fontFamily="var(--font-mono)"
            fontWeight="500"
          >
            {label}
          </text>
        </>
      )}
      {label && isVertical && (
        <text
          x={midX + 12}
          y={midY + 4}
          textAnchor="start"
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-mono)"
          fontWeight="500"
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function SvgArrowDefs() {
  return (
    <defs>
      <filter id="dl-soft-shadow" x="-8%" y="-12%" width="116%" height="132%">
        <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="#1C1917" floodOpacity="0.065" />
      </filter>
      <marker
        id="dl-arrow-head"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="5.5"
        markerHeight="5.5"
        orient="auto-start-reverse"
      >
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--brand)" />
      </marker>
    </defs>
  );
}
