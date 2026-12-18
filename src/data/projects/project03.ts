import type { GuidedProject } from './types';

export const PROJECT_03: GuidedProject = {
  id: 'lab-03',
  slug: 'react',
  number: '03',
  title: 'Dockerizing a React application',
  level: 'Intermediate',
  summary:
    'Compile a Vite/React TypeScript bundle in Stage 1 and ship purely static HTML/JS/CSS assets inside a ~46 MB Nginx container with proper client-side SPA routing.',
  estimatedMinutes: 16,
  learningObjectives: [
    'Prevent Vite dev-server memory bloat in production by serving static assets with Nginx.',
    'Configure SPA `try_files` fallback routing so refreshing sub-routes never returns 404.',
    'Use `AS builder` and `COPY --from=builder` to eliminate ~80% of Node build tooling.',
  ],
  prerequisites: ['Project 02: Dockerizing a Node.js application'],
  relatedDoc: '/docs/docker-images/multi-stage-build-architecture',
  finalConcepts: [
    'SPA fallback routing via nginx.conf try_files',
    'Two-stage Dockerfile (AS builder -> runtime)',
    'Eliminating Node & Vite compilers from shipped images (~230 MB -> ~46.8 MB)',
    'Process verification with docker top (zero Node runtime)',
  ],
  steps: [
    {
      id: 'p3-s1',
      title: 'Configure Nginx for SPA client-side routing',
      intro:
        'React single-page apps handle URLs like `/dashboard` or `/projects` inside browser JavaScript. By default, Nginx looks for a literal `/dashboard` file on disk and returns HTTP 404.',
      goal: 'Create `nginx.conf` using `try_files` so any non-file route falls back cleanly to `/index.html`.',
      whyItMatters:
        'Without this 3-line fallback, users hitting browser refresh on deep URLs see broken 404 error pages in production.',
      prerequisites: 'React Vite repository with `.dockerignore` excluding `node_modules` and `dist`.',
      whereToRun: 'Save as `nginx.conf` in your React project root directory.',
      language: 'nginx',
      filename: 'nginx.conf',
      commandOrCode: `server {
  listen 80;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}`,
      commandBreakdown: [
        { token: 'listen 80;', meaning: 'Listens for HTTP requests inside the Nginx container on port 80.' },
        { token: 'root /usr/share/nginx/html;', meaning: 'Points Nginx to where compiled Vite static assets live.' },
        { token: 'try_files $uri $uri/ /index.html;', meaning: 'Serves real files (`app.js`) if present, else returns `/index.html` so React Router handles the URL.' },
      ],
      expectedOutput: '(Saved SPA routing config in nginx.conf)',
      outputExplanation:
        'Static JS/CSS files match `$uri` directly, while routes like `/settings` return `index.html` cleanly.',
      whatThisDoes:
        'Overrides Nginx’s default static site block so client-side routing works across deep links and page reloads.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Nginx resolves real static bundles directly and delegates unknown routes to `/index.html`.',
      },
      commonError: {
        symptom: 'Refreshing `/dashboard` or `/projects` returns Nginx `404 Not Found`',
        fix: 'Verify this `nginx.conf` is copied over `/etc/nginx/conf.d/default.conf` in Stage 2.',
      },
      keyTakeaways: [
        'SPAs need `try_files $uri $uri/ /index.html;` in Nginx.',
        'Keep dev servers (`vite dev`) for editing; serve compiled static bundles with Nginx in production.',
      ],
      nextStepHint: 'Write a 2-stage Dockerfile that compiles React in Stage 1 and copies only `dist/` into Nginx.',
    },
    {
      id: 'p3-s2',
      title: 'Write a 2-stage Dockerfile (Node builder -> Nginx)',
      intro:
        'Browsers run compiled HTML, CSS, and JavaScript, not Node or Vite. A multi-stage Dockerfile lets us compile in Node Stage 1, then throw away Node entirely for Stage 2.',
      goal: 'Author a multi-stage `Dockerfile` using `AS builder` and `COPY --from=builder`.',
      whyItMatters:
        'Shipping a single Node image in production keeps ~180 MB of unneeded TypeScript compilers, npm caches, and attack surface.',
      prerequisites: '`nginx.conf` saved in your project folder.',
      whereToRun: 'Save as `Dockerfile` in your React project root directory.',
      language: 'dockerfile',
      filename: 'Dockerfile',
      commandOrCode: `# Stage 1: Build static React assets (~230 MB intermediate)
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Minimal static runtime (~46 MB final)
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`,
      commandBreakdown: [
        { token: 'FROM node:20-alpine AS builder', meaning: 'Starts Stage 1 and labels it `builder` so Stage 2 can reference it.' },
        { token: 'RUN npm run build', meaning: 'Compiles JSX/TypeScript into static production assets inside `/app/dist`.' },
        { token: 'FROM nginx:1.27-alpine', meaning: 'Resets the filesystem cleanly onto a minimal Nginx image.' },
        { token: 'COPY --from=builder /app/dist ...', meaning: 'Copies ONLY the compiled output out of Stage 1, discarding Node and `node_modules`.' },
        { token: 'daemon off;', meaning: 'Keeps Nginx attached as PID 1 foreground process so the container stays alive.' },
      ],
      expectedOutput: '(Saved 2-stage production Dockerfile)',
      outputExplanation:
        'Each `FROM` line begins a brand-new stage. Nothing from `builder` survives into the final image except `/app/dist`.',
      whatThisDoes:
        'Separates build-time compilers (`node_modules`, Vite, TypeScript) completely from runtime serving (Nginx static web server).',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Only compiled `/app/dist` transfers across stages; Node SDK stays behind in Stage 1.',
        highlightLabel: 'COPY --from=builder',
      },
      commonError: {
        symptom: 'Nginx starts cleanly then immediately exits with status 0',
        fix: 'Keep `CMD ["nginx", "-g", "daemon off;"]` so Nginx does not fork into a background daemon and let PID 1 exit.',
      },
      keyTakeaways: [
        'Each `FROM` starts a clean stage; `COPY --from=<stage>` extracts only needed outputs.',
        'Nginx inside Docker requires `daemon off;` to remain PID 1.',
      ],
      nextStepHint: 'Build `react-web:1.0.0` and compare its ~46.8 MB footprint against ~230 MB single-stage Node builds.',
      checkpoint: {
        question: 'Does the final `react-web` image contain `node`, `npm`, or TypeScript source files?',
        options: [
          'No. Stage 2 starts fresh from `nginx:alpine` and receives only compiled static assets from `/app/dist`.',
          'Yes, multi-stage builds include all stages inside the final image.',
          'Only if you omit EXPOSE 80.',
        ],
        correctIndex: 0,
        explanation: 'Only the final stage enters the exported OCI image.',
      },
    },
    {
      id: 'p3-s3',
      title: 'Build the image and verify size savings',
      intro:
        'Run the multi-stage build and inspect `docker images` to confirm how tiny the final production image is compared to shipping Node.',
      goal: 'Build `react-web:1.0.0` cleanly and check its exported disk footprint.',
      whyItMatters:
        'Smaller images pull faster across CI runners and cloud autoscalers and carry far fewer OS vulnerabilities.',
      prerequisites: '`nginx.conf` and 2-stage `Dockerfile` saved locally.',
      whereToRun: 'Your local terminal in the React project root directory.',
      language: 'bash',
      commandOrCode: 'docker build -t react-web:1.0.0 . && docker images react-web:1.0.0',
      commandBreakdown: [
        { token: 'docker build -t react-web:1.0.0 .', meaning: 'Executes both stages and tags strictly Stage 2 as `react-web:1.0.0`.' },
        { token: 'docker images react-web:1.0.0', meaning: 'Prints the compressed/unpacked image size stored locally.' },
      ],
      expectedOutput: `REPOSITORY   TAG     IMAGE ID       SIZE
react-web    1.0.0   4c81e2209a12   46.8MB`,
      outputExplanation:
        'Instead of ~230 MB holding Node and `node_modules`, `SIZE` drops to ~46.8 MB (~80% reduction). Exact MB varies slightly by bundle assets.',
      whatThisDoes:
        'BuildKit runs `builder` steps, exports Stage 2 containing Alpine + Nginx + your minified bundle, and discards Stage 1 layers from the final tagged image.',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Image shrinks from ~230 MB Node tooling down to ~46.8 MB static Nginx.',
        highlightLabel: '~80% smaller',
      },
      commonError: {
        symptom: 'Build fails at `COPY --from=builder /app/dist`: `not found`',
        fix: 'Check your bundler output directory (`build/` in Create React App vs `dist/` in Vite) and update `COPY --from=builder` to match.',
      },
      keyTakeaways: [
        'Multi-stage React images cut image bloat by ~80% effortlessly.',
        'Matching `dist/` vs `build/` directory names prevents copy errors.',
      ],
      nextStepHint: 'Launch `react-web:1.0.0` and confirm only Nginx runs inside the container.',
    },
    {
      id: 'p3-s4',
      title: 'Run the SPA container and verify zero Node processes',
      intro:
        'Start the production container on host port 8081 and inspect live processes inside using `docker top` to prove Node is completely absent at runtime.',
      goal: 'Launch `react-web` on port 8081, verify HTTP 200 response, and inspect running container processes.',
      whyItMatters:
        '`docker top` lets you audit exactly which OS processes execute inside any running container.',
      prerequisites: '`react-web:1.0.0` built cleanly.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name react-web -p 8081:80 react-web:1.0.0 && curl -I http://localhost:8081 && docker top react-web',
      commandBreakdown: [
        { token: '-p 8081:80', meaning: 'Maps host port 8081 -> Nginx port 80 inside the container.' },
        { token: 'curl -I http://localhost:8081', meaning: 'Confirms HTTP 200 OK headers return cleanly.' },
        { token: 'docker top react-web', meaning: 'Lists processes currently executing inside container `react-web`.' },
      ],
      expectedOutput: `HTTP/1.1 200 OK
UID   PID    CMD
root  1024   nginx: master process nginx -g daemon off;
nginx 1045   nginx: worker process`,
      outputExplanation:
        'Only Nginx master and worker processes appear under `CMD` (PIDs vary on your host). Zero `node` or `vite` processes exist.',
      whatThisDoes:
        'Serves compiled static assets with Nginx worker processes while completely decoupling runtime execution from Node.',
      verifyCommand: 'docker rm -f react-web',
      verifyOutput: 'react-web (cleaned up port 8081)',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Browser -> Host :8081 -> Nginx static container with zero Node runtime.',
        highlightLabel: 'Nginx Only (:8081)',
      },
      keyTakeaways: [
        'Nginx handles concurrent static asset downloads with minimal RAM (~5–10 MB).',
        'Use `docker top <container>` to verify runtime process hygiene.',
      ],
      checkpoint: {
        question: 'Why serve React via compiled Nginx files instead of `npm run dev` inside Docker?',
        options: [
          'Nginx serves pre-minified static bundles with tiny RAM footprint and zero Node dev-server overhead.',
          'React fails to compile TypeScript inside Nginx unless using dev mode.',
          '`npm run dev` cannot bind port 80.',
        ],
        correctIndex: 0,
        explanation: 'Vite dev servers ship unbundled modules and file watchers meant for local editing, whereas Nginx serves fast production bundles safely.',
      },
    },
  ],
};
