import { useMemo } from 'react';
import { LessonDiagram } from '@/components/diagrams/LessonDiagram';
import { FlowDiagramCanvas } from '@/components/diagrams/engine/FlowDiagramCanvas';
import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { DiagramSpec } from '@/components/diagrams/engine/types';

interface InteractiveDiagramProps {
  diagramId?: string;
  spec?: DiagramSpec;
  compact?: boolean;
  height?: number;
  showLabLink?: boolean;
}

export function InteractiveDiagram({
  diagramId,
  spec,
  compact = true,
  height = 460,
  showLabLink = true,
}: InteractiveDiagramProps) {
  const compiled = useMemo(() => (spec ? compileDiagramSpec(spec) : null), [spec]);

  if (diagramId) {
    return (
      <LessonDiagram
        diagramId={diagramId}
        compact={compact}
        height={height}
        showLabLink={showLabLink}
      />
    );
  }

  if (compiled) {
    return (
      <div className="my-7 space-y-3">
        <div>
          <h3 className="font-display text-base font-bold text-foreground">{compiled.title}</h3>
          <p className="text-xs text-muted-foreground">{compiled.summary}</p>
        </div>
        <FlowDiagramCanvas definition={compiled} compact={compact} height={height} />
      </div>
    );
  }

  return null;
}
