import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type ConnectorVariant =
  | 'solid'
  | 'dashed'
  | 'dotted'
  | 'bidirectional'
  | 'curved'
  | 'elbow';

/** Shared clean SVG marker definitions for geometric technical diagrams. */
export function DiagramDefs({ idPrefix = 'diag' }: { idPrefix?: string }) {
  return (
    <defs>
      <marker
        id={`${idPrefix}-arrow`}
        viewBox="0 0 10 10"
        refX="8.5"
        refY="5"
        markerWidth="6.5"
        markerHeight="6.5"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="context-stroke" />
      </marker>
    </defs>
  );
}

export interface RegionBoxProps {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  subtitle?: string;
  borderStyle?: 'dashed' | 'dotted' | 'solid';
  fill?: string;
  stroke?: string;
  titleColor?: string;
}

/** Crisp architectural boundary container (Client, Docker Host, Build System, Runtime, OS). */
export function RegionBox({
  x,
  y,
  width,
  height,
  title,
  subtitle,
  borderStyle = 'dashed',
  fill = 'var(--surface)',
  stroke = 'var(--border)',
  titleColor = 'var(--muted-foreground)',
}: RegionBoxProps) {
  const dash =
    borderStyle === 'dashed' ? '6 5' : borderStyle === 'dotted' ? '2 4' : undefined;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={10}
        fill={fill}
        fillOpacity={0.55}
        stroke={stroke}
        strokeWidth={1.4}
        strokeDasharray={dash}
      />
      <text
        x={x + 12}
        y={y + 18}
        fill={titleColor}
        fontFamily="var(--font-diagram)"
        fontSize={12.5}
        fontWeight={700}
        letterSpacing="0.04em"
      >
        {title.toUpperCase()}
      </text>
      {subtitle && (
        <text
          x={x + width - 12}
          y={y + 18}
          textAnchor="end"
          fill="var(--muted-foreground)"
          fontFamily="var(--font-mono)"
          fontSize={11.5}
        >
          {subtitle}
        </text>
      )}
    </g>
  );
}

export interface TechNodeProps {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  subtitle?: string;
  badge?: string;
  accent?: string;
  fill?: string;
  active?: boolean;
  dashed?: boolean;
  glyph?: 'user' | 'cli' | 'api' | 'daemon' | 'build' | 'runtime' | 'shim' | 'runc' | 'container' | 'kernel' | 'network' | 'storage' | 'lock';
  onClick?: () => void;
  ariaLabel?: string;
}

