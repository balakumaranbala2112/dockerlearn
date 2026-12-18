import type { GuidedProject } from './types';

export const PROJECT_06: GuidedProject = {
  id: 'lab-06',
  slug: 'compose',
  number: '06',
  title: 'Docker Compose',
  level: 'Intermediate',
  summary:
    'Replace multi-line docker run commands with a declarative compose.yaml managing a Node.js + PostgreSQL stack, .env configuration, pg_isready healthchecks, service_healthy gating, and durable volume persistence.',
  outcomeSummary:
    'You will run a full Node.js + PostgreSQL 16 stack with one command, watch service_healthy startup gating, query Postgres via docker compose exec, and prove data survives docker compose down.',
  estimatedMinutes: 28,
  prerequisites: ['Project 04: Node.js + MongoDB'],
  relatedDoc: '/docs/docker-compose/docker-compose-architecture',
  learningObjectives: [
    'Separate local secrets cleanly into `.env` while committing `.env.example` and `.gitignore`.',
    'Declare PostgreSQL `16-alpine` with a top-level named volume `pgdata` and `pg_isready` healthcheck.',
    'Gate API startup on `condition: service_healthy` rather than raw container start order.',
    'Validate configuration, inspect startup logs, query Postgres via `docker compose exec`, and verify data persistence.',
  ],
  finalConcepts: [
    'Declarative `compose.yaml` + `.env` variable interpolation',
    'Top-level `volumes:` registry surviving `docker compose down`',
    'True application readiness (`healthcheck` + `condition: service_healthy`)',
    'Automatic stack bridge DNS by YAML service key name',
  ],
  steps: [
    {
      id: 'p6-s1',
      title: 'Create the workspace, .gitignore, .env.example, and .env',
      intro:
        'Typing database passwords directly inside `compose.yaml` leaks credentials when committed to Git. Storing real local values in `.env` while committing `.env.example` and `.gitignore` keeps secrets safe.',
      goal: 'Create `compose-lab/` containing `.gitignore`, `.env.example`, and local `.env`.',
      whyItMatters:
        'Teammates clone `.env.example` into their own `.env` and override ports or passwords without ever touching tracked YAML files.',
      prerequisites: 'Docker Engine with Compose v2 (`docker compose version`) running locally.',
      whereToRun: 'Your local terminal in a parent folder where you keep projects.',
      beforeYouStart: [
        'Verify `docker compose version` prints v2.x (`docker compose`, space instead of legacy hyphen).',
      ],
      language: 'text',
      filename: '.env',
      commandOrCode: `POSTGRES_USER=app
POSTGRES_PASSWORD=localdevpass
POSTGRES_DB=app
API_PORT=3000`,
      files: [
        {
          path: '.gitignore',
          language: 'text',
          content: `.env
node_modules
*.log`,
          explanation: [
            { lines: '.env', note: 'Prevents local credentials from ever being staged or pushed to Git.' },
          ],
        },
        {
          path: '.env.example',
          language: 'text',
          content: `POSTGRES_USER=app
POSTGRES_PASSWORD=replace_with_local_password
POSTGRES_DB=app
API_PORT=3000`,
          explanation: [
            { lines: 'POSTGRES_PASSWORD', note: 'Documents required environment keys safely without committing real secrets.' },
          ],
        },
        {
          path: '.env',
          language: 'text',
          content: `POSTGRES_USER=app
POSTGRES_PASSWORD=localdevpass
POSTGRES_DB=app
API_PORT=3000`,
          explanation: [
            { lines: 'POSTGRES_* & API_PORT', note: 'Loaded automatically by `docker compose` when run inside `compose-lab/`.' },
          ],
        },
      ],
      commands: [
        {
          label: 'Create compose-lab workspace',
          command: 'mkdir -p compose-lab/api && cd compose-lab',
          windowsCommand: 'New-Item -ItemType Directory -Force -Path compose-lab\\api | Out-Null; Set-Location compose-lab',
          explanation: 'Creates the root project folder and `api/` subdirectory, then enters `compose-lab`.',
          expectedOutput: '(Prompt changes into compose-lab)',
        },
        {
          label: 'Confirm hidden dotfiles are saved',
          command: 'ls -la',
          windowsCommand: 'Get-ChildItem -Force',
          explanation: 'Verifies `.env`, `.env.example`, and `.gitignore` exist inside `compose-lab/`.',
          expectedOutput: `.env
.env.example
.gitignore
api`,
        },
      ],
      commandBreakdown: [
        { token: 'POSTGRES_USER / POSTGRES_PASSWORD / POSTGRES_DB', meaning: 'Used by both Postgres initialization and the API `DATABASE_URL`.' },
        { token: 'API_PORT=3000', meaning: 'Allows anyone with a busy port 3000 to switch to e.g. `3001` in `.env`.' },
      ],
      expectedOutput: `.env
.env.example
.gitignore
api`,
      outputExplanation: 'Docker Compose automatically reads `.env` from the current directory.',
      whatThisDoes:
        'Sets up safe secret hygiene before writing any container definitions.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: '`.gitignore` protects `.env` while `.env.example` documents keys for teammates.',
        highlightLabel: '.env + .gitignore',
      },
      doneWhen: [
        '`compose-lab/.gitignore`, `.env.example`, and `.env` are saved.',
      ],
      checkpoint: {
        question: 'Which filename does `docker compose` load automatically in your project folder for `${VAR}` substitution?',
        options: [
          'docker.env',
          '.env',
          'compose.secrets',
        ],
        correctIndex: 1,
        explanation: 'Compose reads `.env` from the project directory automatically.',
      },
      keyTakeaways: [
        'Keep secrets out of `compose.yaml` using `.env` interpolation.',
        'Always commit `.env.example` and ignore `.env` in `.gitignore`.',
      ],
      nextStepHint: 'Create the Node.js + PostgreSQL API source code and Dockerfile inside `api/`.',
    },
    {
      id: 'p6-s2',
      title: 'Create the Node.js + PostgreSQL API files',
      intro:
        'Build a lightweight Express + `pg` API that auto-creates a `tasks` table on startup and exposes `/health` and `/tasks` endpoints.',
      goal: 'Create `api/package.json`, `api/server.js`, and `api/Dockerfile` inside `compose-lab/api/`.',
      whyItMatters:
        'Having a real Postgres-backed API lets us watch healthcheck gating, SQL queries, and volume persistence end-to-end.',
      prerequisites: 'Step 01 completed inside `compose-lab/`.',
      whereToRun: 'Save these files inside `compose-lab/api/`.',
      language: 'javascript',
      filename: 'api/server.js',
      commandOrCode: `import express from 'express';
import pg from 'pg';

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 3000);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(express.json());

async function initDb() {
  await pool.query(\`
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  \`);
  console.log('Postgres schema ready');
}

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ready' });
  } catch (err) {
    res.status(503).json({ status: 'error', message: err.message });
  }
});

app.get('/tasks', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, title, created_at FROM tasks ORDER BY id DESC');
    res.json({ count: rows.length, tasks: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/tasks', async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }
    const { rows } = await pool.query(
      'INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, created_at',
      [title]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

initDb()
  .then(() => {
    const server = app.listen(port, '0.0.0.0', () => {
      console.log(\`API listening on :\${port}\`);
    });
    const shutdown = async () => {
      await pool.end();
      server.close(() => process.exit(0));
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  })
  .catch((err) => {
    console.error('Database initialization failed:', err);
    process.exit(1);
  });`,
      files: [
        {
          path: 'api/package.json',
          language: 'json',
          content: `{
  "name": "compose-postgres-api",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.21.2",
    "pg": "^8.13.1"
  }
}`,
          explanation: [
            { lines: 'pg', note: 'Pure JS PostgreSQL client (`node-postgres`) with connection pooling.' },
          ],
        },
        {
          path: 'api/server.js',
          language: 'javascript',
          content: `import express from 'express';
import pg from 'pg';

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 3000);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(express.json());

async function initDb() {
  await pool.query(\`
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  \`);
  console.log('Postgres schema ready');
}

app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ready' });
  } catch (err) {
    res.status(503).json({ status: 'error', message: err.message });
  }
});

app.get('/tasks', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, title, created_at FROM tasks ORDER BY id DESC');
    res.json({ count: rows.length, tasks: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/tasks', async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }
    const { rows } = await pool.query(
      'INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, created_at',
      [title]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

initDb()
  .then(() => {
    const server = app.listen(port, '0.0.0.0', () => {
      console.log(\`API listening on :\${port}\`);
    });
    const shutdown = async () => {
      await pool.end();
      server.close(() => process.exit(0));
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  })
  .catch((err) => {
    console.error('Database initialization failed:', err);
    process.exit(1);
  });`,
          explanation: [
            { lines: 'initDb()', note: 'Creates `tasks` table immediately on boot, which requires Postgres to already accept SQL.' },
            { lines: 'DATABASE_URL', note: 'Supplied cleanly via `compose.yaml` referencing service host `db`.' },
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
            { lines: 'USER node', note: 'Runs Express as unprivileged UID 1000.' },
          ],
        },
      ],
      commands: [
        {
          label: 'Verify API files inside compose-lab/api',
          command: 'ls -1 api',
          windowsCommand: 'Get-ChildItem -Name api',
          explanation: 'Checks that `Dockerfile`, `package.json`, and `server.js` exist.',
          expectedOutput: `Dockerfile
package.json
server.js`,
        },
      ],
      commandBreakdown: [
        { token: 'initDb()', meaning: 'Runs `CREATE TABLE IF NOT EXISTS tasks` before opening HTTP port 3000.' },
      ],
      expectedOutput: `Dockerfile
package.json
server.js`,
      outputExplanation: 'All three API files are ready for Compose to build.',
      whatThisDoes:
        'Provides a real Node.js service that depends on Postgres readiness at boot time.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: '`api/` holds Express + `pg` server and non-root `Dockerfile`.',
        highlightLabel: 'API Ready',
      },
      doneWhen: [
        '`api/package.json`, `api/server.js`, and `api/Dockerfile` exist inside `compose-lab/api/`.',
      ],
      keyTakeaways: [
        'Because `initDb()` queries Postgres on startup, launching `api` before Postgres is ready would crash without a healthcheck gate.',
      ],
      nextStepHint: 'Declare the `db` service in `compose.yaml` with `pgdata` volume and `pg_isready` healthcheck.',
    },
    {
      id: 'p6-s3',
      title: 'Declare Postgres 16-alpine with pgdata volume and healthcheck',
      intro:
        'A container showing `Up` only means its Linux process started, NOT that PostgreSQL finished initializing databases and sockets. A `healthcheck` teaches Docker when Postgres is truly ready.',
      goal: 'Create `compose.yaml` defining the `db` service (`postgres:16-alpine`), named volume `pgdata`, and `pg_isready` probe.',
      whyItMatters:
        'Without a real healthcheck, `api` launches milliseconds after `db` starts and crashes with `ECONNREFUSED`.',
      prerequisites: '`.env` and `api/` saved inside `compose-lab/`.',
      whereToRun: 'Save as `compose.yaml` in `compose-lab/` (we will add the `api` service in the next step).',
      language: 'yaml',
      filename: 'compose.yaml',
      commandOrCode: `services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: \${POSTGRES_USER:-app}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}
      POSTGRES_DB: \${POSTGRES_DB:-app}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER:-app} -d \${POSTGRES_DB:-app}"]
      interval: 5s
      timeout: 3s
      retries: 5
      start_period: 10s

volumes:
  pgdata:`,
      commandBreakdown: [
        { token: 'pgdata:/var/lib/postgresql/data', meaning: 'Mounts named volume `pgdata` onto Postgres storage directory.' },
        { token: 'volumes: pgdata:', meaning: 'Declares `pgdata` as a Compose-managed persistent volume.' },
        { token: 'pg_isready -U ... -d ...', meaning: 'Polls Postgres every 5s; exit code 0 marks the container `healthy`.' },
      ],
      expectedOutput: '(Saved db service and pgdata volume in compose.yaml)',
      outputExplanation:
        'Notice `${POSTGRES_PASSWORD:?...}` fails fast with a clear message if someone forgets to create `.env`.',
      whatThisDoes:
        'Configures PostgreSQL 16 Alpine with durable storage and an active readiness probe.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Compose tracks `db` transitions (`starting` -> `healthy`) while mounting `pgdata`.',
        highlightLabel: 'db healthcheck',
      },
      doneWhen: [
        '`compose.yaml` contains `db`, `pgdata`, and `healthcheck`.',
      ],
      troubleshooting: [
        {
          symptom: '`Named volume "pgdata" is used in service "db" but no declaration was found`',
          cause: 'Missing top-level `volumes:` key at column 0.',
          fix: 'Ensure `volumes:` and indented `pgdata:` sit at the bottom of `compose.yaml`.',
        },
      ],
      keyTakeaways: [
        'Container process start != database readiness; always declare `healthcheck` on stateful services.',
      ],
      nextStepHint: 'Add the `api` service gated on `condition: service_healthy`.',
    },
    {
      id: 'p6-s4',
      title: 'Add the api service gated by service_healthy',
      intro:
        'Update `compose.yaml` with the `api` service. Compose automatically creates one private bridge network so `api` connects to `@db:5432` by YAML service name.',
      goal: 'Complete `compose.yaml` with `api` (`build: ./api`), `${API_PORT:-3000}:3000`, and `depends_on: db: condition: service_healthy`.',
      whyItMatters:
        '`condition: service_healthy` eliminates startup race conditions declaratively without hacky sleep loops.',
      prerequisites: 'Step 03 completed inside `compose-lab/`.',
      whereToRun: 'Replace `compose.yaml` in `compose-lab/` with the complete file below.',
      language: 'yaml',
      filename: 'compose.yaml',
      commandOrCode: `services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: \${POSTGRES_USER:-app}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}
      POSTGRES_DB: \${POSTGRES_DB:-app}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER:-app} -d \${POSTGRES_DB:-app}"]
      interval: 5s
      timeout: 3s
      retries: 5
      start_period: 10s

  api:
    build: ./api
    restart: unless-stopped
    ports:
      - "\${API_PORT:-3000}:3000"
    environment:
      PORT: 3000
      DATABASE_URL: postgres://\${POSTGRES_USER:-app}:\${POSTGRES_PASSWORD}@db:5432/\${POSTGRES_DB:-app}
    depends_on:
      db:
        condition: service_healthy

volumes:
  pgdata:`,
      files: [
        {
          path: 'compose.yaml',
          language: 'yaml',
          content: `services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: \${POSTGRES_USER:-app}
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?POSTGRES_PASSWORD is required}
      POSTGRES_DB: \${POSTGRES_DB:-app}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER:-app} -d \${POSTGRES_DB:-app}"]
      interval: 5s
      timeout: 3s
      retries: 5
      start_period: 10s

  api:
    build: ./api
    restart: unless-stopped
    ports:
      - "\${API_PORT:-3000}:3000"
    environment:
      PORT: 3000
      DATABASE_URL: postgres://\${POSTGRES_USER:-app}:\${POSTGRES_PASSWORD}@db:5432/\${POSTGRES_DB:-app}
    depends_on:
      db:
        condition: service_healthy

volumes:
  pgdata:`,
          explanation: [
            { lines: 'build: ./api', note: 'Builds the Dockerfile inside `./api` automatically during `up --build`.' },
            { lines: '@db:5432', note: 'Resolves `db` via Compose’s built-in bridge DNS.' },
            { lines: 'condition: service_healthy', note: 'Blocks `api` creation until `db` passes `pg_isready`.' },
          ],
        },
      ],
      commandBreakdown: [
        { token: 'build: ./api', meaning: 'Points Compose to the `api/` build context containing `Dockerfile`.' },
        { token: 'condition: service_healthy', meaning: 'Holds `api` until `db` healthcheck succeeds.' },
      ],
      expectedOutput: '(Complete compose.yaml saved in compose-lab/)',
      outputExplanation: 'Your entire multi-container stack is now declared in ~32 lines of YAML.',
      whatThisDoes:
        'Connects `api` and `db` on one project bridge network with strict health-gated startup ordering.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Compose starts `db`, waits for `service_healthy`, then starts `api` targeting `@db:5432`.',
        highlightLabel: 'service_healthy gate',
      },
      doneWhen: [
        'Complete `compose.yaml` contains both `db` and `api` plus `volumes: pgdata:`.',
      ],
      checkpoint: {
        question: 'What does plain `depends_on: [db]` check when no `condition` is specified?',
        options: [
          'It waits until Postgres finishes creating all tables.',
          'It only waits for the `db` container process to start (`Up`), NOT for Postgres readiness.',
          'It runs SQL migrations automatically.',
        ],
        correctIndex: 1,
        explanation: 'Default `depends_on` waits for container start only; `condition: service_healthy` waits for the health probe.',
      },
      keyTakeaways: [
        'Compose creates a dedicated private bridge automatically where services reach each other by YAML service key.',
      ],
      nextStepHint: 'Validate `.env` substitution and YAML syntax using `docker compose config`.',
    },
    {
      id: 'p6-s5',
      title: 'Validate .env and YAML with docker compose config',
      intro:
        'Before starting containers, render the final merged YAML using `docker compose config`. This catches indentation typos and verifies `.env` values resolved properly.',
      goal: 'Validate `compose.yaml` + `.env` using `docker compose config` and `docker compose config -q`.',
      whyItMatters:
        'Running `config` locally and in CI prevents silent variable typos (`${UNDEFINED_VAR}` expanding to empty strings) before deploy.',
      prerequisites: 'Complete `compose.yaml` and `.env` saved in `compose-lab/`.',
      whereToRun: 'Your terminal inside `compose-lab/`.',
      language: 'bash',
      commandOrCode: 'docker compose config -q && docker compose config',
      commands: [
        {
          label: 'Quiet syntax check',
          command: 'docker compose config -q',
          explanation: 'Exits with status 0 if `compose.yaml` and `.env` parse with zero errors.',
          expectedOutput: '(Exits silently with status 0)',
        },
        {
          label: 'Print resolved Compose config',
          command: 'docker compose config',
          explanation: 'Displays the exact interpolated YAML Compose will execute, showing `.env` values expanded.',
          expectedOutput: `name: compose-lab
services:
  api:
    build:
      context: .../compose-lab/api
    depends_on:
      db:
        condition: service_healthy
    environment:
      DATABASE_URL: postgres://app:localdevpass@db:5432/app
...`,
          outputAnnotations: [
            { match: 'name: compose-lab', note: 'Default project name derived from your folder name.' },
            { match: 'DATABASE_URL: postgres://app:localdevpass@db:5432/app', note: 'Proves `.env` variables interpolated cleanly.' },
          ],
          variesNote: 'Absolute file path under `context:` depends on your directory location.',
        },
      ],
      commandBreakdown: [
        { token: 'docker compose config -q', meaning: 'Validates YAML and required variables without printing output.' },
        { token: 'docker compose config', meaning: 'Prints normalized YAML with all `.env` substitutions resolved.' },
      ],
      expectedOutput: 'DATABASE_URL: postgres://app:localdevpass@db:5432/app',
      outputExplanation: 'All `.env` values interpolated cleanly and YAML structure is valid.',
      whatThisDoes:
        'Performs a dry-run parse of `compose.yaml` and `.env` without creating any containers or networks.',
      verifyCommand: 'docker compose config --services',
      verifyOutput: `api
db`,
      verifyExplanation: 'Lists both parsed service keys cleanly.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: '`docker compose config` validates `.env` interpolation into normalized YAML.',
        highlightLabel: 'Config Valid',
      },
      doneWhen: [
        '`docker compose config -q` exits cleanly with zero errors.',
        '`DATABASE_URL` shows `app:localdevpass@db:5432/app` in `docker compose config`.',
      ],
      troubleshooting: [
        {
          symptom: '`error while interpolating ... POSTGRES_PASSWORD is required`',
          cause: '`.env` is missing or named `.env.txt` on Windows.',
          fix: 'Ensure the file is named `.env` exactly inside `compose-lab/`.',
        },
      ],
      keyTakeaways: [
        'Run `docker compose config` whenever debugging `.env` values or YAML indentation.',
      ],
      nextStepHint: 'Build and launch the entire stack detached with `docker compose up -d --build`.',
    },
    {
      id: 'p6-s6',
      title: 'Launch detached with docker compose up -d --build',
      intro:
        'Now execute one command to create the stack network, provision `pgdata`, build `./api`, boot `db`, wait for `pg_isready` health, and launch `api`.',
      goal: 'Start the stack in the background via `docker compose up -d --build`.',
      whyItMatters:
        '`--build` guarantees Compose rebuilds the `api` image whenever source files or dependencies change.',
      prerequisites: 'Config validated in Step 05.',
      whereToRun: 'Your terminal inside `compose-lab/`.',
      language: 'bash',
      commandOrCode: 'docker compose up -d --build',
      commands: [
        {
          label: 'Build and start Compose stack detached',
          command: 'docker compose up -d --build',
          explanation: 'Builds `api`, creates network & `pgdata`, waits for `db` Healthy, then starts `api`.',
          expectedOutput: `[+] Running 4/4
 ✔ Network compose-lab_default  Created
 ✔ Volume "compose-lab_pgdata"  Created
 ✔ Container compose-lab-db-1   Healthy
 ✔ Container compose-lab-api-1  Started`,
          outputAnnotations: [
            { match: 'Container compose-lab-db-1   Healthy', note: 'Compose paused here until `pg_isready` exited 0.' },
            { match: 'Container compose-lab-api-1  Started', note: 'Launched only after `db-1` transitioned to `Healthy`.' },
          ],
          variesNote: 'Project prefix (`compose-lab`) matches your parent folder name.',
        },
      ],
      commandBreakdown: [
        { token: 'up -d', meaning: 'Creates and starts all services detached in the background.' },
        { token: '--build', meaning: 'Builds `./api` image before starting containers.' },
      ],
      expectedOutput: `[+] Running 4/4
 ✔ Network compose-lab_default  Created
 ✔ Volume "compose-lab_pgdata"  Created
 ✔ Container compose-lab-db-1   Healthy
 ✔ Container compose-lab-api-1  Started`,
      outputExplanation: 'All four Compose resources provisioned cleanly in dependency order.',
      whatThisDoes:
        'Automates network creation, volume mounting, image building, health polling, and container startup in one command.',
      verifyCommand: 'docker compose ps',
      verifyOutput: `NAME                IMAGE                SERVICE   STATUS
compose-lab-api-1   compose-lab-api      api       Up 5 seconds
compose-lab-db-1    postgres:16-alpine   db        Up 12 seconds (healthy)`,
      verifyExplanation: 'Confirms both containers are Up and `db` is marked `(healthy)`.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Network `compose-lab_default`, volume `pgdata`, healthy `db`, and `api` running.',
        highlightLabel: '4/4 Stack Up',
      },
      doneWhen: [
        '`docker compose up -d --build` prints `4/4` with `db-1 Healthy` and `api-1 Started`.',
      ],
      keyTakeaways: [
        'Pass `--build` whenever `api/` files or `Dockerfile` change.',
      ],
      nextStepHint: 'Inspect container statuses and follow startup logs to observe healthcheck timing.',
    },
    {
      id: 'p6-s7',
      title: 'Observe service_healthy startup order and stream logs',
      intro:
        'Verify with `docker compose ps` and `docker compose logs` that `db` initialized cleanly before `api` ran `CREATE TABLE IF NOT EXISTS tasks`.',
      goal: 'Check container states via `docker compose ps` and inspect interleaved logs with `docker compose logs`.',
      whyItMatters:
        'Reading combined project logs confirms startup ordering without manually tracking container IDs.',
      prerequisites: 'Stack running from Step 06.',
      whereToRun: 'Your terminal inside `compose-lab/`.',
      language: 'bash',
      commandOrCode: 'docker compose ps && docker compose logs --tail 20 api db',
      commands: [
        {
          label: 'Inspect service statuses',
          command: 'docker compose ps',
          explanation: 'Shows running containers, health status, and published port mappings for this project.',
          expectedOutput: `NAME                IMAGE                COMMAND                  SERVICE   STATUS                    PORTS
compose-lab-api-1   compose-lab-api      "docker-entrypoint.s..." api       Up 15 seconds             0.0.0.0:3000->3000/tcp
compose-lab-db-1    postgres:16-alpine   "docker-entrypoint.s..." db        Up 22 seconds (healthy)   5432/tcp`,
          outputAnnotations: [
            { match: 'Up 22 seconds (healthy)', note: '`db` started earlier and reached `(healthy)` before `api` launched.' },
            { match: '5432/tcp', note: 'Internal only: Postgres is NOT exposed on the host.' },
          ],
        },
        {
          label: 'Stream or inspect combined logs (press Ctrl+C to exit -f)',
          command: 'docker compose logs -f --tail 20',
          explanation: 'Streams color-coded interleaved logs from `db` and `api`; press Ctrl+C when done watching.',
          expectedOutput: `db-1   | database system is ready to accept connections
api-1  | Postgres schema ready
api-1  | API listening on :3000`,
        },
      ],
      commandBreakdown: [
        { token: 'docker compose logs -f --tail 20', meaning: 'Follows recent stdout/stderr from all services in the stack.' },
      ],
      expectedOutput: `db-1   | database system is ready to accept connections
api-1  | Postgres schema ready
api-1  | API listening on :3000`,
      outputExplanation: 'Notice `api-1` printed `Postgres schema ready` on its very first boot attempt with zero retries or crashes.',
      whatThisDoes:
        'Proves `condition: service_healthy` delayed `api` until Postgres accepted SQL connections.',
      verifyCommand: 'docker compose logs --tail 10 api',
      verifyOutput: `api-1  | Postgres schema ready
api-1  | API listening on :3000`,
      verifyExplanation: 'Confirms `api` initialized the `tasks` table cleanly.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: '`db` logs `ready to accept connections` strictly before `api` runs `initDb()`.',
        highlightLabel: 'Order Observed',
      },
      doneWhen: [
        '`db` status shows `(healthy)`.',
        '`api` logs show `Postgres schema ready` and `API listening on :3000`.',
      ],
      keyTakeaways: [
        'Use `docker compose logs -f` to follow all services in one terminal during development.',
      ],
      nextStepHint: 'Send HTTP requests to `api` to store tasks inside PostgreSQL.',
    },
    {
      id: 'p6-s8',
      title: 'Test API endpoints writing to PostgreSQL',
      intro:
        'Send `/health`, `POST /tasks`, and `GET /tasks` requests to port 3000 to insert real rows into PostgreSQL.',
      goal: 'Create a task row via `POST /tasks` and read it back via `GET /tasks`.',
      whyItMatters:
        'Creating real database rows lets us verify SQL state directly in Postgres and prove persistence across container destruction.',
      prerequisites: 'Stack healthy from Step 07.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'curl -s http://localhost:3000/health',
      commands: [
        {
          label: 'Check API and DB health endpoint',
          command: 'curl -s http://localhost:3000/health',
          windowsCommand: 'curl.exe -s http://localhost:3000/health',
          explanation: 'Triggers `SELECT 1` inside PostgreSQL and returns JSON readiness.',
          expectedOutput: '{"status":"ok","db":"ready"}',
        },
        {
          label: 'Insert a task into PostgreSQL',
          command: 'curl -s -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d \'{"title":"Verify Compose persistence"}\'',
          windowsCommand: 'curl.exe -s -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d "{\\"title\\":\\"Verify Compose persistence\\"}"',
          explanation: 'Inserts a row into the `tasks` table and returns the inserted record.',
          expectedOutput: '{"id":1,"title":"Verify Compose persistence","created_at":"2026-..."}',
          variesNote: 'Timestamp `created_at` reflects current UTC time.',
        },
        {
          label: 'Fetch tasks from API',
          command: 'curl -s http://localhost:3000/tasks',
          windowsCommand: 'curl.exe -s http://localhost:3000/tasks',
          explanation: 'Reads saved rows back from PostgreSQL.',
          expectedOutput: '{"count":1,"tasks":[{"id":1,"title":"Verify Compose persistence","created_at":"2026-..."}]}',
        },
      ],
      commandBreakdown: [
        { token: 'POST /tasks', meaning: 'Runs parameterized `INSERT INTO tasks (title) VALUES ($1)` inside Postgres.' },
      ],
      expectedOutput: '{"count":1,"tasks":[{"id":1,"title":"Verify Compose persistence","created_at":"..."}]}',
      outputExplanation: 'Task #1 is now committed inside PostgreSQL on named volume `pgdata`.',
      whatThisDoes:
        'Writes durable SQL data to the `pgdata` volume through the `api` -> `db` bridge connection.',
      verifyCommand: 'curl -s http://localhost:3000/tasks',
      verifyOutput: '{"count":1,"tasks":[...]}',
      verifyExplanation: 'Confirms `count` is 1.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: '`api` writes `id=1` row across bridge DNS `@db:5432` into `pgdata`.',
        highlightLabel: 'Row #1 Saved',
      },
      doneWhen: [
        '`/health` returns `{"status":"ok","db":"ready"}`.',
        '`GET /tasks` shows `"count":1`.',
      ],
      keyTakeaways: [
        'Compose service names (`db`) work directly inside connection strings like `DATABASE_URL`.',
      ],
      nextStepHint: 'Query PostgreSQL directly inside the `db` container using `docker compose exec`.',
    },
    {
      id: 'p6-s9',
      title: 'Query Postgres directly with docker compose exec',
      intro:
        'Even though port 5432 is NOT published on your laptop, you can run `psql` directly inside the `db` service with `docker compose exec`.',
      goal: 'Execute a live SQL `SELECT` inside `db` via `docker compose exec db psql`.',
      whyItMatters:
        '`docker compose exec` lets you inspect tables, run migrations, or debug queries without exposing database ports publicly.',
      prerequisites: 'Row #1 saved in Step 08.',
      whereToRun: 'Your terminal inside `compose-lab/`.',
      language: 'bash',
      commandOrCode: 'docker compose exec db psql -U app -d app -c "SELECT id, title FROM tasks;"',
      commands: [
        {
          label: 'Run psql query inside db container',
          command: 'docker compose exec db psql -U app -d app -c "SELECT id, title FROM tasks;"',
          explanation: 'Executes `psql` inside the running `db` service and prints rows from `tasks`.',
          expectedOutput: ` id |           title
----+----------------------------
  1 | Verify Compose persistence
(1 row)`,
        },
      ],
      commandBreakdown: [
        { token: 'docker compose exec db', meaning: 'Targets service key `db` without needing the full container name `compose-lab-db-1`.' },
        { token: 'psql -U app -d app -c "..."', meaning: 'Connects locally over Unix socket inside Postgres and runs one SQL query.' },
      ],
      expectedOutput: `(1 row)`,
      outputExplanation: 'PostgreSQL confirms row `1` sits committed inside table `tasks`.',
      whatThisDoes:
        'Uses Compose service lookup to run an administrative `psql` command inside the isolated database container.',
      verifyCommand: 'docker compose exec db psql -U app -d app -tAc "SELECT COUNT(*) FROM tasks;"',
      verifyOutput: '1',
      verifyExplanation: 'Returns the exact row count directly from PostgreSQL.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: '`docker compose exec db psql` inspects `tasks` inside private `db` container.',
        highlightLabel: 'psql via exec',
      },
      doneWhen: [
        '`psql` prints row `1 | Verify Compose persistence`.',
      ],
      keyTakeaways: [
        'Use `docker compose exec <service>` for DB inspection instead of publishing `-p 5432:5432`.',
      ],
      nextStepHint: 'Test `docker compose down` and `up -d` to prove named volume `pgdata` survives teardown.',
    },
    {
      id: 'p6-s10',
      title: 'Prove data persists across docker compose down and up -d',
      intro:
        'Destroy both containers and the bridge network with `docker compose down`, then bring the stack back up and confirm task #1 is still there.',
      goal: 'Run `docker compose down`, verify `pgdata` still exists, run `docker compose up -d`, and confirm `/tasks` still returns row #1.',
      whyItMatters:
        'Understanding that `docker compose down` deletes containers while keeping named volumes gives you confidence to upgrade images safely.',
      prerequisites: 'Row #1 verified in Step 09.',
      whereToRun: 'Your terminal inside `compose-lab/`.',
      language: 'bash',
      commandOrCode: 'docker compose down && docker compose up -d --wait && curl -s http://localhost:3000/tasks',
      commands: [
        {
          label: 'Tear down containers and network (keep pgdata)',
          command: 'docker compose down',
          explanation: 'Stops and deletes `api-1`, `db-1`, and `compose-lab_default` while preserving `compose-lab_pgdata`.',
          expectedOutput: `[+] Running 3/3
 ✔ Container compose-lab-api-1  Removed
 ✔ Container compose-lab-db-1   Removed
 ✔ Network compose-lab_default  Removed`,
          outputAnnotations: [
            { match: 'Running 3/3', note: 'Notice `pgdata` is NOT listed as removed.' },
          ],
        },
        {
          label: 'Verify pgdata volume survived on disk',
          command: 'docker volume ls --filter "name=pgdata"',
          explanation: 'Confirms the named Postgres volume remains intact while containers are gone.',
          expectedOutput: `DRIVER    VOLUME NAME
local     compose-lab_pgdata`,
        },
        {
          label: 'Recreate stack and query /tasks',
          command: 'docker compose up -d --wait && curl -s http://localhost:3000/tasks',
          windowsCommand: 'docker compose up -d --wait; curl.exe -s http://localhost:3000/tasks',
          explanation: 'Recreates fresh `db` and `api` containers re-attaching `pgdata`, then verifies row #1 survived.',
          expectedOutput: '{"count":1,"tasks":[{"id":1,"title":"Verify Compose persistence","created_at":"2026-..."}]}',
        },
      ],
      commandBreakdown: [
        { token: 'docker compose down', meaning: 'Removes containers and project network; preserves named volumes.' },
        { token: '--wait', meaning: 'Waits for `db` healthy and `api` started before returning prompt.' },
      ],
      expectedOutput: '{"count":1,"tasks":[{"id":1,"title":"Verify Compose persistence","created_at":"..."}]}',
      outputExplanation: 'Fresh containers booted cleanly onto existing `pgdata` with zero data loss.',
      whatThisDoes:
        'Demonstrates stateless container replacement backed by stateful named volume `pgdata`.',
      verifyCommand: 'curl -s http://localhost:3000/tasks',
      verifyOutput: '{"count":1,"tasks":[...]}',
      verifyExplanation: 'Confirms row #1 survived full container destruction.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Containers recreated from scratch; `pgdata` re-mounts with row #1 intact.',
        highlightLabel: 'Persistence Proven',
      },
      doneWhen: [
        '`docker compose down` removed 3 resources (leaving `pgdata`).',
        'After `docker compose up -d --wait`, `/tasks` still returns `"count":1`.',
      ],
      keyTakeaways: [
        'Containers are disposable; named volumes (`pgdata`) persist across `docker compose down` and upgrades.',
      ],
      nextStepHint: 'Perform final teardown and learn the critical `down -v` warning.',
    },
    {
      id: 'p6-s11',
      title: 'Safe teardown and the down -v volume reset warning',
      intro:
        'Finish the lab by cleanly stopping the stack, and understand when (and when NEVER) to pass `-v` to `docker compose down`.',
      goal: 'Run `docker compose down` for safe cleanup, and know what `docker compose down -v` destroys.',
      whyItMatters:
        'Running `docker compose down -v` in production wipes every named database volume (`pgdata`) immediately with no undo prompt.',
      prerequisites: 'Step 10 completed.',
      whereToRun: 'Your terminal inside `compose-lab/`.',
      language: 'bash',
      commandOrCode: 'docker compose down',
      commands: [
        {
          label: 'Safe teardown (preserves database volume)',
          command: 'docker compose down',
          explanation: 'Stops and removes containers + network while keeping `compose-lab_pgdata` safe on disk.',
          expectedOutput: `[+] Running 3/3
 ✔ Container compose-lab-api-1  Removed
 ✔ Container compose-lab-db-1   Removed
 ✔ Network compose-lab_default  Removed`,
        },
        {
          label: 'Optional full reset (WARNING: wipes database volume!)',
          command: 'docker compose down -v',
          explanation: 'Use ONLY in local development when you intentionally want to wipe `pgdata` and start with a blank database.',
          expectedOutput: `[+] Running 4/4
 ✔ Container compose-lab-api-1  Removed
 ✔ Container compose-lab-db-1   Removed
 ✔ Volume compose-lab_pgdata    Removed
 ✔ Network compose-lab_default  Removed`,
          outputAnnotations: [
            { match: 'Volume compose-lab_pgdata    Removed', note: 'Destructive: all PostgreSQL tables and rows inside `pgdata` are permanently deleted.' },
          ],
        },
      ],
      commandBreakdown: [
        { token: 'docker compose down', meaning: 'Safe everyday teardown keeping named volumes intact.' },
        { token: '-v / --volumes', meaning: 'Destructive flag that also deletes declared named volumes (`pgdata`).' },
      ],
      expectedOutput: `[+] Running 3/3 ... Removed`,
      outputExplanation: 'Host port 3000 is free again and all lab containers are removed.',
      whatThisDoes:
        'Cleans up runtime resources while leaving you in full control of database volume retention.',
      verifyCommand: 'docker compose ps',
      verifyOutput: '(Empty list: zero running Compose containers for this project)',
      verifyExplanation: 'Confirms all containers for `compose-lab` are stopped and removed.',
      cleanup: 'Run `docker compose down -v` only if you want to remove `compose-lab_pgdata` as well.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: '`down` removes containers & bridge safely; `-v` additionally wipes `pgdata`.',
        highlightLabel: 'down vs down -v',
      },
      doneWhen: [
        '`docker compose ps` shows zero running containers.',
      ],
      checkpoint: {
        question: 'Which command stops Compose containers AND permanently deletes the named `pgdata` volume?',
        options: [
          'docker compose down',
          'docker compose down -v',
          'docker compose stop',
        ],
        correctIndex: 1,
        explanation: 'Default `docker compose down` preserves named volumes safely; adding `-v` deletes them.',
      },
      keyTakeaways: [
        'Never run `docker compose down -v` against a production database stack.',
      ],
    },
  ],
};
