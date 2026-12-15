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
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { ArchNode, ArchNodeCategory } from './types';
import { cn } from '@/lib/utils';

const CATEGORY_STYLES: Record<
  ArchNodeCategory,
  { accent: string; badge: string; icon: typeof Box }
> = {
  client: {
    accent: 'border-l-sky-500',
    badge: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25',
    icon: Terminal,
  },
  daemon: {
    accent: 'border-l-brand',
    badge: 'bg-brand-subtle text-brand border-brand/25',
    icon: Server,
  },
  runtime: {
    accent: 'border-l-indigo-500',
    badge: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25',
    icon: Layers,
  },
  kernel: {
    accent: 'border-l-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    icon: Cpu,
  },
  hardware: {
    accent: 'border-l-slate-500',
    badge: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25',
    icon: HardDrive,
  },
  os: {
    accent: 'border-l-amber-500',
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
    icon: Monitor,
  },
  app: {
    accent: 'border-l-cyan-500',
    badge: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
    icon: Box,
  },
  registry: {
    accent: 'border-l-violet-500',
    badge: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25',
    icon: Database,
  },
  problem: {
    accent: 'border-l-rose-500',
    badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
    icon: AlertCircle,
  },
  solution: {
    accent: 'border-l-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    icon: ShieldCheck,
  },
};

export function ArchitectureNode({ data, selected }: NodeProps<ArchNode>) {
  const [hovered, setHovered] = useState(false);
  const style = CATEGORY_STYLES[data.category] ?? CATEGORY_STYLES.app;
  const Icon = style.icon;
  const isActive = selected || data.isHighlighted;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'relative min-w-[210px] max-w-[250px] rounded-lg border border-l-4 bg-card px-3.5 py-2.5 text-card-foreground shadow-xs transition-all',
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
        <div className="flex items-center gap-2 min-w-0">
          <div className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded border', style.badge)}>
            <Icon className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-foreground">{data.label}</div>
            {data.sublabel && (
              <div className="truncate font-mono text-[10px] text-muted-foreground">
                {data.sublabel}
              </div>
            )}
          </div>
        </div>
        <span
          className={cn(
            'shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase',
            style.badge
          )}
        >
          {data.layerTag}
        </span>
      </div>

      {hovered && data.tooltip && (
        <div className="pointer-events-none absolute -top-2 left-1/2 z-20 w-56 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-popover px-2.5 py-1.5 text-[11px] leading-snug text-popover-foreground shadow-md">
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
