import type { GuidedProject } from './types';

export const PROJECT_06: GuidedProject = {
  id: 'lab-06',
  slug: 'compose',
  number: '06',
  title: 'Docker Compose',
  level: 'Intermediate',
  summary:
    'Replace long multi-line docker run commands with a clean declarative compose.yaml supporting .env configuration, readiness healthchecks, depends_on gating, and one-command lifecycle management.',
  estimatedMinutes: 20,
  prerequisites: ['Project 04: Node.js + MongoDB'],
  relatedDoc: '/docs/docker-compose/docker-compose-architecture',
  learningObjectives: [
    'Separate local secrets cleanly into `.env` outside `compose.yaml`.',
    'Declare a Postgres database with a top-level named volume and `pg_isready` healthcheck.',
    'Gate API startup on `condition: service_healthy` rather than raw container start order.',
    'Validate, start, inspect logs, and tear down a Compose stack safely.',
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
      title: 'Create a .env file for local configuration',
      intro:
        'Typing passwords directly inside `compose.yaml` leaks secrets when committed to Git. Storing values in `.env` keeps secrets local while keeping `compose.yaml` portable.',
      goal: 'Create a `.env` file defining `POSTGRES_USER`, `DB_PASSWORD`, and `API_PORT`.',
      whyItMatters:
        'Teams commit `compose.yaml` and a safe `.env.example` template while `.env` stays listed in `.gitignore`.',
      prerequisites: 'A project directory containing your API `Dockerfile`.',
      whereToRun: 'Save as `.env` inside the project root directory.',
      language: 'text',
      filename: '.env',
      commandOrCode: `POSTGRES_USER=app
DB_PASSWORD=localdevpass
API_PORT=3000`,
      commandBreakdown: [
        { token: 'POSTGRES_USER / DB_PASSWORD', meaning: 'Injected into both Postgres initialization and API connection URLs.' },
        { token: 'API_PORT=3000', meaning: 'Allows teammates with busy port 3000 to override the host port in their own `.env`.' },
      ],
      expectedOutput: '(Saved local .env file; confirm .env is listed inside .gitignore)',
      outputExplanation:
        'Docker Compose automatically detects `.env` in the same folder whenever `docker compose` executes.',
      whatThisDoes:
        'Substitutes `${VAR}` placeholders inside `compose.yaml` dynamically at compose-parse time without hardcoding credentials.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Local `.env` injects configuration cleanly into committed `compose.yaml`.',
      },
      commonError: {
        symptom: 'Real `.env` passwords accidentally staged in Git alongside `compose.yaml`',
        fix: 'Add `.env` to `.gitignore` immediately and commit `.env.example` with non-secret placeholder defaults instead.',
      },
      keyTakeaways: [
        'Keep secrets out of `compose.yaml` via `.env` interpolation.',
      ],
      nextStepHint: 'Declare the PostgreSQL service, persistent `pgdata` volume, and `pg_isready` healthcheck.',
      checkpoint: {
        question: 'Which filename does `docker compose` look for automatically in your project folder for `${VAR}` substitution?',
        options: [
          'docker.env',
          '.env',
          'compose.secrets',
        ],
        correctIndex: 1,
        explanation: 'Compose loads `.env` from the project directory automatically.',
      },
    },
    {
      id: 'p6-s2',
      title: 'Declare Postgres with a named volume and healthcheck',
      intro:
        'Wait! A container showing status `Up` only means its Linux process started, NOT that PostgreSQL finished booting and initialized tables. Adding a `healthcheck` teaches Docker when Postgres is truly ready.',
      goal: 'Define `db` inside `compose.yaml` using `pgdata` storage and a `pg_isready` readiness probe.',
      whyItMatters:
        'Without a real healthcheck, API containers boot milliseconds after Postgres starts and immediately crash with connection refused.',
      prerequisites: '`.env` saved in current directory.',
      whereToRun: 'Save as `compose.yaml` in your project root directory (API added in Step 03).',
      language: 'yaml',
      filename: 'compose.yaml (db section)',
      commandOrCode: `services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: \${POSTGRES_USER:-app}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER:-app}"]
      interval: 5s
      timeout: 3s
      retries: 5
      start_period: 10s

volumes:
  pgdata:`,
      commandBreakdown: [
        { token: 'volumes: pgdata:/var/lib/postgresql/data', meaning: 'Mounts named volume `pgdata` onto PostgreSQL’s internal storage folder.' },
        { token: 'top-level volumes: pgdata:', meaning: 'Registers `pgdata` with Compose so it is managed as a persistent Docker volume rather than a folder path.' },
        { token: 'healthcheck: pg_isready ...', meaning: 'Runs PostgreSQL readiness check every 5s up to 5 retries; exit code 0 marks container `healthy`.' },
      ],
      expectedOutput: '(db service + pgdata volume + healthcheck written cleanly)',
      outputExplanation:
        'Notice `${POSTGRES_USER:-app}` means "use `POSTGRES_USER` from `.env`, or default cleanly to `app`".',
      whatThisDoes:
        'Tells Compose to create a durable volume and poll `pg_isready` inside `db` so downstream services know the exact millisecond SQL queries work.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Compose provisions `pgdata` and tracks `db` transitions: `starting` -> `healthy`.',
        highlightLabel: 'db healthcheck',
      },
      commonError: {
        symptom: '`Named volume "pgdata" must be declared` error when starting Compose',
        fix: 'Add `pgdata:` under the top-level `volumes:` key at the bottom of `compose.yaml`.',
      },
      keyTakeaways: [
        'Container start != database readiness; always add a `healthcheck` for stateful dependencies.',
      ],
      nextStepHint: 'Add the `api` service configured to wait cleanly for `db` `service_healthy`.',
    },
    {
      id: 'p6-s3',
      title: 'Add the API service gated by service_healthy',
      intro:
        'Now declare the `api` service directly beneath `db` inside `compose.yaml`. Compose creates a shared bridge network automatically so `api` connects to host `db` by service name.',
      goal: 'Add `api` with `build: .`, port `${API_PORT:-3000}:3000`, `DATABASE_URL` pointing to `@db:5432`, and `condition: service_healthy`.',
      whyItMatters:
        '`condition: service_healthy` eliminates startup race conditions cleanly without custom sleep scripts.',
      prerequisites: 'Existing `compose.yaml` with `db` section saved.',
      whereToRun: 'Append `api:` under `services:` in your `compose.yaml` file.',
      language: 'yaml',
      filename: 'compose.yaml (api service)',
      commandOrCode: `  api:
    build: .
    ports:
      - "\${API_PORT:-3000}:3000"
    environment:
      DATABASE_URL: postgres://\${POSTGRES_USER:-app}:\${DB_PASSWORD}@db:5432/\${POSTGRES_USER:-app}
    depends_on:
      db:
        condition: service_healthy`,
      commandBreakdown: [
        { token: 'build: .', meaning: 'Tells Compose to build your API image directly from the local `Dockerfile`.' },
        { token: '@db:5432', meaning: 'Resolves `db` automatically via Compose’s built-in stack DNS.' },
        { token: 'condition: service_healthy', meaning: 'Holds `api` back until `db` passes its `pg_isready` probe.' },
      ],
      expectedOutput: '(Complete compose.yaml with db + api + volumes ready)',
      outputExplanation:
        'Your entire multi-container architecture now lives cleanly inside ~25 lines of version-controlled YAML.',
      whatThisDoes:
        'Wires `api` onto Compose’s project bridge network, sets `DATABASE_URL`, and enforces strict health-gated startup order.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Compose boots `db` first, waits for `healthy`, then launches `api` over stack DNS.',
        highlightLabel: 'service_healthy gate',
      },
      commonError: {
        symptom: 'API attempts connecting to `localhost:5432` and fails',
        fix: 'Replace `localhost` with the YAML service name (`db`) inside `DATABASE_URL`.',
      },
      keyTakeaways: [
        'Every Compose stack automatically receives a private bridge network where services reach each other by YAML key name.',
      ],
      nextStepHint: 'Validate syntax (`docker compose config`) and start the entire stack in one command.',
      checkpoint: {
        question: 'What does plain `depends_on: [db]` check if no `healthcheck` condition is specified?',
        options: [
          'It waits until Postgres finishes creating all tables.',
          'It only waits for the `db` container process to start (`Up`), NOT for Postgres inside to be ready.',
          'It runs SQL migrations automatically.',
        ],
        correctIndex: 1,
        explanation: 'Default `depends_on` checks container launch only; `condition: service_healthy` waits for the health probe.',
      },
    },
    {
      id: 'p6-s4',
      title: 'Validate config and launch the stack with one command',
      intro:
        'Let us validate YAML indentation and `.env` substitutions first using `docker compose config -q`, then provision the entire network, volume, and services in one shot.',
      goal: 'Launch `db` and `api` cleanly via `docker compose up -d --build`.',
      whyItMatters:
        '`--build` ensures your local Dockerfile rebuilds if source files changed since your last run.',
      prerequisites: 'Complete `compose.yaml` + `.env` saved cleanly.',
      whereToRun: 'Your local terminal in the directory holding `compose.yaml`.',
      language: 'bash',
      commandOrCode: 'docker compose up -d --build',
      commandBreakdown: [
        { token: 'docker compose up -d', meaning: 'Creates network, volumes, and services in dependency order detached in the background.' },
        { token: '--build', meaning: 'Rebuilds `build: .` service images if application files changed.' },
      ],
      expectedOutput: `[+] Running 4/4
 ✔ Network project_default  Created
 ✔ Volume "pgdata"           Created
 ✔ Container project-db-1    Healthy
 ✔ Container project-api-1   Started`,
      outputExplanation:
        'Read top-to-bottom: Compose provisioned the network, created `pgdata`, waited until `db-1` became `Healthy`, and finally started `api-1`.',
      whatThisDoes:
        'Executes the entire declarative infrastructure graph deterministically with zero manual port or IP bookkeeping.',
      verifyCommand: 'docker compose config -q && docker compose ps',
      verifyOutput: `NAME            SERVICE   STATUS
project-db-1    db        Up (healthy)
project-api-1   api       Up`,
      verifyExplanation:
        '`config -q` exits 0 when YAML + `.env` parse cleanly; `compose ps` confirms `db` shows `(healthy)`.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'All resources (`project_default`, `pgdata`, healthy `db`, `api`) active cleanly.',
        highlightLabel: '4/4 Ready',
      },
      commonError: {
        symptom: 'Code edits do not show up after running `docker compose up -d`',
        fix: 'Pass `--build` whenever application source files or the `Dockerfile` change.',
      },
      keyTakeaways: [
        'Run `docker compose config` whenever debugging unexpected `.env` values or YAML indentation.',
      ],
      nextStepHint: 'Tail combined service logs and practice tearing down containers while keeping database state safe.',
    },
    {
      id: 'p6-s5',
      title: 'Inspect combined logs and practice safe teardown',
      intro:
        'Compose scopes logs cleanly to your project and cleanly shuts down containers without destroying your database volume.',
      goal: 'Read combined service logs with `docker compose logs`, then stop and remove containers with `docker compose down`.',
      whyItMatters:
        'Knowing the difference between `down` (preserves named volumes) and `down -v` (wipes volumes!) protects against accidental data loss.',
      prerequisites: 'Compose stack active from Step 04.',
      whereToRun: 'Your local terminal inside the folder holding `compose.yaml`.',
      language: 'bash',
      commandOrCode: 'docker compose logs --tail 15 api db && docker compose down',
      commandBreakdown: [
        { token: 'docker compose logs --tail 15 api db', meaning: 'Shows color-coded interleaved recent logs for both `api` and `db`.' },
        { token: 'docker compose down', meaning: 'Stops and removes containers + project bridge network while keeping named volume `pgdata` safe.' },
      ],
      expectedOutput: `[+] Running 3/3
 ✔ Container project-api-1   Removed
 ✔ Container project-db-1    Removed
 ✔ Network project_default   Removed`,
      outputExplanation:
        'Notice `pgdata` does NOT appear in the removed list: Compose intentionally preserves declared named volumes by default.',
      whatThisDoes:
        'Tears down runtime containers and frees host port 3000 while keeping Postgres files stored safely in `pgdata` for your next `docker compose up -d`.',
      verifyCommand: 'docker volume ls --filter "name=pgdata"',
      verifyOutput: `DRIVER   VOLUME NAME
local    project_pgdata (or pgdata)`,
      verifyExplanation:
        'Confirms persistent database volume survived teardown completely intact.',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Containers & bridge removed cleanly while `pgdata` survives on disk.',
        highlightLabel: 'pgdata preserved',
      },
      keyTakeaways: [
        '`docker compose down` preserves named volumes safely.',
        'Add `-v` (`down -v`) ONLY when you deliberately want a blank database reset.',
      ],
      checkpoint: {
        question: 'Which command stops Compose containers AND deletes the persistent named `pgdata` volume?',
        options: [
          'docker compose down',
          'docker compose down -v',
          'docker compose stop',
        ],
        correctIndex: 1,
        explanation: 'Default `docker compose down` preserves named volumes safely; adding `-v` wipes them.',
      },
    },
  ],
};
