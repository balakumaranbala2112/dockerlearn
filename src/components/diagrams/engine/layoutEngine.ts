import dagre from '@dagrejs/dagre';
import { MarkerType, Position } from '@xyflow/react';
import type {
  ArchEdge,
  ArchNode,
  DiagramSpec,
  DiagramStep,
  FlowDiagramDefinition,
} from './types';

const NODE_WIDTH = 250;
const NODE_HEIGHT = 82;

function buildDefaultEdges(spec: DiagramSpec): { id: string; source: string; target: string; protocol?: string; description?: string }[] {
  if (spec.edges && spec.edges.length > 0) {
    return spec.edges.map((e, idx) => ({
      id: e.id ?? `e-${e.source}-${e.target}-${idx}`,
      source: e.source,
      target: e.target,
      protocol: e.protocol,
      description: e.description,
    }));
  }

  if (spec.layout === 'grid') {
    return [];
  }

  const autoEdges: { id: string; source: string; target: string; protocol?: string }[] = [];
  for (let i = 0; i < spec.nodes.length - 1; i++) {
    autoEdges.push({
      id: `e-${spec.nodes[i].id}-${spec.nodes[i + 1].id}`,
      source: spec.nodes[i].id,
      target: spec.nodes[i + 1].id,
    });
  }

  if (spec.layout === 'cycle' && spec.nodes.length > 2) {
    autoEdges.push({
      id: `e-${spec.nodes[spec.nodes.length - 1].id}-${spec.nodes[0].id}`,
      source: spec.nodes[spec.nodes.length - 1].id,
      target: spec.nodes[0].id,
      protocol: 'Loop',
    });
  }

  return autoEdges;
}

function buildDefaultSteps(
  spec: DiagramSpec,
  edges: { id: string; source: string; target: string }[]
): DiagramStep[] {
  if (spec.steps && spec.steps.length > 0) {
    return spec.steps;
  }

  return spec.nodes.map((node, idx) => {
    const incomingEdgeIds = edges.filter((e) => e.target === node.id).map((e) => e.id);
    const outgoingEdgeIds = edges.filter((e) => e.source === node.id).map((e) => e.id);
    return {
      title: `${node.label}`,
      description: node.description,
      focusedNodeId: node.id,
      activeNodeIds:
        idx === 0
          ? [node.id]
          : [spec.nodes[Math.max(0, idx - 1)].id, node.id],
      activeEdgeIds: incomingEdgeIds.length > 0 ? incomingEdgeIds : outgoingEdgeIds,
    };
  });
}

function layoutWithDagre(
  nodes: DiagramSpec['nodes'],
  edges: { id: string; source: string; target: string }[],
  rankdir: 'TB' | 'LR',
  nodesep = 48,
  ranksep = 74
): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir, nodesep, ranksep, marginx: 20, marginy: 20 });

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  const positions = new Map<string, { x: number; y: number }>();
  for (const node of nodes) {
    const pos = g.node(node.id);
    positions.set(node.id, {
      x: Math.round(pos.x - NODE_WIDTH / 2),
      y: Math.round(pos.y - NODE_HEIGHT / 2),
    });
  }
  return positions;
}