function NodeGlyph({
  glyph,
  x,
  y,
  color,
}: {
  glyph: NonNullable<TechNodeProps['glyph']>;
  x: number;
  y: number;
  color: string;
}) {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      stroke={color}
      strokeWidth={1.6}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyph === 'user' && (
        <>
          <circle cx="8" cy="5.5" r="3" />
          <path d="M2.5 14.5c1-2.8 3.2-4 5.5-4s4.5 1.2 5.5 4" />
        </>
      )}
      {glyph === 'cli' && (
        <>
          <rect x="1.5" y="2.5" width="13" height="11" rx="2" />
          <path d="M4.5 6.5L7 8.5L4.5 10.5" />
          <line x1="8.5" y1="10.5" x2="11.5" y2="10.5" />
        </>
      )}
      {glyph === 'api' && (
        <>
          <circle cx="4" cy="8" r="2" />
          <circle cx="12" cy="4.5" r="2" />
          <circle cx="12" cy="11.5" r="2" />
          <line x1="5.8" y1="7.2" x2="10.2" y2="5.2" />
          <line x1="5.8" y1="8.8" x2="10.2" y2="10.8" />
        </>
      )}
      {glyph === 'daemon' && (
        <>
          <rect x="2" y="2.5" width="12" height="4.5" rx="1.2" />
          <rect x="2" y="9" width="12" height="4.5" rx="1.2" />
          <circle cx="4.5" cy="4.75" r="0.6" fill={color} />
          <circle cx="4.5" cy="11.25" r="0.6" fill={color} />
        </>
      )}
      {glyph === 'build' && (
        <>
          <rect x="2.5" y="10" width="11" height="3.5" rx="1" />
          <rect x="2.5" y="5.8" width="11" height="3.5" rx="1" />
          <rect x="2.5" y="1.6" width="11" height="3.5" rx="1" />
        </>
      )}
      {(glyph === 'runtime' || glyph === 'shim') && (
        <>
          <rect x="2" y="2.5" width="12" height="11" rx="2" />
          <path d="M6.5 5.5L10.5 8L6.5 10.5Z" fill={color} />
        </>
      )}
      {glyph === 'runc' && (
        <>
          <rect x="4" y="4" width="8" height="8" rx="1.5" />
          <line x1="6.5" y1="1.5" x2="6.5" y2="4" />
          <line x1="9.5" y1="1.5" x2="9.5" y2="4" />
          <line x1="6.5" y1="12" x2="6.5" y2="14.5" />
          <line x1="9.5" y1="12" x2="9.5" y2="14.5" />
        </>
      )}
      {glyph === 'container' && (
        <>
          <path d="M8 2L14 5.2v5.6L8 14l-6-3.2V5.2L8 2z" />
          <path d="M2 5.2L8 8.4l6-3.2" />
          <line x1="8" y1="8.4" x2="8" y2="14" />
        </>
      )}
      {glyph === 'kernel' && (
        <>
          <rect x="2" y="3" width="12" height="10" rx="1.5" />
          <line x1="5" y1="6.5" x2="11" y2="6.5" />
          <line x1="5" y1="9.5" x2="11" y2="9.5" />
        </>
      )}
      {glyph === 'network' && (
        <>
          <circle cx="8" cy="4" r="2" />
          <circle cx="3.5" cy="12" r="2" />
          <circle cx="12.5" cy="12" r="2" />
          <line x1="7" y1="5.8" x2="4.5" y2="10.2" />
          <line x1="9" y1="5.8" x2="11.5" y2="10.2" />
        </>
      )}
      {glyph === 'storage' && (
        <>
          <ellipse cx="8" cy="4.2" rx="5.5" ry="2" />
          <path d="M2.5 4.2v7.6c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V4.2" />
          <path d="M2.5 8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2" />
        </>
      )}
      {glyph === 'lock' && (
        <>
          <rect x="3" y="7" width="10" height="6.5" rx="1.5" />
          <path d="M5.5 7V4.8a2.5 2.5 0 0 1 5 0V7" />
        </>
      )}
    </g>
  );
}

