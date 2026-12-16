import { useState } from 'react';
import { Cpu, HardDrive, Layers, Monitor, Box } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StackLayer {
  id: string;
  side: 'vm' | 'container';
  label: string;
  sublabel: string;
  role: string;
  overhead: string;
}

const LAYERS: Record<string, StackLayer> = {
  'vm-apps': {
    id: 'vm-apps',
    side: 'vm',
    label: 'App A · App B · App C',
    sublabel: 'Separate Guest Workloads',
    role: 'Each application runs inside its own complete virtual machine alongside its own binaries and libraries.',
    overhead: 'App memory + Guest OS kernel overhead',
  },
  'vm-bins': {
    id: 'vm-bins',
    side: 'vm',
    label: 'Bins / Libs (Per VM)',
    sublabel: 'Duplicated User-Space Libraries',
    role: 'Every VM maintains a full root filesystem, init system, libc, and OS packages.',
    overhead: 'Hundreds of MBs–GBs per VM disk image',
  },
  'vm-guest-os': {
    id: 'vm-guest-os',
    side: 'vm',
    label: 'Guest OS 1 · Guest OS 2 · Guest OS 3',
    sublabel: 'Full Independent Kernels',
    role: 'Each VM boots its own operating system kernel, scheduler, and virtual device drivers—like building separate houses with duplicate plumbing.',
    overhead: '512 MB–2 GB+ RAM & 15–60s boot time per VM',
  },
  'vm-hypervisor': {
    id: 'vm-hypervisor',
    side: 'vm',
    label: 'Hypervisor (KVM / ESXi / Hyper-V)',
    sublabel: 'Hardware Virtualization Layer',
    role: 'Partitions physical CPU, RAM, and NICs into virtual hardware using CPU virtualization extensions (VT-x / AMD-V).',
    overhead: 'Strong hardware-enforced VM boundary',
  },
  'vm-hw': {
    id: 'vm-hw',
    side: 'vm',
    label: 'Physical Server Hardware',
    sublabel: 'CPU · RAM · NVMe · NIC',
    role: 'Underlying physical compute, memory, and networking hardware.',
    overhead: 'Shared base hardware',
  },
  'ct-apps': {
    id: 'ct-apps',
    side: 'container',
    label: 'App A · App B · App C',
    sublabel: 'Isolated Processes (PID 1)',
    role: 'Each container runs an isolated process directly on the shared host kernel—like locked apartments sharing one building foundation.',
    overhead: 'Starts in 50–500 milliseconds',
  },
  'ct-bins': {
    id: 'ct-bins',
    side: 'container',
    label: 'Container Rootfs (Image Layers)',
    sublabel: 'OverlayFS Read-Only + Upperdir',
    role: 'Only the libraries and runtime needed by that app are bundled in shared read-only image layers.',
    overhead: '10 MB–150 MB typical footprint',
  },
  'ct-runtime': {
    id: 'ct-runtime',
    side: 'container',
    label: 'Docker Engine · containerd · runc',
    sublabel: 'Namespaces & cgroups Control Plane',
    role: 'Sets up private views (PID, NET, MNT, UTS, IPC) and resource caps (CPU, RAM) per apartment.',
    overhead: 'Lightweight user-space shim (~10 MB)',
  },
  'ct-kernel': {
    id: 'ct-kernel',
    side: 'container',
    label: 'Host OS & Shared Linux Kernel',
    sublabel: 'Single Kernel for All Containers',
    role: 'All containers call into one running host Linux kernel—eliminating Guest OS boot time and duplicated kernel memory.',
    overhead: 'High server density & near-native speed',
  },
  'ct-hw': {
    id: 'ct-hw',
    side: 'container',
    label: 'Physical / Cloud Host Hardware',
    sublabel: 'CPU · RAM · NVMe · NIC',
    role: 'Underlying physical machine or cloud VM running the Linux host.',
    overhead: 'Shared base hardware',
  },
};

