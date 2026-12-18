import { DiagramDefs, RegionBox, TechConnector, TechNode } from '@/components/illustrations/diagramKit';
import type { StageChangeMeta } from './renderLabs01To04';

export function getLab05To08StageChanges(
  projectId: string,
  stepIndex: number,
): StageChangeMeta | null {
  if (projectId === 'lab-05') {
    const stages: StageChangeMeta[] = [
      { before: 'Empty project folder', after: 'mern-lab/api created with package.json, server.js, Dockerfile', highlight: '+ API workspace' },
      { before: 'API files only', after: 'frontend/ adds index.html, package.json, nginx.conf & Dockerfile', highlight: '+ Frontend + Nginx' },
      { before: 'Source files on disk', after: 'mern-api:1.0 and mern-web:1.0 built in local image cache', highlight: '+ 2 local images' },
      { before: 'Flat single bridge only', after: 'edge_net + air-gapped --internal db_net bridges created', highlight: '+ 2 isolated bridges' },
      { before: 'Empty db_net bridge', after: 'mongo:7 joins db_net with durable mongo_data volume (no -p)', highlight: '+ mongo on db_net' },
      { before: 'Database unreached', after: 'api joins db_net and connects to mongodb://mongo:27017/mern', highlight: '+ api on db_net' },
      { before: 'api trapped on db_net', after: 'docker network connect edge_net api creates dual-homed bridge', highlight: '+ api dual-homed' },
      { before: 'No public HTTP entry point', after: 'nginx container on edge_net exposes :8080 -> :80 for SPA + /api/', highlight: '+ Nginx ingress :8080' },
      { before: 'Unverified HTTP routing', after: 'POST/GET /api/items traverses nginx -> api -> mongo cleanly', highlight: 'Same-origin OK' },
      { before: 'Assumed network isolation', after: 'db_net Internal=true (2 containers) & nginx -> mongo blocked', highlight: 'Isolation proven' },
      { before: '3 containers + 2 networks running', after: 'nginx, api, mongo and edge_net, db_net removed cleanly', highlight: 'Clean teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-06') {
    const stages: StageChangeMeta[] = [
      { before: 'No config or secret hygiene', after: '.gitignore protects .env while .env.example documents keys', highlight: '+ .env + .gitignore' },
      { before: 'No application service', after: 'api/ holds Express + pg server and non-root Dockerfile', highlight: '+ API ready' },
      { before: 'No database declaration', after: 'compose.yaml declares postgres:16-alpine, pgdata & pg_isready', highlight: '+ db + pgdata' },
      { before: 'Parallel boot race risk', after: 'api added with depends_on condition: service_healthy & @db DNS', highlight: '+ service_healthy' },
      { before: 'Unchecked YAML + variables', after: 'docker compose config validates .env interpolation cleanly', highlight: 'Config validated' },
      { before: 'Manual docker run flags', after: 'compose up -d --build provisions network, volume, db & api', highlight: '4/4 Stack Up' },
      { before: 'Unknown startup timing', after: 'compose ps & logs confirm db healthy before api runs initDb()', highlight: 'Healthy order seen' },
      { before: 'Empty tasks table', after: 'POST /tasks & GET /tasks write and read row #1 in Postgres', highlight: 'Row #1 saved' },
      { before: 'Uninspected internal DB', after: 'docker compose exec db psql queries tasks without port 5432 open', highlight: 'psql via exec' },
      { before: 'Untested teardown durability', after: 'compose down keeps pgdata; compose up -d still returns row #1', highlight: 'Persistence proven' },
      { before: 'Active Compose stack', after: 'compose down cleans containers & bridge; down -v warning noted', highlight: 'Safe teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-07') {
    const stages: StageChangeMeta[] = [
      { before: 'Empty directory', after: 'TypeScript API workspace + .dockerignore created', highlight: '+ TS workspace' },
      { before: 'No baseline Dockerfile', after: 'Dockerfile.bad written with full node:22 + late RUN rm', highlight: '+ Dockerfile.bad' },
      { before: 'Assumed RUN rm shrinks images', after: 'api:bad (~950+ MB) proves earlier immutable layers stay cached', highlight: '~950+ MB bloated' },
      { before: 'Single bloated stage', after: 'Stage 1 (AS build) compiles dist/ and runs npm prune --omit=dev', highlight: 'AS build stage' },
      { before: 'Root user + extra chown layer', after: 'Stage 2 (AS runtime) adds UID 10001 + COPY --from=build --chown', highlight: 'UID 10001 + --chown' },
      { before: 'Bloated ~950+ MB baseline', after: 'api:prod (~165 MB) cuts ~85% size with zero Stage 1 tools', highlight: '~165 MB verified' },
      { before: 'Unverified runtime identity', after: 'docker run --rm confirms uid=10001(appuser) & zero src/*.ts', highlight: 'UID 10001 audited' },
      { before: 'Default writable root + caps', after: 'prod-api runs with --read-only, --tmpfs /tmp & --cap-drop=ALL', highlight: 'Hardened runtime' },
      { before: 'Unproven filesystem lock', after: 'touch /app fails (Read-only file system) while /tmp succeeds', highlight: '/app locked, /tmp OK' },
      { before: 'Test container & ~1.1 GB images', after: 'prod-api removed and api:bad + api:prod images reclaimed', highlight: 'Clean teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-08') {
    const stages: StageChangeMeta[] = [
      { before: 'Open or unconfigured EC2 ports', after: 'Security Group allows 22 (<YOUR_ADMIN_IP>/32), 80, 443 only', highlight: 'Firewall locked' },
      { before: 'World-readable .pem key', after: 'chmod 400 / icacls locks .pem key & SSH connects to EC2', highlight: 'SSH verified' },
      { before: 'Fresh Ubuntu EC2 VM', after: 'Docker Engine + Compose v2 installed; ubuntu added to docker group', highlight: 'Docker installed' },
      { before: 'Unbounded default JSON logs', after: '/etc/docker/daemon.json caps logs at 50 MB (5 x 10m) & restarts', highlight: '50 MB log cap' },
      { before: 'Manual SSH command copy-paste', after: 'Encrypted SSH docker context prod-ec2 connects over port 22', highlight: 'SSH context ready' },
      { before: 'Local source code only', after: 'buildx pushes linux/amd64 ghcr.io/<your-org>/api:1.4.2', highlight: 'Push :1.4.2' },
      { before: 'Unmapped domain hostname', after: 'DNS A record points app.example.com to <EC2_PUBLIC_IP>', highlight: 'DNS propagated' },
      { before: 'No production stack files', after: '.env.prod, Caddyfile & compose.prod.yaml saved with unexposed DB', highlight: 'Prod YAML ready' },
      { before: 'Idle EC2 server', after: 'Read-only GHCR login + pull + compose up -d deploys 3/3 stack', highlight: '3/3 Deployed' },
      { before: 'Unverified public endpoint', after: 'https://app.example.com/health returns HTTP/2 200 + TLS + low RAM', highlight: 'HTTPS 200 OK' },
      { before: 'Running release 1.4.2', after: 'APP_TAG=1.4.3 swaps ONLY api cleanly with zero DB restart', highlight: 'Zero-DB upgrade' },
      { before: 'Faulty release 1.4.3', after: 'APP_TAG=1.4.2 rolls back api in ~1s from cached layers', highlight: 'Rollback :1.4.2' },
      { before: 'Active billable AWS VM', after: 'Stack stopped, prod-ec2 removed & EC2/EIP cleanup verified', highlight: 'AWS cost cleanup' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  return null;
}

export function renderLab05To08Svg(projectId: string, stepIndex: number) {
  const s = stepIndex + 1;

  if (projectId === 'lab-05') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 1: Workspace initialized with Express API files">
          <DiagramDefs idPrefix="p5-s1" />
          <RegionBox x={24} y={22} width={592} height={166} title="mern-lab/api" subtitle="Step 1" borderStyle="dashed" stroke="var(--brand)" />
          <TechNode x={46} y={68} width={170} height={82} title="package.json" subtitle="express + mongodb" glyph="cli" accent="var(--brand)" active />
          <TechNode x={235} y={68} width={170} height={82} title="server.js" subtitle="/health & /items :3000" glyph="api" accent="var(--brand)" active />
          <TechNode x={424} y={68} width={170} height={82} title="Dockerfile" subtitle="node:22-alpine + node" glyph="build" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 2: Frontend SPA, Nginx proxy config, and multi-stage Dockerfile">
          <DiagramDefs idPrefix="p5-s2" />
          <RegionBox x={24} y={22} width={592} height={166} title="mern-lab/frontend" subtitle="Same-origin /api/" borderStyle="dashed" stroke="var(--brand)" />
          <TechNode x={44} y={68} width={172} height={82} title="index.html + pkg" subtitle="Static SPA + build" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s2" d="M 216 109 L 250 109" active />
          <TechNode x={250} y={68} width={172} height={82} title="nginx.conf" subtitle="/api/ -> api:3000/" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s2" d="M 422 109 L 456 109" active />
          <TechNode x={456} y={68} width={140} height={82} title="Dockerfile" subtitle="nginx:1.27" glyph="build" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 3: Local Docker images mern-api:1.0 and mern-web:1.0 built">
          <DiagramDefs idPrefix="p5-s3" />
          <TechNode x={26} y={62} width={258} height={86} title="mern-api:1.0" subtitle="Node 22 Alpine · USER node" badge="~156 MB" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s3" d="M 284 105 L 356 105" variant="dashed" label="cached" labelX={320} labelY={90} />
          <TechNode x={356} y={62} width={258} height={86} title="mern-web:1.0" subtitle="Multi-stage Nginx 1.27 Alpine" badge="~48 MB" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 4: Two separate bridge networks edge_net and internal db_net created">
          <DiagramDefs idPrefix="p5-s4" />
          <RegionBox x={20} y={24} width={286} height={164} title="edge_net (Bridge)" subtitle="Routable" borderStyle="dashed" stroke="var(--brand)" />
          <TechNode x={44} y={74} width={238} height={74} title="Web Proxy Zone" subtitle="Ready for nginx + api" glyph="network" accent="var(--brand)" active />
          <RegionBox x={334} y={24} width={286} height={164} title="db_net (--internal)" subtitle="No external route" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={358} y={74} width={238} height={74} title="Air-Gapped DB Zone" subtitle="Internal=true verified" badge="Isolated" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 5) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 5: MongoDB launched strictly inside internal db_net with mongo_data volume">
          <DiagramDefs idPrefix="p5-s5" />
          <RegionBox x={22} y={22} width={336} height={172} title="db_net (--internal)" subtitle="Zero host port" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={44} y={74} width={292} height={82} title="Container: mongo:7" subtitle=":27017 · Locked in db_net" badge="No -p Port" glyph="container" accent="var(--success)" active />
          <TechConnector idPrefix="p5-s5" d="M 336 115 L 424 115" variant="bidirectional" label="/data/db" labelX={380} labelY={100} color="var(--success)" active animatePacket />
          <TechNode x={424} y={74} width={194} height={82} title="Volume: mongo_data" subtitle="Durable host volume" badge="Durable" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 6) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 6: Express api starts on db_net and connects to mongo:27017">
          <DiagramDefs idPrefix="p5-s6" />
          <RegionBox x={24} y={22} width={592} height={170} title="db_net (--internal)" subtitle="Containers=2" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={48} y={72} width={216} height={82} title="api (:3000)" subtitle="MONGO_URI=mongo:27017" badge="On db_net" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s6" d="M 264 113 L 376 113" label="DNS mongo" labelX={320} labelY={98} color="var(--success)" active animatePacket />
          <TechNode x={376} y={72} width={216} height={82} title="mongo:7 (:27017)" subtitle="Connected cleanly" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 7) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 7: Dual-homed api joins edge_net via docker network connect">
          <DiagramDefs idPrefix="p5-s7" />
          <RegionBox x={20} y={26} width={246} height={162} title="edge_net" borderStyle="dashed" stroke="var(--brand)" />
          <RegionBox x={374} y={26} width={246} height={162} title="db_net (--internal)" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={190} y={68} width={260} height={86} title="Dual-Homed: api (:3000)" subtitle="eth1 edge_net + eth0 db_net" badge="network connect" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s7" d="M 88 111 L 190 111" label="edge IP" labelX={139} labelY={96} active />
          <TechConnector idPrefix="p5-s7" d="M 450 111 L 552 111" label="db IP" labelX={501} labelY={96} color="var(--success)" active animatePacket />
        </svg>
      );
    }
    if (s === 8) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 8: Nginx container starts on edge_net publishing host port 8080">
          <DiagramDefs idPrefix="p5-s8" />
          <TechNode x={18} y={68} width={144} height={78} title="Browser / curl" subtitle="localhost:8080" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s8" d="M 162 107 L 204 107" active animatePacket />
          <TechNode x={204} y={60} width={212} height={94} title="nginx (edge_net)" subtitle="/ -> index.html" badge="-p 8080:80" glyph="daemon" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s8" d="M 416 107 L 474 107" label="/api/" labelX={445} labelY={92} active animatePacket />
          <TechNode x={474} y={68} width={148} height={78} title="api:3000" subtitle="edge_net DNS" glyph="container" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 9) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 9: Same-origin /api/items roundtrip traverses nginx, api, and mongo">
          <DiagramDefs idPrefix="p5-s9" />
          <TechNode x={16} y={66} width={142} height={80} title="POST /api/items" subtitle="Host :8080" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s9" d="M 158 106 L 194 106" active animatePacket />
          <TechNode x={194} y={66} width={132} height={80} title="nginx" subtitle="proxy /items" glyph="daemon" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s9" d="M 326 106 L 362 106" active animatePacket />
          <TechNode x={362} y={66} width={124} height={80} title="api" subtitle="Dual-homed" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s9" d="M 486 106 L 518 106" color="var(--success)" active animatePacket />
          <TechNode x={518} y={66} width={108} height={80} title="mongo" subtitle="Saved doc" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 10) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 10: Prove db_net Internal=true and nginx cannot reach mongo">
          <DiagramDefs idPrefix="p5-s10" />
          <TechNode x={22} y={66} width={174} height={82} title="nginx (edge_net)" subtitle="nc mongo 27017 -> FAIL" badge="Blocked" glyph="daemon" accent="var(--warning)" active />
          <TechConnector idPrefix="p5-s10" d="M 196 107 L 266 107" variant="dotted" label="NO ROUTE" labelX={231} labelY={92} color="var(--warning)" />
          <RegionBox x={266} y={24} width={354} height={168} title="db_net · Internal=true" subtitle="Containers=2" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={286} y={70} width={150} height={78} title="api" subtitle="Allowed member" glyph="container" accent="var(--brand)" active />
          <TechNode x={452} y={70} width={150} height={78} title="mongo" subtitle="Protected DB" badge="Isolated" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 11: Clean teardown removes containers and bridges while mongo_data can remain">
        <DiagramDefs idPrefix="p5-s11" />
        <TechNode x={24} y={62} width={274} height={84} title="nginx + api + mongo" subtitle="Removed + edge_net / db_net deleted" dashed glyph="container" accent="var(--muted-foreground)" />
        <TechConnector idPrefix="p5-s11" d="M 298 104 L 354 104" variant="dashed" label="optional" labelX={326} labelY={89} />
        <TechNode x={354} y={62} width={262} height={84} title="Volume: mongo_data" subtitle="Preserved unless docker volume rm" badge="Safe" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-06') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 1: .gitignore protects .env while .env.example documents variables">
          <DiagramDefs idPrefix="p6-s1" />
          <TechNode x={24} y={60} width={182} height={82} title=".gitignore" subtitle="Ignores .env secrets" badge="Git Safe" glyph="lock" accent="var(--success)" active />
          <TechNode x={228} y={60} width={184} height={82} title=".env (Local)" subtitle="POSTGRES_* + API_PORT" badge="Ignored" glyph="cli" accent="var(--warning)" active />
          <TechNode x={434} y={60} width={182} height={82} title=".env.example" subtitle="Committed template" glyph="cli" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 2: Node.js + Postgres API files prepared">
          <DiagramDefs idPrefix="p6-s2" />
          <RegionBox x={24} y={22} width={592} height={166} title="compose-lab/api" subtitle="Node 22 + pg" borderStyle="dashed" stroke="var(--brand)" />
          <TechNode x={46} y={68} width={170} height={82} title="package.json" subtitle="express + pg" glyph="cli" accent="var(--brand)" active />
          <TechNode x={235} y={68} width={170} height={82} title="server.js" subtitle="initDb + /tasks" glyph="api" accent="var(--brand)" active />
          <TechNode x={424} y={68} width={170} height={82} title="Dockerfile" subtitle="USER node · :3000" glyph="build" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 3: db service declares postgres:16-alpine, pgdata volume, and pg_isready healthcheck">
          <DiagramDefs idPrefix="p6-s3" />
          <TechNode x={24} y={62} width={236} height={86} title="db (postgres:16-alpine)" subtitle="Probe: pg_isready -U app" badge="Healthcheck" glyph="daemon" accent="var(--success)" active />
          <TechConnector idPrefix="p6-s3" d="M 260 105 L 348 105" variant="bidirectional" label="pgdata" labelX={304} labelY={90} color="var(--success)" active />
          <TechNode x={348} y={62} width={268} height={86} title="Top-Level Volume: pgdata" subtitle="/var/lib/postgresql/data" badge="Durable" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 4: api waits for db condition: service_healthy">
          <DiagramDefs idPrefix="p6-s4" />
          <TechNode x={26} y={62} width={216} height={82} title="Service: db" subtitle="starting -> healthy" badge="Gate" glyph="daemon" accent="var(--success)" active />
          <TechConnector idPrefix="p6-s4" d="M 242 103 L 372 103" label="service_healthy" labelX={307} labelY={88} active animatePacket />
          <TechNode x={372} y={62} width={242} height={82} title="Service: api (:3000)" subtitle="Connects to @db:5432" badge="Starts 2nd" glyph="container" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 5) {
      return (
        <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 5: docker compose config validates .env substitution and YAML">
          <DiagramDefs idPrefix="p6-s5" />
          <TechNode x={24} y={60} width={180} height={82} title=".env + compose.yaml" subtitle="${VAR} placeholders" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p6-s5" d="M 204 101 L 318 101" label="compose config" labelX={261} labelY={86} active animatePacket />
          <TechNode x={318} y={60} width={296} height={82} title="Validated Merged YAML" subtitle="Exit 0 · api & db services parsed" badge="Valid" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 6) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 6: docker compose up -d --build launches network, volume, db, and api">
          <DiagramDefs idPrefix="p6-s6" />
          <RegionBox x={20} y={24} width={600} height={168} title="Network: compose-lab_default (DNS)" borderStyle="dashed" stroke="var(--brand)" />
          <TechNode x={42} y={76} width={172} height={78} title="db (Healthy)" subtitle="+ volume pgdata" badge="Healthy" glyph="storage" accent="var(--success)" active />
          <TechConnector idPrefix="p6-s6" d="M 214 115 L 274 115" label="ready" labelX={244} labelY={100} active animatePacket />
          <TechNode x={274} y={76} width={172} height={78} title="api (Started)" subtitle="-p 3000:3000" badge="Started" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p6-s6" d="M 446 115 L 486 115" variant="dashed" />
          <TechNode x={486} y={76} width={116} height={78} title="4 / 4" subtitle="Running" glyph="cli" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 7) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 7: Observe service_healthy order in compose ps and compose logs">
          <DiagramDefs idPrefix="p6-s7" />
          <TechNode x={24} y={62} width={274} height={84} title="db-1: Up (healthy)" subtitle="ready to accept connections" badge="1st" glyph="daemon" accent="var(--success)" active />
          <TechConnector idPrefix="p6-s7" d="M 298 104 L 352 104" label="then" labelX={325} labelY={89} active animatePacket />
          <TechNode x={352} y={62} width={264} height={84} title="api-1: Up (:3000)" subtitle="Postgres schema ready" badge="2nd" glyph="container" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 8) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 8: Test /health and POST/GET /tasks writing to Postgres">
          <DiagramDefs idPrefix="p6-s8" />
          <TechNode x={20} y={64} width={156} height={80} title="POST /tasks" subtitle="localhost:3000" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p6-s8" d="M 176 104 L 224 104" active animatePacket />
          <TechNode x={224} y={64} width={164} height={80} title="api (:3000)" subtitle="INSERT INTO tasks" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p6-s8" d="M 388 104 L 444 104" label="@db:5432" labelX={416} labelY={89} color="var(--success)" active animatePacket />
          <TechNode x={444} y={64} width={176} height={80} title="db + pgdata" subtitle="Row id=1 saved" badge="1 Row" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 9) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 9: Query Postgres directly via docker compose exec db psql">
          <DiagramDefs idPrefix="p6-s9" />
          <TechNode x={24} y={62} width={226} height={82} title="docker compose exec" subtitle="db psql -U app -d app" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p6-s9" d="M 250 103 L 344 103" label="Unix socket" labelX={297} labelY={88} active animatePacket />
          <TechNode x={344} y={62} width={272} height={82} title="db (No 5432 Exposed)" subtitle="SELECT * FROM tasks -> (1 row)" badge="Private DB" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 10) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 10: Prove Postgres data survives docker compose down and up -d">
          <DiagramDefs idPrefix="p6-s10" />
          <TechNode x={20} y={62} width={174} height={84} title="compose down" subtitle="Old api & db removed" dashed glyph="container" accent="var(--muted-foreground)" />
          <TechConnector idPrefix="p6-s10" d="M 194 104 L 236 104" active />
          <TechNode x={236} y={62} width={176} height={84} title="Volume: pgdata" subtitle="Row #1 intact on disk" badge="Kept" glyph="storage" accent="var(--success)" active />
          <TechConnector idPrefix="p6-s10" d="M 412 104 L 454 104" active animatePacket />
          <TechNode x={454} y={62} width={166} height={84} title="compose up -d" subtitle="GET /tasks -> count:1" badge="Restored" glyph="container" accent="var(--brand)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 11: Safe compose down preserves pgdata while down -v deletes volumes">
        <DiagramDefs idPrefix="p6-s11" />
        <TechNode x={24} y={62} width={274} height={84} title="docker compose down" subtitle="Removes containers + net · keeps pgdata" badge="Safe" glyph="lock" accent="var(--success)" active />
        <TechNode x={340} y={62} width={276} height={84} title="docker compose down -v" subtitle="Wipes pgdata permanently (dev reset)" badge="Destructive" glyph="storage" accent="var(--warning)" dashed />
      </svg>
    );
  }

  if (projectId === 'lab-07') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 1: TypeScript API workspace and .dockerignore created">
          <DiagramDefs idPrefix="p7-s1" />
          <RegionBox x={24} y={22} width={592} height={166} title="multistage-lab" subtitle="TypeScript API" borderStyle="dashed" stroke="var(--brand)" />
          <TechNode x={44} y={68} width={172} height={82} title="package + tsconfig" subtitle="tsc + @types devDeps" glyph="cli" accent="var(--brand)" active />
          <TechNode x={234} y={68} width={172} height={82} title="src/index.ts" subtitle="/health & /tmp-check" glyph="api" accent="var(--brand)" active />
          <TechNode x={424} y={68} width={172} height={82} title=".dockerignore" subtitle="Drops node_modules" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 2: Naive single-stage Dockerfile.bad with late RUN rm">
          <DiagramDefs idPrefix="p7-s2" />
          <TechNode x={24} y={62} width={186} height={82} title="FROM node:22" subtitle="Full Debian (~900+ MB)" glyph="storage" accent="var(--warning)" active />
          <TechConnector idPrefix="p7-s2" d="M 210 103 L 246 103" active />
          <TechNode x={246} y={62} width={176} height={82} title="RUN npm install" subtitle="Dev tools locked in" glyph="build" accent="var(--warning)" active />
          <TechConnector idPrefix="p7-s2" d="M 422 103 L 458 103" active />
          <TechNode x={458} y={62} width={158} height={82} title="RUN rm -rf" subtitle="Whiteout layer only" badge="Still Bloated" glyph="cli" accent="var(--warning)" dashed />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 3: docker image history api:bad proves immutable earlier layers never shrink">
          <DiagramDefs idPrefix="p7-s3" />
          <TechNode x={24} y={58} width={258} height={90} title="api:bad (~950+ MB)" subtitle="node:22 + npm install + rm layer" badge="Bloated" glyph="storage" accent="var(--warning)" active />
          <TechConnector idPrefix="p7-s3" d="M 282 103 L 352 103" label="history" labelX={317} labelY={88} active />
          <TechNode x={352} y={58} width={264} height={90} title="Immutable OCI Layers" subtitle="RUN rm cannot delete earlier bytes" glyph="lock" accent="var(--warning)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 4: Named builder stage AS build compiles TypeScript and prunes devDependencies">
          <DiagramDefs idPrefix="p7-s4" />
          <RegionBox x={24} y={24} width={592} height={162} title="Stage 1: FROM node:22-alpine AS build" borderStyle="dotted" stroke="var(--brand)" />
          <TechNode x={44} y={68} width={166} height={78} title="npm install" subtitle="TS + express" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p7-s4" d="M 210 107 L 246 107" active animatePacket />
          <TechNode x={246} y={68} width={166} height={78} title="npm run build" subtitle="Emits /app/dist" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p7-s4" d="M 412 107 L 448 107" active animatePacket />
          <TechNode x={448} y={68} width={148} height={78} title="prune --omit=dev" subtitle="Drops TS pkgs" badge="Pruned" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 5) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 5: Stage 2 AS runtime adds UID 10001 and COPY --from=build --chown=appuser:appgroup">
          <DiagramDefs idPrefix="p7-s5" />
          <TechNode x={22} y={62} width={186} height={86} title="Stage 1: AS build" subtitle="dist/ + prod modules" dashed glyph="build" accent="var(--muted-foreground)" />
          <TechConnector idPrefix="p7-s5" d="M 208 105 L 316 105" label="--chown=appuser" labelX={262} labelY={90} active animatePacket />
          <TechNode x={316} y={56} width={302} height={96} title="Stage 2: AS runtime (UID 10001)" subtitle="node:22-alpine · Single-layer ownership" badge="USER appuser" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 6) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 6: Build api:prod (~165 MB) and compare against api:bad (~950+ MB)">
          <DiagramDefs idPrefix="p7-s6" />
          <TechNode x={24} y={58} width={220} height={88} title="api:bad (~950+ MB)" subtitle="Full Debian + npm install layer" dashed glyph="storage" accent="var(--warning)" />
          <TechConnector idPrefix="p7-s6" d="M 244 102 L 326 102" label="~85% cut" labelX={285} labelY={87} active animatePacket />
          <TechNode x={326} y={58} width={290} height={88} title="api:prod (~165 MB)" subtitle="Alpine + prod deps + dist only" badge="Lean History" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 7) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 7: Verify UID 10001 and absence of TypeScript source in api:prod">
          <DiagramDefs idPrefix="p7-s7" />
          <TechNode x={24} y={62} width={268} height={84} title="docker run --rm api:prod id" subtitle="uid=10001(appuser) gid=10001" badge="Non-Root" glyph="lock" accent="var(--success)" active />
          <TechNode x={326} y={62} width={290} height={84} title="ls -la /app" subtitle="dist + node_modules (zero src/*.ts)" badge="Clean" glyph="cli" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 8) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 8: Run prod-api with --read-only, --tmpfs /tmp, and --cap-drop=ALL">
          <DiagramDefs idPrefix="p7-s8" />
          <RegionBox x={24} y={24} width={592} height={168} title="Hardened Container: prod-api (:3000)" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={44} y={70} width={168} height={80} title="USER appuser" subtitle="UID 10001" glyph="lock" accent="var(--success)" active />
          <TechNode x={236} y={70} width={168} height={80} title="--read-only" subtitle="Immutable / + /tmp" glyph="storage" accent="var(--brand)" active />
          <TechNode x={428} y={70} width={168} height={80} title="--cap-drop=ALL" subtitle="Zero kernel caps" badge="Locked" glyph="container" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 9) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 9: Root filesystem rejects /app writes while --tmpfs /tmp succeeds">
          <DiagramDefs idPrefix="p7-s9" />
          <TechNode x={24} y={62} width={274} height={84} title="touch /app/hack.txt" subtitle="Read-only file system (BLOCKED)" badge="EROFS" glyph="lock" accent="var(--warning)" active />
          <TechNode x={338} y={62} width={278} height={84} title="GET /tmp-check" subtitle="Writes /tmp/probe.txt in RAM" badge="/tmp OK" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 10: Clean up prod-api container and test images">
        <DiagramDefs idPrefix="p7-s10" />
        <TechNode x={24} y={62} width={274} height={84} title="docker rm -f prod-api" subtitle="Stops container & frees :3000" dashed glyph="container" accent="var(--muted-foreground)" />
        <TechNode x={338} y={62} width={278} height={84} title="docker rmi api:bad api:prod" subtitle="Reclaims ~1.1 GB local disk" badge="Cleaned" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }

  // lab-08: AWS EC2 Production Deployment (13 steps)
  if (s === 1) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 1: AWS Security Group allows 22 from admin IP plus 80 and 443 only">
        <DiagramDefs idPrefix="p8-s1" />
        <TechNode x={24} y={62} width={274} height={84} title="Allowed Inbound" subtitle="22 (<YOUR_ADMIN_IP>/32) · 80 · 443" badge="Strict Edge" glyph="lock" accent="var(--success)" active />
        <TechNode x={338} y={62} width={278} height={84} title="Blocked Ports" subtitle="2375, 3000, 5432 CLOSED publicly" badge="Zero DB Exposure" glyph="daemon" accent="var(--warning)" dashed />
      </svg>
    );
  }
  if (s === 2) {
    return (
      <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 2: Lock .pem key permissions and test SSH access to EC2">
        <DiagramDefs idPrefix="p8-s2" />
        <TechNode x={24} y={60} width={218} height={82} title="chmod 400 / icacls" subtitle="Owner-only .pem key" badge="Key Safe" glyph="lock" accent="var(--success)" active />
        <TechConnector idPrefix="p8-s2" d="M 242 101 L 368 101" label="ssh :22" labelX={305} labelY={86} active animatePacket />
        <TechNode x={368} y={60} width={248} height={82} title="ubuntu@<EC2_PUBLIC_IP>" subtitle="Interactive SSH shell verified" glyph="cli" accent="var(--brand)" active />
      </svg>
    );
  }
  if (s === 3) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 3: Install Docker Engine and Compose plugin on Ubuntu and add ubuntu to docker group">
        <DiagramDefs idPrefix="p8-s3" />
        <RegionBox x={24} y={22} width={592} height={166} title="Ubuntu EC2 Host" subtitle="Docker Engine + Compose v2" borderStyle="dashed" stroke="var(--brand)" />
        <TechNode x={46} y={68} width={250} height={82} title="docker-ce + compose" subtitle="Official apt installation" glyph="daemon" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s3" d="M 296 109 L 348 109" active />
        <TechNode x={348} y={68} width={246} height={82} title="usermod -aG docker" subtitle="Non-sudo socket access" badge="ubuntu" glyph="lock" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 4) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 4: Configure /etc/docker/daemon.json log rotation and restart Docker">
        <DiagramDefs idPrefix="p8-s4" />
        <TechNode x={24} y={60} width={274} height={84} title="/etc/docker/daemon.json" subtitle="json-file · max-size 10m · max-file 5" badge="50 MB Cap" glyph="cli" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s4" d="M 298 102 L 368 102" label="restart" labelX={333} labelY={87} active animatePacket />
        <TechNode x={368} y={60} width={248} height={84} title="dockerd Active" subtitle="Logging=json-file verified" badge="Disk Safe" glyph="daemon" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 5) {
    return (
      <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 5: Local laptop CLI tunnels over encrypted SSH context to EC2 Docker socket">
        <DiagramDefs idPrefix="p8-s5" />
        <TechNode x={24} y={60} width={210} height={82} title="Developer Laptop" subtitle="docker --context prod-ec2" glyph="cli" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s5" d="M 234 101 L 378 101" label="SSH port 22 tunnel" labelX={306} labelY={86} active animatePacket />
        <TechNode x={378} y={60} width={238} height={82} title="EC2 /var/run/docker.sock" subtitle="No TCP 2375 exposed" badge="Encrypted" glyph="daemon" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 6) {
    return (
      <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 6: Build and push linux/amd64 tagged image 1.4.2 to GHCR">
        <DiagramDefs idPrefix="p8-s6" />
        <TechNode x={24} y={60} width={220} height={82} title="docker buildx build" subtitle="--platform linux/amd64" glyph="build" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s6" d="M 244 101 L 368 101" label="push :1.4.2" labelX={306} labelY={86} active animatePacket />
        <TechNode x={368} y={60} width={248} height={82} title="GHCR Registry" subtitle="ghcr.io/<your-org>/api:1.4.2" badge="No :latest" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 7) {
    return (
      <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 7: DNS A record resolves app.example.com to EC2 public IP">
        <DiagramDefs idPrefix="p8-s7" />
        <TechNode x={24} y={60} width={224} height={82} title="DNS A Record" subtitle="app.example.com" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s7" d="M 248 101 L 372 101" label="resolves to" labelX={310} labelY={86} active animatePacket />
        <TechNode x={372} y={60} width={244} height={82} title="<EC2_PUBLIC_IP>" subtitle="Ready for ACME TLS" badge="Propagated" glyph="lock" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 8) {
    return (
      <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 8: compose.prod.yaml connects Caddy HTTPS, api:1.4.2, and unexposed Postgres">
        <DiagramDefs idPrefix="p8-s8" />
        <TechNode x={20} y={64} width={174} height={82} title="caddy:2-alpine" subtitle=":80/:443 + caddy_data" badge="HTTPS" glyph="network" accent="var(--success)" active />
        <TechConnector idPrefix="p8-s8" d="M 194 105 L 236 105" active />
        <TechNode x={236} y={64} width={182} height={82} title="api:${APP_TAG}" subtitle="unless-stopped" badge="Pinned" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s8" d="M 418 105 L 456 105" active />
        <TechNode x={456} y={64} width={164} height={82} title="postgres:16" subtitle="pgdata_prod (no -p)" badge="Private" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 9) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 9: Authenticate read-only, pull layers, and run compose.prod.yaml up -d">
        <DiagramDefs idPrefix="p8-s9" />
        <TechNode x={20} y={62} width={176} height={82} title="GHCR Read-Only" subtitle="--password-stdin" glyph="lock" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s9" d="M 196 103 L 266 103" label="pull -> up" labelX={231} labelY={88} active animatePacket />
        <TechNode x={266} y={62} width={174} height={82} title="db -> api -> caddy" subtitle="Health-gated boot" badge="3/3 Up" glyph="container" accent="var(--brand)" active />
        <TechNode x={460} y={62} width={160} height={82} title="EC2 Prod Live" subtitle="Ports 80/443 open" badge="Deployed" glyph="network" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 10) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 10: Verify live HTTPS HTTP/2 200, TLS certificate, and docker stats">
        <DiagramDefs idPrefix="p8-s10" />
        <TechNode x={20} y={62} width={196} height={82} title="curl -I https://..." subtitle="HTTP/2 200 OK" badge="TLS Valid" glyph="network" accent="var(--success)" active />
        <TechConnector idPrefix="p8-s10" d="M 216 103 L 258 103" active animatePacket />
        <TechNode x={258} y={62} width={178} height={82} title="Let's Encrypt" subtitle="app.example.com cert" glyph="lock" accent="var(--success)" active />
        <TechConnector idPrefix="p8-s10" d="M 436 103 L 468 103" variant="dashed" />
        <TechNode x={468} y={62} width={152} height={82} title="docker stats" subtitle="API ~64 · DB ~98 MiB" glyph="daemon" accent="var(--brand)" active />
      </svg>
    );
  }
  if (s === 11) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 11: Ship zero-DB-restart release update to APP_TAG=1.4.3">
        <DiagramDefs idPrefix="p8-s11" />
        <TechNode x={20} y={62} width={176} height={82} title="pull api (1.4.3)" subtitle="Pre-fetch layers" glyph="storage" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s11" d="M 196 103 L 252 103" label="up -d" labelX={224} labelY={88} active animatePacket />
        <TechNode x={252} y={62} width={182} height={82} title="api Recreated" subtitle="Swapped to :1.4.3 (~1s)" badge="Updated" glyph="container" accent="var(--brand)" active />
        <TechNode x={454} y={62} width={166} height={82} title="db Unchanged" subtitle="Zero DB restart" badge="Online" glyph="lock" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 12) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 12: Instant immutable tag rollback back to APP_TAG=1.4.2">
        <DiagramDefs idPrefix="p8-s12" />
        <TechNode x={24} y={62} width={176} height={82} title="api (:1.4.3)" subtitle="Regression detected" dashed glyph="container" accent="var(--warning)" />
        <TechConnector idPrefix="p8-s12" d="M 200 103 L 274 103" label="APP_TAG=1.4.2" labelX={237} labelY={88} active animatePacket />
        <TechNode x={274} y={62} width={176} height={82} title="api (:1.4.2)" subtitle="Cached layers (~1s)" badge="Rolled Back" glyph="container" accent="var(--success)" active />
        <TechNode x={468} y={62} width={152} height={82} title="db & caddy" subtitle="Untouched online" glyph="lock" accent="var(--success)" active />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 13: Stop stack, remove prod-ec2 context, and clean up AWS EC2 and Elastic IP">
      <DiagramDefs idPrefix="p8-s13" />
      <TechNode x={24} y={62} width={274} height={84} title="compose down + rm context" subtitle="Containers stopped · prod-ec2 removed" dashed glyph="cli" accent="var(--muted-foreground)" />
      <TechConnector idPrefix="p8-s13" d="M 298 104 L 348 104" variant="dashed" />
      <TechNode x={348} y={62} width={268} height={84} title="AWS Billing Cleanup" subtitle="Terminate EC2 · Release Elastic IP" badge="Cost Safe" glyph="lock" accent="var(--success)" active />
    </svg>
  );
}

