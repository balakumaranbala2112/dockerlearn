import type { GuidedProject } from './types';

export const PROJECT_03: GuidedProject = {
  id: 'lab-03',
  number: '03',
  title: 'Dockerizing a React application',
  level: 'Beginner',
  summary:
    'Compile Vite/React JSX bundles inside a temporary Node builder stage and copy only static HTML/JS/CSS into a lean Nginx server with SPA fallback routing.',
  estimatedMinutes: 20,
  prerequisites: ['Project 02: Dockerizing Node.js'],
  relatedDoc: '/docs/docker-images/multi-stage-build-architecture',
  steps: [
    {
      id: 'p3-s1',
      title: 'Understand why Vite dev server should not ship to production',
      goal: 'Compare running Vite dev tools in Node against serving pre-built static files via Nginx.',
      language: 'text',
      filename: 'architecture comparison',
      commandOrCode: 'Dev mode:  Browser -> Vite dev server + Node + all devDependencies (~450 MB)\nProd SPA:  Browser -> Nginx static server -> dist/ HTML/CSS/JS (~44 MB)',
      whatThisDoes:
        'Clarifies why production React apps compile once into plain browser HTML/CSS/JS inside `dist/` and discard Node completely at runtime.',
      expectedOutput: '(static SPA model chosen cleanly)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Build tools stay in Stage 1; tiny Nginx runtime serves only compiled dist/ files in Stage 2.',
        highlightLabel: '450 MB -> 44 MB',
      },
      commonError: {
        symptom: 'Shipping `CMD ["npm", "run", "dev", "--", "--host"]` in production.',
        fix: 'Compile static assets with `npm run build` and serve them through Nginx.',
      },
      checkpoint: {
        question: 'Why does a built React SPA container not need Node.js installed at runtime?',
        options: [
          'Browsers execute compiled HTML/CSS/JS files directly; Nginx only transfers those static files.',
          'React automatically turns into C code inside Docker.',
          'Nginx ships a hidden Node runtime inside.',
        ],
        correctIndex: 0,
        explanation: 'Vite compiles TypeScript/JSX into static browser assets during build time.',
      },
    },
    {
      id: 'p3-s2',
      title: 'Add .dockerignore for your React project',
      goal: 'Exclude local node_modules, dist, and editor caches before starting the build.',
      language: 'text',
      filename: '.dockerignore',
      commandOrCode: 'node_modules\ndist\n.git\n.env.local',
      whatThisDoes:
        'Prevents stale laptop `dist/` bundles or heavy `node_modules/` folders from slipping into the build context.',
      expectedOutput: '(clean .dockerignore created)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Source files stay tiny so BuildKit always compiles a fresh `dist/` inside Linux.',
        treeLines: ['Excluded:', '  ✗ node_modules/', '  ✗ dist/ (rebuilt cleanly inside container)', '  ✗ .git/'],
      },
      commonError: {
        symptom: 'Skipping `dist` in `.dockerignore` and accidentally copying outdated laptop builds.',
        fix: 'Ignore `dist` so `RUN npm run build` inside Docker always owns the build output.',
      },
      checkpoint: {
        question: 'Why put `dist` inside `.dockerignore`?',
        options: [
          'So stale laptop build artifacts never override or slow down fresh container builds.',
          'Because Nginx forbids folders named dist.',
          'To delete your source code after build.',
        ],
        correctIndex: 0,
        explanation: 'Ignoring local `dist` guarantees clean reproducible builds inside Stage 1.',
      },
    },
    {
      id: 'p3-s3',
      title: 'Create Nginx SPA fallback configuration',
      goal: 'Write a compact nginx.conf so refreshing deep React Router URLs like /dashboard works cleanly.',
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
        'Tells Nginx to serve matching files when they exist (`$uri`) and fall back to `/index.html` for client-side React Router routes.',
      expectedOutput: '(nginx.conf ready to copy into runtime stage)',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Without try_files, refreshing /projects returns 404 from Nginx!',
        treeLines: ['GET /projects  -> try_files fails /projects -> returns /index.html -> React Router renders page'],
      },
      commonError: {
        symptom: 'Homepage works, but pressing F5 refresh on `/settings` returns `404 Not Found nginx`.',
        fix: 'Include `try_files $uri $uri/ /index.html;` inside `location /`.',
      },
      checkpoint: {
        question: 'What happens if a React SPA uses default Nginx config without `try_files ... /index.html`?',
        options: [
          'Clicking links inside the app works, but refreshing a deep URL returns HTTP 404.',
          'CSS files fail to load on the homepage.',
          'Nginx refuses to bind port 80.',
        ],
        correctIndex: 0,
        explanation: 'Client routes like `/projects` only exist inside JavaScript memory, so Nginx must return `index.html`.',
      },
    },
    {
      id: 'p3-s4',
      title: 'Start Stage 1: Named builder stage',
      goal: 'Define FROM node:22-alpine AS builder to compile TypeScript and bundle static assets.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 1 top)',
      commandOrCode: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci`,
      whatThisDoes:
        'Creates a temporary named build stage (`AS builder`) and caches `npm ci` (including devDependencies like Vite/TypeScript needed only at compile time).',
      expectedOutput: '(Stage 1 dependency layer configured)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Stage 1 installs Vite + TypeScript temporarily without bloating the final image.',
        highlightLabel: 'AS builder',
      },
      commonError: {
        symptom: 'Passing `--omit=dev` in Stage 1 when Vite or TypeScript lives in `devDependencies`.',
        fix: 'Keep full `npm ci` in `builder` so `vite build` succeeds; Stage 2 discards Stage 1 completely.',
      },
      checkpoint: {
        question: 'Why is `npm ci` (including devDependencies) required in the `builder` stage for Vite?',
        options: [
          'Because build tools like `vite` and `typescript` are installed under `devDependencies` and needed for `npm run build`.',
          'Because Nginx requires Vite at runtime.',
          'Because `npm ci` shrinks JavaScript bundles by itself.',
        ],
        correctIndex: 0,
        explanation: 'Compilations need devDependencies in Stage 1; Stage 2 ignores `node_modules` completely.',
      },
    },
    {
      id: 'p3-s5',
      title: 'Compile the React bundle into /app/dist',
      goal: 'Copy source code and run npm run build cleanly inside Stage 1.',
      language: 'dockerfile',
      filename: 'Dockerfile (Stage 1 compile)',
      commandOrCode: `COPY . .
RUN npm run build`,
      whatThisDoes:
        'Copies your React components into `/app` and runs Vite production bundling, outputting optimized minified files inside `/app/dist`.',
      expectedOutput: 'vite v8.4.3 building client environment...\ndist/index.html 1.8 kB\ndist/assets/index.js 194 kB',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Stage 1 now holds `/app/dist` ready for Stage 2 extraction.',
        treeLines: ['builder:/app/dist/', '  ├── index.html', '  └── assets/index-*.js + *.css'],
      },
      commonError: {
        symptom: 'Vite build succeeds locally on macOS/Windows (`Import.js` vs `import.js`) but fails on Linux Docker.',
        fix: 'Linux containers are strictly case-sensitive on filenames; match import casing cleanly.',
      },
      checkpoint: {
        question: 'Do any `.tsx` source files or Vite packages from Stage 1 automatically enter Stage 2?',
        options: [
          'Yes, every stage inherits files from earlier stages automatically.',
          'No. Stage 2 starts clean from `FROM nginx:1.27-alpine` and receives ONLY what you explicitly `COPY --from=builder`.',
          'Only if you forget EXPOSE 80.',
        ],
        correctIndex: 1,
        explanation: 'Every `FROM` resets the filesystem cleanly; only copied files transfer.',
      },
    },
    {
      id: 'p3-s6',
      title: 'Add Stage 2: Clean Nginx runtime stage',
      goal: 'Start a fresh FROM nginx:1.27-alpine stage and copy only dist/ plus nginx.conf.',
      language: 'dockerfile',
      filename: 'Dockerfile (complete)',
      commandOrCode: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`,
      whatThisDoes:
        'Creates a lightweight final stage starting from `nginx:1.27-alpine`, drops in your custom SPA Nginx config, and pulls compiled `/app/dist` straight from `builder`.',
      expectedOutput: '(multi-stage React + Nginx Dockerfile complete)',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'COPY --from=builder transfers ~2 MB of static assets while dropping ~450 MB of Node tooling.',
        highlightLabel: 'COPY --from=builder',
      },
      commonError: {
        symptom: 'Leaving out `"daemon off;"` in Nginx CMD, causing the container to exit immediately with code 0.',
        fix: 'Containers live only as long as PID 1 stays in the foreground; always pass `nginx -g "daemon off;"`.',
      },
      checkpoint: {
        question: 'Why must Nginx run with `"daemon off;"` inside Docker?',
        options: [
          'If Nginx forks into the background, PID 1 exits right away and Docker marks the container stopped.',
          'Nginx refuses to serve HTML without daemon off.',
          'Daemon off turns on HTTPS automatically.',
        ],
        correctIndex: 0,
        explanation: 'Docker tracks the foreground PID 1 process lifecycle directly.',
      },
    },
    {
      id: 'p3-s7',
      title: 'Build the react-web:1.0.0 multi-stage image',
      goal: 'Build both stages cleanly and watch BuildKit produce the slim Nginx bundle.',
      language: 'bash',
      commandOrCode: 'docker build -t react-web:1.0.0 .',
      whatThisDoes:
        'Runs the Node compilation stage first, copies static assets into Stage 2, and tags the lean runtime result `react-web:1.0.0`.',
      expectedOutput:
        '=> [builder 5/5] RUN npm run build\n=> [stage-1 2/3] COPY nginx.conf /etc/nginx/conf.d/default.conf\n=> [stage-1 3/3] COPY --from=builder /app/dist /usr/share/nginx/html\n=> naming to docker.io/library/react-web:1.0.0',
      whatsHappeningInside: {
        kind: 'multi-stage',
        caption: 'Stage 1 artifacts live in cache for fast rebuilds without bloating the final exported layers.',
        highlightLabel: 'react-web:1.0.0 (~45 MB)',
      },
      commonError: {
        symptom: 'Build fails on `COPY --from=builder /app/dist`: folder not found.',
        fix: 'Verify `vite.config` outputs to `dist/` (Create React App uses `build/`). Match that exact path.',
      },
      checkpoint: {
        question: 'Which command checks the final shrunk disk size of react-web:1.0.0?',
        options: [
          'docker images react-web',
          'docker run --size react-web',
          'docker ps -v',
        ],
        correctIndex: 0,
        explanation: '`docker images react-web` prints the final tagged runtime image size (~45 MB).',
      },
    },
    {
      id: 'p3-s8',
      title: 'Check the shrunk final image size',
      goal: 'Verify that Node and source TypeScript were cleanly excluded from the exported image.',
      language: 'bash',
      commandOrCode: 'docker images react-web:1.0.0',
      whatThisDoes:
        'Confirms the built production SPA image stays under ~50 MB instead of hundreds of megabytes.',
      expectedOutput: 'REPOSITORY   TAG     IMAGE ID       CREATED          SIZE\nreact-web    1.0.0   9c11f402a8d1   10 seconds ago   45.4MB',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Final image holds Alpine OS (7.8 MB) + Nginx (35 MB) + compiled dist (~2 MB).',
        highlightLabel: '45.4 MB total',
      },
      commonError: {
        symptom: 'Image size is 500 MB+.',
        fix: 'Make sure the second `FROM` does NOT accidentally inherit `FROM builder` and only uses `FROM nginx:1.27-alpine`.',
      },
      checkpoint: {
        question: 'If react-web:1.0.0 is 45.4 MB, what occupies most of those 45 MB?',
        options: [
          'TypeScript source files and Node packages',
          'Alpine base OS + Nginx binary + ~2 MB of compiled HTML/JS/CSS assets',
          'Uncompressed Docker daemon logs',
        ],
        correctIndex: 1,
        explanation: 'All Node/TypeScript build dependencies were discarded cleanly.',
      },
    },
    {
      id: 'p3-s9',
      title: 'Launch the SPA container on host port 8081',
      goal: 'Run react-web:1.0.0 detached and confirm deep SPA routes resolve properly.',
      language: 'bash',
      commandOrCode: 'docker run -d --name react-spa -p 8081:80 react-web:1.0.0 && curl -s -o /dev/null -w "%{http_code}\\n" http://localhost:8081/dashboard',
      whatThisDoes:
        'Starts the container on host port 8081 and verifies that even deep React routes like `/dashboard` return HTTP `200` cleanly.',
      expectedOutput: '200',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host :8081 -> container Nginx :80 -> try_files falls back to /index.html (200 OK).',
        highlightLabel: 'GET /dashboard -> 200',
      },
      commonError: {
        symptom: 'Browser shows blank page because `VITE_API_URL` env var was expected at `docker run` time.',
        fix: 'Vite bakes `VITE_*` variables into JS at `npm run build` time (Stage 1), NOT container run time.',
      },
      checkpoint: {
        question: 'When are `VITE_*` environment variables read in a React static SPA build?',
        options: [
          'At `docker build` time inside Stage 1 (`npm run build`), because Nginx only serves static files.',
          'Dynamically on every browser click via Nginx.',
          'Only if passed with `docker run -e`.',
        ],
        correctIndex: 0,
        explanation: 'Static frontends bundle `VITE_*` values during compilation; runtime env needs a config endpoint or window script.',
      },
    },
    {
      id: 'p3-s10',
      title: 'Verify zero Node processes and clean up',
      goal: 'Confirm only Nginx runs inside the container and remove the test container cleanly.',
      language: 'bash',
      commandOrCode: 'docker top react-spa && docker rm -f react-spa',
      whatThisDoes:
        'Inspects running processes from the host (proving zero Node processes exist at runtime) and deletes the practice container.',
      expectedOutput: 'UID   PID   CMD\nroot  2104  nginx: master process nginx -g daemon off;\n101   2118  nginx: worker process\nreact-spa',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Slim runtime surface: strictly Nginx master + worker serving static dist files.',
        treeLines: ['PID 1: nginx master', '  └── nginx worker (static HTML/CSS/JS only)'],
      },
      commonError: {
        symptom: 'Forgetting to stop/remove old practice containers before starting another project on the same port.',
        fix: 'Clean up test runs anytime with `docker rm -f react-spa`.',
      },
      checkpoint: {
        question: 'What security advantage comes from excluding Node and npm from the React production runtime?',
        options: [
          'Significantly smaller attack surface and far fewer CVEs compared to shipping full Node tooling.',
          'React renders twice as fast on the server.',
          'Containers no longer need port mapping.',
        ],
        correctIndex: 0,
        explanation: 'Fewer binaries in the runtime image means fewer vulnerabilities and zero package managers inside production.',
      },
    },
  ],
};
