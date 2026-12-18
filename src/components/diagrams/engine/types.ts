export type ArchNodeCategory =
  | 'client'
  | 'daemon'
  | 'runtime'
  | 'kernel'
  | 'hardware'
  | 'os'
  | 'app'
  | 'registry'
  | 'problem'
  | 'solution'
  | 'network'
  | 'storage'
  | 'security'
  | 'compose';

export type DiagramLayoutMode =
  | 'layered-stack'
  | 'left-to-right'
  | 'network-topology'
  | 'sequence'
  | 'split-compare'
  | 'timeline'
  | 'cycle'
  | 'grid';

export interface ArchNodeData extends Record<string, unknown> {
  label: string;
  sublabel?: string;
  layerTag: string;
  category: ArchNodeCategory;
  description: string;
  details: string[];
  tooltip?: string;
  cliCommand?: string;
  lane?: 'left' | 'right';
}

export interface ArchEdgeData extends Record<string, unknown> {
  protocol?: string;
  description?: string;
  isReturn?: boolean;
}

export interface ArchNode {
  id: string;
  position: { x: number; y: number };
  data: ArchNodeData;
}

export interface ArchEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  data?: ArchEdgeData;
}

export interface DiagramStep {
  title: string;
  description: string;
  focusedNodeId: string;
  activeNodeIds: string[];
  activeEdgeIds: string[];
}

export interface DiagramSpecNode {
  id: string;
  label: string;
  sublabel?: string;
  category: ArchNodeCategory;
  layerTag?: string;
  description: string;
  details?: string[];
  tooltip?: string;
  cliCommand?: string;
  lane?: 'left' | 'right';
}

export interface DiagramSpecEdge {
  id?: string;
  source: string;
  target: string;
  protocol?: string;
  description?: string;
  isReturn?: boolean;
}

export interface DiagramSpec {
  id: string;
  title: string;
  chapterLabel: string;
  lessonUrl: string;
  layout: DiagramLayoutMode;
  summary: string;
  explanation?: string;
  nodes: DiagramSpecNode[];
  edges?: DiagramSpecEdge[];
  steps?: DiagramStep[];
}

export interface FlowDiagramDefinition {
  id: string;
  kind: 'flow';
  layout: DiagramLayoutMode;
  title: string;
  chapterLabel: string;
  lessonUrl: string;
  summary: string;
  explanation: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  steps: DiagramStep[];
}

export interface CustomDiagramDefinition {
  id: string;
  kind: 'custom';
  title: string;
  chapterLabel: string;
  lessonUrl: string;
  summary: string;
  explanation: string;
}

export type AnyDiagramDefinition = FlowDiagramDefinition | CustomDiagramDefinition;