export function ContainerVsVmDiagram() {
  const [selectedId, setSelectedId] = useState<string>('ct-kernel');
  const [viewMode, setViewMode] = useState<'analogy' | 'stack'>('analogy');
  const selected = LAYERS[selectedId] ?? LAYERS['ct-kernel'];

  const renderLayerButton = (id: string, accentClass: string, icon: typeof Box) => {
    const layer = LAYERS[id];
    const Icon = icon;
    const isSelected = selectedId === id;
    return (
      <button
        type="button"
        onClick={() => setSelectedId(id)}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-left transition-all cursor-pointer',
          accentClass,
          isSelected
            ? 'border-brand bg-background ring-2 ring-brand/25 shadow-xs'
            : 'border-border bg-background/95 hover:border-foreground/25'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className="h-4 w-4 shrink-0 text-brand" />
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-foreground">{layer.label}</div>
            <div className="truncate font-mono text-xs text-muted-foreground">
              {layer.sublabel}
            </div>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/70 px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">
          Visualization Mode
        </span>
        <div className="inline-flex rounded-md border border-border bg-background p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('analogy')}
            className={cn(
              'rounded px-3 py-1 font-medium transition-colors cursor-pointer',
              viewMode === 'analogy'
                ? 'bg-brand text-brand-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Illustrated Analogy
          </button>
          <button
            type="button"
            onClick={() => setViewMode('stack')}
            className={cn(
              'rounded px-3 py-1 font-medium transition-colors cursor-pointer',
              viewMode === 'stack'
                ? 'bg-brand text-brand-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Kernel Stack Layers
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-border bg-diagram-grid p-4 sm:p-5">
          {viewMode === 'analogy' ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Separate Houses SVG */}
              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-foreground">
                    VMs = Separate Houses
                  </span>
                  <Badge variant="warning" className="text-xs">
                    Heavy Footprint
                  </Badge>
                </div>
                <svg viewBox="0 0 320 205" className="w-full h-auto" role="img" aria-label="Virtual machines illustrated as three separate houses each with their own plumbing and kernel foundation">
                  <rect x="10" y="168" width="300" height="28" rx="6" fill="var(--surface)" stroke="var(--border)" />
                  <text x="160" y="186" textAnchor="middle" fill="var(--foreground)" fontSize="12" fontWeight="600">
                    Physical Land + Hypervisor
                  </text>
                  {[22, 120, 218].map((x, idx) => (
                    <g
                      key={x}
                      onClick={() => setSelectedId('vm-guest-os')}
                      className="cursor-pointer"
                    >
                      <polygon points={`${x + 40},24 ${x},58 ${x + 80},58`} fill="var(--warning-subtle)" stroke="var(--warning)" strokeWidth="1.5" />
                      <rect x={x + 6} y="58" width="68" height="102" rx="4" fill="var(--background)" stroke="var(--warning)" strokeWidth="1.5" />
                      <text x={x + 40} y="82" textAnchor="middle" fill="var(--foreground)" fontSize="12" fontWeight="700">
                        App {idx + 1}
                      </text>
                      <rect x={x + 12} y="96" width="56" height="22" rx="3" fill="var(--secondary)" />
                      <text x={x + 40} y="111" textAnchor="middle" fill="var(--muted-foreground)" fontSize="11">
                        Libs
                      </text>
                      <rect x={x + 12} y="124" width="56" height="28" rx="3" fill="var(--warning-subtle)" />
                      <text x={x + 40} y="142" textAnchor="middle" fill="var(--warning)" fontSize="11" fontWeight="600">
                        Guest OS
                      </text>
                    </g>
                  ))}
                </svg>
                <p className="text-xs text-muted-foreground">
                  Every house duplicates electricity, plumbing, and foundation (full Guest OS kernel + boot time).
                </p>
              </div>

              {/* Apartment Building SVG */}
              <div className="rounded-xl border border-brand/35 bg-card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-foreground">
                    Containers = Apartment Units
                  </span>
                  <Badge variant="brand" className="text-xs">
                    Shared Kernel
                  </Badge>
                </div>
                <svg viewBox="0 0 320 205" className="w-full h-auto" role="img" aria-label="Docker containers illustrated as three isolated apartments sharing one building infrastructure and Linux kernel">
                  <rect x="24" y="24" width="272" height="104" rx="8" fill="var(--brand-subtle)" fillOpacity="0.4" stroke="var(--brand)" strokeWidth="1.5" />
                  {[36, 122, 208].map((x, idx) => (
                    <g
                      key={x}
                      onClick={() => setSelectedId('ct-apps')}
                      className="cursor-pointer"
                    >
                      <rect x={x} y="38" width="76" height="76" rx="6" fill="var(--background)" stroke="var(--brand)" strokeWidth="1.5" />
                      <text x={x + 38} y="66" textAnchor="middle" fill="var(--foreground)" fontSize="12" fontWeight="700">
                        App {idx + 1}
                      </text>
                      <text x={x + 38} y="88" textAnchor="middle" fill="var(--brand)" fontSize="11" fontWeight="600">
                        + Libs
                      </text>
                      <text x={x + 38} y="104" textAnchor="middle" fill="var(--muted-foreground)" fontSize="10">
                        Locked Unit
                      </text>
                    </g>
                  ))}
                  <g onClick={() => setSelectedId('ct-runtime')} className="cursor-pointer">
                    <rect x="24" y="134" width="272" height="26" rx="5" fill="var(--secondary)" stroke="var(--border)" />
                    <text x="160" y="151" textAnchor="middle" fill="var(--foreground)" fontSize="12" fontWeight="600">
                      Docker Engine + Namespaces / cgroups
                    </text>
                  </g>
                  <g onClick={() => setSelectedId('ct-kernel')} className="cursor-pointer">
                    <rect x="24" y="166" width="272" height="28" rx="5" fill="var(--success-subtle)" stroke="var(--success)" strokeWidth="1.5" />
                    <text x="160" y="184" textAnchor="middle" fill="var(--success)" fontSize="12" fontWeight="700">
                      Shared Host Linux Kernel
                    </text>
                  </g>
                </svg>
                <p className="text-xs text-muted-foreground">
                  Locked apartments share the building’s foundation &amp; utilities (single Linux kernel) with millisecond startup.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-2 rounded-lg border border-border bg-card/90 p-3.5">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-xs font-semibold text-foreground">
                    Virtual Machine Stack
                  </span>
                  <Badge variant="warning" className="font-mono text-xs">
                    Hardware Virtualization
                  </Badge>
                </div>
                <div className="space-y-1.5">
                  {renderLayerButton('vm-apps', 'border-l-4 border-l-cyan-500', Box)}
                  {renderLayerButton('vm-bins', 'border-l-4 border-l-slate-400', Layers)}
                  {renderLayerButton('vm-guest-os', 'border-l-4 border-l-amber-500', Monitor)}
                  {renderLayerButton('vm-hypervisor', 'border-l-4 border-l-indigo-500', Cpu)}
                  {renderLayerButton('vm-hw', 'border-l-4 border-l-slate-600', HardDrive)}
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-brand/30 bg-card/95 p-3.5">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <span className="text-xs font-semibold text-foreground">
                    Docker Container Stack
                  </span>
                  <Badge variant="brand" className="font-mono text-xs">
                    OS-Level Virtualization
                  </Badge>
                </div>
                <div className="space-y-1.5">
                  {renderLayerButton('ct-apps', 'border-l-4 border-l-cyan-500', Box)}
                  {renderLayerButton('ct-bins', 'border-l-4 border-l-brand', Layers)}
                  {renderLayerButton('ct-runtime', 'border-l-4 border-l-indigo-500', Cpu)}
                  {renderLayerButton('ct-kernel', 'border-l-4 border-l-emerald-500', Monitor)}
                  {renderLayerButton('ct-hw', 'border-l-4 border-l-slate-600', HardDrive)}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <Card>
            <CardHeader className="border-b border-border bg-surface/60 pb-3">
              <div className="flex items-center justify-between">
                <Badge
                  variant={selected.side === 'container' ? 'brand' : 'warning'}
                  className="font-mono text-xs"
                >
                  {selected.side === 'container' ? 'Container Stack' : 'VM Stack'}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">Click any layer</span>
              </div>
              <CardTitle className="pt-1 text-base">{selected.label}</CardTitle>
              <p className="font-mono text-xs text-muted-foreground">{selected.sublabel}</p>
            </CardHeader>
            <CardContent className="space-y-3 pt-4 text-sm">
              <p className="leading-relaxed text-prose">{selected.role}</p>
              <div className="rounded-lg border border-border bg-surface px-3 py-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Resource Characteristic
                </div>
                <div className="mt-1 font-mono text-xs text-foreground">
                  {selected.overhead}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
