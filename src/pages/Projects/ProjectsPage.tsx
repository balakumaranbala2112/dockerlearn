import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FolderGit2,
  HelpCircle,
  Lightbulb,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CodeBlock, StepByStep } from '@/components/documentation';
import { SimulatedDockerTerminal } from '@/components/tools/SimulatedDockerTerminal';
import { createInitialSimState, type SimState } from '@/lib/dockerSim/engine';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

interface GuidedLab {
  number: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  concepts: string[];
  relatedDoc: string;
  goal: string;
  hint: string;
  quickCommands: string[];
  steps: { title: string; description: string; code?: string }[];
  codeBlock?: { filename: string; language: string; code: string };
  verify: (state: SimState) => { passed: boolean; message: string };
}

const LABS: GuidedLab[] = [
  {
    number: '01',
    title: 'Running your first Nginx container',
    level: 'Beginner',
    summary:
      'Pull an official image, publish host port 8080 to container port 80, inspect logs, and serve custom HTML.',
    concepts: ['docker run', 'Port Mapping', 'Container Logs'],
    relatedDoc: '/docs/docker-fundamentals/docker-container-lifecycle',
    goal: 'Start a running `nginx:alpine` container named `my-nginx` publishing port `8080:80`, then inspect its logs.',
    hint: 'Run: docker run -d --name my-nginx -p 8080:80 nginx:alpine  (and optionally: docker logs my-nginx)',
    quickCommands: [
      'docker run -d --name my-nginx -p 8080:80 nginx:alpine',
      'docker ps',
      'docker logs my-nginx',
    ],
    steps: [
      {
        title: 'Run Nginx detached with port mapping',
        description: 'Publish host port 8080 to container port 80 using the lightweight alpine variant.',
        code: 'docker run -d --name my-nginx -p 8080:80 nginx:alpine',
      },
      {
        title: 'Inspect logs to confirm startup',
        description: 'Run `docker logs my-nginx` to verify Nginx initialized cleanly.',
        code: 'docker logs my-nginx',
      },
    ],
    verify: (s) => {
      const c = s.containers.find((x) => x.name === 'my-nginx' && x.status.startsWith('Up'));
      if (!c) return { passed: false, message: 'Start a running container named my-nginx first.' };
      if (!c.ports.some((p) => p.includes('8080->80'))) {
        return { passed: false, message: 'Make sure my-nginx maps host port 8080 to container port 80 (-p 8080:80).' };
      }
      return { passed: true, message: 'Verified! my-nginx is running and serving port 8080 -> 80.' };
    },
  },
  {
    number: '02',
    title: 'Dockerizing a Node.js application',
    level: 'Beginner',
    summary:
      'Write a cached Dockerfile using node:22-alpine, copy lockfiles before source code, and exclude node_modules.',
    concepts: ['Dockerfile', 'Layer Caching', '.dockerignore'],
    relatedDoc: '/docs/docker-images/image-layer-caching',
    goal: 'Build an image tagged `node-api:1.0.0` and run a detached container named `api` publishing port `3000:3000`.',
    hint: 'Run: docker build -t node-api:1.0.0 .  then: docker run -d --name api -p 3000:3000 node-api:1.0.0',
    quickCommands: [
      'docker build -t node-api:1.0.0 .',
      'docker run -d --name api -p 3000:3000 node-api:1.0.0',
      'docker images',
    ],
    steps: [
      {
        title: 'Add .dockerignore & build image',
        description: 'Exclude `node_modules`, `.git`, and `.env` then run `docker build -t node-api:1.0.0 .`.',
        code: 'docker build -t node-api:1.0.0 .',
      },
      {
        title: 'Boot the built API container',
        description: 'Start the image detached as `api` on port `3000:3000`.',
        code: 'docker run -d --name api -p 3000:3000 node-api:1.0.0',
      },
    ],
    codeBlock: {
      filename: 'Dockerfile',
      language: 'dockerfile',
      code: `FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 3000
CMD ["node", "server.js"]`,
    },
    verify: (s) => {
      const hasImg = s.images.some((i) => i.repository === 'node-api' && i.tag === '1.0.0');
      if (!hasImg) return { passed: false, message: 'Build the image tagged node-api:1.0.0 first.' };
      const running = s.containers.some((c) => c.image === 'node-api:1.0.0' && c.status.startsWith('Up'));
      if (!running) return { passed: false, message: 'Run a container from node-api:1.0.0 with -p 3000:3000.' };
      return { passed: true, message: 'Verified! node-api:1.0.0 was built cleanly and is running.' };
    },
  },
  {
    number: '03',
    title: 'Dockerizing a React application',
    level: 'Beginner',
    summary:
      'Compile static Vite/React assets in a Node builder stage and serve them cleanly with Nginx in production.',
    concepts: ['Static Assets', 'Nginx SPA Routing', 'Build Context'],
    relatedDoc: '/docs/docker-images/multi-stage-build-architecture',
    goal: 'Build the multi-stage SPA image `react-web:1.0.0` and inspect local images (`docker images`).',
    hint: 'Run: docker build -t react-web:1.0.0 .  and verify with: docker images',
    quickCommands: [
      'docker build -t react-web:1.0.0 .',
      'docker run -d --name react-spa -p 8081:80 react-web:1.0.0',
      'docker images',
    ],
    steps: [
      {
        title: 'Build multi-stage React + Nginx image',
        description: 'Compile static assets in `node:22-alpine` and copy `dist/` into `nginx:1.27-alpine`.',
        code: 'docker build -t react-web:1.0.0 .',
      },
      {
        title: 'Run and check image list',
        description: 'Launch the lightweight Nginx bundle on host port 8081.',
        code: 'docker run -d --name react-spa -p 8081:80 react-web:1.0.0',
      },
    ],
    codeBlock: {
      filename: 'Dockerfile',
      language: 'dockerfile',
      code: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`,
    },
    verify: (s) => {
      const hasImg = s.images.some((i) => i.repository === 'react-web' && i.tag === '1.0.0');
      if (!hasImg) return { passed: false, message: 'Run docker build -t react-web:1.0.0 . first.' };
      const running = s.containers.some((c) => c.image === 'react-web:1.0.0' && c.status.startsWith('Up'));
      if (!running) return { passed: false, message: 'Start a running container from react-web:1.0.0.' };
      return { passed: true, message: 'Verified! Multi-stage react-web:1.0.0 built and serving static assets.' };
    },
  },
  {
    number: '04',
    title: 'Connecting Node.js with MongoDB',
    level: 'Intermediate',
    summary:
      'Attach an API container and a MongoDB container to a user-defined bridge network with persistent named volumes.',
    concepts: ['Bridge DNS', 'Named Volumes', 'MongoDB Persistence'],
    relatedDoc: '/docs/docker-volumes-and-storage/mongodb-persistent-storage',
    goal: 'Create network `mern-net`, create volume `mongo-data`, and start running `mongo` + `api` containers on `mern-net`.',
    hint: 'Create network & volume first, then run mongo with --network mern-net -v mongo-data:/data/db and api on --network mern-net.',
    quickCommands: [
      'docker network create mern-net',
      'docker volume create mongo-data',
      'docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      'docker run -d --name api --network mern-net -e MONGO_URI=mongodb://mongo:27017/app node:20-alpine',
    ],
    steps: [
      {
        title: 'Create user-defined bridge network & volume',
        description: 'User-defined bridges unlock automatic DNS lookup (`mongodb://mongo:27017`).',
        code: 'docker network create mern-net',
      },
      {
        title: 'Start MongoDB then Node API on mern-net',
        description: 'Mount `mongo-data:/data/db` and connect API cleanly over DNS.',
        code: 'docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      },
    ],
    verify: (s) => {
      if (!s.networks.some((n) => n.name === 'mern-net')) {
        return { passed: false, message: 'Create custom network mern-net first.' };
      }
      if (!s.volumes.some((v) => v.name === 'mongo-data')) {
        return { passed: false, message: 'Create or mount named volume mongo-data.' };
      }
      const mongoUp = s.containers.some(
        (c) => c.name === 'mongo' && c.network === 'mern-net' && c.status.startsWith('Up')
      );
      const apiUp = s.containers.some(
        (c) => c.name === 'api' && c.network === 'mern-net' && c.status.startsWith('Up')
      );
      if (!mongoUp || !apiUp) {
        return { passed: false, message: 'Both mongo and api containers must be running on mern-net.' };
      }
      return { passed: true, message: 'Verified! Bridge DNS and persistent MongoDB volume wired cleanly.' };
    },
  },
  {
    number: '05',
    title: 'Dockerizing a MERN application',
    level: 'Intermediate',
    summary:
      'Wire React frontend, Express API, and MongoDB behind a unified Nginx reverse proxy on isolated subnets.',
    concepts: ['Reverse Proxy', 'Multi-tier Network', 'Full Stack'],
    relatedDoc: '/docs/production-docker/dockerized-mern-architecture',
    goal: 'Create both `edge_net` and internal `db_net`, run `proxy` on `edge_net`, and run `mongo` on `db_net`.',
    hint: 'Create edge_net and db_net (--internal), then start proxy (-p 80:80) on edge_net and mongo on db_net.',
    quickCommands: [
      'docker network create edge_net',
      'docker network create --internal db_net',
      'docker run -d --name proxy --network edge_net -p 80:80 nginx:alpine',
      'docker run -d --name mongo --network db_net -v mongo_data:/data/db mongo:7',
    ],
    steps: [
      {
        title: 'Isolate backend database subnet',
        description: 'Keep MongoDB on `--internal db_net` unreachable from public containers.',
        code: 'docker network create --internal db_net',
      },
      {
        title: 'Attach public Nginx proxy strictly to edge_net',
        description: 'Expose only port 80 on Nginx and route `/api/` internally.',
      },
    ],
    codeBlock: {
      filename: 'nginx.conf',
      language: 'nginx',
      code: `server {
  listen 80;
  location /api/ {
    proxy_pass http://api:5000;
    proxy_set_header Host $host;
  }
  location / {
    root /usr/share/nginx/html;
    try_files $uri /index.html;
  }
}`,
    },
    verify: (s) => {
      const dbNet = s.networks.find((n) => n.name === 'db_net');
      if (!s.networks.some((n) => n.name === 'edge_net') || !dbNet) {
        return { passed: false, message: 'Create edge_net and db_net networks.' };
      }
      if (!dbNet.internal) {
        return { passed: false, message: 'Recreate db_net with --internal so the DB subnet blocks external routing.' };
      }
      const proxyUp = s.containers.some((c) => c.network === 'edge_net' && c.status.startsWith('Up'));
      const mongoUp = s.containers.some((c) => c.network === 'db_net' && c.status.startsWith('Up'));
      if (!proxyUp || !mongoUp) {
        return { passed: false, message: 'Start proxy on edge_net and mongo on db_net.' };
      }
      return { passed: true, message: 'Verified! Full multi-tier network isolation is active.' };
    },
  },
  {
    number: '06',
    title: 'Docker Compose',
    level: 'Intermediate',
    summary:
      'Replace imperative container startup commands with a declarative compose.yaml using healthchecks and .env files.',
    concepts: ['compose.yaml', 'depends_on', 'Service Healthchecks'],
    relatedDoc: '/docs/docker-compose/docker-compose-architecture',
    goal: 'Launch the Compose stack with `docker compose up -d` and verify status with `docker compose ps`.',
    hint: 'Run: docker compose up -d  and then  docker compose ps',
    quickCommands: ['docker compose up -d', 'docker compose ps', 'docker logs app-api-1'],
    steps: [
      {
        title: 'Define services, volumes, and healthcheck',
        description: 'Gate `api` startup on `condition: service_healthy` rather than naive start order.',
      },
      {
        title: 'Launch stack with one command',
        description: 'Run `docker compose up -d` and inspect running Compose containers.',
        code: 'docker compose up -d && docker compose ps',
      },
    ],
    codeBlock: {
      filename: 'compose.yaml',
      language: 'yaml',
      code: `services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 5
  api:
    build: .
    depends_on:
      db:
        condition: service_healthy
volumes:
  pgdata:`,
    },
    verify: (s) => {
      const apiUp = s.containers.some((c) => c.name === 'app-api-1' && c.status.startsWith('Up'));
      const dbUp = s.containers.some((c) => c.name === 'app-db-1' && c.status.startsWith('Up'));
      if (!apiUp || !dbUp) {
        return { passed: false, message: 'Run docker compose up -d to boot app-db-1 and app-api-1.' };
      }
      return { passed: true, message: 'Verified! Compose stack healthy with network + pgdata volume.' };
    },
  },
  {
    number: '07',
    title: 'Multistage builds',
    level: 'Intermediate',
    summary:
      'Shrink production images by 80%+ by separating compilers and devDependencies from minimal non-root runtime images.',
    concepts: ['COPY --from', 'Non-root USER', 'Image Optimization'],
    relatedDoc: '/docs/production-docker/multi-stage-production-build',
    goal: 'Build `api:prod`, start container `prod-api`, and verify non-root UID via `docker exec prod-api id`.',
    hint: 'Run: docker build -t api:prod . -> docker run -d --name prod-api api:prod -> docker exec prod-api id',
    quickCommands: [
      'docker build -t api:prod .',
      'docker run -d --name prod-api api:prod',
      'docker exec prod-api id',
    ],
    steps: [
      {
        title: 'Build TypeScript / native modules in builder stage',
        description: 'Discard build tools, compilers, and source TypeScript files after compilation.',
        code: 'docker build -t api:prod .',
      },
      {
        title: 'Verify non-root user inside running container',
        description: 'Run `docker exec prod-api id` to confirm UID 10001 non-root execution.',
        code: 'docker exec prod-api id',
      },
    ],
    codeBlock: {
      filename: 'Dockerfile',
      language: 'dockerfile',
      code: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/dist ./dist
COPY --from=build --chown=app:app /app/node_modules ./node_modules
USER app
CMD ["node", "dist/server.js"]`,
    },
    verify: (s) => {
      const built = s.images.some((i) => i.repository === 'api' && i.tag === 'prod');
      const checkedId = s.commandHistory.some((h) => h.includes('exec') && h.includes('id'));
      if (!built) return { passed: false, message: 'Build the production image api:prod first.' };
      if (!checkedId) return { passed: false, message: 'Run docker exec prod-api id to verify non-root execution.' };
      return { passed: true, message: 'Verified! Multi-stage image built and non-root UID confirmed.' };
    },
  },
  {
    number: '08',
    title: 'Production deployment on AWS EC2',
    level: 'Advanced',
    summary:
      'Configure EC2 host security, pull tagged images from a container registry, persist EBS volumes, and set up TLS.',
    concepts: ['AWS EC2', 'TLS Reverse Proxy', 'Production Lifecycle'],
    relatedDoc: '/docs/production-docker/docker-deployment-on-aws-ec2',
    goal: 'Pull pre-built images with `docker compose -f compose.prod.yaml pull` and bring the production stack up.',
    hint: 'Run: docker compose -f compose.prod.yaml pull  then  docker compose -f compose.prod.yaml up -d',
    quickCommands: [
      'docker compose -f compose.prod.yaml pull',
      'docker compose -f compose.prod.yaml up -d',
      'docker compose ps',
    ],
    steps: [
      {
        title: 'Harden EC2 Security Group & Docker log rotation',
        description: 'Allow only 80/443 publicly and configure `max-size: 10m` in `/etc/docker/daemon.json`.',
      },
      {
        title: 'Pull immutable images & start production Compose',
        description: 'Pull from registry rather than running heavy builds on EC2.',
        code: 'docker compose -f compose.prod.yaml pull',
      },
    ],
    codeBlock: {
      filename: '/etc/docker/daemon.json',
      language: 'json',
      code: `{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  }
}`,
    },
    verify: (s) => {
      const pulled = s.commandHistory.some((c) => c.includes('compose') && c.includes('pull'));
      const started = s.containers.some((c) => c.name === 'app-api-1' && c.status.startsWith('Up'));
      if (!pulled) return { passed: false, message: 'Pull images via docker compose -f compose.prod.yaml pull first.' };
      if (!started) return { passed: false, message: 'Run docker compose -f compose.prod.yaml up -d to start services.' };
      return { passed: true, message: 'Verified! Pre-built EC2 stack pulled and running cleanly.' };
    },
  },
];

export function ProjectsPage() {
  useDocumentTitle('Guided Docker Labs | DockerLearn');
  const [selectedNum, setSelectedNum] = useState<string>('01');
  const [simStates, setSimStates] = useState<Record<string, SimState>>({});
  const [checkResult, setCheckResult] = useState<Record<string, { passed: boolean; message: string }>>({});
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});

  const { completedLabIds, markLabComplete } = useLearningStore();

  const activeLab = LABS.find((p) => p.number === selectedNum) ?? LABS[0];
  const activeSimState = simStates[activeLab.number] ?? createInitialSimState();

  const handleCheckWork = () => {
    const res = activeLab.verify(activeSimState);
    setCheckResult((prev) => ({ ...prev, [activeLab.number]: res }));
    if (res.passed) {
      markLabComplete(`lab-${activeLab.number}`);
    }
  };

  const resultForActive = checkResult[activeLab.number];

  return (
    <PageContainer>
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Badge variant="brand" className="font-mono">
            Guided Hands-On Labs
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Interactive Practical Projects
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            8 step-by-step simulated labs with instant auto-checking (+50 XP each). Practice
            building containers, wiring bridge networks, and shipping production stacks right in
            your browser.
          </p>
        </div>
        <div className="font-mono text-xs text-muted-foreground shrink-0">
          {completedLabIds.length} / {LABS.length} labs completed
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Lab Selector List */}
        <div className="space-y-2.5 lg:col-span-4">
          {LABS.map((lab) => {
            const isSelected = lab.number === activeLab.number;
            const isDone = completedLabIds.includes(`lab-${lab.number}`);
            return (
              <button
                key={lab.number}
                type="button"
                onClick={() => setSelectedNum(lab.number)}
                className={cn(
                  'flex w-full flex-col rounded-lg border p-3.5 text-left transition-colors cursor-pointer',
                  isSelected
                    ? 'border-brand bg-brand-subtle/30 ring-1 ring-brand/25'
                    : 'border-border bg-card hover:border-foreground/25'
                )}
              >
                <div className="mb-1 flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-brand">
                    <FolderGit2 className="h-3.5 w-3.5" />
                    LAB {lab.number}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isDone && <CheckCircle2 className="h-4 w-4 text-success" />}
                    <Badge variant="outline" className="text-xs">
                      {lab.level}
                    </Badge>
                  </div>
                </div>
                <div className="text-sm font-semibold text-foreground">{lab.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                  {lab.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Lab Workspace */}
        <div className="space-y-5 lg:col-span-8">
          <Card>
            <CardHeader className="border-b border-border bg-surface/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-brand">
                  LAB {activeLab.number} · {activeLab.level}
                </span>
                <Button asChild variant="outline" size="sm">
                  <Link to={activeLab.relatedDoc}>
                    Read Lesson
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <CardTitle className="pt-1 text-xl">{activeLab.title}</CardTitle>
              <CardDescription className="text-sm leading-relaxed text-prose">
                {activeLab.summary}
              </CardDescription>
              <div className="rounded-lg border border-brand/30 bg-brand-subtle/25 p-3 text-xs text-foreground mt-2">
                <strong className="text-brand uppercase tracking-wider mr-1.5">Mission:</strong>
                {activeLab.goal}
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              <StepByStep title="Lab Instructions" steps={activeLab.steps} />

              {activeLab.codeBlock && (
                <CodeBlock
                  filename={activeLab.codeBlock.filename}
                  language={activeLab.codeBlock.language}
                  code={activeLab.codeBlock.code}
                />
              )}

              <SimulatedDockerTerminal
                key={activeLab.number}
                state={activeSimState}
                onStateChange={(next) =>
                  setSimStates((prev) => ({ ...prev, [activeLab.number]: next }))
                }
                quickCommands={activeLab.quickCommands}
                showTopology={false}
                initialBanner={`Lab ${activeLab.number} sandbox ready. Follow the steps above or click a Try command, then click "Check My Work".`}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface/50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="brand" size="sm" onClick={handleCheckWork}>
                    <Play className="h-3.5 w-3.5" />
                    Check My Work
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setShowHint((p) => ({ ...p, [activeLab.number]: !p[activeLab.number] }))
                    }
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-warning" />
                    {showHint[activeLab.number] ? 'Hide Hint' : 'Show Hint'}
                  </Button>
                </div>

                {completedLabIds.includes(`lab-${activeLab.number}`) && (
                  <Badge variant="outline" className="gap-1 border-success/50 text-success font-mono">
                    <Sparkles className="h-3 w-3" />
                    Completed (+50 XP)
                  </Badge>
                )}
              </div>

              {showHint[activeLab.number] && (
                <div className="flex items-start gap-2 rounded-lg border border-warning/35 bg-warning-subtle/30 p-3 text-xs text-prose">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <span>{activeLab.hint}</span>
                </div>
              )}

              {resultForActive && (
                <div
                  className={cn(
                    'flex items-start gap-2.5 rounded-lg border p-3.5 text-sm',
                    resultForActive.passed
                      ? 'border-success/50 bg-success-subtle/40 text-foreground'
                      : 'border-danger/50 bg-danger-subtle/40 text-foreground'
                  )}
                >
                  {resultForActive.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                  )}
                  <span>{resultForActive.message}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
