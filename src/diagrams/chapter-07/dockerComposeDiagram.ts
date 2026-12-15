import { MarkerType } from '@xyflow/react';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const dockerComposeDiagram: FlowDiagramDefinition = {
  id: 'docker-compose',
  kind: 'flow',
  title: 'Docker Compose Multi-Service Architecture',
  chapterLabel: 'Chapter 07 · Topic 54 & 55',
  lessonUrl: '/docs/docker-compose/docker-compose-architecture',
  summary:
    'Visualizes how `docker compose up` reconciles networks, volumes, healthchecks, and service dependencies from compose.yaml.',
  explanation:
    'Docker Compose V2 reads declarative `compose.yaml` specifications and translates them into ordered Docker Engine API calls: provisioning the project bridge network and volumes first, starting database services with healthchecks, and launching dependent application tiers.',
  nodes: [
    {
      id: 'compose-yaml',
      type: 'archNode',
      position: { x: 270, y: 15 },
      data: {
        label: 'compose.yaml + .env',
        sublabel: 'Declarative Stack Spec',
        layerTag: 'Spec',
        category: 'client',
        description: 'Defines services, build contexts, ports, environment variables, healthchecks, networks, and volumes.',
        details: ['Replaces error-prone multi-command shell scripts.'],
        cliCommand: 'docker compose up -d --build',
      },
    },
    {
      id: 'net',
      type: 'archNode',
      position: { x: 30, y: 155 },
      data: {
        label: 'Project Bridge Network',
        sublabel: '<project>_default (DNS Enabled)',
        layerTag: 'Network',
        category: 'daemon',
        description: 'Created automatically so services resolve each other by service name (`db`, `api`, `web`).',
        details: ['Supports internal-only networks (`internal: true`) for database isolation.'],
      },
    },
    {
      id: 'vol',
      type: 'archNode',
      position: { x: 520, y: 155 },
      data: {
        label: 'Named Volume (db_data)',
        sublabel: 'Top-Level Persistent Volume',
        layerTag: 'Volume',
        category: 'solution',
        description: 'Retained across `docker compose down` unless explicitly wiped with `-v`.',
        details: ['Mounted at `/data/db` or `/var/lib/postgresql/data`.'],
      },
    },
    {
      id: 'db',
      type: 'archNode',
      position: { x: 270, y: 155 },
      data: {
        label: 'Service: db (Healthy)',
        sublabel: 'HEALTHCHECK -> service_healthy',
        layerTag: 'Dependency',
        category: 'registry',
        description: 'Starts first and runs periodic health probe commands until ready to accept connections.',
        details: ['Prevents race conditions where the API crashes while Postgres/Mongo initializes.'],
      },
    },
    {
      id: 'api',
      type: 'archNode',
      position: { x: 140, y: 315 },
      data: {
        label: 'Service: api',
        sublabel: 'depends_on: db (service_healthy)',
        layerTag: 'Backend',
        category: 'app',
        description: 'Launched only after `db` reports `healthy`; connects over the Compose DNS name `db`.',
        details: ['Receives runtime secrets/env vars interpolated from `.env` or `env_file`.'],
      },
    },
    {
      id: 'web',
      type: 'archNode',
      position: { x: 420, y: 315 },
      data: {
        label: 'Service: web (Nginx/React)',
        sublabel: 'Port 80:80 -> Proxies /api',
        layerTag: 'Frontend',
        category: 'app',
        description: 'Serves static frontend assets and proxies `/api` requests internally to `http://api:3000`.',
        details: ['Only `web` exposes host ports in hardened production setups.'],
      },
    },
  ],
  edges: [
    { id: 'e-y-net', source: 'compose-yaml', target: 'net', type: 'archEdge', data: { protocol: '1. Create Net' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-y-vol', source: 'compose-yaml', target: 'vol', type: 'archEdge', data: { protocol: '2. Create Vol' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-y-db', source: 'compose-yaml', target: 'db', type: 'archEdge', data: { protocol: '3. Start DB' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-db-vol', source: 'db', sourceHandle: 'right', target: 'vol', targetHandle: 'left', type: 'archEdge', data: { protocol: 'Mounts' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-db-api', source: 'db', target: 'api', type: 'archEdge', data: { protocol: 'service_healthy' }, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e-api-web', source: 'api', sourceHandle: 'right', target: 'web', targetHandle: 'left', type: 'archEdge', data: { protocol: 'http://api:3000' }, markerEnd: { type: MarkerType.ArrowClosed } },
  ],
  steps: [
    {
      title: 'Provision Networks & Volumes First',
      description: 'Compose creates the shared bridge network and persistent named volumes before booting containers.',
      focusedNodeId: 'net',
      activeNodeIds: ['compose-yaml', 'net', 'vol'],
      activeEdgeIds: ['e-y-net', 'e-y-vol'],
    },
    {
      title: 'Start Database & Wait for Healthcheck',
      description: 'Compose starts `db` with its persistent volume and polls `HEALTHCHECK` until status becomes healthy.',
      focusedNodeId: 'db',
      activeNodeIds: ['db', 'vol'],
      activeEdgeIds: ['e-y-db', 'e-db-vol'],
    },
    {
      title: 'Start API & Frontend Tiers',
      description: 'Once `db` is healthy, `api` and `web` boot and communicate cleanly using Compose service names.',
      focusedNodeId: 'api',
      activeNodeIds: ['db', 'api', 'web'],
      activeEdgeIds: ['e-db-api', 'e-api-web'],
    },
  ],
};