/** Crisp geometric technical component node for Architecture, Flow, and Network diagrams. */
export function TechNode({
  x,
  y,
  width,
  height,
  title,
  subtitle,
  badge,
  accent = 'var(--brand)',
  fill = 'var(--surface-elevated)',
  active = false,
  dashed = false,
  glyph,
  onClick,
  ariaLabel,
}: TechNodeProps) {
  const handleKeyDown = (e: React.KeyboardEvent<SVGGElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  const textX = glyph ? x + 36 : x + 12;

  return (
    <g
      onClick={onClick}
      onKeyDown={handleKeyDown}
      tabIndex={onClick ? 0 : undefined}
      role={onClick ? 'button' : undefined}
      aria-label={ariaLabel ?? (onClick ? `${title}${subtitle ? ` ${subtitle}` : ''}` : undefined)}
      style={{ cursor: onClick ? 'pointer' : 'default', outline: 'none' }}
    >
      {active && (
        <rect
          x={x - 3}
          y={y - 3}
          width={width + 6}
          height={height + 6}
          rx={10}
          fill="none"
          stroke={accent}
          strokeWidth={2}
          strokeOpacity={0.35}
        />
      )}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={8}
        fill={fill}
        stroke={active ? accent : `color-mix(in srgb, ${accent} 34%, var(--border))`}
        strokeWidth={active ? 2 : 1.4}
        strokeDasharray={dashed ? '5 4' : undefined}
      />

      {glyph && <NodeGlyph glyph={glyph} x={x + 12} y={y + height / 2 - 8} color={accent} />}

      <text
        x={textX}
        y={subtitle ? y + height / 2 - 2 : y + height / 2 + 4.5}
        fill="var(--foreground)"
        fontFamily="var(--font-diagram)"
        fontSize={13.5}
        fontWeight={600}
      >
        {title}
      </text>

      {subtitle && (
        <text
          x={textX}
          y={y + height / 2 + 14}
          fill="var(--muted-foreground)"
          fontFamily="var(--font-mono)"
          fontSize={11.5}
        >
          {subtitle}
        </text>
      )}

      {badge && (
        <g>
          <rect
            x={x + width - badge.length * 6.8 - 16}
            y={y - 9}
            width={badge.length * 6.8 + 12}
            height={17}
            rx={4}
            fill={accent}
          />
          <text
            x={x + width - (badge.length * 6.8 + 12) / 2 - 4}
            y={y + 3}
            textAnchor="middle"
            fill="var(--brand-foreground)"
            fontFamily="var(--font-mono)"
            fontSize={10.5}
            fontWeight={600}
          >
            {badge}
          </text>
        </g>
      )}
    </g>
  );
}

export interface TechConnectorProps {
  d: string;
  variant?: ConnectorVariant;
  color?: string;
  active?: boolean;
  animatePacket?: boolean;
  label?: string;
  labelX?: number;
  labelY?: number;
  stepNumber?: number;
  stepX?: number;
  stepY?: number;
  idPrefix?: string;
}

/** Crisp connector supporting solid, dashed, dotted, bidirectional, curved, elbow, and numbered execution badges. */
export function TechConnector({
  d,
  variant = 'solid',
  color = 'var(--muted-foreground)',
  active = false,
  animatePacket = false,
  label,
  labelX,
  labelY,
  stepNumber,
  stepX,
  stepY,
  idPrefix = 'diag',
}: TechConnectorProps) {
  const prefersReducedMotion = useReducedMotion();
  const strokeDash =
    variant === 'dashed' ? '5 4' : variant === 'dotted' ? '2 4' : undefined;
  const strokeColor = active ? 'var(--brand)' : color;

  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth={active ? 2.1 : 1.5}
        strokeDasharray={strokeDash}
        strokeLinecap="round"
        strokeLinejoin="round"
        markerEnd={`url(#${idPrefix}-arrow)`}
        markerStart={variant === 'bidirectional' ? `url(#${idPrefix}-arrow)` : undefined}
      />

      {active && animatePacket && !prefersReducedMotion && (
        <motion.circle
          r={3.5}
          fill="var(--brand)"
          style={{ offsetPath: `path("${d}")` } as React.CSSProperties}
          animate={{ offsetDistance: ['0%', '100%'] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
        />
      )}

      {label && labelX !== undefined && labelY !== undefined && (
        <g>
          <rect
            x={labelX - Math.max(44, label.length * 6.4) / 2 - 4}
            y={labelY - 10}
            width={Math.max(44, label.length * 6.4) + 8}
            height={19}
            rx={4}
            fill="var(--background)"
            fillOpacity={0.95}
          />
          <text
            x={labelX}
            y={labelY + 3.5}
            textAnchor="middle"
            fill={active ? 'var(--brand)' : 'var(--muted-foreground)'}
            fontFamily="var(--font-mono)"
            fontSize={11.5}
            fontWeight={active ? 600 : 500}
          >
            {label}
          </text>
        </g>
      )}

      {stepNumber !== undefined && stepX !== undefined && stepY !== undefined && (
        <g>
          <circle
            cx={stepX}
            cy={stepY}
            r={9.5}
            fill={active ? 'var(--brand)' : 'var(--surface-elevated)'}
            stroke={active ? 'var(--brand)' : 'var(--border)'}
            strokeWidth={1.3}
          />
          <text
            x={stepX}
            y={stepY + 3.5}
            textAnchor="middle"
            fill={active ? 'var(--brand-foreground)' : 'var(--foreground)'}
            fontFamily="var(--font-mono)"
            fontSize={11}
            fontWeight={700}
          >
            {stepNumber}
          </text>
        </g>
      )}
    </g>
  );
}
