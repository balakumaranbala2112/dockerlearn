import { useMemo } from 'react';
import { LessonDiagram } from '@/components/diagrams/LessonDiagram';
import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { DiagramSpec } from '@/components/diagrams/engine/types';
import { IllustratedSpecCanvas } from '@/components/illustrations/IllustratedSpecCanvas';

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
  showLabLink = true,
}: InteractiveDiagramProps) {
  const compiled = useMemo(() => (spec ? compileDiagramSpec(spec) : null), [spec]);

  if (diagramId) {
    return <LessonDiagram diagramId={diagramId} showLabLink={showLabLink} />;
  }

  if (compiled) {
    return (
      <figure className="my-10 space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-foreground">{compiled.title}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{compiled.summary}</p>
        </div>
        <div className="sm:-mx-4 lg:-mx-8">
          <IllustratedSpecCanvas definition={compiled} />
        </div>
      </figure>
    );
  }

  return null;
}
