import { Arrow, Lock, SvgArrowDefs, WhaleFreeIcon, type PrimitiveIconKind } from './primitives';
import { SketchBox } from './roughEngine';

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
  hideNextArrow?: boolean;
  active?: boolean;
  onClick?: () => void;
}

/**
 * Vertical mobile (< 640px) Excalidraw-style SVG stack guaranteeing >= 14px
 * rendered typography and zero horizontal scrolling on narrow viewports.
 */
export function CompactVerticalDiagram({
  nodes,
  ariaLabel,
  hideArrows = false,
}: {
  nodes: CompactDiagramNode[];
  ariaLabel: string;
  hideArrows?: boolean;
}) {
  const cardW = 312;
  const cardH = 74;
  const gap = 38;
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
              onKeyDown={
                node.onClick
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        node.onClick?.();
                      }
                    }
                  : undefined
              }
              style={{ cursor: node.onClick ? 'pointer' : 'default' }}
            >
              <SketchBox
                x={14}
                y={y}
                width={cardW}
                height={cardH}
                radius={14}
                fill={node.fill ?? 'var(--surface-elevated)'}
                stroke={node.active ? 'var(--brand)' : node.stroke ?? 'var(--foreground)'}
                strokeWidth={node.active ? 2.5 : 1.9}
                dashed={node.dashed}
                dashArray="7 5"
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
                fontSize="16"
                fontWeight="700"
                fontFamily="var(--font-diagram)"
              >
                {node.label.length > 27 ? `${node.label.slice(0, 25)}...` : node.label}
              </text>
              {node.sublabel && (
                <text
                  x={node.icon ? 52 : 28}
                  y={y + 52}
                  fill="var(--muted-foreground)"
                  fontSize="14.5"
                  fontFamily="var(--font-diagram)"
                >
                  {node.sublabel.length > 31 ? `${node.sublabel.slice(0, 29)}...` : node.sublabel}
                </text>
              )}
              {node.sizeLabel && (
                <text
                  x={14 + cardW - (node.locked ? 36 : 14)}
                  y={y + 31}
                  textAnchor="end"
                  fill={node.accent ?? 'var(--brand)'}
                  fontSize="14"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  {node.sizeLabel}
                </text>
              )}
              {node.locked && (
                <Lock
                  x={14 + cardW - 28}
                  y={y + cardH / 2 - 8}
                  color={node.accent ?? 'var(--brand)'}
                  size={15}
                />
              )}
            </g>

            {!isLast && !hideArrows && !node.hideNextArrow && (
              <Arrow
                x1={170}
                y1={y + cardH + 2}
                x2={170}
                y2={y + cardH + gap - 4}
                label={node.arrowLabel}
                active
                color={node.accent ?? 'var(--brand)'}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
