import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getDiagramById } from '@/diagrams/registry';
import { IllustratedSpecCanvas } from '@/components/illustrations/IllustratedSpecCanvas';
import { CUSTOM_ILLUSTRATION_COMPONENTS } from '@/components/illustrations/diagrams';
import { Diagram3DOrSvgSwitch } from '@/components/three/Diagram3DOrSvgSwitch';

interface LessonDiagramProps {
  diagramId: string;
  compact?: boolean;
  height?: number;
  showLabLink?: boolean;
}

export function LessonDiagram({
  diagramId,
  showLabLink = true,
}: LessonDiagramProps) {
  const diagram = getDiagramById(diagramId);

  if (!diagram) {
    return (
      <div className="my-8 rounded-2xl bg-surface p-4 text-xs text-muted-foreground">
        Diagram &ldquo;{diagramId}&rdquo; not found in registry.
      </div>
    );
  }

  const CustomComponent = CUSTOM_ILLUSTRATION_COMPONENTS[diagram.id];

  return (
    <figure className="my-10 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-foreground">{diagram.title}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{diagram.summary}</p>
        </div>
        {showLabLink && (
          <Link
            to={`/architecture?diagram=${diagram.id}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
          >
            <span>Open in Architecture Lab</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* Frameless horizontal illustration surface expanding slightly on wide screens for readability */}
      <div className="sm:-mx-4 lg:-mx-8">
        <Diagram3DOrSvgSwitch
          diagramId={diagram.id}
          svgFallback={
            CustomComponent ? (
              <CustomComponent />
            ) : diagram.kind === 'flow' ? (
              <IllustratedSpecCanvas definition={diagram} />
            ) : null
          }
        />
      </div>
    </figure>
  );
}
