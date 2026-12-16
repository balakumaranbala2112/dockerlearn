import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import { useReducedMotion } from 'framer-motion';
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
  const prefersReducedMotion = useReducedMotion();

  const [edgePath, labelX, labelY] = data?.curved
    ? getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
      })
    : getSmoothStepPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        borderRadius: 10,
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
          strokeWidth: isHighlighted ? 2.4 : 1.6,
          strokeDasharray: isHighlighted && !prefersReducedMotion ? '6 4' : undefined,
          opacity: isDimmed && !isHighlighted ? 0.35 : 1,
          animation:
            isHighlighted && !prefersReducedMotion ? 'dashdraw 0.65s linear infinite' : undefined,
        }}
      />

      {isHighlighted && !prefersReducedMotion && (
        <circle r="4" fill="var(--brand)">
          <animateMotion dur="1.8s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}

      {data?.protocol && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className={cn(
              'rounded border px-2 py-0.5 font-mono text-xs shadow-2xs transition-opacity',
              isHighlighted
                ? 'border-brand/40 bg-brand-subtle text-brand font-semibold'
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
