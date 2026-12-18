import type {
  ArchEdge,
  ArchNode,
  ArchNodeCategory,
  DiagramSpec,
  DiagramStep,
  FlowDiagramDefinition,
} from './types';

const CATEGORY_DEFAULT_TAG: Record<ArchNodeCategory, string> = {
  client: 'CLI',
  daemon: 'Engine',
  runtime: 'Runtime',
  kernel: 'Kernel',
  hardware: 'Hardware',
  os: 'Host OS',
  app: 'Container',
  registry: 'Registry',
  problem: 'Issue',
  solution: 'Solution',
  network: 'Network',
  storage: 'Volume',
  security: 'Security',
  compose: 'Compose',
};

function buildDefaultEdges(
  spec: DiagramSpec
): { id: string; source: string; target: string; protocol?: string; description?: string; isReturn?: boolean }[] {
  if (spec.edges && spec.edges.length > 0) {
    return spec.edges.map((e, idx) => ({
      id: e.id ?? `e-${e.source}-${e.target}-${idx}`,
      source: e.source,
      target: e.target,
      protocol: e.protocol,
      description: e.description,
      isReturn: e.isReturn,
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
      title: node.label,
      description: node.description,
      focusedNodeId: node.id,
      activeNodeIds:
        idx === 0 ? [node.id] : [spec.nodes[Math.max(0, idx - 1)].id, node.id],
      activeEdgeIds: incomingEdgeIds.length > 0 ? incomingEdgeIds : outgoingEdgeIds,
    };
  });
}

/** Compiles a declarative DiagramSpec into structured nodes, edges, and walkthrough steps without external graph libraries. */
export function compileDiagramSpec(spec: DiagramSpec): FlowDiagramDefinition {
  const rawEdges = buildDefaultEdges(spec);

  const nodes: ArchNode[] = spec.nodes.map((n, index) => ({
    id: n.id,
    position: { x: index * 240, y: 0 },
    data: {
      label: n.label,
      sublabel: n.sublabel,
      layerTag: n.layerTag ?? CATEGORY_DEFAULT_TAG[n.category],
      category: n.category,
      description: n.description,
      details: n.details ?? [],
      tooltip: n.tooltip,
      cliCommand: n.cliCommand,
      lane: n.lane,
    },
  }));

  const edges: ArchEdge[] = rawEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.protocol,
    data: {
      protocol: e.protocol,
      description: e.description,
      isReturn: e.isReturn,
    },
  }));

  const steps = buildDefaultSteps(spec, rawEdges);

  return {
    id: spec.id,
    kind: 'flow',
    layout: spec.layout,
    title: spec.title,
    chapterLabel: spec.chapterLabel,
    lessonUrl: spec.lessonUrl,
    summary: spec.summary,
    explanation: spec.explanation ?? spec.summary,
    nodes,
    edges,
    steps,
  };
}
