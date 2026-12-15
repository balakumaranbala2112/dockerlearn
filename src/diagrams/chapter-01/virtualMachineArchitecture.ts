import { MarkerType } from '@xyflow/react';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const virtualMachineArchitectureDiagram: FlowDiagramDefinition = {
  id: 'virtual-machine-architecture',
  kind: 'flow',
  title: 'Virtual Machine Architecture',
  chapterLabel: 'Chapter 01 · Topic 05',
  lessonUrl: '/docs/why-docker-exists/virtual-machine-architecture',
  summary:
    'Hardware virtualization splits one physical server into isolated virtual machines, each booting its own full Guest OS kernel.',
  explanation:
    'A hypervisor (Type-1 bare-metal or Type-2 hosted) virtualizes CPU, memory, and I/O devices so multiple independent Guest Operating Systems run safely side by side. While isolation is strong, every VM pays the RAM, disk, and boot-time cost of an entire operating system.',
  nodes: [
    {
      id: 'hardware',
      type: 'archNode',
      position: { x: 290, y: 20 },
      data: {
        label: 'Physical Hardware',
        sublabel: 'CPU · RAM · Storage · NIC',
        layerTag: 'Hardware',
        category: 'hardware',
        tooltip: 'Bare-metal server compute, memory, and networking resources.',
        description:
          'The underlying physical server providing x86_64/ARM64 cores, physical RAM pages, NVMe storage, and network interfaces.',
        details: [
          'Hardware virtualization extensions (Intel VT-x / AMD-V) allow safe guest kernel execution.',
          'Resources are statically or dynamically carved up by the hypervisor.',
        ],
      },
    },
    {
      id: 'hypervisor',
      type: 'archNode',
      position: { x: 290, y: 140 },
      data: {
        label: 'Hypervisor',
        sublabel: 'KVM · ESXi · Hyper-V · VirtualBox',
        layerTag: 'Virt Layer',
        category: 'runtime',
        tooltip: 'Allocates vCPUs, virtual memory, and virtual devices to each VM.',
        description:
          'Software or firmware layer that abstracts physical hardware into isolated virtual machines.',
        details: [
          'Type-1 (KVM, ESXi) runs directly on hardware; Type-2 (VirtualBox) runs atop a host OS.',
          'Enforces strict hardware-level isolation between guest VMs.',
        ],
      },
    },
    {
      id: 'guest-1',
      type: 'archNode',
      position: { x: 20, y: 270 },
      data: {
        label: 'Guest OS 1',
        sublabel: 'Ubuntu 24.04 Kernel + Init',
        layerTag: 'Guest OS',
        category: 'os',
        tooltip: 'Full independent OS kernel, systemd, and system libraries.',
        description:
          'Complete virtualized operating system with its own kernel, memory management, and device drivers.',
        details: [
          'Boots through BIOS/UEFI -> kernel -> init/systemd (15–60 seconds).',
          'Reserves dedicated RAM even when Application 1 is idle.',
        ],
      },
    },
    {
      id: 'guest-2',
      type: 'archNode',
      position: { x: 290, y: 270 },
      data: {
        label: 'Guest OS 2',
        sublabel: 'Alpine / Debian Kernel',
        layerTag: 'Guest OS',
        category: 'os',
        description:
          'Second isolated guest OS capable of running a completely different kernel version or distribution.',
        details: [
          'Maintains its own virtual disk image (several GBs) and network stack.',
          'Requires separate OS patching and security maintenance.',
        ],
      },
    },
    {
      id: 'guest-3',
      type: 'archNode',
      position: { x: 560, y: 270 },
      data: {
        label: 'Guest OS 3',
        sublabel: 'Windows / Linux Kernel',
        layerTag: 'Guest OS',
        category: 'os',
        description:
          'Third independent guest OS running on the same physical server.',
        details: [
          'Can even run a different OS family (e.g., Windows Guest on Linux KVM host).',
          'Duplicated OS overhead limits server density compared to containers.',
        ],
      },
    },
    {
      id: 'apps-1',
      type: 'archNode',
      position: { x: 20, y: 400 },
      data: {
        label: 'Applications (VM 1)',
        sublabel: 'Node.js API + Bins/Libs',
        layerTag: 'User Space',
        category: 'app',
        description:
          'Application binaries and runtime libraries installed inside Guest OS 1.',
        details: [
          'Fully isolated from Applications in VM 2 and VM 3.',
        ],
      },
    },
    {
      id: 'apps-2',
      type: 'archNode',
      position: { x: 290, y: 400 },
      data: {
        label: 'Applications (VM 2)',
        sublabel: 'PostgreSQL + Bins/Libs',
        layerTag: 'User Space',
        category: 'app',
        description:
          'Database workload running inside Guest OS 2 with its own dedicated virtual disk.',
        details: [
          'Communicates with VM 1 over virtualized network bridges.',
        ],
      },
    },
    {
      id: 'apps-3',
      type: 'archNode',
      position: { x: 560, y: 400 },
      data: {
        label: 'Applications (VM 3)',
        sublabel: 'Worker Service + Bins/Libs',
        layerTag: 'User Space',
        category: 'app',
        description:
          'Background worker process executing inside Guest OS 3.',
        details: [
          'Each VM duplicates kernel, libc, and base OS user-space binaries.',
        ],
      },
    },
  ],
  edges: [
    {
      id: 'e-hw-hv',
      source: 'hardware',
      target: 'hypervisor',
      type: 'archEdge',
      data: { protocol: 'VT-x / AMD-V' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-hv-g1',
      source: 'hypervisor',
      target: 'guest-1',
      type: 'archEdge',
      data: { protocol: 'vCPU / vRAM' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-hv-g2',
      source: 'hypervisor',
      target: 'guest-2',
      type: 'archEdge',
      data: { protocol: 'vCPU / vRAM' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-hv-g3',
      source: 'hypervisor',
      target: 'guest-3',
      type: 'archEdge',
      data: { protocol: 'vCPU / vRAM' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-g1-a1',
      source: 'guest-1',
      target: 'apps-1',
      type: 'archEdge',
      data: { protocol: 'Syscalls' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-g2-a2',
      source: 'guest-2',
      target: 'apps-2',
      type: 'archEdge',
      data: { protocol: 'Syscalls' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-g3-a3',
      source: 'guest-3',
      target: 'apps-3',
      type: 'archEdge',
      data: { protocol: 'Syscalls' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
  ],
  steps: [
    {
      title: 'Physical Server Foundation',
      description: 'Physical CPU, RAM, disk, and NIC sit at the bottom of the virtualization stack.',
      focusedNodeId: 'hardware',
      activeNodeIds: ['hardware'],
      activeEdgeIds: [],
    },
    {
      title: 'Hypervisor Partitions Hardware',
      description: 'The hypervisor uses hardware virtualization extensions to expose virtual machines.',
      focusedNodeId: 'hypervisor',
      activeNodeIds: ['hardware', 'hypervisor'],
      activeEdgeIds: ['e-hw-hv'],
    },
    {
      title: 'Full Guest OS Per VM',
      description: 'Each VM boots a separate Guest OS kernel—duplicating memory, disk, and boot time.',
      focusedNodeId: 'guest-1',
      activeNodeIds: ['hypervisor', 'guest-1', 'guest-2', 'guest-3'],
      activeEdgeIds: ['e-hv-g1', 'e-hv-g2', 'e-hv-g3'],
    },
    {
      title: 'Applications Run Inside Guest OS',
      description: 'Apps make syscalls to their Guest OS kernel, which the hypervisor translates to physical hardware.',
      focusedNodeId: 'apps-1',
      activeNodeIds: ['guest-1', 'guest-2', 'guest-3', 'apps-1', 'apps-2', 'apps-3'],
      activeEdgeIds: ['e-g1-a1', 'e-g2-a2', 'e-g3-a3'],
    },
  ],
};
