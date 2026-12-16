import { useState } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import {
  AlertCircle,
  Box,
  Cpu,
  Database,
  HardDrive,
  Layers,
  Monitor,
  Network,
  Server,
  Shield,
  ShieldCheck,
  Terminal,
  Workflow,
} from 'lucide-react';
import type { ArchNode, ArchNodeCategory } from './types';
import { cn } from '@/lib/utils';

const CATEGORY_STYLES: Record<
  ArchNodeCategory,
  { accent: string; badge: string; icon: typeof Box }
> = {
  client: {
    accent: 'border-l-sky-600 dark:border-l-sky-400',
    badge: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
    icon: Terminal,
  },
  daemon: {
    accent: 'border-l-indigo-600 dark:border-l-indigo-400',
    badge: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    icon: Server,
  },
  runtime: {
    accent: 'border-l-violet-600 dark:border-l-violet-400',
    badge: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
    icon: Layers,
  },
  kernel: {
    accent: 'border-l-teal-600 dark:border-l-teal-400',
    badge: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/30',
    icon: Cpu,
  },
  hardware: {
    accent: 'border-l-slate-600 dark:border-l-slate-400',
    badge: 'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/30',
    icon: HardDrive,
  },
  os: {
    accent: 'border-l-amber-600 dark:border-l-amber-400',
    badge: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30',
    icon: Monitor,
  },
  app: {
    accent: 'border-l-cyan-600 dark:border-l-cyan-400',
    badge: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    icon: Box,
  },
  registry: {
    accent: 'border-l-purple-600 dark:border-l-purple-400',
    badge: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30',
    icon: Database,
  },
  problem: {
    accent: 'border-l-rose-600 dark:border-l-rose-400',
    badge: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
    icon: AlertCircle,
  },
  solution: {
    accent: 'border-l-emerald-600 dark:border-l-emerald-400',
    badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    icon: ShieldCheck,
  },
  network: {
    accent: 'border-l-emerald-600 dark:border-l-emerald-400',
    badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    icon: Network,
  },
  storage: {
    accent: 'border-l-amber-600 dark:border-l-amber-400',
    badge: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30',
    icon: Database,
  },
  security: {
    accent: 'border-l-rose-600 dark:border-l-rose-400',
    badge: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
    icon: Shield,
  },
  compose: {
    accent: 'border-l-orange-600 dark:border-l-orange-400',
    badge: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/30',
    icon: Workflow,
  },
};

export function ArchitectureNode({ data, selected }: NodeProps<ArchNode>) {
  const [hovered, setHovered] = useState(false);
  const style = CATEGORY_STYLES[data.category] ?? CATEGORY_STYLES.app;
  const Icon = style.icon;
  const isActive = selected || data.isHighlighted;

  return (
    <div
      tabIndex={0}
      role="button"
      aria-label={`${data.label}: ${data.description}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'relative w-[250px] rounded-lg border border-l-4 bg-card px-3.5 py-2.5 text-card-foreground shadow-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        style.accent,
        isActive
          ? 'border-brand ring-2 ring-brand/25 shadow-sm'
          : 'border-border hover:border-foreground/30',
        data.isDimmed && !isActive && 'opacity-45'
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2 !w-2 !border-background !bg-brand"
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!h-2 !w-2 !border-background !bg-brand"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded border', style.badge)}>
            <Icon className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-foreground">{data.label}</div>
            {data.sublabel && (
              <div className="truncate font-mono text-xs text-muted-foreground">
                {data.sublabel}
              </div>
            )}
          </div>
        </div>
        <span
          className={cn(
            'shrink-0 rounded border px-1.5 py-0.5 font-mono text-xs font-medium',
            style.badge
          )}
        >
          {data.layerTag}
        </span>
      </div>

      {hovered && data.tooltip && (
        <div className="pointer-events-none absolute -top-2 left-1/2 z-20 w-60 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-popover px-3 py-2 text-xs leading-snug text-popover-foreground shadow-md">
          {data.tooltip}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2 !w-2 !border-background !bg-brand"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!h-2 !w-2 !border-background !bg-brand"
      />
    </div>
  );
}
