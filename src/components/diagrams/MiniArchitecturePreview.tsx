import { useState } from 'react';
import { ArrowDown, Terminal, Cpu, Layers, Box, Server } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PipelineNode {
  id: string;
  label: string;
  sublabel: string;
  protocol: string;
  role: string;
  icon: typeof Terminal;
}

const PIPELINE_NODES: PipelineNode[] = [
  {
    id: 'cli',
    label: 'Docker CLI',
    sublabel: 'docker run nginx',
    protocol: 'REST API over /var/run/docker.sock',
    role: 'Parses user flags and sends HTTP requests to the Docker Engine API.',
    icon: Terminal,
  },
  {
    id: 'daemon',
    label: 'Docker Daemon (dockerd)',
    sublabel: 'Image & Network Manager',
    protocol: 'gRPC to containerd',
    role: 'Manages images, volumes, networks, and delegates container lifecycle execution.',
    icon: Server,
  },
  {
    id: 'containerd',
    label: 'containerd',
    sublabel: 'High-Level Runtime',
    protocol: 'OCI Runtime Spec (config.json)',
    role: 'Pulls image blobs, unpacks rootfs snapshots, and supervises containerd-shim.',
    icon: Layers,
  },
  {
    id: 'runc',
    label: 'runc',
    sublabel: 'OCI Low-Level Runtime',
    protocol: 'Linux clone() & cgroups syscalls',
    role: 'Configures Linux namespaces and cgroups, spawns the container process, then exits.',
    icon: Cpu,
  },
  {
    id: 'container',
    label: 'Isolated Container',
    sublabel: 'PID 1 · OverlayFS · veth0',
    protocol: 'Shared Host Linux Kernel',
    role: 'Runs the isolated workload directly on the host kernel with no guest OS overhead.',
    icon: Box,
  },
];

export function MiniArchitecturePreview() {
  const [selectedId, setSelectedId] = useState<string>('daemon');
  const selected = PIPELINE_NODES.find((n) => n.id === selectedId) ?? PIPELINE_NODES[0];

  return (
    <div className="rounded-lg border border-border bg-card shadow-xs overflow-hidden">
      <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-brand" />
          <span className="font-mono text-xs font-medium text-foreground">
            docker-engine-flow.diagram
          </span>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">
          Click a layer to inspect
        </span>
      </div>

      <div className="bg-diagram-grid p-4 sm:p-5">
        <div className="space-y-1.5">
          {PIPELINE_NODES.map((node, idx) => {
            const Icon = node.icon;
            const isSelected = node.id === selected.id;
            return (
              <div key={node.id} className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-md border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                    isSelected
                      ? 'border-brand bg-background shadow-xs ring-1 ring-brand/30'
                      : 'border-border bg-background/90 hover:border-foreground/25'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded border',
                        isSelected
                          ? 'border-brand/30 bg-brand-subtle text-brand'
                          : 'border-border bg-surface text-muted-foreground'
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground truncate">
                        {node.label}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground truncate">
                        {node.sublabel}
                      </div>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'ml-2 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px]',
                      isSelected
                        ? 'bg-brand-subtle text-brand font-medium'
                        : 'bg-surface text-muted-foreground'
                    )}
                  >
                    L{idx + 1}
                  </span>
                </button>
                {idx < PIPELINE_NODES.length - 1 && (
                  <div className="flex items-center gap-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                    <ArrowDown className="h-3 w-3 text-brand/70" />
                    <span>{node.protocol}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border bg-surface/80 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold text-brand">
            {selected.label}
          </span>
          <span className="font-mono text-[10px] text-muted-foreground">
            {selected.protocol}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{selected.role}</p>
      </div>
    </div>
  );
}
