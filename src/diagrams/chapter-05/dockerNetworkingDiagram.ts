import { MarkerType } from '@xyflow/react';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const dockerNetworkingDiagram: FlowDiagramDefinition = {
  id: 'docker-networking',
  kind: 'flow',
  title: 'User-Defined Bridge & Docker DNS Resolution',
  chapterLabel: 'Chapter 05 · Topic 36 & 42',
  lessonUrl: '/docs/docker-networking/docker-networking-architecture',
  summary:
    'Traces external port mapping via iptables DNAT and internal container-to-container discovery via embedded DNS (127.0.0.11).',
  explanation:
    'On a user-defined bridge network, Docker attaches each container via a virtual Ethernet (veth) pair to a Linux bridge and runs an embedded DNS resolver at 127.0.0.11 so containers reach each other by name instead of fragile IP addresses.',
  nodes: [
    {
      id: 'external',
      type: 'archNode',
      position: { x: 20, y: 20 },
      data: {
        label: 'External Client Request',
        sublabel: 'http://localhost:8080',
        layerTag: 'Ingress',
        category: 'client',
        description: 'Browser or curl hitting published port 8080 on the host network interface.',
        details: ['Routed into the container via iptables PREROUTING/DOCKER DNAT rules.'],
      },
    },
    {
      id: 'bridge',
      type: 'archNode',
      position: { x: 290, y: 20 },
      data: {
        label: 'User-Defined Bridge (br-app)',
        sublabel: '172.20.0.1/16 · L2 Virtual Switch',
        layerTag: 'Bridge',
        category: 'daemon',
        description: 'Kernel software bridge connecting container veth interfaces on an isolated subnet.',
        details: ['Isolated from default docker0 bridge.', 'Provides automatic name-based DNS lookup.'],
        cliCommand: 'docker network create app-net',
      },
    },
    {
      id: 'dns',
      type: 'archNode',
      position: { x: 580, y: 20 },
      data: {
        label: 'Embedded Docker DNS',
        sublabel: '127.0.0.11:53',
        layerTag: 'DNS',
        category: 'runtime',
        description: 'Daemon-embedded resolver configured in every container’s /etc/resolv.conf on user-defined networks.',
        details: [
          'Resolves `db` -> `172.20.0.3` internally.',
          'Forwards external domain lookups (e.g. registry.npmjs.org) to host upstream DNS.',
        ],
      },
    },
    {
      id: 'api',
      type: 'archNode',
      position: { x: 140, y: 195 },
      data: {
        label: 'API Container (api)',
        sublabel: 'veth0 · 172.20.0.2:3000',
        layerTag: 'Container',
        category: 'app',
        description: 'Receives published traffic mapped from host :8080 -> container :3000 and queries `mongodb://db:27017`.',
        details: ['Uses container name `db` rather than hardcoded IP.'],
        cliCommand: 'docker run -d --name api --network app-net -p 8080:3000 my-api',
      },
    },
    {
      id: 'db',
      type: 'archNode',
      position: { x: 470, y: 195 },
      data: {
        label: 'Database Container (db)',
        sublabel: 'veth1 · 172.20.0.3:27017',
        layerTag: 'Container',
        category: 'registry',
        description: 'Listens only on the internal bridge subnet with zero ports published to the host.',
        details: ['Unreachable from external internet while remaining reachable by `api`.'],
        cliCommand: 'docker run -d --name db --network app-net mongo:7',
      },
    },
  ],
  edges: [
    { id: 'e-ext-br', source: 'external', sourceHandle: 'right', target: 'bridge', targetHandle: 'left', type: 'archEdge', data: { protocol: 'DNAT :8080->3000' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-br-api', source: 'bridge', target: 'api', type: 'archEdge', data: { protocol: 'veth pair' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-api-dns', source: 'api', sourceHandle: 'right', target: 'dns', targetHandle: 'left', type: 'archEdge', data: { protocol: 'Query: db?' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-api-db', source: 'api', sourceHandle: 'right', target: 'db', targetHandle: 'left', type: 'archEdge', data: { protocol: '172.20.0.3:27017' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-br-db', source: 'bridge', target: 'db', type: 'archEdge', data: { protocol: 'veth pair' }, markerEnd: { type: MarkerType.ArrowClosed } },
  ],
  steps: [
    {
      title: 'Host Port Mapping (DNAT)',
      description: 'Incoming traffic on host port 8080 is translated by iptables DNAT across the bridge to `api` container port 3000.',
      focusedNodeId: 'api',
      activeNodeIds: ['external', 'bridge', 'api'],
      activeEdgeIds: ['e-ext-br', 'e-br-api'],
    },
    {
      title: 'Embedded DNS Lookup (127.0.0.11)',
      description: 'When `api` connects to hostname `db`, Docker’s embedded DNS resolves `db` to `172.20.0.3`.',
      focusedNodeId: 'dns',
      activeNodeIds: ['api', 'dns'],
      activeEdgeIds: ['e-api-dns'],
    },
    {
      title: 'Private Bridge Packet Delivery',
      description: 'Traffic flows across the `br-app` bridge directly to `db` without ever exposing port 27017 on the host.',
      focusedNodeId: 'db',
      activeNodeIds: ['api', 'bridge', 'db'],
      activeEdgeIds: ['e-api-db', 'e-br-db'],
    },
  ],
};
