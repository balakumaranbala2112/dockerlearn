import type { GuidedProject } from './types';

export const PROJECT_03: GuidedProject = {
  id: 'lab-03',
  slug: 'react',
  number: '03',
  title: 'Dockerizing a React application',
  level: 'Intermediate',
  summary:
    'Compile a Vite/React TypeScript app inside a multi-stage Dockerfile and ship only static HTML/JS/CSS assets inside a tiny Nginx production container (~46 MB).',
  estimatedMinutes: 15,
  learningObjectives: [
    'Prevent Vite dev-server overhead in production by serving static assets with Nginx.',
    'Configure SPA `try_files` fallback routing so client-side deep links never 404.',
    'Use `AS builder` + `COPY --from=builder` to drop ~80% of unnecessary Node build tooling.',
  ],
  prerequisites: ['Project 02: Dockerizing a Node.js application'],
  relatedDoc: '/docs/docker-images/multi-stage-build-architecture',
  finalConcepts: [
    'Client-side SPA fallback routing in nginx.conf (try_files)',
    'Multi-stage AS builder -> COPY --from=builder isolation',
    'Image footprint reduction (~230 MB Node -> ~46.8 MB Nginx)',
    'Production verification with docker top (zero Node runtime)',
  ],
  steps: [
    {
      id: 'p3-s1',
      title: 'Configure Nginx for SPA client-side routing',
      goal: 'Create nginx.conf so refreshing routes like /dashboard serves index.html cleanly.',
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
      whatThisDoes:
        'Without `try_files ... /index.html`, refreshing `/projects` makes Nginx search for a literal `/projects` file on disk and return `404`. This config falls back to React Router `index.html` cleanly.',
      expectedOutput: '(Saved SPA routing config in nginx.conf)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Nginx checks static assets first (`$uri`), then falls back to `index.html` for React Router routes.',
        treeLines: [
          'GET /assets/app.js  -> serves compiled JS file directly',
          'GET /projects       -> no literal file -> returns /index.html cleanly',
        ],
      },
      commonError: {
        symptom: 'Direct page refreshes on `/dashboard` return Nginx 404 Not Found.',
        fix: 'Copy this custom `nginx.conf` to `/etc/nginx/conf.d/default.conf` inside Stage 2.',
      },
    },
    {
      id: 'p3-s2',
      title: 'Write a 2-stage Dockerfile (Node builder -> Nginx)',
      goal: 'Compile the Vite bundle in Stage 1 (`AS builder`), then copy ONLY /app/dist into lean nginx:alpine.',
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
      whatThisDoes:
        'Uses two `FROM` stages in one file. Stage 1 runs Vite/TypeScript (`npm run build`), emitting `/app/dist`. Stage 2 starts clean from `nginx:1.27-alpine` and extracts ONLY `/app/dist` plus `nginx.conf`, leaving Node and `node_modules` behind.',
      expectedOutput: '(Saved 2-stage production Dockerfile)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Only compiled `/app/dist` crosses from Stage 1 into Stage 2; Vite & Node are discarded.',
        highlightLabel: 'COPY --from=builder',
      },
      checkpoint: {
        question: 'Does the final `react-web` image contain `node`, `npm`, or TypeScript source files?',
        options: [
          'No. Stage 2 starts fresh from `nginx:alpine` and receives only compiled static assets from `/app/dist`.',
          'Yes, multi-stage builds include all stages inside the final image.',
          'Only if you omit EXPOSE 80.',
        ],
        correctIndex: 0,
        explanation: 'Every `FROM` resets the runtime filesystem; only artifacts copied with `COPY --from=` enter the shipped image.',
      },
    },
    {
      id: 'p3-s3',
      title: 'Build and compare image footprint',
      goal: 'Run docker build and verify the shipped image weighs ~46 MB instead of ~230 MB.',
      language: 'bash',
      commandOrCode: 'docker build -t react-web:1.0.0 . && docker images react-web:1.0.0',
      whatThisDoes:
        'Executes both stages cleanly inside BuildKit and exports ONLY Stage 2 as `react-web:1.0.0`. Checking `docker images` proves an ~80% reduction compared to a single-stage Node runtime.',
      expectedOutput: `REPOSITORY   TAG     SIZE
react-web    1.0.0   46.8MB`,
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Image footprint drops from ~230 MB (Node SDK) down to ~46.8 MB static Nginx.',
        highlightLabel: '~80% smaller',
      },
    },
    {
      id: 'p3-s4',
      title: 'Run the SPA container & verify zero Node processes',
      goal: 'Start react-web on host port 8081 and confirm Nginx serves traffic without Node running.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name react-web -p 8081:80 react-web:1.0.0 && curl -I http://localhost:8081 && docker top react-web',
      whatThisDoes:
        'Launches your production React container and inspects live container processes with `docker top`, verifying zero Node dev-server processes exist inside production.',
      expectedOutput: `HTTP/1.1 200 OK
PID   COMMAND
1024  nginx: master process nginx -g daemon off;`,
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Browser -> Host :8081 -> Nginx static files inside `react-web` container.',
        highlightLabel: 'Nginx Only (:8081)',
      },
      checkpoint: {
        question: 'Why serve React via compiled Nginx files instead of `npm run dev` inside Docker?',
        options: [
          'Nginx serves pre-minified gzipped static bundles with tiny RAM footprint and zero Node runtime overhead.',
          'React fails to compile TypeScript inside Nginx unless using dev mode.',
          '`npm run dev` cannot bind port 80.',
        ],
        correctIndex: 0,
        explanation: 'Vite dev servers ship unbundled files and file watchers meant for editing, whereas Nginx serves immutable production assets safely.',
      },
    },
  ],
};
