import type { GuidedProject } from './types';

export const PROJECT_07: GuidedProject = {
  id: 'lab-07',
  slug: 'multistage',
  number: '07',
  title: 'Multistage builds',
  level: 'Intermediate',
  summary:
    'Shrink production Node/TypeScript images by isolating compilers and devDependencies inside Stage 1 while copying only minimal compiled files into a hardened non-root Stage 2.',
  estimatedMinutes: 20,
  prerequisites: ['Project 02: Node.js Dockerfile', 'Ch 03: Multi-stage Builds'],
  relatedDoc: '/docs/production-docker/multi-stage-production-build',
  learningObjectives: [
    'Understand why `RUN rm` inside later layers does not shrink earlier immutable layers.',
    'Compile TypeScript and prune devDependencies cleanly inside an `AS build` stage.',
    'Copy strictly runtime outputs into a non-root `AS runtime` stage with `COPY --chown`.',
    'Verify layer footprints with `docker image history` and run with `--read-only` + `--cap-drop=ALL`.',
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
      title: 'Start Stage 1 (AS build) with compiler tooling',
      intro:
        'Single-stage images holding TypeScript compilers, C toolchains, and test runners often swell near ~950 MB, and deleting files at the bottom leaves earlier immutable layers sitting inside the image tarball forever. Starting a dedicated Stage 1 solves this.',
      goal: 'Begin a named `AS build` stage holding `package*.json` and full dependencies (`npm ci`).',
      whyItMatters:
        'Giving Stage 1 an explicit name (`build`) allows a brand-new Stage 2 later to cherry-pick strictly compiled JavaScript out of it.',
      prerequisites: 'A TypeScript Node project with `tsconfig.json`, `package.json`, and `src/`.',
      whereToRun: 'Save as the top half of `Dockerfile` in your project root directory.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 1 top)',
      commandOrCode: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci`,
      commandBreakdown: [
        { token: 'FROM node:22-alpine AS build', meaning: 'Labels Stage 1 as `build` (including `devDependencies` like `typescript`).' },
        { token: 'COPY package*.json ./ && RUN npm ci', meaning: 'Caches full dependency install separately before source edits.' },
      ],
      expectedOutput: '(Stage 1 top instructions saved in Dockerfile)',
      outputExplanation:
        'All `devDependencies` install cleanly here during build and will NEVER enter the shipped production image.',
      whatThisDoes:
        'Creates a dedicated builder filesystem workspace isolated from the final exported container image.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Stage `build` prepares TypeScript compiler & `devDependencies` cleanly.',
        highlightLabel: 'AS build',
      },
      commonError: {
        symptom: 'Attempting `RUN rm -rf src` in a single-stage Dockerfile and finding the size stayed ~950 MB',
        fix: 'OCI layers are additive immutable snapshots; only copying output into a new `FROM` stage drops earlier layer bytes.',
      },
      keyTakeaways: [
        'Use `AS <stage>` names rather than fragile stage numbers like `--from=0`.',
      ],
      nextStepHint: 'Compile `.ts` source into `/app/dist` and strip `devDependencies` cleanly in Stage 1.',
    },
    {
      id: 'p7-s2',
      title: 'Compile TypeScript and prune devDependencies',
      intro:
        'Now compile `.ts` files into pure JavaScript inside `/app/dist`, then strip development packages (`typescript`, `jest`, `eslint`) before handing off to Stage 2.',
      goal: 'Run `npm run build` and `npm prune --omit=dev` inside Stage 1.',
      whyItMatters:
        'Pruning dev packages after compiling avoids copying hundreds of megabytes of unused test and compiler code into Stage 2.',
      prerequisites: 'Stage 1 dependency lines written above.',
      whereToRun: 'Append right below `RUN npm ci` inside Stage 1 of your `Dockerfile`.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 1 compile)',
      commandOrCode: `COPY tsconfig.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev`,
      commandBreakdown: [
        { token: 'npm run build', meaning: 'Runs `tsc` to generate compiled JavaScript inside `/app/dist`.' },
        { token: 'npm prune --omit=dev', meaning: 'Deletes every package listed strictly under `devDependencies` right inside Stage 1.' },
      ],
      expectedOutput: '(Stage 1 compiles dist/ and strips devDependencies)',
      outputExplanation:
        'Notice we run `build` and `prune` chained with `&&` inside ONE `RUN` step so unused dev packages do not create bloated diffs.',
      whatThisDoes:
        'Leaves Stage 1 holding compiled `/app/dist` and minimal production-only `/app/node_modules`.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Stage 1 ends with lean `dist/` JS + pruned `node_modules/`.',
      },
      commonError: {
        symptom: 'Skipping `npm prune --omit=dev` and accidentally copying 300 MB of TypeScript/Jest into Stage 2',
        fix: 'Execute `npm prune --omit=dev` after compilation, or install `--omit=dev` fresh inside Stage 2.',
      },
      keyTakeaways: [
        'Build tools are required during compilation, then discarded cleanly before export.',
      ],
      nextStepHint: 'Add a fresh Stage 2 (`AS runtime`) running as unprivileged user `app` (`UID 10001`).',
      checkpoint: {
        question: 'Why run `npm prune --omit=dev` AFTER `npm run build` instead of installing `--omit=dev` from the start?',
        options: [
          'Compiling `.ts` requires `typescript` (a devDependency); pruning afterwards removes build tools before Stage 2 copies `node_modules`.',
          '`npm prune` compiles JavaScript.',
          'Stage 2 requires `tsconfig.json`.',
        ],
        correctIndex: 0,
        explanation: 'Compilation requires `typescript` during Stage 1, then pruning strips dev packages before Stage 2 copies `node_modules`.',
      },
    },
    {
      id: 'p7-s3',
      title: 'Add Stage 2 (AS runtime) with UID 10001 and COPY --chown',
      intro:
        'A second `FROM` resets layer history completely! Here we switch to non-root user `app` and set file ownership cleanly in one step using `COPY --chown`.',
      goal: 'Start Stage 2 (`AS runtime`), create UID `10001`, and transfer only `package.json`, `node_modules`, and `dist/`.',
      whyItMatters:
        'Calling `RUN chown -R app:app /app` on a separate line after `COPY` duplicates every copied file inside a brand-new OverlayFS layer, nearly doubling image size! `--chown` avoids that entirely.',
      prerequisites: 'Stage 1 completed cleanly above.',
      whereToRun: 'Append Stage 2 cleanly beneath Stage 1 in your `Dockerfile`.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 2 runtime)',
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
      commandBreakdown: [
        { token: 'FROM node:22-alpine AS runtime', meaning: 'Starts a pristine final image stage with zero Stage 1 compiler layers.' },
        { token: 'adduser -S -u 10001 -G app app', meaning: 'Creates an explicit numeric non-root user (`10001`) compatible with security scanners & Kubernetes `runAsNonRoot`.' },
        { token: 'COPY --from=build --chown=app:app', meaning: 'Pulls compiled files from `build` with `app:app` permissions set in a single layer.' },
      ],
      expectedOutput: '(Complete multi-stage Dockerfile saved cleanly)',
      outputExplanation:
        'Every `src/*.ts`, `tsconfig.json`, and dev package stays completely absent from `AS runtime`.',
      whatThisDoes:
        'Produces a tight runtime filesystem owned by `app` (`UID 10001`) ready to launch `node dist/server.js`.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Only compiled `dist/` + prod `node_modules/` cross into non-root Stage 2.',
        highlightLabel: 'COPY --from + --chown',
      },
      commonError: {
        symptom: 'Using `RUN chown -R` after `COPY`, bloating image size unexpectedly',
        fix: 'Replace separate `RUN chown -R` lines with `--chown=app:app` directly inside `COPY`.',
      },
      keyTakeaways: [
        '`COPY --chown` prevents duplicate file layers in OverlayFS.',
        'Explicit numeric UIDs (`10001`) simplify Kubernetes/orchestrator security validation.',
      ],
      nextStepHint: 'Build `api:prod` and verify exact layer byte sizes with `docker image history`.',
      checkpoint: {
        question: 'Why use `COPY --chown=app:app` instead of adding `RUN chown -R app:app /app` on the next line?',
        options: [
          'Running `chown -R` in a separate `RUN` copies every touched file into a new layer, nearly doubling size.',
          'BusyBox Alpine does not include `chown`.',
          '`--chown` compiles TypeScript faster.',
        ],
        correctIndex: 0,
        explanation: 'Changing metadata in a separate `RUN` clones modified files into a brand-new OverlayFS layer.',
      },
    },
    {
      id: 'p7-s4',
      title: 'Build api:prod and inspect docker image history',
      intro:
        'Compile the multi-stage image and audit every exported layer in `docker image history` to confirm zero compiler layers remain.',
      goal: 'Build `api:prod` and verify total image size (~165 MB vs ~950 MB single-stage).',
      whyItMatters:
        '`docker image history` is the fastest way to catch accidentally bloated layers before pushing images to production.',
      prerequisites: 'Complete 2-stage `Dockerfile` saved locally.',
      whereToRun: 'Your local terminal in the project root directory.',
      language: 'bash',
      commandOrCode: 'docker build -t api:prod .',
      commandBreakdown: [
        { token: 'docker build -t api:prod .', meaning: 'Executes `build`, exports strictly `runtime` (`AS runtime`), and tags it `api:prod`.' },
      ],
      expectedOutput: ` => [build 6/6] RUN npm run build && npm prune --omit=dev
 => [runtime 4/5] COPY --from=build --chown=app:app /app/dist ./dist
 => exporting to image api:prod`,
      outputExplanation:
        'Notice BuildKit ran both stages cleanly and exported ONLY the final stage.',
      whatThisDoes:
        'Discards all intermediate TypeScript compiler layers cleanly. In CI pipelines, you can still run unit tests against Stage 1 anytime with `docker build --target build .`.',
      verifyCommand: 'docker image history api:prod',
      verifyOutput: `IMAGE          CREATED BY                                SIZE
f8a1c2d3e401   CMD ["node" "dist/server.js"]             0B
<missing>      COPY /app/dist ./dist                     420kB
<missing>      COPY /app/node_modules ./node_modules     26.4MB
<missing>      FROM node:22-alpine                       135MB`,
      verifyExplanation:
        'Metadata commands (`CMD`, `USER`, `EXPOSE`) consume `0B`, while only base Alpine, prod dependencies, and compiled JS contribute MB.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Total footprint ~165 MB with zero Stage 1 tools inside `docker image history`.',
        highlightLabel: '~165 MB total',
      },
      commonError: {
        symptom: 'Seeing a huge 350+ MB `node_modules` row inside `docker image history`',
        fix: 'Verify `npm prune --omit=dev` ran before Stage 2 copied `node_modules`.',
      },
      keyTakeaways: [
        'Inspect `docker image history` regularly to audit exported image bloat.',
        'Target intermediate test stages anytime with `--target build`.',
      ],
      nextStepHint: 'Start `api:prod` with strict runtime defense-in-depth flags (`--read-only`, `--cap-drop=ALL`).',
    },
    {
      id: 'p7-s5',
      title: 'Run prod-api with read-only rootfs and dropped capabilities',
      intro:
        'Pair a lean multi-stage image with strict runtime isolation: read-only root filesystem, writable RAM scratch directory `/tmp`, and zero Linux root capabilities.',
      goal: 'Start `prod-api` with `--read-only`, `--tmpfs /tmp`, and `--cap-drop=ALL`.',
      whyItMatters:
        'Even if a web dependency is exploited, the process cannot alter application files on disk or exercise Linux kernel capabilities.',
      prerequisites: '`api:prod` built cleanly and app logs exclusively to stdout (`console.log`).',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run -d --name prod-api --read-only --tmpfs /tmp --cap-drop=ALL -p 3000:3000 api:prod',
      commandBreakdown: [
        { token: '--read-only', meaning: 'Mounts the entire container root filesystem read-only.' },
        { token: '--tmpfs /tmp', meaning: 'Provides an in-memory scratch folder at `/tmp` if Node/libraries need temp files.' },
        { token: '--cap-drop=ALL', meaning: 'Strips all default Linux kernel capabilities from PID 1.' },
      ],
      expectedOutput: 'a01b2c3d4e5f... (hardened container ID)',
      outputExplanation:
        'Container launches normally under UID 10001 with an immutable root filesystem.',
      whatThisDoes:
        'Enforces defense-in-depth at both build time (minimal artifact image) and runtime (immutable filesystem + non-root UID + zero kernel caps).',
      verifyCommand: 'docker exec prod-api sh -c "touch /app/hack.txt"',
      verifyOutput: 'touch: /app/hack.txt: Read-only file system',
      verifyExplanation:
        'Even inside the container, attempts to write payloads onto `/app` immediately fail (`Read-only file system`). Clean up afterward with `docker rm -f prod-api`.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Non-root UID 10001 + read-only rootfs + dropped caps protects production runtime.',
        highlightLabel: 'Hardened Runtime',
      },
      commonError: {
        symptom: 'App crashes with `EROFS: read-only file system` when trying to write log/upload files under `/app`',
        fix: 'Write logs solely to stdout and direct temporary files strictly to `/tmp` or a mounted named volume.',
      },
      keyTakeaways: [
        'Multi-stage builds shrink what ships; `--read-only` + `--cap-drop=ALL` shrinks what compromised code can do.',
      ],
      checkpoint: {
        question: 'What happens if an attacker exploits your web app when `--read-only`, `--cap-drop=ALL`, and `USER app` are enabled?',
        options: [
          'They cannot drop binary payloads onto `/` or modify app files, cannot exercise root Linux capabilities, and run unprivileged.',
          'The container automatically scales CPU cores.',
          'Docker skips writing stdout logs.',
        ],
        correctIndex: 0,
        explanation: 'Defense-in-depth sharply limits filesystem writes, user permissions, and kernel system calls.',
      },
    },
  ],
};
