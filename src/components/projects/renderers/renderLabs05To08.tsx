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
      { before: 'Raw API container with no TLS/SPA proxy', after: 'Nginx proxy on :80 serves React dist/ and forwards /api/ -> api', highlight: '+ Nginx ingress :80' },
      { before: 'Unverified tier isolation', after: 'Live HTTP flow verified while db_net holds Internal=true (2 containers)', highlight: 'Internal=true verified' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-06') {
    const stages: StageChangeMeta[] = [
      { before: 'Hardcoded credentials inside config files', after: '.env supplies local passwords & ports via ${VAR} substitution', highlight: '+ .env config' },
      { before: 'No database definition in YAML', after: 'db Postgres 16 declares pgdata volume + pg_isready healthcheck', highlight: '+ db (pgdata + probe)' },
      { before: 'Blind parallel container boot races', after: 'api adds depends_on condition: service_healthy + @db DNS', highlight: '+ service_healthy gate' },
      { before: 'Manual docker commands', after: 'compose config + up -d --build launches network, volume & stack cleanly', highlight: '4/4 Stack Up' },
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
    const hasMongo = s >= 2;
    const hasApi = s >= 3;
    const hasProxy = s >= 4;
    const verified = s === 5;

    return (
      <svg viewBox="0 0 640 325" className="h-auto w-full select-none" role="img" aria-label={`MERN 3-tier isolation stage ${s}`}>
        <DiagramDefs idPrefix="proj-tier" />

        {hasProxy && (
          <TechNode
            x={18}
            y={18}
            width={154}
            height={48}
            title="Public Browser"
            subtitle="HTTP :80 ingress"
            glyph="network"
            accent="var(--brand)"
            active
          />
        )}

        <RegionBox x={18} y={84} width={290} height={224} title="edge_net (Public Bridge)" subtitle="Routable" borderStyle="dashed" />
        <RegionBox x={332} y={84} width={290} height={224} title="db_net (--internal)" subtitle="Air-Gapped" borderStyle="solid" />

        {hasProxy && (
          <>
            <TechNode
              x={36}
              y={128}
              width={185}
              height={62}
              title="Container: proxy"
              subtitle="Nginx :80 -> React dist/"
              glyph="daemon"
              accent="var(--brand)"
              active
            />
            <TechConnector
              idPrefix="proj-tier"
              d="M 95 66 L 95 128"
              animatePacket
              active
            />
          </>
        )}

        {hasApi && (
          <TechNode
            x={210}
            y={222}
            width={220}
            height={66}
            title="Dual-Homed: api (:3000)"
            subtitle="veth edge_net + veth db_net"
            badge="Bridge Node"
            glyph="container"
            accent="var(--brand)"
            active={s === 3 || verified}
          />
        )}

        {hasProxy && hasApi && (
          <TechConnector
            idPrefix="proj-tier"
            d="M 140 190 L 235 222"
            label="/api/ -> DNS api"
            labelX={195}
            labelY={198}
            animatePacket={s >= 4}
            active={s >= 4}
          />
        )}

        {hasMongo && (
          <>
            <TechNode
              x={448}
              y={132}
              width={156}
              height={60}
              title="Container: mongo"
              subtitle=":27017 + mongo_data"
              badge={verified ? 'No Internet' : undefined}
              glyph="storage"
              accent="var(--success)"
              active={s === 2 || verified}
            />
            {hasApi && (
              <TechConnector
                idPrefix="proj-tier"
                d="M 430 245 C 495 245 520 218 520 192"
                label="db_net DNS"
                labelX={505}
                labelY={228}
                animatePacket={verified}
                color="var(--success)"
                active={verified}
              />
            )}
          </>
        )}

        {verified && (
          <TechNode
            x={348}
            y={18}
            width={260}
            height={44}
            title="Boundary Audit"
            subtitle="db_net Internal=true · Containers=2"
            badge="Verified"
            glyph="lock"
            accent="var(--success)"
            active
          />
        )}
      </svg>
    );
  }

  if (projectId === 'lab-06') {
    const hasEnv = s >= 1;
    const hasDb = s >= 2;
    const hasApi = s >= 3;
    const stackUp = s === 4;
    const tornDown = s === 5;

    return (
      <svg viewBox="0 0 640 315" className="h-auto w-full select-none" role="img" aria-label={`Docker Compose stack stage ${s}`}>
        <DiagramDefs idPrefix="proj-comp" />

        {hasEnv && (
          <TechNode
            x={20}
            y={20}
            width={210}
            height={66}
            title=".env + compose.yaml"
            subtitle="Interpolates ${DB_PASSWORD}"
            badge="Config"
            glyph="cli"
            accent="var(--brand)"
            active={s === 1 || stackUp}
          />
        )}

        {hasDb && (
          <>
            <RegionBox
              x={20}
              y={114}
              width={600}
              height={186}
              title={stackUp ? 'Compose Stack: project_default Bridge' : 'Declared Compose Resources'}
              subtitle={tornDown ? 'Containers down · Volume safe' : 'DNS by service key'}
              borderStyle={tornDown ? 'dotted' : 'dashed'}
            />

            <TechNode
              x={40}
              y={152}
              width={235}
              height={64}
              title={tornDown ? 'db Container Removed' : 'Service: db (postgres:16)'}
              subtitle={tornDown ? 'Stopped cleanly via down' : 'Health: pg_isready (healthy)'}
              badge={tornDown ? 'Stopped' : 'Healthy'}
              glyph="daemon"
              dashed={tornDown}
              accent={tornDown ? 'var(--muted-foreground)' : 'var(--success)'}
              active={s === 2 || stackUp}
            />

            <TechNode
              x={40}
              y={230}
              width={235}
              height={54}
              title="Volume: pgdata"
              subtitle="/var/lib/postgresql/data persisted"
              badge="Kept"
              glyph="storage"
              accent="var(--success)"
              active={s === 2 || tornDown}
            />
            <TechConnector idPrefix="proj-comp" d="M 157 216 L 157 230" variant={tornDown ? 'dotted' : 'solid'} color="var(--success)" />
          </>
        )}

        {hasApi && (
          <>
            <TechNode
              x={365}
              y={152}
              width={235}
              height={64}
              title={tornDown ? 'api Container Removed' : 'Service: api (PORT 3000)'}
              subtitle={tornDown ? 'Bridge project_default removed' : 'DATABASE_URL -> @db:5432'}
              badge={stackUp ? 'Up' : undefined}
              glyph="container"
              dashed={tornDown}
              accent={tornDown ? 'var(--muted-foreground)' : 'var(--brand)'}
              active={s === 3 || stackUp}
            />
            {!tornDown && (
              <TechConnector
                idPrefix="proj-comp"
                d="M 275 184 L 365 184"
                label="service_healthy"
                labelX={320}
                labelY={172}
                animatePacket={stackUp}
                active={s === 3 || stackUp}
              />
            )}
          </>
        )}
      </svg>
    );
  }

  if (projectId === 'lab-07') {
    const hasStage2 = s >= 3;
    const isBuilt = s >= 4;
    const hardened = s === 5;

    return (
      <svg viewBox="0 0 640 315" className="h-auto w-full select-none" role="img" aria-label={`Multistage build lab stage ${s}`}>
        <DiagramDefs idPrefix="proj-ms" />

        <RegionBox x={18} y={24} width={262} height={268} title="Stage 1: AS build" subtitle="~950 MB tooling" borderStyle="dotted" />
        <TechNode
          x={34}
          y={62}
          width={230}
          height={54}
          title="node:22-alpine + npm ci"
          subtitle="TypeScript + full devDependencies"
          glyph="build"
          accent="var(--brand)"
          active={s === 1}
        />

        {s >= 2 && (
          <>
            <TechNode
              x={34}
              y={136}
              width={230}
              height={54}
              title="npm run build -> dist/"
              subtitle="Compiled JS emitted"
              glyph="build"
              accent="var(--brand)"
              active={s === 2}
            />
            <TechNode
              x={34}
              y={210}
              width={230}
              height={54}
              title="npm prune --omit=dev"
              subtitle="Strips TS/test packages"
              badge="Trimmed"
              glyph="lock"
              accent="var(--success)"
              active={s === 2}
            />
          </>
        )}

        {hasStage2 && (
          <>
            <RegionBox x={326} y={24} width={296} height={268} title="Stage 2: AS runtime" subtitle="~165 MB final" borderStyle="solid" />
            <TechNode
              x={344}
              y={62}
              width={260}
              height={56}
              title="Base: node:22-alpine"
              subtitle="UID 10001 user: app · zero compilers"
              badge={isBuilt ? '~165 MB' : 'Non-root'}
              glyph="lock"
              accent="var(--success)"
              active={s === 3 || isBuilt}
            />
            <TechNode
              x={344}
              y={138}
              width={260}
              height={62}
              title="COPY --from=build --chown"
              subtitle="dist/ + prod node_modules/ only"
              glyph="storage"
              accent="var(--brand)"
              active={s === 3 || isBuilt}
            />
            <TechConnector
              idPrefix="proj-ms"
              d="M 264 168 L 344 168"
              label="--from=build"
              labelX={304}
              labelY={156}
              animatePacket={s === 3 || s === 4}
              active={s === 3 || s === 4}
            />
          </>
        )}

        {hardened && (
          <TechNode
            x={344}
            y={218}
            width={260}
            height={54}
            title="Runtime Hardening"
            subtitle="--read-only · --tmpfs /tmp · --cap-drop=ALL"
            badge="Locked"
            glyph="container"
            accent="var(--success)"
            active
          />
        )}
      </svg>
    );
  }

  // lab-08: AWS EC2 Production Deployment (6 steps)
  const hasSsh = s >= 2;
  const hasCiImage = s >= 3;
  const hasComposeProd = s >= 4;
  const deployed = s >= 5;
  const liveHttps = s === 6;

  return (
    <svg viewBox="0 0 640 325" className="h-auto w-full select-none" role="img" aria-label={`AWS EC2 deployment stage ${s}`}>
      <DiagramDefs idPrefix="proj-ec2" />

      {hasCiImage && (
        <TechNode
          x={18}
          y={16}
          width={210}
          height={54}
          title="GitHub Actions CI"
          subtitle="buildx linux/amd64 -> GHCR"
          badge="CI Build"
          glyph="build"
          accent="var(--brand)"
          active={s === 3 || deployed}
        />
      )}

      {hasSsh && (
        <TechNode
          x={252}
          y={16}
          width={185}
          height={54}
          title="Operator CLI"
          subtitle="docker --context prod-ec2"
          glyph="cli"
          accent="var(--brand)"
          active={s === 2 || deployed}
        />
      )}

      {liveHttps && (
        <TechNode
          x={462}
          y={16}
          width={160}
          height={54}
          title="HTTPS Traffic"
          subtitle="curl -> HTTP/2 200 OK"
          badge="Live"
          glyph="network"
          accent="var(--success)"
          active
        />
      )}

      <RegionBox
        x={18}
        y={92}
        width={604}
        height={218}
        title="AWS EC2 Host · Security Group (22 Admin · 80/443 Public)"
        subtitle="daemon.json 50 MB log cap"
        borderStyle="dashed"
      />

      {!hasComposeProd && (
        <TechNode
          x={38}
          y={145}
          width={260}
          height={62}
          title="Hardened Docker Host"
          subtitle="Log rotation 5x10m · TCP 2375 CLOSED"
          badge="Ready"
          glyph="lock"
          accent="var(--success)"
          active={s === 1}
        />
      )}

      {hasCiImage && !hasComposeProd && (
        <TechConnector
          idPrefix="proj-ec2"
          d="M 125 70 L 125 145"
          label="SSH / pull"
          labelX={168}
          labelY={108}
          animatePacket
          active
        />
      )}

      {hasComposeProd && (
        <>
          <TechNode
            x={36}
            y={146}
            width={168}
            height={68}
            title="Caddy TLS Proxy"
            subtitle="80/443 -> caddy_data"
            badge={liveHttps ? 'HTTPS :443' : 'TLS'}
            glyph="network"
            accent="var(--success)"
            active={s === 4 || liveHttps}
          />
          <TechNode
            x={236}
            y={146}
            width={172}
            height={68}
            title="Service: api"
            subtitle={deployed ? 'Swapped :v1.4.2' : 'Tag ${APP_TAG}'}
            badge={deployed ? 'Up' : 'Pinned'}
            glyph="container"
            accent="var(--brand)"
            active={s === 4 || deployed}
          />
          <TechNode
            x={440}
            y={146}
            width={164}
            height={68}
            title="Service: db"
            subtitle="Postgres + pgdata_prod"
            badge="Uninterrupted"
            glyph="storage"
            accent="var(--success)"
            active={deployed}
          />
          <TechConnector idPrefix="proj-ec2" d="M 204 180 L 236 180" animatePacket={liveHttps} active={liveHttps} />
          <TechConnector idPrefix="proj-ec2" d="M 408 180 L 440 180" animatePacket={liveHttps} color="var(--success)" />
          {liveHttps && (
            <TechConnector idPrefix="proj-ec2" d="M 520 70 C 480 112 180 96 120 146" label="TLS ingress" labelX={345} labelY={108} animatePacket active />
          )}
        </>
      )}
    </svg>
  );
}
