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
      { before: 'Local image cache empty', after: 'nginx:alpine read-only layers pulled into local cache', highlight: '+ nginx:alpine cached' },
      { before: 'Image idle in local cache', after: 'Container web started with writable top layer & -p 8080:80', highlight: '+ web (:8080 -> :80)' },
      { before: 'Container running with no test request', after: 'Browser hits Host :8080 -> Nginx :80 -> stdout access log', highlight: 'HTTP 200 + Logs' },
      { before: 'Default read-only index.html', after: 'Edited index.html saved inside ephemeral container writable layer', highlight: 'CoW writable layer' },
      { before: 'Running web container', after: 'Container & writable edit removed; nginx:alpine image preserved', highlight: 'Clean teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-02') {
    const stages: StageChangeMeta[] = [
      { before: 'Entire workspace uploaded to daemon', after: '.dockerignore blocks local node_modules, .git & .env cleanly', highlight: 'Context trimmed' },
      { before: 'No Dockerfile layer ordering', after: 'Cache-friendly manifests before COPY . . + non-root USER node', highlight: 'Ordered layers + USER' },
      { before: 'Dockerfile recipe on disk', after: 'BuildKit compiles immutable layers into my-node-api:1.0', highlight: 'OCI Image built' },
      { before: 'Static image in cache', after: 'node-api runs on :3000 as non-root UID 1000 (node)', highlight: 'UID 1000 verified' },
      { before: 'Slow full reinstall after edit', after: 'Source edit reuses CACHED npm ci layer in under 1 second', highlight: 'Layer cache hit' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-03') {
    const stages: StageChangeMeta[] = [
      { before: 'Nginx returns 404 on SPA routes', after: 'nginx.conf try_files falls back cleanly to /index.html', highlight: 'SPA fallback ready' },
      { before: 'Node tooling mixed into runtime', after: 'Stage 1 (AS builder) builds dist/; Stage 2 copies dist/ only', highlight: '2-stage separation' },
      { before: 'Heavy ~230 MB Node SDK runtime', after: 'react-web:1.0.0 exports at ~46.8 MB without Node binaries', highlight: '~80% smaller (~46 MB)' },
      { before: 'Built image idle in cache', after: 'Nginx container serves static assets cleanly on :8081', highlight: 'Static Nginx live' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-04') {
    const stages: StageChangeMeta[] = [
      { before: 'Default bridge only (no container DNS)', after: 'User-defined mern-net (172.19.0.0/16) bridge created (0 containers)', highlight: '+ mern-net (empty)' },
      { before: 'Empty mern-net bridge', after: 'mongo joins mern-net with eth0 + independent mongo-data volume', highlight: '+ mongo + volume' },
      { before: 'mongo isolated on mern-net', after: 'api joins same mern-net with its own network interface & IP', highlight: '+ api on mern-net' },
      { before: 'No traffic traced yet', after: 'api -> eth0 -> veth -> br-mern-net -> veth -> eth0 -> mongo + DNS', highlight: 'Bridge + DNS path' },
      { before: 'Private container traffic only', after: 'Outbound request crosses bridge -> Host routing -> MASQUERADE -> Internet', highlight: 'Outbound NAT' },
      { before: 'Unpublished internal API port', after: 'Inbound -p 3000:3000 DNAT exposes api; mongo stays private & durable', highlight: 'Published port :3000' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  return null;
}

export function renderLab01To04Svg(projectId: string, stepIndex: number) {
  const s = stepIndex + 1;

  if (projectId === 'lab-01') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Pull nginx:alpine from Docker Hub to local cache">
          <DiagramDefs idPrefix="p1-s1" />
          <TechNode x={24} y={62} width={165} height={74} title="Docker CLI" subtitle="docker pull nginx:alpine" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s1" d="M 189 99 L 250 99" label="requests" labelX={220} labelY={86} active animatePacket />
          <TechNode x={250} y={62} width={165} height={74} title="Docker Hub" subtitle="Registry (~43 MB)" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s1" d="M 415 99 L 474 99" label="layers" labelX={444} labelY={86} active animatePacket />
          <TechNode x={474} y={62} width={144} height={74} title="Local Image Cache" subtitle="nginx:alpine (R/O)" badge="Cached" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Start container web with host port 8080 mapped to container port 80">
          <DiagramDefs idPrefix="p1-s2" />
          <TechNode x={22} y={70} width={155} height={72} title="Host Port :8080" subtitle="-p 8080:80 forwarding" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s2" d="M 177 106 L 238 106" label="DNAT :80" labelX={208} labelY={93} active animatePacket />
          <RegionBox x={238} y={24} width={226} height={166} title="Container: web" subtitle="Running" borderStyle="solid" stroke="var(--brand)" />
          <TechNode x={254} y={58} width={194} height={54} title="Thin Writable Top Layer" subtitle="Ephemeral R/W surface" dashed glyph="container" accent="var(--brand)" active />
          <TechNode x={254} y={122} width={194} height={52} title="nginx:alpine Base" subtitle="Locked read-only layers" glyph="lock" accent="var(--muted-foreground)" />
          <TechNode x={488} y={70} width={132} height={72} title="Nginx PID 1" subtitle="Listening :80" badge="Up" glyph="runtime" accent="var(--success)" active />
          <TechConnector idPrefix="p1-s2" d="M 448 106 L 488 106" variant="dashed" />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="curl hits host port 8080 and Nginx streams access log to docker logs">
          <DiagramDefs idPrefix="p1-s3" />
          <TechNode x={20} y={66} width={150} height={74} title="Browser / curl" subtitle="GET localhost:8080" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s3" d="M 170 103 L 228 103" label=":8080 -> :80" labelX={199} labelY={90} active animatePacket />
          <TechNode x={228} y={60} width={190} height={86} title="Container: web (Nginx)" subtitle="Serves HTTP 200 OK" badge="200 OK" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s3" d="M 418 103 L 474 103" label="stdout" labelX={446} labelY={90} active animatePacket />
          <TechNode x={474} y={66} width={146} height={74} title="docker logs web" subtitle="Access log entries" glyph="cli" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 640 225" className="h-auto w-full select-none" role="img" aria-label="Copy-on-Write edit creates updated index.html in writable layer while image stays read-only">
          <DiagramDefs idPrefix="p1-s4" />
          <TechNode x={20} y={76} width={164} height={72} title="docker exec web" subtitle="Edits index.html" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s4" d="M 184 112 L 246 80" label="Copy-on-Write" labelX={206} labelY={80} active animatePacket />
          <RegionBox x={246} y={24} width={372} height={176} title="Container: web Union Mount (OverlayFS)" borderStyle="dashed" />
          <TechNode x={264} y={56} width={336} height={60} title="Writable Layer (upperdir)" subtitle="/usr/share/nginx/html/index.html (Modified)" badge="R/W Edit" dashed glyph="container" accent="var(--warning)" active />
          <TechNode x={264} y={128} width={336} height={54} title="Image Layers: nginx:alpine (lowerdir)" subtitle="Original index.html & OS stay completely untouched" badge="Locked" glyph="lock" accent="var(--muted-foreground)" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Stopping and removing web deletes writable container layer while image stays cached">
        <DiagramDefs idPrefix="p1-s5" />
        <TechNode x={24} y={68} width={165} height={72} title="docker stop & rm" subtitle="Deletes web container" glyph="cli" accent="var(--brand)" active />
        <TechConnector idPrefix="p1-s5" d="M 189 104 L 244 104" variant="dashed" />
        <TechNode x={244} y={62} width={176} height={84} title="web Container + CoW" subtitle="Removed · edits gone" badge="Deleted" dashed glyph="container" accent="var(--muted-foreground)" />
        <TechNode x={448} y={62} width={168} height={84} title="nginx:alpine Cache" subtitle="Preserved (~43 MB)" badge="Safe" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-02') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 640 220" className="h-auto w-full select-none" role="img" aria-label=".dockerignore filters out heavy local folders and secrets before sending build context">
          <DiagramDefs idPrefix="p2-s1" />
          <TechNode x={20} y={40} width={186} height={58} title="Allowed Source" subtitle="package.json, src/, Dockerfile" glyph="cli" accent="var(--brand)" active />
          <TechNode x={20} y={118} width={186} height={64} title="Ignored Host Files" subtitle="node_modules, .git, .env" dashed glyph="lock" accent="var(--muted-foreground)" />
          <TechConnector idPrefix="p2-s1" d="M 206 69 L 270 96" active animatePacket />
          <TechConnector idPrefix="p2-s1" d="M 206 150 L 252 124" variant="dotted" label="blocked" labelX={236} labelY={154} />
          <TechNode x={270} y={64} width={154} height={82} title=".dockerignore" subtitle="Context filter gate" glyph="lock" accent="var(--warning)" active />
          <TechConnector idPrefix="p2-s1" d="M 424 105 L 478 105" label="lean tar" labelX={451} labelY={92} active animatePacket />
          <TechNode x={478} y={64} width={142} height={82} title="Build Context" subtitle="Fast · Zero secrets" badge="Ready" glyph="build" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 225" className="h-auto w-full select-none" role="img" aria-label="Cache-ordered Dockerfile puts dependencies before fast-changing source code">
          <DiagramDefs idPrefix="p2-s2" />
          <TechNode x={44} y={24} width={552} height={46} title="1. FROM node:20-alpine + WORKDIR /app" subtitle="Rarely changes (base OS + runtime)" glyph="storage" accent="var(--success)" active />
          <TechNode x={44} y={84} width={552} height={48} title="2. COPY package*.json ./  ->  RUN npm ci --omit=dev" subtitle="Cached whenever dependencies stay unchanged" badge="Cached" glyph="build" accent="var(--success)" active />
          <TechNode x={44} y={146} width={552} height={54} title="3. COPY . .  ->  USER node  ->  CMD [node, src/server.js]" subtitle="App source last + drops root privileges cleanly" badge="UID 1000" glyph="lock" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="BuildKit executes Dockerfile steps into read-only OCI image my-node-api:1.0">
          <DiagramDefs idPrefix="p2-s3" />
          <TechNode x={22} y={66} width={166} height={74} title="Dockerfile + Context" subtitle="4 build instructions" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s3" d="M 188 103 L 244 103" label="docker build" labelX={216} labelY={90} active animatePacket />
          <TechNode x={244} y={66} width={168} height={74} title="BuildKit Engine" subtitle="Commits immutable layers" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s3" d="M 412 103 L 466 103" label="tags image" labelX={439} labelY={90} active animatePacket />
          <TechNode x={466} y={66} width={154} height={74} title="my-node-api:1.0" subtitle="Stored read-only OCI" badge="Built" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Container runs as UID 1000 node user listening on port 3000">
          <DiagramDefs idPrefix="p2-s4" />
          <TechNode x={22} y={68} width={155} height={74} title="Host :3000" subtitle="http://localhost:3000" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s4" d="M 177 105 L 238 105" label="-p 3000:3000" labelX={208} labelY={92} active animatePacket />
          <TechNode x={238} y={58} width={220} height={94} title="Container: node-api" subtitle="PID 1 node · whoami = node" badge="UID 1000" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s4" d="M 458 105 L 502 105" variant="dashed" />
          <TechNode x={502} y={68} width={118} height={74} title="docker logs" subtitle="Listening :3000" glyph="cli" accent="var(--success)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 220" className="h-auto w-full select-none" role="img" aria-label="Source rebuild hits CACHED npm ci layer and rebuilds only final COPY layer">
        <DiagramDefs idPrefix="p2-s5" />
        <TechNode x={30} y={30} width={260} height={74} title="Layer 1-2: Base & npm ci" subtitle="package*.json unchanged" badge="CACHED (0s)" glyph="lock" accent="var(--success)" active />
        <TechNode x={30} y={120} width={260} height={74} title="Layer 3: COPY . ." subtitle="src/ edited -> Re-copied" badge="REBUILT" glyph="build" accent="var(--warning)" active />
        <TechConnector idPrefix="p2-s5" d="M 290 67 L 378 106" variant="dashed" />
        <TechConnector idPrefix="p2-s5" d="M 290 157 L 378 118" active animatePacket />
        <TechNode x={378} y={66} width={232} height={86} title="my-node-api:1.1" subtitle="Fast sub-second rebuild" badge="Ready" glyph="storage" accent="var(--brand)" active />
      </svg>
    );
  }

  if (projectId === 'lab-03') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="nginx.conf try_files routes SPA browser refreshes cleanly to index.html">
          <DiagramDefs idPrefix="p3-s1" />
          <TechNode x={22} y={66} width={160} height={74} title="Browser Refresh" subtitle="GET /dashboard" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s1" d="M 182 103 L 236 103" active animatePacket />
          <TechNode x={236} y={66} width={190} height={74} title="Nginx try_files" subtitle="$uri -> $uri/ -> /index.html" glyph="daemon" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s1" d="M 426 103 L 480 103" label="fallback" labelX={453} labelY={90} active animatePacket />
          <TechNode x={480} y={66} width={138} height={74} title="/index.html" subtitle="200 OK · React Boots" badge="No 404" glyph="container" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 640 225" className="h-auto w-full select-none" role="img" aria-label="2-stage Dockerfile builds in AS builder and copies dist into clean nginx stage">
          <DiagramDefs idPrefix="p3-s2" />
          <RegionBox x={18} y={24} width={256} height={176} title="Stage 1: AS builder" subtitle="Node SDK" borderStyle="dotted" />
          <TechNode x={34} y={58} width={224} height={54} title="node:20-alpine + npm ci" subtitle="TypeScript & Vite toolchain" glyph="build" accent="var(--muted-foreground)" />
          <TechNode x={34} y={128} width={224} height={56} title="npm run build -> /app/dist" subtitle="Static HTML / JS / CSS" glyph="build" accent="var(--brand)" active />

          <TechConnector idPrefix="p3-s2" d="M 258 154 L 352 154" label="COPY --from" labelX={305} labelY={140} active animatePacket />

          <RegionBox x={352} y={24} width={268} height={176} title="Stage 2: Final Image" subtitle="Nginx only" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={368} y={58} width={236} height={54} title="nginx:1.27-alpine" subtitle="+ nginx.conf SPA config" glyph="daemon" accent="var(--success)" active />
          <TechNode x={368} y={128} width={236} height={56} title="/usr/share/nginx/html" subtitle="Receives ONLY /app/dist" badge="Zero Node" glyph="container" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Image footprint drops from ~230 MB single-stage to ~46.8 MB Nginx image">
          <DiagramDefs idPrefix="p3-s3" />
          <TechNode x={30} y={62} width={238} height={78} title="Single-Stage Node (~230 MB)" subtitle="Node + node_modules + src + dist" dashed glyph="build" accent="var(--muted-foreground)" />
          <TechConnector idPrefix="p3-s3" d="M 268 101 L 368 101" label="~80% smaller" labelX={318} labelY={87} active animatePacket />
          <TechNode x={368} y={62} width={242} height={78} title="react-web:1.0.0 (~46.8 MB)" subtitle="Nginx + compiled dist/ only" badge="Exported" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 640 210" className="h-auto w-full select-none" role="img" aria-label="Browser connects to host port 8081 served strictly by Nginx without Node processes">
        <DiagramDefs idPrefix="p3-s4" />
        <TechNode x={20} y={66} width={160} height={74} title="Browser Client" subtitle="http://localhost:8081" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p3-s4" d="M 180 103 L 242 103" label="-p 8081:80" labelX={211} labelY={90} active animatePacket />
        <TechNode x={242} y={58} width={226} height={88} title="Container: react-web" subtitle="nginx: master process only" badge="0 Node PIDs" glyph="container" accent="var(--success)" active />
        <TechConnector idPrefix="p3-s4" d="M 468 103 L 512 103" variant="dashed" />
        <TechNode x={512} y={66} width={108} height={74} title="docker top" subtitle="Verified clean" glyph="cli" accent="var(--success)" active />
      </svg>
    );
  }

  // lab-04: Exact PART 5 Step-by-Step Networking & Persistence SVGs
  if (s === 1) {
    return (
      <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 1: Empty mern-net bridge created inside Docker host">
        <DiagramDefs idPrefix="p4-s1" />
        <RegionBox x={24} y={20} width={592} height={175} title="Docker Host" borderStyle="dashed" />
        <RegionBox x={56} y={56} width={528} height={118} title="Bridge Network: mern-net" subtitle="Subnet 172.19.0.0/16" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={165} y={92} width={310} height={60} title="Linux Bridge br-mern-net + DNS 127.0.0.11" subtitle="Ready · 0 containers attached yet" badge="Empty" glyph="network" accent="var(--brand)" active />
      </svg>
    );
  }
  if (s === 2) {
    return (
      <svg viewBox="0 0 640 230" className="h-auto w-full select-none" role="img" aria-label="Step 2: MongoDB joins mern-net and mounts independent named volume mongo-data">
        <DiagramDefs idPrefix="p4-s2" />
        <RegionBox x={18} y={16} width={604} height={198} title="Docker Host" borderStyle="dashed" />
        <RegionBox x={38} y={48} width={332} height={148} title="mern-net (172.19.0.0/16)" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={58} y={84} width={292} height={86} title="Container: mongo" subtitle="Interface eth0 · IP 172.19.0.2 :27017" badge="Isolated" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s2" d="M 350 127 L 414 127" variant="bidirectional" label="/data/db" labelX={382} labelY={113} color="var(--success)" active animatePacket />
        <TechNode x={414} y={84} width={188} height={86} title="Volume: mongo-data" subtitle="Independent of container rm" badge="Durable" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 3) {
    return (
      <svg viewBox="0 0 640 225" className="h-auto w-full select-none" role="img" aria-label="Step 3: Both api and mongo run as separate containers inside mern-net with distinct IPs">
        <DiagramDefs idPrefix="p4-s3" />
        <RegionBox x={18} y={18} width={604} height={190} title="Docker Host" borderStyle="dashed" />
        <RegionBox x={38} y={50} width={564} height={140} title="mern-net (172.19.0.0/16)" subtitle="Shared private bridge" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={60} y={88} width={230} height={80} title="Container: api" subtitle="eth0 IP: 172.19.0.3" badge="Node.js" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s3" d="M 290 128 L 350 128" variant="dashed" label="shared net" labelX={320} labelY={114} />
        <TechNode x={350} y={88} width={230} height={80} title="Container: mongo" subtitle="eth0 IP: 172.19.0.2" badge="Database" glyph="container" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 4) {
    return (
      <svg viewBox="0 0 680 230" className="h-auto w-full select-none" role="img" aria-label="Step 4: Container-to-container flow from Node API through eth0, veth pair, Linux bridge, veth pair, and MongoDB">
        <DiagramDefs idPrefix="p4-s4" />
        <TechNode x={228} y={14} width={224} height={46} title="Docker DNS (127.0.0.11)" subtitle="mongo -> 172.19.0.2" glyph="network" accent="var(--brand)" active />
        <TechNode x={14} y={96} width={114} height={74} title="Node API" subtitle="eth0 .0.3" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s4" d="M 128 133 L 154 133" active animatePacket />
        <TechNode x={154} y={96} width={104} height={74} title="veth pair" subtitle="Host link" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s4" d="M 258 133 L 284 133" active animatePacket />
        <TechNode x={284} y={92} width={112} height={82} title="Linux Bridge" subtitle="br-mern-net" badge="L2 Switch" glyph="daemon" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s4" d="M 396 133 L 422 133" active animatePacket />
        <TechNode x={422} y={96} width={104} height={74} title="veth pair" subtitle="Peer link" glyph="network" accent="var(--success)" active />
        <TechConnector idPrefix="p4-s4" d="M 526 133 L 552 133" active animatePacket />
        <TechNode x={552} y={96} width={114} height={74} title="MongoDB" subtitle="eth0 .0.2" glyph="storage" accent="var(--success)" active />
        <TechConnector idPrefix="p4-s4" d="M 340 60 L 340 92" variant="dotted" color="var(--brand)" />
      </svg>
    );
  }
  if (s === 5) {
    return (
      <svg viewBox="0 0 640 205" className="h-auto w-full select-none" role="img" aria-label="Step 5: Outbound internet traversal through eth0, Docker bridge, host routing, iptables MASQUERADE NAT, and external internet">
        <DiagramDefs idPrefix="p4-s5" />
        <TechNode x={16} y={64} width={128} height={76} title="api Container" subtitle="eth0 172.19.0.3" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s5" d="M 144 102 L 178 102" active animatePacket />
        <TechNode x={178} y={64} width={128} height={76} title="Docker Bridge" subtitle="Host routing" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s5" d="M 306 102 L 340 102" active animatePacket />
        <TechNode x={340} y={60} width={144} height={84} title="NAT / MASQUERADE" subtitle="Rewrites src -> Host IP" badge="Outbound" glyph="daemon" accent="var(--warning)" active />
        <TechConnector idPrefix="p4-s5" d="M 484 102 L 516 102" active animatePacket />
        <TechNode x={516} y={64} width={108} height={76} title="Internet" subtitle="External API" glyph="network" accent="var(--success)" active />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 640 215" className="h-auto w-full select-none" role="img" aria-label="Step 6: Inbound published port 3000 via iptables DNAT forwarding to api container">
      <DiagramDefs idPrefix="p4-s6" />
      <TechNode x={18} y={66} width={136} height={76} title="Browser / Postman" subtitle="http://localhost:3000" glyph="network" accent="var(--brand)" active />
      <TechConnector idPrefix="p4-s6" d="M 154 104 L 194 104" active animatePacket />
      <TechNode x={194} y={66} width={126} height={76} title="Host Port :3000" subtitle="Public host socket" glyph="daemon" accent="var(--brand)" active />
      <TechConnector idPrefix="p4-s6" d="M 320 104 L 358 104" active animatePacket />
      <TechNode x={358} y={62} width={124} height={84} title="iptables DNAT" subtitle="-p 3000:3000 rule" badge="Inbound" glyph="network" accent="var(--warning)" active />
      <TechConnector idPrefix="p4-s6" d="M 482 104 L 516 104" active animatePacket />
      <TechNode x={516} y={66} width={108} height={76} title="api :3000" subtitle="Container port" badge="Exposed" glyph="container" accent="var(--success)" active />
    </svg>
  );
}

/** Final complete connected architecture diagram rendered strictly after completing the project. */
export function renderFinalLab01To04Svg(projectId: string) {
  if (projectId === 'lab-01') {
    return (
      <svg viewBox="0 0 700 260" className="h-auto w-full select-none" role="img" aria-label="Final complete Nginx project architecture">
        <DiagramDefs idPrefix="final-p1" />
        <TechNode x={18} y={84} width={150} height={72} title="Browser / curl" subtitle="GET localhost:8080" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p1" d="M 168 120 L 222 120" label="-p 8080:80" labelX={195} labelY={106} active animatePacket />
        <RegionBox x={222} y={24} width={286} height={212} title="Docker Host · Container Lifecycle" borderStyle="dashed" />
        <TechNode x={242} y={60} width={246} height={76} title="Container: web (PID 1 nginx)" subtitle="Served :80 · CoW writable layer · stdout logs" badge="Removed Cleanly" glyph="container" accent="var(--brand)" active />
        <TechNode x={242} y={154} width={246} height={62} title="Local Image Cache: nginx:alpine" subtitle="Read-only OCI layers (~43 MB persisted)" badge="Cached" glyph="storage" accent="var(--success)" active />
        <TechConnector idPrefix="final-p1" d="M 488 98 L 542 98" label="docker logs" labelX={515} labelY={85} variant="dashed" />
        <TechNode x={542} y={60} width={140} height={76} title="Host stdout" subtitle="Live access logs" glyph="cli" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-02') {
    return (
      <svg viewBox="0 0 700 260" className="h-auto w-full select-none" role="img" aria-label="Final complete Node.js container build and runtime architecture">
        <DiagramDefs idPrefix="final-p2" />
        <TechNode x={16} y={78} width={150} height={76} title=".dockerignore" subtitle="Excludes .env, .git, deps" glyph="lock" accent="var(--warning)" active />
        <TechConnector idPrefix="final-p2" d="M 166 116 L 210 116" label="context" labelX={188} labelY={103} active animatePacket />
        <RegionBox x={210} y={24} width={236} height={212} title="Cached OCI Image: my-node-api" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={228} y={60} width={200} height={68} title="Cached npm ci Layer" subtitle="Hits cache on src/ edits" badge="CACHED" glyph="build" accent="var(--success)" active />
        <TechNode x={228} y={148} width={200} height={68} title="App Code + USER node" subtitle="Non-root UID 1000 layer" badge="UID 1000" glyph="lock" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p2" d="M 446 116 L 494 116" label="-p 3000:3000" labelX={470} labelY={103} active animatePacket />
        <TechNode x={494} y={72} width={186} height={88} title="Container: node-api" subtitle="PID 1 node · HTTP :3000" badge="Hardened" glyph="container" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-03') {
    return (
      <svg viewBox="0 0 700 255" className="h-auto w-full select-none" role="img" aria-label="Final complete React SPA multi-stage production architecture">
        <DiagramDefs idPrefix="final-p3" />
        <RegionBox x={18} y={26} width={212} height={202} title="Stage 1: AS builder" subtitle="Discarded" borderStyle="dotted" />
        <TechNode x={34} y={64} width={180} height={64} title="node:20-alpine" subtitle="Vite + TS compiler" glyph="build" accent="var(--muted-foreground)" />
        <TechNode x={34} y={146} width={180} height={60} title="/app/dist Output" subtitle="Minified bundle" glyph="storage" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p3" d="M 214 174 L 274 174" label="COPY --from" labelX={244} labelY={160} active animatePacket />
        <RegionBox x={274} y={26} width={232} height={202} title="Stage 2: react-web (~46.8 MB)" borderStyle="solid" stroke="var(--success)" />
        <TechNode x={290} y={64} width={200} height={64} title="nginx:1.27-alpine" subtitle="try_files /index.html SPA" glyph="daemon" accent="var(--success)" active />
        <TechNode x={290} y={146} width={200} height={60} title="/usr/share/nginx/html" subtitle="Zero Node binaries" badge="80% Smaller" glyph="container" accent="var(--success)" active />
        <TechConnector idPrefix="final-p3" d="M 490 116 L 542 116" label="-p 8081:80" labelX={516} labelY={102} active animatePacket />
        <TechNode x={542} y={78} width={140} height={76} title="Browser Client" subtitle="HTTP 200 SPA OK" badge="Live" glyph="network" accent="var(--brand)" active />
      </svg>
    );
  }

  // Final Complete Architecture for lab-04 (Node.js + MongoDB) connecting Steps 1..6
  return (
    <svg viewBox="0 0 720 305" className="h-auto w-full select-none" role="img" aria-label="Final complete Node.js and MongoDB architecture connecting browser ingress, DNAT, veth bridge, DNS, outbound NAT, and persistent volume">
      <DiagramDefs idPrefix="final-p4" />
      <TechNode x={20} y={16} width={174} height={54} title="Browser / Postman" subtitle="http://localhost:3000" glyph="network" accent="var(--brand)" active />
      <TechNode x={516} y={16} width={186} height={54} title="External Internet" subtitle="MASQUERADE NAT" glyph="network" accent="var(--warning)" active />

      <RegionBox x={16} y={96} width={686} height={194} title="Docker Host" subtitle="DNAT + Outbound NAT" borderStyle="dashed" />
      <RegionBox x={34} y={134} width={450} height={138} title="Bridge: mern-net (172.19.0.0/16) · DNS 127.0.0.11" borderStyle="solid" stroke="var(--brand)" />

      <TechNode x={50} y={174} width={164} height={80} title="Container: api" subtitle="eth0 172.19.0.3" badge="-p 3000:3000" glyph="container" accent="var(--brand)" active />
      <TechConnector idPrefix="final-p4" d="M 214 214 L 292 214" label="veth · DNS" labelX={253} labelY={200} active animatePacket />
      <TechNode x={292} y={174} width={174} height={80} title="Container: mongo" subtitle="eth0 172.19.0.2" badge="Private DB" glyph="container" accent="var(--success)" active />

      <TechConnector idPrefix="final-p4" d="M 466 214 L 516 214" variant="bidirectional" label="/data/db" labelX={491} labelY={200} color="var(--success)" active />
      <TechNode x={516} y={174} width={170} height={80} title="mongo-data" subtitle="Host disk volume" badge="Survives rm" glyph="storage" accent="var(--success)" active />

      <TechConnector idPrefix="final-p4" d="M 164 70 L 164 174" label="DNAT" labelX={192} labelY={114} active animatePacket />
      <TechConnector idPrefix="final-p4" d="M 192 174 C 258 118 552 118 608 70" variant="dashed" color="var(--warning)" active />
    </svg>
  );
}
