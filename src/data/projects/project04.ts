import type { GuidedProject } from './types';

export const PROJECT_04: GuidedProject = {
  id: 'lab-04',
  slug: 'node-mongodb',
  number: '04',
  title: 'Connecting Node.js with MongoDB',
  level: 'Intermediate',
  summary:
    'Build a complete Node + MongoDB API, provision a custom bridge network (mern-net) and durable volume (mongo-data), keep MongoDB isolated without public ports, trace 127.0.0.11 DNS and eth0/veth/bridge packets, contrast outbound MASQUERADE NAT with inbound -p DNAT, write/read live documents, prove volume survival across mongo deletion, and clean up.',
  outcomeSummary:
    'You connected an Express + MongoDB API over a private user-defined bridge (mern-net) using Docker DNS (127.0.0.11), traced veth/bridge and NAT packet paths, persisted real documents in mongo-data across container deletion, and tore down every resource cleanly.',
  estimatedMinutes: 35,
  learningObjectives: [
    'Create a private user-defined bridge network (mern-net) with built-in container DNS (127.0.0.11).',
    'Create and mount a durable named volume (mongo-data) decoupled from container lifecycles.',
    'Trace internal eth0 -> veth -> br-mern-net -> veth -> eth0 packets vs outbound MASQUERADE NAT and inbound -p DNAT.',
    'Prove data persists inside mongo-data even after deleting and recreating the mongo container.',
  ],
  prerequisites: ['Project 02: Dockerizing a Node.js application'],
  relatedDoc: '/docs/docker-networking/docker-dns-resolution',
  finalConcepts: [
    'User-defined bridge subnets vs default docker0 (why custom bridges include DNS)',
    'Named volume lifecycle independence from docker rm',
    'Internal packet flow: API -> eth0 -> veth -> Linux bridge -> veth -> Mongo eth0',
    'Outbound MASQUERADE NAT vs inbound -p DNAT port publishing',
  ],
  steps: [
    {
      id: 'p4-s1',
      title: 'Create the Node.js + MongoDB API workspace',
      intro:
        'Start by creating a clean `node-mongo-lab/` workspace with a complete Express API wired to the official `mongodb` Node driver, plus `.dockerignore` and `Dockerfile`.',
      goal: 'Save `package.json`, `server.js`, `.dockerignore`, and `Dockerfile` inside `node-mongo-lab/`.',
      whyItMatters:
        'Notice `server.js` defaults `MONGO_URI` to `mongodb://mongo:27017/app` using the DNS hostname `mongo`, never a hardcoded container IP or `localhost`.',
      prerequisites: 'Docker Engine running locally.',
      whereToRun: 'Create a directory named `node-mongo-lab` and save all four files inside it.',
      language: 'javascript',
      beforeYouStart: [
        'Run `mkdir -p node-mongo-lab && cd node-mongo-lab` (or PowerShell `mkdir node-mongo-lab -Force | Out-Null; cd node-mongo-lab`).',
      ],
      files: [
        {
          path: 'package.json',
          language: 'json',
          content: `{
  "name": "mern-api",
  "version": "1.0.0",
  "description": "Node.js API connected to MongoDB over Docker bridge DNS",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.21.2",
    "mongodb": "^6.12.0"
  }
}`,
          explanation: [
            { lines: '9-12', note: 'Installs Express HTTP framework and official MongoDB Node.js driver.' },
          ],
        },
        {
          path: 'server.js',
          language: 'javascript',
          content: `const express = require('express');
const { MongoClient } = require('mongodb');

const app = express();
app.use(express.json());

const PORT = Number(process.env.PORT || 3000);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo:27017/app';

const client = new MongoClient(MONGO_URI, {
  serverSelectionTimeoutMS: 3000,
});

async function getDb() {
  await client.connect();
  return client.db();
}

app.get('/health', async (req, res) => {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    res.status(200).json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected', error: err.message });
  }
});

app.post('/items', async (req, res) => {
  try {
    const name = req.body && req.body.name ? String(req.body.name) : 'unnamed-item';
    const db = await getDb();
    const item = { name, createdAt: new Date().toISOString() };
    const result = await db.collection('items').insertOne(item);
    res.status(201).json({ insertedId: result.insertedId, item });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/items', async (req, res) => {
  try {
    const db = await getDb();
    const items = await db.collection('items').find({}).toArray();
    res.status(200).json({ count: items.length, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(\`mern-api listening on 0.0.0.0:\${PORT}\`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(async () => {
    await client.close().catch(() => {});
    process.exit(0);
  });
});`,
          explanation: [
            { lines: '8-12', note: 'Reads `MONGO_URI` from environment (`mongodb://mongo:27017/app`) and configures a 3s selection timeout.' },
            { lines: '19-27', note: 'Exposes `GET /health` pinging MongoDB to confirm cross-container database connectivity.' },
            { lines: '29-48', note: 'Implements `POST /items` and `GET /items` to insert and read real documents in MongoDB.' },
            { lines: '50-60', note: 'Binds `0.0.0.0:3000` and cleanly closes HTTP + Mongo connections on `SIGTERM`.' },
          ],
        },
        {
          path: '.dockerignore',
          language: 'text',
          content: `node_modules
.git
.env
*.log`,
          explanation: [
            { lines: '1-4', note: 'Excludes host `node_modules`, Git metadata, and local `.env` files.' },
          ],
        },
        {
          path: 'Dockerfile',
          language: 'dockerfile',
          content: `FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .
RUN chown -R node:node /app
USER node

EXPOSE 3000
CMD ["node", "server.js"]`,
          explanation: [
            { lines: '1-5', note: 'Caches Express and MongoDB driver installation in `node:22-alpine`.' },
            { lines: '7-12', note: 'Copies `server.js`, runs as unprivileged `USER node`, and launches `node server.js`.' },
          ],
        },
      ],
      commandOrCode: 'mkdir -p node-mongo-lab && cd node-mongo-lab && ls -la',
      commandBreakdown: [
        { token: 'mkdir -p node-mongo-lab', meaning: 'Creates the dedicated lab directory.' },
        { token: 'ls -la', meaning: 'Confirms `package.json`, `server.js`, `.dockerignore`, and `Dockerfile` are present.' },
      ],
      commands: [
        {
          label: 'Verify workspace files inside node-mongo-lab',
          command: 'mkdir -p node-mongo-lab && cd node-mongo-lab && ls -la',
          windowsCommand: 'mkdir node-mongo-lab -Force | Out-Null; cd node-mongo-lab; dir -Force',
          explanation: 'Moves into `node-mongo-lab` and checks that all four required files exist.',
          expectedOutput: `.dockerignore  Dockerfile  package.json  server.js`,
          outputAnnotations: [
            { match: 'server.js / package.json', note: 'Express + MongoDB API source ready for `docker build`.' },
          ],
        },
      ],
      expectedOutput: `.dockerignore  Dockerfile  package.json  server.js`,
      outputExplanation:
        'Your Node.js API workspace is ready. Next we will provision the Docker network and volume before building and launching containers.',
      whatThisDoes:
        'Prepares the complete Express + MongoDB driver application and Dockerfile on disk.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'node-mongo-lab holds package.json, server.js (mongodb driver), .dockerignore, and Dockerfile.',
        highlightLabel: 'API Source Ready',
      },
      doneWhen: [
        '`package.json`, `server.js`, `.dockerignore`, and `Dockerfile` are saved inside `node-mongo-lab/`.',
      ],
      troubleshooting: [
        {
          symptom: 'Files created with `.txt` extension on Windows',
          cause: 'Editor appended `.txt` to `Dockerfile` or `.dockerignore`.',
          fix: 'Verify exact names with `dir -Force` in PowerShell and rename if needed.',
        },
      ],
      keyTakeaways: [
        'Always reference sibling containers by DNS service name (`mongo`), never hardcoded container IPs.',
        'Never use `localhost` inside one container to reach another container.',
      ],
      nextStepHint: 'Create the private `mern-net` bridge network so containers resolve each other by name.',
    },
    {
      id: 'p4-s2',
      title: 'Create the private mern-net bridge network',
      intro:
        'Containers attached to Docker legacy default `bridge` (`docker0`) cannot resolve each other by container name. Creating your own user-defined bridge enables Docker embedded DNS (`127.0.0.11`) automatically.',
      goal: 'Create a private bridge network named `mern-net` and inspect its allocated CIDR subnet.',
      whyItMatters:
        'Container IP addresses change whenever containers are recreated. User-defined bridges keep hostname DNS (`mongo`) stable across restarts.',
      prerequisites: 'Docker Engine running.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Make sure no leftover `mern-net` exists from an earlier test (`docker network ls`).',
      ],
      commandOrCode: 'docker network create mern-net',
      commandBreakdown: [
        { token: 'docker network create', meaning: 'Creates an isolated Linux software bridge and private IPAM subnet on the Docker host.' },
        { token: 'mern-net', meaning: 'Name of the private bridge network `api` and `mongo` will join.' },
      ],
      commands: [
        {
          label: 'Create the user-defined bridge network mern-net',
          command: 'docker network create mern-net',
          explanation: 'Provisions `mern-net` with its own subnet and embedded DNS server (`127.0.0.11`).',
          expectedOutput: '7b91e044a2c8d1f09b12a34c567890abcdef1234567890abcdef1234567890ab',
          outputAnnotations: [
            { match: '7b91e044a2c8...', note: 'Unique 64-character network ID; creating the network launches zero containers.' },
          ],
          variesNote: 'Network ID is uniquely generated each time.',
        },
        {
          label: 'List networks and inspect mern-net subnet',
          command: 'docker network ls --filter "name=mern-net" && docker network inspect mern-net --format "{{range .IPAM.Config}}{{.Subnet}}{{end}}"',
          windowsCommand: 'docker network ls --filter "name=mern-net"; docker network inspect mern-net --format "{{range .IPAM.Config}}{{.Subnet}}{{end}}"',
          explanation: 'Confirms `mern-net` uses the `bridge` driver and prints its assigned private CIDR block.',
          expectedOutput: `NETWORK ID     NAME       DRIVER    SCOPE
7b91e044a2c8   mern-net   bridge    local
172.18.0.0/16`,
          outputAnnotations: [
            { match: 'DRIVER: bridge', note: 'Virtual Layer-2 switch local to this Docker host.' },
            { match: '172.18.0.0/16', note: 'Private IPv4 subnet Docker IPAM will assign to containers joining `mern-net`.' },
          ],
          variesNote: 'Your subnet may be `172.18.0.0/16`, `172.19.0.0/16`, or `172.20.0.0/16` depending on existing networks.',
        },
      ],
      expectedOutput: `NETWORK ID     NAME       DRIVER    SCOPE
7b91e044a2c8   mern-net   bridge    local
172.18.0.0/16`,
      outputExplanation:
        'An empty private bridge `mern-net` now exists inside your Docker host with automatic DNS resolution ready for attached containers.',
      whatThisDoes:
        'Allocates a private subnet and creates a virtual Linux bridge (`br-<id>`) isolated from the default `docker0` bridge.',
      verifyCommand: 'docker network ls --filter "name=mern-net"',
      verifyOutput: `7b91e044a2c8   mern-net   bridge    local`,
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Docker Host now holds empty mern-net bridge + DNS 127.0.0.11 (0 containers attached yet).',
        highlightLabel: '+ mern-net (empty)',
      },
      doneWhen: [
        '`docker network ls` shows `mern-net` with driver `bridge`.',
        '`docker network inspect mern-net` prints a valid private subnet such as `172.18.0.0/16`.',
      ],
      troubleshooting: [
        {
          symptom: 'Error response from daemon: network with name mern-net already exists',
          cause: '`mern-net` already exists from a previous run.',
          fix: 'Reuse it, or remove it cleanly (`docker network rm mern-net`) if empty and recreate.',
        },
      ],
      cleanup: 'docker network rm mern-net',
      keyTakeaways: [
        'Creating a network builds an empty virtual switch; containers must still join it via `--network`.',
        'Only user-defined bridges provide automatic container-name DNS (`127.0.0.11`).',
      ],
      nextStepHint: 'Create a durable named volume `mongo-data` for MongoDB storage.',
      checkpoint: {
        question: 'Why create `mern-net` instead of placing containers on Docker default `bridge` (`docker0`)?',
        options: [
          'Only user-defined bridges provide embedded DNS (`127.0.0.11`) so `api` can resolve `mongo` by name.',
          'Default `bridge` blocks TCP port 27017.',
          'User-defined bridges automatically persist database files.',
        ],
        correctIndex: 0,
        explanation: 'User-defined bridges attach Docker embedded DNS so containers discover each other by name even when IPs change.',
      },
    },
    {
      id: 'p4-s3',
      title: 'Create the persistent mongo-data volume',
      intro:
        'Container writable layers vanish on `docker rm`. Creating an explicit Docker-managed named volume `mongo-data` decouples database files on disk from the `mongo` container lifecycle.',
      goal: 'Create named volume `mongo-data` and verify it appears in `docker volume ls`.',
      whyItMatters:
        'Creating and inspecting volumes explicitly makes it crystal clear that storage is an independent resource surviving container upgrades and deletions.',
      prerequisites: 'Docker Engine running.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm you are ready to allocate a managed local volume.',
      ],
      commandOrCode: 'docker volume create mongo-data && docker volume ls --filter "name=mongo-data"',
      commandBreakdown: [
        { token: 'docker volume create mongo-data', meaning: 'Creates a named Docker-managed volume stored under Docker host storage.' },
        { token: 'docker volume ls', meaning: 'Lists managed volumes on the Docker host.' },
      ],
      commands: [
        {
          label: 'Create and verify the mongo-data named volume',
          command: 'docker volume create mongo-data && docker volume ls --filter "name=mongo-data"',
          windowsCommand: 'docker volume create mongo-data; docker volume ls --filter "name=mongo-data"',
          explanation: 'Provisions `mongo-data` on Docker host storage and lists it cleanly.',
          expectedOutput: `mongo-data
DRIVER    VOLUME NAME
local     mongo-data`,
          outputAnnotations: [
            { match: 'DRIVER: local', note: 'Managed directory on the Docker host filesystem (inside the Linux VM on Docker Desktop).' },
            { match: 'VOLUME NAME: mongo-data', note: 'Persists independently until explicitly deleted with `docker volume rm`.' },
          ],
        },
      ],
      expectedOutput: `DRIVER    VOLUME NAME
local     mongo-data`,
      outputExplanation:
        'Volume `mongo-data` now exists independently of any container, ready to hold MongoDB `/data/db` collections.',
      whatThisDoes:
        'Initializes a managed volume directory inside Docker host storage (`/var/lib/docker/volumes/mongo-data/_data`).',
      verifyCommand: 'docker volume inspect mongo-data --format "{{.Name}} -> {{.Mountpoint}}"',
      verifyOutput: 'mongo-data -> /var/lib/docker/volumes/mongo-data/_data',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Host manages durable volume mongo-data independently alongside empty mern-net bridge.',
        highlightLabel: '+ mongo-data volume',
      },
      doneWhen: [
        '`docker volume ls` lists `local` volume `mongo-data`.',
      ],
      troubleshooting: [
        {
          symptom: 'Mountpoint path does not appear in Windows Explorer or macOS Finder',
          cause: 'On Docker Desktop, `/var/lib/docker/volumes/...` lives inside Docker Linux VM.',
          fix: 'That is normal! Manage named volumes via `docker volume` commands or mount them into containers.',
        },
      ],
      cleanup: 'docker volume rm mongo-data',
      keyTakeaways: [
        'Named volumes are independent Docker objects with their own lifecycle.',
        'Deleting a container never removes a named volume.',
      ],
      nextStepHint: 'Start `mongo:7` attached to `mern-net` and `mongo-data` with NO public host port.',
    },
    {
      id: 'p4-s4',
      title: 'Start isolated MongoDB attached to mern-net and mongo-data',
      intro:
        'Now start `mongo:7` inside `mern-net` backed by `mongo-data:/data/db`. Notice we pass NO `-p 27017:27017` flag, keeping MongoDB completely private inside `mern-net` and unreachable from external host ports.',
      goal: 'Launch `mongo` on `mern-net` with `-v mongo-data:/data/db` and verify `27017/tcp` stays internal-only.',
      whyItMatters:
        'Databases should never be exposed on `0.0.0.0:27017` unless specifically required for local GUI access. Keeping it internal shrinks attack surface cleanly.',
      prerequisites: '`mern-net` (Step 02) and `mongo-data` (Step 03) created.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Ensure no container named `mongo` already exists (`docker ps -a`).',
      ],
      commandOrCode: 'docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      commandBreakdown: [
        { token: '--name mongo', meaning: 'Registers DNS hostname `mongo` inside `mern-net`.' },
        { token: '--network mern-net', meaning: 'Attaches `mongo` virtual `eth0` interface into the `mern-net` bridge.' },
        { token: '-v mongo-data:/data/db', meaning: 'Mounts our durable volume over MongoDB default data directory `/data/db`.' },
        { token: 'mongo:7', meaning: 'Official MongoDB 7 server image (no `-p` flag means private network access only).' },
      ],
      commands: [
        {
          label: 'Launch private mongo container on mern-net',
          command: 'docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
          explanation: 'Pulls `mongo:7` if needed and starts MongoDB wired to `mern-net` and `mongo-data`.',
          expectedOutput: '91a20e44b1c80f1234567890abcdef1234567890abcdef1234567890abcdef12',
          variesNote: 'Container ID differs on every run.',
        },
        {
          label: 'Verify mongo is running without any published host port',
          command: 'docker ps --filter "name=mongo"',
          explanation: 'Confirms `STATUS` is `Up` and `PORTS` shows `27017/tcp` (NOT `0.0.0.0:27017->`).',
          expectedOutput: `CONTAINER ID   IMAGE     COMMAND                  CREATED         STATUS         PORTS       NAMES
91a20e44b1c8   mongo:7   "docker-entrypoint.s…"   5 seconds ago   Up 4 seconds   27017/tcp   mongo`,
          outputAnnotations: [
            { match: '27017/tcp', note: 'Exposed only to peer containers inside `mern-net`; zero host port is published.' },
          ],
        },
      ],
      expectedOutput: `91a20e44b1c8   mongo:7   Up 4 seconds   27017/tcp   mongo`,
      outputExplanation:
        'MongoDB is running inside `mern-net`, writing all database files into `mongo-data`, and invisible to outside host traffic.',
      whatThisDoes:
        'Attaches `mongo` into `mern-net` (`172.18.0.2`), binds `/data/db` onto `mongo-data`, and starts `mongod` on container port `27017`.',
      verifyCommand: 'docker ps --filter "name=mongo"',
      verifyOutput: `91a20e44b1c8   mongo:7   Up 4 seconds   27017/tcp   mongo`,
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'mongo joins mern-net (eth0) without -p host port, wired bidirectionally to mongo-data (/data/db).',
        highlightLabel: '+ mongo + volume',
      },
      doneWhen: [
        '`docker ps --filter "name=mongo"` shows `STATUS` `Up`.',
        '`PORTS` shows `27017/tcp` with no `0.0.0.0:...->` host mapping.',
      ],
      troubleshooting: [
        {
          symptom: 'MongoDB data vanishes later when recreating `mongo`',
          cause: 'Volume mounted at wrong internal path like `/data` instead of `/data/db`.',
          fix: 'Verify exact mount target `-v mongo-data:/data/db`.',
        },
      ],
      cleanup: 'docker rm -f mongo',
      keyTakeaways: [
        'Omitting `-p` keeps databases isolated inside private Docker networks.',
        'MongoDB stores its WiredTiger database files inside `/data/db`.',
      ],
      nextStepHint: 'Build `mern-api:1.0` from `node-mongo-lab/` and start `api` on `mern-net`.',
    },
    {
      id: 'p4-s5',
      title: 'Build and start the Node.js API container on mern-net',
      intro:
        'Now build `mern-api:1.0` from your `node-mongo-lab/` workspace and launch `api` attached to `mern-net`. Let us first start `api` WITHOUT `-p` so we can inspect internal container-to-container networking cleanly.',
      goal: 'Build `mern-api:1.0` and run container `api` on `mern-net` with `MONGO_URI=mongodb://mongo:27017/app`.',
      whyItMatters:
        'Joining `api` to `mern-net` places both services on the same virtual Layer-2 bridge so they talk directly over private interfaces.',
      prerequisites: '`node-mongo-lab/` files from Step 01 and running `mongo` from Step 04.',
      whereToRun: 'Your local terminal inside `node-mongo-lab/`.',
      language: 'bash',
      beforeYouStart: [
        'Confirm `pwd` (`Get-Location`) is inside `node-mongo-lab/`.',
      ],
      commandOrCode:
        'docker build -t mern-api:1.0 . && docker run -d --name api --network mern-net -e MONGO_URI=mongodb://mongo:27017/app mern-api:1.0',
      commandBreakdown: [
        { token: 'docker build -t mern-api:1.0 .', meaning: 'Builds the Node API + `mongodb` driver image.' },
        { token: '--network mern-net', meaning: 'Connects `api` into the exact same private bridge as `mongo`.' },
        { token: '-e MONGO_URI=mongodb://mongo:27017/app', meaning: 'Points `MongoClient` at DNS hostname `mongo` inside `mern-net`.' },
      ],
      commands: [
        {
          label: 'Build mern-api:1.0 and launch api on mern-net',
          command: 'docker build -t mern-api:1.0 . && docker run -d --name api --network mern-net -e MONGO_URI=mongodb://mongo:27017/app mern-api:1.0',
          windowsCommand: 'docker build -t mern-api:1.0 .; docker run -d --name api --network mern-net -e MONGO_URI=mongodb://mongo:27017/app mern-api:1.0',
          explanation: 'Compiles `mern-api:1.0` and runs `api` attached to `mern-net` alongside `mongo`.',
          expectedOutput: `[+] Building 8.7s (10/10) FINISHED
 => exporting to image mern-api:1.0
2b84f190c3a28190abcdef1234567890abcdef1234567890abcdef1234567890`,
          outputAnnotations: [
            { match: '2b84f190c3a2...', note: 'Unique container ID for `api` running on `mern-net`.' },
          ],
          variesNote: 'Build timing and container ID differ per run.',
        },
        {
          label: 'Inspect api logs to confirm Express booted',
          command: 'docker logs api',
          explanation: 'Verifies Express started cleanly as `PID 1` on port 3000 inside the container.',
          expectedOutput: 'mern-api listening on 0.0.0.0:3000',
        },
      ],
      expectedOutput: `=> exporting to image mern-api:1.0
mern-api listening on 0.0.0.0:3000`,
      outputExplanation:
        '`api` and `mongo` now run as completely separate Linux containers sharing the `mern-net` bridge.',
      whatThisDoes:
        'Builds `mern-api:1.0`, creates a network namespace for `api` with its own `eth0` interface on `mern-net`, and runs `node server.js`.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Both api and mongo sit as separate containers inside mern-net with distinct eth0 IPs.',
        highlightLabel: '+ api on mern-net',
      },
      doneWhen: [
        '`docker ps` shows both `mongo` and `api` `Up`.',
        '`docker logs api` prints `mern-api listening on 0.0.0.0:3000`.',
      ],
      troubleshooting: [
        {
          symptom: 'Error response from daemon: network mern-net not found',
          cause: 'Skipped Step 02 (`docker network create mern-net`).',
          fix: 'Create `mern-net` first, or verify network spelling with `docker network ls`.',
        },
      ],
      cleanup: 'docker rm -f api mongo',
      keyTakeaways: [
        'Each container gets its own isolated filesystem, PID namespace, and `eth0` interface.',
        'Shared networks link separate containers without bundling Node and MongoDB into one image.',
      ],
      nextStepHint: 'Trace `nslookup mongo` (`127.0.0.11`) and `ping` across `eth0 -> veth -> br-mern-net -> veth -> eth0`.',
      checkpoint: {
        question: 'Can `api` reach `mongo:27017` on `mern-net` even though `mongo` has no `-p` flag?',
        options: [
          'Yes. Containers on the same bridge communicate directly over bridge interfaces without publishing host ports.',
          'No, `-p 27017:27017` is required for all container-to-container TCP calls.',
          'Only when running as root.',
        ],
        correctIndex: 0,
        explanation: '`-p` publishes ports outward to the host machine; same-network containers reach each other directly.',
      },
    },
    {
      id: 'p4-s6',
      title: 'Trace Docker DNS (127.0.0.11) and veth bridge packet flow',
      intro:
        'How does a Node query to `mongodb://mongo:27017` actually travel across isolated container namespaces? Let us inspect `mern-net` IP assignments, query Docker DNS (`127.0.0.11`), and ping `mongo` from inside `api`.',
      goal: 'Verify `nslookup mongo` uses `127.0.0.11`, confirm `ping` succeeds across `veth` + `br-mern-net`, and inspect container IPs.',
      whyItMatters:
        'Knowing how `eth0 -> veth -> Linux bridge -> veth -> eth0` and `127.0.0.11` work helps you diagnose microservices networking issues in seconds.',
      prerequisites: 'Both `api` (`node:22-alpine` includes BusyBox `nslookup` and `ping`) and `mongo` running on `mern-net`.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm both `api` and `mongo` appear in `docker ps`.',
      ],
      commandOrCode:
        'docker network inspect mern-net --format "{{range .Containers}}{{.Name}}={{.IPv4Address}} {{end}}" && docker exec api nslookup mongo && docker exec api ping -c 2 mongo',
      commandBreakdown: [
        { token: 'docker network inspect mern-net', meaning: 'Lists every container attached to `mern-net` and its assigned bridge IP.' },
        { token: 'docker exec api nslookup mongo', meaning: 'Queries Docker embedded DNS (`127.0.0.11`) inside `api` to resolve `mongo`.' },
        { token: 'docker exec api ping -c 2 mongo', meaning: 'Sends 2 ICMP frames across `api eth0 -> veth -> br-mern-net -> veth -> mongo eth0`.' },
      ],
      commands: [
        {
          label: 'Inspect container IPs assigned on mern-net',
          command: 'docker network inspect mern-net --format "{{range .Containers}}{{.Name}}={{.IPv4Address}} {{end}}"',
          explanation: 'Prints the private IPv4 address allocated to `mongo` and `api` inside `mern-net`.',
          expectedOutput: 'mongo=172.18.0.2/16 api=172.18.0.3/16',
          outputAnnotations: [
            { match: '172.18.0.2 / 172.18.0.3', note: 'Dynamic sequential IPs assigned by Docker IPAM; order may vary.' },
          ],
          variesNote: 'Exact subnet (`172.18` vs `172.19`) and host octets vary by active networks.',
        },
        {
          label: 'Resolve mongo via Docker DNS and ping across the bridge',
          command: 'docker exec api nslookup mongo && docker exec api ping -c 2 mongo',
          windowsCommand: 'docker exec api nslookup mongo; docker exec api ping -c 2 mongo',
          explanation: 'Shows `127.0.0.11` translating `mongo` -> `172.18.0.2` and confirms sub-millisecond bridge packets.',
          expectedOutput: `Server:    127.0.0.11
Address 1: 172.18.0.2 mongo.mern-net

PING mongo (172.18.0.2): 56 data bytes
64 bytes from 172.18.0.2: seq=0 ttl=64 time=0.089 ms
64 bytes from 172.18.0.2: seq=1 ttl=64 time=0.062 ms

--- mongo ping statistics ---
2 packets transmitted, 2 packets received, 0% packet loss`,
          outputAnnotations: [
            { match: 'Server:    127.0.0.11', note: 'Docker embedded DNS server injected into every user-defined bridge container.' },
            { match: 'mongo.mern-net', note: 'Hostname `mongo` resolved dynamically to `mongo` current IP (`172.18.0.2`).' },
            { match: '0% packet loss', note: 'Frames crossed `eth0 -> veth -> br-mern-net -> veth -> eth0` cleanly.' },
          ],
        },
      ],
      expectedOutput: `mongo=172.18.0.2/16 api=172.18.0.3/16
Server: 127.0.0.11 -> 172.18.0.2 mongo.mern-net
2 packets transmitted, 2 packets received, 0% packet loss`,
      outputExplanation:
        'Docker DNS (`127.0.0.11`) maps `mongo` to its live IP, then packets leave `api` via `eth0`, travel through a `veth` pair into the `br-mern-net` Linux bridge, and arrive via `mongo` `veth` + `eth0`.',
      whatThisDoes:
        'Demonstrates namespace isolation, virtual Ethernet (`veth`) wiring, Layer-2 bridge switching, and dynamic DNS resolution.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Packet path: Node API -> eth0 -> veth -> br-mern-net (+ DNS 127.0.0.11) -> veth -> eth0 -> MongoDB.',
        highlightLabel: 'Bridge + DNS Path',
      },
      doneWhen: [
        '`nslookup mongo` shows `Server: 127.0.0.11` returning `mongo.mern-net`.',
        '`ping -c 2 mongo` reports `0% packet loss`.',
      ],
      troubleshooting: [
        {
          symptom: 'nslookup: can\'t resolve \'mongo\'',
          cause: '`api` and `mongo` are on different networks (for example one omitted `--network mern-net`).',
          fix: 'Verify both appear under `docker network inspect mern-net`.',
        },
      ],
      cleanup: 'docker rm -f api mongo',
      keyTakeaways: [
        'Container-to-container flow walks: `API eth0 -> veth -> Linux bridge -> veth -> Mongo eth0`.',
        '`127.0.0.11` resolves container names automatically on user-defined bridges.',
      ],
      nextStepHint: 'Test how a private container reaches the external internet using outbound NAT/MASQUERADE.',
    },
    {
      id: 'p4-s7',
      title: 'Test outbound internet NAT (MASQUERADE)',
      intro:
        'Both `api` and `mongo` hold private `172.18.0.x` IP addresses that internet routers drop. Yet containers still download updates and call external APIs. How? Linux source NAT (`MASQUERADE`) rewrites outbound packets to your host IP.',
      goal: 'Send an outbound HTTPS request from inside `api` and distinguish outbound NAT from inbound `-p` port mapping.',
      whyItMatters:
        'Beginners often confuse outbound connectivity (works automatically via NAT) with inbound client access (blocked unless `-p` DNAT is configured).',
      prerequisites: 'Container `api` running on `mern-net` with host internet access.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm your host machine has internet access.',
      ],
      commandOrCode: 'docker exec api wget -qO- https://api.github.com/zen',
      commandBreakdown: [
        { token: 'docker exec api', meaning: 'Executes a command inside `api` private network namespace.' },
        { token: 'wget -qO- https://api.github.com/zen', meaning: 'Requests an external public HTTPS endpoint using BusyBox `wget` in Alpine.' },
      ],
      commands: [
        {
          label: 'Make an outbound HTTPS request from inside api',
          command: 'docker exec api wget -qO- https://api.github.com/zen',
          explanation: 'Proves outbound connections leave `eth0 -> br-mern-net -> host NAT/MASQUERADE -> external internet` without needing any `-p` flag.',
          expectedOutput: 'Design for failure.',
          outputAnnotations: [
            { match: 'Design for failure.', note: 'Live quote returned from GitHub API through host `MASQUERADE` NAT.' },
          ],
          variesNote: 'GitHub `/zen` returns a random engineering proverb on each call.',
        },
      ],
      expectedOutput: 'Design for failure. (Live response from https://api.github.com/zen)',
      outputExplanation:
        'Your container `172.18.0.3` source IP was rewritten by Linux `iptables MASQUERADE` to your host LAN/public IP, allowing GitHub to route the HTTPS reply back cleanly.',
      whatThisDoes:
        'Traces `Container -> eth0 -> Docker bridge -> Host routing -> iptables MASQUERADE -> External internet`.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Outbound path: api eth0 -> br-mern-net -> Host routing -> NAT/MASQUERADE -> External internet.',
        highlightLabel: 'Outbound NAT',
      },
      doneWhen: [
        '`docker exec api wget -qO- https://api.github.com/zen` prints a short GitHub quote cleanly.',
      ],
      troubleshooting: [
        {
          symptom: 'wget: bad address \'api.github.com\' or SSL timeout',
          cause: 'Host offline, corporate firewall blocking outbound HTTPS, or host DNS resolver mismatch.',
          fix: 'Test internet access from host first (`curl.exe -s https://api.github.com/zen`), or restart Docker Desktop networking.',
        },
      ],
      cleanup: 'docker rm -f api mongo',
      keyTakeaways: [
        'Outbound NAT (`MASQUERADE`) works automatically without `-p` flags.',
        'Outbound NAT never exposes inbound ports; external clients still cannot reach `api:3000` until `-p` is published.',
      ],
      nextStepHint: 'Publish `-p 3000:3000` on `api` and verify `/health` connects to `mongo`.',
    },
    {
      id: 'p4-s8',
      title: 'Publish api port 3000 and verify /health',
      intro:
        'Right now `api` is reachable only inside `mern-net`. Let us recreate `api` with `-p 3000:3000` (inbound `iptables DNAT`) so host requests reach Node, while `mongo` stays completely isolated behind `mern-net`.',
      goal: 'Recreate `api` with `-p 3000:3000` on `mern-net` and call `GET http://localhost:3000/health`.',
      whyItMatters:
        'Understanding **Container port** (`3000` inside Node), **Host port** (`3000` on your machine), and **Published port** (`-p 3000:3000` DNAT rule) completes the Docker networking picture.',
      prerequisites: '`mongo` running on `mern-net` and `mern-api:1.0` built.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Verify host port `3000` is not bound by another process.',
      ],
      commandOrCode:
        'docker rm -f api && docker run -d --name api --network mern-net -p 3000:3000 -e MONGO_URI=mongodb://mongo:27017/app mern-api:1.0 && curl -i http://localhost:3000/health',
      commandBreakdown: [
        { token: 'docker rm -f api', meaning: 'Removes the internal-only `api` container before recreating with `-p`.' },
        { token: '-p 3000:3000', meaning: 'Installs inbound DNAT forwarding Host port `3000` -> `api` container port `3000`.' },
        { token: 'curl -i http://localhost:3000/health', meaning: 'Triggers Express to run `db.command({ ping: 1 })` against `mongo:27017`.' },
      ],
      commands: [
        {
          label: 'Recreate api with published port 3000',
          command: 'docker rm -f api && docker run -d --name api --network mern-net -p 3000:3000 -e MONGO_URI=mongodb://mongo:27017/app mern-api:1.0',
          windowsCommand: 'docker rm -f api; docker run -d --name api --network mern-net -p 3000:3000 -e MONGO_URI=mongodb://mongo:27017/app mern-api:1.0',
          explanation: 'Replaces `api` with inbound port mapping `-p 3000:3000` still attached to `mern-net`.',
          expectedOutput: `api
6d42a81e9c701234567890abcdef1234567890abcdef1234567890abcdef1234`,
          variesNote: 'Container ID differs on every run.',
        },
        {
          label: 'Verify /health confirms Node -> MongoDB connection',
          command: 'curl -i http://localhost:3000/health',
          windowsCommand: 'curl.exe -i http://localhost:3000/health',
          explanation: 'Calls `/health` from your host and verifies `api` successfully pings `mongo` across `mern-net`.',
          expectedOutput: `HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 32

{"status":"ok","db":"connected"}`,
          outputAnnotations: [
            { match: 'HTTP/1.1 200 OK', note: 'Inbound `-p 3000:3000` DNAT reached `api` cleanly.' },
            { match: '"db":"connected"', note: '`api` connected to `mongodb://mongo:27017/app` over `mern-net` and pinged MongoDB.' },
          ],
        },
      ],
      expectedOutput: `HTTP/1.1 200 OK
{"status":"ok","db":"connected"}`,
      outputExplanation:
        'External traffic now flows Host `:3000` -> `api:3000` -> `mern-net` -> `mongo:27017`, while `mongo` still exposes zero public ports.',
      whatThisDoes:
        'Publishes `api` port 3000 via inbound DNAT and tests end-to-end database ping connectivity.',
      verifyCommand: 'curl -s http://localhost:3000/health',
      verifyOutput: '{"status":"ok","db":"connected"}',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host :3000 -> iptables DNAT -> api :3000 -> mern-net -> mongo :27017.',
        highlightLabel: 'Published :3000',
      },
      doneWhen: [
        '`http://localhost:3000/health` returns `{"status":"ok","db":"connected"}`.',
      ],
      troubleshooting: [
        {
          symptom: '`/health` returns `503` with `ECONNREFUSED` or `Server selection timed out`',
          cause: '`mongo` is stopped or `api` was started without `--network mern-net`.',
          fix: 'Run `docker network inspect mern-net` and confirm both `api` and `mongo` are listed.',
        },
      ],
      cleanup: 'docker rm -f api mongo',
      keyTakeaways: [
        'Container port = listener inside container; Host port = laptop socket; Published port = `-p HOST:CONTAINER` DNAT rule.',
        'Keep only public entrypoints published with `-p`; leave databases private on the bridge.',
      ],
      nextStepHint: 'Insert and query real JSON documents in MongoDB through the published Node API.',
    },
    {
      id: 'p4-s9',
      title: 'Write and read real MongoDB documents via curl',
      intro:
        'Ping tests prove connectivity; writing real documents proves end-to-end persistence. Let us insert two items via `POST /items` and read them back with `GET /items`.',
      goal: 'Insert documents into MongoDB via `POST /items` and read the stored array via `GET /items`.',
      whyItMatters:
        'Writing actual records sets up the real proof in the next step: deleting the `mongo` container and watching these exact documents survive.',
      prerequisites: '`api` and `mongo` running cleanly (`/health` returns `ok`).',
      whereToRun: 'Your local terminal (note PowerShell escaping for JSON `-d` or `Invoke-RestMethod`).',
      language: 'bash',
      beforeYouStart: [
        'Confirm `http://localhost:3000/health` returns `{"status":"ok","db":"connected"}`.',
      ],
      commandOrCode:
        'curl -s -X POST -H "Content-Type: application/json" -d \'{"name":"docker-volume-test"}\' http://localhost:3000/items && curl -s http://localhost:3000/items',
      commandBreakdown: [
        { token: '-X POST -H "Content-Type: application/json"', meaning: 'Sends a JSON HTTP POST payload to Express `req.body`.' },
        { token: '-d \'{"name":"docker-volume-test"}\'', meaning: 'Creates a document in MongoDB `app.items` collection.' },
        { token: 'curl -s http://localhost:3000/items', meaning: 'Queries all stored documents from MongoDB.' },
      ],
      commands: [
        {
          label: 'Insert a document into MongoDB via POST /items',
          command: 'curl -s -X POST -H "Content-Type: application/json" -d \'{"name":"docker-volume-test"}\' http://localhost:3000/items',
          windowsCommand: 'curl.exe -s -X POST -H "Content-Type: application/json" -d "{\\"name\\":\\"docker-volume-test\\"}" http://localhost:3000/items',
          explanation: 'Inserts a document `{ "name": "docker-volume-test", "createdAt": "..." }` into MongoDB.',
          expectedOutput: '{"insertedId":"675f1a2b3c4d5e6f7a8b9c0d","item":{"name":"docker-volume-test","createdAt":"2026-12-15T10:45:12.345Z"}}',
          outputAnnotations: [
            { match: 'insertedId', note: 'MongoDB generated ObjectId confirming disk write into `mongo-data`.' },
          ],
          variesNote: '`insertedId` and `createdAt` timestamp are unique per request.',
        },
        {
          label: 'Read stored documents back via GET /items',
          command: 'curl -s http://localhost:3000/items',
          windowsCommand: 'curl.exe -s http://localhost:3000/items',
          explanation: 'Fetches all documents currently stored in the `items` collection.',
          expectedOutput: '{"count":1,"items":[{"_id":"675f1a2b3c4d5e6f7a8b9c0d","name":"docker-volume-test","createdAt":"2026-12-15T10:45:12.345Z"}]}',
          outputAnnotations: [
            { match: '"count":1', note: 'Confirms one persisted document exists inside `mongo-data`.' },
          ],
        },
      ],
      expectedOutput: `{"insertedId":"675f1a2b3c4d5e6f7a8b9c0d","item":{"name":"docker-volume-test"}}
{"count":1,"items":[{"_id":"675f1a2b3c4d5e6f7a8b9c0d","name":"docker-volume-test"}]}`,
      outputExplanation:
        'Your Node API persisted a real BSON document inside MongoDB `/data/db`, which maps directly onto your host `mongo-data` named volume.',
      whatThisDoes:
        'Routes HTTP JSON through `api` over `mern-net` into `mongod`, which flushes the document onto `mongo-data`.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'POST /items -> api -> mern-net -> mongo -> written onto durable mongo-data volume.',
        highlightLabel: 'Document Persisted',
      },
      doneWhen: [
        '`POST /items` returns `insertedId`.',
        '`GET /items` returns `"count":1` (or higher) containing `"name":"docker-volume-test"`.',
      ],
      troubleshooting: [
        {
          symptom: 'Inserted item has `"name":"unnamed-item"` in PowerShell',
          cause: 'Windows PowerShell stripped unescaped quotes inside single quotes.',
          fix: 'Use escaped double quotes `"{\\"name\\":\\"docker-volume-test\\"}"` with `curl.exe` as shown in the PowerShell tab.',
        },
      ],
      cleanup: 'docker rm -f api mongo',
      keyTakeaways: [
        'Stateful writes flow across stateless compute (`api`) into database storage backed by a named volume.',
        'Always verify writes with a follow-up `GET` read.',
      ],
      nextStepHint: 'Delete the `mongo` container completely, recreate it, and prove your document survives.',
    },
    {
      id: 'p4-s10',
      title: 'Delete and recreate mongo to prove volume persistence',
      intro:
        'Now for the ultimate durability test: forcefully delete the running `mongo` container (`docker rm -f mongo`), start a brand-new `mongo` container attached to `mongo-data`, and query `GET /items`.',
      goal: 'Destroy `mongo`, spin up a fresh `mongo` on `mern-net` with `-v mongo-data:/data/db`, and prove `docker-volume-test` survives.',
      whyItMatters:
        'Upgrading database versions or replacing unhealthy database containers is routine in production; this proves named volumes keep your state intact.',
      prerequisites: 'At least one document inserted in Step 09.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Note the `_id` value returned in Step 09 so you can confirm the exact same document returns after recreating `mongo`.',
      ],
      commandOrCode:
        'docker rm -f mongo && docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7 && sleep 3 && curl -s http://localhost:3000/items',
      commandBreakdown: [
        { token: 'docker rm -f mongo', meaning: 'Completely destroys the original `mongo` container and its writable layer.' },
        { token: 'docker run ... -v mongo-data:/data/db mongo:7', meaning: 'Launches a brand-new `mongo` container reattaching the same `mongo-data` volume.' },
        { token: 'curl -s http://localhost:3000/items', meaning: 'Queries `api`, which resolves the new `mongo` IP via `127.0.0.11` and reads stored records.' },
      ],
      commands: [
        {
          label: 'Delete mongo container and launch a fresh replacement',
          command: 'docker rm -f mongo && docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
          windowsCommand: 'docker rm -f mongo; docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
          explanation: 'Deletes the old `mongo` container and starts a brand-new one using the existing `mongo-data` volume.',
          expectedOutput: `mongo
8a3c9e01f2b4567890abcdef1234567890abcdef1234567890abcdef12345678`,
          outputAnnotations: [
            { match: '8a3c9e01f2b4...', note: 'Brand-new container ID (and possibly a new bridge IP), yet attached to the original `mongo-data`.' },
          ],
        },
        {
          label: 'Query GET /items to verify zero data loss',
          command: 'sleep 3 && curl -s http://localhost:3000/items',
          windowsCommand: 'Start-Sleep -Seconds 3; curl.exe -s http://localhost:3000/items',
          explanation: 'Waits 3 seconds for `mongod` startup, then reads `items` through `api`.',
          expectedOutput: '{"count":1,"items":[{"_id":"675f1a2b3c4d5e6f7a8b9c0d","name":"docker-volume-test","createdAt":"2026-12-15T10:45:12.345Z"}]}',
          outputAnnotations: [
            { match: '"_id":"675f1a2b..."', note: 'Exact same document and ObjectId returned from `mongo-data` after `docker rm -f mongo`!' },
          ],
        },
      ],
      expectedOutput: `{"count":1,"items":[{"_id":"675f1a2b3c4d5e6f7a8b9c0d","name":"docker-volume-test"}]}`,
      outputExplanation:
        'Even though the original `mongo` container was completely deleted, both Docker DNS (`mongo` -> new IP) and `mongo-data` seamlessly restored your collection with zero data loss.',
      whatThisDoes:
        'Demonstrates container disposability paired with durable volume persistence and automatic DNS re-resolution.',
      verifyCommand: 'curl -s http://localhost:3000/items',
      verifyOutput: '{"count":1,"items":[{"_id":"675f1a2b3c4d5e6f7a8b9c0d","name":"docker-volume-test","createdAt":"2026-12-15T10:45:12.345Z"}]}',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Old mongo deleted; new mongo joins mern-net and reattaches mongo-data with zero data loss.',
        highlightLabel: 'Volume Survived rm',
      },
      doneWhen: [
        'After `docker rm -f mongo` and recreating `mongo`, `GET /items` still returns your `docker-volume-test` document.',
      ],
      troubleshooting: [
        {
          symptom: 'First request after recreating `mongo` returns `503` or `ECONNREFUSED`',
          cause: 'MongoDB takes 1 to 3 seconds to finish recovery startup inside the fresh container.',
          fix: 'Wait 3 seconds and re-run `curl -s http://localhost:3000/items`.',
        },
      ],
      cleanup: 'docker rm -f api mongo',
      keyTakeaways: [
        'Containers are replaceable compute; named volumes are durable state.',
        'Because `api` connects to DNS name `mongo`, recreating `mongo` with a different IP requires zero code changes.',
      ],
      nextStepHint: 'Tear down containers, network, volume, and custom image cleanly.',
      checkpoint: {
        question: 'What happens to documents inside `mongo-data` when you run `docker rm -f mongo`?',
        options: [
          'They survive safely inside the host Docker volume and reattach when a new `mongo` container mounts `mongo-data`.',
          'They are deleted together with the `mongo` container.',
          'Docker deletes named volumes automatically unless `--keep` is passed.',
        ],
        correctIndex: 0,
        explanation: 'Named volumes live independently of containers and are deleted only when you run `docker volume rm` (or `docker volume prune`).',
      },
    },
    {
      id: 'p4-s11',
      title: 'Clean up containers, network, volume, and image',
      intro:
        'Now clean up the full stack in proper dependency order: stop and remove both containers first, then remove `mern-net`, `mongo-data`, and `mern-api:1.0` so no orphan resources linger.',
      goal: 'Remove `api`, `mongo`, `mern-net`, `mongo-data`, and `mern-api:1.0` and verify clean daemon state.',
      whyItMatters:
        'Docker blocks removing networks or volumes while containers still reference them. Removing containers first makes teardown clean and predictable.',
      prerequisites: 'Stack running from Step 10.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Only run `docker volume rm mongo-data` when you genuinely want to erase the practice database.',
      ],
      commandOrCode:
        'docker stop api mongo && docker rm api mongo && docker network rm mern-net && docker volume rm mongo-data && docker rmi mern-api:1.0',
      commandBreakdown: [
        { token: 'docker stop api mongo && docker rm api mongo', meaning: 'Gracefully stops and removes both containers first.' },
        { token: 'docker network rm mern-net', meaning: 'Deletes the custom `mern-net` bridge now that zero containers are attached.' },
        { token: 'docker volume rm mongo-data', meaning: 'Deletes the persistent volume (explicitly required because volumes never auto-delete).' },
        { token: 'docker rmi mern-api:1.0', meaning: 'Removes the custom Node API image tag.' },
      ],
      commands: [
        {
          label: 'Stop and remove containers, network, volume, and custom image',
          command: 'docker stop api mongo && docker rm api mongo && docker network rm mern-net && docker volume rm mongo-data && docker rmi mern-api:1.0',
          windowsCommand: 'docker stop api mongo; docker rm api mongo; docker network rm mern-net; docker volume rm mongo-data; docker rmi mern-api:1.0',
          explanation: 'Tears down all five resources created across this lab in dependency order.',
          expectedOutput: `api
mongo
api
mongo
mern-net
mongo-data
Untagged: mern-api:1.0`,
        },
        {
          label: 'Verify containers, custom network, and volume are all gone',
          command: 'docker ps -a --filter "name=api" --filter "name=mongo" && docker network ls --filter "name=mern-net" && docker volume ls --filter "name=mongo-data"',
          windowsCommand: 'docker ps -a --filter "name=api" --filter "name=mongo"; docker network ls --filter "name=mern-net"; docker volume ls --filter "name=mongo-data"',
          explanation: 'Confirms zero leftover lab containers, bridges, or volumes remain.',
          expectedOutput: `CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
NETWORK ID     NAME      DRIVER    SCOPE
DRIVER         VOLUME NAME`,
        },
      ],
      expectedOutput: `(Zero api/mongo containers, zero mern-net network, zero mongo-data volume)`,
      outputExplanation:
        'Every runtime resource from Project 04 is cleanly removed while your `node-mongo-lab/` source files stay intact on disk.',
      whatThisDoes:
        'Releases port 3000, tears down `br-mern-net` bridge, reclaims `mongo-data` disk space, and untags `mern-api:1.0`.',
      verifyCommand: 'docker volume ls --filter "name=mongo-data"',
      verifyOutput: 'DRIVER    VOLUME NAME',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Containers, mern-net, mongo-data, and mern-api:1.0 cleaned up; source files stay safe.',
        highlightLabel: 'Clean Teardown',
      },
      doneWhen: [
        '`docker ps -a` shows neither `api` nor `mongo`.',
        '`docker network ls` shows no `mern-net` and `docker volume ls` shows no `mongo-data`.',
      ],
      troubleshooting: [
        {
          symptom: 'Error response from daemon: volume is in use',
          cause: 'Container `mongo` was not removed before calling `docker volume rm mongo-data`.',
          fix: 'Run `docker rm -f mongo` first, then `docker volume rm mongo-data`.',
        },
      ],
      keyTakeaways: [
        'Teardown order is: containers -> network & volumes -> custom images.',
        'Named volumes require explicit deletion (`docker volume rm`), protecting databases from accidental data loss.',
      ],
    },
  ],
};
