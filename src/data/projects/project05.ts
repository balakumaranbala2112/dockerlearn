import type { GuidedProject } from './types';

export const PROJECT_05: GuidedProject = {
  id: 'lab-05',
  slug: 'mern',
  number: '05',
  title: 'Dockerizing a MERN application',
  level: 'Intermediate',
  summary:
    'Combine React SPA assets, Express API, and MongoDB behind an Nginx reverse proxy with separate edge and air-gapped internal database subnets.',
  estimatedMinutes: 22,
  prerequisites: ['Project 03: React SPA', 'Project 04: Node.js + MongoDB'],
  relatedDoc: '/docs/production-docker/dockerized-mern-architecture',
  finalConcepts: [
    'Segmenting edge traffic from air-gapped --internal database networks',
    'Dual-homed API wiring across two isolated bridges via docker network connect',
    'Unified Nginx port 80 reverse proxy serving static React dist/ and /api/',
    'Validating database subnet container isolation programmatically',
  ],
  learningObjectives: [
    'Segment traffic across an edge proxy network and an air-gapped internal database network',
    'Connect a dual-homed Express API across both bridges using docker network connect',
    'Serve compiled React static files and proxy /api/ calls through one Nginx port',
    'Verify subnet isolation and container counts programmatically',
  ],
  steps: [
    {
      id: 'p5-s1',
      title: 'Create the edge and internal database networks',
      goal: 'Create edge_net for web routing and --internal db_net so MongoDB has zero outbound internet gateway.',
      language: 'bash',
      commandOrCode: 'docker network create edge_net && docker network create --internal db_net',
      whatThisDoes:
        'Creates two separate user-defined bridge networks. `--internal` drops external default routing on `db_net`, ensuring the database never talks to outside servers or accepts direct traffic from Nginx.',
      expectedOutput: 'a12c8e90f4b1...\nd49b120e88a3...',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Two isolated bridges exist inside Docker Host: `edge_net` (routable) and `--internal db_net` (air-gapped).',
        highlightLabel: 'edge_net + internal db_net',
      },
      commonError: {
        symptom: 'Forgetting `--internal` on `db_net`, leaving database containers able to dial external endpoints.',
        fix: 'Verify `docker network inspect db_net` shows `"Internal": true`.',
      },
      checkpoint: {
        question: 'Can a container sitting strictly on `edge_net` connect directly to MongoDB on `db_net`?',
        options: [
          'Yes, all custom Docker bridges share routes automatically.',
          'No. Separate Docker bridges isolate traffic; only a container attached to both networks can bridge them.',
          'Only if Nginx runs as root.',
        ],
        correctIndex: 1,
        explanation: 'Separate Docker bridge networks isolate subnets unless a container attaches to both.',
      },
    },
    {
      id: 'p5-s2',
      title: 'Boot MongoDB strictly on db_net with persistent volume',
      goal: 'Launch MongoDB 7 inside the internal db_net backed by named volume mongo_data.',
      language: 'bash',
      commandOrCode: 'docker run -d --name mongo --network db_net -v mongo_data:/data/db mongo:7',
      whatThisDoes:
        'Starts MongoDB on the private `db_net` with durable disk storage and zero published `-p` host ports.',
      expectedOutput: 'e81f20c9a3b4...',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'MongoDB runs exclusively inside `db_net` with durable `mongo_data:/data/db` storage.',
        highlightLabel: 'mongo locked in db_net',
      },
      commonError: {
        symptom: 'Trying to connect from host GUI without publishing a port.',
        fix: 'Keep production DB ports unexposed and inspect ad-hoc queries safely via `docker exec -it mongo mongosh`.',
      },
    },
    {
      id: 'p5-s3',
      title: 'Launch Express API and bridge it to edge_net',
      goal: 'Start the API on db_net, then attach a second interface on edge_net.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name api --network db_net -e MONGO_URI=mongodb://mongo:27017/mern node-api:1.0.0 && docker network connect edge_net api',
      whatThisDoes:
        'Gives `api` dual network citizenship: one virtual Ethernet leg inside `db_net` to query `mongo`, and a second leg inside `edge_net` to receive forwarded HTTP calls from Nginx.',
      expectedOutput: '77c12a98b0e2...',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Express `api` sits at the boundary with two veth interfaces: one on `edge_net`, one on `db_net`.',
        highlightLabel: 'api dual-homed',
      },
      commonError: {
        symptom: 'Passing `--network edge_net --network db_net` on `docker run` (Docker CLI applies only the last flag).',
        fix: 'Start on one network first, then run `docker network connect <second_net> <container>` (or use Compose `networks:`).',
      },
      checkpoint: {
        question: 'What happens if you pass `--network a --network b` twice to a single `docker run` command?',
        options: [
          'Docker attaches the container to both networks automatically.',
          'Docker connects only one network; attach the second with `docker network connect` or Compose.',
          'Docker creates a third merged network `a_b`.',
        ],
        correctIndex: 1,
        explanation: 'Multi-network wiring in plain CLI requires `docker network connect` after starting the container.',
      },
    },
    {
      id: 'p5-s4',
      title: 'Run Nginx proxy on edge_net with React SPA and /api/ proxy',
      goal: 'Configure Nginx to serve React dist/ on / and proxy /api/ calls over edge_net to http://api:3000.',
      language: 'bash',
      filename: 'nginx.conf + docker run',
      commandOrCode: `# nginx.conf routes:
# location /api/ -> proxy_pass http://api:3000;
# location /     -> root /usr/share/nginx/html; try_files $uri $uri/ /index.html;

docker run -d --name proxy --network edge_net -p 80:80 \\
  -v "$(pwd)/nginx.conf":/etc/nginx/conf.d/default.conf:ro \\
  -v "$(pwd)/frontend/dist":/usr/share/nginx/html:ro \\
  nginx:alpine`,
      whatThisDoes:
        'Exposes ONLY Nginx publicly on port 80, attaches it solely to `edge_net`, serves compiled React static files cleanly, and resolves `api` through Docker embedded DNS.',
      expectedOutput: '3b12c904e1a8...',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host :80 -> Nginx `proxy` on `edge_net` -> serves React dist/ or forwards `/api/` to `api:3000` -> `mongo:27017`.',
        highlightLabel: 'Single :80 ingress',
      },
      commonError: {
        symptom: 'Nginx returns `502 Bad Gateway` when `proxy_pass` points to `http://localhost:3000`, or adds a trailing `/` mismatch.',
        fix: 'Point `proxy_pass` to service DNS `http://api:3000` (without trailing `/` if keeping `/api/` prefix).',
      },
      checkpoint: {
        question: 'Why does `proxy_pass http://api:3000;` work inside Nginx?',
        options: [
          'Because both `proxy` and `api` share custom bridge `edge_net`, so Docker embedded DNS resolves `api`.',
          'Because Express listens on host loopback.',
          'Nginx hardcodes port 3000 globally.',
        ],
        correctIndex: 0,
        explanation: 'Nginx queries Docker DNS on `edge_net` for `api` and forwards HTTP requests over the virtual bridge.',
      },
    },
    {
      id: 'p5-s5',
      title: 'Verify end-to-end routing and confirm database subnet isolation',
      goal: 'Test live port 80 HTTP responses and verify that db_net holds only api and mongo.',
      language: 'bash',
      commandOrCode: 'curl -s http://localhost/api/health',
      whatThisDoes:
        'Sends HTTP traffic through Nginx `:80 -> api:3000 -> mongo:27017` while proving programmatically that `--internal db_net` contains strictly 2 containers (`api` and `mongo`).',
      expectedOutput: '{"status":"ok","db":"connected"}',
      verifyCommand: 'docker network inspect db_net --format "Internal={{.Internal}} Containers={{len .Containers}}"',
      verifyOutput: 'Internal=true Containers=2',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Traffic flows cleanly down the tiers while `proxy` stays blocked from `db_net`.',
        highlightLabel: 'Internal=true verified',
      },
      commonError: {
        symptom: 'Container count in `db_net` reports 3 because `proxy` was accidentally attached.',
        fix: 'Detach `proxy` via `docker network disconnect db_net proxy`.',
      },
    },
  ],
};
