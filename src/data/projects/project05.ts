import type { GuidedProject } from './types';

export const PROJECT_05: GuidedProject = {
  id: 'lab-05',
  slug: 'mern',
  number: '05',
  title: 'Dockerizing a MERN application',
  level: 'Intermediate',
  summary:
    'Combine React SPA assets, Express API, and MongoDB behind an Nginx reverse proxy with separate edge and air-gapped internal database networks.',
  estimatedMinutes: 24,
  prerequisites: ['Project 03: React SPA', 'Project 04: Node.js + MongoDB'],
  relatedDoc: '/docs/production-docker/dockerized-mern-architecture',
  learningObjectives: [
    'Segment traffic across an edge proxy network and an air-gapped internal database network.',
    'Connect a dual-homed Express API across both bridges using docker network connect.',
    'Serve compiled React static files and proxy /api/ calls through one Nginx port.',
    'Verify subnet isolation and container counts programmatically.',
  ],
  finalConcepts: [
    'Isolating database tiers with --internal bridge networks',
    'Multi-network bridging via docker network connect',
    'Same-origin Nginx routing (/ and /api/) eliminating CORS complexity',
    'Programmatic firewall verification with docker network inspect',
  ],
  steps: [
    {
      id: 'p5-s1',
      title: 'Create isolated edge and internal database networks',
      intro:
        'Putting your public web server and your database onto a single flat network means any compromised proxy container could immediately reach MongoDB. Splitting into two networks fixes that.',
      goal: 'Create `edge_net` for proxy/API routing and `--internal db_net` so MongoDB cannot initiate outbound internet connections.',
      whyItMatters:
        'Network segmentation enforces defense-in-depth: even if Nginx were compromised, it cannot route a single TCP packet toward `db_net`.',
      prerequisites: 'Docker Engine running cleanly locally.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker network create edge_net && docker network create --internal db_net',
      commandBreakdown: [
        { token: 'edge_net', meaning: 'Standard user-defined bridge allowing proxy <-> API communication.' },
        { token: '--internal db_net', meaning: 'Bridge with external default gateway stripped so DB-tier containers cannot dial external servers.' },
      ],
      expectedOutput: `a12c8e90f4b1... (edge_net ID)
d49b120e88a3... (db_net ID)`,
      outputExplanation:
        'Two empty bridges exist cleanly inside Docker. Remember both network IDs vary per run.',
      whatThisDoes:
        'Provisions two separate Linux virtual bridges with independent private subnets. Docker drops all external routing rules on `db_net` because of `--internal`.',
      verifyCommand: 'docker network inspect db_net --format "Internal={{.Internal}}"',
      verifyOutput: 'Internal=true',
      verifyExplanation:
        'Confirms `db_net` strictly enforces internal-only container communication.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Two isolated bridges ready: `edge_net` (routable) and `--internal db_net` (air-gapped).',
        highlightLabel: 'edge_net + db_net',
      },
      commonError: {
        symptom: 'Forgetting `--internal`, leaving database containers free to hit arbitrary internet endpoints',
        fix: 'Delete and recreate `db_net` with `--internal`, then confirm `Internal=true`.',
      },
      keyTakeaways: [
        '`--internal` isolates backend databases from both external internet routing and sibling edge bridges.',
        'Nginx does not need database network membership to serve an app.',
      ],
      nextStepHint: 'Start MongoDB strictly inside `db_net` with a durable named volume.',
      checkpoint: {
        question: 'Can a container sitting strictly on `edge_net` connect directly to MongoDB on `db_net`?',
        options: [
          'Yes, all custom Docker bridges share routes automatically.',
          'No. Separate Docker bridges isolate traffic; only a container attached to both networks can bridge them.',
          'Only if Nginx runs as root.',
        ],
        correctIndex: 1,
        explanation: 'Separate Docker bridges do not cross-route unless a container explicitly joins both.',
      },
    },
    {
      id: 'p5-s2',
      title: 'Boot MongoDB strictly on db_net with persistent storage',
      intro:
        'Launch MongoDB on the private `db_net` backed by a managed volume so database state persists cleanly without exposing port 27017 externally.',
      goal: 'Start `mongo` solely on `db_net` mounted to `mongo_data:/data/db`.',
      whyItMatters:
        'Keeping `mongo` inside `db_net` means only containers intentionally connected to `db_net` can query the database.',
      prerequisites: '`db_net` created cleanly in Step 01.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run -d --name mongo --network db_net -v mongo_data:/data/db mongo:7',
      commandBreakdown: [
        { token: '--network db_net', meaning: 'Attaches MongoDB solely to the isolated internal bridge.' },
        { token: '-v mongo_data:/data/db', meaning: 'Persists collections on a host Docker volume outside the container lifecycle.' },
      ],
      expectedOutput: 'e81f20c9a3b4... (unique mongo container ID)',
      outputExplanation:
        'MongoDB boots silently inside `db_net`. Notice zero `-p` port flags appear.',
      whatThisDoes:
        'Attaches MongoDB to `db_net` (`Internal=true`) with persistent storage `mongo_data`. Not even Nginx on `edge_net` can see or ping `mongo`.',
      verifyCommand: 'docker ps --filter "name=mongo" && docker network inspect db_net --format "Containers={{len .Containers}}"',
      verifyOutput: `NAMES   STATUS
mongo   Up 4 seconds
Containers=1`,
      verifyExplanation:
        'Confirms `mongo` is running and `db_net` currently holds 1 member (`mongo`).',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'MongoDB runs exclusively inside `db_net` backed by persistent `mongo_data`.',
        highlightLabel: 'mongo locked in db_net',
      },
      commonError: {
        symptom: 'Trying to query MongoDB directly from a laptop database GUI without publishing `-p`',
        fix: 'Keep production DB ports unexposed; run maintenance queries cleanly via `docker exec -it mongo mongosh`.',
      },
      keyTakeaways: [
        'Use `docker exec` for local ad-hoc DB shell inspection instead of opening public ports.',
      ],
      nextStepHint: 'Start Express API on `db_net` and attach a second network leg onto `edge_net`.',
    },
    {
      id: 'p5-s3',
      title: 'Launch Express API and bridge it to edge_net',
      intro:
        'How can Nginx talk to Express while Express talks to MongoDB if they live on different networks? We make `api` dual-homed by attaching two virtual Ethernet interfaces.',
      goal: 'Start `api` on `db_net`, then run `docker network connect edge_net api`.',
      whyItMatters:
        '`api` acts as the controlled middle tier: it can validate requests from `edge_net` before querying `mongo` over `db_net`.',
      prerequisites: '`edge_net`, `db_net`, and `mongo` active; `node-api:1.0.0` (or `my-node-api:1.0`) built locally.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name api --network db_net -e MONGO_URI=mongodb://mongo:27017/mern node-api:1.0.0 && docker network connect edge_net api',
      commandBreakdown: [
        { token: '--network db_net', meaning: 'Creates `api` attached first to `db_net` (`eth0`) so it reaches `mongo`.' },
        { token: 'docker network connect edge_net api', meaning: 'Hot-plugs a second virtual Ethernet interface (`eth1`) on `edge_net`.' },
      ],
      expectedOutput: '77c12a98b0e2... (container ID; connect exits cleanly)',
      outputExplanation:
        'The first command outputs `api` container ID; `docker network connect` attaches `edge_net` without restarting the container.',
      whatThisDoes:
        'Gives `api` two isolated network interfaces inside separate subnets: one leg on `db_net` talking to `mongo:27017` and a second leg on `edge_net` accepting proxied traffic from Nginx.',
      verifyCommand: 'docker inspect api --format "{{range $k,$v := .NetworkSettings.Networks}}{{$k}}={{$v.IPAddress}} {{end}}"',
      verifyOutput: 'db_net=172.20.0.3 edge_net=172.19.0.2 (exact IPs vary)',
      verifyExplanation:
        'Proves `api` holds dual IP memberships across both isolated subnets.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Dual-homed `api` bridges `edge_net` and `db_net` safely.',
        highlightLabel: 'api dual-homed',
      },
      commonError: {
        symptom: 'Passing `--network edge_net --network db_net` on one `docker run` command',
        fix: 'In plain Docker CLI, pass one `--network` during `docker run`, then run `docker network connect` for additional networks (or list multiple networks cleanly in Compose).',
      },
      keyTakeaways: [
        'A container can sit on multiple networks simultaneously using `docker network connect`.',
      ],
      nextStepHint: 'Start Nginx on `edge_net` serving React `dist/` and proxying `/api/` calls to `http://api:3000`.',
      checkpoint: {
        question: 'What happens if you pass `--network a --network b` twice to a single `docker run` command?',
        options: [
          'Docker attaches the container to both networks automatically.',
          'Docker CLI applies only one `--network`; attach the second via `docker network connect` or Compose.',
          'Docker creates a third merged network `a_b`.',
        ],
        correctIndex: 1,
        explanation: 'Multi-network container attachment in CLI uses `docker network connect` after starting the container.',
      },
    },
    {
      id: 'p5-s4',
      title: 'Run Nginx reverse proxy on edge_net',
      intro:
        'Nginx acts as our single public door on port 80: requests starting with `/api/` proxy privately across `edge_net` to `api:3000`, while everything else serves our React SPA static bundle.',
      goal: 'Start `proxy` strictly on `edge_net` publishing `-p 80:80` with read-only config and React `dist/` mounted.',
      whyItMatters:
        'Serving frontend UI and `/api/` through one port eliminates CORS errors and exposes only one audited container externally.',
      prerequisites: 'Compiled React `frontend/dist` folder and `nginx.conf` saved locally.',
      whereToRun: 'Your local terminal in the workspace root (Windows CMD users replace `$(pwd)` with `%cd%`; PowerShell replace with `${PWD}`).',
      language: 'bash',
      commandOrCode: `docker run -d --name proxy --network edge_net -p 80:80 \\
  -v "$(pwd)/nginx.conf":/etc/nginx/conf.d/default.conf:ro \\
  -v "$(pwd)/frontend/dist":/usr/share/nginx/html:ro \\
  nginx:alpine`,
      commandBreakdown: [
        { token: '--network edge_net', meaning: 'Attaches `proxy` ONLY to `edge_net` so it reaches `api` by DNS name `api`, never `mongo`.' },
        { token: '-p 80:80', meaning: 'Publishes port 80 publicly on the host.' },
        { token: ':ro', meaning: 'Read-only bind mount so the container process cannot alter host config or static files.' },
      ],
      expectedOutput: '3b12c904e1a8... (unique proxy container ID)',
      outputExplanation:
        'Nginx boots on `edge_net` using `proxy_pass http://api:3000;` inside `nginx.conf`.',
      whatThisDoes:
        'Exposes ONLY port 80 outward, serves React static assets directly from memory/disk, and forwards `/api/` calls over Docker DNS to `api:3000`.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host :80 -> Nginx `proxy` (`edge_net`) -> static React dist/ or `/api/` -> `api:3000`.',
        highlightLabel: 'Single :80 ingress',
      },
      commonError: {
        symptom: 'Nginx returns `502 Bad Gateway` when calling `/api/`',
        fix: 'Verify `nginx.conf` uses `proxy_pass http://api:3000;` (NOT `localhost:3000` inside the Nginx container!).',
      },
      keyTakeaways: [
        'Use `:ro` on host configuration bind mounts for container safety.',
        'A unified reverse proxy gives React + Express a clean single origin.',
      ],
      nextStepHint: 'Verify end-to-end HTTP responses and audit `db_net` membership counts.',
      checkpoint: {
        question: 'Why does `proxy_pass http://api:3000;` work inside Nginx?',
        options: [
          'Because both `proxy` and `api` share custom bridge `edge_net`, so Docker embedded DNS resolves `api`.',
          'Because Express listens on host loopback.',
          'Nginx hardcodes port 3000 globally.',
        ],
        correctIndex: 0,
        explanation: 'Nginx queries Docker DNS (`127.0.0.11`) on `edge_net` for `api`.',
      },
    },
    {
      id: 'p5-s5',
      title: 'Verify end-to-end routing and database isolation',
      intro:
        'Let us test a live HTTP request entering port 80 all the way through Express to MongoDB, then verify programmatically that `db_net` stays locked down.',
      goal: 'Confirm `/api/health` returns JSON HTTP 200 and verify `db_net` holds strictly `api` and `mongo`.',
      whyItMatters:
        'Security architecture only works when verified in code or inspection outputs.',
      prerequisites: 'All three containers (`proxy`, `api`, `mongo`) running.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'curl -s http://localhost/api/health',
      commandBreakdown: [
        { token: 'curl -s http://localhost/api/health', meaning: 'Sends a request to Nginx :80, which forwards `/api/health` -> `api:3000` -> queries `mongo:27017`.' },
      ],
      expectedOutput: '{"status":"ok","db":"connected"}',
      outputExplanation:
        'Confirms full 3-tier request traversal: `Browser -> proxy -> api -> mongo` succeeded seamlessly.',
      whatThisDoes:
        'Validates both HTTP application routing and underlying multi-bridge isolation simultaneously.',
      verifyCommand: 'docker network inspect db_net --format "Internal={{.Internal}} Containers={{len .Containers}}"',
      verifyOutput: 'Internal=true Containers=2',
      verifyExplanation:
        '`Containers=2` proves only `mongo` and dual-homed `api` reside in `db_net` (and never `proxy`). When finished experimenting, run `docker rm -f proxy api mongo && docker network rm edge_net db_net`.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Traffic traverses tiers cleanly while `proxy` stays blocked from `db_net`.',
        highlightLabel: 'Internal=true verified',
      },
      commonError: {
        symptom: 'Container count in `db_net` reports 3 because `proxy` was accidentally attached',
        fix: 'Remove `proxy` immediately via `docker network disconnect db_net proxy`.',
      },
      keyTakeaways: [
        'Three-tier isolation protects databases behind both edge routing and `--internal` network policies.',
        'Always verify production network boundaries with `docker network inspect`.',
      ],
    },
  ],
};
