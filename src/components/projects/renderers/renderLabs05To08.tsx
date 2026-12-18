import { DiagramDefs, RegionBox, TechConnector, TechNode } from '@/components/illustrations/diagramKit';
import type { StageChangeMeta } from './renderLabs01To04';

export function getLab05To08StageChanges(
  projectId: string,
  stepIndex: number,
): StageChangeMeta | null {
  if (projectId === 'lab-05') {
    const stages: StageChangeMeta[] = [
      { before: 'Flat single shared network', after: 'edge_net + air-gapped --internal db_net bridges created', highlight: '+ 2 isolated networks' },
      { before: 'Empty internal database subnet', after: 'mongo container mounts mongo_data strictly inside db_net', highlight: '+ mongo on db_net' },
      { before: 'Database unreached by frontend', after: 'Dual-homed api connects db_net and bridges onto edge_net', highlight: '+ api dual-homed' },
      { before: 'Raw API container with no SPA proxy', after: 'Nginx proxy on :80 serves React dist/ and forwards /api/ -> api', highlight: '+ Nginx ingress :80' },
      { before: 'Unverified tier isolation', after: 'Live HTTP flow verified while db_net holds Internal=true (2 containers)', highlight: 'Internal=true verified' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-06') {
    const stages: StageChangeMeta[] = [
      { before: 'Hardcoded credentials inside config files', after: '.env supplies local passwords & ports via ${VAR} substitution', highlight: '+ .env config' },
      { before: 'No database definition in YAML', after: 'db Postgres 16 declares pgdata volume + pg_isready healthcheck', highlight: '+ db (pgdata + probe)' },
      { before: 'Blind parallel container boot races', after: 'api adds depends_on condition: service_healthy + @db DNS', highlight: '+ service_healthy gate' },
      { before: 'Manual docker commands', after: 'compose up -d --build launches network, volume & stack cleanly', highlight: '4/4 Stack Up' },
      { before: 'Running temporary dev stack', after: 'compose ps/logs checked; compose down preserves pgdata volume', highlight: 'Clean down + pgdata safe' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-07') {
    const stages: StageChangeMeta[] = [
      { before: 'Single-stage bloated FROM (~950 MB)', after: 'Named Stage 1 (AS build) holds TypeScript tools cleanly isolated', highlight: 'AS build cached' },
      { before: 'Uncompiled TS + all devDependencies', after: 'npm run build emits dist/ and npm prune --omit=dev strips tooling', highlight: 'Compiled + pruned' },
      { before: 'Root runtime + extra chmod layer', after: 'Clean Stage 2 runs UID 10001 with COPY --from=build --chown', highlight: 'Non-root AS runtime' },
      { before: 'Untested layer byte footprint', after: 'api:prod built cleanly (~165 MB vs ~950 MB) verified in history', highlight: '~165 MB verified' },
      { before: 'Writable container filesystem + root caps', after: 'prod-api executes under --read-only, --tmpfs /tmp & --cap-drop=ALL', highlight: 'Hardened runtime' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-08') {
    const stages: StageChangeMeta[] = [
      { before: 'Exposed host ports + unbounded logs', after: 'EC2 firewall locks 80/443 + daemon.json caps logs at 50 MB max', highlight: 'Hardened host + logs' },
      { before: 'Risky remote TCP socket or copy-paste SSH', after: 'Encrypted SSH docker context prod-ec2 manages host over port 22', highlight: 'SSH context tunnel' },
      { before: 'Compiling live source inside tiny EC2 RAM', after: 'CI builds linux/amd64 images and pushes immutable tags to GHCR', highlight: 'CI -> Registry' },
      { before: 'Ad-hoc container flags on EC2', after: 'compose.prod.yaml wires Caddy HTTPS, pinned APP_TAG & EBS volume', highlight: 'TLS + pinned tags' },
      { before: 'Stale containers serving traffic', after: 'Read-only pull pre-fetches layers then swaps ONLY api seamlessly', highlight: 'Zero-DB-restart deploy' },
      { before: 'Unverified live production endpoint', after: 'HTTPS :443 returns HTTP/2 200 with healthy RAM stats & tag rollback', highlight: 'Live HTTPS 200 OK' },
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
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 1: Two separate bridge networks edge_net and internal db_net created">
          <DiagramDefs idPrefix="p5-s1" />
          <RegionBox x={20} y={24} width={286} height={164} title="edge_net (Bridge)" subtitle="Routable" borderStyle="dashed" stroke="var(--brand)" />
          <TechNode x={44} y={74} width={238} height={74} title="Web Proxy Zone" subtitle="Ready for proxy + api" glyph="network" accent="var(--brand)" active />
          <RegionBox x={334} y={24} width={286} height={164} title="db_net (--internal)" subtitle="No external route" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={358} y={74} width={238} height={74} title="Air-Gapped DB Zone" subtitle="Blocked from public internet" badge="Isolated" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 2: MongoDB launched strictly inside internal db_net with persistent mongo_data volume">
          <DiagramDefs idPrefix="p5-s2" />
          <RegionBox x={22} y={22} width={356} height={172} title="db_net (--internal)" subtitle="Zero host port" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={46} y={74} width={308} height={82} title="Container: mongo" subtitle=":27017 · Locked inside db_net" badge="No -p Port" glyph="container" accent="var(--success)" active />
          <TechConnector idPrefix="p5-s2" d="M 354 115 L 424 115" variant="bidirectional" label="/data/db" labelX={389} labelY={101} color="var(--success)" active animatePacket />
          <TechNode x={424} y={74} width={192} height={82} title="Volume: mongo_data" subtitle="Durable host storage" badge="Durable" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 3: Express api container connects to both edge_net and db_net">
          <DiagramDefs idPrefix="p5-s3" />
          <RegionBox x={20} y={28} width={246} height={158} title="edge_net" borderStyle="dashed" />
          <RegionBox x={374} y={28} width={246} height={158} title="db_net (--internal)" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={196} y={68} width={248} height={86} title="Dual-Homed: api (:3000)" subtitle="veth1 edge_net + veth2 db_net" badge="docker network connect" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s3" d="M 102 111 L 196 111" label="edge link" labelX={149} labelY={97} active />
          <TechConnector idPrefix="p5-s3" d="M 444 111 L 540 111" label="db link" labelX={492} labelY={97} color="var(--success)" active animatePacket />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 4: Nginx proxy listens publicly on port 80, serves React dist, and forwards /api/ to api container">
          <DiagramDefs idPrefix="p5-s4" />
          <TechNode x={16} y={66} width={128} height={78} title="Public Browser" subtitle="Port :80" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s4" d="M 144 105 L 186 105" active animatePacket />
          <TechNode x={186} y={56} width={206} height={96} title="Nginx proxy (edge_net)" subtitle="/ -> React dist/ static files" badge="-p 80:80" glyph="daemon" accent="var(--brand)" active />
          <TechConnector idPrefix="p5-s4" d="M 392 105 L 460 105" label="/api/ -> DNS api" labelX={426} labelY={91} active animatePacket />
          <TechNode x={460} y={66} width={162} height={78} title="api:3000" subtitle="Reached via DNS" glyph="container" accent="var(--success)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 5: Verify end-to-end health and confirm db_net contains only 2 containers">
        <DiagramDefs idPrefix="p5-s5" />
        <TechNode x={18} y={66} width={150} height={78} title="curl localhost/api" subtitle="HTTP 200 db:connected" badge="Live" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p5-s5" d="M 168 105 L 222 105" active animatePacket />
        <TechNode x={222} y={66} width={166} height={78} title="proxy -> api" subtitle="proxy stays in edge_net" glyph="daemon" accent="var(--brand)" active />
        <TechConnector idPrefix="p5-s5" d="M 388 105 L 434 105" label="db_net" labelX={411} labelY={91} color="var(--success)" active />
        <TechNode x={434} y={58} width={188} height={92} title="db_net Audit" subtitle="Internal=true · Containers=2" badge="Verified" glyph="lock" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-06') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 1: .env injects variables into compose.yaml">
          <DiagramDefs idPrefix="p6-s1" />
          <TechNode x={30} y={60} width={220} height={82} title=".env (Gitignored)" subtitle="POSTGRES_USER, DB_PASSWORD" badge="Local Only" glyph="lock" accent="var(--warning)" active />
          <TechConnector idPrefix="p6-s1" d="M 250 101 L 348 101" label="interpolates" labelX={299} labelY={87} active animatePacket />
          <TechNode x={348} y={60} width={262} height={82} title="compose.yaml (Committed)" subtitle="Reads ${VAR} without raw secrets" glyph="cli" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 2: db service declares persistent pgdata volume and pg_isready healthcheck">
          <DiagramDefs idPrefix="p6-s2" />
          <TechNode x={24} y={62} width={236} height={86} title="Service: db (postgres:16)" subtitle="Health probe: pg_isready -U app" badge="Healthcheck" glyph="daemon" accent="var(--success)" active />
          <TechConnector idPrefix="p6-s2" d="M 260 105 L 336 105" variant="bidirectional" label="/var/lib/postgresql/data" labelX={298} labelY={91} color="var(--success)" active />
          <TechNode x={336} y={62} width={276} height={86} title="Top-Level Volume: pgdata" subtitle="Declared under compose volumes: pgdata:" badge="Durable" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 3: api waits for db service_healthy before starting">
          <DiagramDefs idPrefix="p6-s3" />
          <TechNode x={26} y={62} width={216} height={82} title="Service: db" subtitle="starting -> pg_isready -> healthy" badge="Healthy Gate" glyph="daemon" accent="var(--success)" active />
          <TechConnector idPrefix="p6-s3" d="M 242 103 L 366 103" label="service_healthy" labelX={304} labelY={89} active animatePacket />
          <TechNode x={366} y={62} width={248} height={82} title="Service: api (PORT 3000)" subtitle="Connects to @db:5432 safely" badge="Starts 2nd" glyph="container" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 4: docker compose up builds network, volume, db, and api together">
          <DiagramDefs idPrefix="p6-s4" />
          <RegionBox x={20} y={24} width={600} height={168} title="Stack Network: project_default (DNS)" borderStyle="dashed" stroke="var(--brand)" />
          <TechNode x={44} y={76} width={165} height={78} title="db (Healthy)" subtitle="+ volume pgdata" badge="Ready" glyph="storage" accent="var(--success)" active />
          <TechConnector idPrefix="p6-s4" d="M 209 115 L 270 115" label="ready" labelX={239} labelY={101} active animatePacket />
          <TechNode x={270} y={76} width={165} height={78} title="api (Started)" subtitle="-p 3000:3000" badge="Up" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p6-s4" d="M 435 115 L 486 115" variant="dashed" />
          <TechNode x={486} y={76} width={116} height={78} title="4 / 4" subtitle="Provisioned" glyph="cli" accent="var(--success)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 5: compose down stops containers and removes network while preserving pgdata volume">
        <DiagramDefs idPrefix="p6-s5" />
        <TechNode x={26} y={62} width={270} height={82} title="api + db + project_default" subtitle="Removed cleanly by docker compose down" dashed glyph="container" accent="var(--muted-foreground)" />
        <TechNode x={340} y={62} width={272} height={82} title="Volume: pgdata" subtitle="Preserved safely on disk (unless -v)" badge="Kept" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-07') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 1: Named builder stage AS build caches npm ci dependencies">
          <DiagramDefs idPrefix="p7-s1" />
          <RegionBox x={30} y={24} width={580} height={162} title="Stage 1: FROM node:22-alpine AS build" borderStyle="dotted" stroke="var(--brand)" />
          <TechNode x={56} y={68} width={235} height={78} title="COPY package*.json ./" subtitle="Cached dependency manifests" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p7-s1" d="M 291 107 L 350 107" active animatePacket />
          <TechNode x={350} y={68} width={235} height={78} title="RUN npm ci" subtitle="Holds TypeScript & devDeps" badge="AS build" glyph="build" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 2: Compile TypeScript into dist and prune devDependencies inside Stage 1">
          <DiagramDefs idPrefix="p7-s2" />
          <TechNode x={24} y={64} width={170} height={76} title="src/*.ts Source" subtitle="TypeScript code" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p7-s2" d="M 194 102 L 242 102" active animatePacket />
          <TechNode x={242} y={64} width={180} height={76} title="npm run build" subtitle="Emits JS -> /app/dist" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p7-s2" d="M 422 102 L 468 102" active animatePacket />
          <TechNode x={468} y={64} width={150} height={76} title="npm prune --omit=dev" subtitle="Drops TS & lint pkgs" badge="Pruned" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 3: Clean runtime stage copies only dist and pruned node_modules with non-root UID 10001">
          <DiagramDefs idPrefix="p7-s3" />
          <TechNode x={22} y={62} width={196} height={86} title="Stage 1: AS build" subtitle="dist/ + prod node_modules" dashed glyph="build" accent="var(--muted-foreground)" />
          <TechConnector idPrefix="p7-s3" d="M 218 105 L 316 105" label="--chown=app:app" labelX={267} labelY={91} active animatePacket />
          <TechNode x={316} y={56} width={302} height={96} title="Stage 2: AS runtime (UID 10001)" subtitle="node:22-alpine · Zero compilers · Single copy layer" badge="USER app" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 4: Build api:prod and verify minimal layer sizes with docker image history">
          <DiagramDefs idPrefix="p7-s4" />
          <TechNode x={26} y={56} width={220} height={90} title="api:prod (~165 MB)" subtitle="Alpine (135 MB) + deps (26 MB) + dist (420 KB)" badge="~82% Saved" glyph="storage" accent="var(--success)" active />
          <TechConnector idPrefix="p7-s4" d="M 246 101 L 328 101" label="history" labelX={287} labelY={88} active animatePacket />
          <TechNode x={328} y={56} width={286} height={90} title="docker image history api:prod" subtitle="Zero Stage 1 compiler layers present" glyph="cli" accent="var(--brand)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 5: Run prod-api with read-only rootfs, tmpfs /tmp, and dropped Linux capabilities">
        <DiagramDefs idPrefix="p7-s5" />
        <RegionBox x={30} y={24} width={580} height={168} title="Hardened Container: prod-api (:3000)" borderStyle="solid" stroke="var(--success)" />
        <TechNode x={50} y={70} width={166} height={80} title="USER app" subtitle="Unprivileged UID 10001" glyph="lock" accent="var(--success)" active />
        <TechNode x={238} y={70} width={168} height={80} title="--read-only" subtitle="Immutable / (+ --tmpfs /tmp)" glyph="storage" accent="var(--brand)" active />
        <TechNode x={428} y={70} width={162} height={80} title="--cap-drop=ALL" subtitle="Zero root kernel caps" badge="Locked" glyph="container" accent="var(--success)" active />
      </svg>
    );
  }

  // lab-08: AWS EC2 Production Deployment (6 steps)
  if (s === 1) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 1: EC2 firewall restricts ports to 22 admin, 80, and 443 plus 50 MB daemon log cap">
        <DiagramDefs idPrefix="p8-s1" />
        <TechNode x={24} y={62} width={268} height={82} title="AWS Security Group" subtitle="Open: 22 (Admin), 80/443 · Closed: 3000, 5432, 2375" badge="Minimal Edge" glyph="lock" accent="var(--success)" active />
        <TechConnector idPrefix="p8-s1" d="M 292 103 L 348 103" variant="dashed" />
        <TechNode x={348} y={62} width={268} height={82} title="/etc/docker/daemon.json" subtitle="json-file capped at 5 x 10 MB = 50 MB" badge="Log Rotation" glyph="daemon" accent="var(--brand)" active />
      </svg>
    );
  }
  if (s === 2) {
    return (
      <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 2: Local laptop CLI tunnels over encrypted SSH context to EC2 Docker socket">
        <DiagramDefs idPrefix="p8-s2" />
        <TechNode x={24} y={60} width={210} height={82} title="Developer Laptop" subtitle="docker --context prod-ec2" glyph="cli" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s2" d="M 234 101 L 378 101" label="SSH port 22 tunnel" labelX={306} labelY={87} active animatePacket />
        <TechNode x={378} y={60} width={238} height={82} title="EC2 /var/run/docker.sock" subtitle="No public TCP 2375 needed" badge="Encrypted" glyph="daemon" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 3) {
    return (
      <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 3: GitHub Actions CI compiles linux/amd64 image and pushes immutable version tag to GHCR">
        <DiagramDefs idPrefix="p8-s3" />
        <TechNode x={24} y={60} width={220} height={82} title="GitHub Actions CI" subtitle="buildx --platform linux/amd64" glyph="build" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s3" d="M 244 101 L 368 101" label="push tag :v1.4.2" labelX={306} labelY={87} active animatePacket />
        <TechNode x={368} y={60} width={248} height={82} title="GHCR Registry" subtitle="ghcr.io/acme/api:v1.4.2" badge="Immutable" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 4) {
    return (
      <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 4: compose.prod.yaml connects Caddy auto-TLS, pinned API image tag, and Postgres EBS volume">
        <DiagramDefs idPrefix="p8-s4" />
        <TechNode x={20} y={64} width={174} height={82} title="Caddy TLS (:80/:443)" subtitle="caddy_data cert volume" badge="HTTPS" glyph="network" accent="var(--success)" active />
        <TechConnector idPrefix="p8-s4" d="M 194 105 L 236 105" active />
        <TechNode x={236} y={64} width={182} height={82} title="api:${APP_TAG}" subtitle="unless-stopped policy" badge="Pinned" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s4" d="M 418 105 L 456 105" active />
        <TechNode x={456} y={64} width={164} height={82} title="Postgres db" subtitle="pgdata_prod EBS vol" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 5) {
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 5: EC2 pulls layers first then replaces only api while keeping db running untouched">
        <DiagramDefs idPrefix="p8-s5" />
        <TechNode x={20} y={62} width={170} height={82} title="GHCR Pre-Pull" subtitle="Read-only token login" glyph="storage" accent="var(--brand)" active />
        <TechConnector idPrefix="p8-s5" d="M 190 103 L 246 103" label="pull -> up -d" labelX={218} labelY={89} active animatePacket />
        <TechNode x={246} y={62} width={182} height={82} title="api Recreated" subtitle="Swapped to :v1.4.2 (~1s)" badge="Updated" glyph="container" accent="var(--brand)" active />
        <TechNode x={454} y={62} width={166} height={82} title="db Unchanged" subtitle="Remains healthy online" badge="No Restart" glyph="lock" accent="var(--success)" active />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Step 6: Verify live HTTPS 200 OK, check docker stats RAM headroom, and confirm instant tag rollback">
      <DiagramDefs idPrefix="p8-s6" />
      <TechNode x={24} y={62} width={180} height={82} title="HTTPS Verification" subtitle="curl -> HTTP/2 200 OK" badge="TLS Live" glyph="network" accent="var(--success)" active />
      <TechConnector idPrefix="p8-s6" d="M 204 103 L 254 103" active animatePacket />
      <TechNode x={254} y={62} width={184} height={82} title="docker stats" subtitle="API ~64 MiB · DB ~98 MiB" glyph="daemon" accent="var(--brand)" active />
      <TechConnector idPrefix="p8-s6" d="M 438 103 L 478 103" variant="dashed" />
      <TechNode x={478} y={62} width={140} height={82} title="Tag Rollback" subtitle="APP_TAG=v1.4.1" glyph="cli" accent="var(--warning)" active />
    </svg>
  );
}

/** Final complete architecture diagram rendered strictly upon project completion. */
export function renderFinalLab05To08Svg(projectId: string) {
  if (projectId === 'lab-05') {
    return (
      <svg viewBox="0 0 700 280" className="h-auto w-full select-none" role="img" aria-label="Final complete 3-tier MERN network isolation architecture">
        <DiagramDefs idPrefix="final-p5" />
        <TechNode x={16} y={102} width={128} height={74} title="Public Browser" subtitle="HTTP :80" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p5" d="M 144 139 L 184 139" active animatePacket />
        <RegionBox x={184} y={24} width={250} height={232} title="edge_net (Public Bridge)" borderStyle="dashed" />
        <RegionBox x={450} y={24} width={234} height={232} title="db_net (--internal)" borderStyle="solid" stroke="var(--success)" />
        <TechNode x={198} y={64} width={174} height={74} title="Nginx proxy" subtitle="/ React · /api/ -> api" badge="-p 80:80" glyph="daemon" accent="var(--brand)" active />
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
        <RegionBox x={222} y={24} width={460} height={216} title="Compose Bridge: project_default" borderStyle="dashed" stroke="var(--brand)" />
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
        <TechNode x={34} y={62} width={192} height={66} title="npm ci + tsc build" subtitle="Compilers & devDependencies" glyph="build" accent="var(--muted-foreground)" />
        <TechNode x={34} y={148} width={192} height={66} title="dist/ + pruned deps" subtitle="npm prune --omit=dev" glyph="storage" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p7" d="M 226 178 L 288 178" label="--chown=app" labelX={257} labelY={164} active animatePacket />
        <RegionBox x={288} y={24} width={394} height={214} title="Stage 2: Hardened api:prod (~165 MB)" borderStyle="solid" stroke="var(--success)" />
        <TechNode x={306} y={62} width={174} height={74} title="USER app (10001)" subtitle="No root privileges" badge="Non-root" glyph="lock" accent="var(--success)" active />
        <TechNode x={306} y={152} width={174} height={64} title="Clean Node Runtime" subtitle="Only compiled artifacts" glyph="container" accent="var(--brand)" active />
        <TechNode x={500} y={82} width={164} height={106} title="Runtime Locks" subtitle="--read-only · --tmpfs /tmp · --cap-drop=ALL" badge="Locked" glyph="daemon" accent="var(--success)" active />
      </svg>
    );
  }

  // Final Complete Architecture for lab-08 (AWS EC2 Production Deployment)
  return (
    <svg viewBox="0 0 700 280" className="h-auto w-full select-none" role="img" aria-label="Final complete AWS EC2 HTTPS production Docker architecture">
      <DiagramDefs idPrefix="final-p8" />
      <TechNode x={16} y={18} width={196} height={54} title="GitHub Actions CI" subtitle="linux/amd64 -> GHCR :v1.4.2" glyph="build" accent="var(--brand)" active />
      <TechNode x={238} y={18} width={206} height={54} title="Operator SSH Context" subtitle="Encrypted port 22 tunnel" glyph="cli" accent="var(--brand)" active />
      <TechNode x={470} y={18} width={212} height={54} title="Public HTTPS Users" subtitle="HTTP/2 200 OK via :443" badge="TLS" glyph="network" accent="var(--success)" active />

      <RegionBox x={16} y={96} width={666} height={168} title="AWS EC2 Ubuntu Host · Firewall 80/443 + daemon.json 50 MB Logs" borderStyle="dashed" />
      <TechNode x={34} y={142} width={184} height={88} title="Caddy Reverse Proxy" subtitle="Auto HTTPS + caddy_data" badge="Port 443" glyph="network" accent="var(--success)" active />
      <TechConnector idPrefix="final-p8" d="M 218 186 L 256 186" active animatePacket />
      <TechNode x={256} y={142} width={196} height={88} title="Service: api (:v1.4.2)" subtitle="Pre-pulled pinned registry tag" badge="Surgical Swap" glyph="container" accent="var(--brand)" active />
      <TechConnector idPrefix="final-p8" d="M 452 186 L 490 186" color="var(--success)" active animatePacket />
      <TechNode x={490} y={142} width={174} height={88} title="Postgres + pgdata_prod" subtitle="Private DB · Durable EBS" badge="Uninterrupted" glyph="storage" accent="var(--success)" active />
    </svg>
  );
}
