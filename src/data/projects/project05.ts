import type { GuidedProject } from './types';

export const PROJECT_05: GuidedProject = {
  id: 'lab-05',
  slug: 'mern',
  number: '05',
  title: 'Dockerizing a MERN application',
  level: 'Intermediate',
  summary:
    'Build and run a complete multi-tier MERN stack with an Nginx reverse proxy, dual-homed Express API, and MongoDB separated across an edge network and an air-gapped internal database network.',
  outcomeSummary:
    'You will ship a working frontend, Express API, and MongoDB stack behind one port (:8080) where only the API bridges edge_net and internal db_net, then verify isolation and clean up.',
  estimatedMinutes: 30,
  prerequisites: ['Project 03: React SPA', 'Project 04: Node.js + MongoDB'],
  relatedDoc: '/docs/production-docker/dockerized-mern-architecture',
  learningObjectives: [
    'Segment traffic across an edge proxy network (`edge_net`) and an air-gapped internal database network (`db_net`).',
    'Connect a dual-homed Express API across both bridges using `docker network connect`.',
    'Serve frontend SPA assets and proxy `/api/` requests to `http://api:3000/` through a single Nginx ingress port.',
    'Prove subnet isolation and unreachable DB checks programmatically with `docker network inspect` and `docker exec`.',
  ],
  finalConcepts: [
    'Isolating database tiers with `--internal` bridge networks',
    'Multi-network bridging via `docker network connect`',
    'Same-origin Nginx routing (`/` and `/api/`) eliminating CORS complexity',
    'Programmatic firewall verification with `docker network inspect`',
  ],
  steps: [
    {
      id: 'p5-s1',
      title: 'Create the workspace and Express API files',
      intro:
        'A three-tier MERN app separates static frontend files, backend API logic, and database storage. Start by creating the project folder and writing a complete Express + MongoDB API.',
      goal: 'Create `mern-lab/api/` containing complete `package.json`, `server.js`, and `Dockerfile` files.',
      whyItMatters:
        'Keeping the API in its own directory with its own `Dockerfile` lets it build and scale independently from Nginx and MongoDB.',
      prerequisites: 'Docker Engine running locally and a terminal open.',
      whereToRun: 'Your local terminal in a parent folder where you store learning projects.',
      beforeYouStart: [
        'Confirm Docker Desktop or Docker Engine is running (`docker info`).',
        'Pick a clean working directory such as `~/projects` or `C:\\dev`.',
      ],
      language: 'bash',
      commandOrCode: 'mkdir -p mern-lab/api mern-lab/frontend && cd mern-lab',
      files: [
        {
          path: 'api/package.json',
          language: 'json',
          content: `{
  "name": "mern-api",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.21.2",
    "mongodb": "^6.12.0"
  }
}`,
          explanation: [
            { lines: 'type: "module"', note: 'Enables standard ES module `import` syntax in Node.js 22.' },
            { lines: 'dependencies', note: 'Installs Express for HTTP routing and the official MongoDB driver.' },
          ],
        },
        {
          path: 'api/server.js',
          language: 'javascript',
          content: `import express from 'express';
import { MongoClient } from 'mongodb';

const app = express();
const port = Number(process.env.PORT || 3000);
const mongoUri = process.env.MONGO_URI || 'mongodb://mongo:27017/mern';

app.use(express.json());

let db;
const client = new MongoClient(mongoUri);

async function connectDb() {
  await client.connect();
  db = client.db();
  console.log('Connected to MongoDB');
}

app.get('/health', async (_req, res) => {
  try {
    await db.command({ ping: 1 });
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', message: err.message });
  }
});

app.get('/items', async (_req, res) => {
  try {
    const items = await db.collection('items').find({}).sort({ createdAt: -1 }).toArray();
    res.json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/items', async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }
    const doc = { name, createdAt: new Date().toISOString() };
    const result = await db.collection('items').insertOne(doc);
    res.status(201).json({ id: result.insertedId, ...doc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

connectDb()
  .then(() => {
    const server = app.listen(port, '0.0.0.0', () => {
      console.log(\`API listening on :\${port}\`);
    });
    const shutdown = async () => {
      await client.close();
      server.close(() => process.exit(0));
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err);
    process.exit(1);
  });`,
          explanation: [
            { lines: 'MONGO_URI', note: 'Reads the connection string from the environment, defaulting to Docker DNS hostname `mongo`.' },
            { lines: '/health & /items', note: 'Exposes readiness health checks plus GET/POST endpoints backed by MongoDB.' },
            { lines: '0.0.0.0', note: 'Binds on all container interfaces so Nginx on `edge_net` can reach port 3000.' },
          ],
        },
        {
          path: 'api/Dockerfile',
          language: 'dockerfile',
          content: `FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]`,
          explanation: [
            { lines: 'COPY package.json', note: 'Installs production npm packages before copying `server.js` to protect the layer cache.' },
            { lines: 'USER node', note: 'Drops root privileges so the API runs as unprivileged UID 1000.' },
          ],
        },
      ],
      commands: [
        {
          label: 'Create mern-lab folders and enter workspace',
          command: 'mkdir -p mern-lab/api mern-lab/frontend && cd mern-lab',
          windowsCommand: 'New-Item -ItemType Directory -Force -Path mern-lab\\api, mern-lab\\frontend | Out-Null; Set-Location mern-lab',
          explanation: 'Creates the `api` and `frontend` folders side by side and moves into `mern-lab`.',
          expectedOutput: '(Prompt changes into mern-lab)',
          outputAnnotations: [
            { match: 'mern-lab', note: 'Now holds empty `api/` and `frontend/` subdirectories ready for your files.' },
          ],
        },
        {
          label: 'Confirm API files are in place',
          command: 'ls -la api',
          windowsCommand: 'Get-ChildItem api',
          explanation: 'Verify `package.json`, `server.js`, and `Dockerfile` exist inside `mern-lab/api`.',
          expectedOutput: `Dockerfile
package.json
server.js`,
        },
      ],
      commandBreakdown: [
        { token: 'mkdir -p mern-lab/api mern-lab/frontend', meaning: 'Creates both tier directories cleanly in one command.' },
        { token: 'npm install --omit=dev', meaning: 'Installs runtime dependencies without needing a pre-generated lockfile.' },
      ],
      expectedOutput: `Dockerfile
package.json
server.js`,
      outputExplanation: 'All three API files are saved inside `mern-lab/api/`.',
      whatThisDoes:
        'Prepares the complete Express + MongoDB API source code and Dockerfile that will act as our dual-homed middle tier.',
      verifyCommand: 'ls -1 api',
      verifyOutput: `Dockerfile
package.json
server.js`,
      verifyExplanation: 'Confirms all three required API files exist with exact names.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Workspace initialized with `api/package.json`, `api/server.js`, and `api/Dockerfile`.',
        highlightLabel: 'API tier files',
      },
      doneWhen: [
        '`mern-lab/api/package.json` is saved.',
        '`mern-lab/api/server.js` is saved.',
        '`mern-lab/api/Dockerfile` is saved.',
      ],
      troubleshooting: [
        {
          symptom: 'Node fails later with `Cannot find module express`',
          cause: '`api/package.json` was saved empty or in `mern-lab/` instead of `mern-lab/api/`.',
          fix: 'Verify `package.json` sits directly inside `mern-lab/api/` before running `docker build`.',
        },
      ],
      keyTakeaways: [
        'Binding Express to `0.0.0.0` (not `127.0.0.1`) is mandatory so sibling containers can reach it.',
        'Running `USER node` keeps the API process unprivileged.',
      ],
      nextStepHint: 'Create the frontend SPA page, Nginx reverse-proxy configuration, and frontend Dockerfile.',
    },
    {
      id: 'p5-s2',
      title: 'Create the frontend SPA, Nginx config, and Dockerfile',
      intro:
        'Instead of exposing Express directly to browsers and battling CORS headers, Nginx serves the static HTML/JS bundle at `/` and proxies every `/api/` request to `http://api:3000/` over Docker DNS.',
      goal: 'Create `frontend/package.json`, `frontend/index.html`, `frontend/nginx.conf`, and `frontend/Dockerfile`.',
      whyItMatters:
        'A single public origin (`http://localhost:8080`) handles both UI assets and API traffic seamlessly.',
      prerequisites: 'Step 01 completed inside `mern-lab/`.',
      whereToRun: 'Save these four files inside `mern-lab/frontend/`.',
      language: 'nginx',
      filename: 'frontend/nginx.conf',
      commandOrCode: `server {
  listen 80;
  server_name _;

  root /usr/share/nginx/html;
  index index.html;

  location /api/ {
    proxy_pass http://api:3000/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }

  location / {
    try_files $uri $uri/ /index.html;
  }
}`,
      files: [
        {
          path: 'frontend/package.json',
          language: 'json',
          content: `{
  "name": "mern-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "mkdir -p dist && cp index.html dist/index.html"
  }
}`,
          explanation: [
            { lines: 'build script', note: 'Produces a clean `dist/` output folder offline with zero heavy bundler wait times.' },
          ],
        },
        {
          path: 'frontend/index.html',
          language: 'text',
          content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MERN Docker Lab</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 620px; margin: 2.5rem auto; padding: 0 1rem; }
    form { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
    input { flex: 1; padding: 0.5rem; }
    button { padding: 0.5rem 1rem; cursor: pointer; }
    li { padding: 0.35rem 0; border-bottom: 1px solid #e5e7eb; }
  </style>
</head>
<body>
  <h1>MERN Items (Same-Origin /api/)</h1>
  <p id="status">Checking API...</p>
  <form id="item-form">
    <input id="item-input" placeholder="Add an item..." required />
    <button type="submit">Add</button>
  </form>
  <ul id="items"></ul>
  <script>
    async function refresh() {
      const health = await fetch('/api/health').then((r) => r.json());
      document.getElementById('status').textContent = 'API: ' + health.status + ' | DB: ' + health.db;
      const data = await fetch('/api/items').then((r) => r.json());
      const ul = document.getElementById('items');
      ul.innerHTML = '';
      for (const item of data.items) {
        const li = document.createElement('li');
        li.textContent = item.name;
        ul.appendChild(li);
      }
    }
    document.getElementById('item-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('item-input');
      await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: input.value }),
      });
      input.value = '';
      refresh();
    });
    refresh().catch((err) => {
      document.getElementById('status').textContent = 'Error: ' + err.message;
    });
  </script>
