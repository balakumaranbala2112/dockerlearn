import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  buildArrowheadPath,
  SketchBox,
  SketchEllipse,
  SketchLine,
  SketchPath,
} from './roughEngine';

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
  | 'branch'
  | 'user'
  | 'folder';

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
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      stroke={color}
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="7" width="10" height="7" rx="1.8" />
      <path d="M5.5 7V4.5a2.5 2.5 0 0 1 5 0V7" />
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
      strokeWidth="1.8"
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
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'container' && (
        <>
          <rect x="2" y="4" width="14" height="10" rx="2" />
          <path d="M6 4v10M12 4v10" strokeOpacity="0.65" />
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
          <path d="M2.5 9.2L9 12.7l6.5-3.5" />
          <path d="M2.5 12.4L9 15.8l6.5-3.4" />
        </>
      )}
      {kind === 'server' && (
        <>
          <rect x="3" y="2.5" width="12" height="5.2" rx="1.2" />
          <rect x="3" y="10" width="12" height="5.2" rx="1.2" />
          <circle cx="5.8" cy="5.1" r="0.7" fill={color} />
          <circle cx="5.8" cy="12.6" r="0.7" fill={color} />
        </>
      )}
      {kind === 'clock' && (
        <>
          <circle cx="9" cy="9" r="6.5" />
          <path d="M9 5.5V9l2.4 1.6" />
        </>
      )}
      {kind === 'branch' && (
        <>
          <circle cx="5.5" cy="4.5" r="1.8" />
          <circle cx="5.5" cy="13.5" r="1.8" />
          <circle cx="13" cy="6.5" r="1.8" />
          <path d="M5.5 6.3v5.4M5.5 9.5c3 0 7.5-0.2 7.5-1.2" />
        </>
      )}
      {kind === 'user' && (
        <>
          <circle cx="9" cy="5.5" r="3" />
          <path d="M3.2 15.5c.8-3 2.8-4.5 5.8-4.5s5 1.5 5.8 4.5" />
        </>
      )}
      {kind === 'folder' && (
        <path d="M2.5 5a1.5 1.5 0 0 1 1.5-1.5h3.2l1.6 1.8H14A1.5 1.5 0 0 1 15.5 6.8v6.7A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5z" />
      )}
    </g>
  );
}

/**
 * Excalidraw-style dashed rounded region with handwritten corner title.
 */
