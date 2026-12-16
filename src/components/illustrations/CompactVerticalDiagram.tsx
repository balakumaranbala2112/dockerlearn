import { Arrow, Lock, SvgArrowDefs, WhaleFreeIcon, type PrimitiveIconKind } from './primitives';

export interface CompactDiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  sizeLabel?: string;
  fill?: string;
  stroke?: string;
  accent?: string;
  dashed?: boolean;
  locked?: boolean;
  icon?: PrimitiveIconKind;
  arrowLabel?: string;
  active?: boolean;
  onClick?: () => void;
}

/** Vertical mobile (< 640px) SVG stack guaranteeing >= 14px rendered typography on 360px viewports. */
export function CompactVerticalDiagram({
  nodes,
  ariaLabel,
}: {
  nodes: CompactDiagramNode[];
  ariaLabel: string;
}) {
  const cardW = 312;
  const cardH = 74;
  const gap = 36;
  const height = Math.max(180, 16 + nodes.length * cardH + Math.max(0, nodes.length - 1) * gap + 16);

  return (
    <svg viewBox={`0 0 340 ${height}`} className="h-auto w-full select-none" role="img" aria-label={ariaLabel}>
      <SvgArrowDefs />
      {nodes.map((node, idx) => {
        const y = 16 + idx * (cardH + gap);
        const isLast = idx === nodes.length - 1;
        return (
          <g key={node.id}>
            <g
              role={node.onClick ? 'button' : undefined}
              tabIndex={node.onClick ? 0 : undefined}
              onClick={node.onClick}
              style={{ cursor: node.onClick ? 'pointer' : 'default' }}
            >
              <rect
                x={14}
                y={y}
                width={cardW}
                height={cardH}
                rx="12"
                fill={node.fill ?? 'var(--surface-elevated)'}
                stroke={node.active ? 'var(--brand)' : node.stroke ?? 'var(--border)'}
                strokeWidth={node.active ? 2.25 : 1.5}
                strokeDasharray={node.dashed ? '6 4' : undefined}
              />
              {node.icon && (
                <WhaleFreeIcon
                  kind={node.icon}
                  x={26}
                  y={y + cardH / 2 - 9}
                  color={node.accent ?? 'var(--brand)'}
                  size={18}
                />
              )}
              <text
                x={node.icon ? 52 : 28}
                y={y + (node.sublabel ? 31 : 42)}
                fill="var(--foreground)"
                fontSize="15"
                fontWeight="700"
                fontFamily="var(--font-sans)"
              >
                {node.label.length > 26 ? `${node.label.slice(0, 24)}...` : node.label}
              </text>
              {node.sublabel && (
                <text
                  x={node.icon ? 52 : 28}
                  y={y + 52}
                  fill="var(--muted-foreground)"
                  fontSize="14.5"
                  fontFamily="var(--font-sans)"
                >
                  {node.sublabel.length > 29 ? `${node.sublabel.slice(0, 27)}...` : node.sublabel}
                </text>
              )}
              {node.sizeLabel && (
                <text
                  x={14 + cardW - (node.locked ? 36 : 14)}
                  y={y + 31}
                  textAnchor="end"
                  fill={node.accent ?? 'var(--brand)'}
                  fontSize="14.5"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  {node.sizeLabel}
                </text>
              )}
              {node.locked && (
                <Lock x={14 + cardW - 28} y={y + 18} color={node.accent ?? 'var(--muted-foreground)'} size={15} />
              )}
            </g>

            {!isLast && (
              <>
                <Arrow
                  x1={170}
                  y1={y + cardH}
                  x2={170}
                  y2={y + cardH + gap - 4}
                  active={node.active !== false}
                  color={node.accent ?? 'var(--brand)'}
                />
                {node.arrowLabel && (
                  <text
                    x={182}
                    y={y + cardH + gap / 2 + 4}
                    fill="var(--muted-foreground)"
                    fontSize="14.5"
                    fontFamily="var(--font-mono)"
                  >
                    {node.arrowLabel}
                  </text>
                )}
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
