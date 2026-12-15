import { useState, useCallback, useEffect } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type NodeMouseHandler,
  type EdgeMouseHandler,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  StepForward,
  Terminal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useThemeStore } from '@/stores/useThemeStore';
import { ArchitectureNode } from './ArchitectureNode';
import { ArchitectureEdge } from './ArchitectureEdge';
import type { ArchEdge, ArchNode, FlowDiagramDefinition } from './types';
import { cn } from '@/lib/utils';

const nodeTypes = {
  archNode: ArchitectureNode,
};

const edgeTypes = {
  archEdge: ArchitectureEdge,
};

interface FlowDiagramInnerProps {
  definition: FlowDiagramDefinition;
  height?: number;
  compact?: boolean;
}

function FlowDiagramInner({
  definition,
  height = 540,
  compact = false,
}: FlowDiagramInnerProps) {
  const theme = useThemeStore((s) => s.theme);
  const { fitView } = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState<ArchNode>(definition.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<ArchEdge>(definition.edges);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    definition.steps[0]?.focusedNodeId ?? definition.nodes[0]?.id ?? ''
  );

  // Sync when definition changes
  useEffect(() => {
    setNodes(definition.nodes);
    setEdges(definition.edges);
    setStepIndex(0);
    setIsPlaying(false);
    setSelectedNodeId(
      definition.steps[0]?.focusedNodeId ?? definition.nodes[0]?.id ?? ''
    );
    const timer = setTimeout(() => {
      fitView({ padding: 0.16, duration: 250 });
    }, 30);
    return () => clearTimeout(timer);
  }, [definition, setNodes, setEdges, fitView]);

  // Step auto-playback
  useEffect(() => {
    if (!isPlaying || definition.steps.length <= 1) return;
    const interval = setInterval(() => {
      setStepIndex((prev) => {
        const next = (prev + 1) % definition.steps.length;
        const step = definition.steps[next];
        if (step) setSelectedNodeId(step.focusedNodeId);
        return next;
      });
    }, 2400);
    return () => clearInterval(interval);
  }, [isPlaying, definition.steps]);

  const currentStep = definition.steps[stepIndex];
  const hasSteps = definition.steps.length > 0;

  const styledNodes: ArchNode[] = nodes.map((node) => {
    const isFocused = node.id === selectedNodeId;
    const inActiveStep = currentStep ? currentStep.activeNodeIds.includes(node.id) : true;
    return {
      ...node,
      selected: isFocused,
      data: {
        ...node.data,
        isHighlighted: isFocused || (hasSteps && inActiveStep && isPlaying),
        isDimmed: hasSteps && !inActiveStep && !isFocused,
      },
    };
  });

  const styledEdges: ArchEdge[] = edges.map((edge) => {
    const inActiveStep = currentStep ? currentStep.activeEdgeIds.includes(edge.id) : true;
    const touchesSelected =
      edge.source === selectedNodeId || edge.target === selectedNodeId;
    return {
      ...edge,
      data: {
        ...edge.data,
        isHighlighted: inActiveStep || touchesSelected,
        isDimmed: hasSteps && !inActiveStep && !touchesSelected,
      },
    };
  });

  const handleNodeClick: NodeMouseHandler<ArchNode> = useCallback(
    (_, node) => {
      setIsPlaying(false);
      setSelectedNodeId(node.id);
      const matchingStepIdx = definition.steps.findIndex(
        (s) => s.focusedNodeId === node.id
      );
      if (matchingStepIdx !== -1) {
        setStepIndex(matchingStepIdx);
      }
    },
    [definition.steps]
  );

  const handleEdgeClick: EdgeMouseHandler<ArchEdge> = useCallback((_, edge) => {
    setIsPlaying(false);
    setSelectedNodeId(edge.target);
  }, []);

  const handlePrevStep = () => {
    if (!hasSteps) return;
    setIsPlaying(false);
    const prev = (stepIndex - 1 + definition.steps.length) % definition.steps.length;
    setStepIndex(prev);
    const step = definition.steps[prev];
    if (step) setSelectedNodeId(step.focusedNodeId);
  };

  const handleNextStep = () => {
    if (!hasSteps) return;
    setIsPlaying(false);
    const next = (stepIndex + 1) % definition.steps.length;
    setStepIndex(next);
    const step = definition.steps[next];
    if (step) setSelectedNodeId(step.focusedNodeId);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setNodes(definition.nodes);
    setEdges(definition.edges);
    setStepIndex(0);
    setSelectedNodeId(
      definition.steps[0]?.focusedNodeId ?? definition.nodes[0]?.id ?? ''
    );
    fitView({ padding: 0.16, duration: 250 });
  };

  const handleFitView = () => {
    fitView({ padding: 0.16, duration: 250 });
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? nodes[0];

  return (
    <div className="space-y-4">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {hasSteps && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={handlePrevStep}
                aria-label="Previous step"
              >
                <StepBack className="h-3 w-3" />
              </Button>
              <Button
                type="button"
                variant={isPlaying ? 'brand' : 'outline'}
                size="sm"
                className="h-7 px-2.5 text-xs"
                onClick={() => setIsPlaying((p) => !p)}
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3 w-3" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" />
                    Play Walkthrough
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={handleNextStep}
                aria-label="Next step"
              >
                <StepForward className="h-3 w-3" />
              </Button>
              <span className="ml-1 font-mono text-[11px] text-muted-foreground">
                Step {stepIndex + 1}/{definition.steps.length}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={handleFitView}
          >
            <Maximize2 className="h-3 w-3" />
            Fit View
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={handleReset}
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </Button>
        </div>
      </div>

      {/* Step Banner */}
      {currentStep && (
        <div className="flex flex-col gap-1 rounded-md border border-brand/25 bg-brand-subtle/35 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="font-mono font-semibold text-brand">
              Step {stepIndex + 1}: {currentStep.title}
            </span>
            <p className="mt-0.5 text-muted-foreground">{currentStep.description}</p>
          </div>
        </div>
      )}

      {/* Canvas + Component Inspector */}
      <div
        className={cn(
          'grid grid-cols-1 gap-4',
          compact ? 'lg:grid-cols-1' : 'lg:grid-cols-12'
        )}
      >
        <div className={compact ? '' : 'lg:col-span-8'}>
          <div
            style={{ height }}
            className="w-full overflow-hidden rounded-lg border border-border bg-card"
          >
            <ReactFlow
              nodes={styledNodes}
              edges={styledEdges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeClick={handleNodeClick}
              onEdgeClick={handleEdgeClick}
              forceColorMode={theme}
              fitView
              fitViewOptions={{ padding: 0.16 }}
              proOptions={{ hideAttribution: true }}
            >
              <Background gap={20} size={1} />
              <Controls showInteractive={false} />
              {!compact && <MiniMap pannable zoomable />}
            </ReactFlow>
          </div>
        </div>

        <div className={compact ? '' : 'lg:col-span-4 space-y-4'}>
          {selectedNode && (
            <Card>
              <CardHeader className="border-b border-border bg-surface/60 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="brand" className="font-mono text-[10px]">
                    {selectedNode.data.layerTag}
                  </Badge>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    Click any node to inspect
                  </span>
                </div>
                <CardTitle className="pt-1 text-sm">{selectedNode.data.label}</CardTitle>
                {selectedNode.data.sublabel && (
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {selectedNode.data.sublabel}
                  </p>
                )}
              </CardHeader>
              <CardContent className="space-y-3 pt-4 text-xs">
                <p className="leading-relaxed text-muted-foreground">
                  {selectedNode.data.description}
                </p>

                <ul className="space-y-1.5 border-t border-border pt-3 text-muted-foreground">
                  {selectedNode.data.details.map((detail) => (
                    <li key={detail} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                      <span className="leading-relaxed">{detail}</span>
                    </li>
                  ))}
                </ul>

                {selectedNode.data.cliCommand && (
                  <div className="rounded border border-code-border bg-code-bg p-2.5">
                    <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                      <Terminal className="h-3 w-3 text-brand" />
                      <span>Related Command</span>
                    </div>
                    <code className="block font-mono text-[11px] text-foreground break-all">
                      {selectedNode.data.cliCommand}
                    </code>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

interface FlowDiagramCanvasProps {
  definition: FlowDiagramDefinition;
  height?: number;
  compact?: boolean;
}

export function FlowDiagramCanvas({
  definition,
  height = 540,
  compact = false,
}: FlowDiagramCanvasProps) {
  return (
    <ReactFlowProvider>
      <FlowDiagramInner definition={definition} height={height} compact={compact} />
    </ReactFlowProvider>
  );
}
