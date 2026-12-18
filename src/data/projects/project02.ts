import type { GuidedProject } from './types';

export const PROJECT_02: GuidedProject = {
  id: 'lab-02',
  slug: 'nodejs',
  number: '02',
  title: 'Dockerizing a Node.js application',
  level: 'Beginner',
  summary:
    'Package a Node.js API cleanly with .dockerignore, cache-friendly Dockerfile instruction order, a non-root user, and instant dependency cache hits on rebuilds.',
  estimatedMinutes: 15,
  learningObjectives: [
    'Exclude local node_modules and secret .env files before sending build context.',
    'Order Dockerfile COPY instructions so npm dependencies stay cached when source files change.',
    'Drop root container privileges with the built-in unprivileged `node` user.',
  ],
  relatedDoc: '/docs/docker-images/image-layer-caching',
  finalConcepts: [
    'Filtering slow or sensitive host files via .dockerignore',
    'Instruction order & BuildKit layer cache hits',
    'Dropping root with USER node (UID 1000)',
    'Exec-form CMD signal handling',
  ],
  steps: [
    {
      id: 'p2-s1',
      title: 'Create .dockerignore to filter build context',
      goal: 'Block local node_modules, .git history, and .env files before BuildKit packages the directory.',
      language: 'text',
      filename: '.dockerignore',
      commandOrCode: `node_modules
.git
.env
*.log
dist`,
      whatThisDoes:
        'When `docker build .` starts, the CLI reads `.dockerignore` locally first. Skipping host `node_modules` avoids slow uploads and OS binary mismatches, and excluding `.env` prevents secrets from leaking into image layers.',
      expectedOutput: '(Saved .dockerignore in project root alongside package.json)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Only lightweight source and package manifests enter the build context tarball.',
        treeLines: [
          'Included: package.json, package-lock.json, src/server.js, Dockerfile',
          'Ignored:  node_modules/ (blocked), .git/ (blocked), .env (blocked)',
        ],
      },
      commonError: {
        symptom: 'Build context transfers hundreds of MB and leaks local `.env` secrets.',
        fix: 'Verify `.dockerignore` sits right inside the build context directory passed to `docker build`.',
      },
    },
    {
      id: 'p2-s2',
      title: 'Write a cache-ordered, non-root Dockerfile',
      goal: 'Install dependencies before copying app code, switch to USER node, and start in exec form.',
      language: 'dockerfile',
      filename: 'Dockerfile',
      commandOrCode: `FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .
USER node

EXPOSE 3000
CMD ["node", "src/server.js"]`,
      whatThisDoes:
        'Copies `package*.json` and runs `npm ci` **before** copying `src/` so source code edits never trigger slow `npm` reinstalls. `USER node` drops root privileges, and exec-form `CMD` lets Node receive `SIGTERM` cleanly.',
      expectedOutput: '(Saved cache-ordered production Dockerfile)',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Stable base + dependencies sit beneath fast-changing application source.',
        highlightLabel: 'Cache-ordered layers',
      },
      checkpoint: {
        question: 'Why do we copy `package*.json` and run `npm ci` before `COPY . .`?',
        options: [
          'Docker forbids running `npm` after `COPY . .`.',
          'So editing application source code later reuses the cached `npm ci` dependency layer cleanly.',
          'It deletes `package.json` from the final container.',
        ],
        correctIndex: 1,
        explanation: 'BuildKit invalidates a layer and every layer below it once a copied file changes; putting manifests first keeps `npm ci` cached across code edits.',
      },
    },
    {
      id: 'p2-s3',
      title: 'Build the layered OCI image',
      goal: 'Execute BuildKit to compile each Dockerfile step into an immutable tagged image.',
      language: 'bash',
      commandOrCode: 'docker build -t my-node-api:1.0 .',
      whatThisDoes:
        'Streams the filtered build context to BuildKit, installs production npm modules inside Layer 2, overlays your app code in Layer 3, records `USER node` + `CMD` metadata, and tags the resulting stack as `my-node-api:1.0`.',
      expectedOutput: ` => [1/4] FROM docker.io/library/node:20-alpine
 => [2/4] WORKDIR /app
 => [3/4] COPY package*.json ./ && RUN npm ci --omit=dev
 => [4/4] COPY . .
 => exporting to image my-node-api:1.0`,
      verifyCommand: 'docker images my-node-api:1.0',
      verifyOutput: `REPOSITORY    TAG   SIZE
my-node-api   1.0   142MB`,
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'BuildKit commits read-only layers and tags `my-node-api:1.0`.',
        highlightLabel: 'Image Built (1.0)',
      },
    },
    {
      id: 'p2-s4',
      title: 'Run the API container with runtime checks',
      goal: 'Launch node-api on host port 3000, inspect logs, and verify it executes as non-root UID 1000.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name node-api -p 3000:3000 my-node-api:1.0 && docker exec node-api whoami && docker logs node-api',
      whatThisDoes:
        'Boots your packaged API container in the background, verifies `whoami` reports `node` instead of `root`, and reads stdout logs emitted by Express/Node.',
      expectedOutput: `node
Server listening on port 3000`,
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Container `node-api` runs as UID 1000 (`node`) accepting HTTP traffic on `-p 3000:3000`.',
        highlightLabel: 'UID 1000 Running',
      },
      commonError: {
        symptom: 'Browser shows connection reset after Node logs `Listening on 127.0.0.1:3000`.',
        fix: 'Listen on `0.0.0.0` inside Node so Docker port-forwarding traffic entering `eth0` is accepted.',
      },
      checkpoint: {
        question: 'Why run Node as `USER node` instead of root inside the container?',
        options: [
          'It automatically increases Node RAM allocation.',
          'Least privilege: a compromised app process cannot modify system packages or write privileged container files.',
          'Docker Hub rejects images using root.',
        ],
        correctIndex: 1,
        explanation: 'Non-root containers sharply reduce blast radius if an application dependency has a vulnerability.',
      },
    },
    {
      id: 'p2-s5',
      title: 'Edit source code and observe BuildKit cache reuse',
      goal: 'Rebuild as v1.1 after a source edit and verify BuildKit hits CACHED for npm ci.',
      language: 'bash',
      commandOrCode: 'docker build -t my-node-api:1.1 .',
      whatThisDoes:
        'Re-evaluates the Dockerfile after modifying a file in `src/`. Because `package-lock.json` did not change, BuildKit skips `npm ci` (`CACHED`) and rebuilds ONLY the final `COPY . .` layer in under one second.',
      expectedOutput: ` => CACHED [2/4] WORKDIR /app
 => CACHED [3/4] COPY package*.json ./ && RUN npm ci --omit=dev
 => [4/4] COPY . .
 => exporting to image my-node-api:1.1`,
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Dependency layer stays CACHED; only the thin application layer re-executes.',
        highlightLabel: 'Cache Hit Proven',
      },
    },
  ],
};
