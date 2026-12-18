import { DiagramDefs, RegionBox, TechConnector, TechNode } from '@/components/illustrations/diagramKit';

export interface StageChangeMeta {
  before: string;
  after: string;
  highlight: string;
}

export function getLab01To04StageChanges(
  projectId: string,
  stepIndex: number
): StageChangeMeta | null {
  if (projectId === 'lab-01') {
    const stages: StageChangeMeta[] = [
      { before: 'Unverified local workstation', after: 'Docker CLI <-> dockerd engine handshake verified', highlight: 'Engine ready' },
      { before: 'Local image store empty', after: 'Downloading nginx:alpine OCI layers from Docker Hub', highlight: 'Pulling layers' },
      { before: 'Layers fetched from hub', after: 'nginx:alpine image registered in local cache (~43 MB)', highlight: '+ nginx:alpine cached' },
      { before: 'No active web containers', after: 'Container web running nginx PID 1 with -p 8080:80', highlight: '+ web (:8080 -> :80)' },
      { before: 'Container started detached', after: 'Status Up verified in docker ps table', highlight: 'PID 1 healthy' },
      { before: 'Idle listener on host port 8080', after: 'Browser HTTP GET routed through NAT to nginx :80', highlight: 'Live HTTP 200 OK' },
      { before: 'Access events hidden inside container', after: 'stdout/stderr log driver streams request entries', highlight: 'Access log stream' },
      { before: 'Opaque isolated filesystem', after: 'docker exec shell enters container mount namespace', highlight: 'MNT inspect' },
      { before: 'Read-only default index.html', after: 'Edited index.html saved inside thin writable top layer', highlight: 'CoW writable edit' },
      { before: 'Running web container', after: 'Container & writable layer removed; nginx:alpine cached', highlight: 'Clean teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-02') {
    const stages: StageChangeMeta[] = [
      { before: 'Unpackaged Node.js folder', after: 'Source layout (package.json, src/, node_modules) mapped', highlight: 'Workspace audited' },
      { before: 'Entire workspace streamed to daemon', after: '.dockerignore blocks local node_modules, .git & .env', highlight: 'Context trimmed' },
      { before: 'Empty Dockerfile', after: 'FROM node:20-alpine + WORKDIR /app defined', highlight: 'Base + WORKDIR' },
      { before: 'Dependencies uncached', after: 'COPY package*.json + npm ci creates cache-friendly layer', highlight: 'Dependency cache' },
      { before: 'Dependencies installed cleanly', after: 'COPY . . adds fast-changing application code last', highlight: '+ App code layer' },
      { before: 'Default root UID 0 runtime', after: 'USER node (UID 1000) drops root container privileges', highlight: 'Non-root USER node' },
      { before: 'Dockerfile instructions on disk', after: 'BuildKit produces layered my-node-api:1.0 OCI image', highlight: 'Image built' },
      { before: 'Image stored read-only', after: 'node server.js running inside container on :3000', highlight: '+ node-api (:3000)' },
      { before: 'Unverified runtime identity', after: 'Logs healthy & docker exec whoami confirms node user', highlight: 'Verified UID 1000' },
      { before: 'Code edit triggers rebuild', after: 'npm ci layer hits CACHED; only final COPY layer rebuilds', highlight: 'Fast cache hit' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-03') {
    const stages: StageChangeMeta[] = [
      { before: 'Dev mindset (npm run dev)', after: 'Static dist/ vs Vite dev server production risk mapped', highlight: 'Static bundle plan' },
      { before: 'Local node_modules sent in context', after: '.dockerignore keeps host node_modules & dist out', highlight: 'Clean build context' },
      { before: 'Default Nginx 404s on client routes', after: 'nginx.conf try_files fallback routes SPAs cleanly', highlight: '+ nginx.conf' },
      { before: 'No build stage defined', after: 'Stage 1 (AS builder, node:20-alpine) compiles React assets', highlight: 'Stage 1: AS builder' },
      { before: 'Raw JSX / TypeScript source', after: 'npm run build emits minified /app/dist static bundle', highlight: 'dist/ compiled' },
      { before: 'Heavy Node toolchain still needed', after: 'Stage 2 copies ONLY /app/dist into lean nginx:alpine', highlight: 'Stage 2: nginx' },
      { before: 'Two-stage Dockerfile ready', after: 'BuildKit builds react-web:1.0.0 discarding builder cache', highlight: 'Image react-web:1.0.0' },
      { before: 'Large single-stage Node (~230 MB)', after: 'Final runtime image weighs ~46 MB with zero Node binaries', highlight: '~80% smaller image' },
      { before: 'Built image idle', after: 'Nginx SPA container serves browser traffic on :8081', highlight: '+ react-web (:8081)' },
      { before: 'Final audit pending', after: 'Zero Node processes verified inside container; clean stop', highlight: 'Verified static runtime' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-04') {
    const stages: StageChangeMeta[] = [
      { before: 'Default bridge only (no shared DNS)', after: 'Why localhost and default bridge fail mapped cleanly', highlight: 'Networking mental model' },
      { before: 'Default host bridge networks', after: 'User-defined bridge network mern-net + DNS created', highlight: '+ mern-net (172.19.0.0/16)' },
      { before: 'No persistent storage', after: 'Docker-managed mongo-data named volume created', highlight: '+ mongo-data volume' },
      { before: 'Empty mern-net bridge', after: 'MongoDB container attached with veth + mongo-data mount', highlight: '+ mongo (172.19.0.2)' },
      { before: 'Mongo starting silently', after: 'Startup readiness verified in docker logs mongo', highlight: 'Mongo listening :27017' },
      { before: 'Unverified container IP assignment', after: 'docker network inspect mern-net confirms subnet IP', highlight: 'Bridge IP verified' },
      { before: 'Volume mount unverified', after: 'docker inspect confirms /data/db -> mongo-data mount', highlight: 'Volume path verified' },
      { before: 'Mongo running alone on mern-net', after: 'Node API container joins mern-net & exposes :3000', highlight: '+ api (172.19.0.3)' },
      { before: 'No cross-container verification', after: 'api resolves "mongo" via 127.0.0.11 DNS + NAT/DNAT active', highlight: 'DNS + NAT + DNAT' },
      { before: 'Old mongo container deleted', after: 'New mongo container remounts mongo-data with zero data loss', highlight: 'Persistence proven' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  return null;
}

export function renderLab01To04Svg(projectId: string, stepIndex: number) {
  const s = stepIndex + 1;

  if (projectId === 'lab-01') {
    const hasImage = s >= 2;
    const cached = s >= 3;
    const running = s >= 4 && s <= 9;
    const hasIngress = s >= 6 && s <= 9;
    const hasWritableEdit = s === 9;
    const removed = s === 10;

    return (
      <svg viewBox="0 0 640 330" className="h-auto w-full select-none" role="img" aria-label={`Nginx container lab stage ${s}`}>
        <DiagramDefs idPrefix="proj-nginx" />
        <TechNode
          x={18}
          y={20}
          width={175}
          height={54}
          title={hasIngress ? 'Browser / curl' : 'Docker CLI'}
          subtitle={hasIngress ? 'http://localhost:8080' : 'docker run / ps / logs'}
          glyph="cli"
          accent="var(--ch-01)"
          active={s === 1 || hasIngress}
        />
        <TechNode
          x={448}
          y={20}
          width={174}
          height={54}
          title="Docker Hub Registry"
          subtitle="nginx:alpine (~43 MB)"
          glyph="network"
          accent="var(--ch-02)"
          active={s === 2}
        />

        {hasIngress && (
          <TechConnector d="M 105 74 L 105 144" label="-p 8080:80" labelX={148} labelY={112} active idPrefix="proj-nginx" />
        )}
        {s === 2 && (
          <TechConnector d="M 448 47 L 200 47" variant="dashed" label="pull layers" labelX={324} labelY={36} active color="var(--ch-02)" idPrefix="proj-nginx" />
        )}

        <RegionBox
          x={18}
          y={94}
          width={604}
          height={222}
          title="Local Docker Host (dockerd + containerd + runc)"
          subtitle={removed ? 'Container deleted, cached image remains' : 'Host Kernel & Storage'}
          stroke="var(--ch-02)"
          titleColor="var(--ch-02)"
        />

        {/* Local OCI Cache */}
        {hasImage && (
          <TechNode
            x={36}
            y={238}
            width={256}
            height={60}
            title="Local Read-Only Image Cache"
            subtitle={cached ? 'nginx:alpine locked layers' : 'Downloading blobs...'}
            badge={s === 3 ? 'CACHED' : undefined}
            glyph="storage"
            accent="var(--ch-03)"
            active={s === 2 || s === 3 || removed}
          />
        )}

        {/* Running Nginx Container */}
        {running ? (
          <>
            <TechNode
              x={36}
              y={144}
              width={320}
              height={74}
              title="web container (nginx:alpine)"
              subtitle={hasWritableEdit ? 'Writable layer modified: index.html' : 'PID 1: nginx -g daemon off (:80)'}
              badge={s === 4 ? 'NEW' : hasWritableEdit ? 'CoW EDIT' : undefined}
              glyph="container"
              dashed
              accent="var(--brand)"
              fill="var(--brand-subtle)"
              active
            />
            <TechConnector d="M 164 238 L 164 218" variant="dashed" active color="var(--ch-03)" idPrefix="proj-nginx" />
          </>
        ) : removed ? (
          <RegionBox
            x={36}
            y={144}
            width={320}
            height={74}
            title="web container removed (writable layer freed)"
            borderStyle="dotted"
            stroke="var(--border)"
          />
        ) : null}

        {/* Logs / Exec Panel */}
        <TechNode
          x={384}
          y={144}
          width={220}
          height={154}
          title={s === 7 ? 'json-file Log Stream' : s >= 8 ? 'Container Rootfs View' : 'Runtime Telemetry'}
          subtitle={
            s === 7
              ? 'GET / HTTP/1.1 200'
              : s === 8
                ? '/usr/share/nginx/html'
                : s === 9
                  ? 'Updated in upperdir'
                  : removed
                    ? '0 containers active'
                    : 'Waiting for container'
          }
          glyph="api"
          accent="var(--ch-04)"
          active={s >= 5 && s <= 9}
        />
        {running && s >= 7 && (
          <TechConnector d="M 356 181 L 384 181" active label={s === 7 ? 'stdout' : 'exec'} labelX={370} labelY={168} idPrefix="proj-nginx" />
        )}
      </svg>
    );
  }

  if (projectId === 'lab-02') {
    const hasIgnore = s >= 2;
    const hasBase = s >= 3;
    const hasDepsLayer = s >= 4;
    const hasAppLayer = s >= 5;
    const isNonRoot = s >= 6;
    const hasImage = s >= 7;
    const isRunning = s >= 8;
    const cacheHit = s === 10;

    return (
      <svg viewBox="0 0 640 340" className="h-auto w-full select-none" role="img" aria-label={`Node.js build cache & container stage ${s}`}>
        <DiagramDefs idPrefix="proj-node" />

        <RegionBox
          x={14}
          y={16}
          width={210}
          height={308}
          title="1. Build Context"
          subtitle={hasIgnore ? '.dockerignore active' : 'Unfiltered directory'}
          stroke="var(--ch-01)"
          titleColor="var(--ch-01)"
        />
        <TechNode
          x={28}
          y={54}
          width={182}
          height={48}
          title="package*.json"
          subtitle="Sent cleanly"
          glyph="cli"
          accent="var(--ch-01)"
          active={s === 1 || s === 4}
        />
        <TechNode
          x={28}
          y={114}
          width={182}
          height={48}
          title="src/server.js"
          subtitle={cacheHit ? 'Modified file!' : 'Application code'}
          badge={cacheHit ? 'EDITED' : undefined}
          glyph="cli"
          accent="var(--brand)"
          active={s === 5 || cacheHit}
        />
        <TechNode
          x={28}
          y={174}
          width={182}
          height={48}
          title={hasIgnore ? 'node_modules / .env (Ignored)' : 'node_modules + .git + .env'}
          subtitle={hasIgnore ? 'Blocked by .dockerignore' : 'Risk of bloat & leak'}
          glyph="lock"
          accent={hasIgnore ? 'var(--ch-06)' : 'var(--danger)'}
          active={s === 2}
        />

        {/* Layer Stack & Build */}
        <RegionBox
          x={242}
          y={16}
          width={218}
          height={308}
          title="2. Cache-Ordered Image"
          subtitle={hasImage ? 'my-node-api:1.0' : 'Dockerfile layers'}
          stroke="var(--ch-03)"
          titleColor="var(--ch-03)"
        />
        {hasBase && (
          <TechNode
            x={256}
            y={54}
            width={190}
            height={50}
            title="L1: node:20-alpine"
            subtitle="WORKDIR /app"
            badge={cacheHit ? 'CACHED' : undefined}
            glyph="storage"
            accent="var(--ch-03)"
            active={s === 3}
          />
        )}
        {hasDepsLayer && (
          <>
            <TechConnector d="M 210 78 L 256 128" variant="dashed" active={s === 4} idPrefix="proj-node" />
            <TechNode
              x={256}
              y={114}
              width={190}
              height={52}
              title="L2: npm ci --omit=dev"
              subtitle={cacheHit ? 'Dependencies reused!' : 'Cached until lockfile edits'}
              badge={cacheHit ? 'CACHE HIT' : undefined}
              glyph="build"
              accent="var(--ch-06)"
              active={s === 4 || cacheHit}
            />
          </>
        )}
        {hasAppLayer && (
          <>
            <TechConnector d="M 210 138 L 256 200" active={s === 5 || cacheHit} idPrefix="proj-node" />
            <TechNode
              x={256}
              y={176}
              width={190}
              height={52}
              title="L3: COPY . ."
              subtitle={isNonRoot ? 'USER node (UID 1000)' : 'Still root UID 0'}
              badge={cacheHit ? 'REBUILT' : undefined}
              glyph="build"
              accent="var(--brand)"
              active={s === 5 || s === 6 || cacheHit}
            />
          </>
        )}
        {hasImage && (
          <TechNode
            x={256}
            y={242}
            width={190}
            height={58}
            title="Committed OCI Image"
            subtitle="EXPOSE 3000 · non-root"
            badge={s === 7 ? 'BUILT' : undefined}
            glyph="lock"
            accent="var(--ch-03)"
            active={s === 7}
          />
        )}

        {/* Running Container */}
        <RegionBox
          x={476}
          y={16}
          width={150}
          height={308}
          title="3. Runtime"
          subtitle={isRunning ? 'Port :3000 live' : 'Not started'}
          borderStyle="dashed"
          stroke="var(--brand)"
          titleColor="var(--brand)"
        />
        {isRunning && (
          <>
            <TechConnector d="M 446 270 L 490 190" active={s === 8 || s === 9} idPrefix="proj-node" />
            <TechNode
              x={488}
              y={114}
              width={126}
              height={120}
              title="node-api"
              subtitle={s === 9 ? 'uid=1000(node)' : 'PID 1 :3000'}
              badge={s === 8 ? 'LIVE' : undefined}
              glyph="container"
              dashed
              accent="var(--brand)"
              fill="var(--brand-subtle)"
              active
            />
          </>
        )}
      </svg>
    );
  }

  if (projectId === 'lab-03') {
    const hasStage1 = s >= 4;
    const hasDist = s >= 5;
    const hasStage2 = s >= 6;
    const built = s >= 7;
    const running = s >= 9;

    return (
      <svg viewBox="0 0 640 340" className="h-auto w-full select-none" role="img" aria-label={`React multi-stage build stage ${s}`}>
        <DiagramDefs idPrefix="proj-react" />

        <RegionBox
          x={14}
          y={18}
          width={236}
          height={302}
          title="Stage 1: AS builder (~230 MB)"
          subtitle={hasStage1 ? 'node:20-alpine + Vite' : 'Stage 1 pending'}
          stroke={hasStage2 ? 'var(--border)' : 'var(--ch-03)'}
          titleColor={hasStage2 ? 'var(--muted-foreground)' : 'var(--ch-03)'}
          borderStyle={hasStage2 ? 'dotted' : 'dashed'}
        />
        <TechNode
          x={30}
          y={60}
          width={204}
          height={54}
          title="Source + .dockerignore"
          subtitle="src/ + package.json + nginx.conf"
          glyph="cli"
          accent="var(--ch-01)"
          active={s <= 3}
        />
        {hasStage1 && (
          <TechNode
            x={30}
            y={128}
            width={204}
            height={58}
            title="npm ci + Dev Toolchains"
            subtitle="Vite, TypeScript, JSX (~180 MB)"
            glyph="build"
            accent="var(--ch-03)"
            active={s === 4}
          />
        )}
        {hasDist && (
          <TechNode
            x={30}
            y={202}
            width={204}
            height={60}
            title="/app/dist (Static Assets)"
            subtitle="HTML + hashed JS/CSS (~2 MB)"
            badge={s === 5 ? 'COMPILED' : undefined}
            glyph="storage"
            accent="var(--brand)"
            active={s === 5}
          />
        )}

        <RegionBox
          x={276}
          y={18}
          width={204}
          height={302}
          title="Stage 2: Production (~46 MB)"
          subtitle={hasStage2 ? 'nginx:alpine (0 Node binaries)' : 'Minimal runtime'}
          stroke="var(--ch-06)"
          titleColor="var(--ch-06)"
        />
        {hasStage2 && (
          <>
            <TechConnector
              d="M 234 232 L 292 158"
              label="COPY --from=builder"
              labelX={262}
              labelY={178}
              active={s === 6 || s === 7}
              color="var(--brand)"
              idPrefix="proj-react"
            />
            <TechNode
              x={292}
              y={70}
              width={172}
              height={54}
              title="nginx.conf"
              subtitle="SPA try_files -> index.html"
              glyph="api"
              accent="var(--ch-05)"
              active={s === 3 || s === 6}
            />
            <TechNode
              x={292}
              y={140}
              width={172}
              height={62}
              title="/usr/share/nginx/html"
              subtitle="Only compiled dist/ assets"
              badge={s === 8 ? '~46 MB' : built ? 'PACKAGED' : undefined}
              glyph="storage"
              accent="var(--ch-06)"
              active={s >= 6 && s <= 8}
            />
          </>
        )}

        <RegionBox
          x={498}
          y={18}
          width={128}
          height={302}
          title="Live Container"
          subtitle={running ? 'Port :8081' : 'Awaiting run'}
          borderStyle="dashed"
          stroke="var(--brand)"
          titleColor="var(--brand)"
        />
        {running && (
          <>
            <TechConnector d="M 464 170 L 510 170" active idPrefix="proj-react" />
            <TechNode
              x={510}
              y={122}
              width={104}
              height={96}
              title="react-web"
              subtitle={s === 10 ? '0 Node PIDs' : 'nginx :8081'}
              badge="SPA"
              glyph="container"
              dashed
              accent="var(--brand)"
              fill="var(--brand-subtle)"
              active
            />
          </>
        )}
      </svg>
    );
  }

  // lab-04: Node.js + MongoDB (mern-net, mongo-data, DNS 127.0.0.11, NAT + DNAT)
  const hasNetwork = s >= 2;
  const hasVolume = s >= 3;
  const hasMongo = s >= 4 && s <= 9;
  const hasApi = s >= 8;
  const showDnsAndNat = s >= 9;
  const removedMongo = s === 10;

  return (
    <svg viewBox="0 0 640 360" className="h-auto w-full select-none" role="img" aria-label={`Progressive architecture stage ${s} for Node.js + MongoDB`}>
      <DiagramDefs idPrefix="proj-net" />

      <TechNode
        x={14}
        y={20}
        width={154}
        height={54}
        title="Host Client / Browser"
        subtitle="localhost:3000"
        glyph="user"
        accent="var(--ch-01)"
        active={showDnsAndNat}
      />
      <TechNode
        x={472}
        y={20}
        width={154}
        height={54}
        title="External Internet"
        subtitle="Upstream Registries / APIs"
        glyph="network"
        accent="var(--ch-09)"
        active={showDnsAndNat}
      />

      <RegionBox
        x={14}
        y={94}
        width={612}
        height={252}
        title="Native Linux Docker Host"
        subtitle="iptables DNAT & MASQUERADE"
        stroke="var(--ch-02)"
        titleColor="var(--ch-02)"
      />

      <TechNode
        x={32}
        y={124}
        width={196}
        height={46}
        title={showDnsAndNat ? 'Inbound DNAT :3000' : 'Host Port Mapping'}
        subtitle={showDnsAndNat ? 'Host -> 172.19.0.3:3000' : 'Ready when published'}
        glyph="api"
        accent="var(--brand)"
        active={showDnsAndNat}
      />
      <TechNode
        x={412}
        y={124}
        width={196}
        height={46}
        title={showDnsAndNat ? 'Host eth0 + MASQUERADE' : 'Host Network Interface'}
        subtitle={showDnsAndNat ? 'Outbound source NAT' : 'Bridge routing'}
        glyph="network"
        accent="var(--ch-09)"
        active={showDnsAndNat}
      />

      {showDnsAndNat && (
        <>
          <TechConnector d="M 88 74 L 88 122" label="DNAT" labelX={116} labelY={102} active idPrefix="proj-net" />
          <TechConnector d="M 550 122 L 550 74" variant="dashed" label="NAT" labelX={524} labelY={102} active color="var(--ch-09)" idPrefix="proj-net" />
        </>
      )}

      {hasNetwork ? (
        <RegionBox
          x={32}
          y={184}
          width={576}
          height={148}
          title="User-Defined Bridge (mern-net)"
          subtitle="172.19.0.0/16 · DNS 127.0.0.11"
          borderStyle="dashed"
          stroke="var(--ch-05)"
          titleColor="var(--ch-05)"
        />
      ) : (
        <RegionBox
          x={32}
          y={184}
          width={576}
          height={148}
          title="Default Host Network State (Before mern-net)"
          borderStyle="dotted"
          stroke="var(--border)"
        />
      )}

      {hasApi && (
        <>
          <TechNode
            x={50}
            y={222}
            width={212}
            height={74}
            title="api container"
            subtitle="eth0: 172.19.0.3 (veth)"
            badge={s === 8 ? 'NEW' : undefined}
            glyph="container"
            dashed
            accent="var(--brand)"
            fill="var(--brand-subtle)"
            active={s >= 8}
          />
          {showDnsAndNat && (
            <TechConnector d="M 130 170 L 130 220" active label="veth" labelX={152} labelY={198} idPrefix="proj-net" />
          )}
        </>
      )}

      {hasApi && hasMongo && (
        <TechConnector
          d="M 262 259 L 368 259"
          variant="bidirectional"
          label="DNS 127.0.0.11 -> mongo:27017"
          labelX={315}
          labelY={240}
          active
          color="var(--ch-05)"
          idPrefix="proj-net"
        />
      )}

      {hasMongo ? (
        <TechNode
          x={370}
          y={222}
          width={220}
          height={74}
          title="mongo container"
          subtitle="eth0: 172.19.0.2 (veth)"
          badge={s === 4 ? 'NEW' : undefined}
          glyph="container"
          dashed
          accent="var(--ch-04)"
          active={s >= 4 && s <= 7}
        />
      ) : removedMongo ? (
        <RegionBox
          x={370}
          y={222}
          width={220}
          height={68}
          title="Old mongo deleted (new container safe)"
          borderStyle="dotted"
          stroke="var(--ch-06)"
        />
      ) : null}

      {hasVolume && (
        <TechNode
          x={370}
          y={302}
          width={220}
          height={24}
          title="Volume: mongo-data -> /data/db"
          glyph="storage"
          accent="var(--ch-06)"
          active={s === 3 || s === 7 || removedMongo}
        />
      )}
    </svg>
  );
}
