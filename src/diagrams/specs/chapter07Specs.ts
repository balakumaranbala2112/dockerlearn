import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const chapter07Specs: FlowDiagramDefinition[] = [
  compileDiagramSpec({
    id: 'why-compose-exists',
    title: 'Imperative CLI Scripts vs Declarative compose.yaml',
    chapterLabel: 'Chapter 07 · Topic 53',
    lessonUrl: '/docs/docker-compose/why-docker-compose-exists',
    layout: 'split-compare',
    summary: 'Contrasts brittle multi-flag shell scripts with a single declarative `compose.yaml` specification.',
    nodes: [
      { id: 'cli1', lane: 'left', label: 'Manual docker network & volume cmds', category: 'problem', description: 'Order-dependent bash commands easy to misconfigure.' },
      { id: 'cli2', lane: 'left', label: '4 Long docker run Invocations', category: 'problem', description: 'Hard to version, diff, and tear down cleanly.' },
      { id: 'cmp1', lane: 'right', label: 'Single compose.yaml Spec', category: 'compose', description: 'Declares networks, volumes, healthchecks, and services in Git.' },
      { id: 'cmp2', lane: 'right', label: 'docker compose up -d', category: 'solution', description: 'Idempotently reconciles the entire stack in one command.', cliCommand: 'docker compose up -d' },
    ],
    edges: [
      { source: 'cli1', target: 'cli2', protocol: 'Fragile' },
      { source: 'cmp1', target: 'cmp2', protocol: 'Reconciles' },
    ],
  }),
  compileDiagramSpec({
    id: 'service-dependency',
    title: 'Service Readiness: Start Order vs service_healthy',
    chapterLabel: 'Chapter 07 · Topic 56',
    lessonUrl: '/docs/docker-compose/service-dependency',
    layout: 'sequence',
    summary: 'Shows why `condition: service_healthy` waits for the database port/query probe rather than mere container PID launch.',
    nodes: [
      { id: 'api', label: 'Compose / api Service', sublabel: 'condition: service_healthy', category: 'app', description: 'Waits cleanly before launching PID 1 until db reports healthy.' },
      { id: 'hc', label: 'HEALTHCHECK Probe', sublabel: 'pg_isready -> Exit 0', category: 'solution', description: 'Transitions db container status from starting to healthy.' },
      { id: 'db', label: 'db Container (Postgres)', sublabel: 'WAL Recovery -> Port 5432', category: 'registry', description: 'Boots PID 1 and prepares database socket before accepting connections.' },
    ],
    edges: [
      { source: 'api', target: 'db', protocol: 'depends_on check' },
      { source: 'hc', target: 'db', protocol: 'pg_isready' },
      { source: 'db', target: 'hc', protocol: 'exit 0 (healthy)', isReturn: true },
      { source: 'hc', target: 'api', protocol: 'unblock startup', isReturn: true },
    ],
  }),
  compileDiagramSpec({
    id: 'compose-env-config',
    title: 'Compose Environment Variable Precedence',
    chapterLabel: 'Chapter 07 · Topic 57',
    lessonUrl: '/docs/docker-compose/environment-configuration',
    layout: 'layered-stack',
    summary: 'Ranks variable sources from shell environment overrides down to `env_file` and `.env` interpolation.',
    nodes: [
      { id: 'shell', label: '1. Host Shell / CLI Env (Highest)', sublabel: 'PORT=9000 docker compose up', category: 'client', description: 'Overrides all lower-priority configuration files.' },
      { id: 'inline', label: '2. Service environment: Block', sublabel: 'compose.yaml Key/Values', category: 'compose', description: 'Explicit per-service overrides inside compose.yaml.' },
      { id: 'envfile', label: '3. Service env_file: (.env.local)', sublabel: 'Injected Into Container Env', category: 'daemon', description: 'Loads bulk runtime keys into container without interpolation.' },
      { id: 'dotenv', label: '4. Project .env File', sublabel: 'Variable Substitution (${TAG})', category: 'storage', description: 'Supplies defaults for compose.yaml interpolation.' },
    ],
  }),
  compileDiagramSpec({
    id: 'compose-networking',
    title: 'Compose Multi-Tier Network Isolation',
    chapterLabel: 'Chapter 07 · Topic 58',
    lessonUrl: '/docs/docker-compose/compose-networking',
    layout: 'network-topology',
    summary: 'Separates public edge traffic from an `internal: true` backend database network inside one Compose project.',
    nodes: [
      { id: 'web', label: 'web (Nginx)', sublabel: 'frontend_net Only', category: 'network', description: 'Exposes port 80/443; has zero route to db.' },
      { id: 'api', label: 'api (Node/Go)', sublabel: 'frontend_net + backend_net', category: 'app', description: 'Dual-homed service bridging web requests to db queries.' },
      { id: 'db', label: 'db (Postgres)', sublabel: 'backend_net (internal: true)', category: 'storage', description: 'Blocked from both internet egress and direct web access.' },
    ],
    edges: [
      { source: 'web', target: 'api', protocol: 'frontend_net' },
      { source: 'api', target: 'db', protocol: 'backend_net' },
    ],
  }),
  compileDiagramSpec({
    id: 'compose-volume-arch',
    title: 'Compose Top-Level Named & External Volumes',
    chapterLabel: 'Chapter 07 · Topic 59',
    lessonUrl: '/docs/docker-compose/compose-volume-architecture',
    layout: 'layered-stack',
    summary: 'Shows how top-level `volumes:` declarations persist across `docker compose down` unless `-v` is passed.',
    nodes: [
      { id: 'svc', label: 'db & worker Services', sublabel: 'services.db.volumes', category: 'compose', description: 'Reference shared named volume aliases cleanly.' },
      { id: 'top', label: 'Top-Level volumes: Registry', sublabel: 'pgdata (or external: true)', category: 'storage', description: 'Prefixed by project name unless `name:` or `external: true` is set.', cliCommand: 'docker compose down  # keeps pgdata' },
    ],
  }),
  compileDiagramSpec({
    id: 'dev-vs-prod-compose',
    title: 'Compose Overrides, Watch & Profiles',
    chapterLabel: 'Chapter 07 · Topic 60',
    lessonUrl: '/docs/docker-compose/development-vs-production-compose',
    layout: 'split-compare',
    summary: 'Separates shared `compose.yaml` defaults from local hot-reload overrides and hardened production overlays.',
    nodes: [
      { id: 'dev-base', lane: 'left', label: 'compose.yaml + compose.override.yaml', sublabel: 'Local Dev Auto-Merged', category: 'compose', description: 'Adds bind mounts, debug ports, and `develop.watch`.' },
      { id: 'dev-run', lane: 'left', label: 'Hot Reload + Debug Tools', category: 'client', description: 'Runs automatically on plain `docker compose up`.' },
      { id: 'prod-base', lane: 'right', label: 'compose.yaml + compose.prod.yaml', sublabel: '-f Explicit Production Stack', category: 'security', description: 'Uses pinned registry images, restart policies, and TLS proxy.' },
      { id: 'prod-run', lane: 'right', label: 'Hardened Production Services', category: 'solution', description: 'Zero bind mounts or exposed debug ports.', cliCommand: 'docker compose -f compose.yaml -f compose.prod.yaml up -d' },
    ],
    edges: [
      { source: 'dev-base', target: 'dev-run', protocol: 'Local Dev' },
      { source: 'prod-base', target: 'prod-run', protocol: 'Production' },
    ],
  }),
];
