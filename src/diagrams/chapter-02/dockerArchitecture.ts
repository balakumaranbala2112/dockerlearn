import { MarkerType } from '@xyflow/react';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const dockerArchitectureDiagram: FlowDiagramDefinition = {
  id: 'docker-architecture',
  kind: 'flow',
  title: 'Docker Engine Architecture',
  chapterLabel: 'Chapter 02 · Topic 11',
  lessonUrl: '/docs/docker-fundamentals/docker-architecture',
  summary:
    'Traces a `docker run` command from the Docker CLI across dockerd, containerd, containerd-shim, and runc down to an isolated container.',
  explanation:
    'Docker uses a modular client-server and runtime stack. The CLI speaks HTTP/REST to dockerd, dockerd delegates container lifecycle over gRPC to containerd, and containerd invokes the OCI low-level runtime runc to configure Linux namespaces and cgroups before handing off process supervision to containerd-shim.',
  nodes: [
    {
      id: 'cli',
      type: 'archNode',
      position: { x: 250, y: 15 },
      data: {
        label: 'Docker CLI',
        sublabel: 'docker run -d -p 8080:80 nginx',
        layerTag: 'Client',
        category: 'client',
        tooltip: 'Parses flags and sends REST API calls to dockerd.',
        description:
          'Lightweight command-line client that translates developer commands into Docker Engine REST API requests.',
        details: [
          'Connects via local Unix socket (/var/run/docker.sock) or remote TCP/SSH.',
          'Never creates containers directly.',
        ],
        cliCommand: 'docker run -d --name web -p 8080:80 nginx:alpine',
      },
    },
    {
      id: 'daemon',
      type: 'archNode',
      position: { x: 250, y: 135 },
      data: {
        label: 'Docker Daemon (dockerd)',
        sublabel: 'Engine Control Plane',
        layerTag: 'Daemon',
        category: 'daemon',
        tooltip: 'Manages images, BuildKit, bridge networks, volumes, and API routing.',
        description:
          'Persistent background server orchestrating high-level Docker resources (images, networks, volumes, builds).',
        details: [
          'Exposes the versioned REST API.',
          'If an image is missing locally, triggers a pull from the configured registry.',
        ],
        cliCommand: 'docker info',
      },
    },
    {
      id: 'registry',
      type: 'archNode',
      position: { x: 560, y: 135 },
      data: {
        label: 'Docker Registry (Hub)',
        sublabel: 'Manifests & Layer Blobs',
        layerTag: 'Registry',
        category: 'registry',
        tooltip: 'Remote OCI image distribution service.',
        description:
          'Stores image manifests and content-addressable compressed layer tarballs fetched during pull.',
        details: [
          'Supports Docker Hub, GHCR, AWS ECR, and private registries.',
        ],
        cliCommand: 'docker pull nginx:alpine',
      },
    },
    {
      id: 'containerd',
      type: 'archNode',
      position: { x: 250, y: 260 },
      data: {
        label: 'containerd',
        sublabel: 'High-Level Supervisor',
        layerTag: 'Supervisor',
        category: 'runtime',
        tooltip: 'Manages OCI snapshots, image unpacking, and shim lifecycle.',
        description:
          'CNCF graduated container runtime daemon responsible for pulling blobs, preparing OverlayFS snapshots, and supervising containers.',
        details: [
          'Receives gRPC calls from dockerd.',
          'Spawns an independent `containerd-shim` process for each container.',
        ],
      },
    },
    {
      id: 'shim',
      type: 'archNode',
      position: { x: 560, y: 260 },
      data: {
        label: 'containerd-shim',
        sublabel: 'Daemonless Parent Process',
        layerTag: 'Shim',
        category: 'runtime',
        tooltip: 'Keeps container stdio open even if dockerd restarts.',
        description:
          'Lightweight per-container supervisor that holds stdio pipes and reports container exit codes back to containerd.',
        details: [
          'Allows upgrading or restarting dockerd/containerd without killing running containers.',
        ],
      },
    },
    {
      id: 'runc',
      type: 'archNode',
      position: { x: 250, y: 385 },
      data: {
        label: 'runc',
        sublabel: 'OCI Low-Level Runtime',
        layerTag: 'OCI Runtime',
        category: 'kernel',
        tooltip: 'Invokes Linux clone() and cgroups syscalls, then exits.',
        description:
          'Reference implementation of the Open Container Initiative (OCI) runtime specification.',
        details: [
          'Reads config.json + unpacked rootfs bundle.',
          'Configures namespaces and cgroups, forks the container process, and exits immediately.',
        ],
      },
    },
    {
      id: 'container',
      type: 'archNode',
      position: { x: 250, y: 505 },
      data: {
        label: 'Container (PID 1)',
        sublabel: 'Isolated Process + OverlayFS',
        layerTag: 'Workload',
        category: 'app',
        tooltip: 'Runs directly on the host Linux kernel inside namespaces & cgroups.',
        description:
          'The live isolated application process executing directly on the shared host Linux kernel.',
        details: [
          'Isolated via PID, NET, MNT, UTS, and IPC namespaces.',
          'CPU and RAM constrained by cgroups v2.',
        ],
        cliCommand: 'docker ps',
      },
    },
  ],
  edges: [
    {
      id: 'e-cli-daemon',
      source: 'cli',
      target: 'daemon',
      type: 'archEdge',
      data: { protocol: 'Docker API (REST)' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-daemon-registry',
      source: 'daemon',
      sourceHandle: 'right',
      target: 'registry',
      targetHandle: 'left',
      type: 'archEdge',
      data: { protocol: 'Pull / Push HTTPS' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-daemon-containerd',
      source: 'daemon',
      target: 'containerd',
      type: 'archEdge',
      data: { protocol: 'gRPC' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-containerd-shim',
      source: 'containerd',
      sourceHandle: 'right',
      target: 'shim',
      targetHandle: 'left',
      type: 'archEdge',
      data: { protocol: 'Spawns Shim' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-containerd-runc',
      source: 'containerd',
      target: 'runc',
      type: 'archEdge',
      data: { protocol: 'OCI Bundle' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-runc-container',
      source: 'runc',
      target: 'container',
      type: 'archEdge',
      data: { protocol: 'clone() + cgroups' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
    {
      id: 'e-shim-container',
      source: 'shim',
      target: 'container',
      type: 'archEdge',
      data: { protocol: 'Supervises Stdio' },
      markerEnd: { type: MarkerType.ArrowClosed },
    },
  ],
  steps: [
    {
      title: 'CLI Sends REST Request',
      description: 'The Docker CLI parses `docker run` and posts a container creation payload to dockerd over `/var/run/docker.sock`.',
      focusedNodeId: 'cli',
      activeNodeIds: ['cli', 'daemon'],
      activeEdgeIds: ['e-cli-daemon'],
    },
    {
      title: 'Daemon Checks Local Image / Pulls Registry',
      description: 'dockerd verifies whether `nginx:alpine` exists locally; if absent, it pulls missing layer blobs from the registry.',
      focusedNodeId: 'daemon',
      activeNodeIds: ['daemon', 'registry'],
      activeEdgeIds: ['e-daemon-registry'],
    },
    {
      title: 'gRPC Handoff to containerd',
      description: 'dockerd instructs containerd over gRPC to prepare the OverlayFS snapshot and launch the container.',
      focusedNodeId: 'containerd',
      activeNodeIds: ['daemon', 'containerd', 'shim'],
      activeEdgeIds: ['e-daemon-containerd', 'e-containerd-shim'],
    },
    {
      title: 'runc Creates Namespaces & Spawns Process',
      description: 'runc invokes Linux namespaces and cgroups syscalls to start PID 1 inside the container, then exits.',
      focusedNodeId: 'runc',
      activeNodeIds: ['containerd', 'runc', 'container'],
      activeEdgeIds: ['e-containerd-runc', 'e-runc-container'],
    },
    {
      title: 'containerd-shim Supervises Running Container',
      description: 'The running container is reparented to containerd-shim so it stays alive even during dockerd restarts.',
      focusedNodeId: 'container',
      activeNodeIds: ['shim', 'container'],
      activeEdgeIds: ['e-shim-container'],
    },
  ],
};
