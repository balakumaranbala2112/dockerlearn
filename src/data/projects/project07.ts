import type { GuidedProject } from './types';

export const PROJECT_07: GuidedProject = {
  id: 'lab-07',
  slug: 'multistage',
  number: '07',
  title: 'Multistage builds',
  level: 'Intermediate',
  summary:
    'Compare a bloated single-stage TypeScript Docker build against a multi-stage hardened runtime image, inspect layer immutability in docker image history, and enforce UID 10001 + --read-only + --cap-drop=ALL.',
  outcomeSummary:
    'You will prove why single-stage RUN rm never shrinks image size, cut a TypeScript API image from ~950 MB to ~165 MB, and run it locked down with UID 10001, --read-only, --tmpfs /tmp, and --cap-drop=ALL.',
  estimatedMinutes: 25,
  prerequisites: ['Project 02: Node.js Dockerfile', 'Ch 03: Multi-stage Builds'],
  relatedDoc: '/docs/production-docker/multi-stage-production-build',
  learningObjectives: [
    'Understand why `RUN rm` inside later layers never shrinks earlier immutable OCI layers.',
    'Compile TypeScript and prune `devDependencies` cleanly inside an `AS build` stage.',
    'Copy strictly runtime outputs into a non-root `UID 10001` `AS runtime` stage using `COPY --from=build --chown=appuser:appgroup`.',
    'Compare `docker image history` sizes and enforce `--read-only`, `--tmpfs /tmp`, and `--cap-drop=ALL` at runtime.',
  ],
  finalConcepts: [
    'Why layer immutability prevents single-stage `RUN rm` shrinkage',
    'Named build stages (`AS build` -> `AS runtime`)',
    'Avoiding duplicate file copy layers with `COPY --chown`',
    'Hardening runtime execution (`UID 10001`, `--read-only`, `--cap-drop=ALL`)',
  ],
  steps: [
    {
      id: 'p7-s1',
      title: 'Create the TypeScript API workspace and .dockerignore',
      intro:
        'TypeScript projects require `typescript`, `@types/*`, and build tooling during compilation, yet none of those tools should ship to production. Create the TypeScript project first.',
      goal: 'Create `multistage-lab/` with `package.json`, `tsconfig.json`, `src/index.ts`, and `.dockerignore`.',
      whyItMatters:
        'Keeping `node_modules` and `dist` out of the build context prevents host OS artifacts from entering Linux Docker builds.',
      prerequisites: 'Docker Engine running locally.',
      whereToRun: 'Your local terminal in a parent workspace folder.',
      beforeYouStart: [
        'Ensure Docker Engine is running (`docker info`).',
      ],
      language: 'json',
      filename: 'package.json',
      commandOrCode: `{
  "name": "ts-hardened-api",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "express": "^4.21.2"
  },
  "devDependencies": {
    "@types/express": "^5.0.0",
    "@types/node": "^22.10.0",
    "typescript": "^5.7.2"
  }
}`,
      files: [
        {
          path: 'package.json',
          language: 'json',
          content: `{
  "name": "ts-hardened-api",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "express": "^4.21.2"
  },
  "devDependencies": {
    "@types/express": "^5.0.0",
    "@types/node": "^22.10.0",
    "typescript": "^5.7.2"
  }
}`,
          explanation: [
            { lines: 'dependencies', note: 'Only `express` is needed at runtime.' },
            { lines: 'devDependencies', note: 'TypeScript compiler and type definitions are only needed during `npm run build`.' },
          ],
        },
        {
          path: 'tsconfig.json',
          language: 'json',
          content: `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*.ts"]
}`,
          explanation: [
            { lines: 'rootDir / outDir', note: 'Compiles `src/*.ts` cleanly into standalone JavaScript inside `dist/`.' },
          ],
        },
        {
          path: 'src/index.ts',
          language: 'javascript',
          content: `import express, { Request, Response } from 'express';
import fs from 'node:fs';

const app = express();
const port = Number(process.env.PORT || 3000);

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    uid: process.getuid ? process.getuid() : null,
    node: process.version,
  });
});

app.get('/tmp-check', (_req: Request, res: Response) => {
  const probeFile = '/tmp/probe.txt';
  fs.writeFileSync(probeFile, new Date().toISOString());
  res.json({ tmpWritable: true, file: probeFile });
});

const server = app.listen(port, '0.0.0.0', () => {
  console.log(\`TS API listening on :\${port}\`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);`,
          explanation: [
            { lines: 'process.getuid()', note: 'Reports the active Linux UID (`10001` in our hardened runtime stage).' },
            { lines: '/tmp-check', note: 'Demonstrates writing scratch files into `/tmp` even when `/` is mounted read-only.' },
          ],
        },
        {
          path: '.dockerignore',
          language: 'text',
          content: `node_modules
dist
.git
.env
*.log`,
          explanation: [
            { lines: 'node_modules / dist', note: 'Ensures Docker always performs a clean Linux install and fresh `tsc` compile.' },
          ],
        },
      ],
      commands: [
        {
          label: 'Create multistage-lab workspace',
          command: 'mkdir -p multistage-lab/src && cd multistage-lab',
          windowsCommand: 'New-Item -ItemType Directory -Force -Path multistage-lab\\src | Out-Null; Set-Location multistage-lab',
          explanation: 'Creates the project root and `src/` folder, then moves into `multistage-lab`.',
          expectedOutput: '(Prompt changes into multistage-lab)',
        },
        {
          label: 'Verify workspace files',
          command: 'ls -la && ls -la src',
          windowsCommand: 'Get-ChildItem -Force; Get-ChildItem src',
          explanation: 'Confirms `package.json`, `tsconfig.json`, `.dockerignore`, and `src/index.ts` exist.',
          expectedOutput: `.dockerignore
package.json
src
tsconfig.json
index.ts`,
        },
      ],
      commandBreakdown: [
        { token: 'mkdir -p multistage-lab/src', meaning: 'Creates workspace root and TypeScript source folder.' },
      ],
      expectedOutput: `package.json, tsconfig.json, .dockerignore, src/index.ts`,
      outputExplanation: 'All TypeScript source and config files are ready for both naive and multi-stage builds.',
      whatThisDoes:
        'Sets up a realistic TypeScript API separating compile-time `devDependencies` from runtime `dependencies`.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Workspace ready with `package.json`, `tsconfig.json`, `src/index.ts`, and `.dockerignore`.',
        highlightLabel: 'TS Workspace',
      },
      doneWhen: [
        '`package.json`, `tsconfig.json`, `.dockerignore`, and `src/index.ts` exist inside `multistage-lab/`.',
      ],
      keyTakeaways: [
        'Keep `.dockerignore` in place before building so local `node_modules` or `dist` never pollute builds.',
      ],
      nextStepHint: 'Write a naive single-stage `Dockerfile.bad` to observe why `RUN rm` cannot shrink earlier layers.',
    },
    {
      id: 'p7-s2',
      title: 'Write the naive single-stage Dockerfile.bad',
      intro:
        'Before fixing image bloat, observe the classic mistake: starting from the full `node:22` Debian image, installing all dev packages, compiling, and trying to delete `src` and `node_modules` dev tools with `RUN rm` at the end.',
      goal: 'Create `Dockerfile.bad` demonstrating single-stage accumulation and ineffective cleanup.',
      whyItMatters:
        'OCI image layers are immutable snapshots. Once a file is written into an earlier `RUN` layer, deleting it in a later `RUN` layer only creates a whiteout marker without shrinking the earlier layer.',
      prerequisites: 'Step 01 completed inside `multistage-lab/`.',
      whereToRun: 'Save as `Dockerfile.bad` inside `multistage-lab/`.',
      language: 'dockerfile',
      filename: 'Dockerfile.bad',
      commandOrCode: `FROM node:22
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build
RUN rm -rf src tsconfig.json && npm prune --omit=dev
EXPOSE 3000
CMD ["node", "dist/index.js"]`,
      files: [
        {
          path: 'Dockerfile.bad',
          language: 'dockerfile',
          content: `FROM node:22
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build
RUN rm -rf src tsconfig.json && npm prune --omit=dev
EXPOSE 3000
CMD ["node", "dist/index.js"]`,
          explanation: [
            { lines: 'FROM node:22', note: 'Full Debian base (~900+ MB) packed with compilers, Python, curl, and git.' },
            { lines: 'RUN npm install', note: 'Commits all TypeScript devDependencies into an immutable layer.' },
            { lines: 'RUN rm -rf ...', note: 'Hides `src` and dev packages in a top layer, but the previous layers remain inside the image forever.' },
          ],
        },
      ],
      commandBreakdown: [
        { token: 'FROM node:22', meaning: 'Pulls full Debian Node image instead of slim/alpine.' },
        { token: 'RUN rm -rf src tsconfig.json', meaning: 'Adds a whiteout layer on top; earlier layer bytes stay in the image.' },
      ],
      expectedOutput: '(Saved Dockerfile.bad in multistage-lab/)',
      outputExplanation: 'Notice this file runs as `root` too and ships the entire `node:22` Debian OS.',
      whatThisDoes:
        'Creates a baseline bloated single-stage Dockerfile so you can measure real byte differences next.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Single-stage layers stack `node:22` + `npm install` + `rm` whiteout (~950 MB total).',
        highlightLabel: 'Immutable Layers',
      },
      doneWhen: [
        '`Dockerfile.bad` is saved inside `multistage-lab/`.',
      ],
      keyTakeaways: [
        'Deleting files in a later `RUN` instruction hides them from the final container view, NOT from the image tarball.',
      ],
      nextStepHint: 'Build `api:bad` and inspect `docker image history api:bad` to see the locked-in layer bytes.',
    },
    {
      id: 'p7-s3',
      title: 'Build api:bad and see why RUN rm fails to shrink layers',
      intro:
        'Build `Dockerfile.bad` into `api:bad` and inspect its layer history. Look closely at the `RUN npm install` layer size sitting underneath `RUN rm`.',
      goal: 'Build `api:bad` and inspect `docker image history api:bad` and `docker images api:bad`.',
      whyItMatters:
        'Seeing the exact MB numbers in `docker image history` proves why multi-stage builds are mandatory for lean production images.',
      prerequisites: '`Dockerfile.bad` saved in `multistage-lab/`.',
      whereToRun: 'Your terminal inside `multistage-lab/`.',
      language: 'bash',
      commandOrCode: 'docker build -f Dockerfile.bad -t api:bad . && docker image history api:bad',
      commands: [
        {
          label: 'Build the naive single-stage image',
          command: 'docker build -f Dockerfile.bad -t api:bad .',
          explanation: 'Compiles `Dockerfile.bad` and tags it `api:bad`.',
          expectedOutput: `=> [4/7] RUN npm install
=> [6/7] RUN npm run build
=> [7/7] RUN rm -rf src tsconfig.json && npm prune --omit=dev
=> exporting to image api:bad`,
        },
        {
          label: 'Inspect total size and layer history of api:bad',
          command: 'docker images api:bad && docker image history api:bad',
          windowsCommand: 'docker images api:bad; docker image history api:bad',
          explanation: 'Reveals that the `RUN npm install` layer (~35-50 MB) and full `node:22` base (~900+ MB) remain inside `api:bad`.',
          expectedOutput: `REPOSITORY   TAG   IMAGE ID       CREATED          SIZE
api          bad   4b12c9a0e1d2   5 seconds ago    1.13GB

IMAGE          CREATED BY                                       SIZE
4b12c9a0e1d2   CMD ["node" "dist/index.js"]                     0B
<missing>      RUN /bin/sh -c rm -rf src tsconfig.json && n...  4.1MB
<missing>      RUN /bin/sh -c npm run build                     21kB
<missing>      RUN /bin/sh -c npm install                       38.6MB
<missing>      FROM node:22                                     1.09GB`,
          outputAnnotations: [
            { match: 'RUN /bin/sh -c npm install  38.6MB', note: 'Still stored inside the image even after `npm prune` ran below it!' },
            { match: 'RUN /bin/sh -c rm -rf ...   4.1MB', note: 'Deleting/pruning actually ADDED 4.1 MB instead of reclaiming 38.6 MB.' },
          ],
          variesNote: 'Total size (~950 MB to 1.15 GB) depends on host CPU architecture and current `node:22` patch layers.',
        },
      ],
      commandBreakdown: [
        { token: '-f Dockerfile.bad', meaning: 'Builds from `Dockerfile.bad` instead of default `Dockerfile`.' },
        { token: 'docker image history api:bad', meaning: 'Prints every committed OCI layer and its immutable byte size.' },
      ],
      expectedOutput: `api          bad   ...   ~1.1GB`,
      outputExplanation: '`RUN rm` + `npm prune` added a new layer instead of shrinking earlier layers.',
      whatThisDoes:
        'Demonstrates OverlayFS / OCI layer immutability directly on your machine.',
      verifyCommand: 'docker image history --no-trunc=false api:bad',
      verifyOutput: '(Shows separate non-zero layers for node:22 and npm install)',
      verifyExplanation: 'Confirms earlier layers stay permanently attached to `api:bad`.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: '`RUN npm install` layer stays locked below `RUN rm` whiteout (~950+ MB total).',
        highlightLabel: '~950+ MB Bloated',
      },
      doneWhen: [
        '`api:bad` is built and you observed `RUN npm install` still consuming tens of MB in `docker image history`.',
      ],
      keyTakeaways: [
        'Once a layer is committed in a `Dockerfile`, no subsequent `RUN rm` can shrink it.',
      ],
      nextStepHint: 'Begin a fresh multi-stage `Dockerfile` starting with Stage 1 (`AS build`).',
    },
    {
      id: 'p7-s4',
      title: 'Write Stage 1 (AS build) of the multi-stage Dockerfile',
      intro:
        'A multi-stage `Dockerfile` solves layer bloat cleanly: Stage 1 (`AS build`) compiles TypeScript and prunes `devDependencies`, while Stage 2 starts from a clean image and copies ONLY what is needed at runtime.',
      goal: 'Create the top half of `Dockerfile` defining `FROM node:22-alpine AS build`, `npm install`, `npm run build`, and `npm prune --omit=dev`.',
      whyItMatters:
        'Naming Stage 1 `AS build` keeps later `COPY --from=build` lines readable and immune to stage index shifts.',
      prerequisites: 'Workspace files saved in Step 01.',
      whereToRun: 'Save as the top section of `Dockerfile` inside `multistage-lab/` (Stage 2 added in Step 05).',
      language: 'dockerfile',
      filename: 'Dockerfile',
      commandOrCode: `FROM node:22-alpine AS build
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build && npm prune --omit=dev`,
      commandBreakdown: [
        { token: 'FROM node:22-alpine AS build', meaning: 'Creates named Stage 1 (`build`) on Alpine Linux.' },
        { token: 'RUN npm install', meaning: 'Installs both runtime and TypeScript `devDependencies` for compilation.' },
        { token: 'RUN npm run build && npm prune --omit=dev', meaning: 'Emits `/app/dist` JavaScript, then strips `typescript` and `@types/*` from `node_modules`.' },
      ],
      expectedOutput: '(Stage 1 instructions prepared for Dockerfile)',
      outputExplanation: 'Stage 1 ends with clean `/app/dist` and production-only `/app/node_modules`.',
      whatThisDoes:
        'Isolates compilation tools inside a temporary build stage that will be discarded before export.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Stage 1 (`AS build`) compiles `dist/` and strips `devDependencies`.',
        highlightLabel: 'AS build',
      },
      doneWhen: [
        'You understand how `AS build` prepares `dist/` and production `node_modules/`.',
      ],
      checkpoint: {
        question: 'Why run `npm prune --omit=dev` AFTER `npm run build` rather than installing `--omit=dev` first?',
        options: [
          'Compiling `.ts` files requires `typescript` (a devDependency); pruning afterwards strips dev packages before Stage 2 copies `node_modules`.',
          '`npm prune` compiles TypeScript faster.',
          'Stage 2 requires `tsconfig.json`.',
        ],
        correctIndex: 0,
        explanation: 'Stage 1 needs `typescript` during `npm run build`, then prunes dev packages so Stage 2 copies only runtime dependencies.',
      },
      keyTakeaways: [
        'Use `AS <name>` instead of numeric indices (`--from=0`) for maintainable multi-stage Dockerfiles.',
      ],
      nextStepHint: 'Append Stage 2 (`AS runtime`) with explicit non-root `UID 10001` and `COPY --from=build --chown=appuser:appgroup`.',
    },
    {
      id: 'p7-s5',
      title: 'Complete Stage 2 (AS runtime) with UID 10001 and COPY --chown',
      intro:
        'A second `FROM` starts a brand-new empty layer stack! Create an explicit unprivileged user `appuser` (`UID 10001`) and transfer compiled artifacts using `COPY --from=build --chown=appuser:appgroup`.',
      goal: 'Save the complete two-stage `Dockerfile` inside `multistage-lab/`.',
      whyItMatters:
        'Running `RUN chown -R appuser:appgroup /app` after `COPY` duplicates every file into a new layer. Passing `--chown` directly inside `COPY` sets ownership in one layer with zero duplication.',
      prerequisites: 'Workspace files from Step 01.',
      whereToRun: 'Save as `Dockerfile` inside `multistage-lab/`.',
      language: 'dockerfile',
      filename: 'Dockerfile',
      commandOrCode: `FROM node:22-alpine AS build
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S -g 10001 appgroup && adduser -S -u 10001 -G appgroup appuser
COPY --from=build --chown=appuser:appgroup /app/package.json ./
COPY --from=build --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --from=build --chown=appuser:appgroup /app/dist ./dist
USER appuser
EXPOSE 3000
CMD ["node", "dist/index.js"]`,
      files: [
        {
          path: 'Dockerfile',
          language: 'dockerfile',
          content: `FROM node:22-alpine AS build
WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S -g 10001 appgroup && adduser -S -u 10001 -G appgroup appuser
COPY --from=build --chown=appuser:appgroup /app/package.json ./
COPY --from=build --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --from=build --chown=appuser:appgroup /app/dist ./dist
USER appuser
EXPOSE 3000
CMD ["node", "dist/index.js"]`,
          explanation: [
            { lines: 'addgroup ... adduser -u 10001', note: 'Creates deterministic non-root group/user UID `10001`.' },
            { lines: 'COPY --from=build --chown=appuser:appgroup', note: 'Pulls only `package.json`, pruned `node_modules`, and `dist/` with ownership set in one layer.' },
            { lines: 'USER appuser', note: 'Ensures PID 1 never runs as root.' },
          ],
        },
      ],
      commandBreakdown: [
        { token: 'FROM node:22-alpine AS runtime', meaning: 'Resets layer history completely to a fresh Alpine runtime.' },
        { token: '-u 10001', meaning: 'Explicit high numeric UID avoiding host/container UID collisions and satisfying `runAsNonRoot` scanners.' },
        { token: '--chown=appuser:appgroup', meaning: 'Sets file ownership inline during `COPY` without a duplicate `RUN chown` layer.' },
      ],
      expectedOutput: '(Complete multi-stage Dockerfile saved in multistage-lab/)',
      outputExplanation: 'Zero `src/*.ts`, `tsconfig.json`, or `devDependencies` enter Stage 2.',
      whatThisDoes:
        'Builds a minimal, non-root runtime image carrying strictly compiled JavaScript and Express runtime packages.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Only `dist/` + pruned `node_modules` cross into `AS runtime` (`UID 10001`) via `--chown`.',
        highlightLabel: 'UID 10001 + --chown',
      },
      doneWhen: [
        '`Dockerfile` is saved inside `multistage-lab/` with both `AS build` and `AS runtime` stages.',
      ],
      checkpoint: {
        question: 'Why use `COPY --chown=appuser:appgroup` instead of `RUN chown -R appuser:appgroup /app` on the next line?',
        options: [
          'Running `chown -R` in a separate `RUN` copies every touched file into a new layer, inflating image size.',
          'Alpine Linux lacks the `chown` binary.',
          '`--chown` makes TypeScript compile faster.',
        ],
        correctIndex: 0,
        explanation: 'Changing file metadata in a separate `RUN` clones modified files into a brand-new OverlayFS layer.',
      },
      keyTakeaways: [
        '`COPY --from=build --chown=...` avoids duplicate OverlayFS layers.',
        'Numeric UID `10001` clearly separates container processes from host UID 0.',
      ],
      nextStepHint: 'Build `api:prod` and compare `docker images` and `docker image history` against `api:bad`.',
    },
    {
      id: 'p7-s6',
      title: 'Build api:prod and compare sizes and image history',
      intro:
        'Build the multi-stage `Dockerfile` as `api:prod` and compare its total footprint and layer history directly against `api:bad`.',
      goal: 'Build `api:prod` and observe the drop from ~950+ MB (`api:bad`) down to ~165 MB (`api:prod`).',
      whyItMatters:
        'Smaller images push faster to registries, start faster on cloud nodes, and eliminate hundreds of megabytes of unneeded packages and CVEs.',
      prerequisites: '`Dockerfile` and `api:bad` available in `multistage-lab/`.',
      whereToRun: 'Your terminal inside `multistage-lab/`.',
      language: 'bash',
      commandOrCode: 'docker build -t api:prod . && docker images api && docker image history api:prod',
      commands: [
        {
          label: 'Build api:prod from multi-stage Dockerfile',
          command: 'docker build -t api:prod .',
          explanation: 'Executes `build`, copies selected outputs into `runtime`, and exports only `AS runtime`.',
          expectedOutput: `=> [build 6/6] RUN npm run build && npm prune --omit=dev
=> [runtime 5/5] COPY --from=build --chown=appuser:appgroup /app/dist ./dist
=> exporting to image api:prod`,
        },
        {
          label: 'Compare api:bad vs api:prod sizes',
          command: 'docker images api',
          explanation: 'Lists both `api:bad` and `api:prod` side by side.',
          expectedOutput: `REPOSITORY   TAG    IMAGE ID       CREATED          SIZE
api          prod   9f8e7d6c5b4a   4 seconds ago    162MB
api          bad    4b12c9a0e1d2   2 minutes ago    1.13GB`,
          outputAnnotations: [
            { match: '162MB', note: 'Multi-stage Alpine runtime (~150-170 MB) vs ~950 MB-1.15 GB single-stage.' },
          ],
          variesNote: 'Exact image sizes vary by CPU architecture (amd64 vs arm64) and Alpine/Node patch version.',
        },
        {
          label: 'Inspect api:prod layer history',
          command: 'docker image history api:prod',
          explanation: 'Confirms zero `npm install` or `tsc` layers exist in `api:prod`.',
          expectedOutput: `IMAGE          CREATED BY                                       SIZE
9f8e7d6c5b4a   CMD ["node" "dist/index.js"]                     0B
<missing>      COPY /app/dist ./dist                            3.5kB
<missing>      COPY /app/node_modules ./node_modules            11.2MB
<missing>      COPY /app/package.json ./                        340B
<missing>      RUN /bin/sh -c addgroup -S -g 10001 appgroup...  4.8kB
<missing>      FROM node:22-alpine                              150MB`,
        },
      ],
      commandBreakdown: [
        { token: 'docker images api', meaning: 'Filters local image listing to repository `api` for quick comparison.' },
        { token: 'docker image history api:prod', meaning: 'Audits each layer inside the final exported image.' },
      ],
      expectedOutput: `api  prod  ~162MB vs api  bad  ~1.13GB`,
      outputExplanation: 'Stage 1 compiler layers are completely absent from `api:prod`.',
      whatThisDoes:
        'Proves multi-stage builds drop ~85% of image bloat while preserving 100% of runtime behavior.',
      verifyCommand: 'docker images api --format "{{.Repository}}:{{.Tag}} {{.Size}}"',
      verifyOutput: `api:prod 162MB
api:bad 1.13GB`,
      verifyExplanation: 'Shows both tags side by side for instant comparison.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Multi-stage `api:prod` (~165 MB) eliminates ~800+ MB of Stage 1 OS/compiler layers.',
        highlightLabel: '~165 MB vs ~950+ MB',
      },
      doneWhen: [
        '`api:prod` built cleanly and is dramatically smaller than `api:bad`.',
        '`docker image history api:prod` shows no `npm install` or `tsc` layer.',
      ],
      keyTakeaways: [
        'Audit `docker image history` whenever image size grows unexpectedly.',
      ],
      nextStepHint: 'Verify `UID 10001` and confirm TypeScript source files do not exist inside `api:prod`.',
    },
    {
      id: 'p7-s7',
      title: 'Verify non-root UID 10001 and clean runtime filesystem',
      intro:
        'Before starting the server, launch short-lived `--rm` probes against `api:prod` to confirm the active user ID and directory contents.',
      goal: 'Verify `id` reports `uid=10001(appuser)` and `/app` holds only `dist`, `node_modules`, and `package.json`.',
      whyItMatters:
        'Confirming no source `.ts` files, no `tsconfig.json`, and non-root execution guarantees your hardening directives actually took effect.',
      prerequisites: '`api:prod` built in Step 06.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run --rm api:prod id && docker run --rm api:prod ls -la /app',
      commands: [
        {
          label: 'Verify container user ID is 10001',
          command: 'docker run --rm api:prod id',
          explanation: 'Overrides `CMD` temporarily to print the effective Linux UID/GID.',
          expectedOutput: 'uid=10001(appuser) gid=10001(appgroup)',
        },
        {
          label: 'Inspect /app contents inside api:prod',
          command: 'docker run --rm api:prod ls -la /app',
          explanation: 'Verifies `src/` and `tsconfig.json` are completely absent and files are owned by `appuser:appgroup`.',
          expectedOutput: `total 16
drwxr-xr-x    1 root     root          4096 ... .
drwxr-xr-x    1 root     root          4096 ... ..
drwxr-xr-x    1 appuser  appgroup      4096 ... dist
drwxr-xr-x    1 appuser  appgroup      4096 ... node_modules
-rw-r--r--    1 appuser  appgroup       340 ... package.json`,
          outputAnnotations: [
            { match: 'appuser  appgroup', note: 'Set directly in one layer via `COPY --chown=appuser:appgroup`.' },
          ],
        },
      ],
      commandBreakdown: [
        { token: 'docker run --rm api:prod id', meaning: 'Runs `id` once inside a disposable container and deletes it immediately.' },
      ],
      expectedOutput: `uid=10001(appuser) gid=10001(appgroup)`,
      outputExplanation: 'The image executes as non-root `UID 10001` with zero TypeScript source files present.',
      whatThisDoes:
        'Audits runtime identity and filesystem attack surface before exposing the service.',
      verifyCommand: 'docker run --rm api:prod id -u',
      verifyOutput: '10001',
      verifyExplanation: 'Prints exact numeric UID `10001`.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Probe verifies `uid=10001(appuser)` and strictly `dist/`, `node_modules/`, `package.json`.',
        highlightLabel: 'UID 10001 Verified',
      },
      doneWhen: [
        '`id` outputs `uid=10001(appuser)`.',
        '`ls -la /app` contains no `src` or `tsconfig.json`.',
      ],
      keyTakeaways: [
        'Use `docker run --rm <image> <inspect-cmd>` to audit image internals quickly.',
      ],
      nextStepHint: 'Run `prod-api` with `--read-only`, `--tmpfs /tmp`, and `--cap-drop=ALL`.',
    },
    {
      id: 'p7-s8',
      title: 'Run hardened container with --read-only, --tmpfs /tmp, and --cap-drop=ALL',
      intro:
        'Combine a lean non-root multi-stage image with strict container runtime hardening: an immutable root filesystem, RAM-backed `/tmp`, and zero Linux root capabilities.',
      goal: 'Start `prod-api` with `--read-only --tmpfs /tmp --cap-drop=ALL -p 3000:3000` and verify `/health`.',
      whyItMatters:
        'Even if an attacker finds a code execution bug in an npm library, they cannot overwrite binaries or application files on disk and hold zero kernel capabilities.',
      prerequisites: '`api:prod` verified in Step 07.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run -d --name prod-api --read-only --tmpfs /tmp --cap-drop=ALL -p 3000:3000 api:prod',
      commands: [
        {
          label: 'Launch hardened prod-api container',
          command: 'docker run -d --name prod-api --read-only --tmpfs /tmp --cap-drop=ALL -p 3000:3000 api:prod',
          explanation: 'Starts `api:prod` with an immutable `/` mount, writable memory `/tmp`, and all kernel capabilities dropped.',
          expectedOutput: 'a01b2c3d4e5f...',
        },
        {
          label: 'Verify /health responds with UID 10001',
          command: 'curl -s http://localhost:3000/health',
          windowsCommand: 'curl.exe -s http://localhost:3000/health',
          explanation: 'Confirms the Express server runs normally under strict hardening flags.',
          expectedOutput: '{"status":"ok","uid":10001,"node":"v22.x.x"}',
        },
      ],
      commandBreakdown: [
        { token: '--read-only', meaning: 'Mounts the container root filesystem read-only.' },
        { token: '--tmpfs /tmp', meaning: 'Mounts an ephemeral in-memory writable scratch space at `/tmp`.' },
        { token: '--cap-drop=ALL', meaning: 'Drops every default Linux capability (`CAP_NET_RAW`, `CAP_CHOWN`, etc.) from the container.' },
      ],
      expectedOutput: '{"status":"ok","uid":10001,"node":"v22.x.x"}',
      outputExplanation: 'The TypeScript API serves traffic cleanly as `UID 10001` with a locked root filesystem.',
      whatThisDoes:
        'Enforces defense-in-depth at both build time (minimal artifact image) and runtime (immutable rootfs + dropped caps).',
      verifyCommand: 'docker inspect prod-api --format "Readonly={{.HostConfig.ReadonlyRootfs}} CapDrop={{.HostConfig.CapDrop}}"',
      verifyOutput: 'Readonly=true CapDrop=[ALL]',
      verifyExplanation: 'Confirms Docker enforced both `ReadonlyRootfs` and `CapDrop=[ALL]`.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: '`prod-api` runs as `UID 10001` with `--read-only`, `--tmpfs /tmp`, and `--cap-drop=ALL`.',
        highlightLabel: 'Hardened Runtime',
      },
      doneWhen: [
        '`/health` returns `"uid":10001`.',
        '`docker inspect prod-api` confirms `Readonly=true` and `CapDrop=[ALL]`.',
      ],
      checkpoint: {
        question: 'What happens if an exploited web dependency tries to modify `/app/dist/index.js` when `--read-only`, `--cap-drop=ALL`, and `USER appuser` are active?',
        options: [
          'The write fails with `Read-only file system`, the process has no root capabilities, and it runs as unprivileged `UID 10001`.',
          'Docker automatically creates a writable overlay.',
          'The container switches to `root` to complete the write.',
        ],
        correctIndex: 0,
        explanation: 'Defense-in-depth blocks disk modification, kernel capability abuse, and root escalation simultaneously.',
      },
      keyTakeaways: [
        'Apps running under `--read-only` must log to stdout and write any temp files strictly to `/tmp` or a mounted volume.',
      ],
      nextStepHint: 'Test root filesystem write rejection versus `/tmp` scratch writes.',
    },
    {
      id: 'p7-s9',
      title: 'Prove rootfs protection blocks /app writes while /tmp works',
      intro:
        'Prove the runtime lock works: verify that creating a file under `/app` fails immediately with `Read-only file system`, while writing to `/tmp` succeeds cleanly.',
      goal: 'Confirm `touch /app/hack.txt` fails and `/tmp-check` plus `touch /tmp/ok.txt` succeed.',
      whyItMatters:
        'Testing both the negative write check and the positive `/tmp` check ensures your app works reliably under `--read-only` without silent surprises.',
      prerequisites: '`prod-api` running from Step 08.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker exec prod-api sh -c "touch /app/hack.txt"',
      commands: [
        {
          label: 'Attempt a write onto immutable /app (expected to fail)',
          command: 'docker exec prod-api sh -c "touch /app/hack.txt || echo BLOCKED_BY_READONLY"',
          explanation: 'Proves the root filesystem rejects payload drops even inside `/app` owned by `appuser`.',
          expectedOutput: `touch: /app/hack.txt: Read-only file system
BLOCKED_BY_READONLY`,
          outputAnnotations: [
            { match: 'Read-only file system', note: 'Kernel enforces `--read-only` even though `appuser` owns `/app`!' },
          ],
        },
        {
          label: 'Verify /tmp remains writable via API and shell',
          command: 'curl -s http://localhost:3000/tmp-check && docker exec prod-api ls -l /tmp/probe.txt',
          windowsCommand: 'curl.exe -s http://localhost:3000/tmp-check; docker exec prod-api ls -l /tmp/probe.txt',
          explanation: 'Calls `/tmp-check` which writes `/tmp/probe.txt` inside the RAM-backed `--tmpfs /tmp` mount.',
          expectedOutput: `{"tmpWritable":true,"file":"/tmp/probe.txt"}
-rw-r--r--    1 appuser  appgroup        24 ... /tmp/probe.txt`,
        },
      ],
      commandBreakdown: [
        { token: 'touch /app/hack.txt', meaning: 'Attempts a file write on `/` to verify `--read-only` enforcement.' },
        { token: '/tmp-check', meaning: 'Exercises Node `fs.writeFileSync` against `/tmp` mounted via `--tmpfs`.' },
      ],
      expectedOutput: `touch: /app/hack.txt: Read-only file system
{"tmpWritable":true,"file":"/tmp/probe.txt"}`,
      outputExplanation: 'Immutable `/` blocks tampering while `--tmpfs /tmp` handles legitimate scratch files.',
      whatThisDoes:
        'Validates that read-only container hardening protects application code without breaking `/tmp` usage.',
      verifyCommand: 'curl -s http://localhost:3000/tmp-check',
      verifyOutput: '{"tmpWritable":true,"file":"/tmp/probe.txt"}',
      verifyExplanation: 'Confirms Node wrote cleanly to `--tmpfs /tmp`.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: '`/app` rejects writes (`EROFS`) while `--tmpfs /tmp` accepts ephemeral scratch files.',
        highlightLabel: '/app Locked · /tmp OK',
      },
      doneWhen: [
        '`touch /app/hack.txt` prints `Read-only file system`.',
        '`/tmp-check` returns `{"tmpWritable":true,"file":"/tmp/probe.txt"}`.',
      ],
      keyTakeaways: [
        'Pairing `--read-only` with `--tmpfs /tmp` gives strong immutability without breaking libraries that need temp files.',
      ],
      nextStepHint: 'Remove the running container and clean up `api:bad` and `api:prod`.',
    },
    {
      id: 'p7-s10',
      title: 'Clean up container and test images',
      intro:
        'Remove `prod-api` and reclaim disk space by deleting the bloated `api:bad` (~1 GB) and `api:prod` test images.',
      goal: 'Stop/remove `prod-api` and delete `api:bad` and `api:prod`.',
      whyItMatters:
        'Cleaning up ~1 GB test images keeps your Docker image cache lean.',
      prerequisites: 'Steps 01 through 09 completed.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker rm -f prod-api && docker rmi api:bad api:prod',
      commands: [
        {
          label: 'Remove hardened container and both test images',
          command: 'docker rm -f prod-api && docker rmi api:bad api:prod',
          windowsCommand: 'docker rm -f prod-api; docker rmi api:bad api:prod',
          explanation: 'Deletes the running container and untags/removes both `api:bad` and `api:prod`.',
          expectedOutput: `prod-api
Untagged: api:bad
Deleted: sha256:...
Untagged: api:prod
Deleted: sha256:...`,
        },
      ],
      commandBreakdown: [
        { token: 'docker rm -f prod-api', meaning: 'Stops and deletes the running container.' },
        { token: 'docker rmi api:bad api:prod', meaning: 'Reclaims disk layers from both built images.' },
      ],
      expectedOutput: `prod-api
Untagged: api:bad
Untagged: api:prod`,
      outputExplanation: 'Port 3000 is free and local test images are cleaned up.',
      whatThisDoes:
        'Leaves your Docker daemon clean with zero lingering containers or bloated single-stage images.',
      verifyCommand: 'docker images api',
      verifyOutput: '(Empty table: zero api images remain)',
      verifyExplanation: 'Confirms both `api:bad` and `api:prod` were removed.',
      cleanup: 'You may also delete the `multistage-lab` folder once finished reviewing the files.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Container removed and ~1.1 GB `api:bad` + `api:prod` images cleaned up.',
        highlightLabel: 'Clean Teardown',
      },
      doneWhen: [
        '`prod-api` is removed.',
        '`docker images api` returns empty.',
      ],
      keyTakeaways: [
        'Multi-stage builds shrink what ships; `--read-only` + `UID 10001` + `--cap-drop=ALL` shrinks what compromised code can do.',
      ],
    },
  ],
};
