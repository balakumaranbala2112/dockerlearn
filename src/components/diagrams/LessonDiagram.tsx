import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { FlowDiagramCanvas } from './engine/FlowDiagramCanvas';
import { getDiagramById } from '@/diagrams/registry';
import { ContainerVsVmDiagram } from '@/diagrams/chapter-01/ContainerVsVmDiagram';
import { ImageLayersDiagram } from '@/diagrams/chapter-03/ImageLayersDiagram';

interface LessonDiagramProps {
  diagramId: string;
  compact?: boolean;
  height?: number;
  showLabLink?: boolean;
}

export function LessonDiagram({
  diagramId,
  compact = true,
  height = 460,
  showLabLink = true,
}: LessonDiagramProps) {
  const diagram = getDiagramById(diagramId);

  if (!diagram) {
    return (
      <div className="my-6 rounded-lg border border-border bg-surface p-4 text-xs text-muted-foreground">
        Diagram &ldquo;{diagramId}&rdquo; not found in registry.
      </div>
    );
  }

  return (
    <div className="my-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{diagram.title}</h3>
          <p className="text-xs text-muted-foreground">{diagram.summary}</p>
        </div>
        {showLabLink && (
          <Link
            to={`/architecture?diagram=${diagram.id}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
          >
            Open in Architecture Lab
            <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      {diagram.kind === 'flow' ? (
        <FlowDiagramCanvas definition={diagram} compact={compact} height={height} />
      ) : diagram.id === 'container-vs-vm' ? (
        <ContainerVsVmDiagram />
      ) : diagram.id === 'docker-image-layers' ? (
        <ImageLayersDiagram />
      ) : null}
    </div>
  );
}
