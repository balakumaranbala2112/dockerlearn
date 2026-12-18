import type { GuidedProject } from './types';

export const PROJECT_05: GuidedProject = {
  id: 'lab-05',
  number: '05',
  title: 'Dockerizing a MERN application',
  level: 'Intermediate',
  summary:
    'Combine React SPA assets, Express API, and MongoDB behind an Nginx reverse proxy with separate edge and air-gapped internal database subnets.',
  estimatedMinutes: 30,
  prerequisites: ['Project 03: React SPA', 'Project 04: Node.js + MongoDB'],
  relatedDoc: '/docs/production-docker/dockerized-mern-architecture',
  steps: [
    {
      id: 'p5-s1',
      title: 'Design the 3-tier network topology',
      goal: 'Map traffic from public Nginx down to Express API and isolate MongoDB on a private network.',
      language: 'text',
      filename: 'architecture overview',
      commandOrCode: 'Internet -> :80 [Nginx proxy] --(edge_net)--> [Express api] --(db_net internal)--> [MongoDB]',
      whatThisDoes:
        'Ensures browsers only hit Nginx on port 80 while the database sits strictly behind two isolated network layers.',
      expectedOutput: '(3-tier architecture mapped)',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Nginx lives only on edge_net; MongoDB lives only on db_net (--internal); Express bridges both.',
        highlightLabel: 'Zero public DB access',
      },
      commonError: {
        symptom: 'Putting Nginx, Express, and MongoDB all on one shared network with open host ports.',
        fix: 'Split public traffic onto `edge_net` and attach MongoDB strictly to `--internal db_net`.',
      },
      checkpoint: {
        question: 'Can a container sitting strictly on `edge_net` connect directly to MongoDB on `db_net`?',
        options: [
          'Yes, all custom Docker bridges share routes automatically.',
          'No. Docker bridge networks isolate traffic; only `api` (connected to both networks) can reach `mongo`.',
          'Only if Nginx runs as root.',
        ],
        correctIndex: 1,
        explanation: 'Separate Docker bridge networks do not route across each other unless a container attaches to both.',
      },
    },
    {
      id: 'p5-s2',
      title: 'Create the edge network for web and API',
      goal: 'Create edge_net linking the Nginx reverse proxy and Express API container.',
      language: 'bash',
      commandOrCode: 'docker network create edge_net',
      whatThisDoes:
        'Creates a standard user-defined bridge network for frontend proxy-to-API routing.',
      expectedOutput: 'a12c8e90f4b1...',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Front-facing bridge network created with embedded DNS between proxy and api.',
        highlightLabel: 'edge_net ready',
      },
      commonError: {
        symptom: 'Misspelling network names across steps (`edge-net` vs `edge_net`).',
        fix: 'Stick consistently to `edge_net` and verify via `docker network ls`.',
      },
      checkpoint: {
        question: 'Why do we put both Nginx and Express behind one reverse proxy instead of exposing port 5000 too?',
        options: [
          'Routing `/api/*` and `/` through one origin avoids CORS headaches and hides raw Node ports.',
          'Express cannot listen on port 5000.',
          'Nginx only works when port 5000 is open.',
        ],
        correctIndex: 0,
        explanation: 'Same-origin routing eliminates cross-origin CORS issues cleanly and shrinks public port exposure.',
      },
    },
    {
      id: 'p5-s3',
      title: 'Create the air-gapped internal database network',
      goal: 'Create db_net with --internal so MongoDB has zero outbound internet routing.',
      language: 'bash',
      commandOrCode: 'docker network create --internal db_net',
      whatThisDoes:
        'Creates a bridge network with external masquerading disabled, preventing database containers from dialing outside servers.',
      expectedOutput: 'd49b120e88a3...',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: '`--internal` drops default gateway external routing for containers solely on db_net.',
        highlightLabel: '--internal db_net',
      },
      commonError: {
        symptom: 'Forgetting `--internal` and leaving database containers able to reach external endpoints.',
        fix: 'Verify `docker network inspect db_net` shows `"Internal": true`.',
      },
      checkpoint: {
        question: 'What does passing `--internal` on `docker network create` enforce?',
        options: [
          'It encrypts traffic with TLS automatically.',
          'Containers attached exclusively to that network cannot send packets outside the Docker host.',
          'It hides the network from `docker network ls`.',
        ],
        correctIndex: 1,
        explanation: '`--internal` blocks external gateway routing while keeping container-to-container bridge traffic active.',
      },
    },
    {
      id: 'p5-s4',
      title: 'Boot MongoDB on db_net with persistent volume',
      goal: 'Launch MongoDB 7 strictly inside db_net backed by named volume mongo_data.',
      language: 'bash',
      commandOrCode: 'docker run -d --name mongo --network db_net -v mongo_data:/data/db mongo:7',
      whatThisDoes:
        'Starts MongoDB on the private `db_net` with durable disk storage and zero public ports.',
      expectedOutput: 'e81f20c9a3b4...',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'MongoDB runs exclusively inside db_net; even Nginx on edge_net cannot ping it.',
        highlightLabel: 'mongo locked in db_net',
      },
      commonError: {
        symptom: 'Trying to `curl` or `mongosh` MongoDB directly from your laptop without publishing a local port.',
        fix: 'In production keep MongoDB internal; run maintenance queries cleanly via `docker exec -it mongo mongosh`.',
      },
      checkpoint: {
        question: 'How do administrators run ad-hoc database queries safely when MongoDB has zero `-p` ports exposed?',
        options: [
          'Using `docker exec -it mongo mongosh` over the local Docker daemon socket.',
          'Passing `--network host` dynamically.',
          'Restarting MongoDB with `--rm`.',
        ],
        correctIndex: 0,
        explanation: '`docker exec` runs inside the container namespace directly without exposing database sockets publicly.',
      },
    },
    {
      id: 'p5-s5',
      title: 'Launch Express API on db_net and bridge it to edge_net',
      goal: 'Start the API container on db_net, then attach a second interface on edge_net.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name api --network db_net -e MONGO_URI=mongodb://mongo:27017/mern node-api:1.0.0 && docker network connect edge_net api',
      whatThisDoes:
        'Gives `api` dual network citizenship: one veth leg on `db_net` to query `mongo`, and a second veth leg on `edge_net` to accept traffic from Nginx.',
      expectedOutput: '77c12a98b0e2...',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Express `api` sits at the boundary bridging edge_net and internal db_net safely.',
        highlightLabel: 'api dual-homed',
      },
      commonError: {
        symptom: 'Passing `--network edge_net --network db_net` on `docker run` (Docker CLI only applies the last `--network` flag!).',
        fix: 'Create the container on one network first, then run `docker network connect` for the second (or use Compose `networks:`).',
      },
      checkpoint: {
        question: 'What happens if you pass `--network a --network b` twice to a single `docker run` command?',
        options: [
          'Docker attaches the container to both networks automatically.',
          'Older/standard `docker run` connects only one network; attach the second cleanly with `docker network connect` or Compose.',
          'Docker creates a third merged network `a_b`.',
        ],
        correctIndex: 1,
        explanation: 'Multi-network container wiring in CLI requires `docker network connect` after run, whereas Compose wires lists natively.',
      },
    },
    {
      id: 'p5-s6',
      title: 'Write the unified Nginx reverse proxy config',
      goal: 'Configure Nginx to serve React static assets on / and proxy /api/ calls to Express.',
      language: 'nginx',
      filename: 'nginx.conf',
      commandOrCode: `server {
  listen 80;

  location /api/ {
    proxy_pass http://api:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }

  location / {
    root /usr/share/nginx/html;
    try_files $uri $uri/ /index.html;
  }
}`,
      whatThisDoes:
        'Routes API endpoints cleanly over `edge_net` to hostname `api` (`http://api:3000`) while serving static React HTML/JS bundles everywhere else.',
      expectedOutput: '(unified proxy nginx.conf written)',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Single port 80 ingress splits cleanly inside Nginx between `/api/` and React SPA files.',
        highlightLabel: '/api/ -> api:3000',
      },
      commonError: {
        symptom: 'Proxy returns `502 Bad Gateway` when `proxy_pass` points to `http://localhost:3000`.',
        fix: 'Inside the `proxy` container, `localhost` is Nginx itself! Always point `proxy_pass` at service DNS `http://api:3000`.',
      },
      checkpoint: {
        question: 'Why does `proxy_pass http://api:3000;` work inside Nginx?',
        options: [
          'Because both `proxy` and `api` sit on `edge_net`, so Docker embedded DNS resolves `api`.',
          'Because Express listens on host loopback.',
          'Nginx hardcodes port 3000 globally.',
        ],
        correctIndex: 0,
        explanation: 'Nginx queries Docker DNS for `api` on `edge_net` and forwards HTTP requests over the virtual bridge.',
      },
    },
    {
      id: 'p5-s7',
      title: 'Start Nginx proxy strictly on edge_net',
      goal: 'Launch the public proxy container publishing port 80 with read-only config and compiled React dist/ assets.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name proxy --network edge_net -p 80:80 -v "$(pwd)/nginx.conf":/etc/nginx/conf.d/default.conf:ro -v "$(pwd)/frontend/dist":/usr/share/nginx/html:ro nginx:alpine',
      whatThisDoes:
        'Exposes ONLY Nginx on port 80, attaches it solely to `edge_net`, and mounts both read-only `nginx.conf` and your compiled React `frontend/dist` static bundle (from `npm run build`) into `/usr/share/nginx/html`.',
      expectedOutput: '3b12c904e1a8...',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Public ingress stops at proxy:80 serving React dist/ directly; database subnet stays completely unreachable from Nginx.',
        highlightLabel: 'proxy on edge_net :80',
      },
      commonError: {
        symptom: 'Nginx serves "Welcome to nginx!" or 404 for routes because only nginx.conf was mounted without the React build folder.',
        fix: 'Run `npm run build` in `frontend/` and mount `$(pwd)/frontend/dist:/usr/share/nginx/html:ro` (or bake `COPY --from=builder /app/dist /usr/share/nginx/html` into a multi-stage Dockerfile).',
      },
      checkpoint: {
        question: 'Why mount `nginx.conf` with the `:ro` suffix?',
        options: [
          'To mark it read-only so a bug inside the Nginx container cannot modify your host config file.',
          'Because `:ro` speeds up static file downloads.',
          'Nginx refuses writable configs.',
        ],
        correctIndex: 0,
        explanation: '`:ro` enforces read-only host bind protection inside the container.',
      },
    },
    {
      id: 'p5-s8',
      title: 'Test full ingress routing from host',
      goal: 'Verify both frontend SPA assets and /api/ proxy responses return 200 through port 80.',
      language: 'bash',
      commandOrCode: 'curl -s http://localhost/api/health && echo "" && curl -I -s http://localhost/ | head -n 1',
      whatThisDoes:
        'Sends an API health request and a root SPA request through the unified Nginx entrypoint on port 80.',
      expectedOutput: '{"status":"ok","db":"connected"}\nHTTP/1.1 200 OK',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host :80 -> proxy (Nginx) -> either static HTML or Express API -> MongoDB.',
        highlightLabel: 'Full stack verified',
      },
      commonError: {
        symptom: 'API works directly but returns `404` through Nginx because `proxy_pass` has a trailing slash mismatch.',
        fix: 'Notice `proxy_pass http://api:3000;` (no trailing `/`) preserves `/api/...` cleanly while `http://api:3000/` strips `/api/`.',
      },
      checkpoint: {
        question: 'What difference does a trailing `/` on `proxy_pass http://api:3000/;` make for `/api/users`?',
        options: [
          'Adding a trailing slash strips `/api/` and forwards `/users`; omitting it preserves `/api/users`.',
          'No difference at all.',
          'Adding a trailing slash switches Nginx to HTTPS.',
        ],
        correctIndex: 0,
        explanation: 'Nginx URI normalization strips the matched location prefix whenever `proxy_pass` specifies a path URI like `/`.',
      },
    },
    {
      id: 'p5-s9',
      title: 'Confirm database subnet isolation',
      goal: 'Prove that proxy cannot reach mongo and mongo cannot reach external internet.',
      language: 'bash',
      commandOrCode: 'docker network inspect db_net --format "Internal={{.Internal}} Containers={{len .Containers}}"',
      whatThisDoes:
        'Verifies programmatically that `db_net` has `Internal=true` and strictly holds `mongo` and `api` (NOT `proxy`).',
      expectedOutput: 'Internal=true Containers=2',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Strict network boundary check passes: only `api` and `mongo` inhabit `db_net`.',
        highlightLabel: 'Internal=true verified',
      },
      commonError: {
        symptom: 'Container count is 3 because someone attached `proxy` to `db_net`.',
        fix: 'Detach `proxy` immediately via `docker network disconnect db_net proxy`.',
      },
      checkpoint: {
        question: 'Which container count inside `db_net` confirms proper 3-tier isolation for Nginx + Express + MongoDB?',
        options: [
          '1 (only proxy)',
          '2 (only mongo and api)',
          '3 (proxy, api, and mongo)',
        ],
        correctIndex: 1,
        explanation: 'Only `mongo` and the dual-homed `api` belong on `db_net`.',
      },
    },
    {
      id: 'p5-s10',
      title: 'Clean up the manual multi-container stack',
      goal: 'Remove temporary containers and prepare to automate this entire stack with Docker Compose.',
      language: 'bash',
      commandOrCode: 'docker rm -f proxy api mongo && docker network rm edge_net db_net',
      whatThisDoes:
        'Cleans up all three manually launched containers and both custom bridges while leaving persistent `mongo_data` safely intact.',
      expectedOutput: 'proxy\napi\nmongo\nedge_net\ndb_net',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Manual setup torn down cleanly so Project 06 replaces these 5+ commands with one `compose.yaml`.',
        treeLines: ['Containers & bridges removed', 'mongo_data volume still preserved cleanly'],
      },
      commonError: {
        symptom: 'Forgetting to inspect which named volumes stay behind after deleting containers.',
        fix: 'Run `docker volume ls` to verify `mongo_data` remains safely tracked.',
      },
      checkpoint: {
        question: 'What pain point did running 6+ ordered `docker network` and `docker run` commands just demonstrate?',
        options: [
          'Manual imperative commands are easy to mistype or wire out of order, which is why Docker Compose exists.',
          'Docker containers cannot talk over more than one network.',
          'Nginx only works inside Kubernetes.',
        ],
        correctIndex: 0,
        explanation: 'Compose turns multi-step network/volume/container orchestration into one declarative file.',
      },
    },
  ],
};
