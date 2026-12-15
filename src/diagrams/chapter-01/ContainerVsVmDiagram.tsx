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
    role: 'Each application runs inside its own full virtual machine alongside its own binaries and libraries.',
    overhead: 'Application payload + guest OS memory',
  },
  'vm-bins': {
    id: 'vm-bins',
    side: 'vm',
    label: 'Bins / Libs (Per VM)',
    sublabel: 'Duplicated User-Space Libraries',
    role: 'Each VM maintains a complete root filesystem, init system, libc, and package dependencies.',
    overhead: 'Hundreds of MBs per VM disk image',
  },
  'vm-guest-os': {
    id: 'vm-guest-os',
    side: 'vm',
    label: 'Guest OS 1 · Guest OS 2 · Guest OS 3',
    sublabel: 'Full Independent Kernels',
    role: 'Every VM boots its own complete operating system kernel, scheduler, network stack, and virtual devices.',
    overhead: '512 MB – 2 GB+ RAM & 15–60s boot time per VM',
  },
  'vm-hypervisor': {
    id: 'vm-hypervisor',
    side: 'vm',
    label: 'Hypervisor (KVM / ESXi / Hyper-V)',
    sublabel: 'Hardware Virtualization Layer',
    role: 'Allocates virtual CPUs (vCPU), virtual RAM, and virtual NICs using CPU extensions (VT-x / AMD-V).',
    overhead: 'Strong hardware-enforced boundary',
  },
  'vm-hw': {
    id: 'vm-hw',
    side: 'vm',
    label: 'Physical Hardware',
    sublabel: 'CPU · RAM · NVMe · NIC',
    role: 'Bare-metal server resources partitioned across guest VMs by the hypervisor.',
    overhead: 'Base infrastructure',
  },
  'ct-apps': {
    id: 'ct-apps',
    side: 'container',
    label: 'App A · App B · App C',
    sublabel: 'Isolated Processes (PID 1)',
    role: 'Each container runs an isolated application process directly on the host kernel without booting a guest OS.',
    overhead: 'Startup in milliseconds',
  },
  'ct-bins': {
    id: 'ct-bins',
    side: 'container',
    label: 'Container Rootfs (Image Layers)',
    sublabel: 'OverlayFS Read-Only + Upperdir',
    role: 'Only the libraries and runtime needed by that app are packaged in shared read-only image layers.',
    overhead: '10 MB – 150 MB typical footprint',
  },
  'ct-runtime': {
    id: 'ct-runtime',
    side: 'container',
    label: 'Docker Engine · containerd · runc',
    sublabel: 'Namespaces & cgroups Control Plane',
    role: 'Configures Linux PID, NET, MNT, UTS, IPC namespaces and cgroups CPU/memory limits for each container.',
    overhead: 'Minimal user-space shim (~10 MB)',
  },
  'ct-kernel': {
    id: 'ct-kernel',
    side: 'container',
    label: 'Host OS & Shared Linux Kernel',
    sublabel: 'Single Kernel for All Containers',
    role: 'All containers make system calls directly to the single host Linux kernel—no guest OS boot required.',
    overhead: 'Shared kernel reduces RAM waste dramatically',
  },
  'ct-hw': {
    id: 'ct-hw',
    side: 'container',
    label: 'Physical / Cloud Host Hardware',
    sublabel: 'CPU · RAM · NVMe · NIC',
    role: 'Underlying physical host or cloud VM providing compute, storage, and network interfaces.',
    overhead: 'Base infrastructure',
  },
};

export function ContainerVsVmDiagram() {
  const [selectedId, setSelectedId] = useState<string>('ct-kernel');
  const selected = LAYERS[selectedId] ?? LAYERS['ct-kernel'];

  const renderLayerButton = (
    id: string,
    accentClass: string,
    icon: typeof Box
  ) => {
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
          <Icon className="h-3.5 w-3.5 shrink-0 text-brand" />
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-foreground">{layer.label}</div>
            <div className="truncate font-mono text-[10px] text-muted-foreground">
              {layer.sublabel}
            </div>
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="lg:col-span-8 rounded-lg border border-border bg-diagram-grid p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* VM Stack */}
          <div className="space-y-2 rounded-lg border border-border bg-card/85 p-3.5">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-xs font-semibold text-foreground">
                Virtual Machine Stack
              </span>
              <Badge variant="warning" className="font-mono text-[10px]">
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

          {/* Container Stack */}
          <div className="space-y-2 rounded-lg border border-brand/30 bg-card/90 p-3.5">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-xs font-semibold text-foreground">
                Docker Container Stack
              </span>
              <Badge variant="brand" className="font-mono text-[10px]">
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
      </div>

      {/* Inspector */}
      <div className="lg:col-span-4 space-y-4">
        <Card>
          <CardHeader className="border-b border-border bg-surface/60 pb-3">
            <div className="flex items-center justify-between">
              <Badge variant={selected.side === 'container' ? 'brand' : 'warning'} className="font-mono text-[10px]">
                {selected.side === 'container' ? 'Container Stack' : 'VM Stack'}
              </Badge>
              <span className="font-mono text-[10px] text-muted-foreground">Click any layer</span>
            </div>
            <CardTitle className="pt-1 text-sm">{selected.label}</CardTitle>
            <p className="font-mono text-[11px] text-muted-foreground">{selected.sublabel}</p>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-xs">
            <p className="leading-relaxed text-muted-foreground">{selected.role}</p>
            <div className="rounded border border-border bg-surface px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Resource Characteristic
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-foreground">
                {selected.overhead}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
