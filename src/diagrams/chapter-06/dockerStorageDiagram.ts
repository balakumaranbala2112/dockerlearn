import { MarkerType } from '@xyflow/react';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const dockerStorageDiagram: FlowDiagramDefinition = {
  id: 'docker-storage',
  kind: 'flow',
  title: 'Container Storage Mount Types',
  chapterLabel: 'Chapter 06 · Topic 45 & 50',
  lessonUrl: '/docs/docker-volumes-and-storage/container-storage-architecture',
  summary:
    'Compares the ephemeral writable container layer against Named Volumes, Bind Mounts, and in-memory tmpfs mounts.',
  explanation:
    'Any write to a container’s default rootfs goes to its ephemeral OverlayFS upperdir and disappears on `docker rm`. To persist databases or share live source code, Docker mounts external storage paths directly into the container mount namespace.',
  nodes: [
    {
      id: 'container',
      type: 'archNode',
      position: { x: 280, y: 20 },
      data: {
        label: 'Running Container Mount Namespace',
        sublabel: '/app · /data/db · /run/secrets',
        layerTag: 'Container',
        category: 'app',
        description: 'Container processes read and write standard POSIX paths unaware of where the underlying mount lives.',
        details: ['Mounts override the underlying image directory at the target mount point.'],
      },
    },
    {
      id: 'upperdir',
      type: 'archNode',
      position: { x: 10, y: 185 },
      data: {
        label: 'Writable Layer (Upperdir)',
        sublabel: 'Ephemeral · Copy-on-Write',
        layerTag: 'Ephemeral',
        category: 'problem',
        description: 'Default container storage tier. Deleted permanently when `docker rm` executes.',
        details: ['Slower for heavy random database writes due to CoW overhead.'],
      },
    },
    {
      id: 'volume',
      type: 'archNode',
      position: { x: 240, y: 185 },
      data: {
        label: 'Docker Named Volume',
        sublabel: '/var/lib/docker/volumes/<name>/_data',
        layerTag: 'Persistent',
        category: 'solution',
        description: 'Daemon-managed persistent storage decoupled from container lifecycle—recommended for databases.',
        details: ['High native I/O performance even on Docker Desktop.', 'Supports volume drivers and backup helper containers.'],
        cliCommand: 'docker run -v mongo-data:/data/db mongo:7',
      },
    },
    {
      id: 'bind',
      type: 'archNode',
      position: { x: 470, y: 185 },
      data: {
        label: 'Bind Mount',
        sublabel: 'Host Path (e.g. ./src -> /app/src)',
        layerTag: 'Host Path',
        category: 'daemon',
        description: 'Maps a specific host directory or file straight into the container for live development hot-reload.',
        details: ['Tightly coupled to host directory structure and file permissions.'],
        cliCommand: 'docker run -v $(pwd)/src:/app/src node:22-alpine',
      },
    },
    {
      id: 'tmpfs',
      type: 'archNode',
      position: { x: 700, y: 185 },
      data: {
        label: 'tmpfs Mount',
        sublabel: 'Host RAM Only (Linux)',
        layerTag: 'In-Memory',
        category: 'runtime',
        description: 'Stores temporary sensitive tokens or scratch files strictly in volatile host RAM—never written to disk.',
        details: ['Cleared immediately when the container stops.'],
        cliCommand: 'docker run --mount type=tmpfs,dst=/tmp/cache alpine',
      },
    },
  ],
  edges: [
    { id: 'e-c-up', source: 'container', target: 'upperdir', type: 'archEdge', data: { protocol: 'Default RW' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-c-vol', source: 'container', target: 'volume', type: 'archEdge', data: { protocol: 'type=volume' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-c-bind', source: 'container', target: 'bind', type: 'archEdge', data: { protocol: 'type=bind' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-c-tmp', source: 'container', target: 'tmpfs', type: 'archEdge', data: { protocol: 'type=tmpfs' }, markerEnd: { type: MarkerType.ArrowClosed } },
  ],
  steps: [
    {
      title: 'Why Unmounted Writes Are Lost',
      description: 'Without a mount, writes land in the container’s OverlayFS upperdir and vanish when the container is removed.',
      focusedNodeId: 'upperdir',
      activeNodeIds: ['container', 'upperdir'],
      activeEdgeIds: ['e-c-up'],
    },
    {
      title: 'Named Volumes for Production State',
      description: 'Docker manages named volumes under /var/lib/docker/volumes so databases survive container replacement and upgrades.',
      focusedNodeId: 'volume',
      activeNodeIds: ['container', 'volume'],
      activeEdgeIds: ['e-c-vol'],
    },
    {
      title: 'Bind Mounts for Local Development',
      description: 'Bind mounts expose host source folders directly inside the container for instant hot-reloading.',
      focusedNodeId: 'bind',
      activeNodeIds: ['container', 'bind'],
      activeEdgeIds: ['e-c-bind'],
    },
    {
      title: 'tmpfs for Sensitive Scratch Data',
      description: 'tmpfs keeps transient secrets or cache data strictly in host memory without touching persistent disk.',
      focusedNodeId: 'tmpfs',
      activeNodeIds: ['container', 'tmpfs'],
      activeEdgeIds: ['e-c-tmp'],
    },
  ],
};
