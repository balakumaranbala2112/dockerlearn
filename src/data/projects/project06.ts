import type { GuidedProject } from './types';

export const PROJECT_06: GuidedProject = {
  id: 'lab-06',
  slug: 'compose',
  number: '06',
  title: 'Docker Compose',
  level: 'Intermediate',
  summary:
    'Replace long imperative docker run commands with a single declarative compose.yaml supporting .env configuration, healthchecks, depends_on gating, and one-command lifecycle control.',
  estimatedMinutes: 18,
  prerequisites: ['Project 04: Node.js + MongoDB'],
  relatedDoc: '/docs/docker-compose/docker-compose-architecture',
  finalConcepts: [
    'Automatic .env secret & port interpolation in compose.yaml',
    'Declaring named volumes cleanly under top-level volumes:',
    'Healthcheck probes + depends_on condition: service_healthy',
    'Declarative up/ps/logs/down lifecycle while preserving data volumes',
  ],
  learningObjectives: [
    'Separate local environment secrets into .env alongside compose.yaml',
    'Declare a Postgres database with persistent named volume storage and pg_isready healthcheck',
    'Gate API startup on condition: service_healthy rather than raw container start order',
    'Validate, start, inspect logs, and cleanly tear down a multi-service Compose stack',
  ],
  steps: [
    {
      id: 'p6-s1',
      title: 'Create a .env file for local configuration',
      goal: 'Keep database passwords and ports out of compose.yaml using a local .env file.',
      language: 'text',
      filename: '.env',
      commandOrCode: 'POSTGRES_USER=app\nDB_PASSWORD=localdevpass\nAPI_PORT=3000',
      whatThisDoes:
        'Docker Compose automatically reads `.env` in the same folder when resolving `${VAR}` placeholders inside `compose.yaml`, letting teams commit `compose.yaml` + `.env.example` safely.',
      expectedOutput: '(.env created; add .env to .gitignore)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Compose interpolates `${VAR}` placeholders from local `.env` before provisioning containers.',
        treeLines: ['project/', '  ├── compose.yaml (committed)', '  ├── .env.example (committed)', '  └── .env         (.gitignored secrets)'],
      },
      commonError: {
        symptom: 'Checking real `.env` secrets into Git alongside `compose.yaml`.',
        fix: 'Add `.env` to `.gitignore` and commit only `.env.example` with non-sensitive sample values.',
      },
      checkpoint: {
        question: 'Which filename does `docker compose` look for automatically in your project folder for `${VAR}` substitution?',
        options: [
          'docker.env',
          '.env',
          'compose.secrets',
        ],
        correctIndex: 1,
        explanation: 'Docker Compose loads `.env` in the working project directory automatically.',
      },
    },
    {
      id: 'p6-s2',
      title: 'Declare Postgres with a named volume and readiness healthcheck',
      goal: 'Define the db service in compose.yaml with persistent pgdata volume storage and pg_isready.',
      language: 'yaml',
      filename: 'compose.yaml (db service)',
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
      whatThisDoes:
        'Declares a top-level `pgdata` volume so database files survive `docker compose down`, and runs `pg_isready` every 5 seconds so Docker knows when SQL queries actually succeed.',
      expectedOutput: '(db service + pgdata volume + healthcheck declared)',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Compose creates `project_default` bridge network, binds `pgdata` volume, and tracks `db` readiness (`starting` -> `healthy`).',
        highlightLabel: 'db health: healthy',
      },
      commonError: {
        symptom: 'Forgetting top-level `volumes: pgdata:`, or omitting `healthcheck` when API boots fast.',
        fix: 'Always declare named volumes under top-level `volumes:` and pair `healthcheck` with `service_healthy`.',
      },
    },
    {
      id: 'p6-s3',
      title: 'Add the API service gated by service_healthy',
      goal: 'Connect api to db by YAML service name and wait for db healthcheck before booting.',
      language: 'yaml',
      filename: 'compose.yaml (complete)',
      commandOrCode: `  api:
    build: .
    ports:
      - "\${API_PORT:-3000}:3000"
    environment:
      DATABASE_URL: postgres://\${POSTGRES_USER:-app}:\${DB_PASSWORD}@db:5432/\${POSTGRES_USER:-app}
    depends_on:
      db:
        condition: service_healthy`,
      whatThisDoes:
        'Instructs Compose to build the local Dockerfile, expose port 3000, connect to hostname `db` over Compose internal DNS, and delay starting `api` until `db` passes `pg_isready`.',
      expectedOutput: '(complete compose.yaml ready)',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Compose waits for `db` `healthy` status before starting `api`, then links both on `project_default` DNS.',
        highlightLabel: 'depends_on: service_healthy',
      },
      commonError: {
        symptom: 'Putting `localhost:5432` inside `DATABASE_URL` instead of `db:5432`.',
        fix: 'Inside Compose, use the service key (`db`) as the network hostname.',
      },
      checkpoint: {
        question: 'What does plain `depends_on: [db]` check if no `healthcheck` condition is given?',
        options: [
          'It waits until Postgres finishes creating all tables.',
          'It only waits for the `db` container process to start (`Up`), NOT for Postgres inside to accept connections.',
          'It runs SQL migrations automatically.',
        ],
        correctIndex: 1,
        explanation: 'Container start != readiness; `condition: service_healthy` waits for the `pg_isready` probe to succeed.',
      },
    },
    {
      id: 'p6-s4',
      title: 'Validate config and start the entire stack',
      goal: 'Verify resolved .env substitution with docker compose config, then launch detached with up -d --build.',
      language: 'bash',
      commandOrCode: 'docker compose up -d --build',
      whatThisDoes:
        'Creates the project bridge network and `pgdata` volume, waits for `db` health, and launches `api` cleanly in one repeatable command.',
      expectedOutput:
        '[+] Running 4/4\n ✔ Network project_default  Created\n ✔ Volume "pgdata"           Created\n ✔ Container project-db-1    Healthy\n ✔ Container project-api-1   Started',
      verifyCommand: 'docker compose config -q && docker compose ps',
      verifyOutput: `NAME            SERVICE   STATUS
project-db-1    db        Up (healthy)
project-api-1   api       Up`,
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Both services, network `project_default`, and volume `pgdata` are active and wired.',
        highlightLabel: '4/4 Ready',
      },
      commonError: {
        symptom: 'Editing local code and running `docker compose up -d` without `--build`.',
        fix: 'Pass `--build` whenever application files or the Dockerfile change.',
      },
    },
    {
      id: 'p6-s5',
      title: 'Inspect live service status, logs, and tear down safely',
      goal: 'Verify container health via compose ps, tail combined logs, and practice safe cleanup.',
      language: 'bash',
      commandOrCode: 'docker compose ps && docker compose logs --tail 15 api db && docker compose down',
      whatThisDoes:
        '`compose ps` shows service health states; `logs` interleaves output from `api` and `db`; `compose down` stops containers and removes the temporary bridge while preserving `pgdata` (unless `-v` is passed).',
      expectedOutput:
        'NAME            SERVICE   STATUS\nproject-db-1    db        Up (healthy)\nproject-api-1   api       Up\n[+] Running 3/3\n ✔ Container project-api-1  Removed\n ✔ Container project-db-1   Removed\n ✔ Network project_default  Removed',
      whatsHappeningInside: {
        kind: 'compose-stack',
        caption: 'Containers and temporary project bridge are torn down cleanly while `pgdata` stays safe on disk.',
        highlightLabel: 'pgdata preserved',
      },
      checkpoint: {
        question: 'Which command stops Compose containers AND deletes the persistent named `pgdata` volume?',
        options: [
          'docker compose down',
          'docker compose down -v',
          'docker compose stop',
        ],
        correctIndex: 1,
        explanation: 'Default `docker compose down` preserves named volumes safely; adding `-v` explicitly wipes them.',
      },
    },
  ],
};
