import { DiagramDefs, RegionBox, TechConnector, TechNode } from '@/components/illustrations/diagramKit';
import type { StageChangeMeta } from './renderLabs01To04';

export function getLab05To08StageChanges(
  projectId: string,
  stepIndex: number
): StageChangeMeta | null {
  if (projectId === 'lab-05') {
    const stages: StageChangeMeta[] = [
      { before: 'Single flat bridge exposes DB', after: 'Dual-network 3-tier topology planned (edge_net + db_net)', highlight: '3-tier design' },
      { before: 'No dedicated proxy bridge', after: 'Public-facing bridge edge_net created for proxy & API', highlight: '+ edge_net' },
      { before: 'Database reachable on external bridge', after: 'Air-gapped bridge db_net (--internal) blocks outbound egress', highlight: '+ db_net (--internal)' },
      { before: 'Empty db_net subnet', after: 'MongoDB container attached strictly inside db_net + mongo-data', highlight: '+ mongo (db_net only)' },
      { before: 'API disconnected from stack', after: 'Express API bridges db_net and edge_net (dual-homed)', highlight: '+ api (edge + db)' },
      { before: 'Separate React SPA & API ports', after: 'nginx.conf routes / to SPA assets and /api to api:5000', highlight: '+ Nginx routing rule' },
      { before: 'No single entry gateway', after: 'Nginx proxy container exposed on :80 inside edge_net', highlight: '+ web proxy (:80)' },
      { before: 'Unverified end-to-end ingress', after: 'Browser :80 hits Nginx -> /api -> Express -> MongoDB', highlight: 'MERN E2E live' },
      { before: 'Unproven DB isolation', after: 'Ping test confirms proxy cannot reach mongo on db_net directly', highlight: 'Air-gap verified' },
      { before: 'Running 3-tier manual containers', after: 'All containers & subnets cleaned cleanly', highlight: 'Clean teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-06') {
    const stages: StageChangeMeta[] = [
      { before: 'Imperative multi-line docker run CLI', after: 'Single declarative compose.yaml blueprint planned', highlight: 'Declarative IaC' },
      { before: 'Hardcoded passwords inside commands', after: '.env supplies interpolated environment configuration safely', highlight: '+ .env config' },
      { before: 'No Compose database spec', after: 'db service (postgres:16-alpine) + named pgdata declared', highlight: '+ db service' },
      { before: 'API races ahead of Postgres init', after: 'pg_isready healthcheck delays dependents until ready', highlight: '+ healthcheck' },
      { before: 'Unordered startup dependency', after: 'api service gated by condition: service_healthy', highlight: '+ depends_on healthy' },
      { before: 'Unvalidated YAML syntax', after: 'docker compose config validates merged YAML + .env vars', highlight: 'Spec valid' },
      { before: 'Stopped stack', after: 'docker compose up -d boots bridge, volume, db -> healthy -> api', highlight: 'Stack UP' },
      { before: 'Unverified service states', after: 'docker compose ps reports healthy & running across stack', highlight: 'All healthy' },
      { before: 'Disconnected log streams', after: 'docker compose logs merges color-coded stdout from services', highlight: 'Unified logs' },
      { before: 'Running stack', after: 'docker compose down stops containers & retains pgdata volume', highlight: 'Volume preserved' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-07') {
    const stages: StageChangeMeta[] = [
      { before: 'Unoptimized ~340 MB image', after: 'Build dependencies identified for removal from runtime', highlight: 'Size bloat mapped' },
      { before: 'No multi-stage pipeline', after: 'Stage 1 (AS build) installs full TypeScript toolchain', highlight: 'Stage 1: AS build' },
      { before: 'Uncompiled .ts source + dev deps', after: 'tsc emits /app/dist & npm prune strips devDependencies', highlight: 'Dist + prod deps' },
      { before: 'Heavy builder image', after: 'Stage 2 (AS runtime) starts from lean alpine base', highlight: 'Stage 2: AS runtime' },
      { before: 'Root UID 0 default runtime', after: 'Dedicated non-root appgroup & appuser created', highlight: '+ appuser UID' },
      { before: 'Full workspace copied as root', after: 'COPY --from=build --chown=appuser copies dist/ only', highlight: '--chown copy' },
      { before: 'Dockerfile spec ready', after: 'BuildKit produces hardened ~145 MB api:prod image', highlight: 'api:prod built' },
      { before: 'Unknown layer weight', after: 'docker image history confirms zero build tooling in final image', highlight: 'Layers audited' },
      { before: 'Default permissive container', after: 'Started with --read-only, --cap-drop=ALL & no-new-privileges', highlight: 'Hardened runtime' },
      { before: 'Unverified UID inside container', after: 'Non-root appuser verified live & container stopped cleanly', highlight: 'Hardening proven' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  // lab-08: Production AWS EC2
  const stages: StageChangeMeta[] = [
    { before: 'Wide open cloud security group', after: 'EC2 Firewall restricted strictly to TCP 22, 80, and 443', highlight: 'EC2 SG hardened' },
    { before: 'Unlimited json-file container logs', after: 'daemon.json caps logs at 10m x 3 files to protect EBS disk', highlight: 'Log caps active' },
    { before: 'Manual SSH command copy-pasting', after: 'Docker SSH context routes local CLI cleanly to EC2 daemon', highlight: '+ SSH context' },
    { before: 'Building heavy images directly on EC2', after: 'CI pipeline builds & pushes pinned version tag to registry', highlight: 'CI -> Registry' },
    { before: 'No production TLS reverse proxy', after: 'compose.prod.yaml pairs Caddy TLS proxy, API & internal DB', highlight: '+ compose.prod.yaml' },
    { before: 'Unauthenticated registry pulls', after: 'EC2 authenticates safely with read-only registry token', highlight: 'Registry login' },
    { before: 'Stale image on EC2 disk', after: 'EC2 pulls exact immutable version tag without compiling locally', highlight: 'Image pulled' },
    { before: 'Idle production spec', after: 'Caddy obtains TLS cert, starts API, and gates healthchecks', highlight: 'HTTPS Stack LIVE' },
    { before: 'Unverified public endpoint', after: 'Live HTTPS /health & EC2 CPU/RAM headroom verified', highlight: 'Health + headroom OK' },
    { before: 'Risk of stale layers filling EBS', after: 'Tag rollback practiced & docker image prune frees stale layers', highlight: 'Rollback & hygiene' },
  ];
  return stages[Math.min(stepIndex, stages.length - 1)];
}

export function renderLab05To08Svg(projectId: string, stepIndex: number) {
  const s = stepIndex + 1;

  if (projectId === 'lab-05') {
    const hasEdge = s >= 2;
    const hasDbNet = s >= 3;
    const hasMongo = s >= 4 && s <= 9;
    const hasApi = s >= 5 && s <= 9;
    const hasProxy = s >= 7 && s <= 9;
    const liveFlow = s === 8;
    const isolatedTest = s === 9;

    return (
      <svg viewBox="0 0 640 350" className="h-auto w-full select-none" role="img" aria-label={`MERN 3-tier segmented networks stage ${s}`}>
        <DiagramDefs idPrefix="proj-mern" />

        <TechNode
          x={14}
          y={112}
          width={116}
          height={90}
          title="Browser"
          subtitle=":80 Ingress"
          glyph="user"
          accent="var(--ch-01)"
          active={liveFlow || hasProxy}
        />

        {hasEdge ? (
          <RegionBox
            x={150}
            y={20}
            width={236}
            height={310}
            title="edge_net (Public Bridge)"
            subtitle="Proxy + API gateway"
            borderStyle="dashed"
            stroke="var(--ch-05)"
            titleColor="var(--ch-05)"
          />
        ) : (
          <RegionBox x={150} y={20} width={236} height={310} title="edge_net (Pending)" borderStyle="dotted" stroke="var(--border)" />
        )}

        {hasDbNet ? (
          <RegionBox
            x={404}
            y={20}
            width={222}
            height={310}
            title="db_net (--internal)"
            subtitle="Air-gapped from internet"
            borderStyle="dashed"
            stroke="var(--ch-06)"
            titleColor="var(--ch-06)"
          />
        ) : (
          <RegionBox x={404} y={20} width={222} height={310} title="db_net (Pending)" borderStyle="dotted" stroke="var(--border)" />
        )}

        {hasProxy && (
          <>
            <TechConnector d="M 130 156 L 168 118" active={liveFlow || s === 7} label=":80" labelX={142} labelY={126} idPrefix="proj-mern" />
            <TechNode
              x={168}
              y={70}
              width={186}
              height={76}
              title="Nginx Proxy + React"
              subtitle="Serves dist/ + /api proxy"
              badge={s === 7 ? 'NEW' : undefined}
              glyph="container"
              dashed
              accent="var(--brand)"
              fill="var(--brand-subtle)"
              active={hasProxy}
            />
          </>
        )}

        {hasApi && (
          <>
            <TechNode
              x={216}
              y={184}
              width={196}
              height={76}
              title="Express API"
              subtitle="Dual-homed (edge + db)"
              badge={s === 5 ? 'DUAL NIC' : undefined}
              glyph="container"
              dashed
              accent="var(--ch-03)"
              active={hasApi}
            />
            {hasProxy && (
              <TechConnector d="M 260 146 L 284 184" active={liveFlow} label="/api -> :5000" labelX={318} labelY={166} idPrefix="proj-mern" />
            )}
          </>
        )}

        {hasMongo && (
          <>
            <TechNode
              x={430}
              y={96}
              width={180}
              height={74}
              title="mongo container"
              subtitle="db_net only (:27017)"
              badge={isolatedTest ? 'ISOLATED' : s === 4 ? 'NEW' : undefined}
              glyph="container"
              dashed
              accent="var(--ch-04)"
              active={hasMongo}
            />
            <TechNode
              x={430}
              y={186}
              width={180}
              height={46}
              title="Volume: mongo-data"
              subtitle="Mounted at /data/db"
              glyph="storage"
              accent="var(--ch-06)"
              active={s === 4}
            />
            {hasApi && (
              <TechConnector d="M 412 204 L 462 170" variant="bidirectional" active={liveFlow} color="var(--ch-06)" idPrefix="proj-mern" />
            )}
          </>
        )}

        {isolatedTest && (
          <TechConnector
            d="M 354 106 L 428 118"
            variant="dashed"
            label="Blocked!"
            labelX={390}
            labelY={96}
            color="var(--danger)"
            idPrefix="proj-mern"
          />
        )}
      </svg>
    );
  }

  if (projectId === 'lab-06') {
    const hasEnv = s >= 2;
    const hasDb = s >= 3;
    const hasHealth = s >= 4;
    const hasApiSpec = s >= 5;
    const stackUp = s >= 7 && s <= 9;
    const tornDown = s === 10;

    return (
      <svg viewBox="0 0 640 340" className="h-auto w-full select-none" role="img" aria-label={`Docker Compose orchestration stage ${s}`}>
        <DiagramDefs idPrefix="proj-cmp" />

        <RegionBox
          x={14}
          y={20}
          width={188}
          height={300}
          title="Declarative Files"
          subtitle="Project Workspace"
          stroke="var(--ch-01)"
          titleColor="var(--ch-01)"
        />
        <TechNode
          x={28}
          y={58}
          width={160}
          height={64}
          title="compose.yaml"
          subtitle={s >= 6 ? 'Config validated OK' : 'Services + Depends + Vol'}
          badge={s === 6 ? 'VALID' : undefined}
          glyph="cli"
          accent="var(--ch-07)"
          active={s === 1 || s === 6}
        />
        {hasEnv && (
          <TechNode
            x={28}
            y={138}
            width={160}
            height={54}
            title=".env File"
            subtitle="POSTGRES_PASSWORD..."
            glyph="lock"
            accent="var(--ch-08)"
            active={s === 2}
          />
        )}

        <RegionBox
          x={220}
          y={20}
          width={406}
          height={300}
          title={stackUp ? 'Compose Project Bridge Network (Active)' : tornDown ? 'Containers Down (pgdata Retained)' : 'Compose Orchestration Plan'}
          subtitle="compose up / down lifecycle"
          borderStyle={stackUp ? 'dashed' : 'dotted'}
          stroke="var(--ch-07)"
          titleColor="var(--ch-07)"
        />

        {hasDb && (
          <>
            <TechNode
              x={242}
              y={64}
              width={170}
              height={84}
              title="db (postgres:16)"
              subtitle={hasHealth ? 'health: service_healthy' : 'Database container'}
              badge={stackUp ? 'HEALTHY' : hasHealth ? 'PROBE' : undefined}
              glyph="container"
              dashed
              accent="var(--ch-04)"
              active={!tornDown && (s === 3 || s === 4 || stackUp)}
            />
            <TechNode
              x={242}
              y={166}
              width={170}
              height={54}
              title="Volume: pgdata"
              subtitle={tornDown ? 'Data survives down!' : '-> /var/lib/postgresql'}
              badge={tornDown ? 'KEPT' : undefined}
              glyph="storage"
              accent="var(--ch-06)"
              active={s === 3 || tornDown}
            />
          </>
        )}

        {hasApiSpec && (
          <>
            <TechConnector
              d="M 412 106 L 444 106"
              label="depends_on"
              labelX={428}
              labelY={90}
              active={s === 5 || stackUp}
              color="var(--ch-07)"
              idPrefix="proj-cmp"
            />
            <TechNode
              x={444}
              y={64}
              width={164}
              height={84}
              title="api container"
              subtitle={stackUp ? 'Connected to db:5432' : 'Waits for db healthy'}
              badge={stackUp ? 'UP' : undefined}
              glyph="container"
              dashed
              accent="var(--brand)"
              fill="var(--brand-subtle)"
              active={!tornDown && (s === 5 || stackUp)}
            />
          </>
        )}

        {s === 9 && (
          <TechNode
            x={242}
            y={236}
            width={366}
            height={58}
            title="Interleaved Logs (docker compose logs -f)"
            subtitle="db-1  | database system is ready   ·   api-1 | Listening on :3000"
            glyph="api"
            accent="var(--ch-07)"
            active
          />
        )}
      </svg>
    );
  }

  if (projectId === 'lab-07') {
    const hasBuild = s >= 2;
    const pruned = s >= 3;
    const hasRuntime = s >= 4;
    const hasUser = s >= 5;
    const copiedProd = s >= 6;
    const hardenedRun = s >= 9;

    return (
      <svg viewBox="0 0 640 340" className="h-auto w-full select-none" role="img" aria-label={`Hardened multi-stage build stage ${s}`}>
        <DiagramDefs idPrefix="proj-ms" />

        <RegionBox
          x={14}
          y={20}
          width={216}
          height={298}
          title="Stage 1: AS build (~340 MB)"
          subtitle="Discarded from final image"
          borderStyle={hasRuntime ? 'dotted' : 'dashed'}
          stroke="var(--ch-03)"
          titleColor="var(--ch-03)"
        />
        <TechNode
          x={28}
          y={62}
          width={188}
          height={58}
          title="TS Compiler + Dev Tools"
          subtitle="TypeScript + build cache"
          glyph="build"
          accent="var(--ch-03)"
          active={hasBuild && s <= 3}
        />
        {pruned && (
          <TechNode
            x={28}
            y={136}
            width={188}
            height={66}
            title="/app/dist + Prod Modules"
            subtitle="npm prune --omit=dev done"
            badge="ARTIFACT"
            glyph="storage"
            accent="var(--brand)"
            active={s === 3 || s === 6}
          />
        )}

        <RegionBox
          x={254}
          y={20}
          width={200}
          height={298}
          title="Stage 2: AS runtime (~145 MB)"
          subtitle={hasUser ? 'Non-root appuser UID' : 'Clean Alpine runtime'}
          stroke="var(--ch-06)"
          titleColor="var(--ch-06)"
        />
        {hasRuntime && (
          <>
            {copiedProd && (
              <TechConnector
                d="M 216 168 L 270 168"
                label="--chown"
                labelX={243}
                labelY={152}
                active={s === 6 || s === 7}
                color="var(--brand)"
                idPrefix="proj-ms"
              />
            )}
            <TechNode
              x={270}
              y={62}
              width={168}
              height={58}
              title={hasUser ? 'USER appuser' : 'Base Alpine Runtime'}
              subtitle="Zero compiler binaries"
              badge={s === 5 ? 'NON-ROOT' : undefined}
              glyph="lock"
              accent="var(--ch-08)"
              active={s === 4 || s === 5}
            />
            {copiedProd && (
              <TechNode
                x={270}
                y={136}
                width={168}
                height={66}
                title="Final api:prod Image"
                subtitle="Only dist/ + prod deps"
                badge={s === 8 ? '145 MB' : s === 7 ? 'BUILT' : undefined}
                glyph="storage"
                accent="var(--ch-06)"
                active={s >= 6 && s <= 8}
              />
            )}
          </>
        )}

        <RegionBox
          x={472}
          y={20}
          width={154}
          height={298}
          title="Hardened Container"
          subtitle={hardenedRun ? 'Kernel Lockdown' : 'Pending start'}
          borderStyle="dashed"
          stroke="var(--ch-08)"
          titleColor="var(--ch-08)"
        />
        {hardenedRun && (
          <>
            <TechConnector d="M 438 168 L 486 168" active idPrefix="proj-ms" />
            <TechNode
              x={486}
              y={88}
              width={126}
              height={150}
              title="prod-api"
              subtitle="--read-only · --cap-drop=ALL · non-root"
              badge={s === 10 ? 'UID 1001' : 'HARDENED'}
              glyph="container"
              dashed
              accent="var(--ch-08)"
              fill="var(--brand-subtle)"
              active
            />
          </>
        )}
      </svg>
    );
  }

  // lab-08: AWS EC2 Production Deployment
  const hasSg = s >= 1;
  const hasLogsCap = s >= 2;
  const hasSshContext = s >= 3;
  const hasRegistryPush = s >= 4;
  const hasComposePull = s >= 7;
  const liveStack = s >= 8;

  return (
    <svg viewBox="0 0 640 350" className="h-auto w-full select-none" role="img" aria-label={`AWS EC2 deployment stage ${s}`}>
      <DiagramDefs idPrefix="proj-ec2" />

      <TechNode
        x={14}
        y={20}
        width={196}
        height={64}
        title="Developer / CI Runner"
        subtitle={hasSshContext ? 'docker context -> ssh ec2' : 'Builds tagged images'}
        glyph="cli"
        accent="var(--ch-01)"
        active={s === 3 || s === 4}
      />
      <TechNode
        x={238}
        y={20}
        width={214}
        height={64}
        title="Container Registry (GHCR)"
        subtitle={hasRegistryPush ? 'app-api:v1.4.0 (pushed)' : 'Immutable release images'}
        badge={s === 4 ? 'PUSH' : s === 6 ? 'AUTH' : s === 7 ? 'PULL' : undefined}
        glyph="build"
        accent="var(--ch-03)"
        active={s === 4 || s === 6 || s === 7}
      />
      <TechNode
        x={478}
        y={20}
        width={148}
        height={64}
        title="HTTPS Browser"
        subtitle="TCP 80 / 443"
        glyph="user"
        accent="var(--ch-09)"
        active={s >= 8}
      />

      {hasRegistryPush && (
        <TechConnector d="M 210 52 L 236 52" active={s === 4} idPrefix="proj-ec2" />
      )}
      {hasComposePull && (
        <TechConnector d="M 345 84 L 345 148" variant="dashed" label="pull v1.4.0" labelX={386} labelY={118} active={s === 7} color="var(--ch-03)" idPrefix="proj-ec2" />
      )}
      {liveStack && (
        <TechConnector d="M 544 84 L 544 176" label="TLS :443" labelX={576} labelY={124} active color="var(--brand)" idPrefix="proj-ec2" />
      )}

      <RegionBox
        x={14}
        y={108}
        width={612}
        height={226}
        title={hasSg ? 'AWS EC2 Security Group (Ports 22, 80, 443 ONLY · DB Ports Blocked)' : 'EC2 Firewall'}
        subtitle={hasLogsCap ? 'Ubuntu Docker Engine · daemon.json max-size 10m log cap' : 'Ubuntu Linux Host'}
        stroke="var(--ch-09)"
        titleColor="var(--ch-09)"
      />

      <TechNode
        x={32}
        y={162}
        width={176}
        height={138}
        title="db (postgres:16)"
        subtitle="NO host ports! Internal bridge only + EBS volume"
        badge={liveStack ? 'INTERNAL' : undefined}
        glyph="storage"
        accent="var(--ch-06)"
        active={liveStack}
      />
      <TechNode
        x={232}
        y={162}
        width={186}
        height={138}
        title="api container"
        subtitle={s === 10 ? 'Rollback-ready v1.4 tag + prune' : hasComposePull ? 'Pinned registry tag' : 'Waiting for compose pull'}
        badge={liveStack ? 'HEALTHY' : undefined}
        glyph="container"
        dashed
        accent="var(--ch-05)"
        active={s >= 5}
      />
      <TechNode
        x={442}
        y={162}
        width={166}
        height={138}
        title="Caddy TLS Proxy"
        subtitle="Auto HTTPS certs on :443 -> api"
        badge={liveStack ? 'TLS LIVE' : undefined}
        glyph="network"
        accent="var(--brand)"
        fill="var(--brand-subtle)"
        active={liveStack}
      />

      {liveStack && (
        <>
          <TechConnector d="M 442 230 L 418 230" active idPrefix="proj-ec2" />
          <TechConnector d="M 232 230 L 208 230" variant="bidirectional" active color="var(--ch-06)" idPrefix="proj-ec2" />
        </>
      )}
    </svg>
  );
}