/** Final complete architecture diagram rendered strictly upon project completion. */
export function renderFinalLab05To08Svg(projectId: string) {
  if (projectId === 'lab-05') {
    return (
      <svg viewBox="0 0 700 280" className="h-auto w-full select-none" role="img" aria-label="Final complete 3-tier MERN network isolation architecture">
        <DiagramDefs idPrefix="final-p5" />
        <TechNode x={16} y={102} width={128} height={74} title="Public Browser" subtitle="HTTP :8080" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p5" d="M 144 139 L 184 139" active animatePacket />
        <RegionBox x={184} y={24} width={250} height={232} title="edge_net (Public Bridge)" borderStyle="dashed" />
        <RegionBox x={450} y={24} width={234} height={232} title="db_net (--internal)" borderStyle="solid" stroke="var(--success)" />
        <TechNode x={198} y={64} width={174} height={74} title="Nginx proxy" subtitle="/ SPA · /api/ -> api" badge="-p 8080:80" glyph="daemon" accent="var(--brand)" active />
        <TechNode x={312} y={156} width={196} height={78} title="Dual-Homed: api" subtitle="Bridges edge_net & db_net" badge="No Public Port" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p5" d="M 285 138 L 350 156" active animatePacket />
        <TechNode x={488} y={64} width={180} height={74} title="MongoDB :27017" subtitle="2 containers max in db_net" badge="Internal=true" glyph="storage" accent="var(--success)" active />
        <TechConnector idPrefix="final-p5" d="M 508 195 L 578 138" color="var(--success)" active animatePacket />
      </svg>
    );
  }

  if (projectId === 'lab-06') {
    return (
      <svg viewBox="0 0 700 265" className="h-auto w-full select-none" role="img" aria-label="Final complete Docker Compose declarative architecture">
        <DiagramDefs idPrefix="final-p6" />
        <TechNode x={18} y={76} width={160} height={84} title=".env + compose.yaml" subtitle="Declarative config + ${VAR}" glyph="cli" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p6" d="M 178 118 L 222 118" label="up -d" labelX={200} labelY={104} active animatePacket />
        <RegionBox x={222} y={24} width={460} height={216} title="Compose Bridge: compose-lab_default" borderStyle="dashed" stroke="var(--brand)" />
        <TechNode x={242} y={62} width={196} height={72} title="Service: db" subtitle="pg_isready healthy probe" badge="Healthy" glyph="daemon" accent="var(--success)" active />
        <TechNode x={242} y={152} width={196} height={66} title="Volume: pgdata" subtitle="Preserved across down" badge="Durable" glyph="storage" accent="var(--success)" active />
        <TechConnector idPrefix="final-p6" d="M 340 134 L 340 152" color="var(--success)" />
        <TechConnector idPrefix="final-p6" d="M 438 98 L 494 98" label="service_healthy" labelX={466} labelY={84} active animatePacket />
        <TechNode x={494} y={62} width={168} height={88} title="Service: api" subtitle="DNS @db:5432 · :3000" badge="-p 3000:3000" glyph="container" accent="var(--brand)" active />
      </svg>
    );
  }

  if (projectId === 'lab-07') {
    return (
      <svg viewBox="0 0 700 265" className="h-auto w-full select-none" role="img" aria-label="Final complete hardened multi-stage build and runtime architecture">
        <DiagramDefs idPrefix="final-p7" />
        <RegionBox x={18} y={24} width={224} height={214} title="Stage 1: AS build (~950 MB)" subtitle="Excluded" borderStyle="dotted" />
        <TechNode x={34} y={62} width={192} height={66} title="npm install + tsc" subtitle="Compilers & devDependencies" glyph="build" accent="var(--muted-foreground)" />
        <TechNode x={34} y={148} width={192} height={66} title="dist/ + pruned deps" subtitle="npm prune --omit=dev" glyph="storage" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p7" d="M 226 178 L 288 178" label="--chown=appuser" labelX={257} labelY={164} active animatePacket />
        <RegionBox x={288} y={24} width={394} height={214} title="Stage 2: Hardened api:prod (~165 MB)" borderStyle="solid" stroke="var(--success)" />
        <TechNode x={306} y={62} width={174} height={74} title="USER appuser (10001)" subtitle="No root privileges" badge="Non-root" glyph="lock" accent="var(--success)" active />
        <TechNode x={306} y={152} width={174} height={64} title="Clean Node Runtime" subtitle="Only compiled artifacts" glyph="container" accent="var(--brand)" active />
        <TechNode x={500} y={82} width={164} height={106} title="Runtime Locks" subtitle="--read-only · --tmpfs /tmp · --cap-drop=ALL" badge="Locked" glyph="daemon" accent="var(--success)" active />
      </svg>
    );
  }

  // Final Complete Architecture for lab-08 (AWS EC2 Production Deployment)
  return (
    <svg viewBox="0 0 700 280" className="h-auto w-full select-none" role="img" aria-label="Final complete AWS EC2 HTTPS production Docker architecture">
      <DiagramDefs idPrefix="final-p8" />
      <TechNode x={16} y={18} width={196} height={54} title="Buildx / CI" subtitle="linux/amd64 -> GHCR :1.4.2" glyph="build" accent="var(--brand)" active />
      <TechNode x={238} y={18} width={206} height={54} title="Operator SSH Context" subtitle="Encrypted port 22 tunnel" glyph="cli" accent="var(--brand)" active />
      <TechNode x={470} y={18} width={212} height={54} title="Public HTTPS Users" subtitle="app.example.com via :443" badge="TLS" glyph="network" accent="var(--success)" active />

      <RegionBox x={16} y={96} width={666} height={168} title="AWS EC2 Ubuntu Host · Firewall 80/443 + daemon.json 50 MB Logs" borderStyle="dashed" />
      <TechNode x={34} y={142} width={184} height={88} title="Caddy Reverse Proxy" subtitle="Auto HTTPS + caddy_data" badge="Port 443" glyph="network" accent="var(--success)" active />
      <TechConnector idPrefix="final-p8" d="M 218 186 L 256 186" active animatePacket />
      <TechNode x={256} y={142} width={196} height={88} title="Service: api (:1.4.2)" subtitle="Pre-pulled pinned registry tag" badge="Surgical Swap" glyph="container" accent="var(--brand)" active />
      <TechConnector idPrefix="final-p8" d="M 452 186 L 490 186" color="var(--success)" active animatePacket />
      <TechNode x={490} y={142} width={174} height={88} title="Postgres + pgdata_prod" subtitle="Private DB · Durable EBS" badge="Uninterrupted" glyph="storage" accent="var(--success)" active />
    </svg>
  );
}
