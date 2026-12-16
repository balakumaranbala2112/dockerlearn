import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const chapter09Specs: FlowDiagramDefinition[] = [
  compileDiagramSpec({
    id: 'multi-stage-production-build',
    title: 'Hardened Multi-Stage Production Build Flow',
    chapterLabel: 'Chapter 09 · Topic 68',
    lessonUrl: '/docs/production-docker/multi-stage-production-build',
    layout: 'left-to-right',
    summary: 'Follows deterministic lockfile install, build compilation, pruning, and non-root runtime transfer.',
    nodes: [
      { id: 'deps', label: '1. Lockfile Stage', sublabel: 'npm ci (Deterministic)', category: 'client', description: 'Installs exact pinned dependency graph.' },
      { id: 'build', label: '2. Compile & Prune', sublabel: 'tsc / vite build + prune', category: 'daemon', description: 'Produces optimized static/JS artifacts and drops devDependencies.' },
      { id: 'run', label: '3. Non-Root Runtime', sublabel: 'USER app + HEALTHCHECK', category: 'solution', description: 'Minimal final image with no build tools or root user.' },
    ],
  }),
  compileDiagramSpec({
    id: 'reverse-proxy-arch',
    title: 'TLS Reverse Proxy Routing Architecture',
    chapterLabel: 'Chapter 09 · Topic 69',
    lessonUrl: '/docs/production-docker/reverse-proxy-architecture',
    layout: 'left-to-right',
    summary: 'Terminates HTTPS at Nginx/Caddy on ports 80/443 and proxies internal HTTP traffic to backend containers.',
    nodes: [
      { id: 'tls', label: 'HTTPS Client (:443)', sublabel: 'TLS 1.3 Encrypted', category: 'client', description: 'Connects over public internet to EC2/VPS.' },
      { id: 'proxy', label: 'Nginx / Caddy Proxy', sublabel: 'SSL Certs + Gzip + Headers', category: 'network', description: 'Terminates TLS and enforces security headers & rate limits.' },
      { id: 'upstreams', label: 'Internal Upstreams', sublabel: 'http://api:3000 + SPA Static', category: 'app', description: 'Backend containers stay unexposed on internal bridge.' },
    ],
  }),
  compileDiagramSpec({
    id: 'dockerized-mern-arch',
    title: 'Dockerized MERN Production Topology',
    chapterLabel: 'Chapter 09 · Topic 70',
    lessonUrl: '/docs/production-docker/dockerized-mern-architecture',
    layout: 'left-to-right',
    summary: 'Wires React static frontend, Express API, and persistent MongoDB behind an edge reverse proxy.',
    nodes: [
      { id: 'nginx', label: 'Nginx Edge Proxy', sublabel: 'Serves / + Proxies /api', category: 'network', description: 'Single public entry point on port 80/443.' },
      { id: 'express', label: 'Express API Container', sublabel: 'Non-Root · Internal Port 5000', category: 'app', description: 'Connects to MongoDB via internal Compose DNS.' },
      { id: 'mongo', label: 'MongoDB Container', sublabel: 'mongo_data Volume + Healthcheck', category: 'storage', description: 'Isolated on internal-only network with persistent volume.' },
    ],
    edges: [
      { source: 'nginx', target: 'express', protocol: '/api -> :5000' },
      { source: 'express', target: 'mongo', protocol: 'mongodb://mongo:27017' },
    ],
  }),
  compileDiagramSpec({
    id: 'cicd-docker-pipeline',
    title: 'Automated CI/CD Docker Build & Rollout Pipeline',
    chapterLabel: 'Chapter 09 · Topic 72',
    lessonUrl: '/docs/production-docker/ci-cd-docker-pipeline',
    layout: 'left-to-right',
    summary: 'Automates testing, BuildKit registry caching, CVE scanning, SHA tagging, and remote deployment.',
    nodes: [
      { id: 'test', label: '1. Lint & Unit Tests', sublabel: 'GitHub Actions PR Gate', category: 'client', description: 'Validates code before building container layers.' },
      { id: 'build', label: '2. Buildx + Registry Cache', sublabel: 'Push SHA Tag + Scan CVEs', category: 'daemon', description: 'Reuses remote BuildKit cache and blocks critical vulnerabilities.' },
      { id: 'deploy', label: '3. Pull & Rollout', sublabel: 'docker compose pull && up -d', category: 'solution', description: 'Production host pulls verified SHA image cleanly.' },
    ],
  }),
  compileDiagramSpec({
    id: 'docker-logging-monitoring',
    title: 'Production Container Logging & Metrics Stack',
    chapterLabel: 'Chapter 09 · Topic 73',
    lessonUrl: '/docs/production-docker/docker-logging-and-monitoring',
    layout: 'left-to-right',
    summary: 'Streams bounded container logs and cgroups telemetry into centralized Prometheus/Grafana dashboards.',
    nodes: [
      { id: 'ct', label: 'Running Containers', sublabel: 'stdout JSON + /sys/fs/cgroup', category: 'app', description: 'Emit structured logs and kernel CPU/RAM metrics.' },
      { id: 'collect', label: 'Log Rotator + cAdvisor', sublabel: 'max-size=10m + /metrics', category: 'runtime', description: 'Prevents disk fill-up and scrapes per-container cgroup counters.' },
      { id: 'prom', label: 'Prometheus + Alerts', sublabel: 'OOM · Restart · CPU Alerts', category: 'solution', description: 'Notifies on crash loops, memory saturation, or health failures.' },
    ],
  }),
  compileDiagramSpec({
    id: 'production-lifecycle-cycle',
    title: 'Zero-Downtime Production Release & Rollback Cycle',
    chapterLabel: 'Chapter 09 · Topic 74',
    lessonUrl: '/docs/production-docker/production-container-lifecycle',
    layout: 'cycle',
    summary: 'Loops through image pull, health-gated traffic switch, graceful SIGTERM draining, image pruning, and instant rollback.',
    nodes: [
      { id: 'pull', label: 'Pull Verified SHA Image', sublabel: 'Registry Digest', category: 'registry', description: 'Downloads new release layers before stopping old container.' },
      { id: 'health', label: 'Start & Probe Health', sublabel: 'HEALTHCHECK Ready', category: 'solution', description: 'Waits for readiness before routing production traffic.' },
      { id: 'drain', label: 'SIGTERM Drain Old Container', sublabel: 'Finish In-Flight Requests', category: 'app', description: 'Closes active HTTP/DB connections cleanly.' },
      { id: 'prune', label: 'GC Prune & Monitor', sublabel: 'Keep Previous Rollback Tag', category: 'daemon', description: 'Reclaims stale cache while keeping 1–2 prior tags for instant rollback.' },
    ],
  }),
];
