import type { GuidedProject } from './types';

export const PROJECT_02: GuidedProject = {
  id: 'lab-02',
  number: '02',
  title: 'Dockerizing a Node.js application',
  level: 'Beginner',
  summary:
    'Turn a Node.js API into a portable container image with .dockerignore, layer caching for dependencies, non-root execution, and clean port publishing.',
  estimatedMinutes: 20,
  prerequisites: ['Project 01: First Nginx Container'],
  relatedDoc: '/docs/docker-images/image-layer-caching',
  steps: [
    {
      id: 'p2-s1',
      title: 'Inspect the starter Node.js project layout',
      goal: 'Understand which files live in your project folder before writing any Docker config.',
      language: 'text',
      filename: 'project folder',
      commandOrCode: 'my-node-api/\n  ├── package.json\n  ├── package-lock.json\n  ├── server.js\n  ├── node_modules/   (local dev folder, huge)\n  └── .env            (local secrets)',
      whatThisDoes:
        'Maps out what is on your laptop so you intentionally exclude `node_modules/` and `.env` before packaging the app into an image.',
      expectedOutput: '(project layout reviewed)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Separating source manifests from local OS-specific node_modules and secret files.',
        treeLines: ['package.json + package-lock.json (keep)', 'server.js (keep)', 'node_modules/ & .env (exclude)'],
      },
      commonError: {
        symptom: 'Builds take 30 seconds just sending files before step 1 even runs.',
        fix: 'Create `.dockerignore` first so local `node_modules/` and `.git/` are never sent to Docker.',
      },
      checkpoint: {
        question: 'Why avoid copying your laptop node_modules folder straight into the container?',
        options: [
          'macOS/Windows native binaries inside node_modules fail or mismatch on Linux containers, and it breaks fast caching.',
          'Node.js containers cannot read node_modules.',
          'Docker forbids folders containing hyphens or underscores.',
        ],
        correctIndex: 0,
        explanation: 'Always install dependencies freshly inside Linux during `docker build` rather than copying host binaries.',
      },
    },
    {
      id: 'p2-s2',
      title: 'Write a .dockerignore file',
      goal: 'Keep secrets, git history, and host dependencies out of the Docker build context.',
      language: 'text',
      filename: '.dockerignore',
      commandOrCode: 'node_modules\nnpm-debug.log\n.git\n.env\n.env.*',
      whatThisDoes:
        'Instructs the Docker CLI to skip matching folders and secret files before streaming your folder to the builder.',
      expectedOutput: '(saved as .dockerignore beside package.json)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Only clean source files and lockfiles cross from CLI to BuildKit daemon.',
        treeLines: ['Build Context Sent:', '  ✓ package.json', '  ✓ package-lock.json', '  ✓ server.js', '  ✗ node_modules / .env skipped'],
      },
      commonError: {
        symptom: 'Accidentally naming the file `dockerignore` without the leading dot.',
        fix: 'Rename it cleanly to `.dockerignore` in the exact folder you pass to `docker build`.',
      },
      checkpoint: {
        question: 'What is the security benefit of adding `.env*` to `.dockerignore`?',
        options: [
          'It encrypts `.env` inside the container.',
          'It prevents local dev passwords and API keys from ever getting baked into image layers.',
          'It automatically uploads secrets to Docker Hub.',
        ],
        correctIndex: 1,
        explanation: 'Anything ignored by `.dockerignore` never enters the build context, so `COPY . .` cannot leak secrets.',
      },
    },
    {
      id: 'p2-s3',
      title: 'Choose the Node base image and working directory',
      goal: 'Start the Dockerfile with node:22-alpine and create /app as your working directory.',
      language: 'dockerfile',
      filename: 'Dockerfile (lines 1-2)',
      commandOrCode: 'FROM node:22-alpine\nWORKDIR /app',
      whatThisDoes:
        'Pulls a lean Linux + Node 22 environment (~135 MB) and creates `/app` so every later `COPY`, `RUN`, and `CMD` operates cleanly inside `/app`.',
      expectedOutput: '(Dockerfile lines 1-2 ready)',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Base Node layer provides node and npm binaries; WORKDIR sets `/app`.',
        highlightLabel: 'FROM node:22-alpine',
      },
      commonError: {
        symptom: 'Using `RUN cd /app` instead of `WORKDIR /app` and wondering why files land in `/` on the next line.',
        fix: 'Each `RUN` runs in a fresh shell; always use `WORKDIR /app` so directory changes persist.',
      },
      checkpoint: {
        question: 'Why prefer `node:22-alpine` over `node:latest` for a team project?',
        options: [
          'Pinning major version 22 prevents surprise Node breaking upgrades later and stays ~6x smaller.',
          '`node:latest` does not include npm.',
          'Alpine automatically enables TypeScript.',
        ],
        correctIndex: 0,
        explanation: 'Explicit major/base tags guarantee consistent runtime behavior and tiny pulls.',
      },
    },
    {
      id: 'p2-s4',
      title: 'Copy package manifests BEFORE source code',
      goal: 'Enable fast Docker layer caching by copying only package.json and package-lock.json first.',
      language: 'dockerfile',
      filename: 'Dockerfile (lines 3-4)',
      commandOrCode: 'COPY package*.json ./\nRUN npm ci --omit=dev',
      whatThisDoes:
        'Installs exact locked production dependencies from package-lock.json cleanly before your frequently edited JS files are copied.',
      expectedOutput: 'added 68 packages in 2s',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'As long as package.json & package-lock.json are unchanged, Docker reuses this cached node_modules layer!',
        highlightLabel: 'CACHE HIT layer',
      },
      commonError: {
        symptom: 'Putting `COPY . .` before `RUN npm ci`, forcing npm install to re-run every single time server.js changes.',
        fix: 'Always split dependency manifest `COPY` + install BEFORE full source `COPY . .`.',
      },
      checkpoint: {
        question: 'What happens if you edit 1 line in `server.js` and rebuild with this layer ordering?',
        options: [
          'Docker runs `npm ci` all over again.',
          'Docker hits cache on `COPY package*.json` and `RUN npm ci` in 0s and only rebuilds `COPY . .`.',
          'Docker refuses to rebuild unless `--no-cache` is passed.',
        ],
        correctIndex: 1,
        explanation: 'Cache invalidates only from the first changed instruction downward, saving huge rebuild time.',
      },
    },
    {
      id: 'p2-s5',
      title: 'Copy application code cleanly',
      goal: 'Copy server.js and application modules into /app after dependencies are installed.',
      language: 'dockerfile',
      filename: 'Dockerfile (line 5)',
      commandOrCode: 'COPY . .',
      whatThisDoes:
        'Copies your remaining non-ignored application files (`server.js`, `routes/`, etc.) cleanly into `/app`.',
      expectedOutput: '(app files added as top thin build layer)',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Application code sits above the heavy dependencies layer so code rebuilds take milliseconds.',
        highlightLabel: 'App Source Layer',
      },
      commonError: {
        symptom: '`COPY . .` overwrites `node_modules` because `.dockerignore` omitted it.',
        fix: 'Verify `node_modules` sits on its own line inside `.dockerignore`.',
      },
      checkpoint: {
        question: 'Why does `COPY . .` happen AFTER `RUN npm ci` instead of before?',
        options: [
          'Docker requires `COPY . .` near the bottom alphabetically.',
          'Because application code changes way more often than package.json, putting it below preserves dependency cache hits.',
          'So npm knows where `package.json` is stored.',
        ],
        correctIndex: 1,
        explanation: 'Ordering instructions from least-changed to most-changed maximizes cache reuse.',
      },
    },
    {
      id: 'p2-s6',
      title: 'Switch to the built-in non-root node user',
      goal: 'Drop root privileges before starting Node using USER node and document port 3000.',
      language: 'dockerfile',
      filename: 'Dockerfile (complete)',
      commandOrCode: `FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
USER node
EXPOSE 3000
CMD ["node", "server.js"]`,
      whatThisDoes:
        'Runs the Node server as the unprivileged `node` UID (1000), documents internal port `3000`, and starts `node server.js` directly in exec JSON form.',
      expectedOutput: '(complete cached & non-root Dockerfile ready)',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'USER node, EXPOSE, and CMD set safe runtime metadata without duplicating files.',
        highlightLabel: 'USER node + Exec CMD',
      },
      commonError: {
        symptom: 'Using shell form `CMD node server.js`, which wraps Node inside `/bin/sh -c` and drops clean Ctrl+C / SIGTERM shutdown signals.',
        fix: 'Always write JSON array exec form: `CMD ["node", "server.js"]`.',
      },
      checkpoint: {
        question: 'Does `EXPOSE 3000` automatically publish port 3000 onto localhost?',
        options: [
          'No. `EXPOSE` is documentation only; you still pass `-p 3000:3000` when calling `docker run`.',
          'Yes, any container built with `EXPOSE` listens directly on host port 3000.',
          'Only if you also pass `--rm`.',
        ],
        correctIndex: 0,
        explanation: '`EXPOSE` informs humans and `-P`, while `-p HOST:CONTAINER` actually publishes host ports.',
      },
    },
    {
      id: 'p2-s7',
      title: 'Build your Node.js Docker image',
      goal: 'Compile the Dockerfile and `.dockerignore` into a tagged local image named node-api:1.0.0.',
      language: 'bash',
      commandOrCode: 'docker build -t node-api:1.0.0 .',
      whatThisDoes:
        'Executes every instruction step by step via BuildKit and tags the final image `node-api:1.0.0`.',
      expectedOutput:
        '=> [internal] load build definition from Dockerfile\n=> [1/4] FROM docker.io/library/node:22-alpine\n=> [2/4] WORKDIR /app\n=> [3/4] COPY package*.json ./\n=> [4/4] RUN npm ci --omit=dev\n=> naming to docker.io/library/node-api:1.0.0',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'BuildKit commits each instruction into stacked content-addressed OCI layers.',
        highlightLabel: 'node-api:1.0.0 built',
      },
      commonError: {
        symptom: 'Forgetting the trailing dot `.` at the end of `docker build -t node-api:1.0.0 .`.',
        fix: 'Always include `.` (current folder) as the build context path argument.',
      },
      checkpoint: {
        question: 'What does the trailing `.` tell `docker build`?',
        options: [
          'Build inside a hidden dot-folder.',
          'Use the current working directory as the build context sent to BuildKit.',
          'Delete old cached images automatically.',
        ],
        correctIndex: 1,
        explanation: 'The final positional argument tells Docker which directory holds the Dockerfile and source files.',
      },
    },
    {
      id: 'p2-s8',
      title: 'Run your built API container',
      goal: 'Start the custom node-api:1.0.0 image detached on port 3000.',
      language: 'bash',
      commandOrCode: 'docker run -d --name api -p 3000:3000 node-api:1.0.0',
      whatThisDoes:
        'Boots your custom container in the background named `api` and forwards localhost:3000 straight to Express/Node inside.',
      expectedOutput: '7c910a24b11f89e0a2b44c9102e4b...',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host port 3000 bridges traffic into your isolated Node process listening on 0.0.0.0:3000.',
        highlightLabel: '3000 -> 3000',
      },
      commonError: {
        symptom: 'Empty reply from server when server.js listens on `127.0.0.1` instead of `0.0.0.0`.',
        fix: 'Inside containers, bind servers to `0.0.0.0` (all interfaces) so traffic crossing the Docker veth bridge reaches Node.',
      },
      checkpoint: {
        question: 'Why must server.js listen on `0.0.0.0` rather than `127.0.0.1` inside a container?',
        options: [
          '`127.0.0.1` inside a container accepts connections only from inside itself, blocking port-mapped traffic from the host.',
          'Alpine Linux disables `127.0.0.1`.',
          'Docker port mapping ignores apps running on port 3000.',
        ],
        correctIndex: 0,
        explanation: 'Port-mapped requests enter through the container virtual `eth0` interface, not its private loopback `127.0.0.1`.',
      },
    },
    {
      id: 'p2-s9',
      title: 'Verify logs and non-root identity',
      goal: 'Confirm the app started cleanly and verify PID 1 is not running as root.',
      language: 'bash',
      commandOrCode: 'docker logs api && docker exec api id',
      whatThisDoes:
        'Checks Node startup stdout logs and prints the active Linux user/group ID running inside the container.',
      expectedOutput:
        'Orders API listening cleanly on 0.0.0.0:3000\nuid=1000(node) gid=1000(node) groups=1000(node)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'PID 1 runs cleanly under uid=1000(node) with full console log visibility.',
        treeLines: ['api container -> uid=1000(node) -> node server.js'],
      },
      commonError: {
        symptom: '`docker exec api id` prints `uid=0(root)` even though you added `USER node`.',
        fix: 'Rebuild the image (`docker build -t node-api:1.0.0 .`) and replace the old running container (`docker rm -f api` then `docker run`).',
      },
      checkpoint: {
        question: 'What does `uid=1000(node)` confirm?',
        options: [
          'The container has 1,000 MB of memory.',
          'Node is safely running as a non-root user instead of root (UID 0).',
          'The image was built 1,000 days ago.',
        ],
        correctIndex: 1,
        explanation: 'UID 0 is root; UID 1000 confirms `USER node` took effect cleanly.',
      },
    },
    {
      id: 'p2-s10',
      title: 'Verify fast cache hit on a code edit',
      goal: 'See how modifying server.js rebuilds almost instantly thanks to cached layers.',
      language: 'bash',
      commandOrCode: 'docker build -t node-api:1.0.1 . && docker rm -f api',
      whatThisDoes:
        'Triggers a second build after a code edit, demonstrating CACHED dependencies in < 0.2s, then cleans up the practice container.',
      expectedOutput:
        '=> CACHED [2/4] WORKDIR /app\n=> CACHED [3/4] COPY package*.json ./\n=> CACHED [4/4] RUN npm ci --omit=dev\n=> [5/5] COPY . .   0.1s',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Dependencies stay green/cached while only the final thin source layer updates.',
        highlightLabel: 'npm ci CACHED (0.0s)',
      },
      commonError: {
        symptom: 'Forgetting `--name` conflict cleanup before starting the newly tagged container.',
        fix: 'Remove the old `api` container (`docker rm -f api`) before reusing `--name api`.',
      },
      checkpoint: {
        question: 'Which instruction above triggered a cache miss ONLY when `server.js` changed?',
        options: [
          'FROM node:22-alpine',
          'COPY . .',
          'WORKDIR /app',
        ],
        correctIndex: 1,
        explanation: 'Because `package*.json` did not change, every instruction before `COPY . .` scored a full cache hit.',
      },
    },
  ],
};
