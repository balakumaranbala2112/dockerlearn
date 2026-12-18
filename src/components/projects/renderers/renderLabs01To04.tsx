import { DiagramDefs, RegionBox, TechConnector, TechNode } from '@/components/illustrations/diagramKit';

export interface StageChangeMeta {
  before: string;
  after: string;
  highlight: string;
}

export function getLab01To04StageChanges(
  projectId: string,
  stepIndex: number,
): StageChangeMeta | null {
  if (projectId === 'lab-01') {
    const stages: StageChangeMeta[] = [
      { before: 'Local image cache empty', after: 'nginx:alpine OCI layers pulled into local cache (~43 MB)', highlight: '+ nginx:alpine cached' },
      { before: 'Cached image idle on disk', after: 'Container web spawned with thin writable lid & -p 8080:80', highlight: '+ web (:8080 -> :80)' },
      { before: 'Container running silently', after: 'Host :8080 request answered HTTP 200 OK & streamed to docker logs', highlight: 'Live HTTP 200 + Logs' },
      { before: 'Read-only default index.html', after: 'Edited index.html written into ephemeral container writable top layer', highlight: 'CoW writable edit' },
      { before: 'Running web container', after: 'Container & writable edit destroyed; nginx:alpine image remains cached', highlight: 'Clean teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-02') {
    const stages: StageChangeMeta[] = [
      { before: 'Entire workspace uploaded to daemon', after: '.dockerignore blocks local node_modules, .git & .env before streaming', highlight: 'Context trimmed' },
      { before: 'Unordered Dockerfile steps', after: 'Cache-friendly layer order + non-root USER node configured', highlight: 'Cache order + USER node' },
      { before: 'Dockerfile recipe only', after: 'BuildKit compiles immutable read-only layers into my-node-api:1.0', highlight: 'Image built (1.0)' },
      { before: 'Stored read-only OCI image', after: 'node-api container boots PID 1 as unprivileged UID 1000 on :3000', highlight: '+ node-api (UID 1000)' },
      { before: 'Full rebuild on every change', after: 'Source edit hits CACHED npm ci layer and rebuilds only final COPY . .', highlight: 'Dependency cache hit' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-03') {
    const stages: StageChangeMeta[] = [
      { before: 'Default Nginx 404s on client routes', after: 'nginx.conf try_files routes SPA deep links back to /index.html', highlight: 'SPA routing config' },
      { before: 'Heavy Node build & runtime mixed', after: '2-stage Dockerfile builds in AS builder and copies dist/ to nginx:alpine', highlight: 'COPY --from=builder' },
      { before: 'Large ~230 MB single-stage image', after: 'react-web:1.0.0 ships at ~46.8 MB with zero Node/Vite bloat', highlight: '~80% smaller (~46 MB)' },
      { before: 'Built image idle on disk', after: 'Browser connects on :8081 -> NAT -> lean Nginx static container', highlight: '+ react-web (:8081)' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-04') {
    const stages: StageChangeMeta[] = [
      { before: 'Default docker0 bridge only (no DNS)', after: 'User-defined mern-net (172.19.0.0/16) + DNS 127.0.0.11 created', highlight: '+ mern-net ready' },
      { before: 'Empty mern-net bridge', after: 'mongo (172.19.0.2) joins mern-net via veth + mounts mongo-data volume', highlight: '+ mongo (172.19.0.2)' },
      { before: 'mongo running alone inside mern-net', after: 'api (172.19.0.3) joins mern-net via second veth pair', highlight: '+ api (172.19.0.3)' },
      { before: 'Idle internal containers', after: 'api resolves "mongo" via 127.0.0.11 and sends frames over br-mern-net', highlight: 'DNS + veth Bridge Flow' },
      { before: 'Internal-only bridge packets', after: 'Outbound internet requests traverse bridge -> iptables MASQUERADE NAT -> Internet', highlight: 'Outbound NAT (MASQUERADE)' },
      { before: 'No external host ingress', after: 'Inbound -p 3000:3000 DNAT reaches api while mongo-data survives mongo rm', highlight: 'Inbound DNAT + Persistence' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  return null;
}

export function renderLab01To04Svg(projectId: string, stepIndex: number) {
  const s = stepIndex + 1;

  if (projectId === 'lab-01') {
    const running = s >= 2 && s <= 4;
    const hasTraffic = s === 3 || s === 4;
    const cowEdit = s === 4;
    const removed = s === 5;

    return (
      <svg viewBox="0 0 640 315" className="h-auto w-full select-none" role="img" aria-label={`Nginx container lab stage ${s}`}>
        <DiagramDefs idPrefix="proj-nginx" />
        <TechNode
          x={18}
          y={20}
          width={185}
          height={54}
          title={hasTraffic ? 'Browser / curl' : 'Docker CLI'}
          subtitle={hasTraffic ? 'http://localhost:8080' : removed ? 'docker rm -f web' : 'docker run / pull'}
          glyph={hasTraffic ? 'network' : 'cli'}
          accent="var(--brand)"
          active
        />

        <TechNode
          x={445}
          y={20}
          width={175}
          height={54}
          title="Docker Hub"
          subtitle="nginx:alpine (~43 MB)"
          glyph="build"
          accent={s === 1 ? 'var(--brand)' : 'var(--muted-foreground)'}
          active={s === 1}
        />

        <RegionBox x={18} y={102} width={604} height={198} title="Docker Host" borderStyle="dashed" />

        <TechNode
          x={36}
          y={136}
          width={230}
          height={56}
          title="Local Image Store"
          subtitle="nginx:alpine (read-only layers)"
          badge="Cached"
          glyph="storage"
          accent="var(--brand)"
          active={s === 1 || removed}
        />

        {running && (
          <>
            <TechNode
              x={310}
              y={132}
              width={292}
              height={146}
              title="Container: web (PID 1 nginx)"
              subtitle="Exposed host :8080 -> container :80"
              badge={cowEdit ? 'CoW Edit' : 'Up'}
              glyph="container"
              accent="var(--brand)"
              active
            />
            <TechNode
              x={328}
              y={210}
              width={256}
              height={52}
              title={cowEdit ? 'Writable Top Layer (CoW)' : 'Thin Writable Container Layer'}
              subtitle={cowEdit ? 'Updated index.html copied here' : 'Ephemeral filesystem overlay'}
              glyph="storage"
              dashed
              accent={cowEdit ? 'var(--warning)' : 'var(--muted-foreground)'}
              active={cowEdit}
            />
            <TechConnector
              idPrefix="proj-nginx"
              d="M 266 164 L 310 164"
              variant="dashed"
              label="mounts R/O"
              labelX={288}
              labelY={154}
              color="var(--muted-foreground)"
            />
          </>
        )}

        {s === 1 && (
          <>
            <TechConnector
              idPrefix="proj-nginx"
              d="M 445 48 L 203 48"
              variant="solid"
              label="docker pull"
              labelX={324}
              labelY={38}
              animatePacket
              active
            />
            <TechConnector
              idPrefix="proj-nginx"
              d="M 110 74 L 110 136"
              variant="solid"
              label="extracts layers"
              labelX={168}
              labelY={108}
              active
            />
          </>
        )}

        {s === 2 && (
          <TechConnector
            idPrefix="proj-nginx"
            d="M 203 47 C 290 47 360 85 385 132"
            variant="solid"
            label="docker run -d -p 8080:80"
            labelX={350}
            labelY={84}
            animatePacket
            active
          />
        )}

        {hasTraffic && (
          <TechConnector
            idPrefix="proj-nginx"
            d="M 110 74 C 110 92 440 88 455 132"
            variant="solid"
            label={cowEdit ? 'docker exec + HTTP GET :8080' : 'HTTP GET :8080 -> stdout logs'}
            labelX={305}
            labelY={88}
            animatePacket
            active
          />
        )}

        {removed && (
          <>
            <TechNode
              x={318}
              y={144}
              width={276}
              height={72}
              title="Container Removed"
              subtitle="web & CoW index.html deleted cleanly"
              dashed
              accent="var(--muted-foreground)"
            />
            <TechConnector
              idPrefix="proj-nginx"
              d="M 140 74 C 180 105 330 105 405 144"
              variant="dashed"
              label="docker rm -f web"
              labelX={290}
              labelY={98}
              color="var(--muted-foreground)"
            />
          </>
        )}
      </svg>
    );
  }

  if (projectId === 'lab-02') {
    const contextReady = s >= 1;
    const layersReady = s >= 2;
    const imageBuilt = s >= 3;
    const running = s >= 4;
    const rebuildHit = s === 5;

    return (
      <svg viewBox="0 0 640 320" className="h-auto w-full select-none" role="img" aria-label={`Node.js Docker lab stage ${s}`}>
        <DiagramDefs idPrefix="proj-node" />
        <RegionBox x={18} y={18} width={220} height={284} title="Workspace + Filter" borderStyle="solid" />
        <TechNode
          x={32}
          y={54}
          width={192}
          height={64}
          title="Included Source"
          subtitle="package.json, src/, Dockerfile"
          glyph="cli"
          accent="var(--brand)"
          active={contextReady}
        />
        <TechNode
          x={32}
          y={136}
          width={192}
          height={68}
          title=".dockerignore Gate"
          subtitle="Skips node_modules, .git, .env"
          badge="Blocked"
          glyph="lock"
          dashed
          accent="var(--muted-foreground)"
          active={s === 1}
        />

        {layersReady && (
          <>
            <RegionBox x={262} y={18} width={360} height={284} title="BuildKit Cache & Container Stack" borderStyle="dashed" />
            <TechNode
              x={280}
              y={54}
              width={324}
              height={46}
              title="Layer 1-2: node:20-alpine + npm ci"
              subtitle="Stable dependency layer stays cached"
              badge={rebuildHit ? 'CACHED' : imageBuilt ? 'Built' : 'Planned'}
              glyph="build"
              accent="var(--success)"
              active={s === 2 || rebuildHit}
            />
            <TechNode
              x={280}
              y={114}
              width={324}
              height={50}
              title="Layer 3: COPY . . + USER node"
              subtitle="Non-root UID 1000 · changes frequently"
              badge={rebuildHit ? 'REBUILT' : imageBuilt ? 'Built' : 'Planned'}
              glyph="lock"
              accent={rebuildHit ? 'var(--warning)' : 'var(--brand)'}
              active={s === 2 || s === 3 || rebuildHit}
            />
            <TechConnector
              idPrefix="proj-node"
              d="M 224 86 L 280 78"
              variant="solid"
              label="trimmed context"
              labelX={252}
              labelY={66}
              animatePacket={s === 3 || rebuildHit}
              active={s === 3 || rebuildHit}
            />
          </>
        )}

        {running && (
          <>
            <TechNode
              x={280}
              y={188}
              width={324}
              height={88}
              title="Container: node-api (PORT 3000)"
              subtitle="PID 1 node src/server.js · whoami -> node"
              badge={rebuildHit ? 'Fast Update' : 'UID 1000'}
              glyph="container"
              accent="var(--brand)"
              active={s === 4}
            />
            <TechConnector
              idPrefix="proj-node"
              d="M 442 164 L 442 188"
              variant="solid"
              animatePacket={s === 4}
              active={s === 4}
            />
          </>
        )}
      </svg>
    );
  }

  if (projectId === 'lab-03') {
    const hasStages = s >= 2;
    const isBuilt = s >= 3;
    const isRunning = s === 4;

    return (
      <svg viewBox="0 0 640 315" className="h-auto w-full select-none" role="img" aria-label={`React multi-stage lab stage ${s}`}>
        <DiagramDefs idPrefix="proj-react" />

        {s === 1 ? (
          <>
            <RegionBox x={30} y={24} width={580} height={265} title="nginx.conf SPA Client Routing Flow" borderStyle="dashed" />
            <TechNode
              x={55}
              y={95}
              width={150}
              height={58}
              title="Browser GET"
              subtitle="/dashboard refresh"
              glyph="network"
              accent="var(--brand)"
              active
            />
            <TechNode
              x={245}
              y={95}
              width={175}
              height={58}
              title="Nginx try_files"
              subtitle="$uri -> $uri/ -> fallback"
              glyph="daemon"
              accent="var(--brand)"
              active
            />
            <TechNode
              x={460}
              y={95}
              width={130}
              height={58}
              title="/index.html"
              subtitle="HTTP 200 SPA OK"
              badge="No 404"
              glyph="container"
              accent="var(--success)"
              active
            />
            <TechConnector idPrefix="proj-react" d="M 205 124 L 245 124" animatePacket active />
            <TechConnector idPrefix="proj-react" d="M 420 124 L 460 124" label="fallback" labelX={440} labelY={112} animatePacket active />
          </>
        ) : (
          <>
            <RegionBox
              x={18}
              y={20}
              width={256}
              height={270}
              title="Stage 1: AS builder"
              subtitle="~230 MB (discarded)"
              borderStyle="dotted"
            />
            <TechNode
              x={34}
              y={60}
              width={224}
              height={54}
              title="node:20-alpine + npm ci"
              subtitle="TypeScript + Vite compiler"
              glyph="build"
              accent="var(--muted-foreground)"
              active={s === 2}
            />
            <TechNode
              x={34}
              y={136}
              width={224}
              height={58}
              title="npm run build -> /app/dist"
              subtitle="Minified HTML / CSS / JS"
              badge="Static output"
              glyph="build"
              accent="var(--brand)"
              active={s >= 2}
            />

            <RegionBox
              x={318}
              y={20}
              width={304}
              height={270}
              title="Stage 2: Final Image"
              subtitle={isBuilt ? '~46.8 MB total' : 'nginx:1.27-alpine'}
              borderStyle="solid"
            />
            <TechNode
              x={336}
              y={60}
              width={268}
              height={56}
              title="Base: nginx:1.27-alpine"
              subtitle="+ nginx.conf (SPA try_files)"
              badge={isBuilt ? '80% Smaller' : undefined}
              glyph="daemon"
              accent="var(--success)"
              active={s >= 2}
            />
            <TechNode
              x={336}
              y={136}
              width={268}
              height={58}
              title={isRunning ? 'Container: react-web (:8081)' : '/usr/share/nginx/html'}
              subtitle={isRunning ? 'Serving static assets · zero Node binary' : 'Static dist/ files copied cleanly'}
              badge={isRunning ? 'Live :8081' : isBuilt ? '46.8 MB' : undefined}
              glyph="container"
              accent="var(--brand)"
              active={isBuilt || isRunning}
            />
            {hasStages && (
              <TechConnector
                idPrefix="proj-react"
                d="M 258 165 L 336 165"
                variant="solid"
                label="COPY --from=builder"
                labelX={297}
                labelY={153}
                animatePacket={s === 2 || s === 3}
                active
              />
            )}
          </>
        )}
      </svg>
    );
  }

  // lab-04: Progressive 6-step Networking & Persistence Architecture
  const hasNetwork = s >= 1;
  const hasMongo = s >= 2;
  const hasApi = s >= 3;
  const traceInternalDns = s === 4;
  const traceOutboundNat = s === 5;
  const traceInboundDnat = s === 6;

  return (
    <svg viewBox="0 0 640 330" className="h-auto w-full select-none" role="img" aria-label={`Node.js and MongoDB networking stage ${s}`}>
      <DiagramDefs idPrefix="proj-mern" />

      {/* Host Boundary */}
      <RegionBox x={18} y={24} width={604} height={290} title="Docker Host Kernel" subtitle={hasNetwork ? '172.19.0.0/16' : undefined} borderStyle="dashed" />

      {/* External Nodes strictly when relevant (Steps 5 or 6) */}
      {traceOutboundNat && (
        <TechNode
          x={445}
          y={2}
          width={175}
          height={44}
          title="External Internet"
          subtitle="api.github.com"
          glyph="network"
          accent="var(--brand)"
          active
        />
      )}
      {traceInboundDnat && (
        <TechNode
          x={22}
          y={2}
          width={185}
          height={44}
          title="Client / Browser"
          subtitle="http://localhost:3000"
          glyph="network"
          accent="var(--brand)"
          active
        />
      )}

      {/* Custom Bridge Region */}
      {hasNetwork && (
        <RegionBox
          x={38}
          y={64}
          width={564}
          height={158}
          title="User-Defined Bridge Network: mern-net"
          subtitle="Linux br-mern-net · DNS 127.0.0.11"
          borderStyle="solid"
        />
      )}

      {/* Bridge + DNS Bar inside mern-net */}
      {hasNetwork && (
        <TechNode
          x={198}
          y={94}
          width={244}
          height={42}
          title="br-mern-net + Embedded DNS"
          subtitle="172.19.0.1 gw · 127.0.0.11"
          glyph="network"
          accent="var(--brand)"
          active={s === 1 || traceInternalDns}
        />
      )}

      {/* Mongo Container (Step 2+) + Named Volume */}
      {hasMongo && (
        <>
          <TechNode
            x={396}
            y={152}
            width={188}
            height={58}
            title="Container: mongo"
            subtitle="eth0 172.19.0.2 :27017"
            badge={traceInboundDnat ? 'Replaced Safe' : undefined}
            glyph="container"
            accent="var(--success)"
            active={s === 2 || traceInternalDns || traceInboundDnat}
          />
          <TechConnector
            idPrefix="proj-mern"
            d="M 410 136 L 470 152"
            variant="solid"
            label="veth"
            labelX={452}
            labelY={140}
            animatePacket={traceInternalDns}
            active={traceInternalDns}
          />
          <TechNode
            x={396}
            y={246}
            width={188}
            height={52}
            title="Volume: mongo-data"
            subtitle="Persistent /data/db on host"
            badge="Survives rm"
            glyph="storage"
            accent="var(--success)"
            active={s === 2 || traceInboundDnat}
          />
          <TechConnector
            idPrefix="proj-mern"
            d="M 490 210 L 490 246"
            variant="bidirectional"
            color="var(--success)"
            active={s === 2 || traceInboundDnat}
          />
        </>
      )}

      {/* API Container (Step 3+) */}
      {hasApi && (
        <>
          <TechNode
            x={56}
            y={152}
            width={196}
            height={58}
            title="Container: api"
            subtitle="eth0 172.19.0.3 :3000"
            glyph="container"
            accent="var(--brand)"
            active={s >= 3}
          />
          <TechConnector
            idPrefix="proj-mern"
            d="M 164 152 L 228 136"
            variant={traceInternalDns ? 'solid' : 'dashed'}
            label="veth -> DNS"
            labelX={176}
            labelY={138}
            animatePacket={traceInternalDns || traceOutboundNat}
            active={traceInternalDns || traceOutboundNat}
          />
        </>
      )}

      {/* Outbound MASQUERADE path (Step 5) */}
      {traceOutboundNat && (
        <>
          <TechNode
            x={56}
            y={246}
            width={254}
            height={52}
            title="Host iptables MASQUERADE"
            subtitle="Rewrites 172.19.0.3 -> Host Public IP"
            glyph="network"
            accent="var(--warning)"
            active
          />
          <TechConnector
            idPrefix="proj-mern"
            d="M 280 136 C 280 198 210 218 210 246"
            variant="solid"
            animatePacket
            active
          />
          <TechConnector
            idPrefix="proj-mern"
            d="M 310 272 C 375 272 590 225 532 46"
            variant="solid"
            label="SNAT / MASQUERADE outbound"
            labelX={445}
            labelY={232}
            animatePacket
            active
          />
        </>
      )}

      {/* Inbound DNAT path (Step 6) */}
      {traceInboundDnat && (
        <>
          <TechNode
            x={56}
            y={246}
            width={254}
            height={52}
            title="Published Port -p 3000:3000"
            subtitle="iptables DNAT forwards Host :3000 -> api :3000"
            glyph="network"
            accent="var(--brand)"
            active
          />
          <TechConnector
            idPrefix="proj-mern"
            d="M 88 46 C 35 120 35 225 56 272"
            variant="solid"
            label="DNAT"
            labelX={52}
            labelY={128}
            animatePacket
            active
          />
          <TechConnector
            idPrefix="proj-mern"
            d="M 154 246 L 154 210"
            variant="solid"
            animatePacket
            active
          />
        </>
      )}
    </svg>
  );
}