</body>
</html>`,
          explanation: [
            { lines: "fetch('/api/items')", note: 'Uses a relative same-origin path so Nginx routes calls cleanly without CORS.' },
          ],
        },
        {
          path: 'frontend/nginx.conf',
          language: 'nginx',
          content: `server {
  listen 80;
  server_name _;

  root /usr/share/nginx/html;
  index index.html;

  location /api/ {
    proxy_pass http://api:3000/;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }

  location / {
    try_files $uri $uri/ /index.html;
  }
}`,
          explanation: [
            { lines: 'proxy_pass http://api:3000/;', note: 'Trailing slash strips `/api/` so `/api/items` arrives at Express as `/items`.' },
            { lines: 'try_files', note: 'Serves SPA `index.html` fallback for client-side routes.' },
          ],
        },
        {
          path: 'frontend/Dockerfile',
          language: 'dockerfile',
          content: `FROM node:22-alpine AS build
WORKDIR /app
COPY package.json index.html ./
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80`,
          explanation: [
            { lines: 'AS build', note: 'Builds static files inside Node, keeping Node out of the final Nginx runtime.' },
            { lines: 'COPY nginx.conf', note: 'Replaces default Nginx config with our `/api/` reverse-proxy rules.' },
          ],
        },
      ],
      commands: [
        {
          label: 'Verify all four frontend files exist',
          command: 'ls -1 frontend',
          windowsCommand: 'Get-ChildItem -Name frontend',
          explanation: 'Checks that `Dockerfile`, `index.html`, `nginx.conf`, and `package.json` exist inside `frontend/`.',
          expectedOutput: `Dockerfile
index.html
nginx.conf
package.json`,
        },
      ],
      commandBreakdown: [
        { token: 'proxy_pass http://api:3000/;', meaning: 'Forwards `/api/*` requests to Docker service `api` port 3000.' },
        { token: 'try_files $uri $uri/ /index.html;', meaning: 'Falls back to `index.html` for SPA routes.' },
      ],
      expectedOutput: `Dockerfile
index.html
nginx.conf
package.json`,
      outputExplanation: 'Both `api/` and `frontend/` directories now hold complete runnable code and Dockerfiles.',
      whatThisDoes:
        'Creates the static web UI and Nginx reverse-proxy configuration needed to hide backend services behind port 80.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Frontend files saved: `package.json`, `index.html`, `nginx.conf`, and multi-stage `Dockerfile`.',
        highlightLabel: 'Frontend + Proxy',
      },
      doneWhen: [
        'All four files exist inside `mern-lab/frontend/`.',
        '`frontend/nginx.conf` has `proxy_pass http://api:3000/;`.',
      ],
      keyTakeaways: [
        'Trailing `/` on `proxy_pass http://api:3000/;` strips the `/api/` prefix automatically.',
        'Using relative `/api/...` paths in frontend JavaScript removes CORS configuration completely.',
      ],
      nextStepHint: 'Build both `mern-api:1.0` and `mern-web:1.0` local images.',
    },
    {
      id: 'p5-s3',
      title: 'Build the API and Nginx frontend Docker images',
      intro:
        'Now compile both custom Dockerfiles into tagged local images before wiring up the segmented networks.',
      goal: 'Build `mern-api:1.0` from `./api` and `mern-web:1.0` from `./frontend`.',
      whyItMatters:
        'Building both images ahead of launching containers separates build errors from runtime networking issues.',
      prerequisites: 'All files from Steps 01 and 02 saved inside `mern-lab/`.',
      whereToRun: 'Your terminal inside `mern-lab/`.',
      language: 'bash',
      commandOrCode: 'docker build -t mern-api:1.0 ./api && docker build -t mern-web:1.0 ./frontend',
      commands: [
        {
          label: 'Build the Express API image',
          command: 'docker build -t mern-api:1.0 ./api',
          explanation: 'Installs Express and MongoDB driver inside `node:22-alpine` and tags the result `mern-api:1.0`.',
          expectedOutput: `=> [2/4] WORKDIR /app
=> [3/4] RUN npm install --omit=dev
=> exporting to image mern-api:1.0`,
          variesNote: 'BuildKit step timings and layer hashes vary per machine.',
        },
        {
          label: 'Build the Nginx frontend image',
          command: 'docker build -t mern-web:1.0 ./frontend',
          explanation: 'Compiles `dist/` in Stage 1 and packages `nginx.conf` + `index.html` into `nginx:1.27-alpine`.',
          expectedOutput: `=> [build 3/3] RUN npm run build
=> [stage-1 3/3] COPY --from=build /app/dist /usr/share/nginx/html
=> exporting to image mern-web:1.0`,
        },
        {
          label: 'List built images',
          command: 'docker images "mern-*"',
          explanation: 'Verifies both local images exist before creating networks.',
          expectedOutput: `REPOSITORY   TAG   IMAGE ID       CREATED          SIZE
mern-api     1.0   a1b2c3d4e5f6   5 seconds ago    156MB
mern-web     1.0   f6e5d4c3b2a1   2 seconds ago    48MB`,
          variesNote: 'Exact `IMAGE ID` and `SIZE` values vary by architecture and base patch version.',
        },
      ],
      commandBreakdown: [
        { token: '-t mern-api:1.0 ./api', meaning: 'Builds the `./api` context into tagged image `mern-api:1.0`.' },
        { token: '-t mern-web:1.0 ./frontend', meaning: 'Builds the `./frontend` multi-stage context into `mern-web:1.0`.' },
      ],
      expectedOutput: `mern-api     1.0   ...
mern-web     1.0   ...`,
      outputExplanation: 'Both `mern-api:1.0` and `mern-web:1.0` are cached locally.',
      whatThisDoes:
        'Packages both custom application tiers into immutable OCI images ready to attach to separate Docker networks.',
      verifyCommand: 'docker images "mern-*" --format "{{.Repository}}:{{.Tag}} {{.Size}}"',
      verifyOutput: `mern-api:1.0 156MB
mern-web:1.0 48MB`,
      verifyExplanation: 'Confirms both custom tags exist in your local Docker image store.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Two local images built cleanly: `mern-api:1.0` and `mern-web:1.0`.',
        highlightLabel: '2 Images Built',
      },
      doneWhen: [
        '`mern-api:1.0` appears in `docker images`.',
        '`mern-web:1.0` appears in `docker images`.',
      ],
      troubleshooting: [
        {
          symptom: 'ERROR: failed to solve: failed to read dockerfile',
          cause: 'Command was run outside `mern-lab/` where `./api` does not exist.',
          fix: 'Run `cd mern-lab` (or `Set-Location mern-lab` in PowerShell) before running `docker build`.',
        },
      ],
      keyTakeaways: [
        'Multi-stage `mern-web:1.0` drops the Node builder completely (~48 MB final Nginx image).',
      ],
      nextStepHint: 'Create the two isolated bridge networks: `edge_net` and `--internal db_net`.',
    },
    {
      id: 'p5-s4',
      title: 'Create isolated edge_net and internal db_net bridges',
      intro:
        'Putting your public web server and your database onto a single flat network means any compromised proxy container could reach MongoDB directly. Splitting into two networks fixes that.',
      goal: 'Create `edge_net` for proxy/API routing and `--internal db_net` so MongoDB has zero external routing.',
      whyItMatters:
        'Network segmentation enforces defense-in-depth: even if Nginx were compromised, it cannot route a single TCP packet into `db_net`.',
      prerequisites: 'Docker Engine running locally.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker network create edge_net && docker network create --internal db_net',
      commands: [
        {
          label: 'Create edge_net and --internal db_net',
          command: 'docker network create edge_net && docker network create --internal db_net',
          windowsCommand: 'docker network create edge_net; docker network create --internal db_net',
          explanation: 'Provisions two isolated Linux bridges: `edge_net` (normal bridge) and `db_net` (internal-only bridge).',
          expectedOutput: `a12c8e90f4b1...
d49b120e88a3...`,
          outputAnnotations: [
            { match: 'a12c8e90f4b1...', note: 'Unique Docker network ID for `edge_net`.' },
            { match: 'd49b120e88a3...', note: 'Unique Docker network ID for air-gapped `db_net`.' },
          ],
          variesNote: 'Generated 64-character network IDs differ on every run.',
        },
        {
          label: 'Verify db_net has Internal=true',
          command: 'docker network inspect db_net --format "Internal={{.Internal}}"',
          explanation: 'Confirms Docker disabled external default gateway routing on `db_net`.',
          expectedOutput: 'Internal=true',
        },
      ],
      commandBreakdown: [
        { token: 'edge_net', meaning: 'User-defined bridge for `nginx` <-> `api` traffic.' },
        { token: '--internal db_net', meaning: 'Bridge with no external gateway so DB containers cannot dial the public internet.' },
      ],
      expectedOutput: 'Internal=true',
      outputExplanation: 'Both bridges exist and `db_net` strictly enforces internal-only communication.',
      whatThisDoes:
        'Creates two virtual switches with distinct private subnets and embedded DNS resolvers (`127.0.0.11`).',
      verifyCommand: 'docker network inspect db_net --format "Internal={{.Internal}}"',
      verifyOutput: 'Internal=true',
      verifyExplanation: 'Proves `db_net` is marked internal-only by the Docker daemon.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Two isolated bridges ready: `edge_net` (routable) and `--internal db_net` (air-gapped).',
        highlightLabel: 'edge_net + db_net',
      },
      doneWhen: [
        '`docker network ls` lists both `edge_net` and `db_net`.',
        '`docker network inspect db_net --format "Internal={{.Internal}}"` prints `Internal=true`.',
      ],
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
      keyTakeaways: [
        '`--internal` isolates databases from outbound internet traffic and sibling edge networks.',
      ],
      nextStepHint: 'Start MongoDB strictly inside `db_net` backed by a durable named volume.',
    },
    {
      id: 'p5-s5',
      title: 'Boot MongoDB strictly on db_net with persistent storage',
      intro:
        'Launch `mongo:7` inside `db_net` with a named volume `mongo_data` and zero published `-p` host ports.',
      goal: 'Start container `mongo` solely on `db_net` mounted to `mongo_data:/data/db`.',
      whyItMatters:
        'Keeping `mongo` unexposed and inside `db_net` ensures only services explicitly added to `db_net` can query the database.',
      prerequisites: '`db_net` created in Step 04.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run -d --name mongo --network db_net -v mongo_data:/data/db mongo:7',
      commands: [
        {
          label: 'Start MongoDB on db_net',
          command: 'docker run -d --name mongo --network db_net -v mongo_data:/data/db mongo:7',
          explanation: 'Starts MongoDB 7 detached inside `db_net` using managed host volume `mongo_data`.',
          expectedOutput: 'e81f20c9a3b4...',
          variesNote: 'Container ID changes every time you create a container.',
        },
        {
          label: 'Inspect mongo status and db_net count',
          command: 'docker ps --filter "name=mongo" && docker network inspect db_net --format "Containers={{len .Containers}}"',
          windowsCommand: 'docker ps --filter "name=mongo"; docker network inspect db_net --format "Containers={{len .Containers}}"',
          explanation: 'Confirms `mongo` is running without `-p` and is the sole member of `db_net`.',
          expectedOutput: `NAMES   STATUS          PORTS
mongo   Up 4 seconds    27017/tcp
Containers=1`,
        },
      ],
      commandBreakdown: [
        { token: '--network db_net', meaning: 'Attaches MongoDB solely to the isolated internal bridge.' },
        { token: '-v mongo_data:/data/db', meaning: 'Persists collections on a Docker named volume outside the container lifecycle.' },
      ],
      expectedOutput: 'Containers=1',
      outputExplanation: 'MongoDB is running inside `db_net` with zero host ports published.',
      whatThisDoes:
        'Creates `mongo_data` (if new), starts `mongo:7` with its virtual interface exclusively inside `db_net`, and isolates port 27017.',
      verifyCommand: 'docker network inspect db_net --format "Containers={{len .Containers}}"',
      verifyOutput: 'Containers=1',
      verifyExplanation: 'Confirms `mongo` is currently the only container attached to `db_net`.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'MongoDB runs exclusively inside `db_net` backed by persistent `mongo_data`.',
        highlightLabel: 'mongo in db_net',
      },
      doneWhen: [
        '`mongo` shows `Up` in `docker ps`.',
        '`db_net` reports `Containers=1`.',
      ],
      keyTakeaways: [
        'Omit `-p 27017:27017` so database ports never appear on host interfaces.',
      ],
      nextStepHint: 'Start the Express API inside `db_net` so it can connect to MongoDB first.',
    },
    {
      id: 'p5-s6',
      title: 'Start the Express API on db_net',
      intro:
        'Start `api` on `db_net` first. Because `mongo` is on `db_net`, Express resolves `mongodb://mongo:27017/mern` immediately over Docker DNS.',
      goal: 'Launch `api` on `db_net` using image `mern-api:1.0` and verify its MongoDB connection.',
      whyItMatters:
        'Launching on `db_net` establishes the backend link before exposing `api` to the edge proxy network.',
      prerequisites: '`mongo` running on `db_net` and `mern-api:1.0` built.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run -d --name api --network db_net -e MONGO_URI=mongodb://mongo:27017/mern mern-api:1.0',
      commands: [
        {
          label: 'Run api container on db_net',
          command: 'docker run -d --name api --network db_net -e MONGO_URI=mongodb://mongo:27017/mern mern-api:1.0',
          explanation: 'Starts `api` on `db_net` and injects `MONGO_URI` pointing at container hostname `mongo`.',
          expectedOutput: '77c12a98b0e2...',
        },
        {
          label: 'Check api startup logs',
          command: 'docker logs api',
          explanation: 'Confirms Express connected to MongoDB and began listening on `:3000`.',
          expectedOutput: `Connected to MongoDB
API listening on :3000`,
          outputAnnotations: [
            { match: 'Connected to MongoDB', note: 'Proves `api` resolved `mongo` over `db_net` DNS (`127.0.0.11`).' },
            { match: 'API listening on :3000', note: 'Ready to receive proxied HTTP requests once joined to `edge_net`.' },
          ],
        },
      ],
      commandBreakdown: [
        { token: '--network db_net', meaning: 'Places `api` on `db_net` (`eth0`) alongside `mongo`.' },
        { token: '-e MONGO_URI=...', meaning: 'Passes the MongoDB URI referencing Docker DNS name `mongo`.' },
      ],
      expectedOutput: `Connected to MongoDB
API listening on :3000`,
      outputExplanation: 'Express connected cleanly to MongoDB across `db_net` without exposing any ports.',
      whatThisDoes:
        'Boots `api` inside the internal subnet so it can read and write MongoDB collections privately.',
      verifyCommand: 'docker logs --tail 5 api',
      verifyOutput: `Connected to MongoDB
API listening on :3000`,
      verifyExplanation: 'Confirms `api` did not exit with a connection error.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: '`api` joins `db_net` alongside `mongo` (`edge_net` link added next).',
        highlightLabel: 'api -> mongo ready',
      },
      doneWhen: [
        '`docker logs api` prints `Connected to MongoDB` and `API listening on :3000`.',
      ],
      troubleshooting: [
        {
          symptom: '`MongoServerSelectionError` in `docker logs api`',
          cause: '`mongo` was still starting or attached to the wrong network.',
          fix: 'Confirm `docker ps` shows `mongo` Up and `docker network inspect db_net` lists both `mongo` and `api`.',
        },
      ],
      keyTakeaways: [
        'Each `docker run` connects to at most one `--network`; additional networks are attached next.',
      ],
      nextStepHint: 'Hot-plug a second network interface onto `edge_net` using `docker network connect`.',
    },
    {
      id: 'p5-s7',
      title: 'Make api dual-homed by connecting edge_net',
      intro:
        'Now bridge the gap: attach `api` to `edge_net` while it keeps running on `db_net`. Only `api` spans both networks.',
      goal: 'Run `docker network connect edge_net api` and verify `api` holds IPs on both subnets.',
      whyItMatters:
        'Dual-homing creates a strict controlled choke point: Nginx talks to `api` on `edge_net`, and `api` talks to `mongo` on `db_net`.',
      prerequisites: '`api` running on `db_net` and `edge_net` created.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker network connect edge_net api',
      commands: [
        {
          label: 'Attach api to edge_net',
          command: 'docker network connect edge_net api',
          explanation: 'Hot-plugs a second virtual Ethernet interface (`eth1`) on `edge_net` into the running `api` container.',
          expectedOutput: '(Exits cleanly with status 0 and no output)',
        },
        {
          label: 'Inspect dual network IPs on api',
          command: 'docker inspect api --format "{{range $k,$v := .NetworkSettings.Networks}}{{$k}}={{$v.IPAddress}} {{end}}"',
          explanation: 'Prints every network attached to `api` and its assigned private IPv4 address.',
          expectedOutput: 'db_net=172.20.0.3 edge_net=172.19.0.2',
          variesNote: 'Exact `172.x.x.x` subnets and host octets vary by Docker daemon.',
        },
      ],
      commandBreakdown: [
        { token: 'docker network connect edge_net api', meaning: 'Adds `edge_net` membership without restarting `api`.' },
      ],
      expectedOutput: 'db_net=172.20.0.3 edge_net=172.19.0.2',
      outputExplanation: '`api` now has two separate network interfaces across two isolated subnets.',
      whatThisDoes:
        'Provisions a second `veth` interface inside `api` and registers hostname `api` inside `edge_net` DNS.',
      verifyCommand: 'docker inspect api --format "{{range $k,$v := .NetworkSettings.Networks}}{{$k}}={{$v.IPAddress}} {{end}}"',
      verifyOutput: 'db_net=172.20.0.3 edge_net=172.19.0.2',
      verifyExplanation: 'Confirms `api` is attached to both `db_net` and `edge_net`.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'Dual-homed `api` bridges `edge_net` and `db_net` cleanly.',
        highlightLabel: 'api dual-homed',
      },
      doneWhen: [
        '`docker inspect api` shows both `db_net=` and `edge_net=` IP addresses.',
      ],
      checkpoint: {
        question: 'What happens if you pass `--network a --network b` twice in one `docker run` command?',
        options: [
          'Docker attaches the container to both networks automatically.',
          'Docker CLI applies only one `--network`; attach the second via `docker network connect` or Compose.',
          'Docker creates a third merged network `a_b`.',
        ],
        correctIndex: 1,
        explanation: 'Multi-network container attachment in CLI uses `docker network connect` after starting the container.',
      },
      keyTakeaways: [
        'Use `docker network connect` to attach a running container to additional bridges without downtime.',
      ],
      nextStepHint: 'Start the Nginx ingress container strictly on `edge_net` publishing port `8080:80`.',
    },
    {
      id: 'p5-s8',
      title: 'Start Nginx ingress container on edge_net (-p 8080:80)',
      intro:
        'Launch `mern-web:1.0` strictly on `edge_net` and publish host port `8080` to container port `80`. Nginx becomes the single public entry point for the entire stack.',
      goal: 'Start container `nginx` on `edge_net` with `-p 8080:80` and verify static HTML loads.',
      whyItMatters:
        'Using port `8080` works cleanly without root privileges on all OSes, and placing `nginx` strictly on `edge_net` blocks direct DB access.',
      prerequisites: '`mern-web:1.0` built and `api` connected to `edge_net`.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run -d --name nginx --network edge_net -p 8080:80 mern-web:1.0',
      commands: [
        {
          label: 'Start Nginx container on edge_net',
          command: 'docker run -d --name nginx --network edge_net -p 8080:80 mern-web:1.0',
          explanation: 'Starts `nginx` on `edge_net` exposing host `:8080 -> :80`.',
          expectedOutput: '3b12c904e1a8...',
        },
        {
          label: 'Verify static frontend loads via port 8080',
          command: 'curl -I http://localhost:8080',
          windowsCommand: 'curl.exe -I http://localhost:8080',
          explanation: 'Checks that Nginx responds `200 OK` for `index.html`.',
          expectedOutput: `HTTP/1.1 200 OK
Server: nginx/1.27.x
Content-Type: text/html`,
        },
      ],
      commandBreakdown: [
        { token: '--network edge_net', meaning: 'Attaches `nginx` ONLY to `edge_net`, never `db_net`.' },
        { token: '-p 8080:80', meaning: 'Maps host port 8080 to Nginx port 80 inside the container.' },
      ],
      expectedOutput: 'HTTP/1.1 200 OK',
      outputExplanation: 'Nginx serves the static SPA page on `http://localhost:8080`.',
      whatThisDoes:
        'Exposes one audited ingress port outward while routing `/api/` calls privately across `edge_net` to `api:3000`.',
      verifyCommand: 'docker ps --filter "name=nginx" --format "{{.Names}} {{.Ports}}"',
      verifyOutput: 'nginx 0.0.0.0:8080->80/tcp',
      verifyExplanation: 'Confirms `nginx` is the only container publishing a host port.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host :8080 -> Nginx `nginx` (`edge_net`) -> static HTML or `/api/` -> `api:3000`.',
        highlightLabel: 'Ingress :8080',
      },
      doneWhen: [
        '`nginx` is Up on `0.0.0.0:8080->80/tcp`.',
        '`http://localhost:8080` returns `HTTP/1.1 200 OK`.',
      ],
      checkpoint: {
        question: 'Why does `proxy_pass http://api:3000/;` work inside Nginx?',
        options: [
          'Because both `nginx` and `api` share custom bridge `edge_net`, so Docker embedded DNS resolves `api`.',
          'Because Express listens on host loopback.',
          'Nginx hardcodes port 3000 globally.',
        ],
        correctIndex: 0,
        explanation: 'Nginx queries Docker DNS (`127.0.0.11`) on `edge_net` to resolve `api`.',
      },
      keyTakeaways: [
        'Only the edge reverse proxy should publish a host port (`-p`).',
      ],
      nextStepHint: 'Test a live POST and GET `/api/items` roundtrip through Nginx.',
    },
    {
      id: 'p5-s9',
      title: 'Verify same-origin /api/items roundtrip through Nginx',
      intro:
        'Send real HTTP requests to `http://localhost:8080/api/health` and `http://localhost:8080/api/items` to prove traffic flows end-to-end: `curl -> nginx -> api -> mongo`.',
      goal: 'Confirm `/api/health` returns `connected` and `/api/items` saves and retrieves a document from MongoDB.',
      whyItMatters:
        'End-to-end verification tests Nginx path rewriting, `edge_net` DNS (`api`), `db_net` DNS (`mongo`), and persistent database writes all at once.',
      prerequisites: 'All three containers (`nginx`, `api`, `mongo`) running.',
      whereToRun: 'Your local terminal (you can also open `http://localhost:8080` in your browser).',
      language: 'bash',
      commandOrCode: 'curl -s http://localhost:8080/api/health',
      commands: [
        {
          label: 'Verify /api/health through Nginx',
          command: 'curl -s http://localhost:8080/api/health',
          windowsCommand: 'curl.exe -s http://localhost:8080/api/health',
          explanation: 'Hits Nginx port 8080; Nginx strips `/api/` and forwards `/health` to `api:3000`.',
          expectedOutput: '{"status":"ok","db":"connected"}',
        },
        {
          label: 'POST a new item via /api/items',
          command: 'curl -s -X POST http://localhost:8080/api/items -H "Content-Type: application/json" -d \'{"name":"Learn Docker Networks"}\'',
          windowsCommand: 'curl.exe -s -X POST http://localhost:8080/api/items -H "Content-Type: application/json" -d "{\\"name\\":\\"Learn Docker Networks\\"}"',
          explanation: 'Creates an item document in MongoDB via the same-origin `/api/items` proxy route.',
          expectedOutput: '{"id":"67a1b2c3...","name":"Learn Docker Networks","createdAt":"2026-..."}',
          variesNote: 'Generated MongoDB ObjectId (`id`) and ISO timestamp vary per request.',
        },
        {
          label: 'GET /api/items to confirm persistence',
          command: 'curl -s http://localhost:8080/api/items',
          windowsCommand: 'curl.exe -s http://localhost:8080/api/items',
          explanation: 'Reads saved items back from MongoDB through Nginx and Express.',
          expectedOutput: '{"count":1,"items":[{"_id":"67a1b2c3...","name":"Learn Docker Networks","createdAt":"2026-..."}]}',
        },
      ],
      commandBreakdown: [
        { token: 'curl -s ... /api/items', meaning: 'Exercises the full 3-tier request path through Nginx `:8080`.' },
      ],
      expectedOutput: '{"count":1,"items":[...]}',
      outputExplanation: 'All three tiers communicated cleanly without exposing `api` or `mongo` to the host.',
      whatThisDoes:
        'Validates same-origin reverse proxying and MongoDB document persistence end-to-end.',
      verifyCommand: 'curl -s http://localhost:8080/api/health',
      verifyOutput: '{"status":"ok","db":"connected"}',
      verifyExplanation: 'Confirms live database roundtrip via Nginx.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Browser/curl -> `nginx:80` -> `/api/items` -> `api:3000` -> `mongo:27017`.',
        highlightLabel: 'Same-origin /api/',
      },
      doneWhen: [
        '`/api/health` returns `{"status":"ok","db":"connected"}`.',
        '`POST /api/items` followed by `GET /api/items` returns the saved item.',
      ],
      troubleshooting: [
        {
          symptom: 'Nginx returns `502 Bad Gateway` on `/api/items`',
          cause: '`api` is not connected to `edge_net` or exited after failing to reach `mongo`.',
          fix: 'Run `docker logs api` and verify `docker network inspect edge_net` lists both `nginx` and `api`.',
        },
      ],
      keyTakeaways: [
        'Serving UI and `/api/` from one origin avoids CORS preflight complexity.',
      ],
      nextStepHint: 'Verify programmatically that `db_net` is internal-only and `nginx` cannot reach `mongo`.',
    },
    {
      id: 'p5-s10',
      title: 'Prove db_net isolation and block nginx -> mongo',
      intro:
        'Security boundaries must be proven, not assumed. Inspect `db_net` flags and run a live probe from inside `nginx` to verify `mongo` is completely unreachable.',
      goal: 'Confirm `db_net` reports `Internal=true` with strictly `mongo` and `api`, and verify `nginx` fails to reach `mongo:27017`.',
      whyItMatters:
        'Even if an attacker exploited an Nginx vulnerability and ran a shell inside `nginx`, they could neither resolve `mongo` nor route packets into `db_net`.',
      prerequisites: 'All three containers running cleanly.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker network inspect db_net --format "Internal={{.Internal}} Containers={{len .Containers}}"',
      commands: [
        {
          label: 'Verify db_net Internal=true and member count',
          command: 'docker network inspect db_net --format "Internal={{.Internal}} Containers={{len .Containers}} Members=[{{range .Containers}}{{.Name}} {{end}}]"',
          explanation: 'Confirms `db_net` is air-gapped (`Internal=true`) and holds strictly 2 containers (`mongo` and `api`).',
          expectedOutput: 'Internal=true Containers=2 Members=[mongo api ]',
          outputAnnotations: [
            { match: 'Internal=true', note: 'Blocks outbound internet access from database tier containers.' },
            { match: 'Members=[mongo api ]', note: 'Proves `nginx` is NOT attached to `db_net`.' },
          ],
        },
        {
          label: 'Prove nginx cannot reach mongo:27017',
          command: 'docker exec nginx sh -c "nc -zv -w 2 mongo 27017 || echo BLOCKED_FROM_DB_NET"',
          explanation: 'Attempts a TCP connection from `nginx` to `mongo:27017`; DNS resolution and routing both fail.',
          expectedOutput: `nc: bad address 'mongo'
BLOCKED_FROM_DB_NET`,
          outputAnnotations: [
            { match: "nc: bad address 'mongo'", note: '`edge_net` DNS knows only `nginx` and `api`; `mongo` does not exist on `edge_net`.' },
          ],
        },
      ],
      commandBreakdown: [
        { token: 'nc -zv -w 2 mongo 27017', meaning: 'Tests whether `nginx` can resolve or open TCP port 27017 on `mongo` within 2 seconds.' },
      ],
      expectedOutput: `Internal=true Containers=2 Members=[mongo api ]
nc: bad address 'mongo'
BLOCKED_FROM_DB_NET`,
      outputExplanation: 'Network isolation is proven both in Docker metadata and at runtime.',
      whatThisDoes:
        'Verifies that `nginx` and `mongo` sit in completely partitioned L2/L3 bridge namespaces.',
      verifyCommand: 'docker network inspect db_net --format "Internal={{.Internal}} Containers={{len .Containers}}"',
      verifyOutput: 'Internal=true Containers=2',
      verifyExplanation: 'Confirms `db_net` remains internal-only with strictly 2 members.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: '`nginx` probe to `mongo:27017` blocked while `db_net` confirms `Internal=true`.',
        highlightLabel: 'Isolation Proven',
      },
      doneWhen: [
        '`db_net` shows `Internal=true` and `Containers=2`.',
        '`nginx` fails to resolve or reach `mongo:27017`.',
      ],
      keyTakeaways: [
        'Always verify network segmentation with `docker network inspect` and a negative connectivity test.',
      ],
      nextStepHint: 'Tear down all containers and networks cleanly while deciding whether to keep `mongo_data`.',
    },
    {
      id: 'p5-s11',
      title: 'Clean teardown of containers and networks',
      intro:
        'Remove all running lab containers and both custom bridges cleanly, leaving your Docker host spotless.',
      goal: 'Stop and delete `nginx`, `api`, `mongo`, plus `edge_net` and `db_net`.',
      whyItMatters:
        'Freeing host port 8080 and temporary bridges prevents conflicts with future projects.',
      prerequisites: 'Steps 01 through 10 completed.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker rm -f nginx api mongo && docker network rm edge_net db_net',
      commands: [
        {
          label: 'Remove containers and custom networks',
          command: 'docker rm -f nginx api mongo && docker network rm edge_net db_net',
          windowsCommand: 'docker rm -f nginx api mongo; docker network rm edge_net db_net',
          explanation: 'Force-removes all three running containers and deletes both user-defined bridges.',
          expectedOutput: `nginx
api
mongo
edge_net
db_net`,
        },
        {
          label: 'Optional: remove mongo_data volume and custom images',
          command: 'docker volume rm mongo_data && docker rmi mern-api:1.0 mern-web:1.0',
          windowsCommand: 'docker volume rm mongo_data; docker rmi mern-api:1.0 mern-web:1.0',
          explanation: 'Run only if you also want to wipe saved MongoDB items and the two built images.',
          expectedOutput: `mongo_data
Untagged: mern-api:1.0
Untagged: mern-web:1.0`,
        },
      ],
      commandBreakdown: [
        { token: 'docker rm -f nginx api mongo', meaning: 'Stops and deletes all three lab containers.' },
        { token: 'docker network rm edge_net db_net', meaning: 'Deletes both bridges once zero containers remain attached.' },
      ],
      expectedOutput: `nginx
api
mongo
edge_net
db_net`,
      outputExplanation: 'Containers and networks are cleanly removed.',
      whatThisDoes:
        'Releases host port 8080 and removes the virtual Linux bridges created during this lab.',
      verifyCommand: 'docker ps -a --filter "name=nginx" --filter "name=api" --filter "name=mongo"',
      verifyOutput: '(Empty table: zero matching containers remain)',
      verifyExplanation: 'Confirms no leftover containers remain from the MERN lab.',
      cleanup: 'If you want to delete the workspace files too, remove the `mern-lab` folder after exiting it.',
      whatsHappeningInside: {
        kind: 'tier-isolation',
        caption: 'All three containers and both bridges removed cleanly.',
        highlightLabel: 'Clean Teardown',
      },
      doneWhen: [
        '`docker ps` shows no `nginx`, `api`, or `mongo` containers.',
        '`docker network ls` no longer lists `edge_net` or `db_net`.',
      ],
      keyTakeaways: [
        'Three-tier isolation protects databases behind edge routing and `--internal` network policies.',
        'Deleting containers never deletes named volumes (`mongo_data`) unless explicitly removed.',
      ],
    },
  ],
};
