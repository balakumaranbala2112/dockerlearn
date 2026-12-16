import { Suspense, lazy, useState, type ReactNode } from 'react';
import { Box, Layers } from 'lucide-react';
import { useScene3DCapability } from '@/hooks/useScene3DCapability';
import { WebGLSafeBoundary } from './WebGLSafeBoundary';

const LazyExplodedLayersScene3D = lazy(() =>
  import('./ExplodedLayersScene3D').then((m) => ({
    default: m.ExplodedLayersScene3D,
  }))
);

const LazyContainerVsVmScene3D = lazy(() =>
  import('./ContainerVsVmScene3D').then((m) => ({
    default: m.ContainerVsVmScene3D,
  }))
);

export function Diagram3DOrSvgSwitch({
  diagramId,
  svgFallback,
}: {
  diagramId: string;
  svgFallback: ReactNode;
}) {
  const { canRender3D } = useScene3DCapability();
  const supports3D = diagramId === 'docker-image-layers' || diagramId === 'container-vs-vm';
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');

  if (!supports3D || !canRender3D) {
    return <>{svgFallback}</>;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-1.5">
        <div
          role="group"
          aria-label="Diagram render mode"
          className="inline-flex rounded-full bg-surface p-1"
        >
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            aria-pressed={viewMode === '3d'}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === '3d'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            <span>3D Interactive</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('2d')}
            aria-pressed={viewMode === '2d'}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === '2d'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>2D Illustration</span>
          </button>
        </div>
      </div>

      {viewMode === '2d' ? (
        svgFallback
      ) : (
        <WebGLSafeBoundary fallback={svgFallback}>
          <Suspense fallback={svgFallback}>
            {diagramId === 'docker-image-layers' ? (
              <LazyExplodedLayersScene3D />
            ) : (
              <LazyContainerVsVmScene3D />
            )}
          </Suspense>
        </WebGLSafeBoundary>
      )}
    </div>
  );
}
