import { MarkerType } from '@xyflow/react';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const containerIsolationDiagram: FlowDiagramDefinition = {
  id: 'container-isolation',
  kind: 'flow',
  title: 'Container Isolation: Namespaces, cgroups & OverlayFS',
  chapterLabel: 'Chapter 04 · Topic 31',
  lessonUrl: '/docs/docker-containers/container-isolation',
  summary:
    'Shows how Linux namespaces isolate kernel views while cgroups enforce CPU, memory, and PID resource quotas.',
  explanation:
    'A container is not a mini-VM; it is a Linux process wrapped in kernel namespaces (controlling what it can see), cgroups v2 (controlling how much hardware it can consume), and an OverlayFS root filesystem.',
  nodes: [
    {
      id: 'process',
      type: 'archNode',
      position: { x: 260, y: 20 },
      data: {
        label: 'Container Process (PID 1)',
        sublabel: 'Host PID 18492 -> NS PID 1',
        layerTag: 'Process',
        category: 'app',
        description: 'Inside its PID namespace the app thinks it is PID 1; on the host it is a normal kernel process.',
        details: ['Handles SIGTERM on `docker stop`.', 'Cannot see host processes outside its PID namespace.'],
        cliCommand: 'docker top my-container',
      },
    },
    {
      id: 'namespaces',
      type: 'archNode',
      position: { x: 20, y: 165 },
      data: {
        label: 'Linux Namespaces',
        sublabel: 'PID · NET · MNT · UTS · IPC · USER',
        layerTag: 'Visibility',
        category: 'kernel',
        description: 'Partitions kernel global resources so each container gets its own process tree, network stack, and mount table.',
        details: [
          'NET gives private eth0, loopback, and routing tables.',
          'MNT gives a private root filesystem (OverlayFS).',
        ],
      },
    },
    {
      id: 'cgroups',
      type: 'archNode',
      position: { x: 280, y: 165 },
      data: {
        label: 'Control Groups (cgroups v2)',
        sublabel: '--memory · --cpus · --pids-limit',
        layerTag: 'Limits',
        category: 'runtime',
        description: 'Meters and enforces hard caps on RAM, CPU quota, block I/O, and fork counts.',
        details: [
          'Exceeding `--memory` triggers the kernel OOM killer (exit code 137).',
          'Prevents one runaway container from starving the host.',
        ],
        cliCommand: 'docker run --memory=512m --cpus=1.5 node:22-alpine',
      },
    },
    {
      id: 'overlayfs',
      type: 'archNode',
      position: { x: 540, y: 165 },
      data: {
        label: 'OverlayFS Rootfs',
        sublabel: 'lowerdir (RO) + upperdir (RW)',
        layerTag: 'Filesystem',
        category: 'daemon',
        description: 'Merges read-only image layers beneath a thin writable container layer.',
        details: ['Writes trigger Copy-on-Write (copy-up) into upperdir.'],
      },
    },
    {
      id: 'kernel',
      type: 'archNode',
      position: { x: 280, y: 315 },
      data: {
        label: 'Shared Host Linux Kernel',
        sublabel: 'Syscall Execution',
        layerTag: 'Host Kernel',
        category: 'os',
        description: 'All container processes invoke system calls directly against the single host Linux kernel.',
        details: ['Filtered by default Docker seccomp profile blocking ~44 dangerous syscalls.'],
      },
    },
  ],
  edges: [
    { id: 'e-p-ns', source: 'process', target: 'namespaces', type: 'archEdge', data: { protocol: 'Isolates View' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-p-cg', source: 'process', target: 'cgroups', type: 'archEdge', data: { protocol: 'Caps Usage' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-p-ov', source: 'process', target: 'overlayfs', type: 'archEdge', data: { protocol: 'Rootfs Mount' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-ns-k', source: 'namespaces', target: 'kernel', type: 'archEdge', data: { protocol: 'Kernel API' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-cg-k', source: 'cgroups', target: 'kernel', type: 'archEdge', data: { protocol: 'Accounting' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-ov-k', source: 'overlayfs', target: 'kernel', type: 'archEdge', data: { protocol: 'VFS' }, markerEnd: { type: MarkerType.ArrowClosed } },
  ],
  steps: [
    {
      title: 'Isolated Process Namespace',
      description: 'Linux namespaces ensure the container process sees only its own PIDs, network interfaces, and filesystem mounts.',
      focusedNodeId: 'namespaces',
      activeNodeIds: ['process', 'namespaces', 'kernel'],
      activeEdgeIds: ['e-p-ns', 'e-ns-k'],
    },
    {
      title: 'Resource Metering via cgroups',
      description: 'cgroups v2 enforce CPU time slices and memory hard caps to prevent noisy-neighbor outages.',
      focusedNodeId: 'cgroups',
      activeNodeIds: ['process', 'cgroups', 'kernel'],
      activeEdgeIds: ['e-p-cg', 'e-cg-k'],
    },
    {
      title: 'Copy-on-Write Rootfs',
      description: 'OverlayFS provides an isolated writable layer above shared immutable image layers.',
      focusedNodeId: 'overlayfs',
      activeNodeIds: ['process', 'overlayfs', 'kernel'],
      activeEdgeIds: ['e-p-ov', 'e-ov-k'],
    },
  ],
};
