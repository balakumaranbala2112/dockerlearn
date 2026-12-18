import type { GuidedProject } from './types';

export const PROJECT_03: GuidedProject = {
  id: 'lab-03',
  slug: 'react',
  number: '03',
  title: 'Dockerizing a React application',
  level: 'Intermediate',
  summary:
    'Set up a React/Vite TypeScript workspace, configure Nginx SPA fallback routing, compile inside a 2-stage Dockerfile (node:22-alpine AS builder -> nginx:1.27-alpine), compare image sizes, verify deep routes on :8081, inspect docker top, and clean up.',
  outcomeSummary:
    'You compiled a Vite/React TypeScript app in Stage 1, shipped strictly static assets in a ~48 MB Nginx container (~80% smaller than Node), verified SPA fallback on /projects with curl, proved zero Node processes run at runtime, and cleaned up.',
  estimatedMinutes: 25,
  learningObjectives: [
    'Organize a minimal Vite/React TypeScript project and filter host build artifacts with .dockerignore.',
    'Configure Nginx try_files fallback routing so refreshing deep SPA URLs like /projects never returns 404.',
    'Use AS builder and COPY --from=builder to discard ~180+ MB of Node and Vite build tooling.',
    'Verify runtime process hygiene with docker top (only nginx master and worker processes).',
  ],
  prerequisites: ['Project 02: Dockerizing a Node.js application'],
  relatedDoc: '/docs/docker-images/multi-stage-build-architecture',
  finalConcepts: [
    'SPA fallback routing via nginx.conf try_files',
    'Two-stage Dockerfile (AS builder -> runtime)',
    'Eliminating Node & Vite compilers from shipped images (~230 MB -> ~48 MB)',
    'Process verification with docker top (zero Node runtime)',
  ],
  steps: [
    {
      id: 'p3-s1',
      title: 'Set up the React Vite TypeScript workspace',
      intro:
        'Start with a clean project folder containing a minimal runnable Vite + React + TypeScript application and `.dockerignore`. Putting everything in one dedicated folder keeps the build context fast and self-contained.',
      goal: 'Create `react-docker-lab/` with `package.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, and `.dockerignore`.',
      whyItMatters:
        'You do not need Node or Vite installed locally to build this app: Stage 1 of our multi-stage Dockerfile will install dependencies and compile TypeScript cleanly inside Linux.',
      prerequisites: 'Docker Engine running locally.',
      whereToRun: 'Create a folder named `react-docker-lab` and save these files at the exact relative paths shown.',
      language: 'bash',
      beforeYouStart: [
        'Run `mkdir -p react-docker-lab/src && cd react-docker-lab` (or PowerShell `mkdir react-docker-lab/src -Force | Out-Null; cd react-docker-lab`).',
      ],
      files: [
        {
          path: 'package.json',
          language: 'json',
          content: `{
  "name": "react-web",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.7",
    "@vitejs/plugin-react": "^4.3.4",
    "typescript": "^5.6.3",
    "vite": "^6.0.3"
  }
}`,
          explanation: [
            { lines: '6-9', note: 'Defines `"build": "vite build"` which compiles static production files into `dist/`.' },
            { lines: '10-20', note: 'Lists React runtime dependencies and Vite/TypeScript build-time devDependencies.' },
          ],
        },
        {
          path: 'vite.config.ts',
          language: 'javascript',
          content: `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});`,
          explanation: [
            { lines: '1-6', note: 'Enables the official React Fast Refresh & JSX transform plugin in Vite.' },
          ],
        },
        {
          path: 'index.html',
          language: 'text',
          content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>React DockerLearn SPA</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`,
          explanation: [
            { lines: '9-10', note: 'Mounts the React root container and Vite TypeScript entry script.' },
          ],
        },
        {
          path: 'src/main.tsx',
          language: 'javascript',
          content: `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`,
          explanation: [
            { lines: '1-9', note: 'Bootstraps React 18 into `#root` inside `index.html`.' },
          ],
        },
        {
          path: 'src/App.tsx',
          language: 'javascript',
          content: `export default function App() {
  const path = window.location.pathname;

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: 640 }}>
      <h1>React SPA in Nginx</h1>
      <p>
        Current client route: <code>{path}</code>
      </p>
      <nav style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <a href="/">Home</a>
        <a href="/projects">Projects</a>
      </nav>
    </main>
  );
}`,
          explanation: [
            { lines: '2-15', note: 'Renders the active browser pathname so navigating directly to `/projects` can be verified.' },
          ],
        },
        {
          path: '.dockerignore',
          language: 'text',
          content: `node_modules
dist
.git
*.log`,
          explanation: [
            { lines: '1-4', note: 'Blocks local `node_modules` and `dist` folders so Stage 1 builds freshly inside Linux.' },
          ],
        },
      ],
      commandOrCode: 'mkdir -p react-docker-lab/src && cd react-docker-lab && ls -la src',
      commandBreakdown: [
        { token: 'mkdir -p react-docker-lab/src', meaning: 'Creates the project root and `src/` subdirectory in one command.' },
        { token: 'cd react-docker-lab', meaning: 'Sets your working directory to the future Docker build context.' },
        { token: 'ls -la src', meaning: 'Verifies `main.tsx` and `App.tsx` are saved inside `src/`.' },
      ],
      commands: [
        {
          label: 'Create the workspace directory and verify saved files',
          command: 'mkdir -p react-docker-lab/src && cd react-docker-lab && ls -la && ls -la src',
          windowsCommand: 'mkdir react-docker-lab/src -Force | Out-Null; cd react-docker-lab; dir -Force; dir src',
          explanation: 'Creates `react-docker-lab/src` and confirms all six project files are saved in the expected structure.',
          expectedOutput: `.dockerignore  index.html  package.json  src  vite.config.ts
src:
App.tsx  main.tsx`,
          outputAnnotations: [
            { match: 'package.json / vite.config.ts', note: 'Manifest and Vite bundler configuration sit at workspace root.' },
            { match: 'App.tsx  main.tsx', note: 'React TypeScript source files live inside `src/`.' },
          ],
        },
      ],
      expectedOutput: `.dockerignore  index.html  package.json  src/App.tsx  src/main.tsx  vite.config.ts`,
      outputExplanation:
        'Your minimal React/Vite TypeScript app is ready. Notice `devDependencies` (TypeScript and Vite) are only needed at compile time, never in production.',
      whatThisDoes:
        'Prepares a complete runnable React TypeScript source tree and `.dockerignore` on your host.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'react-docker-lab holds package.json, Vite config, index.html, src/*.tsx, and .dockerignore.',
        highlightLabel: 'Vite Workspace Ready',
      },
      doneWhen: [
        'All six files exist at the exact paths shown inside `react-docker-lab/`.',
      ],
      troubleshooting: [
        {
          symptom: 'Files saved inside `react-docker-lab/` instead of `react-docker-lab/src/`',
          cause: '`main.tsx` and `App.tsx` placed at root rather than inside `src/`.',
          fix: 'Move them into `src/` (`mv App.tsx main.tsx src/` or PowerShell `Move-Item App.tsx, main.tsx src/`).',
        },
      ],
      keyTakeaways: [
        'Frontend devDependencies (`vite`, `typescript`, `@types/*`) are build-time tools that should never ship to production.',
        'Excluding `dist` and `node_modules` in `.dockerignore` keeps builds reproducible.',
      ],
      nextStepHint: 'Write `nginx.conf` so client-side SPA routes like `/projects` fall back to `/index.html`.',
    },
    {
      id: 'p3-s2',
      title: 'Configure Nginx for SPA client-side routing',
      intro:
        'Single-page applications handle routes such as `/projects` or `/settings` inside browser JavaScript. By default, Nginx looks for a literal `/usr/share/nginx/html/projects` file on disk and returns HTTP `404 Not Found`.',
      goal: 'Create `nginx.conf` using `try_files $uri $uri/ /index.html;` so unknown paths return `/index.html` cleanly.',
      whyItMatters:
        'Without `try_files`, clicking links works in memory, but hitting browser refresh or opening a deep link in a new tab breaks with a 404 error.',
      prerequisites: 'Workspace files saved in `react-docker-lab/`.',
      whereToRun: 'Save as `nginx.conf` at the root of `react-docker-lab/`.',
      language: 'nginx',
      filename: 'nginx.conf',
      beforeYouStart: [
        'Place `nginx.conf` alongside `package.json` inside `react-docker-lab/`.',
      ],
      files: [
        {
          path: 'nginx.conf',
          language: 'nginx',
          content: `server {
  listen 80;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}`,
          explanation: [
            { lines: '2', note: 'Instructs Nginx to listen for HTTP connections on container port `80`.' },
            { lines: '3-4', note: 'Sets the static web root where Stage 2 will copy compiled `dist/` files.' },
            { lines: '6-8', note: 'Checks real file `$uri`, then directory `$uri/`, else falls back to `/index.html`.' },
          ],
        },
      ],
      commandOrCode: 'cat nginx.conf',
      commandBreakdown: [
        { token: 'listen 80;', meaning: 'Binds port 80 inside the Nginx container.' },
        { token: 'root /usr/share/nginx/html;', meaning: 'Directory serving compiled HTML, JS, and CSS assets.' },
        { token: 'try_files $uri $uri/ /index.html;', meaning: 'Serves static bundles directly if they exist, or returns `/index.html` for SPA routes.' },
      ],
      commands: [
        {
          label: 'Inspect the saved nginx.conf',
          command: 'cat nginx.conf',
          windowsCommand: 'Get-Content nginx.conf',
          explanation: 'Verifies `try_files $uri $uri/ /index.html;` and trailing semicolons are intact.',
          expectedOutput: `server {
  listen 80;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}`,
          outputAnnotations: [
            { match: 'try_files $uri $uri/ /index.html;', note: 'Prevents Nginx 404 responses on client routes like `/projects`.' },
          ],
        },
      ],
      expectedOutput: 'Saved SPA routing config in nginx.conf',
      outputExplanation:
        'Requests for `/assets/index-abc.js` match `$uri` directly, while `/projects` falls back cleanly to `/index.html` with `200 OK`.',
      whatThisDoes:
        'Replaces the default Nginx server block configuration (`/etc/nginx/conf.d/default.conf`) inside Stage 2.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Nginx resolves static bundles via $uri directly and falls back unknown routes to /index.html.',
        highlightLabel: 'SPA Fallback Ready',
      },
      doneWhen: [
        '`nginx.conf` exists in `react-docker-lab/` with `try_files $uri $uri/ /index.html;`.',
      ],
      troubleshooting: [
        {
          symptom: 'Nginx crashes on startup with `unknown directive` or `unexpected "}"`',
          cause: 'Missing semicolon `;` at the end of `listen 80;`, `root ...;`, or `try_files ...;`.',
          fix: 'Verify every directive line inside `nginx.conf` ends with a semicolon `;`.',
        },
      ],
      keyTakeaways: [
        'Every React/Vite/Vue SPA served from Nginx needs `try_files $uri $uri/ /index.html;`.',
        'Real asset files (`/assets/*.js`) still serve fast via `$uri` without hitting `index.html`.',
      ],
      nextStepHint: 'Author the 2-stage `Dockerfile` combining `node:22-alpine AS builder` and `nginx:1.27-alpine`.',
    },
    {
      id: 'p3-s3',
      title: 'Write the two-stage Dockerfile (builder -> Nginx)',
      intro:
        'Browsers run compiled HTML, CSS, and JavaScript, not Node.js or TypeScript compilers. A multi-stage Dockerfile compiles the Vite bundle in Stage 1 (`AS builder`), then copies ONLY `/app/dist` into a fresh `nginx:1.27-alpine` Stage 2 image.',
      goal: 'Create a two-stage `Dockerfile` using `node:22-alpine AS builder` and `COPY --from=builder`.',
      whyItMatters:
        'Shipping a single Node image leaves ~180+ MB of TypeScript compilers, npm packages, and dev tooling inside production, increasing pull times and vulnerability exposure.',
      prerequisites: '`nginx.conf` and Vite app files saved in `react-docker-lab/`.',
      whereToRun: 'Save as `Dockerfile` at the root of `react-docker-lab/`.',
      language: 'dockerfile',
      filename: 'Dockerfile',
      beforeYouStart: [
        'Confirm `Dockerfile` has no `.txt` extension.',
      ],
      files: [
        {
          path: 'Dockerfile',
          language: 'dockerfile',
          content: `# Stage 1: Compile Vite/React TypeScript bundle
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Stage 2: Minimal static Nginx runtime
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`,
          explanation: [
            { lines: '1-7', note: 'Stage 1 (`builder`) installs React + Vite dependencies and compiles `/app/dist`.' },
            { lines: '9-10', note: 'Stage 2 starts clean from `nginx:1.27-alpine` with zero Node binaries.' },
            { lines: '11-12', note: 'Installs our SPA `nginx.conf` and copies ONLY `/app/dist` out of `builder`.' },
            { lines: '13-14', note: 'Documents port 80 and runs Nginx in the foreground (`daemon off;`) as PID 1.' },
          ],
        },
      ],
      commandOrCode: 'cat Dockerfile',
      commandBreakdown: [
        { token: 'FROM node:22-alpine AS builder', meaning: 'Starts Stage 1 and names it `builder` so Stage 2 can pull artifacts from it.' },
        { token: 'RUN npm run build', meaning: 'Executes `vite build`, generating minified static files in `/app/dist`.' },
        { token: 'FROM nginx:1.27-alpine', meaning: 'Begins Stage 2 from a clean ~47 MB Nginx Alpine base.' },
        { token: 'COPY --from=builder /app/dist /usr/share/nginx/html', meaning: 'Transfers compiled static files across stages while leaving Node and `node_modules` behind.' },
        { token: 'CMD ["nginx", "-g", "daemon off;"]', meaning: 'Prevents Nginx from forking into background so container PID 1 stays alive.' },
      ],
      commands: [
        {
          label: 'Inspect the two-stage Dockerfile',
          command: 'cat Dockerfile',
          windowsCommand: 'Get-Content Dockerfile',
          explanation: 'Confirms both `FROM` stages and `COPY --from=builder` are written accurately.',
          expectedOutput: `# Stage 1: Compile Vite/React TypeScript bundle
FROM node:22-alpine AS builder
...
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`,
          outputAnnotations: [
            { match: 'COPY --from=builder', note: 'Only `/app/dist` crosses the stage boundary into the final shipped image.' },
          ],
        },
      ],
      expectedOutput: 'Saved 2-stage production Dockerfile',
      outputExplanation:
        'Each `FROM` instruction resets the image filesystem completely. Nothing from `builder` enters the exported image except `/app/dist`.',
      whatThisDoes:
        'Separates build-time compilation (Node 22 + Vite + TypeScript) from runtime static serving (Nginx 1.27 Alpine).',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Stage 1 compiles /app/dist in Node 22; Stage 2 copies only /app/dist into nginx:1.27-alpine.',
        highlightLabel: 'COPY --from=builder',
      },
      doneWhen: [
        '`Dockerfile` contains both `FROM node:22-alpine AS builder` and `FROM nginx:1.27-alpine`.',
      ],
      troubleshooting: [
        {
          symptom: 'Nginx starts and exits immediately with exit code 0',
          cause: 'Missing `daemon off;` in `CMD`, causing Nginx to fork and let PID 1 exit.',
          fix: 'Keep `CMD ["nginx", "-g", "daemon off;"]` as the last line of Stage 2.',
        },
      ],
      keyTakeaways: [
        'Each `FROM` starts a brand-new stage; only the final stage becomes the exported image.',
        'Keep `daemon off;` for Nginx inside Docker containers.',
      ],
      nextStepHint: 'Run `docker build -t react-web:1.0.0 .` to execute both stages.',
      checkpoint: {
        question: 'Does the exported `react-web:1.0.0` image contain `node`, `npm`, or TypeScript source `.tsx` files?',
        options: [
          'No. Stage 2 starts fresh from `nginx:1.27-alpine` and receives only compiled assets from `/app/dist`.',
          'Yes, multi-stage builds merge every `FROM` stage into the final image.',
          'Only if `.dockerignore` is missing.',
        ],
        correctIndex: 0,
        explanation: 'Only the final stage enters the exported OCI image; Stage 1 remains purely in intermediate build cache.',
      },
    },
    {
      id: 'p3-s4',
      title: 'Build the multi-stage react-web:1.0.0 image',
      intro:
        'Now execute `docker build -t react-web:1.0.0 .`. Watch BuildKit run Stage 1 (`builder`) to bundle Vite assets and then execute Stage 2 (`stage-1`) to copy `/app/dist` into `nginx:1.27-alpine`.',
      goal: 'Compile the React bundle inside Docker and tag the final Stage 2 image as `react-web:1.0.0`.',
      whyItMatters:
        'Running the build inside Stage 1 guarantees identical TypeScript and Vite output regardless of whether a developer uses Windows, macOS, or Linux.',
      prerequisites: 'All React app files, `nginx.conf`, and `Dockerfile` saved in `react-docker-lab/`.',
      whereToRun: 'Your local terminal inside `react-docker-lab/`.',
      language: 'bash',
      beforeYouStart: [
        'Confirm your terminal `pwd` is inside `react-docker-lab/`.',
      ],
      commandOrCode: 'docker build -t react-web:1.0.0 .',
      commandBreakdown: [
        { token: 'docker build', meaning: 'Executes both stages in the Dockerfile using BuildKit.' },
        { token: '-t react-web:1.0.0', meaning: 'Tags strictly the final Stage 2 output as `react-web:1.0.0`.' },
        { token: '.', meaning: 'Uses `react-docker-lab/` as the build context.' },
      ],
      commands: [
        {
          label: 'Build react-web:1.0.0 across both stages',
          command: 'docker build -t react-web:1.0.0 .',
          explanation: 'Installs npm packages, runs `vite build`, and exports the minimal Nginx stage.',
          expectedOutput: `[+] Building 14.2s (13/13) FINISHED
 => [internal] load build definition from Dockerfile
 => [internal] load .dockerignore
 => [builder 1/6] FROM docker.io/library/node:22-alpine
 => [stage-1 1/4] FROM docker.io/library/nginx:1.27-alpine
 => [builder 2/6] WORKDIR /app
 => [builder 3/6] COPY package*.json ./
 => [builder 4/6] RUN npm install
 => [builder 5/6] COPY . .
 => [builder 6/6] RUN npm run build
 => [stage-1 2/4] COPY nginx.conf /etc/nginx/conf.d/default.conf
 => [stage-1 3/4] COPY --from=builder /app/dist /usr/share/nginx/html
 => exporting to image
 => => naming to docker.io/library/react-web:1.0.0`,
          outputAnnotations: [
            { match: '[builder 6/6] RUN npm run build', note: 'Vite bundled `src/App.tsx` and React into minified static files inside `/app/dist`.' },
            { match: '[stage-1 3/4] COPY --from=builder', note: 'Copied ONLY `/app/dist` into `nginx:1.27-alpine`.' },
          ],
          variesNote: 'Build time varies by internet download speed for `node:22-alpine`, `nginx:1.27-alpine`, and npm packages.',
        },
      ],
      expectedOutput: `=> [builder 6/6] RUN npm run build
=> [stage-1 3/4] COPY --from=builder /app/dist /usr/share/nginx/html
=> naming to docker.io/library/react-web:1.0.0`,
      outputExplanation:
        'BuildKit ran Stage 1 (`builder`) and Stage 2 (`stage-1`) cleanly, exporting only Stage 2 as `react-web:1.0.0`.',
      whatThisDoes:
        'Executes Vite compilation inside an isolated Node 22 container and transfers the static build artifact directly into Nginx.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'BuildKit runs builder (Vite compile) and exports Stage 2 (Nginx + dist) as react-web:1.0.0.',
        highlightLabel: 'Built 1.0.0',
      },
      doneWhen: [
        '`docker build -t react-web:1.0.0 .` completes with `naming to docker.io/library/react-web:1.0.0`.',
      ],
      troubleshooting: [
        {
          symptom: 'ERROR: failed to calculate checksum: "/app/dist": not found',
          cause: 'Bundler output directory mismatch (`build/` in Create React App vs `dist/` in Vite).',
          fix: 'Verify `package.json` uses `vite build` (which writes `dist/`), or update `COPY --from=builder` to match your bundler.',
        },
      ],
      cleanup: 'docker rmi react-web:1.0.0',
      keyTakeaways: [
        'BuildKit can pull both `node:22-alpine` and `nginx:1.27-alpine` metadata concurrently.',
        'Stage 1 build failures stop immediately before Stage 2 runs.',
      ],
      nextStepHint: 'Compare `react-web:1.0.0` image size against a Node image using `docker images`.',
    },
    {
      id: 'p3-s5',
      title: 'Compare multi-stage image size against Node images',
      intro:
        'Let us measure the payoff of multi-stage builds. Run `docker images` to compare `react-web:1.0.0` (~48 MB) against `node:22-alpine` (~155 MB alone, or ~230+ MB once `node_modules` and Vite are installed in a single-stage build).',
      goal: 'Verify `react-web:1.0.0` exports around ~46 to 50 MB instead of ~230 MB.',
      whyItMatters:
        'Smaller images push and pull up to 5x faster in CI/CD, reduce container registry bills, and remove hundreds of unused OS and npm packages from your attack surface.',
      prerequisites: '`react-web:1.0.0` built in Step 04.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Make sure `react-web:1.0.0` finished building cleanly.',
      ],
      commandOrCode: 'docker images react-web:1.0.0 && docker images nginx:1.27-alpine && docker images node:22-alpine',
      commandBreakdown: [
        { token: 'docker images react-web:1.0.0', meaning: 'Shows the final multi-stage production image size.' },
        { token: 'docker images nginx:1.27-alpine', meaning: 'Shows the Nginx base size so you see your React bundle only added ~1 MB.' },
      ],
      commands: [
        {
          label: 'Compare react-web:1.0.0 size with base images',
          command: 'docker images react-web:1.0.0 && docker images nginx:1.27-alpine',
          windowsCommand: 'docker images react-web:1.0.0; docker images nginx:1.27-alpine',
          explanation: 'Prints the exact disk size of `react-web:1.0.0` alongside `nginx:1.27-alpine`.',
          expectedOutput: `REPOSITORY   TAG       IMAGE ID       CREATED          SIZE
react-web    1.0.0     4c81e2209a12   45 seconds ago   47.6MB
REPOSITORY   TAG         IMAGE ID       CREATED       SIZE
nginx        1.27-alpine 9d21a4b10c88   2 weeks ago   47.2MB`,
          outputAnnotations: [
            { match: '47.6MB', note: 'Roughly ~80% smaller than a ~230 MB single-stage Node + `node_modules` image.' },
            { match: '47.2MB', note: 'Your compiled React bundle (`dist/`) added only ~400 KB on top of `nginx:1.27-alpine`!' },
          ],
          variesNote: 'Exact MB values depend on architecture (`amd64` vs `arm64`) and Docker storage backend.',
        },
      ],
      expectedOutput: `react-web    1.0.0         47.6MB
nginx        1.27-alpine   47.2MB`,
      outputExplanation:
        'Because TypeScript, Vite, and `node_modules` stayed behind in Stage 1, `react-web:1.0.0` weighs under 50 MB total.',
      whatThisDoes:
        'Reads image metadata sizes from the local daemon image catalog.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Single-stage Node + Vite (~230 MB) drops to ~47.6 MB react-web:1.0.0 (Nginx + dist only).',
        highlightLabel: '~80% Smaller',
      },
      doneWhen: [
        '`docker images react-web:1.0.0` shows a compact size near ~46 to 52 MB.',
      ],
      troubleshooting: [
        {
          symptom: '`docker images node:22-alpine` returns empty if BuildKit kept it only in internal build cache',
          cause: 'Modern BuildKit caches intermediate stage layers internally without always tagging `node:22-alpine` in `docker images`.',
          fix: 'That is normal BuildKit behavior; compare `react-web:1.0.0` (~47 MB) against `my-node-api:1.0` (~165 MB+) or single-stage Node (~230 MB).',
        },
      ],
      cleanup: 'docker rmi react-web:1.0.0',
      keyTakeaways: [
        'Multi-stage builds typically cut frontend Docker images by 75% to 85%.',
        'Your React bundle is often smaller than 1 MB once minified and stripped of `node_modules`.',
      ],
      nextStepHint: 'Run `react-web:1.0.0` on host port `8081` and test live HTTP serving.',
    },
    {
      id: 'p3-s6',
      title: 'Run react-web on host port 8081',
      intro:
        'Now launch a detached container named `react-web` from `react-web:1.0.0` with host port `8081` mapped to Nginx port `80`.',
      goal: 'Start container `react-web` on `-p 8081:80` and verify `docker ps` and `docker logs`.',
      whyItMatters:
        'Publishing on `8081` keeps port `80` and `8080` free on your host while routing cleanly to Nginx port `80` inside the container.',
      prerequisites: '`react-web:1.0.0` built locally.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Verify host port `8081` is free.',
      ],
      commandOrCode: 'docker run -d --name react-web -p 8081:80 react-web:1.0.0',
      commandBreakdown: [
        { token: '-d --name react-web', meaning: 'Starts Nginx detached under container name `react-web`.' },
        { token: '-p 8081:80', meaning: 'Maps host port `8081` -> Nginx container port `80`.' },
      ],
      commands: [
        {
          label: 'Launch react-web container on port 8081',
          command: 'docker run -d --name react-web -p 8081:80 react-web:1.0.0',
          explanation: 'Starts the Nginx static runtime container in the background.',
          expectedOutput: 'e81a3094bc721234567890abcdef1234567890abcdef1234567890abcdef1234',
          variesNote: 'Container ID differs on every run.',
        },
        {
          label: 'Check container status and Nginx startup logs',
          command: 'docker ps --filter "name=react-web" && docker logs react-web',
          windowsCommand: 'docker ps --filter "name=react-web"; docker logs react-web',
          explanation: 'Verifies `react-web` is `Up` on `:8081` and Nginx workers started without syntax errors.',
          expectedOutput: `CONTAINER ID   IMAGE             COMMAND                  CREATED         STATUS         PORTS                  NAMES
e81a3094bc72   react-web:1.0.0   "/docker-entrypoint.…"   3 seconds ago   Up 2 seconds   0.0.0.0:8081->80/tcp   react-web
/docker-entrypoint.sh: Configuration complete; ready for start up`,
          outputAnnotations: [
            { match: '0.0.0.0:8081->80/tcp', note: 'Host port 8081 forwards into Nginx port 80.' },
            { match: 'ready for start up', note: 'Confirms `nginx.conf` passed syntax validation.' },
          ],
        },
      ],
      expectedOutput: `e81a3094bc72   react-web:1.0.0   Up 2 seconds   0.0.0.0:8081->80/tcp   react-web
Configuration complete; ready for start up`,
      outputExplanation:
        'Nginx booted cleanly with your SPA configuration and is listening on `http://localhost:8081`.',
      whatThisDoes:
        'Starts `nginx -g "daemon off;"` inside `react-web` serving `/usr/share/nginx/html` with host port `8081` mapped to `80`.',
      verifyCommand: 'docker ps --filter "name=react-web"',
      verifyOutput: `e81a3094bc72   react-web:1.0.0   Up 2 seconds   0.0.0.0:8081->80/tcp   react-web`,
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host :8081 forwards into react-web :80 serving static dist/ via Nginx.',
        highlightLabel: 'Serving :8081',
      },
      doneWhen: [
        '`docker ps` shows `react-web` `Up` with `0.0.0.0:8081->80/tcp`.',
      ],
      troubleshooting: [
        {
          symptom: 'Bind for 0.0.0.0:8081 failed: port is already allocated',
          cause: 'Port 8081 is in use by another process.',
          fix: 'Choose an open host port like `-p 8085:80` and update curl URLs accordingly.',
        },
      ],
      cleanup: 'docker rm -f react-web',
      keyTakeaways: [
        'Static Nginx containers boot in fractions of a second.',
        'Checking `docker logs` immediately catches any `nginx.conf` typo.',
      ],
      nextStepHint: 'Test both root `/` and deep SPA route `/projects` using `curl -i` / `curl.exe -i`.',
    },
    {
      id: 'p3-s7',
      title: 'Test root / and deep client route /projects',
      intro:
        'Now verify that our `nginx.conf` `try_files` rule actually works. Requesting both `/` and `/projects` directly from `curl` simulates a user opening or refreshing a deep client route in a new browser tab.',
      goal: 'Confirm both `http://localhost:8081/` and `http://localhost:8081/projects` return `HTTP/1.1 200 OK` with `index.html`.',
      whyItMatters:
        'Testing only `/` hides broken SPA routing until users refresh `/projects` or share a deep link and hit an unexpected Nginx 404.',
      prerequisites: 'Container `react-web` running on port 8081.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm `react-web` is `Up` in `docker ps`.',
      ],
      commandOrCode: 'curl -i http://localhost:8081/ && curl -i http://localhost:8081/projects',
      commandBreakdown: [
        { token: 'curl -i http://localhost:8081/', meaning: 'Fetches root `/` headers and compiled HTML.' },
        { token: 'curl -i http://localhost:8081/projects', meaning: 'Tests a deep client-side route where no literal `/projects` file exists on disk.' },
      ],
      commands: [
        {
          label: 'Test root / endpoint',
          command: 'curl -i http://localhost:8081/',
          windowsCommand: 'curl.exe -i http://localhost:8081/',
          explanation: 'Verifies Nginx serves compiled `index.html` at `/` with `200 OK`.',
          expectedOutput: `HTTP/1.1 200 OK
Server: nginx/1.27.4
Content-Type: text/html
Content-Length: 392

<!doctype html>
<html lang="en">
  <head>
    <title>React DockerLearn SPA</title>
    <script type="module" crossorigin src="/assets/index-B8xK2pQ1.js"></script>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`,
          outputAnnotations: [
            { match: 'HTTP/1.1 200 OK', note: 'Root URL served directly from `/usr/share/nginx/html/index.html`.' },
            { match: '/assets/index-', note: 'Compiled, content-hashed Vite JS bundle generated during Stage 1.' },
          ],
          variesNote: 'Bundle hash in `/assets/index-*.js` and `Content-Length` vary per Vite build.',
        },
        {
          label: 'Test deep SPA route /projects (try_files fallback)',
          command: 'curl -i http://localhost:8081/projects',
          windowsCommand: 'curl.exe -i http://localhost:8081/projects',
          explanation: 'Proves `try_files $uri $uri/ /index.html;` returns `200 OK` and `index.html` instead of `404 Not Found`.',
          expectedOutput: `HTTP/1.1 200 OK
Server: nginx/1.27.4
Content-Type: text/html
Content-Length: 392

<!doctype html>
<html lang="en">
  <head>
    <title>React DockerLearn SPA</title>
    ...`,
          outputAnnotations: [
            { match: 'HTTP/1.1 200 OK', note: 'Without `nginx.conf`, `/projects` would have returned `404 Not Found`.' },
          ],
        },
      ],
      expectedOutput: `GET /          -> HTTP/1.1 200 OK (React DockerLearn SPA)
GET /projects  -> HTTP/1.1 200 OK (React DockerLearn SPA)`,
      outputExplanation:
        'Both `/` and `/projects` return HTTP `200 OK` and deliver `index.html`. Opening `http://localhost:8081/projects` in your browser renders `Current client route: /projects`.',
      whatThisDoes:
        'Exercises Nginx `try_files`: `$uri` misses `/projects`, `$uri/` misses `/projects/`, and Nginx internally serves `/index.html` with status 200.',
      verifyCommand: 'curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8081/projects',
      verifyOutput: '200',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'curl /projects -> Host :8081 -> Nginx try_files -> /index.html (200 OK).',
        highlightLabel: '/projects -> 200 OK',
      },
      doneWhen: [
        'Both `http://localhost:8081/` and `http://localhost:8081/projects` return `HTTP/1.1 200 OK`.',
        'Opening `http://localhost:8081/projects` in a browser renders `Current client route: /projects`.',
      ],
      troubleshooting: [
        {
          symptom: '`/projects` returns `404 Not Found`',
          cause: '`nginx.conf` was not copied over `/etc/nginx/conf.d/default.conf` in Stage 2.',
          fix: 'Verify `COPY nginx.conf /etc/nginx/conf.d/default.conf` in `Dockerfile` and rebuild.',
        },
      ],
      cleanup: 'docker rm -f react-web',
      keyTakeaways: [
        'Always verify deep SPA routes explicitly in addition to `/`.',
        'Nginx `try_files` makes client-side refreshes seamless in production.',
      ],
      nextStepHint: 'Audit running processes inside `react-web` with `docker top` to confirm zero Node runtime processes.',
    },
    {
      id: 'p3-s8',
      title: 'Verify docker top shows only Nginx processes',
      intro:
        'Let us audit the actual OS processes running inside `react-web` using `docker top`. If our two-stage build worked properly, only `nginx` master and worker processes will appear, with zero `node` or `vite` processes.',
      goal: 'Inspect live processes inside `react-web` with `docker top` and verify zero Node processes exist.',
      whyItMatters:
        '`docker top` lets you prove at runtime that no heavy dev server or build watcher leaked into production.',
      prerequisites: 'Container `react-web` running on port 8081.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm `react-web` is still running.',
      ],
      commandOrCode: 'docker top react-web && docker exec react-web sh -c "which node || echo no-node-installed"',
      commandBreakdown: [
        { token: 'docker top react-web', meaning: 'Displays processes running inside container `react-web` from the host kernel view.' },
        { token: 'which node || echo ...', meaning: 'Confirms the `node` binary does not even exist inside the container image.' },
      ],
      commands: [
        {
          label: 'Inspect live processes inside react-web',
          command: 'docker top react-web',
          explanation: 'Lists UID, PID, PPID, and CMD for every process running inside `react-web`.',
          expectedOutput: `UID                 PID                 PPID                C                   STIME               TTY                 TIME                CMD
root                4812                4790                0                   10:30               ?                   00:00:00            nginx: master process nginx -g daemon off;
nginx               4856                4812                0                   10:30               ?                   00:00:00            nginx: worker process`,
          outputAnnotations: [
            { match: 'nginx: master process', note: 'PID 1 foreground Nginx controller reading `nginx.conf`.' },
            { match: 'nginx: worker process', note: 'Unprivileged `nginx` worker serving static assets with minimal RAM (~5 to 10 MB).' },
          ],
          variesNote: 'Host `PID`, `PPID`, and `STIME` values vary; multi-core hosts may spawn more than one worker process.',
        },
        {
          label: 'Confirm Node binary is absent from the container',
          command: 'docker exec react-web sh -c "which node || echo no-node-installed"',
          explanation: 'Searches `$PATH` inside `react-web` for `node` to confirm Stage 1 tooling was completely discarded.',
          expectedOutput: 'no-node-installed',
          outputAnnotations: [
            { match: 'no-node-installed', note: 'Proves zero Node runtime exists inside the production image.' },
          ],
        },
      ],
      expectedOutput: `nginx: master process nginx -g daemon off;
nginx: worker process
no-node-installed`,
      outputExplanation:
        'Only Nginx master and worker processes execute inside `react-web`, and `node` is nowhere on disk.',
      whatThisDoes:
        'Queries running processes inside `react-web` namespaces via Docker Engine and verifies binary absence via `sh`.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Container react-web runs strictly nginx master + worker PIDs with zero Node runtime.',
        highlightLabel: 'Nginx Only (0 Node)',
      },
      doneWhen: [
        '`docker top react-web` lists only `nginx: master process` and `nginx: worker process`.',
        '`which node` confirms `no-node-installed`.',
      ],
      troubleshooting: [
        {
          symptom: 'Error response from daemon: Container react-web is not running',
          cause: 'Container was stopped or removed earlier.',
          fix: 'Start `react-web` again (`docker run -d --name react-web -p 8081:80 react-web:1.0.0`) before running `docker top`.',
        },
      ],
      cleanup: 'docker rm -f react-web',
      keyTakeaways: [
        'Use `docker top <container>` to verify runtime process hygiene.',
        'Nginx serves static React bundles using a fraction of the RAM a Vite or Node server uses.',
      ],
      nextStepHint: 'Stop and remove `react-web` and clean up the `react-web:1.0.0` tag.',
      checkpoint: {
        question: 'Why serve compiled React files with Nginx instead of running `npm run dev` inside Docker?',
        options: [
          'Nginx serves pre-minified static files with tiny RAM footprint and zero Node/Vite dev-server overhead.',
          'React refuses to run on port 80 under Node.',
          'Vite cannot bundle TypeScript unless Nginx is installed.',
        ],
        correctIndex: 0,
        explanation: 'Vite dev servers ship unbundled modules and file watchers built for local editing, whereas Nginx serves fast production bundles safely.',
      },
    },
    {
      id: 'p3-s9',
      title: 'Clean up container and image cleanly',
      intro:
        'Finish the React multi-stage lab by stopping and removing `react-web`, deleting `react-web:1.0.0`, and confirming port `8081` is free.',
      goal: 'Stop and remove `react-web`, delete `react-web:1.0.0`, and verify with `docker ps -a` and `docker images`.',
      whyItMatters:
        'Cleaning up frees port 8081 and keeps your Docker image list tidy while preserving your `react-docker-lab/` project files.',
      prerequisites: 'Container `react-web` running on port 8081.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Close any open browser tab on `http://localhost:8081` if desired.',
      ],
      commandOrCode: 'docker stop react-web && docker rm react-web && docker rmi react-web:1.0.0',
      commandBreakdown: [
        { token: 'docker stop react-web', meaning: 'Gracefully halts Nginx inside `react-web`.' },
        { token: 'docker rm react-web', meaning: 'Deletes the container and frees host port 8081.' },
        { token: 'docker rmi react-web:1.0.0', meaning: 'Removes the `react-web:1.0.0` tag from local image storage.' },
      ],
      commands: [
        {
          label: 'Stop and remove react-web plus image react-web:1.0.0',
          command: 'docker stop react-web && docker rm react-web && docker rmi react-web:1.0.0',
          windowsCommand: 'docker stop react-web; docker rm react-web; docker rmi react-web:1.0.0',
          explanation: 'Tears down the running SPA container and removes the tagged image cleanly.',
          expectedOutput: `react-web
react-web
Untagged: react-web:1.0.0
Deleted: sha256:4c81e2209a12...`,
          variesNote: 'Deleted SHA-256 digest varies per build.',
        },
        {
          label: 'Verify clean state',
          command: 'docker ps -a --filter "name=react-web" && docker images react-web',
          windowsCommand: 'docker ps -a --filter "name=react-web"; docker images react-web',
          explanation: 'Confirms zero `react-web` containers or tags remain.',
          expectedOutput: `CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
REPOSITORY   TAG       IMAGE ID   CREATED   SIZE`,
        },
      ],
      expectedOutput: `(0 react-web containers and 0 react-web images remaining)`,
      outputExplanation:
        'Port 8081 is free and `react-web` resources are removed, while your source files, `nginx.conf`, and 2-stage `Dockerfile` remain safely in `react-docker-lab/`.',
      whatThisDoes:
        'Stops Nginx, removes the container and port binding, and untags `react-web:1.0.0`.',
      verifyCommand: 'docker ps -a --filter "name=react-web"',
      verifyOutput: 'CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'react-web container and image removed; React workspace and 2-stage Dockerfile stay on disk.',
        highlightLabel: 'Clean Teardown',
      },
      doneWhen: [
        '`docker ps -a --filter "name=react-web"` returns zero rows.',
        '`docker images react-web` returns zero rows.',
      ],
      troubleshooting: [
        {
          symptom: 'conflict: unable to remove repository reference "react-web:1.0.0"',
          cause: 'Container `react-web` is still running or stopped without `docker rm`.',
          fix: 'Run `docker rm -f react-web` before `docker rmi react-web:1.0.0`.',
        },
      ],
      keyTakeaways: [
        'Always delete containers before removing the image tags they use.',
        'Your 2-stage `Dockerfile` and `nginx.conf` stay ready for one-command rebuilds anytime.',
      ],
    },
  ],
};
