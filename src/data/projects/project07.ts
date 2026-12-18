import type { GuidedProject } from './types';

export const PROJECT_07: GuidedProject = {
  id: 'lab-07',
  slug: 'multistage',
  number: '07',
  title: 'Multistage builds',
  level: 'Intermediate',
  summary:
    'Shrink production backend images dramatically by isolating TypeScript compilers and devDependencies in Stage 1 while copying minimal compiled artifacts into a hardened non-root Stage 2.',
  estimatedMinutes: 18,
  prerequisites: ['Project 02: Node.js Dockerfile', 'Ch 03: Multi-stage Builds'],
  relatedDoc: '/docs/production-docker/multi-stage-production-build',
  finalConcepts: [
    'Isolating compilers & devDependencies inside named Stage 1 (AS build)',
    'Copying only compiled dist/ & pruned dependencies with COPY --from --chown',
    'Running as unprivileged UID 10001 instead of root',
    'Auditing exported layers via docker image history & --read-only hardening',
  ],
  learningObjectives: [
    'Understand why deleting build files in later layers does not shrink single-stage image size',
    'Compile TypeScript and prune devDependencies cleanly inside an AS build stage',
    'Transfer only runtime artifacts into a non-root AS runtime stage with COPY --chown',
    'Audit layer byte footprints with docker image history and apply runtime hardening flags',
  ],
  steps: [
    {
      id: 'p7-s1',
      title: 'Define Stage 1 (AS build) with full build tooling',
      goal: 'Start a named build stage holding TypeScript compilers and devDependencies cleanly.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 1 top)',
      commandOrCode: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci`,
      whatThisDoes:
        'Single-stage images carrying TypeScript, C toolchains, and `devDependencies` often reach ~950 MB, and deleting files in later layers leaves earlier immutable layer bytes behind. Naming Stage 1 `AS build` lets us keep compilers completely isolated here.',
      expectedOutput: '(build stage dependencies cached cleanly)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Stage `build` caches `npm ci` with full TypeScript tooling ready for compilation.',
        highlightLabel: 'AS build',
      },
      commonError: {
        symptom: 'Running `RUN rm -rf src` in a single-stage Dockerfile and wondering why total image size stayed ~950 MB.',
        fix: 'Image layers are immutable snapshots; only copying needed outputs into a new `FROM` stage sheds prior layer size.',
      },
    },
    {
      id: 'p7-s2',
      title: 'Compile TypeScript and prune devDependencies in Stage 1',
      goal: 'Emit compiled JavaScript into dist/ and strip development packages before copying.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 1 compile)',
      commandOrCode: `COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev`,
      whatThisDoes:
        'Uses `typescript` (`devDependency`) to compile `.ts` source into `/app/dist`, then immediately strips development-only packages so `node_modules` holds strictly production dependencies.',
      expectedOutput: '(compiled /app/dist + pruned production node_modules)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Stage 1 finishes with production-ready `/app/dist` and trimmed `/app/node_modules`.',
        treeLines: ['build:/app/dist/server.js (compiled JS)', 'build:/app/node_modules/ (devDeps pruned)'],
      },
      commonError: {
        symptom: 'Skipping `npm prune --omit=dev` and copying hundreds of MB of test/lint/TS tools into Stage 2.',
        fix: 'Run `npm prune --omit=dev` right after `npm run build`.',
      },
      checkpoint: {
        question: 'Why run `npm prune --omit=dev` AFTER `npm run build` instead of installing `--omit=dev` initially?',
        options: [
          'Compiling `.ts` requires `typescript` (a devDependency); pruning afterwards removes build tools before Stage 2 copies `node_modules`.',
          '`npm prune` compiles JavaScript.',
          'Stage 2 requires `tsconfig.json`.',
        ],
        correctIndex: 0,
        explanation: 'You need build packages during compilation, then discard them before exporting to Stage 2.',
      },
    },
    {
      id: 'p7-s3',
      title: 'Add Stage 2 (AS runtime) with non-root user and COPY --chown',
      goal: 'Reset filesystem history on a minimal Alpine runtime and copy only compiled artifacts owned by UID 10001.',
      language: 'dockerfile',
      filename: 'Dockerfile (complete multi-stage)',
      commandOrCode: `FROM node:22-alpine AS runtime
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
        'Starts from a clean base image with zero Stage 1 compiler layers, creates unprivileged user `app` (`UID 10001`), copies only runtime files using `--chown=app:app` (preventing duplicate `chown -R` layers!), and drops root.',
      expectedOutput: '(hardened multi-stage Dockerfile complete)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Only compiled `dist/`, `package.json`, and pruned `node_modules/` cross into clean Stage 2 owned by UID 10001.',
        highlightLabel: 'COPY --from=build --chown',
      },
      commonError: {
        symptom: 'Calling `RUN chown -R app:app /app` on its own line after `COPY`, duplicating every copied file in a new layer.',
        fix: 'Pass `--chown=app:app` directly inside `COPY` so permissions are set in a single layer.',
      },
      checkpoint: {
        question: 'Why use `COPY --chown=app:app` instead of adding `RUN chown -R app:app /app` on the next line?',
        options: [
          'Running `chown -R` in a separate `RUN` copies every touched file into a new layer, almost doubling size.',
          'BusyBox Alpine does not include `chown`.',
          '`--chown` compiles TypeScript faster.',
        ],
        correctIndex: 0,
        explanation: 'Changing metadata in a separate `RUN` clones modified files into a new OverlayFS layer.',
      },
    },
    {
      id: 'p7-s4',
      title: 'Build api:prod and audit layer byte sizes',
      goal: 'Compile the image cleanly and confirm no compiler layers exist inside docker image history.',
      language: 'bash',
      commandOrCode: 'docker build -t api:prod .',
      whatThisDoes:
        'Builds `api:prod` leaving Stage 1 compilers excluded from the exported archive. You can inspect exported byte sizes with `docker image history api:prod`.',
      expectedOutput: 'naming to docker.io/library/api:prod',
      verifyCommand: 'docker image history api:prod',
      verifyOutput: `IMAGE          CREATED BY                                SIZE
f8a1c2d3e401   CMD ["node" "dist/server.js"]             0B
<missing>      COPY /app/dist ./dist                     420kB
<missing>      COPY /app/node_modules ./node_modules     26.4MB
<missing>      FROM node:22-alpine                       135MB`,
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Final `api:prod` contains only base Alpine + prod `node_modules` (26.4 MB) + compiled `dist` (420 KB).',
        highlightLabel: '~165 MB total',
      },
      commonError: {
        symptom: 'Seeing a 400 MB `node_modules` layer because `npm prune --omit=dev` was omitted.',
        fix: 'Check that `npm prune --omit=dev` succeeded before Stage 2 copied `node_modules`.',
      },
    },
    {
      id: 'p7-s5',
      title: 'Run prod-api with read-only rootfs and dropped capabilities',
      goal: 'Verify the multi-stage container executes safely under strict production runtime hardening flags.',
      language: 'bash',
      commandOrCode: 'docker run -d --name prod-api --read-only --tmpfs /tmp --cap-drop=ALL -p 3000:3000 api:prod',
      whatThisDoes:
        'Combines minimal image footprint with defense-in-depth runtime controls: immutable root filesystem (`--read-only`), RAM scratch space (`--tmpfs /tmp`), zero Linux capabilities (`--cap-drop=ALL`), and `UID 10001`.',
      expectedOutput: 'a01b2c3d4e5f...',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Non-root UID 10001 + read-only rootfs + dropped capabilities minimizes container blast radius.',
        treeLines: ['prod-api runtime:', '  • user: uid=10001(app)', '  • rootfs: read-only (+ /tmp tmpfs)', '  • capabilities: ALL dropped'],
      },
      commonError: {
        symptom: 'App attempts writing temp files inside `/app` and fails with `EROFS: read-only file system`.',
        fix: 'Stream logs to stdout and direct temporary files strictly to `/tmp` (backed by `--tmpfs`).',
      },
      checkpoint: {
        question: 'What happens if an attacker exploits your web app when `--read-only`, `--cap-drop=ALL`, and `USER app` are enabled?',
        options: [
          'They cannot drop binary payloads onto `/` or modify app files, cannot exercise root Linux capabilities, and run unprivileged.',
          'The container automatically scales CPU cores.',
          'Docker skips writing stdout logs.',
        ],
        correctIndex: 0,
        explanation: 'Defense-in-depth shrinks what any compromised process can read, modify, or execute.',
      },
    },
  ],
};
