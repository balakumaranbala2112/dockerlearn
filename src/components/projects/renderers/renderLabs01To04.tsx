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
      { before: 'Docker Engine connectivity unverified', after: 'docker version + docker info confirm Client, Server & overlay storage ready', highlight: 'Engine Verified' },
      { before: 'Local image cache empty', after: 'nginx:alpine read-only layers pulled from Docker Hub into local cache', highlight: '+ nginx:alpine cached' },
      { before: 'Image idle in local cache', after: 'Container web started with writable CoW layer & -p 8080:80 mapping', highlight: '+ web (:8080 -> :80)' },
      { before: 'Container running without HTTP verification', after: 'curl -i / browser receives HTTP 200 OK via localhost:8080', highlight: 'HTTP 200 OK' },
      { before: 'Access traffic not inspected', after: 'Nginx stdout/stderr streams 200 & 404 entries to docker logs', highlight: 'Logs Streamed' },
      { before: 'Default read-only index.html', after: 'docker exec writes new index.html into CoW upperdir (shown by docker diff)', highlight: 'CoW Writable Layer' },
      { before: 'Runtime PID, IP & layer sizes unseen', after: 'docker inspect & image history expose live IP/PID and stacked layer sizes', highlight: 'Inspect + History' },
      { before: 'Ephemeral CoW container only', after: 'Host ./site bind-mounted :ro into web-bind serving on :8082', highlight: 'Bind Mount (:ro)' },
      { before: 'web & web-bind running on :8080 / :8082', after: 'Containers & CoW layers removed; ports freed; nginx:alpine cached', highlight: 'Clean Teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-02') {
    const stages: StageChangeMeta[] = [
      { before: 'No isolated project directory', after: 'Clean node-docker-lab/ workspace created as build context root', highlight: 'Workspace Ready' },
      { before: 'Empty directory', after: 'package.json, server.js (0.0.0.0:3000), .env.example & .gitignore saved', highlight: 'Express App Ready' },
      { before: 'Entire folder exposed to docker build', after: '.dockerignore blocks local node_modules, .git & .env secrets cleanly', highlight: 'Context Filtered' },
      { before: 'No image build recipe', after: 'Dockerfile orders node:22-alpine + npm install before COPY . . + USER node', highlight: 'Cache-Ordered Layers' },
      { before: 'Dockerfile recipe on disk', after: 'BuildKit compiles immutable OCI layers into my-node-api:1.0', highlight: 'Built v1.0' },
      { before: 'Opaque image on disk', after: 'docker image history shows 0B metadata vs 8.3MB npm & 4.1kB source layers', highlight: 'Layers Inspected' },
      { before: 'Static image in cache', after: 'node-api runs detached on -p 3000:3000 with APP_ENV=production', highlight: 'Running :3000' },
      { before: 'Unverified runtime security & /health', after: 'curl /health returns 200 OK JSON and docker exec id shows uid=1000(node)', highlight: 'uid=1000(node)' },
      { before: 'Slow full reinstall after code edit', after: 'server.js edit reuses CACHED npm install layer -> v1.1 built in <1s', highlight: 'Layer Cache Hit' },
      { before: 'Running container & custom image tags', after: 'node-api stopped/removed & my-node-api:1.0/1.1 untagged; source intact', highlight: 'Clean Teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-03') {
    const stages: StageChangeMeta[] = [
      { before: 'Empty project folder', after: 'Minimal Vite React TypeScript app (package.json, src/*.tsx) + .dockerignore', highlight: 'Vite Workspace Ready' },
      { before: 'Nginx returns 404 on deep SPA routes', after: 'nginx.conf try_files $uri $uri/ /index.html; handles client routing', highlight: 'SPA Fallback Ready' },
      { before: 'Node build tooling mixed into runtime', after: 'Stage 1 (node:22-alpine AS builder) -> Stage 2 (nginx:1.27-alpine)', highlight: '2-Stage Dockerfile' },
      { before: 'Unbuilt Dockerfile on disk', after: 'BuildKit builds /app/dist in Stage 1 and exports Stage 2 as react-web:1.0.0', highlight: 'Built 1.0.0' },
      { before: 'Heavy ~230 MB Node + Vite image', after: 'react-web:1.0.0 weighs ~47.6 MB (~80% smaller without Node)', highlight: '~80% Smaller' },
      { before: 'Built image idle in cache', after: 'react-web runs detached serving static dist/ on -p 8081:80', highlight: 'Serving :8081' },
      { before: 'Only / assumed to work', after: 'Both curl / and curl /projects return HTTP 200 OK with index.html', highlight: '/projects 200 OK' },
      { before: 'Runtime processes unverified', after: 'docker top shows only nginx master & worker PIDs (zero Node binary)', highlight: 'Nginx Only (0 Node)' },
      { before: 'react-web running on :8081', after: 'Container & react-web:1.0.0 removed cleanly; source files preserved', highlight: 'Clean Teardown' },
    ];
    return stages[Math.min(stepIndex, stages.length - 1)];
  }

  if (projectId === 'lab-04') {
    const stages: StageChangeMeta[] = [
      { before: 'No API workspace', after: 'node-mongo-lab/ created with Express + mongodb driver + Dockerfile', highlight: 'API Source Ready' },
      { before: 'Default bridge only (no container DNS)', after: 'User-defined mern-net (172.18.0.0/16) created with DNS 127.0.0.11', highlight: '+ mern-net (empty)' },
      { before: 'No persistent database storage', after: 'Independent managed volume mongo-data created on host storage', highlight: '+ mongo-data volume' },
      { before: 'Empty mern-net & unused volume', after: 'mongo:7 joins mern-net (no -p port) wired to mongo-data:/data/db', highlight: '+ mongo + volume' },
      { before: 'mongo running alone on mern-net', after: 'mern-api:1.0 built and started as api on mern-net with MONGO_URI', highlight: '+ api on mern-net' },
      { before: 'Internal packet flow unverified', after: 'nslookup mongo (127.0.0.11) & ping succeed across veth + br-mern-net', highlight: 'Bridge + DNS Path' },
      { before: 'Private container subnet only', after: 'Outbound HTTPS leaves eth0 -> bridge -> host MASQUERADE NAT -> Internet', highlight: 'Outbound NAT' },
      { before: 'api unreachable from host browser', after: 'Inbound -p 3000:3000 DNAT exposes api; /health confirms db connected', highlight: 'Published :3000' },
      { before: 'Empty MongoDB collection', after: 'POST /items writes real document into mongo-data; GET /items reads it', highlight: 'Document Persisted' },
      { before: 'Single mongo container lifecycle', after: 'docker rm -f mongo + new mongo reattaches mongo-data with 0% data loss', highlight: 'Volume Survived rm' },
      { before: 'Running stack, network & volume', after: 'api, mongo, mern-net, mongo-data & mern-api:1.0 removed cleanly', highlight: 'Clean Teardown' },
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
        <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="Docker CLI communicates with Docker Engine daemon and overlay storage">
          <DiagramDefs idPrefix="p1-s1" />
          <TechNode x={20} y={64} width={168} height={76} title="Docker CLI" subtitle="docker version / info" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s1" d="M 188 102 L 252 102" label="socket" labelX={220} labelY={88} active animatePacket />
          <TechNode x={252} y={64} width={182} height={76} title="Docker Engine" subtitle="dockerd (API v1.47)" badge="Healthy" glyph="daemon" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s1" d="M 434 102 L 486 102" label="driver" labelX={460} labelY={88} variant="dashed" />
          <TechNode x={486} y={64} width={154} height={76} title="Overlay Storage" subtitle="overlay2 / overlayfs" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="Pull nginx:alpine from Docker Hub into local image cache">
          <DiagramDefs idPrefix="p1-s2" />
          <TechNode x={20} y={64} width={168} height={76} title="Docker CLI" subtitle="docker pull nginx:alpine" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s2" d="M 188 102 L 250 102" label="HTTPS" labelX={219} labelY={88} active animatePacket />
          <TechNode x={250} y={64} width={174} height={76} title="Docker Hub" subtitle="library/nginx:alpine" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s2" d="M 424 102 L 482 102" label="layers" labelX={453} labelY={88} active animatePacket />
          <TechNode x={482} y={64} width={158} height={76} title="Local Cache" subtitle="nginx:alpine (~47 MB)" badge="Cached" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 660 225" className="h-auto w-full select-none" role="img" aria-label="Start container web with host port 8080 mapped to container port 80">
          <DiagramDefs idPrefix="p1-s3" />
          <TechNode x={18} y={76} width={156} height={74} title="Host Port :8080" subtitle="-p 8080:80 rule" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s3" d="M 174 113 L 236 113" label="DNAT :80" labelX={205} labelY={99} active animatePacket />
          <RegionBox x={236} y={24} width={246} height={176} title="Container: web" subtitle="Running" borderStyle="solid" stroke="var(--brand)" />
          <TechNode x={252} y={62} width={214} height={58} title="Writable CoW Layer" subtitle="Ephemeral top layer" badge="R/W" dashed glyph="container" accent="var(--brand)" active />
          <TechNode x={252} y={132} width={214} height={52} title="nginx:alpine Base" subtitle="Locked read-only layers" glyph="lock" accent="var(--muted-foreground)" />
          <TechConnector idPrefix="p1-s3" d="M 466 113 L 508 113" variant="dashed" />
          <TechNode x={508} y={76} width={134} height={74} title="Nginx PID 1" subtitle="Listening :80" badge="Up" glyph="runtime" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="Verify Nginx responds with HTTP 200 OK using curl and browser">
          <DiagramDefs idPrefix="p1-s4" />
          <TechNode x={20} y={66} width={166} height={76} title="Browser / curl" subtitle="GET localhost:8080" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s4" d="M 186 104 L 254 104" label=":8080 -> :80" labelX={220} labelY={90} active animatePacket />
          <TechNode x={254} y={62} width={196} height={84} title="Container: web" subtitle="Nginx serves HTTP 200" badge="200 OK" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s4" d="M 450 104 L 500 104" label="reads" labelX={475} labelY={90} variant="dashed" />
          <TechNode x={500} y={66} width={140} height={76} title="index.html" subtitle="Welcome page" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 5) {
      return (
        <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="HTTP traffic generates Nginx stdout access and stderr error logs captured by docker logs">
          <DiagramDefs idPrefix="p1-s5" />
          <TechNode x={20} y={66} width={162} height={76} title="GET / & /hello" subtitle="200 + 404 requests" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s5" d="M 182 104 L 238 104" active animatePacket />
          <TechNode x={238} y={62} width={194} height={84} title="Nginx stdout / stderr" subtitle="Access + error streams" badge="Logging" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s5" d="M 432 104 L 492 104" label="captured" labelX={462} labelY={90} active animatePacket />
          <TechNode x={492} y={66} width={148} height={76} title="docker logs web" subtitle="--tail --timestamps" glyph="cli" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 6) {
      return (
        <svg viewBox="0 0 660 225" className="h-auto w-full select-none" role="img" aria-label="Copy-on-Write edit writes index.html to upperdir while lowerdir stays locked">
          <DiagramDefs idPrefix="p1-s6" />
          <TechNode x={20} y={76} width={166} height={74} title="docker exec web" subtitle="Edits index.html" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s6" d="M 186 113 L 248 86" label="CoW" labelX={214} labelY={86} active animatePacket />
          <RegionBox x={248} y={24} width={392} height={178} title="Container: web OverlayFS (docker diff)" borderStyle="dashed" />
          <TechNode x={264} y={60} width={360} height={60} title="Writable Layer (upperdir)" subtitle="C /usr/share/nginx/html/index.html" badge="Modified" dashed glyph="container" accent="var(--warning)" active />
          <TechNode x={264} y={132} width={360} height={54} title="Image Layers: nginx:alpine (lowerdir)" subtitle="Original Welcome HTML stays untouched" badge="Read-Only" glyph="lock" accent="var(--muted-foreground)" />
        </svg>
      );
    }
    if (s === 7) {
      return (
        <svg viewBox="0 0 660 220" className="h-auto w-full select-none" role="img" aria-label="docker inspect reads live container metadata while docker image history inspects layers">
          <DiagramDefs idPrefix="p1-s7" />
          <TechNode x={24} y={32} width={286} height={76} title="docker inspect web" subtitle="Status=running · PID · Bridge IP" badge="Runtime" glyph="cli" accent="var(--brand)" active />
          <TechNode x={24} y={124} width={286} height={76} title="docker image history" subtitle="0B CMD/EXPOSE · 39.2MB Nginx · 7.8MB Alpine" badge="Layers" glyph="build" accent="var(--success)" active />
          <TechConnector idPrefix="p1-s7" d="M 310 70 L 386 105" active animatePacket />
          <TechConnector idPrefix="p1-s7" d="M 310 162 L 386 125" active animatePacket />
          <TechNode x={386} y={66} width={250} height={92} title="Daemon Metadata" subtitle="Container JSON + OCI layer stack" glyph="daemon" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 8) {
      return (
        <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="Host ./site directory mounts read-only into container web-bind on port 8082">
          <DiagramDefs idPrefix="p1-s8" />
          <TechNode x={20} y={68} width={174} height={76} title="Host ./site/" subtitle="site/index.html on disk" badge="Persistent" glyph="storage" accent="var(--success)" active />
          <TechConnector idPrefix="p1-s8" d="M 194 106 L 266 106" label="-v ...:ro" labelX={230} labelY={92} active animatePacket />
          <TechNode x={266} y={62} width={204} height={88} title="Container: web-bind" subtitle="/usr/share/nginx/html (ro)" badge=":8082 -> :80" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p1-s8" d="M 470 106 L 516 106" label="serves" labelX={493} labelY={92} active animatePacket />
          <TechNode x={516} y={68} width={124} height={76} title="curl :8082" subtitle="Host HTML live" glyph="network" accent="var(--success)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="Stopping and removing web and web-bind frees ports while preserving cached nginx:alpine and host files">
        <DiagramDefs idPrefix="p1-s9" />
        <TechNode x={20} y={68} width={174} height={76} title="docker stop & rm" subtitle="Removes web & web-bind" glyph="cli" accent="var(--brand)" active />
        <TechConnector idPrefix="p1-s9" d="M 194 106 L 248 106" variant="dashed" />
        <TechNode x={248} y={64} width={188} height={84} title="Containers + CoW" subtitle="Deleted · :8080/:8082 free" badge="Removed" dashed glyph="container" accent="var(--muted-foreground)" />
        <TechNode x={460} y={64} width={180} height={84} title="nginx:alpine + ./site" subtitle="Image & host files intact" badge="Safe" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-02') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="Create dedicated node-docker-lab workspace as clean Docker build context">
          <DiagramDefs idPrefix="p2-s1" />
          <TechNode x={30} y={66} width={196} height={76} title="mkdir node-docker-lab" subtitle="Isolated project folder" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s1" d="M 226 104 L 306 104" label="cd into dir" labelX={266} labelY={90} active animatePacket />
          <TechNode x={306} y={60} width={320} height={88} title="Workspace: node-docker-lab/" subtitle="Empty root ready for app & Dockerfile" badge="Clean Context" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 660 225" className="h-auto w-full select-none" role="img" aria-label="Four complete Express API source files inside node-docker-lab">
          <DiagramDefs idPrefix="p2-s2" />
          <RegionBox x={24} y={20} width={612} height={184} title="Workspace: node-docker-lab/" subtitle="4 Source Files" borderStyle="solid" stroke="var(--brand)" />
          <TechNode x={44} y={56} width={274} height={60} title="package.json" subtitle="express ^4.21.2 · start script" glyph="build" accent="var(--brand)" active />
          <TechNode x={342} y={56} width={274} height={60} title="server.js" subtitle="0.0.0.0:3000 · /health · SIGTERM" badge="Runnable" glyph="runtime" accent="var(--success)" active />
          <TechNode x={44} y={130} width={274} height={58} title=".env.example" subtitle="PORT=3000 · APP_ENV template" glyph="cli" accent="var(--muted-foreground)" />
          <TechNode x={342} y={130} width={274} height={58} title=".gitignore" subtitle="Ignores node_modules & .env" glyph="lock" accent="var(--muted-foreground)" />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 660 220" className="h-auto w-full select-none" role="img" aria-label=".dockerignore blocks node_modules, .git, and .env before sending build context">
          <DiagramDefs idPrefix="p2-s3" />
          <TechNode x={20} y={36} width={196} height={60} title="Allowed Files" subtitle="package.json, server.js" glyph="cli" accent="var(--brand)" active />
          <TechNode x={20} y={118} width={196} height={64} title="Ignored Files" subtitle="node_modules, .git, .env" dashed glyph="lock" accent="var(--muted-foreground)" />
          <TechConnector idPrefix="p2-s3" d="M 216 66 L 284 96" active animatePacket />
          <TechConnector idPrefix="p2-s3" d="M 216 150 L 266 126" variant="dotted" label="blocked" labelX={246} labelY={156} />
          <TechNode x={284} y={64} width={154} height={84} title=".dockerignore" subtitle="Context gate" glyph="lock" accent="var(--warning)" active />
          <TechConnector idPrefix="p2-s3" d="M 438 106 L 494 106" label="lean tar" labelX={466} labelY={92} active animatePacket />
          <TechNode x={494} y={64} width={146} height={84} title="Build Context" subtitle="Fast · Zero secrets" badge="Ready" glyph="build" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 660 230" className="h-auto w-full select-none" role="img" aria-label="Cache-ordered Dockerfile puts node:22-alpine and npm install before COPY . . and USER node">
          <DiagramDefs idPrefix="p2-s4" />
          <TechNode x={38} y={22} width={584} height={48} title="1. FROM node:22-alpine + WORKDIR /app" subtitle="Stable base OS + Node 22 runtime" glyph="storage" accent="var(--success)" active />
          <TechNode x={38} y={84} width={584} height={50} title="2. COPY package*.json ./  ->  RUN npm install --omit=dev" subtitle="Cached across server.js edits" badge="Cached Layer" glyph="build" accent="var(--success)" active />
          <TechNode x={38} y={148} width={584} height={56} title="3. COPY . .  ->  chown  ->  USER node  ->  CMD [node, server.js]" subtitle="App source last + drops root to UID 1000" badge="UID 1000" glyph="lock" accent="var(--brand)" active />
        </svg>
      );
    }
    if (s === 5) {
      return (
        <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="BuildKit compiles Dockerfile into immutable my-node-api:1.0 OCI image">
          <DiagramDefs idPrefix="p2-s5" />
          <TechNode x={20} y={66} width={174} height={76} title="Dockerfile + Context" subtitle="Filtered node-docker-lab" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s5" d="M 194 104 L 254 104" label="docker build" labelX={224} labelY={90} active animatePacket />
          <TechNode x={254} y={66} width={174} height={76} title="BuildKit Engine" subtitle="Runs 6 build steps" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s5" d="M 428 104 L 482 104" label="exports" labelX={455} labelY={90} active animatePacket />
          <TechNode x={482} y={66} width={158} height={76} title="my-node-api:1.0" subtitle="OCI image (~165 MB)" badge="Built" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 6) {
      return (
        <svg viewBox="0 0 660 225" className="h-auto w-full select-none" role="img" aria-label="docker image history layer stack from 0B metadata down to node:22-alpine">
          <DiagramDefs idPrefix="p2-s6" />
          <RegionBox x={36} y={18} width={588} height={190} title="docker image history my-node-api:1.0" subtitle="Top -> Base" borderStyle="solid" stroke="var(--brand)" />
          <TechNode x={56} y={50} width={264} height={58} title="CMD / EXPOSE / USER node" subtitle="Configuration metadata only" badge="0B" glyph="lock" accent="var(--brand)" active />
          <TechNode x={340} y={50} width={264} height={58} title="COPY . . (+ chown)" subtitle="App source layer" badge="4.1 kB" glyph="build" accent="var(--brand)" active />
          <TechNode x={56} y={124} width={264} height={64} title="RUN npm install --omit=dev" subtitle="Express dependency layer" badge="8.3 MB" glyph="build" accent="var(--success)" active />
          <TechNode x={340} y={124} width={264} height={64} title="FROM node:22-alpine" subtitle="Base Linux + Node 22" badge="148 MB" glyph="storage" accent="var(--muted-foreground)" />
        </svg>
      );
    }
    if (s === 7) {
      return (
        <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="Run non-root node-api container mapped on port 3000">
          <DiagramDefs idPrefix="p2-s7" />
          <TechNode x={20} y={68} width={162} height={76} title="Host Port :3000" subtitle="http://localhost:3000" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s7" d="M 182 106 L 244 106" label="-p 3000:3000" labelX={213} labelY={92} active animatePacket />
          <TechNode x={244} y={58} width={232} height={94} title="Container: node-api" subtitle="APP_ENV=production · :3000" badge="Up" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s7" d="M 476 106 L 520 106" variant="dashed" />
          <TechNode x={520} y={68} width={120} height={76} title="docker logs" subtitle="Listening :3000" glyph="cli" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 8) {
      return (
        <svg viewBox="0 0 660 220" className="h-auto w-full select-none" role="img" aria-label="Verify live HTTP /health endpoint and uid=1000(node) identity inside node-api">
          <DiagramDefs idPrefix="p2-s8" />
          <TechNode x={20} y={36} width={174} height={64} title="curl /health" subtitle="GET localhost:3000" glyph="network" accent="var(--brand)" active />
          <TechNode x={20} y={118} width={174} height={64} title="docker exec id" subtitle="Checks Linux UID" glyph="cli" accent="var(--success)" active />
          <TechConnector idPrefix="p2-s8" d="M 194 68 L 256 96" active animatePacket />
          <TechConnector idPrefix="p2-s8" d="M 194 150 L 256 122" active animatePacket />
          <TechNode x={256} y={58} width={206} height={96} title="Container: node-api" subtitle="Express PID 1 (node)" badge="UID 1000" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p2-s8" d="M 462 106 L 502 106" variant="dashed" />
          <TechNode x={502} y={62} width={138} height={88} title="200 OK + id" subtitle="uid=1000(node)" badge="Verified" glyph="lock" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 9) {
      return (
        <svg viewBox="0 0 660 220" className="h-auto w-full select-none" role="img" aria-label="Editing server.js hits CACHED npm install layer and rebuilds only COPY . . into v1.1">
          <DiagramDefs idPrefix="p2-s9" />
          <TechNode x={24} y={30} width={274} height={74} title="Layers 1-4: Base & npm install" subtitle="package*.json unchanged" badge="CACHED (0s)" glyph="lock" accent="var(--success)" active />
          <TechNode x={24} y={120} width={274} height={74} title="Layers 5-6: COPY . . + chown" subtitle="server.js v1.1.0 edited" badge="REBUILT" glyph="build" accent="var(--warning)" active />
          <TechConnector idPrefix="p2-s9" d="M 298 67 L 392 104" variant="dashed" />
          <TechConnector idPrefix="p2-s9" d="M 298 157 L 392 120" active animatePacket />
          <TechNode x={392} y={66} width={244} height={88} title="my-node-api:1.1" subtitle="/health -> version 1.1.0 (<1s)" badge="Swapped" glyph="storage" accent="var(--brand)" active />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="Stopping node-api and untagging my-node-api frees port 3000 while keeping source files">
        <DiagramDefs idPrefix="p2-s10" />
        <TechNode x={20} y={68} width={174} height={76} title="stop + rm + rmi" subtitle="node-api & :1.0/:1.1" glyph="cli" accent="var(--brand)" active />
        <TechConnector idPrefix="p2-s10" d="M 194 106 L 250 106" variant="dashed" />
        <TechNode x={250} y={64} width={190} height={84} title="Container & Tags" subtitle="Deleted · :3000 freed" badge="Removed" dashed glyph="container" accent="var(--muted-foreground)" />
        <TechNode x={464} y={64} width={176} height={84} title="node-docker-lab/" subtitle="Source files kept" badge="Safe" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-03') {
    if (s === 1) {
      return (
        <svg viewBox="0 0 660 220" className="h-auto w-full select-none" role="img" aria-label="Minimal React Vite TypeScript workspace inside react-docker-lab">
          <DiagramDefs idPrefix="p3-s1" />
          <RegionBox x={22} y={20} width={616} height={180} title="Workspace: react-docker-lab/" subtitle="Vite + React + TS" borderStyle="solid" stroke="var(--brand)" />
          <TechNode x={42} y={56} width={182} height={60} title="package.json" subtitle="react 18 · vite build" glyph="build" accent="var(--brand)" active />
          <TechNode x={238} y={56} width={182} height={60} title="vite.config.ts" subtitle="React Vite plugin" glyph="cli" accent="var(--brand)" active />
          <TechNode x={434} y={56} width={184} height={60} title="index.html" subtitle="Mounts /src/main.tsx" glyph="storage" accent="var(--brand)" active />
          <TechNode x={42} y={130} width={280} height={54} title="src/main.tsx & src/App.tsx" subtitle="Renders pathname for /projects test" glyph="runtime" accent="var(--success)" active />
          <TechNode x={338} y={130} width={280} height={54} title=".dockerignore" subtitle="Blocks node_modules & dist" glyph="lock" accent="var(--warning)" active />
        </svg>
      );
    }
    if (s === 2) {
      return (
        <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="nginx.conf try_files routes SPA browser refreshes cleanly to index.html">
          <DiagramDefs idPrefix="p3-s2" />
          <TechNode x={20} y={66} width={166} height={76} title="Browser Refresh" subtitle="GET /projects" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s2" d="M 186 104 L 242 104" active animatePacket />
          <TechNode x={242} y={66} width={200} height={76} title="Nginx try_files" subtitle="$uri -> $uri/ -> /index.html" glyph="daemon" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s2" d="M 442 104 L 498 104" label="fallback" labelX={470} labelY={90} active animatePacket />
          <TechNode x={498} y={66} width={142} height={76} title="/index.html" subtitle="200 OK · React" badge="No 404" glyph="container" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 3) {
      return (
        <svg viewBox="0 0 660 225" className="h-auto w-full select-none" role="img" aria-label="Two-stage Dockerfile compiles in node:22-alpine AS builder and copies dist into nginx:1.27-alpine">
          <DiagramDefs idPrefix="p3-s3" />
          <RegionBox x={18} y={24} width={262} height={176} title="Stage 1: AS builder" subtitle="Node 22" borderStyle="dotted" />
          <TechNode x={34} y={58} width={230} height={54} title="node:22-alpine + npm" subtitle="TypeScript & Vite toolchain" glyph="build" accent="var(--muted-foreground)" />
          <TechNode x={34} y={128} width={230} height={56} title="npm run build -> /app/dist" subtitle="Minified static bundle" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s3" d="M 264 156 L 372 156" label="COPY --from" labelX={318} labelY={142} active animatePacket />
          <RegionBox x={372} y={24} width={270} height={176} title="Stage 2: Final Image" subtitle="Nginx only" borderStyle="solid" stroke="var(--success)" />
          <TechNode x={388} y={58} width={238} height={54} title="nginx:1.27-alpine" subtitle="+ nginx.conf SPA fallback" glyph="daemon" accent="var(--success)" active />
          <TechNode x={388} y={128} width={238} height={56} title="/usr/share/nginx/html" subtitle="Receives ONLY /app/dist" badge="Zero Node" glyph="container" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 4) {
      return (
        <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="BuildKit runs Stage 1 vite build and exports Stage 2 as react-web:1.0.0">
          <DiagramDefs idPrefix="p3-s4" />
          <TechNode x={20} y={66} width={174} height={76} title="Stage 1: builder" subtitle="vite build -> /app/dist" glyph="build" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s4" d="M 194 104 L 254 104" label="--from=builder" labelX={224} labelY={90} active animatePacket />
          <TechNode x={254} y={66} width={174} height={76} title="Stage 2: Nginx" subtitle="Applies nginx.conf" glyph="daemon" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s4" d="M 428 104 L 482 104" label="exports" labelX={455} labelY={90} active animatePacket />
          <TechNode x={482} y={66} width={158} height={76} title="react-web:1.0.0" subtitle="Stage 1 discarded" badge="Built" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 5) {
      return (
        <svg viewBox="0 0 660 205" className="h-auto w-full select-none" role="img" aria-label="Image size drops from ~230 MB single-stage Node to ~47.6 MB Nginx static image">
          <DiagramDefs idPrefix="p3-s5" />
          <TechNode x={26} y={62} width={246} height={80} title="Single-Stage Node (~230 MB)" subtitle="Node + node_modules + Vite + src" dashed glyph="build" accent="var(--muted-foreground)" />
          <TechConnector idPrefix="p3-s5" d="M 272 102 L 386 102" label="~80% smaller" labelX={329} labelY={88} active animatePacket />
          <TechNode x={386} y={62} width={248} height={80} title="react-web:1.0.0 (~47.6 MB)" subtitle="nginx:1.27-alpine + dist/ only" badge="Compact" glyph="storage" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 6) {
      return (
        <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="Run react-web container on host port 8081 mapped to Nginx port 80">
          <DiagramDefs idPrefix="p3-s6" />
          <TechNode x={20} y={68} width={166} height={76} title="Host Port :8081" subtitle="http://localhost:8081" glyph="network" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s6" d="M 186 106 L 248 106" label="-p 8081:80" labelX={217} labelY={92} active animatePacket />
          <TechNode x={248} y={60} width={226} height={92} title="Container: react-web" subtitle="Nginx serving /usr/share/nginx/html" badge="Up :8081" glyph="container" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s6" d="M 474 106 L 516 106" variant="dashed" />
          <TechNode x={516} y={68} width={124} height={76} title="docker logs" subtitle="Ready for start" glyph="cli" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 7) {
      return (
        <svg viewBox="0 0 660 220" className="h-auto w-full select-none" role="img" aria-label="Testing both / and /projects returns HTTP 200 OK via nginx try_files">
          <DiagramDefs idPrefix="p3-s7" />
          <TechNode x={20} y={36} width={168} height={62} title="curl /" subtitle="Root path request" glyph="network" accent="var(--brand)" active />
          <TechNode x={20} y={118} width={168} height={62} title="curl /projects" subtitle="Deep client route" glyph="network" accent="var(--success)" active />
          <TechConnector idPrefix="p3-s7" d="M 188 67 L 254 96" active animatePacket />
          <TechConnector idPrefix="p3-s7" d="M 188 149 L 254 120" active animatePacket />
          <TechNode x={254} y={62} width={206} height={92} title="Nginx try_files" subtitle="$uri -> $uri/ -> /index.html" badge=":8081 -> :80" glyph="daemon" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s7" d="M 460 108 L 504 108" label="both" labelX={482} labelY={94} active animatePacket />
          <TechNode x={504} y={68} width={136} height={80} title="200 OK HTML" subtitle="SPA boots cleanly" badge="Verified" glyph="container" accent="var(--success)" active />
        </svg>
      );
    }
    if (s === 8) {
      return (
        <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="docker top proves only nginx master and worker processes run inside react-web">
          <DiagramDefs idPrefix="p3-s8" />
          <TechNode x={20} y={68} width={154} height={76} title="docker top" subtitle="Process audit" glyph="cli" accent="var(--brand)" active />
          <TechConnector idPrefix="p3-s8" d="M 174 106 L 234 106" label="inspects" labelX={204} labelY={92} active animatePacket />
          <TechNode x={234} y={56} width={236} height={98} title="Container: react-web" subtitle="nginx: master + worker PIDs" badge="0 Node PIDs" glyph="container" accent="var(--success)" active />
          <TechConnector idPrefix="p3-s8" d="M 470 106 L 510 106" variant="dotted" />
          <TechNode x={510} y={68} width={130} height={76} title="which node" subtitle="Not installed" dashed glyph="lock" accent="var(--muted-foreground)" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 660 210" className="h-auto w-full select-none" role="img" aria-label="Clean up react-web container and react-web:1.0.0 image while keeping source files">
        <DiagramDefs idPrefix="p3-s9" />
        <TechNode x={20} y={68} width={174} height={76} title="stop + rm + rmi" subtitle="react-web & 1.0.0" glyph="cli" accent="var(--brand)" active />
        <TechConnector idPrefix="p3-s9" d="M 194 106 L 250 106" variant="dashed" />
        <TechNode x={250} y={64} width={190} height={84} title="Container & Image" subtitle="Deleted · :8081 freed" badge="Removed" dashed glyph="container" accent="var(--muted-foreground)" />
        <TechNode x={464} y={64} width={176} height={84} title="react-docker-lab/" subtitle="App & 2-stage Dockerfile" badge="Safe" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }

  // lab-04: 11 steps covering workspace, network, volume, isolated mongo, api, DNS/veth, NAT, DNAT :3000, CRUD, volume persistence proof, cleanup
  if (s === 1) {
    return (
      <svg viewBox="0 0 660 220" className="h-auto w-full select-none" role="img" aria-label="Node.js + MongoDB API workspace files inside node-mongo-lab">
        <DiagramDefs idPrefix="p4-s1" />
        <RegionBox x={24} y={20} width={612} height={180} title="Workspace: node-mongo-lab/" subtitle="API + Dockerfile" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={44} y={56} width={274} height={60} title="package.json" subtitle="express + mongodb driver" glyph="build" accent="var(--brand)" active />
        <TechNode x={342} y={56} width={274} height={60} title="server.js" subtitle="mongodb://mongo:27017/app · /items" badge="API" glyph="runtime" accent="var(--success)" active />
        <TechNode x={44} y={130} width={274} height={54} title=".dockerignore" subtitle="Blocks node_modules & .env" glyph="lock" accent="var(--warning)" active />
        <TechNode x={342} y={130} width={274} height={54} title="Dockerfile" subtitle="node:22-alpine · USER node" glyph="build" accent="var(--brand)" active />
      </svg>
    );
  }
  if (s === 2) {
    return (
      <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="Empty mern-net bridge created inside Docker host">
        <DiagramDefs idPrefix="p4-s2" />
        <RegionBox x={24} y={18} width={612} height={180} title="Docker Host" borderStyle="dashed" />
        <RegionBox x={56} y={54} width={548} height={122} title="Bridge Network: mern-net" subtitle="Subnet 172.18.0.0/16" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={165} y={92} width={330} height={62} title="Linux Bridge + DNS 127.0.0.11" subtitle="Ready · 0 containers attached yet" badge="Empty" glyph="network" accent="var(--brand)" active />
      </svg>
    );
  }
  if (s === 3) {
    return (
      <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="Independent durable named volume mongo-data created alongside mern-net">
        <DiagramDefs idPrefix="p4-s3" />
        <RegionBox x={20} y={18} width={620} height={180} title="Docker Host" borderStyle="dashed" />
        <TechNode x={48} y={72} width={262} height={82} title="Network: mern-net" subtitle="172.18.0.0/16 · DNS 127.0.0.11" badge="Bridge" glyph="network" accent="var(--brand)" />
        <TechNode x={346} y={72} width={266} height={82} title="Volume: mongo-data" subtitle="Driver: local · Host-managed" badge="Created" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 4) {
    return (
      <svg viewBox="0 0 660 230" className="h-auto w-full select-none" role="img" aria-label="MongoDB joins mern-net without a public host port and mounts mongo-data">
        <DiagramDefs idPrefix="p4-s4" />
        <RegionBox x={18} y={16} width={624} height={198} title="Docker Host" borderStyle="dashed" />
        <RegionBox x={38} y={48} width={336} height={148} title="mern-net (172.18.0.0/16)" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={58} y={84} width={296} height={86} title="Container: mongo" subtitle="eth0 172.18.0.2 · 27017/tcp (no -p)" badge="Isolated" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s4" d="M 354 127 L 424 127" variant="bidirectional" label="/data/db" labelX={389} labelY={113} color="var(--success)" active animatePacket />
        <TechNode x={424} y={84} width={196} height={86} title="Volume: mongo-data" subtitle="Decoupled from rm" badge="Durable" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 5) {
    return (
      <svg viewBox="0 0 660 225" className="h-auto w-full select-none" role="img" aria-label="api container built from mern-api:1.0 joins mern-net alongside mongo">
        <DiagramDefs idPrefix="p4-s5" />
        <RegionBox x={18} y={18} width={624} height={190} title="Docker Host" borderStyle="dashed" />
        <RegionBox x={38} y={50} width={584} height={140} title="mern-net (172.18.0.0/16)" subtitle="Shared private bridge" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={60} y={88} width={236} height={80} title="Container: api" subtitle="mern-api:1.0 · MONGO_URI=mongo" badge="Joined" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s5" d="M 296 128 L 364 128" variant="dashed" label="mern-net" labelX={330} labelY={114} />
        <TechNode x={364} y={88} width={236} height={80} title="Container: mongo" subtitle="27017/tcp + mongo-data" badge="Database" glyph="container" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 6) {
    return (
      <svg viewBox="0 0 700 230" className="h-auto w-full select-none" role="img" aria-label="Packet trace: Node API eth0 -> veth -> br-mern-net (+ Docker DNS 127.0.0.11) -> veth -> MongoDB eth0">
        <DiagramDefs idPrefix="p4-s6" />
        <TechNode x={232} y={14} width={236} height={48} title="Docker DNS (127.0.0.11)" subtitle="mongo -> 172.18.0.2" glyph="network" accent="var(--brand)" active />
        <TechNode x={14} y={96} width={116} height={74} title="Node API" subtitle="eth0 .0.3" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s6" d="M 130 133 L 158 133" active animatePacket />
        <TechNode x={158} y={96} width={108} height={74} title="veth pair" subtitle="Host link" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s6" d="M 266 133 L 294 133" active animatePacket />
        <TechNode x={294} y={92} width={116} height={82} title="Linux Bridge" subtitle="br-mern-net" badge="L2 Switch" glyph="daemon" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s6" d="M 410 133 L 438 133" active animatePacket />
        <TechNode x={438} y={96} width={108} height={74} title="veth pair" subtitle="Peer link" glyph="network" accent="var(--success)" active />
        <TechConnector idPrefix="p4-s6" d="M 546 133 L 574 133" active animatePacket />
        <TechNode x={574} y={96} width={112} height={74} title="MongoDB" subtitle="eth0 .0.2" glyph="storage" accent="var(--success)" active />
        <TechConnector idPrefix="p4-s6" d="M 352 62 L 352 92" variant="dotted" color="var(--brand)" />
      </svg>
    );
  }
  if (s === 7) {
    return (
      <svg viewBox="0 0 660 205" className="h-auto w-full select-none" role="img" aria-label="Outbound internet NAT: api eth0 -> Docker bridge -> host MASQUERADE -> External Internet">
        <DiagramDefs idPrefix="p4-s7" />
        <TechNode x={16} y={64} width={132} height={76} title="api Container" subtitle="eth0 172.18.0.3" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s7" d="M 148 102 L 182 102" active animatePacket />
        <TechNode x={182} y={64} width={134} height={76} title="Docker Bridge" subtitle="Host routing" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s7" d="M 316 102 L 350 102" active animatePacket />
        <TechNode x={350} y={60} width={154} height={84} title="NAT / MASQUERADE" subtitle="Rewrites src -> Host IP" badge="Outbound" glyph="daemon" accent="var(--warning)" active />
        <TechConnector idPrefix="p4-s7" d="M 504 102 L 534 102" active animatePacket />
        <TechNode x={534} y={64} width={110} height={76} title="Internet" subtitle="api.github.com" glyph="network" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 8) {
    return (
      <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="Published port 3000 via iptables DNAT forwards host traffic to api and /health pings mongo">
        <DiagramDefs idPrefix="p4-s8" />
        <TechNode x={16} y={66} width={134} height={76} title="curl /health" subtitle="localhost:3000" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s8" d="M 150 104 L 184 104" active animatePacket />
        <TechNode x={184} y={62} width={136} height={84} title="iptables DNAT" subtitle="-p 3000:3000 rule" badge="Inbound" glyph="daemon" accent="var(--warning)" active />
        <TechConnector idPrefix="p4-s8" d="M 320 104 L 354 104" active animatePacket />
        <TechNode x={354} y={66} width={132} height={76} title="api :3000" subtitle="db connected" badge="200 OK" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s8" d="M 486 104 L 520 104" label="ping" labelX={503} labelY={90} active animatePacket />
        <TechNode x={520} y={66} width={124} height={76} title="mongo :27017" subtitle="Private DB" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 9) {
    return (
      <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="POST and GET /items flow through api and mongo into durable mongo-data volume">
        <DiagramDefs idPrefix="p4-s9" />
        <TechNode x={16} y={68} width={136} height={76} title="POST / GET /items" subtitle="JSON via :3000" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s9" d="M 152 106 L 188 106" active animatePacket />
        <TechNode x={188} y={68} width={124} height={76} title="api :3000" subtitle="MongoClient" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s9" d="M 312 106 L 348 106" label="BSON" labelX={330} labelY={92} active animatePacket />
        <TechNode x={348} y={68} width={130} height={76} title="mongo :27017" subtitle="app.items" glyph="container" accent="var(--success)" active />
        <TechConnector idPrefix="p4-s9" d="M 478 106 L 514 106" variant="bidirectional" color="var(--success)" active animatePacket />
        <TechNode x={514} y={64} width={130} height={84} title="mongo-data" subtitle="Document saved" badge="count: 1" glyph="storage" accent="var(--success)" active />
      </svg>
    );
  }
  if (s === 10) {
    return (
      <svg viewBox="0 0 660 230" className="h-auto w-full select-none" role="img" aria-label="After deleting mongo, a fresh mongo container reattaches mongo-data and returns all documents">
        <DiagramDefs idPrefix="p4-s10" />
        <TechNode x={20} y={32} width={196} height={64} title="Old mongo Container" subtitle="docker rm -f mongo" badge="Deleted" dashed glyph="container" accent="var(--muted-foreground)" />
        <TechNode x={20} y={120} width={196} height={78} title="New mongo Container" subtitle="Joins mern-net · new IP" badge="Recreated" glyph="container" accent="var(--brand)" active />
        <TechConnector idPrefix="p4-s10" d="M 216 159 L 296 130" variant="bidirectional" label="reattached" labelX={252} labelY={162} color="var(--success)" active animatePacket />
        <TechNode x={296} y={76} width={166} height={86} title="mongo-data" subtitle="Intact across rm" badge="0% Loss" glyph="storage" accent="var(--success)" active />
        <TechConnector idPrefix="p4-s10" d="M 462 119 L 504 119" active animatePacket />
        <TechNode x={504} y={76} width={136} height={86} title="GET /items" subtitle="Returns saved _id" badge="Verified" glyph="network" accent="var(--success)" active />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 660 215" className="h-auto w-full select-none" role="img" aria-label="Full stack teardown removes api, mongo, mern-net, mongo-data, and mern-api:1.0">
      <DiagramDefs idPrefix="p4-s11" />
      <TechNode x={20} y={68} width={178} height={76} title="Teardown Order" subtitle="Containers -> Net & Vol" glyph="cli" accent="var(--brand)" active />
      <TechConnector idPrefix="p4-s11" d="M 198 106 L 248 106" variant="dashed" />
      <TechNode x={248} y={64} width={202} height={84} title="api, mongo, mern-net, vol" subtitle="Deleted · :3000 freed" badge="Cleaned" dashed glyph="container" accent="var(--muted-foreground)" />
      <TechNode x={474} y={64} width={166} height={84} title="node-mongo-lab/" subtitle="Source files intact" badge="Safe" glyph="storage" accent="var(--success)" active />
    </svg>
  );
}

/** Final complete connected architecture diagram rendered strictly after completing the project. */
export function renderFinalLab01To04Svg(projectId: string) {
  if (projectId === 'lab-01') {
    return (
      <svg viewBox="0 0 700 260" className="h-auto w-full select-none" role="img" aria-label="Final complete Nginx project architecture">
        <DiagramDefs idPrefix="final-p1" />
        <TechNode x={18} y={84} width={154} height={74} title="Browser / curl" subtitle="GET :8080 & :8082" glyph="network" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p1" d="M 172 121 L 224 121" label="-p / -v :ro" labelX={198} labelY={107} active animatePacket />
        <RegionBox x={224} y={24} width={286} height={212} title="Docker Host · Container Lifecycle" borderStyle="dashed" />
        <TechNode x={244} y={60} width={246} height={76} title="web & web-bind (nginx)" subtitle="CoW upperdir vs host ./site :ro" badge="Removed Cleanly" glyph="container" accent="var(--brand)" active />
        <TechNode x={244} y={154} width={246} height={62} title="Local Image Cache: nginx:alpine" subtitle="Read-only OCI layers (~47 MB kept)" badge="Cached" glyph="storage" accent="var(--success)" active />
        <TechConnector idPrefix="final-p1" d="M 490 98 L 544 98" label="docker logs" labelX={517} labelY={85} variant="dashed" />
        <TechNode x={544} y={60} width={138} height={76} title="Host stdout" subtitle="inspect + diff" glyph="cli" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-02') {
    return (
      <svg viewBox="0 0 700 260" className="h-auto w-full select-none" role="img" aria-label="Final complete Node.js container build and runtime architecture">
        <DiagramDefs idPrefix="final-p2" />
        <TechNode x={16} y={78} width={154} height={76} title=".dockerignore" subtitle="Excludes .env, .git, deps" glyph="lock" accent="var(--warning)" active />
        <TechConnector idPrefix="final-p2" d="M 170 116 L 214 116" label="context" labelX={192} labelY={103} active animatePacket />
        <RegionBox x={214} y={24} width={236} height={212} title="Image: my-node-api (node:22)" borderStyle="solid" stroke="var(--brand)" />
        <TechNode x={232} y={60} width={200} height={68} title="Cached npm install" subtitle="Hits cache on server.js edits" badge="CACHED" glyph="build" accent="var(--success)" active />
        <TechNode x={232} y={148} width={200} height={68} title="App Code + USER node" subtitle="Non-root uid=1000 layer" badge="UID 1000" glyph="lock" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p2" d="M 450 116 L 498 116" label="-p 3000:3000" labelX={474} labelY={103} active animatePacket />
        <TechNode x={498} y={72} width={184} height={88} title="Container: node-api" subtitle="/health 200 OK · SIGTERM" badge="Hardened" glyph="container" accent="var(--success)" active />
      </svg>
    );
  }

  if (projectId === 'lab-03') {
    return (
      <svg viewBox="0 0 700 255" className="h-auto w-full select-none" role="img" aria-label="Final complete React SPA multi-stage production architecture">
        <DiagramDefs idPrefix="final-p3" />
        <RegionBox x={18} y={26} width={212} height={202} title="Stage 1: AS builder" subtitle="Discarded" borderStyle="dotted" />
        <TechNode x={34} y={64} width={180} height={64} title="node:22-alpine" subtitle="Vite + TS compiler" glyph="build" accent="var(--muted-foreground)" />
        <TechNode x={34} y={146} width={180} height={60} title="/app/dist Output" subtitle="Minified bundle" glyph="storage" accent="var(--brand)" active />
        <TechConnector idPrefix="final-p3" d="M 214 174 L 274 174" label="COPY --from" labelX={244} labelY={160} active animatePacket />
        <RegionBox x={274} y={26} width={232} height={202} title="Stage 2: react-web (~47.6 MB)" borderStyle="solid" stroke="var(--success)" />
        <TechNode x={290} y={64} width={200} height={64} title="nginx:1.27-alpine" subtitle="try_files /index.html SPA" glyph="daemon" accent="var(--success)" active />
        <TechNode x={290} y={146} width={200} height={60} title="/usr/share/nginx/html" subtitle="Zero Node binaries" badge="80% Smaller" glyph="container" accent="var(--success)" active />
        <TechConnector idPrefix="final-p3" d="M 490 116 L 542 116" label="-p 8081:80" labelX={516} labelY={102} active animatePacket />
        <TechNode x={542} y={78} width={140} height={76} title="Browser / curl" subtitle="/ & /projects 200" badge="Live" glyph="network" accent="var(--brand)" active />
      </svg>
    );
  }

  // Final Complete Architecture for lab-04 (Node.js + MongoDB) connecting Steps 1..11
  return (
    <svg viewBox="0 0 720 305" className="h-auto w-full select-none" role="img" aria-label="Final complete Node.js and MongoDB architecture connecting browser ingress, DNAT, veth bridge, DNS, outbound NAT, and persistent volume">
      <DiagramDefs idPrefix="final-p4" />
      <TechNode x={20} y={16} width={174} height={54} title="Browser / curl" subtitle="http://localhost:3000" glyph="network" accent="var(--brand)" active />
      <TechNode x={516} y={16} width={186} height={54} title="External Internet" subtitle="MASQUERADE NAT" glyph="network" accent="var(--warning)" active />

      <RegionBox x={16} y={96} width={686} height={194} title="Docker Host" subtitle="DNAT + Outbound NAT" borderStyle="dashed" />
      <RegionBox x={34} y={134} width={450} height={138} title="Bridge: mern-net (172.18.0.0/16) · DNS 127.0.0.11" borderStyle="solid" stroke="var(--brand)" />

      <TechNode x={50} y={174} width={164} height={80} title="Container: api" subtitle="eth0 172.18.0.3" badge="-p 3000:3000" glyph="container" accent="var(--brand)" active />
      <TechConnector idPrefix="final-p4" d="M 214 214 L 292 214" label="veth · DNS" labelX={253} labelY={200} active animatePacket />
      <TechNode x={292} y={174} width={174} height={80} title="Container: mongo" subtitle="eth0 172.18.0.2" badge="Private DB" glyph="container" accent="var(--success)" active />

      <TechConnector idPrefix="final-p4" d="M 466 214 L 516 214" variant="bidirectional" label="/data/db" labelX={491} labelY={200} color="var(--success)" active />
      <TechNode x={516} y={174} width={170} height={80} title="mongo-data" subtitle="Host disk volume" badge="Survives rm" glyph="storage" accent="var(--success)" active />

      <TechConnector idPrefix="final-p4" d="M 164 70 L 164 174" label="DNAT" labelX={192} labelY={114} active animatePacket />
      <TechConnector idPrefix="final-p4" d="M 192 174 C 258 118 552 118 608 70" variant="dashed" color="var(--warning)" active />
    </svg>
  );
}
