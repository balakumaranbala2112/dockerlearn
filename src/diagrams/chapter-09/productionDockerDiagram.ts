import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const productionDockerDiagram: FlowDiagramDefinition = compileDiagramSpec({
  id: 'production-docker',
  title: 'Production Docker Topology on AWS EC2',
  chapterLabel: 'Chapter 09 · Topic 67 & 71',
  lessonUrl: '/docs/production-docker/production-docker-architecture',
  layout: 'layered-stack',
  summary:
    'End-to-end production topology: TLS reverse proxy, multi-stage static frontend, non-root Node API, persistent EBS database volume, and log aggregation.',
  explanation:
    'In production, application and database containers never bind directly to public ports. A reverse proxy (Nginx or Caddy) terminates TLS on ports 80/443, routes `/api` traffic over an internal Docker bridge network, and logs/metrics stream out asynchronously.',
  nodes: [
    {
      id: 'client',
      label: 'Users / HTTPS Traffic',
      sublabel: 'TLS 1.3 (:443) · EC2 Security Group',
      layerTag: 'Edge',
      category: 'client',
      description: 'Public traffic filtered by AWS Security Group allowing only 80, 443, and restricted SSH/SSM.',
      details: ['Backend ports (3000, 27017) remain blocked at both AWS Security Group and Docker bridge layers.'],
    },
    {
      id: 'proxy',
      label: 'Reverse Proxy (Nginx / Caddy)',
      sublabel: 'TLS Termination + Gzip + Rate Limits',
      layerTag: 'Proxy',
      category: 'network',
      description: 'Serves React static build assets and proxies `/api/*` requests to internal containers.',
      details: ['Handles automatic Let’s Encrypt TLS renewals (Caddy/Certbot).'],
    },
    {
      id: 'api',
      label: 'Node.js API (Multi-stage)',
      sublabel: 'Non-Root · Memory Limit · Healthcheck',
      layerTag: 'App Tier',
      category: 'app',
      description: 'Stateless API built with multi-stage Dockerfile, running with `--init` or graceful SIGTERM draining.',
      details: ['Constrained by memory/CPU limits and `restart: unless-stopped`.'],
    },
    {
      id: 'db',
      label: 'MongoDB / PostgreSQL',
      sublabel: 'Internal Network Only + EBS Volume',
      layerTag: 'Data Tier',
      category: 'storage',
      description: 'Attached only to an internal Docker network (`internal: true`) with data persisted to an EBS-backed named volume.',
      details: ['Scheduled automated backups shipped off-host to Amazon S3.'],
    },
    {
      id: 'observability',
      label: 'Logging & Monitoring',
      sublabel: 'json-file (max-size) · cAdvisor · Prometheus',
      layerTag: 'Observability',
      category: 'runtime',
      description: 'Bounded log rotation prevents disk exhaustion while cAdvisor/Prometheus track container CPU, RAM, and restarts.',
      details: ['Always configure `max-size` and `max-file` on production logging drivers.'],
    },
  ],
  edges: [
    { id: 'e-cl-pr', source: 'client', target: 'proxy', protocol: 'HTTPS :443' },
    { id: 'e-pr-api', source: 'proxy', target: 'api', protocol: 'http://api:3000' },
    { id: 'e-api-db', source: 'api', target: 'db', protocol: 'Internal Net' },
    { id: 'e-api-obs', source: 'api', target: 'observability', protocol: 'stdout + metrics' },
    { id: 'e-db-obs', source: 'db', target: 'observability', protocol: 'stdout + metrics' },
  ],
  steps: [
    {
      title: 'TLS Edge Termination',
      description: 'Public HTTPS requests hit the EC2 Security Group and terminate TLS cleanly at Nginx or Caddy.',
      focusedNodeId: 'proxy',
      activeNodeIds: ['client', 'proxy'],
      activeEdgeIds: ['e-cl-pr'],
    },
    {
      title: 'Internal API Routing',
      description: 'The proxy forwards `/api` requests over an internal Docker bridge to the hardened, non-root Node.js container.',
      focusedNodeId: 'api',
      activeNodeIds: ['proxy', 'api'],
      activeEdgeIds: ['e-pr-api'],
    },
    {
      title: 'Isolated Database Persistence',
      description: 'The API queries MongoDB/PostgreSQL on an internal-only subnet backed by an EBS persistent volume.',
      focusedNodeId: 'db',
      activeNodeIds: ['api', 'db'],
      activeEdgeIds: ['e-api-db'],
    },
    {
      title: 'Bounded Logs & Metrics',
      description: 'Structured JSON logs with size rotation and cAdvisor metrics keep production nodes observable and stable.',
      focusedNodeId: 'observability',
      activeNodeIds: ['api', 'db', 'observability'],
      activeEdgeIds: ['e-api-obs', 'e-db-obs'],
    },
  ],
});