export function GroupRegion({
  x,
  y,
  width,
  height,
  title,
  subtitle,
  stroke = 'var(--muted-foreground)',
  fill = 'none',
  fillOpacity = 0.45,
  titleColor = 'var(--foreground)',
  dashed = true,
  radius = 16,
  children,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  title?: string;
  subtitle?: string;
  stroke?: string;
  fill?: string;
  fillOpacity?: number;
  titleColor?: string;
  dashed?: boolean;
  radius?: number;
  children?: React.ReactNode;
}) {
  return (
    <g>
      <SketchBox
        x={x}
        y={y}
        width={width}
        height={height}
        radius={radius}
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeWidth={2.2}
        dashed={dashed}
        dashArray="8 6"
      />
      {title && (
        <text
          x={x + 16}
          y={y + 24}
          fill={titleColor}
          fontSize="16.5"
          fontWeight="700"
          fontFamily="var(--font-diagram)"
        >
          {title}
        </text>
      )}
      {subtitle && (
        <text
          x={x + width - 16}
          y={y + 23}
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
    d = `M ${x + tab} ${y} L ${x} ${y} L ${x} ${y + length} L ${x + tab} ${y + length}`;
    labelX = x - 12;
    labelY = y + length / 2;
    anchor = 'end';
  } else if (orientation === 'right') {
    d = `M ${x - tab} ${y} L ${x} ${y} L ${x} ${y + length} L ${x - tab} ${y + length}`;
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
    labelY = y + 24;
    anchor = 'middle';
  }

  return (
    <g>
      <SketchPath
        d={d}
        stroke={color}
        strokeWidth={1.6}
        strokeOpacity={0.78}
        disableMultiStroke
      />
      {label && (
        <text
          x={labelX}
          y={sublabel ? labelY - 4 : labelY + 5}
          textAnchor={anchor}
          fill="var(--foreground)"
          fontSize="16"
          fontWeight="700"
          fontFamily="var(--font-diagram)"
        >
          {label}
        </text>
      )}
      {sublabel && (
        <text
          x={labelX}
          y={labelY + 15}
          textAnchor={anchor}
          fill="var(--muted-foreground)"
          fontSize="14.5"
          fontFamily="var(--font-diagram)"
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
  const verticalUp = isVertical && toY < fromY;
  const textX = isVertical ? toX : align === 'right' ? toX - 10 : toX + 10;
  const titleY = verticalUp
    ? subtitle
      ? toY - 26
      : toY - 12
    : isVertical
    ? toY + 19
    : subtitle
    ? toY - 2
    : toY + 5;
  const subY = verticalUp ? toY - 8 : isVertical ? toY + 38 : toY + 17;

  return (
    <g>
      <SketchLine
        x1={fromX}
        y1={fromY}
        x2={toX}
        y2={toY}
        stroke={color}
        strokeWidth={1.5}
        strokeOpacity={0.75}
        dashed
        dashArray="5 4"
      />
      <SketchEllipse cx={fromX} cy={fromY} width={7} height={7} fill={color} stroke={color} strokeWidth={1.5} />
      <text
        x={textX}
        y={titleY}
        textAnchor={anchor}
        fill="var(--foreground)"
        fontSize="15.5"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={textX}
          y={subY}
          textAnchor={anchor}
          fill="var(--muted-foreground)"
          fontSize="14.5"
          fontFamily="var(--font-diagram)"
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
  stroke = 'var(--foreground)',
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
  const textLeft = icon ? x + 52 : x + 16;
  const centerY = y + height / 2;
  const activeStroke = active ? 'var(--brand)' : stroke === 'var(--border)' ? 'var(--foreground)' : stroke;
  const isMonoSublabel = Boolean(
    sublabel && (/^[/.$~:]|^(docker|RUN|COPY|FROM|CMD|ENTRYPOINT|ENV|WORKDIR|HTTP|PID)/.test(sublabel))
  );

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
      <SketchBox
        x={x}
        y={y}
        width={width}
        height={height}
        radius={14}
        fill={fill}
        stroke={activeStroke}
        strokeWidth={active ? 2.6 : 1.9}
        dashed={dashed}
        dashArray="7 5"
      />

      {icon && (
        <WhaleFreeIcon kind={icon} x={x + 18} y={centerY - 9} color={accent} size={19} />
      )}

      <text
        x={textLeft}
        y={sublabel ? centerY - 3 : centerY + 6}
        fill="var(--foreground)"
        fontSize="16"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        {label}
      </text>

      {sublabel && (
        <text
          x={textLeft}
          y={centerY + 18}
          fill="var(--muted-foreground)"
          fontSize={isMonoSublabel ? '13.5' : '14.5'}
          fontFamily={isMonoSublabel ? 'var(--font-mono)' : 'var(--font-diagram)'}
        >
          {sublabel}
        </text>
      )}

      {sizeLabel && (
        <text
          x={x + width - (locked ? 38 : 16)}
          y={sublabel ? centerY - 3 : centerY + 5}
          textAnchor="end"
          fill={accent}
          fontSize="13.5"
          fontWeight="600"
          fontFamily="var(--font-mono)"
        >
          {sizeLabel}
        </text>
      )}

      {locked && <Lock x={x + width - 29} y={centerY - 8} color={accent} size={16} />}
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
          fontSize="17"
          fontWeight="700"
          fontFamily="var(--font-diagram)"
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
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      {/* Container shell (Excalidraw rough solid body) */}
      <SketchBox
        x={x}
        y={y + 18}
        width={width}
        height={height - 18}
        radius={14}
        fill="var(--surface-elevated)"
        stroke={active ? 'var(--brand)' : 'var(--foreground)'}
        strokeWidth={active ? 2.6 : 2}
      />
      {/* Thin dashed writable lid on top */}
      <SketchBox
        x={x + 10}
        y={y}
        width={width - 20}
        height={24}
        radius={8}
        fill="var(--brand-subtle)"
        stroke="var(--brand)"
        strokeWidth={1.8}
        dashed
        dashArray="6 4"
      />
      <text
        x={x + width / 2}
        y={y + 16}
        textAnchor="middle"
        fill="var(--brand)"
        fontSize="13.5"
        fontWeight="600"
        fontFamily="var(--font-mono)"
      >
        {writableLabel}
      </text>
      <text
        x={x + width / 2}
        y={y + 52}
        textAnchor="middle"
        fill="var(--foreground)"
        fontSize="16.5"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={x + width / 2}
          y={y + 73}
          textAnchor="middle"
          fill="var(--muted-foreground)"
          fontSize="14.5"
          fontFamily="var(--font-diagram)"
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
    <GroupRegion
      x={x}
      y={y}
      width={width}
      height={height}
      title={title}
      subtitle={subtitle}
      stroke="var(--muted-foreground)"
      fill="var(--surface)"
      fillOpacity={0.42}
      dashed
      radius={18}
    >
      {children}
    </GroupRegion>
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
  const cx = x + width / 2;
  const cy = y + height / 2;
  const cloudPath = [
    `M ${x + width * 0.24} ${y + height * 0.78}`,
    `C ${x + width * 0.04} ${y + height * 0.78}, ${x + width * 0.04} ${y + height * 0.4}, ${x + width * 0.24} ${y + height * 0.36}`,
    `C ${x + width * 0.3} ${y + height * 0.1}, ${x + width * 0.65} ${y + height * 0.08}, ${x + width * 0.74} ${y + height * 0.32}`,
    `C ${x + width * 0.95} ${y + height * 0.34}, ${x + width * 0.96} ${y + height * 0.78}, ${x + width * 0.76} ${y + height * 0.78}`,
    'Z',
  ].join(' ');

  return (
    <g>
      <SketchPath
        d={cloudPath}
        fill="var(--ch-09-subtle)"
        stroke="var(--ch-09)"
        strokeWidth={2}
      />
      <text
        x={cx}
        y={subtitle ? cy - 2 : cy + 5}
        textAnchor="middle"
        fill="var(--foreground)"
        fontSize="16"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={cx}
          y={cy + 18}
          textAnchor="middle"
          fill="var(--muted-foreground)"
          fontSize="14"
          fontFamily="var(--font-diagram)"
        >
          {subtitle}
        </text>
      )}
    </g>
  );
}

/**
 * Excalidraw-style cylindrical drum for Registries, Databases, and Volumes.
 */
export function CylinderNode({
  x,
  y,
  width = 190,
  height = 70,
  title,
  subtitle,
  fill = 'var(--ch-06-subtle)',
  stroke = 'var(--ch-06)',
  accent = 'var(--ch-06)',
  locked = false,
  active = false,
  onClick,
}: {
  x: number;
  y: number;
  width?: number;
  height?: number;
  title: string;
  subtitle?: string;
  fill?: string;
  stroke?: string;
  accent?: string;
  locked?: boolean;
  active?: boolean;
  onClick?: () => void;
}) {
  const capH = 16;
  const cx = x + width / 2;
  const bodyD = `M ${x} ${y + capH / 2} L ${x} ${y + height - capH / 2} Q ${cx} ${y + height + 6} ${x + width} ${y + height - capH / 2} L ${x + width} ${y + capH / 2}`;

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
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <SketchPath
        d={`${bodyD} Z`}
        fill={fill}
        stroke={active ? 'var(--brand)' : stroke}
        strokeWidth={active ? 2.5 : 1.9}
      />
      <SketchEllipse
        cx={cx}
        cy={y + capH / 2 + 1}
        width={width}
        height={capH}
        fill={fill}
        stroke={active ? 'var(--brand)' : stroke}
        strokeWidth={active ? 2.5 : 1.9}
      />
      <text
        x={cx - (locked ? 8 : 0)}
        y={y + height * 0.56}
        textAnchor="middle"
        fill="var(--foreground)"
        fontSize="16"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        {title}
      </text>
      {subtitle && (
        <text
          x={cx - (locked ? 8 : 0)}
          y={y + height * 0.8}
          textAnchor="middle"
          fill="var(--muted-foreground)"
          fontSize="13.5"
          fontFamily="var(--font-mono)"
        >
          {subtitle}
        </text>
      )}
      {locked && <Lock x={x + width - 26} y={y + height * 0.45} color={accent} size={15} />}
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
    <CylinderNode
      x={x}
      y={y}
      width={width}
      height={height}
      title={title}
      subtitle={subtitle}
      fill="var(--ch-03-subtle)"
      stroke="var(--ch-03)"
      accent="var(--ch-03)"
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
      <SketchBox
        x={x}
        y={y}
        width={width}
        height={height}
        radius={16}
        fill="var(--ch-05-subtle)"
        stroke="var(--ch-05)"
        strokeWidth={2}
      />
      <WhaleFreeIcon kind="network" x={x + 16} y={y + height / 2 - 9} color="var(--ch-05)" size={18} />
      <text
        x={x + 42}
        y={y + height / 2 + 5}
        fill="var(--foreground)"
        fontSize="16"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        {label}
      </text>
      {subnet && (
        <text
          x={x + width - 16}
          y={y + height / 2 + 5}
          textAnchor="end"
          fill="var(--ch-05)"
          fontSize="13.5"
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
  height = 68,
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
    <CylinderNode
      x={x}
      y={y}
      width={width}
      height={height}
      title={label}
      subtitle={sublabel}
      fill="var(--ch-06-subtle)"
      stroke="var(--ch-06)"
      accent="var(--ch-06)"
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
  bidirectional = false,
  curveOffset = 0,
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
  bidirectional?: boolean;
  curveOffset?: number;
}) {
  const prefersReduced = useReducedMotion();
  const hasEndpoints = x1 !== undefined && y1 !== undefined && x2 !== undefined && y2 !== undefined;
  const mx = hasEndpoints ? (x1 + x2) / 2 : 0;
  const my = hasEndpoints ? (y1 + y2) / 2 : 0;

  let pathD = d ?? '';
  let headFromX = x1 ?? 0;
  let headFromY = y1 ?? 0;
  const headToX = x2 ?? 0;
  const headToY = y2 ?? 0;
  let apexX = mx;
  let apexY = my;

  if (!d && hasEndpoints) {
    if (curveOffset !== 0) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const cx = mx + nx * curveOffset;
      const cy = my + ny * curveOffset;
      pathD = `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
      headFromX = cx;
      headFromY = cy;
      apexX = 0.5 * mx + 0.5 * cx;
      apexY = 0.5 * my + 0.5 * cy;
    } else {
      pathD = `M ${x1} ${y1} L ${x2} ${y2}`;
    }
  }

  const endHeadPath = hasEndpoints
    ? buildArrowheadPath(headFromX, headFromY, headToX, headToY, 10)
    : '';
  const bidiFromX = curveOffset !== 0 ? headFromX : x2!;
  const bidiFromY = curveOffset !== 0 ? headFromY : y2!;
  const startHeadPath =
    bidirectional && hasEndpoints
      ? buildArrowheadPath(bidiFromX, bidiFromY, x1!, y1!, 10)
      : '';

  const strokeColor = active ? color : 'var(--muted-foreground)';
  const isVertical = hasEndpoints && Math.abs(x1 - x2) < 12;

  return (
    <g style={{ opacity: active ? 1 : 0.35 }} className="transition-opacity">
      <SketchPath
        d={pathD}
        stroke={strokeColor}
        strokeWidth={active ? 2 : 1.5}
        dashed={dashed}
        dashArray="6 5"
        disableMultiStroke
      />
      {endHeadPath && (
        <SketchPath
          d={endHeadPath}
          stroke={strokeColor}
          strokeWidth={active ? 2 : 1.5}
          disableMultiStroke
          roughness={0.85}
        />
      )}
      {startHeadPath && (
        <SketchPath
          d={startHeadPath}
          stroke={strokeColor}
          strokeWidth={active ? 2 : 1.5}
          disableMultiStroke
          roughness={0.85}
        />
      )}
      {!hasEndpoints && d && (
        <path d={d} fill="none" stroke="transparent" strokeWidth={1} markerEnd="url(#dl-arrow-head)" />
      )}
      {animatePacket && active && !prefersReduced && pathD && (
        <motion.circle
          r="4.2"
          fill={color}
          initial={{ offsetDistance: '0%' }}
          animate={{ offsetDistance: '100%' }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          style={{ offsetPath: `path("${pathD}")` }}
        />
      )}
      {label && !isVertical && (
        <text
          x={apexX}
          y={apexY >= my + 12 ? apexY + 18 : apexY - 9}
          textAnchor="middle"
          fill="var(--foreground)"
          fontSize="14.5"
          fontFamily="var(--font-diagram)"
          fontWeight="700"
        >
          {label}
        </text>
      )}
      {label && isVertical && (
        <text
          x={apexX + 12}
          y={apexY + 4}
          textAnchor="start"
          fill="var(--foreground)"
          fontSize="14.5"
          fontFamily="var(--font-diagram)"
          fontWeight="700"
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
      <marker
        id="dl-arrow-head"
        viewBox="0 0 10 10"
        refX="8"
        refY="5"
        markerWidth="5.5"
        markerHeight="5.5"
        orient="auto-start-reverse"
      >
        <path
          d="M 1 1.5 L 8.5 5 L 1 8.5"
          fill="none"
          stroke="var(--brand)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </marker>
    </defs>
  );
}
