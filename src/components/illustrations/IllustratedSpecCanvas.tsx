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
import { SketchBox, SketchEllipse, SketchLine } from './roughEngine';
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
                <SketchBox
                  x={14}
                  y={y}
                  width={cardW}
                  height={cardH}
                  radius={14}
                  fill={tone.fill}
                  stroke={highlighted ? 'var(--brand)' : tone.dashed ? tone.stroke : 'var(--foreground)'}
                  strokeWidth={highlighted ? 2.5 : 1.9}
                  dashed={tone.dashed}
                />
                <WhaleFreeIcon kind={CATEGORY_ICON[node.data.category]} x={28} y={y + cardH / 2 - 9} color={tone.accent} size={18} />
                <text x={58} y={y + 32} fill="var(--foreground)" fontSize="16" fontWeight="700" fontFamily="var(--font-diagram)">
                  {titleLines}
                </text>
                <text x={58} y={y + 54} fill="var(--muted-foreground)" fontSize="14.5" fontFamily="var(--font-diagram)">
                  {subLine}
                </text>
                {tone.locked && <Lock x={cardW - 14} y={y + 14} color={tone.accent} size={15} />}
              </g>
              {idx < raw.length - 1 && definition.layout !== 'grid' && definition.layout !== 'split-compare' && (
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
          label="Layer Stack"
          sublabel={definition.title.includes('Cache') || definition.title.includes('Dockerfile') ? 'Top to bottom' : 'Inspect any slab'}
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
                <SketchBox
                  x={startX}
                  y={y}
                  width={slabW}
                  height={slabH}
                  radius={14}
                  fill={tone.fill}
                  stroke={highlighted ? 'var(--brand)' : tone.dashed ? tone.stroke : 'var(--foreground)'}
                  strokeWidth={highlighted ? 2.5 : 1.9}
                  dashed={tone.dashed}
                />
                <WhaleFreeIcon kind={CATEGORY_ICON[node.data.category]} x={startX + 20} y={y + slabH / 2 - 9} color={tone.accent} size={18} />
                <text x={startX + 48} y={y + slabH / 2 + 5} fill="var(--foreground)" fontSize="16" fontWeight="700" fontFamily="var(--font-diagram)">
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
        <SketchLine
          x1={startX}
          y1={axisY}
          x2={endX}
          y2={axisY}
          stroke="var(--muted-foreground)"
          strokeWidth={2.5}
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
              <SketchEllipse
                cx={cx}
                cy={axisY}
                width={highlighted ? 52 : 46}
                height={highlighted ? 52 : 46}
                fill={tone.fill}
                stroke={highlighted ? 'var(--brand)' : tone.stroke}
                strokeWidth={highlighted ? 2.6 : 1.9}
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
                  fontSize="16"
                  fontWeight="700"
                  fontFamily="var(--font-diagram)"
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
                  fontSize="14.5"
                  fontFamily="var(--font-diagram)"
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
    const isProblemVsSolution = leftNodes.some((n) => n.data.category === 'problem');
    const titleParts = definition.title.split(/\s+vs\s+/i);
    const leftHeading = isProblemVsSolution
      ? 'Legacy / Issue'
      : (titleParts[0]?.trim() || 'Option A').slice(0, 32);
    const rightHeading = isProblemVsSolution
      ? 'Docker Pattern'
      : (titleParts[1]?.trim() || 'Option B').slice(0, 32);
    const leftAccent = isProblemVsSolution ? 'var(--danger)' : 'var(--ch-02)';
    const rightAccent = isProblemVsSolution ? 'var(--success)' : 'var(--brand)';

    const maxRows = Math.max(leftNodes.length, rightNodes.length, 1);
    const slabW = 310;
    const slabH = 82;
    const gapY = 18;
    const startY = 58;
    const colH = maxRows * slabH + Math.max(0, maxRows - 1) * gapY;
    const viewH = Math.max(220, startY + colH + 34);

    const nodePositions = new Map<string, { x: number; y: number; side: 'left' | 'right' }>();
    leftNodes.forEach((n, i) => nodePositions.set(n.id, { x: 64, y: startY + i * (slabH + gapY), side: 'left' }));
    rightNodes.forEach((n, i) => nodePositions.set(n.id, { x: 486, y: startY + i * (slabH + gapY), side: 'right' }));

    const renderLane = (nodes: ArchNode[], x: number, isLeft: boolean) =>
      nodes.map((node, i) => {
        const y = startY + i * (slabH + gapY);
        const tone = CATEGORY_TONES[node.data.category];
        const highlighted = isActive(node.id);
        const dimmed = isDimmed(node.id);
        const lines = wrapLines(node.data.label, 26, 2);
        const sub = node.data.sublabel ? wrapLines(node.data.sublabel, 30, 1)[0] : '';

        return (
          <g
            key={node.id}
            role="button"
            tabIndex={0}
            onClick={() => toggleNode(node.id)}
            style={{ cursor: 'pointer', opacity: dimmed ? 0.45 : 1 }}
          >
            <SketchBox
              x={x}
              y={y}
              width={slabW}
              height={slabH}
              radius={14}
              fill={tone.fill}
              stroke={highlighted ? 'var(--brand)' : tone.stroke}
              strokeWidth={highlighted ? 2.5 : 1.9}
            />
            <WhaleFreeIcon
              kind={CATEGORY_ICON[node.data.category]}
              x={x + 19}
              y={y + (sub ? 22 : slabH / 2 - 9)}
              color={isLeft ? leftAccent : rightAccent}
              size={18}
            />
            {lines.map((line, li) => (
              <text
                key={`${node.id}-sp-${li}`}
                x={x + 48}
                y={y + (lines.length === 1 ? (sub ? 34 : 46) : 28 + li * 19)}
                fill="var(--foreground)"
                fontSize="15.5"
                fontWeight="700"
                fontFamily="var(--font-diagram)"
              >
                {line}
              </text>
            ))}
            {sub && (
              <text
                x={x + 48}
                y={y + (lines.length === 1 ? 58 : 68)}
                fill="var(--muted-foreground)"
                fontSize="13.5"
                fontFamily="var(--font-diagram)"
              >
                {sub}
              </text>
            )}
          </g>
        );
      });

    return (
      <svg viewBox={`0 0 860 ${viewH}`} className="h-auto w-full select-none" role="img" aria-label={definition.title}>
        <SvgArrowDefs />
        <text x="64" y="34" fill={leftAccent} fontSize="14.5" fontWeight="700" fontFamily="var(--font-mono)">
          {leftHeading}
        </text>
        <Bracket x={46} y={startY + 4} length={Math.max(40, colH - 8)} orientation="left" color={leftAccent} />

        <text x="486" y="34" fill={rightAccent} fontSize="14.5" fontWeight="700" fontFamily="var(--font-mono)">
          {rightHeading}
        </text>
        <Bracket x={814} y={startY + 4} length={Math.max(40, colH - 8)} orientation="right" color={rightAccent} />

        {definition.edges
          .filter((e) => {
            const s = nodePositions.get(e.source);
            const t = nodePositions.get(e.target);
            return s && t && s.side !== t.side;
          })
          .map((edge) => {
            const s = nodePositions.get(edge.source)!;
            const t = nodePositions.get(edge.target)!;
            const sx = s.side === 'left' ? s.x + slabW : s.x;
            const tx = t.side === 'left' ? t.x + slabW : t.x - 4;
            const sy = s.y + slabH / 2;
            const ty = t.y + slabH / 2;
            const active = activeEdgeSet.size === 0 || activeEdgeSet.has(edge.id);
            return (
              <Arrow
                key={edge.id}
                x1={sx}
                y1={sy}
                x2={tx}
                y2={ty}
                active={active}
                color={rightAccent}
              />
            );
          })}

        {/* Subtle VS emblem in center whitespace */}
        <SketchEllipse cx={430} cy={startY + colH / 2} width={42} height={42} fill="var(--surface)" stroke="var(--muted-foreground)" strokeWidth={1.6} />
        <text x={430} y={startY + colH / 2 + 5} textAnchor="middle" fill="var(--muted-foreground)" fontSize="15" fontWeight="700" fontFamily="var(--font-diagram)">
          vs
        </text>

        {renderLane(leftNodes, 64, true)}
        {renderLane(rightNodes, 486, false)}
      </svg>
    );
  };

  // 4b. Style E: Sequence Diagram (Participants + vertical time lifelines + message arrows)
  const renderSequence = () => {
    const rawNodes = definition.nodes;
    const edges = definition.edges;
    const count = Math.max(rawNodes.length, 2);
    const colW = count <= 3 ? 210 : 168;
    const gapX = count <= 3 ? 72 : 44;
    const totalW = count * colW + (count - 1) * gapX;
    const viewW = Math.max(880, totalW + 64);
    const offsetX = Math.round((viewW - totalW) / 2);
    const headerY = 24;
    const headerH = 72;
    const rowStep = 58;
    const startMsgY = headerY + headerH + 38;
    const msgCount = Math.max(edges.length, 1);
    const viewH = startMsgY + msgCount * rowStep + 28;

    const colCenters = new Map<string, { cx: number; x: number }>();
    rawNodes.forEach((n, idx) => {
      const x = offsetX + idx * (colW + gapX);
      colCenters.set(n.id, { cx: x + colW / 2, x });
    });

    return (
      <svg viewBox={`0 0 ${viewW} ${viewH}`} className="h-auto w-full select-none" role="img" aria-label={definition.title}>
        <SvgArrowDefs />
        {definition.layout === 'network-topology' && (
          <g>
            <SketchBox
              x={Math.max(8, offsetX - 18)}
              y={14}
              width={Math.min(viewW - 16, totalW + 36)}
              height={viewH - 24}
              radius={12}
              fill="var(--surface)"
              fillOpacity={0.45}
              stroke="var(--ch-05)"
              strokeWidth={1.5}
              dashed
              dashArray="6 5"
            />
            <text
              x={Math.max(22, offsetX - 4)}
              y={32}
              fill="var(--ch-05)"
              fontSize="12.5"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              DOCKER NETWORK BOUNDARY
            </text>
          </g>
        )}

        {/* Participant headers and vertical lifelines */}
        {rawNodes.map((node) => {
          const pos = colCenters.get(node.id)!;
          const tone = CATEGORY_TONES[node.data.category];
          const highlighted = isActive(node.id);
          const dimmed = isDimmed(node.id);
          return (
            <g key={node.id}>
              <SketchLine
                x1={pos.cx}
                y1={headerY + headerH}
                x2={pos.cx}
                y2={viewH - 18}
                stroke="var(--border)"
                strokeWidth={1.5}
                dashed
                dashArray="5 4"
              />
              <g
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
              >
                <SketchBox
                  x={pos.x}
                  y={headerY}
                  width={colW}
                  height={headerH}
                  radius={10}
                  fill={tone.fill}
                  stroke={highlighted ? 'var(--brand)' : tone.stroke}
                  strokeWidth={highlighted ? 2.2 : 1.5}
                />
                <WhaleFreeIcon kind={CATEGORY_ICON[node.data.category]} x={pos.x + 12} y={headerY + 14} color={tone.accent} size={16} />
                <text x={pos.x + 34} y={headerY + 27} fill={tone.accent} fontSize="12.5" fontWeight="600" fontFamily="var(--font-mono)">
                  {node.data.layerTag}
                </text>
                <text x={pos.x + 12} y={headerY + 51} fill="var(--foreground)" fontSize="14.5" fontWeight="700" fontFamily="var(--font-diagram)">
                  {wrapLines(node.data.label, colW > 180 ? 22 : 18, 1)[0]}
                </text>
              </g>
            </g>
          );
        })}

        {/* Ordered sequence messages descending vertically */}
        {edges.map((edge, idx) => {
          const src = colCenters.get(edge.source);
          const tgt = colCenters.get(edge.target);
          if (!src || !tgt) return null;
          const y = startMsgY + idx * rowStep;
          const active = isPlaying || activeEdgeSet.has(edge.id) || (isActive(edge.source) && isActive(edge.target));
          const isReturn = Boolean(edge.data?.isReturn) || src.cx > tgt.cx;
          const x1 = src.cx + (src.cx < tgt.cx ? 4 : -4);
          const x2 = tgt.cx + (src.cx < tgt.cx ? -4 : 4);
          return (
            <g key={edge.id}>
              <circle cx={src.cx} cy={y} r={3.5} fill={active ? 'var(--brand)' : 'var(--muted-foreground)'} />
              <Arrow
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                dashed={isReturn}
                label={`${idx + 1}. ${edge.label ?? 'calls'}`}
                active={active}
                animatePacket={isPlaying || activeEdgeSet.has(edge.id)}
                color={isReturn ? 'var(--info)' : 'var(--brand)'}
              />
            </g>
          );
        })}
      </svg>
    );
  };

  // 5. Horizontal Flow & Network Topology: Borderless elevated nodes with generous arrow channels
  const renderHorizontalFlow = () => {
    const rawNodes = definition.nodes;
    const count = rawNodes.length;
    const perRow = count <= 3 ? Math.max(count, 1) : count <= 6 ? 3 : 4;
    const gapX = perRow === 4 ? 44 : 68;
    const cardW = perRow === 1 ? 340 : perRow === 2 ? 320 : perRow === 3 ? 236 : 186;
    const cardH = 104;
    const rowGap = 76;
    const totalW = perRow * cardW + (perRow - 1) * gapX;
    const viewW = Math.max(880, totalW + 48);
    const offsetX = Math.round((viewW - totalW) / 2);
    const startY = 46;
    const rows = Math.ceil(count / perRow);
    const viewH = startY + rows * (cardH + rowGap) + 22;

    const coords = new Map<string, { x: number; y: number; w: number; h: number; row: number; col: number }>();
    rawNodes.forEach((n, idx) => {
      const row = Math.floor(idx / perRow);
      const col = idx % perRow;
      coords.set(n.id, {
        x: offsetX + col * (cardW + gapX),
        y: startY + row * (cardH + rowGap),
        w: cardW,
        h: cardH,
        row,
        col,
      });
    });

    return (
      <svg viewBox={`0 0 ${viewW} ${viewH}`} className="h-auto w-full select-none" role="img" aria-label={definition.title}>
        <SvgArrowDefs />
        {definition.layout === 'network-topology' && (
          <g>
            <SketchBox
              x={Math.max(8, offsetX - 18)}
              y={14}
              width={Math.min(viewW - 16, totalW + 36)}
              height={viewH - 24}
              radius={12}
              fill="var(--surface)"
              fillOpacity={0.45}
              stroke="var(--ch-05)"
              strokeWidth={1.5}
              dashed
              dashArray="6 5"
            />
            <text
              x={Math.max(22, offsetX - 4)}
              y={32}
              fill="var(--ch-05)"
              fontSize="12.5"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              DOCKER NETWORK BOUNDARY
            </text>
          </g>
        )}

        {definition.edges.map((edge, edgeIdx) => {
          const src = coords.get(edge.source);
          const tgt = coords.get(edge.target);
          if (!src || !tgt) return null;
          const active = activeEdgeSet.size === 0 || activeEdgeSet.has(edge.id);

          const isSameRow = src.row === tgt.row;
          const isAdjacentForward = isSameRow && tgt.col === src.col + 1;

          if (isAdjacentForward) {
            return (
              <Arrow
                key={edge.id}
                x1={src.x + src.w}
                y1={src.y + src.h / 2}
                x2={tgt.x - 5}
                y2={tgt.y + tgt.h / 2}
                label={edge.label}
                active={active}
                animatePacket={isPlaying || activeEdgeSet.has(edge.id)}
                color="var(--brand)"
              />
            );
          }

          if (isSameRow) {
            // Arc above (skip forward) or below (backward cycle) on same row
            const arcAbove = tgt.col > src.col;
            const sx = src.x + src.w / 2;
            const sy = arcAbove ? src.y : src.y + src.h;
            const tx = tgt.x + tgt.w / 2;
            const ty = arcAbove ? tgt.y - 5 : tgt.y + tgt.h + 5;
            const mx = (sx + tx) / 2;
            const offset = arcAbove ? -42 - (edgeIdx % 2) * 14 : 46 + (edgeIdx % 2) * 14;
            const cy = sy + offset;
            const pathD = `M ${sx} ${sy} Q ${mx.toFixed(1)} ${cy.toFixed(1)} ${tx} ${ty}`;
            return (
              <Arrow
                key={edge.id}
                d={pathD}
                x1={mx}
                y1={cy}
                x2={tx}
                y2={ty}
                label={edge.label}
                active={active}
                animatePacket={isPlaying || activeEdgeSet.has(edge.id)}
                color="var(--brand)"
              />
            );
          }

          // Cross-row (forward or backward): smooth vertical S-curve matching edge direction
          const goingDown = tgt.row > src.row;
          const sx = src.x + src.w / 2;
          const sy = goingDown ? src.y + src.h : src.y;
          const tx = tgt.x + tgt.w / 2;
          const ty = goingDown ? tgt.y - 5 : tgt.y + tgt.h + 5;
          const midY = (sy + ty) / 2;
          const pathD = `M ${sx} ${sy} C ${sx} ${midY}, ${tx} ${midY}, ${tx} ${ty}`;

          return (
            <Arrow
              key={edge.id}
              d={pathD}
              x1={tx}
              y1={midY}
              x2={tx}
              y2={ty}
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
          const lines = wrapLines(node.data.label, box.w > 240 ? 28 : box.w > 200 ? 23 : 19, 2);
          const sub = node.data.sublabel
            ? wrapLines(node.data.sublabel, box.w > 240 ? 30 : box.w > 200 ? 25 : 21, 1)[0]
            : '';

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
              <SketchBox
                x={box.x}
                y={box.y}
                width={box.w}
                height={box.h}
                radius={14}
                fill={tone.fill}
                stroke={highlighted ? 'var(--brand)' : tone.dashed ? tone.stroke : 'var(--foreground)'}
                strokeWidth={highlighted ? 2.5 : 1.9}
                dashed={tone.dashed}
              />

              <WhaleFreeIcon kind={CATEGORY_ICON[node.data.category]} x={box.x + 14} y={box.y + 14} color={tone.accent} size={17} />

              {/* Category Pill Text */}
              <text
                x={box.x + 38}
                y={box.y + 27}
                fill={tone.accent}
                fontSize="13.5"
                fontWeight="600"
                fontFamily="var(--font-mono)"
              >
                {node.data.layerTag}
              </text>

              {tone.locked && <Lock x={box.x + box.w - 26} y={box.y + 14} color={tone.accent} size={15} />}

              {lines.map((line, li) => (
                <text
                  key={`${node.id}-hf-${li}`}
                  x={box.x + 14}
                  y={box.y + 52 + li * 18}
                  fill="var(--foreground)"
                  fontSize="15"
                  fontWeight="700"
                  fontFamily="var(--font-diagram)"
                >
                  {line}
                </text>
              ))}
              {sub && (
                <text
                  x={box.x + 14}
                  y={box.y + (lines.length > 1 ? 92 : 76)}
                  fill="var(--muted-foreground)"
                  fontSize="13"
                  fontFamily="var(--font-diagram)"
                >
                  {sub}
                </text>
              )}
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
          : definition.layout === 'sequence'
          ? renderSequence()
          : definition.layout === 'timeline'
          ? renderTimeline()
          : definition.layout === 'split-compare'
          ? renderSplitCompare()
          : renderHorizontalFlow()}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] text-muted-foreground">
        <span>Solid arrow: direct execution / forward flow</span>
        <span>Dashed frame or line: runtime boundary / reply</span>
        <span>Click any component to inspect CLI details</span>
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
