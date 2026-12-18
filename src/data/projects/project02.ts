import type { GuidedProject } from './types';

export const PROJECT_02: GuidedProject = {
  id: 'lab-02',
  slug: 'nodejs',
  number: '02',
  title: 'Dockerizing a Node.js application',
  level: 'Beginner',
  summary:
    'Package a Node.js API cleanly with .dockerignore, cache-friendly Dockerfile layer order, a non-root runtime user, and fast BuildKit dependency cache hits.',
  estimatedMinutes: 18,
  learningObjectives: [
    'Exclude local node_modules and secret .env files before sending build context.',
    'Order Dockerfile COPY instructions so npm dependencies stay cached when source files change.',
    'Drop root container privileges with the built-in unprivileged `node` user.',
  ],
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
      title: 'Create .dockerignore to filter build context',
      intro:
        'When you run `docker build`, Docker packages your entire current folder and sends it to the builder. Without filtering, gigabytes of local `node_modules` and secret `.env` files get swept into the build.',
      goal: 'Create a `.dockerignore` file blocking `node_modules`, `.git`, `.env`, and build logs.',
      whyItMatters:
        'Host `node_modules` may contain macOS/Windows native binaries incompatible with Linux containers, slows every build down, and leaking `.env` into image history exposes credentials permanently.',
      prerequisites: 'A Node.js project directory containing `package.json`, `package-lock.json`, and `src/server.js`.',
      whereToRun: 'Save this file as `.dockerignore` inside your project root folder.',
      language: 'text',
      filename: '.dockerignore',
      commandOrCode: `node_modules
.git
.env
*.log
dist`,
      commandBreakdown: [
        { token: 'node_modules', meaning: 'Prevents uploading local dependencies; container installs clean Linux packages via `npm ci`.' },
        { token: '.git / .env', meaning: 'Keeps repository history and local secrets completely out of the Docker build context.' },
        { token: '*.log / dist', meaning: 'Avoids copying stale build artifacts or temporary debug logs.' },
      ],
      expectedOutput: '(File .dockerignore saved cleanly alongside package.json)',
      outputExplanation:
        '`.dockerignore` works just like `.gitignore`, except it filters files before the Docker CLI streams the folder to BuildKit.',
      whatThisDoes:
        'When `docker build .` executes next, the CLI checks `.dockerignore` rules locally on your laptop and omits matched files before transferring the compressed context stream.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Only lightweight manifests and source code pass through the .dockerignore gate.',
      },
      commonError: {
        symptom: 'Build still uploads huge folders or copies host `.env` into the container',
        fix: 'Confirm the filename starts with a dot (`.dockerignore`, no `.txt` suffix) and lives in the folder passed to `docker build`.',
      },
      keyTakeaways: [
        'Every Node.js Docker project needs `.dockerignore` before its first build.',
        'Never bake `.env` secrets directly inside Docker images.',
      ],
      nextStepHint: 'Write a cache-ordered Dockerfile so npm packages only reinstall when `package*.json` changes.',
    },
    {
      id: 'p2-s2',
      title: 'Write a cache-ordered, non-root Dockerfile',
      intro:
        'A Dockerfile is a step-by-step recipe for assembling an image layer by layer. Putting stable steps at the top and fast-changing source code near the bottom unlocks massive build speedups.',
      goal: 'Author a `Dockerfile` that installs npm packages before copying application source and switches to `USER node`.',
      whyItMatters:
        'If you run `COPY . .` before `npm ci`, changing a single line in `src/server.js` forces Docker to re-download every npm dependency from scratch.',
      prerequisites: '`.dockerignore` saved in project root; Node server listening on `0.0.0.0:3000`.',
      whereToRun: 'Save as `Dockerfile` (no file extension) in your project root directory.',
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
      commandBreakdown: [
        { token: 'FROM node:20-alpine', meaning: 'Starts from the official lightweight Node 20 Alpine Linux base image.' },
        { token: 'WORKDIR /app', meaning: 'Creates `/app` and sets it as the active folder for all following instructions.' },
        { token: 'COPY package*.json + RUN npm ci --omit=dev', meaning: 'Copies only lockfile & manifest first, then installs exact production packages.' },
        { token: 'COPY . . + USER node', meaning: 'Copies app source after dependencies, then drops root privileges to UID 1000 (`node`).' },
        { token: 'CMD ["node", "src/server.js"]', meaning: 'Exec-form startup command so Node (`PID 1`) handles shutdown signals directly.' },
      ],
      expectedOutput: '(Saved cache-ordered production Dockerfile in project root)',
      outputExplanation:
        'Notice `EXPOSE 3000` documents which port Node uses inside the container; you still pass `-p 3000:3000` when running to publish it outward.',
      whatThisDoes:
        'Defines immutable layers stacked from most-stable (`FROM`, `npm ci`) at the bottom up to frequently-edited source code (`COPY . .`) near the top.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Dependencies sit below `COPY . .` so edits to `src/` leave `npm ci` cached.',
        highlightLabel: 'Cache-ordered layers',
      },
      commonError: {
        symptom: 'Container runs `npm` from scratch after every tiny code change',
        fix: 'Verify `COPY package*.json ./` and `RUN npm ci` appear above `COPY . .`, never after it.',
      },
      keyTakeaways: [
        'Copy dependency lockfiles before application source code to protect build cache.',
        'Always switch to a non-root `USER` whenever the app needs zero root OS privileges.',
      ],
      nextStepHint: 'Compile this Dockerfile into a tagged local image named `my-node-api:1.0`.',
      checkpoint: {
        question: 'Why do we copy `package*.json` and run `npm ci` before `COPY . .`?',
        options: [
          'Docker forbids running `npm` after `COPY . .`.',
          'So editing application source code later reuses the cached `npm ci` dependency layer cleanly.',
          'It deletes `package.json` from the final container.',
        ],
        correctIndex: 1,
        explanation: 'BuildKit invalidates a layer and every layer below it once a copied file changes; putting manifests first keeps `npm ci` cached.',
      },
    },
    {
      id: 'p2-s3',
      title: 'Build the layered OCI image',
      intro:
        'Now let us hand our `.dockerignore`-filtered folder and `Dockerfile` to Docker BuildKit to assemble an immutable `my-node-api:1.0` image.',
      goal: 'Run `docker build` to compile each Dockerfile instruction into read-only layers tagged `1.0`.',
      whyItMatters:
        'Tagging with an explicit version (`:1.0`) rather than anonymous `:latest` makes deployments reproducible and easy to roll back.',
      prerequisites: '`Dockerfile` and `.dockerignore` created in current directory.',
      whereToRun: 'Your local terminal inside the project root directory.',
      language: 'bash',
      commandOrCode: 'docker build -t my-node-api:1.0 .',
      commandBreakdown: [
        { token: 'docker build', meaning: 'Invokes BuildKit to assemble a container image from a Dockerfile.' },
        { token: '-t my-node-api:1.0', meaning: 'Tags the output image with repository name `my-node-api` and version `1.0`.' },
        { token: '.', meaning: 'Sets the current directory as the build context folder.' },
      ],
      expectedOutput: ` => [1/4] FROM docker.io/library/node:20-alpine
 => [2/4] WORKDIR /app
 => [3/4] COPY package*.json ./ && RUN npm ci --omit=dev
 => [4/4] COPY . .
 => exporting to image my-node-api:1.0`,
      outputExplanation:
        'BuildKit numbers each filesystem step `[1/4]..[4/4]` and concludes with `exporting to image my-node-api:1.0` once committed.',
      whatThisDoes:
        'Streams allowed workspace files to the daemon, spawns ephemeral intermediate build containers per `RUN` instruction, commits each directory diff as an immutable OCI layer, and attaches runtime metadata (`USER node`, `CMD`).',
      verifyCommand: 'docker images my-node-api:1.0',
      verifyOutput: `REPOSITORY    TAG   IMAGE ID       SIZE
my-node-api   1.0   7e90a12b34c5   142MB`,
      verifyExplanation:
        'Confirms `my-node-api:1.0` exists locally and is ready to launch.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'BuildKit commits immutable OCI layers and registers tag `my-node-api:1.0`.',
        highlightLabel: 'Image Built (1.0)',
      },
      commonError: {
        symptom: '`unable to prepare context: unable to evaluate symlinks in Dockerfile path`',
        fix: 'Verify your terminal `pwd` is inside the directory containing `Dockerfile` and you typed the trailing `.`.',
      },
      keyTakeaways: [
        'Each build instruction becomes a cached read-only layer.',
        'Always pass explicit version tags (`:1.0`) for traceable builds.',
      ],
      nextStepHint: 'Run `my-node-api:1.0` and verify it runs as non-root `node` on port 3000.',
    },
    {
      id: 'p2-s4',
      title: 'Run the API container and verify non-root identity',
      intro:
        'Let us start the Node API container, confirm it listens on port 3000, and check `whoami` to prove our `USER node` security directive took effect.',
      goal: 'Launch `node-api` with `-p 3000:3000`, verify `whoami` returns `node`, and read stdout logs.',
      whyItMatters:
        'Containers running as default root (`UID 0`) carry higher risk if a dependency vulnerability is exploited. Confirming `whoami` ensures least privilege.',
      prerequisites: '`my-node-api:1.0` built cleanly.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name node-api -p 3000:3000 my-node-api:1.0 && docker exec node-api whoami && docker logs node-api',
      commandBreakdown: [
        { token: 'docker run -d --name node-api -p 3000:3000', meaning: 'Starts the API container detached and maps host port 3000 -> container port 3000.' },
        { token: 'docker exec node-api whoami', meaning: 'Prints the active Linux username executing inside `node-api`.' },
        { token: 'docker logs node-api', meaning: 'Reads application startup stdout output.' },
      ],
      expectedOutput: `node
Server listening on port 3000`,
      outputExplanation:
        'First line (`node`) proves UID 1000 is active instead of `root`. Second line confirms Node started and bound port 3000.',
      whatThisDoes:
        'Spawns an isolated container running `node src/server.js` as unprivileged UID `1000` (`node`), wired via `-p 3000:3000` to your laptop localhost.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Container runs PID 1 `node` as UID 1000 accepting `-p 3000:3000` traffic.',
        highlightLabel: 'UID 1000 Running',
      },
      commonError: {
        symptom: 'Browser shows `Connection reset` even though logs say `Listening on 127.0.0.1:3000`',
        fix: 'Inside Node, bind `app.listen(3000, "0.0.0.0")` (default in Express) rather than `"127.0.0.1"`, which blocks forwarded bridge traffic.',
      },
      keyTakeaways: [
        '`docker exec <name> whoami` quickly confirms whether non-root hardening works.',
        'Container servers must bind `0.0.0.0` to accept mapped host traffic.',
      ],
      nextStepHint: 'Simulate changing a line in `src/server.js` and watch BuildKit skip reinstalling npm modules.',
      checkpoint: {
        question: 'Why run Node as `USER node` instead of root inside the container?',
        options: [
          'It automatically increases Node RAM allocation.',
          'Least privilege: a compromised app process cannot modify system packages or write privileged container files.',
          'Docker Hub rejects images using root.',
        ],
        correctIndex: 1,
        explanation: 'Dropping root shrinks the blast radius if an application endpoint is ever compromised.',
      },
    },
    {
      id: 'p2-s5',
      title: 'Rebuild after a code edit to observe BuildKit caching',
      intro:
        'Now edit a comment or route in `src/server.js` (leaving `package.json` untouched) and run a new build tagged `:1.1` to see layer caching in action.',
      goal: 'Verify BuildKit prints `CACHED` on `npm ci` and rebuilds only the final `COPY . .` layer.',
      whyItMatters:
        'Understanding cache invalidation saves minutes on every local save and CI pipeline run.',
      prerequisites: 'Container image `1.0` cached locally; a minor edit saved inside `src/`.',
      whereToRun: 'Your local terminal in the project root directory.',
      language: 'bash',
      commandOrCode: 'docker build -t my-node-api:1.1 .',
      commandBreakdown: [
        { token: '-t my-node-api:1.1', meaning: 'Creates a new version tag `:1.1` reusing cached lower layers from `:1.0`.' },
      ],
      expectedOutput: ` => CACHED [2/4] WORKDIR /app
 => CACHED [3/4] COPY package*.json ./ && RUN npm ci --omit=dev
 => [4/4] COPY . .
 => exporting to image my-node-api:1.1`,
      outputExplanation:
        'Notice `CACHED` beside steps `[2/4]` and `[3/4]`! Only step `[4/4] COPY . .` re-executed because files inside `src/` changed.',
      whatThisDoes:
        'BuildKit checks content checksums per step. Because `package*.json` checksums match `:1.0`, it reuses Layer 3 straight from cache and only snapshots Layer 4.',
      verifyCommand: 'docker rm -f node-api && docker run -d --name node-api -p 3000:3000 my-node-api:1.1',
      verifyOutput: '(Clean container swap running updated v1.1 code)',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Dependency layer stays CACHED while only the top `COPY . .` source layer rebuilds.',
        highlightLabel: 'Cache Hit Proven',
      },
      keyTakeaways: [
        'Changing one instruction invalidates that layer and every instruction beneath it.',
        'Clean layer ordering keeps iterative rebuilds sub-second.',
      ],
    },
  ],
};
