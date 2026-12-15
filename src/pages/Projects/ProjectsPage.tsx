import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderGit2 } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CodeBlock, StepByStep, TerminalBlock } from '@/components/documentation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

interface ProjectTutorial {
  number: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  concepts: string[];
  relatedDoc: string;
  steps: { title: string; description: string; code?: string }[];
  codeBlock?: { filename: string; language: string; code: string };
  terminalCommand: string;
  terminalOutput: string;
}

const PROJECTS: ProjectTutorial[] = [
  {
    number: '01',
    title: 'Running your first Nginx container',
    level: 'Beginner',
    summary:
      'Pull an official image, publish host port 8080 to container port 80, inspect logs, and serve custom HTML.',
    concepts: ['docker run', 'Port Mapping', 'Container Logs'],
    relatedDoc: '/docs/docker-fundamentals/docker-container-lifecycle',
    steps: [
      {
        title: 'Run Nginx detached with port mapping',
        description: 'Publish host port 8080 to container port 80 using the lightweight alpine variant.',
        code: 'docker run -d --name my-nginx -p 8080:80 nginx:alpine',
      },
      {
        title: 'Mount a local HTML directory read-only',
        description: 'Bind mount a host `./html` directory directly over `/usr/share/nginx/html`.',
        code: 'docker run -d --name site -p 8080:80 -v ./html:/usr/share/nginx/html:ro nginx:alpine',
      },
    ],
    terminalCommand: 'docker run -d --name my-nginx -p 8080:80 nginx:alpine && curl -I http://localhost:8080',
    terminalOutput: 'HTTP/1.1 200 OK\nServer: nginx/1.27.x',
  },
  {
    number: '02',
    title: 'Dockerizing a Node.js application',
    level: 'Beginner',
    summary:
      'Write a cached Dockerfile using node:22-alpine, copy lockfiles before source code, and exclude node_modules.',
    concepts: ['Dockerfile', 'Layer Caching', '.dockerignore'],
    relatedDoc: '/docs/docker-images/image-layer-caching',
    steps: [
      {
        title: 'Add .dockerignore',
        description: 'Exclude `node_modules`, `.git`, and `.env` from the Docker build context.',
      },
      {
        title: 'Copy manifests first, then source code',
        description: 'Run `npm ci --omit=dev` before `COPY . .` so code edits reuse cached dependencies.',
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
    terminalCommand: 'docker build -t node-api:1.0.0 . && docker run -d -p 3000:3000 node-api:1.0.0',
    terminalOutput: '=> naming to docker.io/library/node-api:1.0.0',
  },
  {
    number: '03',
    title: 'Dockerizing a React application',
    level: 'Beginner',
    summary:
      'Compile static Vite/React assets in a Node builder stage and serve them cleanly with Nginx in production.',
    concepts: ['Static Assets', 'Nginx SPA Routing', 'Build Context'],
    relatedDoc: '/docs/docker-images/multi-stage-build-architecture',
    steps: [
      {
        title: 'Compile bundle in builder stage',
        description: 'Install devDependencies and run `npm run build` in `node:22-alpine`.',
      },
      {
        title: 'Copy dist/ into nginx:alpine',
        description: 'Configure `try_files $uri /index.html` so client-side React Router paths resolve cleanly.',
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
    terminalCommand: 'docker build -t react-web:1.0.0 . && docker images react-web:1.0.0',
    terminalOutput: 'REPOSITORY   TAG     SIZE\nreact-web    1.0.0   48.4MB',
  },
  {
    number: '04',
    title: 'Connecting Node.js with MongoDB',
    level: 'Intermediate',
    summary:
      'Attach an API container and a MongoDB container to a user-defined bridge network with persistent named volumes.',
    concepts: ['Bridge DNS', 'Named Volumes', 'MongoDB Persistence'],
    relatedDoc: '/docs/docker-volumes-and-storage/mongodb-persistent-storage',
    steps: [
      {
        title: 'Create user-defined bridge network & volume',
        description: 'User-defined bridges unlock automatic DNS lookup (`mongodb://mongo:27017`).',
        code: 'docker network create mern-net && docker volume create mongo-data',
      },
      {
        title: 'Start MongoDB then Node API',
        description: 'Mount `mongo-data:/data/db` and connect API via `MONGO_URI=mongodb://mongo:27017/app`.',
      },
    ],
    terminalCommand:
      'docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
    terminalOutput: 'MongoDB listening on internal mern-net:27017 with persistent volume mongo-data',
  },
  {
    number: '05',
    title: 'Dockerizing a MERN application',
    level: 'Intermediate',
    summary:
      'Wire React frontend, Express API, and MongoDB behind a unified Nginx reverse proxy on isolated subnets.',
    concepts: ['Reverse Proxy', 'Multi-tier Network', 'Full Stack'],
    relatedDoc: '/docs/production-docker/dockerized-mern-architecture',
    steps: [
      {
        title: 'Isolate backend database subnet',
        description: 'Keep MongoDB on an internal bridge reachable only by the Express API.',
      },
      {
        title: 'Route /api and static SPA via Nginx',
        description: 'Expose only port 80/443 on Nginx and proxy `/api/` to `http://api:5000`.',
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
    terminalCommand: 'docker compose up -d --build',
    terminalOutput: '[+] Running 4/4\n ✔ Container mongo  Healthy\n ✔ Container api    Started\n ✔ Container proxy  Started',
  },
  {
    number: '06',
    title: 'Docker Compose',
    level: 'Intermediate',
    summary:
      'Replace imperative container startup commands with a declarative compose.yaml using healthchecks and .env files.',
    concepts: ['compose.yaml', 'depends_on', 'Service Healthchecks'],
    relatedDoc: '/docs/docker-compose/docker-compose-architecture',
    steps: [
      {
        title: 'Define services, volumes, and healthcheck',
        description: 'Gate `api` startup on `condition: service_healthy` rather than naive start order.',
      },
      {
        title: 'Launch stack with one command',
        description: 'Run `docker compose up -d` and tail unified logs with `docker compose logs -f`.',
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
    terminalCommand: 'docker compose up -d && docker compose ps',
    terminalOutput: 'NAME        SERVICE   STATUS\napp-db-1    db        Up (healthy)\napp-api-1   api       Up',
  },
  {
    number: '07',
    title: 'Multistage builds',
    level: 'Intermediate',
    summary:
      'Shrink production images by 80%+ by separating compilers and devDependencies from minimal non-root runtime images.',
    concepts: ['COPY --from', 'Non-root USER', 'Image Optimization'],
    relatedDoc: '/docs/production-docker/multi-stage-production-build',
    steps: [
      {
        title: 'Build TypeScript / native modules in builder stage',
        description: 'Discard build tools, compilers, and source TypeScript files after compilation.',
      },
      {
        title: 'Copy compiled output to minimal runtime stage',
        description: 'Run the final process under a non-root user (`USER 10001`).',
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
    terminalCommand: 'docker build -t api:prod . && docker images api:prod',
    terminalOutput: 'REPOSITORY   TAG    SIZE\napi          prod   134MB (down from 1.12GB)',
  },
  {
    number: '08',
    title: 'Production deployment on AWS EC2',
    level: 'Advanced',
    summary:
      'Configure EC2 host security, pull tagged images from a container registry, persist EBS volumes, and set up TLS.',
    concepts: ['AWS EC2', 'TLS Reverse Proxy', 'Production Lifecycle'],
    relatedDoc: '/docs/production-docker/docker-deployment-on-aws-ec2',
    steps: [
      {
        title: 'Harden EC2 Security Group & Docker log rotation',
        description: 'Allow only 80/443 publicly and configure `max-size: 10m` in `/etc/docker/daemon.json`.',
      },
      {
        title: 'Pull immutable SHA-tagged images & run Compose',
        description: 'Authenticate to ECR/GHCR, run `docker compose pull && docker compose up -d`, and verify health.',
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
    terminalCommand: 'docker compose -f compose.prod.yaml pull && docker compose -f compose.prod.yaml up -d',
    terminalOutput: '[+] Running 3/3\n ✔ Container proxy  Started\n ✔ Container api    Started\n ✔ Container db     Healthy',
  },
];

export function ProjectsPage() {
  useDocumentTitle('Practical Projects | DockerLearn');
  const [selectedNum, setSelectedNum] = useState<string>('01');
  const activeProject = PROJECTS.find((p) => p.number === selectedNum) ?? PROJECTS[0];

  return (
    <PageContainer>
      <div className="mb-8 space-y-2 border-b border-border pb-6">
        <Badge variant="brand" className="font-mono">
          Applied Tutorials
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Practical Projects</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          8 progressive hands-on projects connecting architecture concepts to real container builds
          and AWS EC2 production deployments. Select any project to inspect its implementation.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Project Selector List */}
        <div className="space-y-2.5 lg:col-span-5">
          {PROJECTS.map((project) => {
            const isSelected = project.number === activeProject.number;
            return (
              <button
                key={project.number}
                type="button"
                onClick={() => setSelectedNum(project.number)}
                className={cn(
                  'flex w-full flex-col rounded-lg border p-4 text-left transition-colors cursor-pointer',
                  isSelected
                    ? 'border-brand bg-brand-subtle/30 ring-1 ring-brand/25'
                    : 'border-border bg-card hover:border-foreground/25'
                )}
              >
                <div className="mb-1.5 flex w-full items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-brand">
                    <FolderGit2 className="h-3.5 w-3.5" />
                    PROJECT {project.number}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {project.level}
                  </Badge>
                </div>
                <div className="text-sm font-semibold text-foreground">{project.title}</div>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {project.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Project Walkthrough */}
        <div className="lg:col-span-7">
          <Card>
            <CardHeader className="border-b border-border bg-surface/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-brand">
                  PROJECT {activeProject.number} · {activeProject.level}
                </span>
                <Button asChild variant="outline" size="sm">
                  <Link to={activeProject.relatedDoc}>
                    Architecture Lesson
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <CardTitle className="pt-1 text-xl">{activeProject.title}</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                {activeProject.summary}
              </CardDescription>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {activeProject.concepts.map((concept) => (
                  <Badge key={concept} variant="secondary" className="text-[11px]">
                    {concept}
                  </Badge>
                ))}
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              <StepByStep title="Implementation Steps" steps={activeProject.steps} />

              {activeProject.codeBlock && (
                <CodeBlock
                  filename={activeProject.codeBlock.filename}
                  language={activeProject.codeBlock.language}
                  code={activeProject.codeBlock.code}
                />
              )}

              <TerminalBlock
                title={`Run Project ${activeProject.number}`}
                command={activeProject.terminalCommand}
                output={activeProject.terminalOutput}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
