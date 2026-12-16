import { useEffect, useMemo, useState } from 'react';
import type {
  ArchNode,
  ArchNodeCategory,
  FlowDiagramDefinition,
} from '@/components/diagrams/engine/types';
import { CATEGORY_TONES } from './categoryStyles';
import {
  Arrow,
  Bracket,
  Label,
  Lock,
  SvgArrowDefs,
  WhaleFreeIcon,
  type PrimitiveIconKind,
} from './primitives';
import { StepControls } from './StepControls';
import { FloatingNodeCallout, type HotspotDetails } from './FloatingNodeCallout';
import { useIsCompactDiagram } from './useIllustrationLayout';

const CATEGORY_ICON: Record<ArchNodeCategory, PrimitiveIconKind> = {
  client: 'terminal',
  daemon: 'server',
  runtime: 'cpu',
  kernel: 'cpu',
  hardware: 'host',
  os: 'host',
  app: 'container',
  registry: 'registry',
  problem: 'branch',
  solution: 'layers',
  network: 'network',
  storage: 'volume',
  security: 'shield',
  compose: 'package',
};

function wrapLines(text: string, maxChars: number, maxLines = 2): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) lines.length = maxLines;

  const lastIdx = lines.length - 1;
  if (words.join(' ').length > lines.join(' ').length + 2) {
    lines[lastIdx] = `${lines[lastIdx].slice(0, Math.max(0, maxChars - 3))}...`;
  }
  return lines;
}

function toHotspotDetails(node: ArchNode): HotspotDetails {
  return {
    title: node.data.label,
    subtitle: node.data.sublabel ?? node.data.layerTag,
    description: node.data.description,
    details: node.data.details,
    cliCommand: node.data.cliCommand,
  };
}

