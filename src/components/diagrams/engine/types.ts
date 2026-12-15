import type { Edge, Node } from '@xyflow/react';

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
  | 'solution';

export interface ArchNodeData extends Record<string, unknown> {
  label: string;
  sublabel?: string;
  layerTag: string;
  category: ArchNodeCategory;
  description: string;
  details: string[];
  tooltip?: string;
  cliCommand?: string;
  isHighlighted?: boolean;
  isDimmed?: boolean;
}

export interface ArchEdgeData extends Record<string, unknown> {
  protocol?: string;
  description?: string;
  isHighlighted?: boolean;
  isDimmed?: boolean;
}

export type ArchNode = Node<ArchNodeData, 'archNode'>;
export type ArchEdge = Edge<ArchEdgeData, 'archEdge'>;

export interface DiagramStep {
  title: string;
  description: string;
  focusedNodeId: string;
  activeNodeIds: string[];
  activeEdgeIds: string[];
}

export interface FlowDiagramDefinition {
  id: string;
  kind: 'flow';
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
