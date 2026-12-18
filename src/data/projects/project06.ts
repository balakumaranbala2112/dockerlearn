import type { GuidedProject } from './types';

export const PROJECT_06: GuidedProject = {
  id: 'lab-06',
  number: '06',
  title: 'Docker Compose',
  level: 'Intermediate',
  summary:
    'Replace long imperative docker run commands with a single declarative compose.yaml supporting .env configuration, healthchecks, depends_on gating, and one-command lifecycle control.',
  estimatedMinutes: 25,
  prerequisites: ['Project 04: Node.js + MongoDB'],
  relatedDoc: '/docs/docker-compose/docker-compose-architecture',
  steps: [
    {
      id: 'p6-s1',
      title: 'Understand compose.yaml vs raw docker run commands',
      goal: 'See how one compose.yaml replaces separate network, volume, and container CLI commands.',
      language: 'text',
      filename: 'workflow shift',
      commandOrCode: 'Before: 5+ manual commands (network create, volume create, run db, wait, run api)\nAfter:  docker compose up -d   (reads compose.yaml + creates everything cleanly)',
      whatThisDoes:
        'Explains the declarative shift: instead of typing startup steps in the right sequence every morning, you declare desired state once in `compose.yaml`.',
      expectedOutput: '(Compose workflow reviewed)',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Compose automatically creates a shared project bridge network and applies your service definitions.',
        highlightLabel: 'Declarative YAML',
      },
      commonError: {
        symptom: 'Keeping both outdated shell startup scripts and `compose.yaml` with conflicting container names.',
        fix: 'Let Docker Compose own project networks, volumes, and naming consistently.',
      },
      checkpoint: {
        question: 'Does Docker Compose automatically create a user-defined bridge network with DNS between services?',
        options: [
          'Yes! Compose creates `<project>_default` so services resolve each other by YAML service key name.',
          'No, Compose still uses legacy `docker0` without DNS.',
          'Only if you pass `--dns` manually.',
        ],
        correctIndex: 0,
        explanation: 'Every Compose stack gets a dedicated custom bridge network enabling service-name DNS automatically.',
      },
    },
    {
      id: 'p6-s2',
      title: 'Create a .env file for local configuration',
      goal: 'Keep database passwords and runtime ports out of compose.yaml using a .env file.',
      language: 'text',
      filename: '.env',
      commandOrCode: 'POSTGRES_USER=app\nDB_PASSWORD=localdevpass\nAPI_PORT=3000',
      whatThisDoes:
        'Compose automatically loads variables from `.env` in the same folder when substituting `${VAR}` placeholders in `compose.yaml`.',
      expectedOutput: '(.env created cleanly; add .env to .gitignore)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Keep `.env` out of Git while committing `.env.example` + `compose.yaml`.',
        treeLines: ['project/', '  ├── compose.yaml (committed)', '  ├── .env.example (committed)', '  └── .env         (.gitignored secrets)'],
      },
      commonError: {
        symptom: 'Checking real `.env` secrets into Git alongside `compose.yaml`.',
        fix: 'Add `.env` to `.gitignore` and commit only `.env.example` with dummy values.',
      },
      checkpoint: {
        question: 'Which filename does `docker compose` look for automatically in your project folder for `${VAR}` substitution?',
        options: [
          'docker.env',
          '.env',
          'compose.secrets',
        ],
        correctIndex: 1,
        explanation: 'Docker Compose automatically interpolates `${VAR}` placeholders from `.env` in the same directory.',
      },
    },
    {
      id: 'p6-s3',
      title: 'Declare the PostgreSQL database service and volume',
      goal: 'Define the db service in compose.yaml with persistent pgdata volume storage.',
      language: 'yaml',
      filename: 'compose.yaml (db + volume)',
      commandOrCode: `services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: \${POSTGRES_USER:-app}
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:`,
      whatThisDoes:
        'Configures Postgres 16 with safe defaults from `.env` and declares a top-level named volume `pgdata` mounted inside Postgres data directory.',
      expectedOutput: '(db service & top-level volumes block defined)',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Top-level `volumes: pgdata:` ensures Postgres state survives `docker compose down`.',
        highlightLabel: 'Named pgdata volume',
      },
      commonError: {
        symptom: 'Forgetting to list `pgdata:` under top-level `volumes:`, causing `Named volume "pgdata" must be declared` error.',
        fix: 'Every named volume referenced in a service must also appear under the top-level `volumes:` key.',
      },
      checkpoint: {
        question: 'Why must `pgdata:` appear BOTH under `db.volumes` AND at the top-level `volumes:` key?',
        options: [
          'Compose creates two identical backup copies.',
          'The service key mounts the volume into `/var/lib/postgresql/data`, while the top-level block registers it with the project.',
          'YAML requires repeating every path twice.',
        ],
        correctIndex: 1,
        explanation: 'Top-level `volumes:` declares managed project volumes so Compose knows it is not a host path.',
      },
    },
    {
      id: 'p6-s4',
      title: 'Add a real readiness healthcheck to Postgres',
      goal: 'Teach Docker Compose how to verify Postgres is actually ready to accept SQL queries.',
      language: 'yaml',
      filename: 'compose.yaml (healthcheck)',
      commandOrCode: `    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER:-app}"]
      interval: 5s
      timeout: 3s
      retries: 5
      start_period: 10s`,
      whatThisDoes:
        'Runs `pg_isready` every 5 seconds inside the `db` container so Docker knows the difference between "container started 0.1s ago" and "Postgres is accepting connections".',
      expectedOutput: '(healthcheck added to db service)',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Status transitions: starting -> healthy only once `pg_isready` returns exit code 0.',
        highlightLabel: 'health: healthy',
      },
      commonError: {
        symptom: 'Using `depends_on: [db]` without `healthcheck` and watching the Node API crash-loop because Postgres took 2 seconds to initialize.',
        fix: 'Combine `healthcheck` on `db` with `condition: service_healthy` on `api`.',
      },
      checkpoint: {
        question: 'What does plain `depends_on: [db]` check by default if no `healthcheck` condition is given?',
        options: [
          'It waits until Postgres finishes creating all tables.',
          'It only waits for the `db` container process to start (`Up`), NOT for Postgres inside to be ready for connections!',
          'It runs SQL migrations automatically.',
        ],
        correctIndex: 1,
        explanation: 'Container start != database readiness; `condition: service_healthy` waits for true readiness.',
      },
    },
    {
      id: 'p6-s5',
      title: 'Add the API service gated by service_healthy',
      goal: 'Configure the api service to build from Dockerfile and wait cleanly until db reports healthy.',
      language: 'yaml',
      filename: 'compose.yaml (complete)',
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

  api:
    build: .
    ports:
      - "\${API_PORT:-3000}:3000"
    environment:
      DATABASE_URL: postgres://\${POSTGRES_USER:-app}:\${DB_PASSWORD}@db:5432/\${POSTGRES_USER:-app}
    depends_on:
      db:
        condition: service_healthy

volumes:
  pgdata:`,
      whatThisDoes:
        'Builds your local Dockerfile for `api`, exposes port 3000, injects `DATABASE_URL` pointing to hostname `db`, and waits for `db` healthcheck before starting.',
      expectedOutput: '(complete compose.yaml ready)',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Compose boots `db` -> polls `pg_isready` -> once healthy starts `api` connected via service DNS `db`.',
        highlightLabel: 'service_healthy gate',
      },
      commonError: {
        symptom: 'Putting `localhost:5432` inside `DATABASE_URL` instead of `db:5432`.',
        fix: 'Always use the YAML service name (`db`) as the hostname inside Compose!',
      },
      checkpoint: {
        question: 'In `DATABASE_URL`, why does `@db:5432` resolve automatically without creating any network manually?',
        options: [
          'Compose registers every service name (`db`, `api`) in the stack default bridge DNS.',
          'Postgres broadcasts its IP over host Wi-Fi.',
          'Docker maps `db` inside `/etc/hosts` on your laptop.',
        ],
        correctIndex: 0,
        explanation: 'Services within the same `compose.yaml` discover one another via their service key names.',
      },
    },
    {
      id: 'p6-s6',
      title: 'Validate YAML syntax and .env interpolation before starting',
      goal: 'Run docker compose config to inspect the final resolved configuration cleanly.',
      language: 'bash',
      commandOrCode: 'docker compose config',
      whatThisDoes:
        'Catches indentation mistakes and missing `.env` variables immediately by printing the normalized YAML Compose will actually run.',
      expectedOutput:
        'name: project\nservices:\n  api:\n    environment:\n      DATABASE_URL: postgres://app:localdevpass@db:5432/app\n  db:\n    image: postgres:16-alpine',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Variable placeholders are resolved cleanly and indentation errors fail fast before builds begin.',
        treeLines: ['.env + compose.yaml  --->  docker compose config  --->  validated model'],
      },
      commonError: {
        symptom: 'YAML indentation spaces vs tabs breaking service parsing.',
        fix: 'Use strict 2-space indentation and check `docker compose config -q` whenever editing YAML.',
      },
      checkpoint: {
        question: 'How can you spot whether `${DB_PASSWORD}` in `compose.yaml` accidentally evaluated to an empty string?',
        options: [
          'Run `docker compose config` and inspect the rendered `environment:` values.',
          'Run `docker ps -q`.',
          'Check `docker images`.',
        ],
        correctIndex: 0,
        explanation: '`docker compose config` prints the exact post-interpolation values Compose resolves from `.env`.',
      },
    },
    {
      id: 'p6-s7',
      title: 'Start the entire stack with one command',
      goal: 'Bring up networks, volumes, db, and api detached in dependency order.',
      language: 'bash',
      commandOrCode: 'docker compose up -d --build',
      whatThisDoes:
        'Creates the stack network & `pgdata` volume, rebuilds `api` if changed, starts `db`, waits for `healthy`, and launches `api` cleanly.',
      expectedOutput:
        '[+] Running 4/4\n ✔ Network project_default  Created\n ✔ Volume "pgdata"           Created\n ✔ Container project-db-1    Healthy\n ✔ Container project-api-1   Started',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'All resources provisioned in safe healthcheck order with one repeatable command.',
        highlightLabel: '4/4 Ready',
      },
      commonError: {
        symptom: 'Editing your Node/Python code and re-running `docker compose up -d` without `--build`.',
        fix: 'Add `--build` whenever your local code/Dockerfile changed so Compose rebuilds the `api` image.',
      },
      checkpoint: {
        question: 'When should you include `--build` with `docker compose up -d`?',
        options: [
          'Only on the very first run ever.',
          'Whenever you modified application source files or your Dockerfile and want Compose to rebuild the service image.',
          'Only when changing `.env` values.',
        ],
        correctIndex: 1,
        explanation: 'Compose reuses existing built images unless `--build` or `docker compose build` is triggered.',
      },
    },
    {
      id: 'p6-s8',
      title: 'Check Compose service status and health',
      goal: 'Verify both services show Up and db shows (healthy).',
      language: 'bash',
      commandOrCode: 'docker compose ps',
      whatThisDoes:
        'Displays only containers belonging to this Compose project along with their YAML service names and health states.',
      expectedOutput:
        'NAME            IMAGE                SERVICE   STATUS                   PORTS\nproject-db-1    postgres:16-alpine   db        Up 1 minute (healthy)    5432/tcp\nproject-api-1   project-api          api       Up 45 seconds            0.0.0.0:3000->3000/tcp',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Project status confirms db healthy and api connected & publishing 3000.',
        highlightLabel: 'db (healthy)',
      },
      commonError: {
        symptom: '`no configuration file provided: not found` when running `docker compose ps` in the wrong folder.',
        fix: 'Change into the folder holding `compose.yaml` or pass `-f path/to/compose.yaml`.',
      },
      checkpoint: {
        question: 'What is the difference between `docker ps` and `docker compose ps`?',
        options: [
          '`docker compose ps` scopes cleanly to services defined in the current Compose project and shows service/health columns.',
          '`docker compose ps` prints images instead of containers.',
          'They are identical.',
        ],
        correctIndex: 0,
        explanation: 'Compose filters containers by project label automatically.',
      },
    },
    {
      id: 'p6-s9',
      title: 'Follow interleaved logs across services',
      goal: 'Inspect startup logs of both api and db together in one live view.',
      language: 'bash',
      commandOrCode: 'docker compose logs --tail 20 api db',
      whatThisDoes:
        'Combines stdout from `api` and `db` prefixed cleanly by service color and container name.',
      expectedOutput:
        'project-db-1   | database system is ready to accept connections\nproject-api-1  | Connected cleanly to db:5432 and listening on :3000',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Aggregated log stream correlates DB readiness timestamps directly against API connection logs.',
        treeLines: ['db stdout + api stdout  --->  interleaved by service name'],
      },
      commonError: {
        symptom: 'Overwhelming log firehose when debugging one service among 8 Compose services.',
        fix: 'Pass specific service names at the end (`docker compose logs -f --tail 30 api`).',
      },
      checkpoint: {
        question: 'How do you open a shell or run a DB client inside the Compose `db` service without typing container IDs?',
        options: [
          'docker compose exec db psql -U app',
          'docker compose attach db',
          'docker exec postgres',
        ],
        correctIndex: 0,
        explanation: '`docker compose exec <service> ...` targets any service cleanly by YAML key.',
      },
    },
    {
      id: 'p6-s10',
      title: 'Tear down safely while preserving database data',
      goal: 'Stop and remove project containers and networks cleanly without wiping pgdata.',
      language: 'bash',
      commandOrCode: 'docker compose down',
      whatThisDoes:
        'Stops and deletes project containers and the default project network while keeping named volume `pgdata` safe on disk for the next `up`.',
      expectedOutput:
        '[+] Running 3/3\n ✔ Container project-api-1  Removed\n ✔ Container project-db-1   Removed\n ✔ Network project_default  Removed',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Containers & ephemeral project network removed; `pgdata` stays untouched on disk.',
        highlightLabel: 'pgdata preserved',
      },
      commonError: {
        symptom: 'Passing `docker compose down -v` automatically out of habit and wiping local seed data or production DBs.',
        fix: 'Use plain `docker compose down` normally; reserve `-v` strictly when you intentionally want a blank database reset.',
      },
      checkpoint: {
        question: 'What happens to your `pgdata` Postgres volume when you run `docker compose down` (without `-v`)?',
        options: [
          'It is deleted immediately.',
          'It remains safely intact on disk so your data returns automatically on the next `docker compose up`.',
          'It gets moved into `/tmp`.',
        ],
        correctIndex: 1,
        explanation: 'Compose preserves declared named volumes across `down` unless `-v` (`--volumes`) is explicitly passed.',
      },
    },
  ],
};