export function IllustratedSpecCanvas({
  definition,
}: {
  definition: FlowDiagramDefinition;
}) {
  const isCompact = useIsCompactDiagram();
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const steps = definition.steps;
  const activeStep = steps[stepIndex] ?? steps[0];

  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
    setSelectedNodeId(null);
  }, [definition.id]);

  useEffect(() => {
    if (!isPlaying || steps.length <= 1) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev + 1 >= steps.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isPlaying, steps.length]);

  const nodeById = useMemo(
    () => new Map(definition.nodes.map((n) => [n.id, n])),
    [definition.nodes]
  );

  const selectedHotspot = useMemo(() => {
    if (!selectedNodeId) return null;
    const found = nodeById.get(selectedNodeId);
    return found ? toHotspotDetails(found) : null;
  }, [nodeById, selectedNodeId]);

  const activeNodeSet = new Set(activeStep?.activeNodeIds ?? []);
  const activeEdgeSet = new Set(activeStep?.activeEdgeIds ?? []);

  const isActive = (id: string) =>
    activeStep?.focusedNodeId === id || activeNodeSet.has(id) || selectedNodeId === id;
  const isDimmed = (id: string) =>
    activeNodeSet.size > 0 && !activeNodeSet.has(id) && selectedNodeId !== id;

  const toggleNode = (id: string) => setSelectedNodeId((prev) => (prev === id ? null : id));

  // 1. Mobile Compact View (< 640px): Soft borderless vertical layers with >=14px text
  const renderMobileStack = () => {
    const raw = definition.nodes;
    const cardW = 312;
    const cardH = 76;
    const gap = 36;
    const totalH = Math.max(200, 16 + raw.length * cardH + Math.max(0, raw.length - 1) * gap + 16);

    return (
      <svg viewBox={`0 0 340 ${totalH}`} className="h-auto w-full select-none" role="img" aria-label={definition.title}>
        <SvgArrowDefs />
        {raw.map((node, idx) => {
          const tone = CATEGORY_TONES[node.data.category];
          const y = 16 + idx * (cardH + gap);
          const highlighted = isActive(node.id);
          const dimmed = isDimmed(node.id);
          const titleLines = wrapLines(node.data.label, 25, 1)[0];
          const subLine = node.data.sublabel ? wrapLines(node.data.sublabel, 28, 1)[0] : node.data.layerTag;

          return (
            <g key={node.id}>
              <g
                role="button"
                tabIndex={0}
                onClick={() => toggleNode(node.id)}
                style={{ cursor: 'pointer', opacity: dimmed ? 0.45 : 1 }}
              >
                <rect
                  x={14}
                  y={y}
                  width={cardW}
                  height={cardH}
                  rx="16"
                  fill={tone.fill}
                  filter="url(#dl-soft-shadow)"
                  stroke={highlighted ? 'var(--brand)' : tone.dashed ? tone.stroke : 'none'}
                  strokeWidth={highlighted ? 2 : tone.dashed ? 1.5 : 0}
                  strokeDasharray={tone.dashed ? '6 4' : undefined}
                />
                <circle cx={42} cy={y + cardH / 2} r="16" fill="var(--background)" fillOpacity="0.75" />
                <WhaleFreeIcon kind={CATEGORY_ICON[node.data.category]} x={33} y={y + cardH / 2 - 9} color={tone.accent} size={18} />
                <text x={70} y={y + 32} fill="var(--foreground)" fontSize="15" fontWeight="700" fontFamily="var(--font-sans)">
                  {titleLines}
                </text>
                <text x={70} y={y + 54} fill="var(--muted-foreground)" fontSize="14" fontFamily="var(--font-sans)">
                  {subLine}
                </text>
                {tone.locked && <Lock x={cardW - 14} y={y + 14} color={tone.accent} size={15} />}
              </g>
              {idx < raw.length - 1 && (
                <Arrow x1={170} y1={y + cardH} x2={170} y2={y + cardH + gap - 4} active={!dimmed} color="var(--brand)" />
              )}
            </g>
          );
        })}
      </svg>
    );
  };

  // 2. Layered-Stack Metaphor: Wide horizontal slabs stacked vertically with outside brackets + leader lines
  const renderLayeredStack = () => {
    const raw = definition.nodes;
    const slabW = 460;
    const slabH = 58;
    const gap = 14;
    const startX = 160;
    const startY = 26;
    const stackH = raw.length * slabH + Math.max(0, raw.length - 1) * gap;
    const viewH = Math.max(240, startY + stackH + 34);

    return (
      <svg viewBox={`0 0 860 ${viewH}`} className="h-auto w-full select-none" role="img" aria-label={definition.title}>
        <SvgArrowDefs />
        <Bracket
          x={startX - 18}
          y={startY + 4}
          length={Math.max(40, stackH - 8)}
          orientation="left"
          color="var(--muted-foreground)"
          label="Architecture"
          sublabel="Top to bottom"
        />

        {raw.map((node, idx) => {
          const tone = CATEGORY_TONES[node.data.category];
          const y = startY + idx * (slabH + gap);
          const highlighted = isActive(node.id);
          const dimmed = isDimmed(node.id);
          const title = wrapLines(node.data.label, 38, 1)[0];
          const outsideSub = node.data.sublabel
            ? wrapLines(node.data.sublabel, 24, 1)[0]
            : node.data.layerTag;

          return (
            <g key={node.id}>
              <g
                role="button"
                tabIndex={0}
                onClick={() => toggleNode(node.id)}
                style={{ cursor: 'pointer', opacity: dimmed ? 0.45 : 1 }}
              >
                <rect
                  x={startX}
                  y={y}
                  width={slabW}
                  height={slabH}
                  rx="14"
                  fill={tone.fill}
                  filter="url(#dl-soft-shadow)"
                  stroke={highlighted ? 'var(--brand)' : tone.dashed ? tone.stroke : 'none'}
                  strokeWidth={highlighted ? 2 : tone.dashed ? 1.5 : 0}
                  strokeDasharray={tone.dashed ? '6 4' : undefined}
                />
                <circle cx={startX + 28} cy={y + slabH / 2} r="16" fill="var(--background)" fillOpacity="0.72" />
                <WhaleFreeIcon kind={CATEGORY_ICON[node.data.category]} x={startX + 19} y={y + slabH / 2 - 9} color={tone.accent} size={18} />
                <text x={startX + 56} y={y + slabH / 2 + 5} fill="var(--foreground)" fontSize="15" fontWeight="700" fontFamily="var(--font-sans)">
                  {title}
                </text>
                {tone.locked && <Lock x={startX + slabW - 30} y={y + slabH / 2 - 8} color={tone.accent} size={16} />}
              </g>

              {/* External right leader annotation */}
              <Label
                fromX={startX + slabW + 4}
                fromY={y + slabH / 2}
                toX={startX + slabW + 38}
                toY={y + slabH / 2}
                title={node.data.layerTag}
                subtitle={outsideSub !== node.data.layerTag ? outsideSub : undefined}
                color={highlighted ? 'var(--brand)' : tone.accent}
              />
            </g>
          );
        })}
      </svg>
    );
  };

  // 3. Timeline Metaphor: Horizontal spine + milestone discs + floating labels (ZERO boxes)
  const renderTimeline = () => {
    const raw = definition.nodes;
    const count = Math.max(raw.length, 1);
    const startX = 110;
    const endX = 750;
    const stepX = count > 1 ? (endX - startX) / (count - 1) : 0;
    const axisY = 104;

    return (
      <svg viewBox="0 0 860 225" className="h-auto w-full select-none" role="img" aria-label={definition.title}>
        <SvgArrowDefs />
        {/* Horizontal axis track */}
        <line
          x1={startX}
          y1={axisY}
          x2={endX}
          y2={axisY}
          stroke="var(--border)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {raw.map((node, idx) => {
          const cx = count === 1 ? 430 : startX + idx * stepX;
          const tone = CATEGORY_TONES[node.data.category];
          const highlighted = isActive(node.id);
          const dimmed = isDimmed(node.id);
          const parts = node.data.label.split('·');
          const topBadge = parts.length > 1 ? parts[0].trim() : node.data.layerTag;
          const mainTitle = parts.length > 1 ? parts.slice(1).join('·').trim() : node.data.label;
          const titleLines = wrapLines(mainTitle, 18, 2);

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              onClick={() => toggleNode(node.id)}
              style={{ cursor: 'pointer', opacity: dimmed ? 0.45 : 1 }}
            >
              {/* Soft milestone pill above */}
              <text
                x={cx}
                y={46}
                textAnchor="middle"
                fill={highlighted ? 'var(--brand)' : tone.accent}
                fontSize="14.5"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {topBadge}
              </text>

              {/* Milestone Disc */}
              <circle
                cx={cx}
                cy={axisY}
                r={highlighted ? 25 : 22}
                fill={tone.fill}
                filter="url(#dl-soft-shadow)"
                stroke={highlighted ? 'var(--brand)' : 'none'}
                strokeWidth={highlighted ? 2.5 : 0}
              />
              <WhaleFreeIcon
                kind={CATEGORY_ICON[node.data.category]}
                x={cx - 9}
                y={axisY - 9}
                color={tone.accent}
                size={18}
              />

              {/* Floating Title & Sublabel Below (no box) */}
              {titleLines.map((line, li) => (
                <text
                  key={`${node.id}-tl-${li}`}
                  x={cx}
                  y={154 + li * 19}
                  textAnchor="middle"
                  fill="var(--foreground)"
                  fontSize="14.5"
                  fontWeight="700"
                  fontFamily="var(--font-sans)"
                >
                  {line}
                </text>
              ))}
              {node.data.sublabel && (
                <text
                  x={cx}
                  y={154 + titleLines.length * 19 + 4}
                  textAnchor="middle"
                  fill="var(--muted-foreground)"
                  fontSize="14"
                  fontFamily="var(--font-sans)"
                >
                  {wrapLines(node.data.sublabel, 20, 1)[0]}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    );
  };

  // 4. Split-Compare Metaphor: Two open tonal zones with center VS badge + outer brackets
  const renderSplitCompare = () => {
    const leftNodes = definition.nodes.filter((n) => n.data.lane === 'left');
    const rightNodes = definition.nodes.filter((n) => n.data.lane !== 'left');
    const maxRows = Math.max(leftNodes.length, rightNodes.length, 1);
    const slabW = 310;
    const slabH = 74;
    const gapY = 18;
    const startY = 58;
    const colH = maxRows * slabH + Math.max(0, maxRows - 1) * gapY;
    const viewH = Math.max(220, startY + colH + 34);

    const renderLane = (nodes: ArchNode[], x: number, isLeft: boolean) =>
      nodes.map((node, i) => {
        const y = startY + i * (slabH + gapY);
        const tone = CATEGORY_TONES[node.data.category];
        const highlighted = isActive(node.id);
        const dimmed = isDimmed(node.id);
        const lines = wrapLines(node.data.label, 24, 2);

        return (
          <g
            key={node.id}
            role="button"
            tabIndex={0}
            onClick={() => toggleNode(node.id)}
            style={{ cursor: 'pointer', opacity: dimmed ? 0.45 : 1 }}
          >
            <rect
              x={x}
              y={y}
              width={slabW}
              height={slabH}
              rx="16"
              fill={tone.fill}
              filter="url(#dl-soft-shadow)"
              stroke={highlighted ? 'var(--brand)' : 'none'}
              strokeWidth={highlighted ? 2 : 0}
            />
            <circle cx={x + 28} cy={y + slabH / 2} r="16" fill="var(--background)" fillOpacity="0.72" />
            <WhaleFreeIcon
              kind={CATEGORY_ICON[node.data.category]}
              x={x + 19}
              y={y + slabH / 2 - 9}
              color={isLeft ? 'var(--danger)' : 'var(--success)'}
              size={18}
            />
            {lines.map((line, li) => (
              <text
                key={`${node.id}-sp-${li}`}
                x={x + 56}
                y={y + (lines.length === 1 ? 42 : 31 + li * 19)}
                fill="var(--foreground)"
                fontSize="14.5"
                fontWeight="700"
                fontFamily="var(--font-sans)"
              >
                {line}
              </text>
            ))}
          </g>
        );
      });

    return (
      <svg viewBox={`0 0 860 ${viewH}`} className="h-auto w-full select-none" role="img" aria-label={definition.title}>
        <SvgArrowDefs />
        <text x="64" y="34" fill="var(--danger)" fontSize="14.5" fontWeight="700" fontFamily="var(--font-mono)">
          Legacy / Issue
        </text>
        <Bracket x={46} y={startY + 4} length={Math.max(40, colH - 8)} orientation="left" color="var(--danger)" />

        <text x="486" y="34" fill="var(--success)" fontSize="14.5" fontWeight="700" fontFamily="var(--font-mono)">
          Docker Pattern
        </text>
        <Bracket x={814} y={startY + 4} length={Math.max(40, colH - 8)} orientation="right" color="var(--success)" />

        {/* Subtle VS emblem in center whitespace */}
        <circle cx={430} cy={startY + colH / 2} r="20" fill="var(--surface)" />
        <text x={430} y={startY + colH / 2 + 5} textAnchor="middle" fill="var(--muted-foreground)" fontSize="14" fontWeight="700" fontFamily="var(--font-mono)">
          vs
        </text>

        {renderLane(leftNodes, 64, true)}
        {renderLane(rightNodes, 486, false)}
      </svg>
    );
  };

  // 5. Horizontal Flow (left-to-right / cycle / grid): Borderless elevated pills with generous arrow channels
  const renderHorizontalFlow = () => {
    const rawNodes = definition.nodes;
    const count = rawNodes.length;
    const perRow = count <= 3 ? Math.max(count, 1) : count <= 6 ? 3 : 4;
    const gapX = perRow === 4 ? 44 : 68;
    const cardW = perRow === 1 ? 340 : perRow === 2 ? 320 : perRow === 3 ? 236 : 178;
    const cardH = 92;
    const rowGap = 62;
    const totalW = perRow * cardW + (perRow - 1) * gapX;
    const viewW = Math.max(880, totalW + 48);
    const offsetX = Math.round((viewW - totalW) / 2);
    const startY = 34;
    const rows = Math.ceil(count / perRow);
    const viewH = startY + rows * (cardH + rowGap) + 8;

    const coords = new Map<string, { x: number; y: number; w: number; h: number }>();
    rawNodes.forEach((n, idx) => {
      const row = Math.floor(idx / perRow);
      const col = idx % perRow;
      coords.set(n.id, {
        x: offsetX + col * (cardW + gapX),
        y: startY + row * (cardH + rowGap),
        w: cardW,
        h: cardH,
      });
    });

    return (
      <svg viewBox={`0 0 ${viewW} ${viewH}`} className="h-auto w-full select-none" role="img" aria-label={definition.title}>
        <SvgArrowDefs />

        {definition.edges.map((edge) => {
          const src = coords.get(edge.source);
          const tgt = coords.get(edge.target);
          if (!src || !tgt) return null;
          const active = activeEdgeSet.size === 0 || activeEdgeSet.has(edge.id);

          let pathD = '';
          if (Math.abs(src.y - tgt.y) < 12 && tgt.x > src.x) {
            pathD = `M ${src.x + src.w} ${src.y + src.h / 2} L ${tgt.x - 5} ${tgt.y + tgt.h / 2}`;
          } else {
            const x1 = src.x + src.w / 2;
            const y1 = src.y + src.h;
            const x2 = tgt.x + tgt.w / 2;
            const y2 = tgt.y - 5;
            const midY = (y1 + y2) / 2;
            pathD = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
          }

          return (
            <Arrow
              key={edge.id}
              d={pathD}
              x1={src.x + src.w}
              y1={src.y + src.h / 2}
              x2={tgt.x - 5}
              y2={tgt.y + tgt.h / 2}
              label={Math.abs(src.y - tgt.y) < 12 ? edge.label : undefined}
              active={active}
              animatePacket={isPlaying || activeEdgeSet.has(edge.id)}
              color="var(--brand)"
            />
          );
        })}

        {rawNodes.map((node) => {
          const box = coords.get(node.id)!;
          const tone = CATEGORY_TONES[node.data.category];
          const highlighted = isActive(node.id);
          const dimmed = isDimmed(node.id);
          const lines = wrapLines(node.data.label, box.w > 240 ? 25 : box.w > 200 ? 19 : 14, 2);

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${node.data.label}. Click for details.`}
              onClick={() => toggleNode(node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggleNode(node.id);
                }
              }}
              style={{ cursor: 'pointer', opacity: dimmed ? 0.45 : 1 }}
              className="transition-opacity focus:outline-none"
            >
              <rect
                x={box.x}
                y={box.y}
                width={box.w}
                height={box.h}
                rx="16"
                fill={tone.fill}
                filter="url(#dl-soft-shadow)"
                stroke={highlighted ? 'var(--brand)' : tone.dashed ? tone.stroke : 'none'}
                strokeWidth={highlighted ? 2 : tone.dashed ? 1.5 : 0}
                strokeDasharray={tone.dashed ? '6 4' : undefined}
              />

              {/* Circular Icon Medallion */}
              <circle cx={box.x + 26} cy={box.y + 24} r="14" fill="var(--background)" fillOpacity="0.72" />
              <WhaleFreeIcon kind={CATEGORY_ICON[node.data.category]} x={box.x + 18} y={box.y + 16} color={tone.accent} size={16} />

              {/* Category Pill Text */}
              <text
                x={box.x + 48}
                y={box.y + 29}
                fill={tone.accent}
                fontSize="14"
                fontWeight="600"
                fontFamily="var(--font-mono)"
              >
                {node.data.layerTag}
              </text>

              {tone.locked && <Lock x={box.x + box.w - 26} y={box.y + 14} color={tone.accent} size={15} />}

              {lines.map((line, li) => (
                <text
                  key={`${node.id}-hf-${li}`}
                  x={box.x + 16}
                  y={box.y + 58 + li * 19}
                  fill="var(--foreground)"
                  fontSize="14.5"
                  fontWeight="700"
                  fontFamily="var(--font-sans)"
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="my-2">
      <div className="w-full overflow-hidden">
        {isCompact
          ? renderMobileStack()
          : definition.layout === 'layered-stack'
          ? renderLayeredStack()
          : definition.layout === 'timeline'
          ? renderTimeline()
          : definition.layout === 'split-compare'
          ? renderSplitCompare()
          : renderHorizontalFlow()}
      </div>

      <FloatingNodeCallout
        node={selectedHotspot}
        onClose={() => setSelectedNodeId(null)}
      />

      <StepControls
        steps={steps.map((s) => ({ title: s.title, description: s.description }))}
        currentStep={stepIndex}
        onSelectStep={(idx) => {
          setIsPlaying(false);
          setStepIndex(idx);
          setSelectedNodeId(null);
        }}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onReset={() => {
          setIsPlaying(false);
          setStepIndex(0);
          setSelectedNodeId(null);
        }}
      />
    </div>
  );
}
