import type { GuidedProject } from './types';

export const PROJECT_07: GuidedProject = {
  id: 'lab-07',
  number: '07',
  title: 'Multistage builds',
  level: 'Intermediate',
  summary:
    'Shrink production backend images dramatically by isolating TypeScript compilers, C toolchains, and devDependencies in Stage 1 while copying minimal artifacts into a hardened non-root Stage 2.',
  estimatedMinutes: 25,
  prerequisites: ['Project 02: Node.js Dockerfile', 'Ch 03: Multi-stage Builds'],
  relatedDoc: '/docs/production-docker/multi-stage-production-build',
  steps: [
    {
      id: 'p7-s1',
      title: 'Spot why single-stage builds bloat production images',
      goal: 'Identify build-only tools that never belong inside a running production container.',
      language: 'text',
      filename: 'single-stage bloat',
      commandOrCode: 'Single-stage Node + TS image:  ~950 MB (Debian + Python + gcc + src/*.ts + devDependencies)\nMulti-stage Node runtime:     ~165 MB (Alpine + compiled dist/ + prod node_modules only)',
      whatThisDoes:
        'Contrasts what happens when you compile code directly inside one `FROM` image vs separating build tools from runtime files.',
      expectedOutput: '(~80% size & CVE reduction target identified)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Compilers and devDependencies stay isolated in Stage 1 and never enter Stage 2.',
        highlightLabel: '950 MB -> 165 MB',
      },
      commonError: {
        symptom: 'Deleting `/root/.npm` or `src/` in a later `RUN rm` step inside a single stage and noticing the image size stays huge.',
        fix: 'Layers are immutable! Deletions in later steps do not shrink earlier layers; only a fresh Stage 2 drops old files.',
      },
      checkpoint: {
        question: 'Why does running `RUN rm -rf /app/src` on line 10 NOT shrink the files added on line 6?',
        options: [
          'Because OCI image layers are immutable snapshots; deleting in Layer 10 only hides files while Layer 6 remains in the image tarball.',
          'Because Linux ignores `rm -rf` inside Dockerfiles.',
          'Because `npm` recreates `src` on boot.',
        ],
        correctIndex: 0,
        explanation: 'Every Dockerfile command creates an additive immutable layer unless separated into a new `FROM` build stage.',
      },
    },
    {
      id: 'p7-s2',
      title: 'Define Stage 1 (AS build) with full build tooling',
      goal: 'Start a named build stage holding TypeScript and devDependencies cleanly.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 1 top)',
      commandOrCode: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci`,
      whatThisDoes:
        'Labels the first stage `AS build` so later stages can copy compiled output directly from `build` without keeping compilers.',
      expectedOutput: '(build stage configured)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Stage `build` caches `npm ci` (including TypeScript / build scripts) cleanly.',
        highlightLabel: 'AS build',
      },
      commonError: {
        symptom: 'Forgetting `AS build` and trying to reference `COPY --from=build` later.',
        fix: 'Add `AS <stage_name>` cleanly on your builder `FROM` line.',
      },
      checkpoint: {
        question: 'What does `AS build` enable inside a multi-stage Dockerfile?',
        options: [
          'It uploads Stage 1 separately to Docker Hub.',
          'It gives the first stage a readable name so later stages can copy specific outputs with `COPY --from=build`.',
          'It turns off layer caching.',
        ],
        correctIndex: 1,
        explanation: 'Named stages let later stages copy exact compiled outputs without fragile numeric indices.',
      },
    },
    {
      id: 'p7-s3',
      title: 'Compile TypeScript and prune devDependencies in Stage 1',
      goal: 'Build compiled JavaScript into dist/ and strip development packages before copying.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 1 compile)',
      commandOrCode: `COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev`,
      whatThisDoes:
        'Runs `tsc` (`npm run build`) to emit pure JavaScript inside `/app/dist`, then runs `npm prune --omit=dev` so only production `node_modules` remain ready to copy.',
      expectedOutput: '(compiled /app/dist + lean prod node_modules)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Stage 1 finishes with production-ready dist/ + trimmed node_modules/.',
        treeLines: ['build:/app/dist/server.js (compiled JS)', 'build:/app/node_modules/ (devDeps pruned)'],
      },
      commonError: {
        symptom: 'Skipping `npm prune --omit=dev` and copying 300 MB of TypeScript/Jest/ESLint packages into Stage 2.',
        fix: 'Either run `npm prune --omit=dev` after `build` or install prod dependencies cleanly inside Stage 2.',
      },
      checkpoint: {
        question: 'Why run `npm prune --omit=dev` AFTER `npm run build` instead of installing `--omit=dev` from the start?',
        options: [
          'Compiling `.ts` files requires `typescript` (a devDependency); pruning right after strips dev packages before Stage 2 copies `node_modules`.',
          'Because `npm prune` compiles JavaScript.',
          'Because Stage 2 requires `tsconfig.json`.',
        ],
        correctIndex: 0,
        explanation: 'You need build tools during compilation, then discard them immediately before exporting to the runtime stage.',
      },
    },
    {
      id: 'p7-s4',
      title: 'Begin Stage 2 (AS runtime) from a clean minimal image',
      goal: 'Reset filesystem layers cleanly with a second FROM node:22-alpine AS runtime.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 2 init)',
      commandOrCode: `FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production`,
      whatThisDoes:
        'Starts a pristine second image stage with zero compiler history, sets working folder `/app`, and activates production Node mode.',
      expectedOutput: '(clean runtime stage initialized)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'All previous `build` layers are ignored except what Stage 2 explicitly copies.',
        highlightLabel: 'FROM ... AS runtime',
      },
      commonError: {
        symptom: 'Accidentally running `FROM build AS runtime` instead of a fresh base image.',
        fix: 'Start Stage 2 with a clean slim/alpine/distroless base image so no old layer bloat carries over.',
      },
      checkpoint: {
        question: 'Can you also choose a completely different base OS in Stage 2 (for example Go built in golang:1.23 and copied into scratch/distroless)?',
        options: [
          'Yes! Each `FROM` stage can pick any base image, such as compiling in `golang` or `node` and copying binaries into `distroless` or `alpine`.',
          'No, all stages must share identical `FROM` tags.',
          'Only if using Docker Compose.',
        ],
        correctIndex: 0,
        explanation: 'Compiled static languages (Go/Rust) commonly compile in SDK images and deploy inside tiny `distroless` or `scratch` bases.',
      },
    },
    {
      id: 'p7-s5',
      title: 'Create a dedicated non-root system user',
      goal: 'Provision a minimal unprivileged app group and user inside Stage 2.',
      language: 'dockerfile',
      filename: 'Dockerfile (non-root user)',
      commandOrCode: 'RUN addgroup -S app && adduser -S -u 10001 -G app app',
      whatThisDoes:
        'Creates group `app` and system user `app` (UID `10001`) so the server runs securely with minimal OS privileges.',
      expectedOutput: '(non-root user app uid=10001 created)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Dedicated UID 10001 limits container blast radius if application code is ever compromised.',
        treeLines: ['UID 0 (root): build & setup only', 'UID 10001 (app): runtime PID 1 execution'],
      },
      commonError: {
        symptom: 'Using `adduser` flags meant for Debian (`--disabled-password`) on Alpine (which uses BusyBox `adduser -S`).',
        fix: 'On Alpine images use `addgroup -S app && adduser -S -u 10001 -G app app`; on Debian slim use `groupadd -r` / `useradd -r`.',
      },
      checkpoint: {
        question: 'Why assign an explicit numeric UID (`10001`) when creating a production container user?',
        options: [
          'Kubernetes/security policies like `runAsNonRoot` verify explicit numeric UIDs cleanly and file ownership stays predictable.',
          'Linux fails to spawn threads for UIDs below 10000.',
          'Docker requires UIDs over 10000 for port 3000.',
        ],
        correctIndex: 0,
        explanation: 'Numeric UIDs prevent ambiguity across container orchestrators and host volume permissions.',
      },
    },
    {
      id: 'p7-s6',
      title: 'Copy ONLY production artifacts with --chown',
      goal: 'Transfer dist/, package.json, and pruned node_modules from Stage 1 owned by user app.',
      language: 'dockerfile',
      filename: 'Dockerfile (complete)',
      commandOrCode: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S -u 10001 -G app app
COPY --from=build --chown=app:app /app/package.json ./
COPY --from=build --chown=app:app /app/node_modules ./node_modules
COPY --from=build --chown=app:app /app/dist ./dist
USER app
EXPOSE 3000
CMD ["node", "dist/server.js"]`,
      whatThisDoes:
        'Pulls only compiled runtime files from `build`, sets ownership cleanly in one step via `--chown=app:app` (avoiding extra chown layer duplication!), switches `USER app`, and runs `node dist/server.js`.',
      expectedOutput: '(hardened multi-stage Dockerfile complete)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'COPY --from=build --chown=app:app moves artifacts cleanly without duplicating layer size.',
        highlightLabel: 'Zero extra chown layer',
      },
      commonError: {
        symptom: 'Calling `RUN chown -R app:app /app` on a separate line after `COPY`, which copies all files a second time into a new layer and doubles image size!',
        fix: 'Always pass `--chown=app:app` right inside the `COPY` instruction.',
      },
      checkpoint: {
        question: 'Why use `COPY --chown=app:app` instead of adding `RUN chown -R app:app /app` on the next line?',
        options: [
          'Running `chown -R` in a separate `RUN` copies every touched file into a new layer, almost doubling size.',
          'BusyBox Alpine does not include `chown`.',
          '`--chown` compiles TypeScript faster.',
        ],
        correctIndex: 0,
        explanation: 'Changing file metadata in a separate `RUN` duplicates modified files in OverlayFS.',
      },
    },
    {
      id: 'p7-s7',
      title: 'Build the final api:prod image',
      goal: 'Compile the multi-stage Dockerfile into api:prod cleanly.',
      language: 'bash',
      commandOrCode: 'docker build -t api:prod .',
      whatThisDoes:
        'Executes `build` stage compilation, prunes devDeps, transfers only `dist/` and `node_modules/` into `runtime`, and exports `api:prod`.',
      expectedOutput:
        '=> [build 6/6] RUN npm run build && npm prune --omit=dev\n=> [runtime 4/5] COPY --from=build --chown=app:app /app/dist ./dist\n=> naming to docker.io/library/api:prod',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'BuildKit runs independent steps concurrently and omits unused Stage 1 artifacts from api:prod.',
        highlightLabel: 'api:prod built',
      },
      commonError: {
        symptom: 'Build stage tests fail silently or cache prevents rebuilding test targets.',
        fix: 'Target specific intermediate stages during CI tests anytime with `docker build --target build -t api:test .`.',
      },
      checkpoint: {
        question: 'How can CI run tests inside Stage 1 (`build`) without exporting a separate Dockerfile?',
        options: [
          'Pass `--target build` to `docker build` so BuildKit stops right at the `build` stage.',
          'Copy test runners into Stage 2.',
          'Run tests directly after deploying to production.',
        ],
        correctIndex: 0,
        explanation: '`docker build --target <stage>` lets one multi-stage Dockerfile serve dev, CI test, and minimal prod targets.',
      },
    },
    {
      id: 'p7-s8',
      title: 'Audit image layer sizes with docker image history',
      goal: 'Confirm zero source TS files or oversized build layers appear in api:prod.',
      language: 'bash',
      commandOrCode: 'docker image history api:prod',
      whatThisDoes:
        'Prints every layer included in the exported `api:prod` image and verifies exact byte sizes per layer.',
      expectedOutput:
        'IMAGE          CREATED         CREATED BY                                      SIZE\nf8a1c2d3e401   5 seconds ago   CMD ["node" "dist/server.js"]                   0B\n<missing>      5 seconds ago   COPY /app/dist ./dist # buildkit                420kB\n<missing>      5 seconds ago   COPY /app/node_modules ./node_modules # build   26.4MB\n<missing>      5 seconds ago   FROM docker.io/library/node:22-alpine           135MB',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Only node:22-alpine base + prod node_modules (26.4 MB) + compiled dist (420 KB) appear.',
        highlightLabel: 'Clean runtime layers',
      },
      commonError: {
        symptom: 'Noticing a 400 MB `node_modules` layer because `npm prune --omit=dev` was omitted.',
        fix: 'Verify `npm prune --omit=dev` executed before `COPY --from=build /app/node_modules`.',
      },
      checkpoint: {
        question: 'Why does `FROM build` history not appear inside `docker image history api:prod`?',
        options: [
          'Because `api:prod` contains only Stage 2 (`runtime`) layers plus explicit `COPY --from=build` snapshots.',
          'Because `docker image history` hides all layers over 10 MB.',
          'Because BuildKit deletes `history` metadata.',
        ],
        correctIndex: 0,
        explanation: 'Only the final target stage contributes filesystem layers to the exported image.',
      },
    },
    {
      id: 'p7-s9',
      title: 'Start prod-api with hardened runtime flags',
      goal: 'Launch the multi-stage container with read-only rootfs and dropped capabilities.',
      language: 'bash',
      commandOrCode: 'docker run -d --name prod-api --read-only --tmpfs /tmp --cap-drop=ALL -p 3000:3000 api:prod',
      whatThisDoes:
        'Combines multi-stage image hygiene with defense-in-depth runtime hardening: read-only root filesystem, small `/tmp`, and zero Linux capabilities.',
      expectedOutput: 'a01b2c3d4e5f...',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Non-root UID 10001 + read-only filesystem + cap-drop=ALL leaves almost zero attack surface.',
        treeLines: ['prod-api runtime:', '  • user: uid=10001(app)', '  • rootfs: read-only', '  • capabilities: dropped ALL'],
      },
      commonError: {
        symptom: 'App tries writing logs or uploads into `/app` and fails with `EROFS: read-only file system`.',
        fix: 'Write logs strictly to stdout (`console.log`) and mount volatile scratch dirs with `--tmpfs /tmp` or durable volumes.',
      },
      checkpoint: {
        question: 'What does combining `--cap-drop=ALL` with `USER app` achieve at runtime?',
        options: [
          'Strips privileged Linux kernel capabilities while running unprivileged UID 10001.',
          'Doubles Node CPU clock speed.',
          'Prevents `docker logs` from recording stdout.',
        ],
        correctIndex: 0,
        explanation: 'Least-privilege UID + capability drops block container breakout paths cleanly.',
      },
    },
    {
      id: 'p7-s10',
      title: 'Confirm non-root UID live and clean up',
      goal: 'Verify prod-api runs as uid=10001(app) and remove the test container cleanly.',
      language: 'bash',
      commandOrCode: 'docker exec prod-api id && docker rm -f prod-api',
      whatThisDoes:
        'Runs `id` inside `prod-api` to verify UID 10001 non-root execution, then deletes the sandbox container.',
      expectedOutput: 'uid=10001(app) gid=10001(app) groups=10001(app)\nprod-api',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Confirmed UID 10001 in production runtime before moving to cloud EC2 deployment.',
        treeLines: ['uid=10001(app) verified -> ready for Project 08 EC2 deploy'],
      },
      commonError: {
        symptom: '`docker exec prod-api id` still outputs `uid=0(root)`.',
        fix: 'Verify `USER app` sits ABOVE `CMD` in Stage 2 (`runtime`), not only in Stage 1.',
      },
      checkpoint: {
        question: 'If you put `USER app` in Stage 1 (`build`) only, what user runs Stage 2 (`runtime`)?',
        options: [
          'Stage 2 resets to `root` (`uid=0`) unless you explicitly put `USER app` inside Stage 2!',
          'Stage 2 inherits Stage 1 `USER` automatically.',
          'Docker refuses to build.',
        ],
        correctIndex: 0,
        explanation: 'Every `FROM` starts fresh cleanly, so `USER` must be declared in the final runtime stage.',
      },
    },
  ],
};
