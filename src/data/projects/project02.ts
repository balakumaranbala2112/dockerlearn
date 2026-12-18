import type { GuidedProject } from './types';

export const PROJECT_02: GuidedProject = {
  id: 'lab-02',
  slug: 'nodejs',
  number: '02',
  title: 'Dockerizing a Node.js application',
  level: 'Beginner',
  summary:
    'Create a complete Express API from scratch, filter build context with .dockerignore, author a cache-ordered non-root Dockerfile (node:22-alpine), inspect image layers, prove BuildKit caching on code edits, and clean up.',
  outcomeSummary:
    'You built a layered OCI image for an Express API on node:22-alpine, ran it as non-root UID 1000 (node) on port 3000, observed sub-second BuildKit cache hits after editing server.js, and removed test artifacts cleanly.',
  estimatedMinutes: 30,
  learningObjectives: [
    'Organize a clean Node.js workspace and exclude local node_modules and .env secrets with .dockerignore.',
    'Order Dockerfile COPY instructions so npm dependencies remain cached across source code edits.',
    'Harden runtime security by dropping root privileges with USER node (UID 1000).',
    'Inspect built layers with docker image history and verify BuildKit cache hits on rebuilds.',
  ],
  prerequisites: ['Docker Engine running locally (Project 01 completed)'],
  relatedDoc: '/docs/docker-images/image-layer-caching',
  finalConcepts: [
    'Filtering slow or sensitive host files via .dockerignore',
    'Instruction order & BuildKit layer cache hits',
    'Dropping root privileges with USER node (UID 1000)',
    'Exec-form CMD clean SIGTERM signal handling',
  ],
  steps: [
    {
      id: 'p2-s1',
      title: 'Create a dedicated workspace directory',
      intro:
        'Because `docker build .` packages everything inside your current working directory as the build context, starting inside an empty project folder prevents accidentally sending unrelated Desktop or Home files to BuildKit.',
      goal: 'Create a `node-docker-lab` folder, switch into it, and verify it starts clean.',
      whyItMatters:
        'Running `docker build .` from your home directory can hang for minutes while Docker tars gigabytes of personal files. A clean workspace keeps build contexts fast and predictable.',
      prerequisites: 'Docker Engine running locally.',
      whereToRun: 'Your local terminal (macOS/Linux shell or Windows PowerShell).',
      language: 'bash',
      beforeYouStart: [
        'Choose a parent folder where you keep coding projects (for example `~/projects` or `C:\\dev`).',
      ],
      commandOrCode: 'mkdir -p node-docker-lab && cd node-docker-lab && ls -la',
      commandBreakdown: [
        { token: 'mkdir -p node-docker-lab', meaning: 'Creates the project directory if it does not already exist.' },
        { token: 'cd node-docker-lab', meaning: 'Enters the new folder so relative paths and `docker build .` work cleanly.' },
        { token: 'ls -la', meaning: 'Lists directory contents (use `dir` in Windows PowerShell) to confirm the folder is empty.' },
      ],
      commands: [
        {
          label: 'Create and enter the workspace folder',
          command: 'mkdir -p node-docker-lab && cd node-docker-lab && ls -la',
          windowsCommand: 'mkdir node-docker-lab -Force | Out-Null; cd node-docker-lab; dir',
          explanation: 'Creates `node-docker-lab`, sets it as your active working directory, and confirms it is empty.',
          expectedOutput: `total 0
drwxr-xr-x  2 user  staff   64 Dec 15 10:20 .
drwxr-xr-x  8 user  staff  256 Dec 15 10:20 ..`,
          outputAnnotations: [
            { match: 'total 0', note: 'Confirms zero stray files exist in the workspace before creating our Node app.' },
          ],
          variesNote: 'PowerShell `dir` returns an empty listing with no rows until files are added.',
        },
      ],
      expectedOutput: 'Empty node-docker-lab directory ready for source files',
      outputExplanation:
        'Your terminal prompt now sits inside `node-docker-lab`, ready to hold the Express app, `.dockerignore`, and `Dockerfile`.',
      whatThisDoes:
        'Prepares an isolated directory on your host filesystem so the upcoming Docker build context includes only files meant for this API.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Clean workspace node-docker-lab created as the future Docker build context root.',
        highlightLabel: 'Workspace Ready',
      },
      doneWhen: [
        'Your terminal working directory (`pwd` / `Get-Location`) ends with `node-docker-lab`.',
      ],
      troubleshooting: [
        {
          symptom: 'mkdir: cannot create directory: Permission denied',
          cause: 'Current working directory is a system-protected folder such as `/` or `C:\\Windows\\System32`.',
          fix: 'First run `cd ~` (or `cd $HOME` in PowerShell), then create `node-docker-lab`.',
        },
      ],
      keyTakeaways: [
        'Every `docker build .` starts by packaging the current folder as build context.',
        'Always create one dedicated project folder per Dockerized service.',
      ],
      nextStepHint: 'Add the complete runnable Express API source files inside `node-docker-lab`.',
    },
    {
      id: 'p2-s2',
      title: 'Create the sample Node.js Express API files',
      intro:
        'You do not even need Node.js installed locally to build this app inside Docker. Let us create four clean project files (`package.json`, `server.js`, `.env.example`, and `.gitignore`) inside `node-docker-lab`.',
      goal: 'Create a complete, runnable Express HTTP server with `/health` and `/` endpoints plus graceful `SIGTERM` handling.',
      whyItMatters:
        'Docker containers expect servers to bind `0.0.0.0` (not `127.0.0.1`), expose a lightweight `/health` probe, and handle `SIGTERM` cleanly so `docker stop` exits in milliseconds instead of waiting 10 seconds.',
      prerequisites: 'Terminal positioned inside `node-docker-lab`.',
      whereToRun: 'Save these four files inside `node-docker-lab/` using your editor, then inspect them in your terminal.',
      language: 'javascript',
      beforeYouStart: [
        'Create each file with the exact filename shown (note the leading dot on `.env.example` and `.gitignore`).',
      ],
      files: [
        {
          path: 'package.json',
          language: 'json',
          content: `{
  "name": "my-node-api",
  "version": "1.0.0",
  "description": "DockerLearn sample Express API",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.21.2"
  }
}`,
          explanation: [
            { lines: '1-7', note: 'Defines project metadata and `start` entrypoint pointing to `server.js`.' },
            { lines: '8-10', note: 'Pins Express 4.x as the only production dependency.' },
          ],
        },
        {
          path: 'server.js',
          language: 'javascript',
          content: `const express = require('express');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const APP_ENV = process.env.APP_ENV || 'development';
const VERSION = '1.0.0';

app.get('/', (req, res) => {
  res.json({
    service: 'my-node-api',
    version: VERSION,
    env: APP_ENV,
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    version: VERSION,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(\`my-node-api v\${VERSION} listening on 0.0.0.0:\${PORT} (\${APP_ENV})\`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    process.exit(0);
  });
});`,
          explanation: [
            { lines: '4-6', note: 'Reads `PORT` and `APP_ENV` from environment variables with safe defaults.' },
            { lines: '8-22', note: 'Serves JSON info on `/` and container readiness status on `/health`.' },
            { lines: '24-26', note: 'Binds `0.0.0.0` so forwarded traffic from `-p 3000:3000` can reach Express.' },
            { lines: '28-33', note: 'Handles `SIGTERM` cleanly when `docker stop` shuts down the container.' },
          ],
        },
        {
          path: '.env.example',
          language: 'ini',
          content: `PORT=3000
APP_ENV=production
# Copy to .env for local testing only; never bake .env into Docker images.`,
          explanation: [
            { lines: '1-3', note: 'Documents required runtime environment variables safely without real secrets.' },
          ],
        },
        {
          path: '.gitignore',
          language: 'text',
          content: `node_modules/
.env
*.log
dist/`,
          explanation: [
            { lines: '1-4', note: 'Keeps installed dependencies, local secrets, logs, and build artifacts out of Git.' },
          ],
        },
      ],
      commandOrCode: 'ls -la && cat package.json',
      commandBreakdown: [
        { token: 'ls -la', meaning: 'Shows hidden dot-files (`.env.example`, `.gitignore`) alongside `package.json` and `server.js`.' },
        { token: 'cat package.json', meaning: 'Verifies `package.json` was saved with valid JSON and zero stray formatting.' },
      ],
      commands: [
        {
          label: 'Verify all four application files exist inside node-docker-lab',
          command: 'ls -la && cat package.json',
          windowsCommand: 'dir -Force; Get-Content package.json',
          explanation: 'Lists regular and hidden dot-files and prints `package.json` to confirm everything is saved in the right folder.',
          expectedOutput: `.env.example
.gitignore
package.json
server.js
{
  "name": "my-node-api",
  "version": "1.0.0",
  ...
}`,
          outputAnnotations: [
            { match: 'package.json / server.js', note: 'Application manifest and Express server exist at workspace root.' },
            { match: '.env.example / .gitignore', note: 'Leading-dot configuration files saved cleanly without extra `.txt` extensions.' },
          ],
        },
      ],
      expectedOutput: `.env.example  .gitignore  package.json  server.js`,
      outputExplanation:
        'All four source files live directly inside `node-docker-lab/`. Notice Express explicitly binds `0.0.0.0` so port mapping works reliably.',
      whatThisDoes:
        'Establishes a self-contained Node.js API project on disk ready to be filtered and packaged into an OCI image.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Source workspace holds package.json, server.js, .env.example, and .gitignore.',
        highlightLabel: '4 Source Files',
      },
      doneWhen: [
        '`package.json`, `server.js`, `.env.example`, and `.gitignore` are saved in `node-docker-lab/`.',
        '`package.json` contains valid JSON with `"express"` under `"dependencies"`.',
      ],
      troubleshooting: [
        {
          symptom: 'Windows Notepad saves `.gitignore.txt` or `package.json.txt`',
          cause: 'Windows hides known extensions by default and appends `.txt` if "All Files" is not chosen.',
          fix: 'Save from VS Code or rename via PowerShell (`Rename-Item package.json.txt package.json`).',
        },
      ],
      keyTakeaways: [
        'Containerized web servers must listen on `0.0.0.0`, never `127.0.0.1`.',
        'Handling `SIGTERM` lets `docker stop` shut down Node cleanly instead of force-killing after 10 seconds.',
      ],
      nextStepHint: 'Create `.dockerignore` so local `node_modules` and `.env` files never enter the Docker build context.',
    },
    {
      id: 'p2-s3',
      title: 'Create .dockerignore to filter the build context',
      intro:
        'When `docker build` runs, the CLI packages your current directory into an archive and streams it to BuildKit. Without `.dockerignore`, heavy local `node_modules`, `.git` history, and secret `.env` files get uploaded on every build.',
      goal: 'Author `.dockerignore` blocking `node_modules`, `.git`, `.env`, logs, and build artifacts.',
      whyItMatters:
        'Host `node_modules` may hold macOS/Windows native binaries incompatible with Alpine Linux, slows builds down dramatically, and leaking `.env` into an image layer exposes secrets to anyone who pulls the image.',
      prerequisites: 'Workspace files saved inside `node-docker-lab/`.',
      whereToRun: 'Save as `.dockerignore` inside `node-docker-lab/`.',
      language: 'text',
      filename: '.dockerignore',
      beforeYouStart: [
        'Double-check the filename starts with a dot (`.dockerignore`) and has no `.txt` suffix.',
      ],
      files: [
        {
          path: '.dockerignore',
          language: 'text',
          content: `node_modules
.git
.env
.env.*
!.env.example
*.log
dist`,
          explanation: [
            { lines: '1', note: 'Excludes host `node_modules`; Docker installs clean Linux packages inside the container.' },
            { lines: '2-5', note: 'Blocks `.git` history and `.env` secret files while still allowing safe `.env.example`.' },
            { lines: '6-7', note: 'Skips temporary debug logs and compiled output folders.' },
          ],
        },
      ],
      commandOrCode: 'cat .dockerignore',
      commandBreakdown: [
        { token: 'node_modules', meaning: 'Ignored before transfer so BuildKit never uploads host packages.' },
        { token: '.env / .env.*', meaning: 'Prevents `COPY . .` from accidentally embedding local secrets inside image layers.' },
        { token: '!.env.example', meaning: 'Negation pattern keeping the safe non-secret template visible if needed.' },
      ],
      commands: [
        {
          label: 'Confirm .dockerignore contents on disk',
          command: 'cat .dockerignore',
          windowsCommand: 'Get-Content .dockerignore',
          explanation: 'Prints `.dockerignore` to verify each exclusion pattern is saved cleanly.',
          expectedOutput: `node_modules
.git
.env
.env.*
!.env.example
*.log
dist`,
          outputAnnotations: [
            { match: '.env', note: 'Even if you later create a local `.env` file, Docker will ignore it during `docker build`.' },
          ],
        },
      ],
      expectedOutput: 'Saved .dockerignore in node-docker-lab/',
      outputExplanation:
        '`.dockerignore` behaves like `.gitignore`, except it filters files client-side before the Docker CLI sends the build context.',
      whatThisDoes:
        'Instructs the Docker CLI to drop matched files locally before packaging the context stream sent to BuildKit.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Only manifests and source files pass through the .dockerignore gate into BuildKit.',
        highlightLabel: 'Context Filtered',
      },
      doneWhen: [
        '`.dockerignore` exists at the root of `node-docker-lab/` alongside `package.json`.',
      ],
      troubleshooting: [
        {
          symptom: 'Docker still copies `.env` or `node_modules` during `COPY . .`',
          cause: 'File was misnamed (`dockerignore` without dot, or `.dockerignore.txt`) or placed in a parent folder.',
          fix: 'Run `ls -la` / `dir -Force` inside `node-docker-lab` and verify the exact filename `.dockerignore`.',
        },
      ],
      keyTakeaways: [
        'Every Node.js Docker project needs `.dockerignore` before running `docker build`.',
        'Pass secrets at runtime with `-e` or `--env-file`, never via `COPY . .`.',
      ],
      nextStepHint: 'Write a cache-ordered, non-root `Dockerfile` using `node:22-alpine`.',
    },
    {
      id: 'p2-s4',
      title: 'Write a cache-ordered, non-root Dockerfile',
      intro:
        'A Dockerfile executes top-to-bottom and caches each layer unless its inputs change. Copying `package*.json` and installing npm packages BEFORE `COPY . .` keeps dependencies cached whenever you edit `server.js`.',
      goal: 'Author a `Dockerfile` starting from `node:22-alpine`, ordering dependencies before source, and switching to `USER node`.',
      whyItMatters:
        'Putting `COPY . .` above `npm install` forces Docker to re-download every npm package after a one-line edit in `server.js`. Switching to `USER node` enforces least privilege at runtime.',
      prerequisites: '`.dockerignore`, `package.json`, and `server.js` saved in `node-docker-lab/`.',
      whereToRun: 'Save as `Dockerfile` (capital D, no extension) inside `node-docker-lab/`.',
      language: 'dockerfile',
      filename: 'Dockerfile',
      beforeYouStart: [
        'Confirm `Dockerfile` has no `.txt` extension.',
      ],
      files: [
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
            { lines: '1-2', note: 'Uses official Node 22 Alpine base image and creates `/app` working directory.' },
            { lines: '4-5', note: 'Copies only `package.json` (and `package-lock.json` if present) and installs production dependencies.' },
            { lines: '7-9', note: 'Copies app source last, grants ownership to `node`, and switches runtime user to UID 1000 (`node`).' },
            { lines: '11-12', note: 'Documents container port 3000 and starts Node directly as PID 1 in exec form.' },
          ],
        },
      ],
      commandOrCode: 'cat Dockerfile',
      commandBreakdown: [
        { token: 'FROM node:22-alpine', meaning: 'Minimal Node 22 + Alpine Linux base image (~155 MB instead of ~1.1 GB Debian).' },
        { token: 'COPY package*.json ./', meaning: 'Wildcard matches `package.json` and optional `package-lock.json`.' },
        { token: 'RUN npm install --omit=dev', meaning: 'Installs runtime dependencies only (use `npm ci --omit=dev` when a lockfile is committed).' },
        { token: 'COPY . .', meaning: 'Copies `server.js` and remaining non-ignored files AFTER dependencies.' },
        { token: 'USER node', meaning: 'Drops root privileges so the API runs as built-in unprivileged user `node` (UID 1000).' },
      ],
      commands: [
        {
          label: 'Inspect the saved Dockerfile',
          command: 'cat Dockerfile',
          windowsCommand: 'Get-Content Dockerfile',
          explanation: 'Confirms all instructions and exec-form `CMD` syntax are saved cleanly.',
          expectedOutput: `FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .
RUN chown -R node:node /app
USER node

EXPOSE 3000
CMD ["node", "server.js"]`,
          outputAnnotations: [
            { match: 'COPY package*.json ./', note: 'Separated from `COPY . .` so editing `server.js` does not bust the `npm install` cache.' },
            { match: 'CMD ["node", "server.js"]', note: 'JSON exec-form runs `node` directly as PID 1 so `SIGTERM` reaches `server.js`.' },
          ],
        },
      ],
      expectedOutput: 'Saved cache-ordered non-root Dockerfile',
      outputExplanation:
        'Each instruction forms an immutable layer from stable base (`node:22-alpine`) -> dependencies -> fast-changing source -> unprivileged `USER node`.',
      whatThisDoes:
        'Defines the declarative build recipe that BuildKit will compile into an OCI image.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Dependencies sit below COPY . . so source edits preserve the npm install cache.',
        highlightLabel: 'Cache-Ordered Layers',
      },
      doneWhen: [
        '`Dockerfile` exists in `node-docker-lab/` with `COPY package*.json ./` above `COPY . .` and `USER node`.',
      ],
      troubleshooting: [
        {
          symptom: 'Dockerfile saved as `Dockerfile.txt` or `dockerfile` fails to be detected',
          cause: 'Windows text editors append `.txt` unless "All Files" is selected.',
          fix: 'Rename cleanly (`Rename-Item Dockerfile.txt Dockerfile` in PowerShell).',
        },
      ],
      keyTakeaways: [
        'Copy dependency manifests before application code to protect BuildKit layer cache.',
        'Always use exec-form `CMD ["node", "server.js"]` for clean signal delivery and `USER node` for least privilege.',
      ],
      nextStepHint: 'Compile this Dockerfile into `my-node-api:1.0` using Docker BuildKit.',
      checkpoint: {
        question: 'Why copy `package*.json` and run `npm install` before `COPY . .`?',
        options: [
          'Docker forbids running `npm` after `COPY . .`.',
          'So changing `server.js` later reuses the cached `npm install` dependency layer cleanly.',
          'It automatically deletes `package.json` from the final image.',
        ],
        correctIndex: 1,
        explanation: 'BuildKit invalidates a layer and every instruction after it once a copied file changes; putting manifests first keeps dependencies cached.',
      },
    },
    {
      id: 'p2-s5',
      title: 'Build the layered OCI image with BuildKit',
      intro:
        'Now pass your `.dockerignore`-filtered workspace and `Dockerfile` to `docker build`. BuildKit pulls `node:22-alpine`, executes each instruction in an ephemeral build container, and exports a tagged OCI image.',
      goal: 'Build `my-node-api:1.0` from the current directory and confirm it appears in `docker images`.',
      whyItMatters:
        'Tagging images with explicit semantic versions (`:1.0`) rather than floating `:latest` lets you trace releases and roll back safely.',
      prerequisites: '`.dockerignore`, `package.json`, `server.js`, and `Dockerfile` in `node-docker-lab/`.',
      whereToRun: 'Your local terminal inside `node-docker-lab/`.',
      language: 'bash',
      beforeYouStart: [
        'Run `pwd` (`Get-Location` in PowerShell) to confirm you are inside `node-docker-lab/`.',
      ],
      commandOrCode: 'docker build -t my-node-api:1.0 .',
      commandBreakdown: [
        { token: 'docker build', meaning: 'Invokes Docker BuildKit to assemble an OCI image from `Dockerfile`.' },
        { token: '-t my-node-api:1.0', meaning: 'Tags the exported image as repository `my-node-api` with version tag `1.0`.' },
        { token: '.', meaning: 'Sets the current directory (`node-docker-lab`) as the build context.' },
      ],
      commands: [
        {
          label: 'Build my-node-api:1.0 with BuildKit',
          command: 'docker build -t my-node-api:1.0 .',
          explanation: 'Streams the filtered context to BuildKit, installs Express inside Alpine, and tags the resulting image.',
          expectedOutput: `[+] Building 9.4s (10/10) FINISHED
 => [internal] load build definition from Dockerfile
 => [internal] load .dockerignore
 => [internal] load metadata for docker.io/library/node:22-alpine
 => [1/6] FROM docker.io/library/node:22-alpine
 => [2/6] WORKDIR /app
 => [3/6] COPY package*.json ./
 => [4/6] RUN npm install --omit=dev
 => [5/6] COPY . .
 => [6/6] RUN chown -R node:node /app
 => exporting to image
 => => naming to docker.io/library/my-node-api:1.0`,
          outputAnnotations: [
            { match: '[internal] load .dockerignore', note: 'BuildKit applied `.dockerignore` rules before transferring context.' },
            { match: '[4/6] RUN npm install --omit=dev', note: 'Express was installed inside Linux Alpine, independent of your host OS.' },
            { match: 'naming to docker.io/library/my-node-api:1.0', note: 'Final immutable image registered locally under tag `1.0`.' },
          ],
          variesNote: 'Build duration (`9.4s`), step hashes, and `node:22-alpine` pull time vary by network speed.',
        },
        {
          label: 'Verify the new image exists locally',
          command: 'docker images my-node-api',
          explanation: 'Lists local images matching `my-node-api` and prints their size.',
          expectedOutput: `REPOSITORY    TAG   IMAGE ID       CREATED          SIZE
my-node-api   1.0   7e90a12b34c5   12 seconds ago   165MB`,
          outputAnnotations: [
            { match: '165MB', note: 'Compact total footprint combining Alpine Linux, Node 22, Express, and your app code.' },
          ],
          variesNote: '`IMAGE ID` and exact `SIZE` (~155 to 175 MB depending on CPU architecture) will vary.',
        },
      ],
      expectedOutput: `=> exporting to image -> naming to docker.io/library/my-node-api:1.0
my-node-api   1.0   7e90a12b34c5   165MB`,
      outputExplanation:
        'BuildKit executed all six build stages cleanly and committed `my-node-api:1.0` to your local image store.',
      whatThisDoes:
        'Transfers allowed context files, runs intermediate build containers for each `WORKDIR`, `COPY`, and `RUN` step, records diff layers, and attaches `USER node`, `EXPOSE 3000`, and `CMD`.',
      verifyCommand: 'docker images my-node-api:1.0',
      verifyOutput: `REPOSITORY    TAG   IMAGE ID       SIZE
my-node-api   1.0   7e90a12b34c5   165MB`,
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'BuildKit compiles Dockerfile instructions into cached OCI layers tagged my-node-api:1.0.',
        highlightLabel: 'Built v1.0',
      },
      doneWhen: [
        '`docker build -t my-node-api:1.0 .` finishes with `naming to docker.io/library/my-node-api:1.0`.',
        '`docker images my-node-api` displays tag `1.0`.',
      ],
      troubleshooting: [
        {
          symptom: 'ERROR: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory',
          cause: 'Your terminal is not inside `node-docker-lab/`, or the file is named `Dockerfile.txt`.',
          fix: 'Run `ls -la` / `dir` to confirm `Dockerfile` sits in the current folder and verify the trailing `.` on `docker build`.',
        },
      ],
      cleanup: 'docker rmi my-node-api:1.0',
      keyTakeaways: [
        'Each instruction creates an independent layer snapshot.',
        'Always tag builds explicitly (`:1.0`) for reproducible rollbacks.',
      ],
      nextStepHint: 'Inspect every layer inside `my-node-api:1.0` using `docker image history`.',
    },
    {
      id: 'p2-s6',
      title: 'Inspect image layers with docker image history',
      intro:
        'Before deploying any image, inspect how many megabytes each Dockerfile instruction added. `docker image history` exposes both your layers and the inherited `node:22-alpine` base layers.',
      goal: 'Inspect the layer stack of `my-node-api:1.0` and identify which instructions add disk bytes vs 0B metadata.',
      whyItMatters:
        'Seeing exact layer sizes helps you spot bloated `COPY` steps or leftover package caches immediately.',
      prerequisites: '`my-node-api:1.0` built in Step 05.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm `my-node-api:1.0` appears in `docker images`.',
      ],
      commandOrCode: 'docker image history my-node-api:1.0',
      commandBreakdown: [
        { token: 'docker image history', meaning: 'Prints every layer from top (newest instruction) down to base OS rootfs.' },
        { token: 'my-node-api:1.0', meaning: 'Target image repository and tag to inspect.' },
      ],
      commands: [
        {
          label: 'Inspect all layers of my-node-api:1.0',
          command: 'docker image history my-node-api:1.0',
          explanation: 'Lists each build step, size contribution, and Dockerfile instruction in reverse chronological order.',
          expectedOutput: `IMAGE          CREATED              CREATED BY                                      SIZE      COMMENT
7e90a12b34c5   About a minute ago   CMD ["node" "server.js"]                        0B        buildkit.dockerfile.v0
<missing>      About a minute ago   EXPOSE map[3000/tcp:{}]                         0B        buildkit.dockerfile.v0
<missing>      About a minute ago   USER node                                       0B        buildkit.dockerfile.v0
<missing>      About a minute ago   RUN /bin/sh -c chown -R node:node /app # bui…   8.4MB     buildkit.dockerfile.v0
<missing>      About a minute ago   COPY . . # buildkit                             4.1kB     buildkit.dockerfile.v0
<missing>      About a minute ago   RUN /bin/sh -c npm install --omit=dev # buil…   8.3MB     buildkit.dockerfile.v0
<missing>      About a minute ago   COPY package*.json ./ # buildkit                412B      buildkit.dockerfile.v0
<missing>      About a minute ago   WORKDIR /app # buildkit                         0B        buildkit.dockerfile.v0
<missing>      2 weeks ago          CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      2 weeks ago          RUN /bin/sh -c ... (Node 22 + Alpine install)   148MB     buildkit.dockerfile.v0`,
          outputAnnotations: [
            { match: 'CMD / EXPOSE / USER', note: 'Configuration-only metadata layers occupy `0B`.' },
            { match: 'COPY . . (4.1kB)', note: 'Tiny layer because `.dockerignore` kept `node_modules` out.' },
            { match: 'RUN ... npm install (8.3MB)', note: 'Express dependencies isolated in their own cacheable layer beneath `COPY . .`.' },
          ],
          variesNote: 'Exact KB/MB numbers vary slightly by npm Express sub-dependencies and architecture.',
        },
      ],
      expectedOutput: `CMD ["node" "server.js"]  0B
USER node                 0B
COPY . .                  4.1kB
RUN npm install           8.3MB
node:22-alpine base       ~148MB`,
      outputExplanation:
        'Top metadata layers take `0B`, your source code layer is only a few kilobytes, and Express sits in its own 8.3 MB layer ready to be reused on future rebuilds.',
      whatThisDoes:
        'Queries the local image manifest history without starting a container.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Top 0B metadata -> tiny COPY . . -> cached npm install -> node:22-alpine base.',
        highlightLabel: 'Layer Stack',
      },
      doneWhen: [
        'You can locate `USER node`, `COPY . .`, `RUN ... npm install --omit=dev`, and `COPY package*.json` in `docker image history`.',
      ],
      troubleshooting: [
        {
          symptom: 'Error response from daemon: No such image: my-node-api:1.0',
          cause: 'Image was built with a different tag or not built yet.',
          fix: 'Run `docker images` to see available tags or re-run Step 05.',
        },
      ],
      cleanup: 'docker rmi my-node-api:1.0',
      keyTakeaways: [
        '`docker image history` shows both layer sizes and the exact order BuildKit caches them.',
        'Note how `chown -R` on large folders duplicates owned files into an extra layer; for huge apps, `COPY --chown=node:node` avoids that duplicate.',
      ],
      nextStepHint: 'Launch `my-node-api:1.0` as a detached container mapped to host port 3000.',
    },
    {
      id: 'p2-s7',
      title: 'Run the non-root API container on port 3000',
      intro:
        'Now run your custom image as a background container named `node-api`. We pass `APP_ENV=production` at runtime via `-e` instead of hardcoding environment files inside the image.',
      goal: 'Start `node-api` with `-d -p 3000:3000 -e APP_ENV=production` and read startup logs.',
      whyItMatters:
        'Passing configuration via `-e` lets one identical immutable image run in development, staging, and production without rebuilding.',
      prerequisites: '`my-node-api:1.0` built locally.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Ensure nothing else on your laptop is currently using port `3000` (such as a local React or Node dev server).',
      ],
      commandOrCode: 'docker run -d --name node-api -p 3000:3000 -e APP_ENV=production my-node-api:1.0',
      commandBreakdown: [
        { token: '-d --name node-api', meaning: 'Runs the container detached in the background under name `node-api`.' },
        { token: '-p 3000:3000', meaning: 'Forwards host TCP port 3000 -> container TCP port 3000.' },
        { token: '-e APP_ENV=production', meaning: 'Injects `APP_ENV=production` into `process.env` at container startup.' },
      ],
      commands: [
        {
          label: 'Start node-api container with port 3000 mapped',
          command: 'docker run -d --name node-api -p 3000:3000 -e APP_ENV=production my-node-api:1.0',
          explanation: 'Launches `node server.js` as UID 1000 (`node`) inside a fresh container.',
          expectedOutput: '4f8c2a19d3e07b654321fedcba0987654321fedcba0987654321fedcba098765',
          outputAnnotations: [
            { match: '4f8c2a19d3e0...', note: 'Unique container ID printed by detached `docker run`.' },
          ],
          variesNote: 'Container ID differs on every run.',
        },
        {
          label: 'Check container status and startup logs',
          command: 'docker ps --filter "name=node-api" && docker logs node-api',
          windowsCommand: 'docker ps --filter "name=node-api"; docker logs node-api',
          explanation: 'Confirms `node-api` stayed `Up` and Express logged its listening banner.',
          expectedOutput: `CONTAINER ID   IMAGE             COMMAND            CREATED         STATUS         PORTS                    NAMES
4f8c2a19d3e0   my-node-api:1.0   "node server.js"   3 seconds ago   Up 2 seconds   0.0.0.0:3000->3000/tcp   node-api
my-node-api v1.0.0 listening on 0.0.0.0:3000 (production)`,
          outputAnnotations: [
            { match: 'Up 2 seconds', note: 'Proves `node server.js` started cleanly without crashing.' },
            { match: 'listening on 0.0.0.0:3000 (production)', note: 'Confirms `-e APP_ENV=production` reached Node runtime.' },
          ],
        },
      ],
      expectedOutput: `CONTAINER ID   IMAGE             STATUS         PORTS                    NAMES
4f8c2a19d3e0   my-node-api:1.0   Up 2 seconds   0.0.0.0:3000->3000/tcp   node-api
my-node-api v1.0.0 listening on 0.0.0.0:3000 (production)`,
      outputExplanation:
        'Express is running inside `node-api` on `0.0.0.0:3000`, wired out to `localhost:3000` on your host.',
      whatThisDoes:
        'Creates a writable container layer on top of `my-node-api:1.0`, applies environment variable `APP_ENV`, maps host port 3000, and runs `node server.js` as UID 1000.',
      verifyCommand: 'docker ps --filter "name=node-api"',
      verifyOutput: `4f8c2a19d3e0   my-node-api:1.0   Up 2 seconds   0.0.0.0:3000->3000/tcp   node-api`,
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host :3000 forwards into node-api :3000 running PID 1 node with APP_ENV=production.',
        highlightLabel: 'Running :3000',
      },
      doneWhen: [
        '`docker ps` shows `node-api` `Up` on `0.0.0.0:3000->3000/tcp`.',
        '`docker logs node-api` prints `my-node-api v1.0.0 listening on 0.0.0.0:3000 (production)`.',
      ],
      troubleshooting: [
        {
          symptom: 'Bind for 0.0.0.0:3000 failed: port is already allocated',
          cause: 'Another local app or container is listening on port 3000.',
          fix: 'Stop the existing process or publish an alternate host port such as `-p 3001:3000`.',
        },
        {
          symptom: 'Container exits immediately with `Error: Cannot find module \'express\'`',
          cause: '`npm install --omit=dev` was missing or `node_modules` was overwritten by a host mount.',
          fix: 'Check `Dockerfile` has `RUN npm install --omit=dev` and rebuild `my-node-api:1.0`.',
        },
      ],
      cleanup: 'docker rm -f node-api',
      keyTakeaways: [
        'One immutable image adapts across environments via runtime `-e` flags.',
        'Always check `docker logs` immediately after starting a new service container.',
      ],
      nextStepHint: 'Test the live `/health` endpoint and verify the container Linux user identity.',
    },
    {
      id: 'p2-s8',
      title: 'Verify live HTTP /health and non-root UID 1000',
      intro:
        'Now let us prove two things against the live container: first that Express answers `/health` with JSON `200 OK`, and second that the running process inside `node-api` executes as unprivileged `uid=1000(node)` rather than `root`.',
      goal: 'Query `http://localhost:3000/health` and inspect `docker exec node-api id`.',
      whyItMatters:
        'Running Node as `root` (`uid=0`) increases blast radius if a dependency or route is ever compromised. Verifying `uid=1000(node)` ensures your `USER node` hardening actually took effect.',
      prerequisites: 'Container `node-api` running on port 3000.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm `node-api` is `Up` in `docker ps`.',
      ],
      commandOrCode: 'curl -i http://localhost:3000/health && docker exec node-api id',
      commandBreakdown: [
        { token: 'curl -i http://localhost:3000/health', meaning: 'Sends GET `/health` and prints HTTP headers plus JSON payload.' },
        { token: 'docker exec node-api id', meaning: 'Prints Linux UID, GID, and group memberships for the active user inside `node-api`.' },
      ],
      commands: [
        {
          label: 'Call the live /health endpoint',
          command: 'curl -i http://localhost:3000/health',
          windowsCommand: 'curl.exe -i http://localhost:3000/health',
          explanation: 'Verifies HTTP `200 OK` and JSON body from your containerized Express server.',
          expectedOutput: `HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 48

{"status":"ok","version":"1.0.0","uptimeSeconds":14}`,
          outputAnnotations: [
            { match: 'HTTP/1.1 200 OK', note: 'Confirms port 3000 mapping and Express routing work end to end.' },
            { match: '"status":"ok"', note: 'Health check JSON returned directly from `server.js`.' },
          ],
          variesNote: '`uptimeSeconds` reflects how long `node-api` has been running.',
        },
        {
          label: 'Verify non-root Linux user identity inside node-api',
          command: 'docker exec node-api id',
          explanation: 'Checks the numeric UID and username used inside the container.',
          expectedOutput: 'uid=1000(node) gid=1000(node) groups=1000(node)',
          outputAnnotations: [
            { match: 'uid=1000(node)', note: 'Proves `USER node` dropped `root` (`uid=0`) privileges inside the container.' },
          ],
        },
      ],
      expectedOutput: `HTTP/1.1 200 OK
{"status":"ok","version":"1.0.0","uptimeSeconds":14}
uid=1000(node) gid=1000(node) groups=1000(node)`,
      outputExplanation:
        'Your container serves live JSON over HTTP on port 3000 while running completely unprivileged as `uid=1000(node)`.',
      whatThisDoes:
        'Exercises the published inbound port via HTTP and queries `/usr/bin/id` inside the running container namespaces.',
      verifyCommand: 'docker exec node-api whoami',
      verifyOutput: 'node',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'curl -> Host :3000 -> Container node-api :3000 running as uid=1000(node).',
        highlightLabel: 'uid=1000(node)',
      },
      doneWhen: [
        '`/health` returns `HTTP/1.1 200 OK` and `{"status":"ok",...}`.',
        '`docker exec node-api id` prints `uid=1000(node)`.',
      ],
      troubleshooting: [
        {
          symptom: 'curl: (52) Empty reply from server or Connection reset',
          cause: 'Server bound `127.0.0.1` instead of `0.0.0.0` inside `server.js`.',
          fix: 'Verify `app.listen(PORT, \'0.0.0.0\', ...)` in `server.js` and rebuild the image.',
        },
      ],
      cleanup: 'docker rm -f node-api',
      keyTakeaways: [
        '`docker exec <name> id` is the standard audit check for non-root container hardening.',
        'Health endpoints (`/health`) allow Docker, Compose, and orchestrators to verify readiness.',
      ],
      nextStepHint: 'Edit `server.js` and rebuild as `:1.1` to observe BuildKit reusing the cached `npm install` layer.',
      checkpoint: {
        question: 'Why run Node as `USER node` (UID 1000) instead of default `root` (UID 0)?',
        options: [
          'It automatically doubles Node heap memory.',
          'Least privilege: an exploited app process cannot alter root-owned system files or binaries.',
          'Docker refuses to bind port 3000 as root.',
        ],
        correctIndex: 1,
        explanation: 'Dropping root shrinks the blast radius if an application endpoint or dependency is ever exploited.',
      },
    },
    {
      id: 'p2-s9',
      title: 'Rebuild after editing server.js to observe layer caching',
      intro:
        'Now simulate normal daily development: update `VERSION` in `server.js` from `1.0.0` to `1.1.0` while leaving `package.json` untouched, then build `my-node-api:1.1` and watch BuildKit skip `npm install` completely.',
      goal: 'Modify `server.js`, observe `CACHED` on `npm install`, swap `node-api` to `:1.1`, and verify `/health` reports `1.1.0`.',
      whyItMatters:
        'Good Dockerfile layer order turns 30-second dependency reinstalls into sub-second source-only rebuilds.',
      prerequisites: '`my-node-api:1.0` cached locally; `node-api` running.',
      whereToRun: 'Edit `server.js` inside `node-docker-lab/`, then run commands in your terminal.',
      language: 'bash',
      beforeYouStart: [
        'Keep `package.json` completely unchanged so its layer checksum stays identical.',
      ],
      files: [
        {
          path: 'server.js',
          language: 'javascript',
          content: `const express = require('express');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const APP_ENV = process.env.APP_ENV || 'development';
const VERSION = '1.1.0';

app.get('/', (req, res) => {
  res.json({
    service: 'my-node-api',
    version: VERSION,
    env: APP_ENV,
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    version: VERSION,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(\`my-node-api v\${VERSION} listening on 0.0.0.0:\${PORT} (\${APP_ENV})\`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    process.exit(0);
  });
});`,
          explanation: [
            { lines: '6', note: 'Bumps `VERSION` from `1.0.0` to `1.1.0` so we can verify the updated build live.' },
          ],
        },
      ],
      commandOrCode: 'docker build -t my-node-api:1.1 .',
      commandBreakdown: [
        { token: '-t my-node-api:1.1', meaning: 'Creates image tag `1.1` while BuildKit automatically reuses matching layers from `1.0`.' },
      ],
      commands: [
        {
          label: 'Rebuild my-node-api:1.1 and watch BuildKit cache hits',
          command: 'docker build -t my-node-api:1.1 .',
          explanation: 'Compiles the updated `server.js` while reusing cached `WORKDIR`, `COPY package*.json`, and `RUN npm install`.',
          expectedOutput: `[+] Building 0.6s (10/10) FINISHED
 => [1/6] FROM docker.io/library/node:22-alpine
 => CACHED [2/6] WORKDIR /app
 => CACHED [3/6] COPY package*.json ./
 => CACHED [4/6] RUN npm install --omit=dev
 => [5/6] COPY . .
 => [6/6] RUN chown -R node:node /app
 => exporting to image
 => => naming to docker.io/library/my-node-api:1.1`,
          outputAnnotations: [
            { match: 'CACHED [4/6] RUN npm install --omit=dev', note: 'BuildKit skipped npm entirely because `package*.json` checksums did not change.' },
            { match: '[5/6] COPY . .', note: 'Cache invalidated here because `server.js` changed, rebuilding only the top layers in <1s.' },
          ],
          variesNote: 'Total build time (~0.4s to 1.5s) depends on host disk speed.',
        },
        {
          label: 'Replace running container with v1.1 and verify /health',
          command: 'docker rm -f node-api && docker run -d --name node-api -p 3000:3000 -e APP_ENV=production my-node-api:1.1 && curl -s http://localhost:3000/health',
          windowsCommand: 'docker rm -f node-api; docker run -d --name node-api -p 3000:3000 -e APP_ENV=production my-node-api:1.1; curl.exe -s http://localhost:3000/health',
          explanation: 'Swaps the container cleanly onto `:1.1` and verifies `/health` reports `"version":"1.1.0"`.',
          expectedOutput: `node-api
9f12c8e4b7a0...
{"status":"ok","version":"1.1.0","uptimeSeconds":1}`,
          outputAnnotations: [
            { match: '"version":"1.1.0"', note: 'Proves the freshly rebuilt image is actively serving on port 3000.' },
          ],
        },
      ],
      expectedOutput: `=> CACHED [4/6] RUN npm install --omit=dev
=> [5/6] COPY . .
{"status":"ok","version":"1.1.0","uptimeSeconds":1}`,
      outputExplanation:
        'BuildKit printed `CACHED` on steps `[2/6]` through `[4/6]` and rebuilt only `COPY . .` and `chown`, completing in under a second.',
      whatThisDoes:
        'Computes content digests for each instruction input, reuses unchanged dependency layers from cache, and launches a fresh container from `my-node-api:1.1`.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Base + npm install layers hit CACHED (0s) while only COPY . . rebuilds into v1.1.',
        highlightLabel: 'Cache Hit Proven',
      },
      doneWhen: [
        '`docker build -t my-node-api:1.1 .` shows `CACHED` on `RUN npm install --omit=dev`.',
        '`http://localhost:3000/health` returns `"version":"1.1.0"`.',
      ],
      troubleshooting: [
        {
          symptom: 'Step `[4/6] RUN npm install` re-ran instead of showing `CACHED`',
          cause: '`package.json` was modified/resaved with different whitespace, or `--no-cache` was passed.',
          fix: 'Ensure `package*.json` stays untouched when only application `.js` files change.',
        },
      ],
      cleanup: 'docker rm -f node-api',
      keyTakeaways: [
        'Changing one instruction invalidates that layer and every instruction after it.',
        'Proper layer ordering speeds up both local rebuilds and CI/CD pipelines.',
      ],
      nextStepHint: 'Stop and remove the API container and custom image tags cleanly.',
    },
    {
      id: 'p2-s10',
      title: 'Clean up container and custom images',
      intro:
        'Finish the lab by gracefully stopping `node-api`, removing the container, and cleaning up the `my-node-api:1.0` and `my-node-api:1.1` image tags while keeping your source files on disk.',
      goal: 'Stop and remove `node-api`, delete `my-node-api` tags, and verify `docker ps -a` and `docker images`.',
      whyItMatters:
        'Freeing port `3000` and removing temporary practice image tags avoids port conflicts and keeps Docker disk usage tidy.',
      prerequisites: 'Container `node-api` running and tags `1.0` / `1.1` built.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm you are ready to tear down the running API on port 3000.',
      ],
      commandOrCode: 'docker stop node-api && docker rm node-api && docker rmi my-node-api:1.0 my-node-api:1.1',
      commandBreakdown: [
        { token: 'docker stop node-api', meaning: 'Sends `SIGTERM` so `server.js` runs its graceful shutdown handler.' },
        { token: 'docker rm node-api', meaning: 'Deletes the stopped container and frees port 3000.' },
        { token: 'docker rmi my-node-api:1.0 my-node-api:1.1', meaning: 'Removes both custom image tags from local image storage.' },
      ],
      commands: [
        {
          label: 'Stop and remove node-api plus custom image tags',
          command: 'docker stop node-api && docker rm node-api && docker rmi my-node-api:1.0 my-node-api:1.1',
          windowsCommand: 'docker stop node-api; docker rm node-api; docker rmi my-node-api:1.0 my-node-api:1.1',
          explanation: 'Gracefully terminates `node-api` (triggering `SIGTERM` in `server.js`), removes the container, and deletes both tags.',
          expectedOutput: `node-api
node-api
Untagged: my-node-api:1.0
Untagged: my-node-api:1.1
Deleted: sha256:9f12...`,
          outputAnnotations: [
            { match: 'Untagged: my-node-api:', note: 'Removes image tag references and unreferenced custom layers.' },
          ],
          variesNote: 'Deleted SHA-256 hashes vary per build.',
        },
        {
          label: 'Verify no node-api containers or custom tags remain',
          command: 'docker ps -a --filter "name=node-api" && docker images my-node-api',
          windowsCommand: 'docker ps -a --filter "name=node-api"; docker images my-node-api',
          explanation: 'Confirms both container and image queries return empty tables.',
          expectedOutput: `CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
REPOSITORY   TAG       IMAGE ID   CREATED   SIZE`,
          outputAnnotations: [
            { match: '(empty tables)', note: 'Port 3000 is free and custom `my-node-api` tags are removed while `node-docker-lab/` source files stay safe.' },
          ],
        },
      ],
      expectedOutput: `(0 containers and 0 my-node-api images remaining)`,
      outputExplanation:
        'Your container and temporary image tags are cleaned up cleanly while `package.json`, `server.js`, `.dockerignore`, and `Dockerfile` remain safely in `node-docker-lab/`.',
      whatThisDoes:
        'Halts the running Node process via `SIGTERM`, deletes container state, and removes custom OCI image references.',
      verifyCommand: 'docker ps -a --filter "name=node-api"',
      verifyOutput: 'CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'node-api container and custom image tags removed; workspace source files stay ready on disk.',
        highlightLabel: 'Clean Teardown',
      },
      doneWhen: [
        '`docker ps -a --filter "name=node-api"` returns zero rows.',
        '`docker images my-node-api` returns zero rows.',
      ],
      troubleshooting: [
        {
          symptom: 'Error response from daemon: conflict: unable to remove repository reference "my-node-api:1.1" (container is using it)',
          cause: 'Container `node-api` was not removed before running `docker rmi`.',
          fix: 'Always run `docker stop` + `docker rm` before `docker rmi`.',
        },
      ],
      keyTakeaways: [
        'Containers must be removed before removing the image tags they reference.',
        'Keep your workspace source folder intact so you can rebuild `my-node-api` anytime with one command.',
      ],
    },
  ],
};