export function compileDiagramSpec(spec: DiagramSpec): FlowDiagramDefinition {
  const rawEdges = buildDefaultEdges(spec);
  const steps = buildDefaultSteps(spec, rawEdges);

  let positions = new Map<string, { x: number; y: number }>();
  let sourcePosition = Position.Bottom;
  let targetPosition = Position.Top;

  if (spec.layout === 'left-to-right' || spec.layout === 'timeline') {
    sourcePosition = Position.Right;
    targetPosition = Position.Left;
    positions = layoutWithDagre(spec.nodes, rawEdges, 'LR', 44, 78);
  } else if (spec.layout === 'split-compare') {
    const leftNodes = spec.nodes.filter((n) => n.lane !== 'right');
    const rightNodes = spec.nodes.filter((n) => n.lane === 'right');

    const leftIds = new Set(leftNodes.map((n) => n.id));
    const rightIds = new Set(rightNodes.map((n) => n.id));

    const leftEdges = rawEdges.filter((e) => leftIds.has(e.source) && leftIds.has(e.target));
    const rightEdges = rawEdges.filter((e) => rightIds.has(e.source) && rightIds.has(e.target));

    const leftPos = layoutWithDagre(leftNodes, leftEdges, 'TB', 36, 60);
    const rightPos = layoutWithDagre(rightNodes, rightEdges, 'TB', 36, 60);

    for (const [id, pos] of leftPos.entries()) {
      positions.set(id, pos);
    }
    const rightOffsetX = NODE_WIDTH + 120;
    for (const [id, pos] of rightPos.entries()) {
      positions.set(id, { x: pos.x + rightOffsetX, y: pos.y });
    }

    sourcePosition = Position.Right;
    targetPosition = Position.Left;
  } else if (spec.layout === 'cycle') {
    const count = Math.max(1, spec.nodes.length);
    const radiusX = Math.max(210, count * 42);
    const radiusY = Math.max(150, count * 28);
    const centerX = radiusX + 40;
    const centerY = radiusY + 30;

    spec.nodes.forEach((node, idx) => {
      const angle = (2 * Math.PI * idx) / count - Math.PI / 2;
      positions.set(node.id, {
        x: Math.round(centerX + radiusX * Math.cos(angle) - NODE_WIDTH / 2),
        y: Math.round(centerY + radiusY * Math.sin(angle) - NODE_HEIGHT / 2),
      });
    });
    sourcePosition = Position.Bottom;
    targetPosition = Position.Top;
  } else if (spec.layout === 'grid') {
    const cols = spec.nodes.length <= 4 ? 2 : 3;
    const gapX = NODE_WIDTH + 48;
    const gapY = NODE_HEIGHT + 44;
    spec.nodes.forEach((node, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      positions.set(node.id, {
        x: 20 + col * gapX,
        y: 20 + row * gapY,
      });
    });
  } else {
    // layered-stack
    sourcePosition = Position.Bottom;
    targetPosition = Position.Top;
    positions = layoutWithDagre(spec.nodes, rawEdges, 'TB', 48, 70);
  }

  const flowNodes: ArchNode[] = spec.nodes.map((node) => {
    const pos = positions.get(node.id) ?? { x: 0, y: 0 };
    return {
      id: node.id,
      type: 'archNode',
      position: pos,
      sourcePosition,
      targetPosition,
      data: {
        label: node.label,
        sublabel: node.sublabel,
        layerTag: node.layerTag ?? node.category.toUpperCase(),
        category: node.category,
        description: node.description,
        details: node.details ?? [],
        tooltip: node.tooltip,
        cliCommand: node.cliCommand,
      },
    };
  });

  const flowEdges: ArchEdge[] = rawEdges.map((edge) => {
    const srcNode = spec.nodes.find((n) => n.id === edge.source);
    const tgtNode = spec.nodes.find((n) => n.id === edge.target);

    let sourceHandle: string | undefined;
    let targetHandle: string | undefined;

    if (spec.layout === 'left-to-right' || spec.layout === 'timeline') {
      sourceHandle = 'right';
      targetHandle = 'left';
    } else if (spec.layout === 'split-compare') {
      if (srcNode?.lane !== tgtNode?.lane) {
        sourceHandle = 'right';
        targetHandle = 'left';
      }
    }

    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle,
      targetHandle,
      type: 'archEdge',
      data: {
        protocol: edge.protocol,
        description: edge.description,
        curved: spec.layout === 'cycle',
      },
      markerEnd: { type: MarkerType.ArrowClosed },
    };
  });

  return {
    id: spec.id,
    kind: 'flow',
    layout: spec.layout,
    title: spec.title,
    chapterLabel: spec.chapterLabel,
    lessonUrl: spec.lessonUrl,
    summary: spec.summary,
    explanation: spec.explanation ?? spec.summary,
    nodes: flowNodes,
    edges: flowEdges,
    steps,
  };
}
