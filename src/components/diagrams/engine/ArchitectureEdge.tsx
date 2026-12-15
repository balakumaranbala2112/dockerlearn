import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import type { ArchEdge } from './types';
import { cn } from '@/lib/utils';

export function ArchitectureEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  data,
}: EdgeProps<ArchEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 8,
  });

  const isHighlighted = data?.isHighlighted ?? false;
  const isDimmed = data?.isDimmed ?? false;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: isHighlighted ? 'var(--brand)' : 'var(--border)',
          strokeWidth: isHighlighted ? 2.2 : 1.5,
          strokeDasharray: isHighlighted ? '6 4' : undefined,
          opacity: isDimmed && !isHighlighted ? 0.35 : 1,
          animation: isHighlighted ? 'dashdraw 0.6s linear infinite' : undefined,
        }}
      />
      {data?.protocol && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className={cn(
              'rounded border px-1.5 py-0.5 font-mono text-[10px] shadow-2xs transition-opacity',
              isHighlighted
                ? 'border-brand/40 bg-brand-subtle text-brand font-medium'
                : 'border-border bg-background/95 text-muted-foreground',
              isDimmed && !isHighlighted && 'opacity-40'
            )}
          >
            {data.protocol}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
