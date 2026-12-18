export type BuilderLanguage =
  | 'node'
  | 'python'
  | 'go'
  | 'rust'
  | 'java'
  | 'php'
  | 'dotnet';

export type BaseImageStyle = 'slim' | 'alpine' | 'distroless';

export interface LanguagePresetMeta {
  id: BuilderLanguage;
  label: string;
  versions: string[];
  frameworks: { id: string; label: string; defaultPort: number; defaultCmd: string }[];
  packageManagers: { id: string; label: string }[];
  supportedBases: BaseImageStyle[];
}

export const BUILDER_LANGUAGES: Record<BuilderLanguage, LanguagePresetMeta> = {
  node: {
    id: 'node',
    label: 'Node.js',
    versions: ['22', '20', '18'],
    frameworks: [
      { id: 'express', label: 'Express / Fastify API', defaultPort: 3000, defaultCmd: 'node dist/server.js' },
      { id: 'nextjs', label: 'Next.js Standalone', defaultPort: 3000, defaultCmd: 'node server.js' },
    ],
    packageManagers: [
      { id: 'npm', label: 'npm (package-lock.json)' },
      { id: 'pnpm', label: 'pnpm (pnpm-lock.yaml)' },
      { id: 'yarn', label: 'Yarn (yarn.lock)' },
    ],
    supportedBases: ['alpine', 'slim', 'distroless'],
  },
  python: {
    id: 'python',
    label: 'Python',
    versions: ['3.12', '3.11', '3.10'],
    frameworks: [
      { id: 'fastapi', label: 'FastAPI (Uvicorn)', defaultPort: 8000, defaultCmd: 'uvicorn app.main:app --host 0.0.0.0 --port 8000' },
      { id: 'flask', label: 'Flask (Gunicorn)', defaultPort: 5000, defaultCmd: 'gunicorn -b 0.0.0.0:5000 app:app' },
      { id: 'django', label: 'Django (Gunicorn)', defaultPort: 8000, defaultCmd: 'gunicorn -b 0.0.0.0:8000 config.wsgi:application' },
    ],
    packageManagers: [
      { id: 'pip', label: 'pip (requirements.txt)' },
      { id: 'uv', label: 'uv (pyproject.toml / uv.lock)' },
      { id: 'poetry', label: 'Poetry (poetry.lock)' },
    ],
    supportedBases: ['slim', 'alpine', 'distroless'],
  },
  go: {
    id: 'go',
    label: 'Go',
    versions: ['1.23', '1.22'],
    frameworks: [
      { id: 'gin', label: 'Gin / Echo API', defaultPort: 8080, defaultCmd: '/server' },
      { id: 'stdlib', label: 'net/http Standard Library', defaultPort: 8080, defaultCmd: '/server' },
    ],
    packageManagers: [{ id: 'gomod', label: 'Go Modules (go.mod / go.sum)' }],
    supportedBases: ['distroless', 'alpine', 'slim'],
  },
  rust: {
    id: 'rust',
    label: 'Rust',
    versions: ['1.82', '1.80'],
    frameworks: [
      { id: 'axum', label: 'Axum Web Service', defaultPort: 8080, defaultCmd: '/usr/local/bin/app' },
      { id: 'actix', label: 'Actix Web', defaultPort: 8080, defaultCmd: '/usr/local/bin/app' },
    ],
    packageManagers: [{ id: 'cargo', label: 'Cargo (Cargo.toml / Cargo.lock)' }],
    supportedBases: ['distroless', 'slim', 'alpine'],
  },
  java: {
    id: 'java',
    label: 'Java',
    versions: ['21', '17'],
    frameworks: [
      { id: 'spring', label: 'Spring Boot (Fat JAR)', defaultPort: 8080, defaultCmd: 'java -jar /app/app.jar' },
    ],
    packageManagers: [
      { id: 'maven', label: 'Maven (pom.xml)' },
      { id: 'gradle', label: 'Gradle (build.gradle)' },
    ],
    supportedBases: ['slim', 'alpine', 'distroless'],
  },
  php: {
    id: 'php',
    label: 'PHP',
    versions: ['8.3', '8.2'],
    frameworks: [
      { id: 'laravel', label: 'Laravel (PHP-FPM / Nginx)', defaultPort: 9000, defaultCmd: 'php-fpm' },
      { id: 'symfony', label: 'Symfony', defaultPort: 9000, defaultCmd: 'php-fpm' },
    ],
    packageManagers: [{ id: 'composer', label: 'Composer (composer.json / .lock)' }],
    supportedBases: ['alpine', 'slim'],
  },
  dotnet: {
    id: 'dotnet',
    label: 'ASP.NET Core',
    versions: ['8.0', '9.0'],
    frameworks: [
      { id: 'minimal', label: 'ASP.NET Minimal API', defaultPort: 8080, defaultCmd: 'dotnet App.dll' },
    ],
    packageManagers: [{ id: 'nuget', label: 'NuGet (.csproj)' }],
    supportedBases: ['slim', 'alpine'],
  },
};

export interface DockerfileBuilderConfig {
  language: BuilderLanguage;
  version: string;
  framework: string;
  packageManager: string;
  port: number;
  startCommand: string;
  baseImage: BaseImageStyle;
  multiStage: boolean;
  nonRoot: boolean;
  healthcheck: boolean;
}

export interface ExplainedLine {
  text: string;
  explanation: string;
}

export interface BuilderOutput {
  optimizedLines: ExplainedLine[];
  naiveLines: ExplainedLine[];
  dockerignore: string;
  composeYaml: string;
  comparison: {
    goodSizeMb: number;
    badSizeMb: number;
    cacheSummaryGood: string;
    cacheSummaryBad: string;
    checks: { label: string; good: boolean; bad: boolean }[];
  };
}

function splitCmdArray(cmd: string): string {
  const tokens = cmd.trim().split(/\s+/).filter(Boolean);
  return `[${tokens.map((t) => `"${t}"`).join(', ')}]`;
}

export function getDefaultBuilderConfig(lang: BuilderLanguage): DockerfileBuilderConfig {
  const meta = BUILDER_LANGUAGES[lang];
  const fw = meta.frameworks[0];
  return {
    language: lang,
    version: meta.versions[0],
    framework: fw.id,
    packageManager: meta.packageManagers[0].id,
    port: fw.defaultPort,
    startCommand: fw.defaultCmd,
    baseImage: meta.supportedBases[0],
    multiStage: true,
    nonRoot: true,
    healthcheck: true,
  };
}

export function generateBuilderOutputs(cfg: DockerfileBuilderConfig): BuilderOutput {
  const optimizedLines: ExplainedLine[] = [
    { text: '# syntax=docker/dockerfile:1', explanation: 'Enables modern BuildKit features such as cache mounts cleanly.' },
  ];
  const naiveLines: ExplainedLine[] = [];

  const isDistroless = cfg.baseImage === 'distroless';
  const useMultiStage = cfg.multiStage || isDistroless;
  const cmdJson = splitCmdArray(cfg.startCommand);
  const port = Number(cfg.port) || 8080;

  let runtimeTag = '';
  let buildTag = '';
  let goodBaseMb = 140;
  let badSizeMb = 1050;
  let customNonRootHandled = false;

  if (cfg.language === 'node') {
    buildTag = `node:${cfg.version}-alpine`;
    runtimeTag = isDistroless
      ? `gcr.io/distroless/nodejs${cfg.version}-debian12:nonroot`
      : cfg.baseImage === 'slim'
      ? `node:${cfg.version}-bookworm-slim`
      : `node:${cfg.version}-alpine`;
    goodBaseMb = isDistroless ? 115 : cfg.baseImage === 'alpine' ? 135 : 185;
    badSizeMb = 1120;

    if (useMultiStage) {
      optimizedLines.push(
        { text: `FROM ${buildTag} AS builder`, explanation: 'Temporary builder stage containing TypeScript/bundler tools that stay out of production.' },
        { text: 'WORKDIR /app', explanation: 'Sets /app as the active directory inside the container.' }
      );
      if (cfg.packageManager === 'pnpm') {
        optimizedLines.push(
          { text: 'RUN corepack enable pnpm', explanation: 'Activates pnpm cleanly via Node Corepack.' },
          { text: 'COPY package.json pnpm-lock.yaml ./', explanation: 'Copies only manifests first so source edits keep dependency installs cached.' },
          { text: 'RUN --mount=type=cache,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile', explanation: 'Installs exact locked versions using a BuildKit package cache mount.' }
        );
      } else if (cfg.packageManager === 'yarn') {
        optimizedLines.push(
          { text: 'COPY package.json yarn.lock ./', explanation: 'Separates lockfile copy from source code for fast layer caching.' },
          { text: 'RUN --mount=type=cache,target=/usr/local/share/.cache/yarn yarn install --frozen-lockfile', explanation: 'Reuses downloaded Yarn tarballs across builds without inflating image size.' }
        );
      } else {
        optimizedLines.push(
          { text: 'COPY package.json package-lock.json ./', explanation: 'Copies dependency lockfiles before source code so npm ci stays cached.' },
          { text: 'RUN --mount=type=cache,target=/root/.npm npm ci', explanation: 'Installs exact dependency versions deterministically with BuildKit cache (requires package-lock.json).' }
        );
      }
      optimizedLines.push({ text: 'COPY . .', explanation: 'Copies application source code after dependencies are cached.' });
      if (cfg.framework === 'nextjs') {
        optimizedLines.push({
          text: 'RUN npm run build',
          explanation: 'Builds Next.js standalone server output (.next/standalone with traced dependencies).',
        });
      } else if (cfg.packageManager === 'pnpm') {
        optimizedLines.push({
          text: 'RUN pnpm run build && pnpm prune --prod',
          explanation: 'Compiles production assets and removes devDependencies cleanly.',
        });
      } else if (cfg.packageManager === 'yarn') {
        optimizedLines.push({
          text: 'RUN yarn build && yarn install --production --ignore-scripts --prefer-offline',
          explanation: 'Compiles production assets and strips devDependencies cleanly.',
        });
      } else {
        optimizedLines.push({
          text: 'RUN npm run build && npm prune --omit=dev',
          explanation: 'Compiles production assets and strips devDependencies cleanly.',
        });
      }
      optimizedLines.push(
        { text: '', explanation: 'Separates builder stage from the clean production runtime stage.' },
        { text: `FROM ${runtimeTag} AS runtime`, explanation: 'Lean final production image without build caches or toolchains.' },
        { text: 'WORKDIR /app', explanation: 'Switches working directory inside runtime stage.' },
        { text: 'ENV NODE_ENV=production', explanation: 'Enables Express/React production performance optimizations.' }
      );
      if (cfg.nonRoot && !isDistroless) {
        optimizedLines.push(
          cfg.baseImage === 'alpine'
            ? { text: 'RUN addgroup -g 10001 -S appgroup && adduser -u 10001 -S appuser -G appgroup', explanation: 'Creates a dedicated non-root user ID (10001) to limit container blast radius.' }
            : { text: 'RUN groupadd -g 10001 appgroup && useradd -u 10001 -g appgroup -m appuser', explanation: 'Creates non-root user 10001 on Debian Slim.' }
        );
      }
      const chownFlag = cfg.nonRoot
        ? isDistroless
          ? ' --chown=65532:65532'
          : ' --chown=10001:10001'
        : '';
      if (cfg.framework === 'nextjs') {
        optimizedLines.push(
          { text: `COPY --from=builder${chownFlag} /app/.next/standalone ./`, explanation: 'Copies traced Next.js standalone server and minimal node_modules.' },
          { text: `COPY --from=builder${chownFlag} /app/.next/static ./.next/static`, explanation: 'Copies hashed static JS/CSS chunks.' },
          { text: `COPY --from=builder${chownFlag} /app/public ./public`, explanation: 'Copies static public assets.' }
        );
      } else {
        optimizedLines.push(
          { text: `COPY --from=builder${chownFlag} /app/package.json ./`, explanation: 'Copies minimal runtime package manifest with clean ownership in a single layer.' },
          { text: `COPY --from=builder${chownFlag} /app/node_modules ./node_modules`, explanation: 'Copies only pruned production dependencies.' },
          { text: `COPY --from=builder${chownFlag} /app/dist ./dist`, explanation: 'Copies compiled production output only (excluding src/ and tests).' }
        );
      }
    } else {
      optimizedLines.push(
        { text: `FROM ${runtimeTag}`, explanation: 'Single-stage runtime image (enabling Multi-Stage trims dev tooling even further).' },
        { text: 'WORKDIR /app', explanation: 'Sets working directory to /app.' }
      );
      if (cfg.packageManager === 'pnpm') {
        optimizedLines.push(
          { text: 'RUN corepack enable pnpm', explanation: 'Activates pnpm via Node Corepack.' },
          { text: 'COPY package.json pnpm-lock.yaml ./', explanation: 'Copies manifests first to preserve pnpm install cache.' },
          { text: 'RUN pnpm install --frozen-lockfile --prod', explanation: 'Installs production dependencies deterministically.' }
        );
      } else if (cfg.packageManager === 'yarn') {
        optimizedLines.push(
          { text: 'COPY package.json yarn.lock ./', explanation: 'Copies manifests first to preserve yarn cache.' },
          { text: 'RUN yarn install --frozen-lockfile --production', explanation: 'Installs production dependencies deterministically.' }
        );
      } else {
        optimizedLines.push(
          { text: 'COPY package.json package-lock.json ./', explanation: 'Copies lockfiles first to preserve npm install cache.' },
          { text: 'RUN npm ci --omit=dev', explanation: 'Installs production-only dependencies deterministically (requires package-lock.json).' }
        );
      }
      optimizedLines.push({
        text: cfg.nonRoot ? 'COPY --chown=node:node . .' : 'COPY . .',
        explanation: 'Copies application source files after installing dependencies.',
      });
      if (cfg.nonRoot) {
        optimizedLines.push({ text: 'USER node', explanation: 'Runs Node using the built-in unprivileged node user (UID 1000).' });
        customNonRootHandled = true;
      }
      goodBaseMb += 180;
    }

    naiveLines.push(
      { text: `FROM node:${cfg.version}`, explanation: 'Heavy ~1 GB Debian image packed with compilers and unused utilities.' },
      { text: 'WORKDIR /app', explanation: 'Working directory set inside container.' },
      { text: 'COPY . .', explanation: 'Anti-pattern: copying everything first breaks dependency cache on every single code edit!' },
      { text: 'RUN npm install', explanation: 'Anti-pattern: floating install ignores lockfile safety and installs devDependencies.' },
      { text: `EXPOSE ${port}`, explanation: 'Container runs as root UID 0 by default with zero HEALTHCHECK.' },
      { text: `CMD ${cfg.startCommand}`, explanation: 'Anti-pattern: shell-form CMD wraps Node in /bin/sh and drops SIGTERM on deploy!' }
    );
  } else if (cfg.language === 'python') {
    buildTag = cfg.baseImage === 'alpine' ? `python:${cfg.version}-alpine` : `python:${cfg.version}-slim`;
    runtimeTag =
      cfg.baseImage === 'alpine'
        ? `python:${cfg.version}-alpine`
        : isDistroless
        ? 'gcr.io/distroless/python3-debian12:nonroot'
        : `python:${cfg.version}-slim`;
    goodBaseMb = cfg.baseImage === 'alpine' ? 88 : 138;
    badSizeMb = 980;

    if (useMultiStage) {
      optimizedLines.push(
        { text: `FROM ${buildTag} AS builder`, explanation: 'Matches runtime libc ABI (musl on Alpine, glibc on Slim/Distroless) while isolating build tools.' },
        { text: 'WORKDIR /app', explanation: 'Sets working directory.' }
      );
      if (isDistroless) {
        optimizedLines.push(
          { text: 'COPY requirements.txt ./', explanation: 'Copies requirements first so wheel installation stays cached.' },
          { text: 'RUN --mount=type=cache,target=/root/.cache/pip pip install --target=/opt/site-packages -r requirements.txt', explanation: 'Installs pure wheels into /opt/site-packages compatible with Distroless /usr/bin/python3.' },
          { text: `FROM ${runtimeTag} AS runtime`, explanation: 'Minimal Distroless Python runtime without shell or pip.' },
          { text: 'WORKDIR /app', explanation: 'Sets application root.' },
          { text: 'ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONPATH=/opt/site-packages', explanation: 'Points Distroless Python directly at installed site-packages.' }
        );
        const chownDistroless = cfg.nonRoot ? ' --chown=65532:65532' : '';
        optimizedLines.push(
          { text: `COPY --from=builder${chownDistroless} /opt/site-packages /opt/site-packages`, explanation: 'Copies compiled Python dependencies.' },
          { text: `COPY${chownDistroless} . .`, explanation: 'Copies application source code.' }
        );
      } else {
        optimizedLines.push(
          { text: 'RUN python -m venv /opt/venv', explanation: 'Creates an isolated virtualenv easy to copy cleanly to the runtime stage.' },
          { text: 'ENV VIRTUAL_ENV=/opt/venv PATH="/opt/venv/bin:$PATH"', explanation: 'Activates the virtualenv for pip, uv, or poetry automatically.' }
        );
        if (cfg.packageManager === 'uv') {
          optimizedLines.push(
            { text: 'RUN pip install --no-cache-dir uv', explanation: 'Installs fast Rust-backed uv installer.' },
            { text: 'COPY pyproject.toml uv.lock ./', explanation: 'Copies lockfiles before source so dependency cache stays hot.' },
            { text: 'RUN --mount=type=cache,target=/root/.cache/uv uv sync --frozen --no-dev --active', explanation: 'Syncs locked dependencies directly into /opt/venv.' }
          );
        } else if (cfg.packageManager === 'poetry') {
          optimizedLines.push(
            { text: 'RUN pip install --no-cache-dir poetry && poetry config virtualenvs.create false', explanation: 'Installs Poetry configured to populate /opt/venv cleanly.' },
            { text: 'COPY pyproject.toml poetry.lock ./', explanation: 'Copies Poetry manifests before source code.' },
            { text: 'RUN --mount=type=cache,target=/root/.cache/pypoetry poetry install --only main --no-root --no-interaction', explanation: 'Installs production dependencies deterministically from poetry.lock.' }
          );
        } else {
          optimizedLines.push(
            { text: 'COPY requirements.txt ./', explanation: 'Copies Python requirements before source code.' },
            { text: 'RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt', explanation: 'Installs dependencies with cached wheels while avoiding bloated layers.' }
          );
        }
        optimizedLines.push(
          { text: `FROM ${runtimeTag} AS runtime`, explanation: 'Clean minimal Python runtime image.' },
          { text: 'WORKDIR /app', explanation: 'Sets application root.' },
          { text: 'ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH="/opt/venv/bin:$PATH"', explanation: 'Streams logs unbuffered to stdout and skips .pyc writes on read-only disks.' }
        );
        if (cfg.nonRoot) {
          optimizedLines.push({
            text:
              cfg.baseImage === 'alpine'
                ? 'RUN adduser -D -u 10001 appuser'
                : 'RUN useradd -u 10001 -m appuser',
            explanation: 'Creates non-root user 10001 for safer runtime isolation.',
          });
        }
        const chown = cfg.nonRoot ? ' --chown=10001:10001' : '';
        optimizedLines.push(
          { text: `COPY --from=builder${chown} /opt/venv /opt/venv`, explanation: 'Copies pre-built virtualenv binaries cleanly without compilers.' },
          { text: `COPY${chown} . .`, explanation: 'Copies application code with non-root ownership.' }
        );
      }
    } else {
      optimizedLines.push(
        { text: `FROM ${runtimeTag}`, explanation: 'Runtime base image.' },
        { text: 'WORKDIR /app', explanation: 'Sets working directory.' },
        { text: 'ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1', explanation: 'Keeps stdout logs unbuffered.' },
        { text: 'COPY requirements.txt ./', explanation: 'Copies dependency file before app source.' },
        { text: 'RUN pip install --no-cache-dir -r requirements.txt', explanation: 'Installs requirements cleanly without caching inside image.' }
      );
      if (cfg.nonRoot) {
        optimizedLines.push({
          text: cfg.baseImage === 'alpine' ? 'RUN adduser -D -u 10001 appuser' : 'RUN useradd -u 10001 -m appuser',
          explanation: 'Creates dedicated non-root UID 10001.',
        });
      }
      optimizedLines.push({
        text: cfg.nonRoot ? 'COPY --chown=10001:10001 . .' : 'COPY . .',
        explanation: 'Copies Python application code.',
      });
      goodBaseMb += 120;
    }

    naiveLines.push(
      { text: `FROM python:${cfg.version}`, explanation: 'Full ~950 MB Debian SDK with build tools nobody needs in production.' },
      { text: 'WORKDIR /app', explanation: 'Working directory.' },
      { text: 'COPY . .', explanation: 'Anti-pattern: breaks pip cache whenever any Python file changes.' },
      { text: 'RUN pip install -r requirements.txt', explanation: 'Leaves pip download cache baked inside the image layer.' },
      { text: `CMD ${cfg.startCommand}`, explanation: 'Runs as root UID 0 in shell form without signal forwarding.' }
    );
  } else if (cfg.language === 'go') {
    buildTag = `golang:${cfg.version}-alpine`;
    runtimeTag = isDistroless
      ? 'gcr.io/distroless/static-debian12:nonroot'
      : cfg.baseImage === 'alpine'
      ? 'alpine:3.20'
      : 'debian:bookworm-slim';
    goodBaseMb = isDistroless ? 18 : 24;
    badSizeMb = 920;

    if (useMultiStage) {
      optimizedLines.push(
        { text: `FROM ${buildTag} AS builder`, explanation: 'Full Go SDK stage used purely to compile the static binary.' },
        { text: 'WORKDIR /src', explanation: 'Source working directory.' },
        { text: 'COPY go.mod go.sum ./', explanation: 'Copies module manifests first for cached downloads.' },
        { text: 'RUN --mount=type=cache,target=/go/pkg/mod go mod download', explanation: 'Caches downloaded Go modules cleanly.' },
        { text: 'COPY . .', explanation: 'Copies Go source files.' },
        { text: 'RUN --mount=type=cache,target=/go/pkg/mod --mount=type=cache,target=/root/.cache/go-build CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/server .', explanation: 'Re-mounts /go/pkg/mod and Go compiler cache to produce a stripped static Linux binary.' },
        { text: `FROM ${runtimeTag} AS runtime`, explanation: 'Ultra-tiny ~2–15 MB production base with zero Go SDK.' },
        { text: 'COPY --from=builder /out/server /server', explanation: 'Copies only the compiled binary into runtime.' }
      );
    } else {
      optimizedLines.push(
        { text: `FROM ${buildTag}`, explanation: 'Single-stage Go image (multi-stage cuts size by ~95% for Go!).' },
        { text: 'WORKDIR /src', explanation: 'Sets build directory.' },
        { text: 'COPY go.mod go.sum ./', explanation: 'Caches module downloads.' },
        { text: 'RUN go mod download', explanation: 'Fetches dependencies.' },
        { text: 'COPY . .', explanation: 'Copies source.' },
        { text: 'RUN CGO_ENABLED=0 go build -o /server .', explanation: 'Compiles binary cleanly to /server.' }
      );
      goodBaseMb = 860;
    }

    naiveLines.push(
      { text: `FROM golang:${cfg.version}`, explanation: 'Ships the entire ~900 MB Go compiler toolchain to production.' },
      { text: 'WORKDIR /app', explanation: 'Working directory.' },
      { text: 'COPY . .', explanation: 'Invalidates go mod download on any code change.' },
      { text: 'RUN go build -o /server .', explanation: 'Builds dynamically linked binary running as root.' },
      { text: 'CMD /server', explanation: 'Runs inside /bin/sh as root with source code left on disk.' }
    );
  } else if (cfg.language === 'rust') {
    buildTag = cfg.baseImage === 'alpine' ? `rust:${cfg.version}-alpine` : `rust:${cfg.version}-slim`;
    runtimeTag = isDistroless
      ? 'gcr.io/distroless/cc-debian12:nonroot'
      : cfg.baseImage === 'alpine'
      ? 'alpine:3.20'
      : 'debian:bookworm-slim';
    goodBaseMb = isDistroless ? 28 : 42;
    badSizeMb = 1480;

    if (useMultiStage) {
      optimizedLines.push(
        { text: `FROM ${buildTag} AS builder`, explanation: 'Rust toolchain stage matching runtime libc (musl for Alpine, glibc for Debian/Distroless).' },
        { text: 'WORKDIR /app', explanation: 'Working directory.' }
      );
      if (cfg.baseImage === 'alpine') {
        optimizedLines.push({
          text: 'RUN apk add --no-cache musl-dev',
          explanation: 'Provides C musl headers needed to link Rust crates cleanly for Alpine runtime.',
        });
      }
      optimizedLines.push(
        { text: 'COPY Cargo.toml Cargo.lock ./', explanation: 'Separates crate manifests from source files.' },
        { text: 'COPY src ./src', explanation: 'Copies Rust source.' },
        { text: 'RUN --mount=type=cache,target=/usr/local/cargo/registry --mount=type=cache,target=/app/target cargo build --release && cp target/release/app /usr/local/bin/app', explanation: 'Compiles release binary with Cargo caches out of final layers.' },
        { text: `FROM ${runtimeTag} AS runtime`, explanation: 'Tiny production runtime without rustc or cargo.' },
        { text: 'COPY --from=builder /usr/local/bin/app /usr/local/bin/app', explanation: 'Copies strictly the compiled release binary.' }
      );
    } else {
      optimizedLines.push(
        { text: `FROM ${buildTag}`, explanation: 'Single-stage Rust container (~1.4 GB).' },
        { text: 'WORKDIR /app', explanation: 'Sets directory.' },
        { text: 'COPY . .', explanation: 'Copies project.' },
        { text: 'RUN cargo build --release && cp target/release/app /usr/local/bin/app', explanation: 'Compiles release binary and places it at /usr/local/bin/app.' }
      );
      goodBaseMb = 1350;
    }

    naiveLines.push(
      { text: `FROM rust:${cfg.version}`, explanation: 'Leaves ~1.5 GB Rust compiler + debug crates inside runtime image.' },
      { text: 'COPY . .', explanation: 'Recompiles every dependency crate on every single source change.' },
      { text: 'RUN cargo build --release', explanation: 'Leaves intermediate /target compilation gigabytes in image layer.' },
      { text: 'CMD ./target/release/app', explanation: 'Runs as root.' }
    );
  } else if (cfg.language === 'java') {
    buildTag = cfg.packageManager === 'gradle' ? `gradle:8.10-jdk${cfg.version}` : `maven:3.9-eclipse-temurin-${cfg.version}-alpine`;
    runtimeTag = isDistroless
      ? `gcr.io/distroless/java${cfg.version}-debian12:nonroot`
      : cfg.baseImage === 'alpine'
      ? `eclipse-temurin:${cfg.version}-jre-alpine`
      : `eclipse-temurin:${cfg.version}-jre-jammy`;
    goodBaseMb = cfg.baseImage === 'alpine' ? 195 : 230;
    badSizeMb = 720;
    const jarSrcPath = cfg.packageManager === 'gradle' ? 'build/libs/*.jar' : 'target/*.jar';

    if (useMultiStage) {
      optimizedLines.push(
        { text: `FROM ${buildTag} AS builder`, explanation: 'JDK + Maven/Gradle builder stage.' },
        { text: 'WORKDIR /build', explanation: 'Sets build directory.' },
        { text: cfg.packageManager === 'gradle' ? 'COPY build.gradle settings.gradle ./' : 'COPY pom.xml ./', explanation: 'Copies build descriptor first to cache JAR dependencies.' },
        { text: cfg.packageManager === 'gradle' ? 'RUN gradle dependencies --no-daemon' : 'RUN mvn dependency:go-offline', explanation: 'Downloads Java libraries into cache layer.' },
        { text: 'COPY src ./src', explanation: 'Copies application source.' },
        { text: cfg.packageManager === 'gradle' ? 'RUN gradle bootJar --no-daemon' : 'RUN mvn package -DskipTests', explanation: 'Builds executable JAR cleanly.' },
        { text: `FROM ${runtimeTag} AS runtime`, explanation: 'Uses leaner JRE-only runtime (no javac compiler or Maven).' },
        { text: 'WORKDIR /app', explanation: 'Runtime app folder.' },
        { text: `COPY --from=builder /build/${jarSrcPath} /app/app.jar`, explanation: 'Copies compiled JAR artifact only from Maven target/ or Gradle build/libs/.' }
      );
    } else {
      optimizedLines.push(
        { text: `FROM ${runtimeTag}`, explanation: 'JRE runtime base.' },
        { text: 'WORKDIR /app', explanation: 'Sets working folder.' },
        { text: `COPY ${jarSrcPath} /app/app.jar`, explanation: 'Copies pre-built executable JAR.' }
      );
    }

    naiveLines.push(
      { text: `FROM eclipse-temurin:${cfg.version}-jdk`, explanation: 'Ships full JDK compiler + tools to production.' },
      { text: 'COPY . .', explanation: 'Invalidates Maven/Gradle cache on every Java source edit.' },
      { text: 'RUN ./mvnw package', explanation: 'Re-downloads entire .m2 cache repeatedly inside layer.' },
      { text: 'CMD java -jar target/app.jar', explanation: 'Shell form runs as root without signal forwarding.' }
    );
  } else if (cfg.language === 'php') {
    buildTag = 'composer:2';
    runtimeTag = cfg.baseImage === 'alpine' ? `php:${cfg.version}-fpm-alpine` : `php:${cfg.version}-fpm`;
    goodBaseMb = cfg.baseImage === 'alpine' ? 95 : 380;
    badSizeMb = 540;

    if (useMultiStage) {
      optimizedLines.push(
        { text: `FROM ${buildTag} AS vendor`, explanation: 'Composer builder stage installs PHP dependencies cleanly.' },
        { text: 'WORKDIR /app', explanation: 'Working directory.' },
        { text: 'COPY composer.json composer.lock ./', explanation: 'Copies Composer lockfile first for cache hits.' },
        { text: 'RUN composer install --no-dev --optimize-autoloader --no-interaction', explanation: 'Installs optimized production autoloader.' },
        { text: `FROM ${runtimeTag} AS runtime`, explanation: 'Clean PHP-FPM runtime without Composer CLI.' },
        { text: 'WORKDIR /var/www/html', explanation: 'Standard web root.' },
        { text: 'COPY --from=vendor /app/vendor ./vendor', explanation: 'Copies installed dependencies cleanly.' },
        { text: 'COPY . .', explanation: 'Copies PHP application code.' }
      );
    } else {
      optimizedLines.push(
        { text: `FROM ${runtimeTag}`, explanation: 'PHP-FPM runtime base.' },
        { text: 'WORKDIR /var/www/html', explanation: 'Web root.' },
        { text: 'COPY . .', explanation: 'Copies code.' }
      );
    }

    naiveLines.push(
      { text: `FROM php:${cfg.version}-apache`, explanation: 'Large bundle installing dev packages manually.' },
      { text: 'COPY . .', explanation: 'Copies .env and dev files if .dockerignore is omitted.' },
      { text: 'RUN composer install', explanation: 'Includes require-dev testing tools in production.' },
      { text: 'CMD apache2-foreground', explanation: 'Runs without non-root hardening or resource optimization.' }
    );
  } else {
    // dotnet
    buildTag = `mcr.microsoft.com/dotnet/sdk:${cfg.version}`;
    runtimeTag = cfg.baseImage === 'alpine' ? `mcr.microsoft.com/dotnet/aspnet:${cfg.version}-alpine` : `mcr.microsoft.com/dotnet/aspnet:${cfg.version}`;
    goodBaseMb = cfg.baseImage === 'alpine' ? 112 : 218;
    badSizeMb = 890;

    if (useMultiStage) {
      optimizedLines.push(
        { text: `FROM ${buildTag} AS builder`, explanation: 'Uses .NET SDK strictly during build/publish.' },
        { text: 'WORKDIR /src', explanation: 'Build directory.' },
        { text: 'COPY *.csproj ./', explanation: 'Restores NuGet dependencies separately for fast layer cache.' },
        { text: 'RUN dotnet restore', explanation: 'Downloads NuGet packages.' },
        { text: 'COPY . .', explanation: 'Copies C# source.' },
        { text: 'RUN dotnet publish -c Release -o /app/publish --no-restore', explanation: 'Publishes trimmed Release assemblies.' },
        { text: `FROM ${runtimeTag} AS runtime`, explanation: 'Uses minimal ASP.NET Runtime (roughly 75% smaller than SDK).' },
        { text: 'WORKDIR /app', explanation: 'App runtime directory.' },
        { text: 'COPY --from=builder /app/publish ./', explanation: 'Copies only published binaries.' }
      );
    } else {
      optimizedLines.push(
        { text: `FROM ${runtimeTag}`, explanation: 'ASP.NET runtime image.' },
        { text: 'WORKDIR /app', explanation: 'App runtime folder.' },
        { text: 'COPY publish/ ./', explanation: 'Copies pre-published assemblies.' }
      );
    }

    naiveLines.push(
      { text: `FROM mcr.microsoft.com/dotnet/sdk:${cfg.version}`, explanation: 'Ships entire ~890 MB .NET SDK to production.' },
      { text: 'COPY . .', explanation: 'Re-runs dotnet restore every time any .cs file changes.' },
      { text: 'RUN dotnet publish -c Debug -o /out', explanation: 'Ships Debug symbols and extra build files.' },
      { text: 'CMD dotnet /out/App.dll', explanation: 'Runs in shell form as root.' }
    );
  }

  // Ensure curl is available on Debian/Ubuntu slim images if HTTP HEALTHCHECK is enabled for java/dotnet
  if (cfg.healthcheck && !isDistroless && cfg.baseImage === 'slim' && (cfg.language === 'java' || cfg.language === 'dotnet')) {
    optimizedLines.push({
      text: 'RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*',
      explanation: 'Slim runtime images omit curl/wget by default; installs curl cleanly before switching to non-root USER.',
    });
  }

  if (cfg.nonRoot && !customNonRootHandled) {
    if (isDistroless) {
      optimizedLines.push({
        text: 'USER nonroot',
        explanation: 'Distroless nonroot tag maps cleanly to unprivileged UID 65532.',
      });
    } else if (cfg.language === 'php') {
      optimizedLines.push({
        text: 'USER www-data',
        explanation: 'Runs PHP-FPM under the built-in unprivileged www-data account.',
      });
    } else if (cfg.language === 'dotnet') {
      optimizedLines.push({
        text: 'USER app',
        explanation: 'Official ASP.NET Core 8+ runtime images ship with the built-in unprivileged "app" user (UID 1654).',
      });
    } else {
      optimizedLines.push({
        text: 'USER 10001:10001',
        explanation: 'Numeric non-root UID verifies cleanly in Docker and Kubernetes security policies.',
      });
    }
  }

  optimizedLines.push({
    text: `EXPOSE ${port}`,
    explanation: `Documents that the containerized process listens on port ${port} internally.`,
  });

  if (cfg.healthcheck && !isDistroless) {
    const checkCmd =
      cfg.language === 'node'
        ? `CMD ["node", "-e", "fetch('http://127.0.0.1:${port}/healthz').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]`
        : cfg.language === 'python'
        ? `CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:${port}/healthz')"]`
        : cfg.language === 'php'
        ? `CMD ["sh", "-c", "pgrep -x php-fpm >/dev/null || exit 1"]`
        : (cfg.language === 'go' || cfg.language === 'rust') && cfg.baseImage === 'slim'
        ? `CMD ["${cfg.language === 'go' ? '/server' : '/usr/local/bin/app'}", "--healthcheck"]`
        : cfg.baseImage === 'slim'
        ? `CMD ["sh", "-c", "curl -fsS http://127.0.0.1:${port}/healthz >/dev/null || exit 1"]`
        : `CMD ["sh", "-c", "wget -qO- http://127.0.0.1:${port}/healthz || exit 1"]`;
    optimizedLines.push({
      text: `HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \\\n  ${checkCmd}`,
      explanation:
        cfg.language === 'php'
          ? 'Checks that php-fpm master process is alive (PHP-FPM speaks FastCGI on port 9000 rather than HTTP).'
          : (cfg.language === 'go' || cfg.language === 'rust') && cfg.baseImage === 'slim'
          ? 'Invokes an internal --healthcheck probe subcommand so slim/minimal images need zero external curl/wget tools.'
          : 'Probes readiness so Compose/orchestrators detect hung apps and restart or wait cleanly.',
    });
  }

  optimizedLines.push({
    text: `CMD ${cmdJson}`,
    explanation: 'JSON exec form launches PID 1 directly without /bin/sh so SIGTERM drains gracefully.',
  });

  const dockerignore = [
    '.git',
    '.gitignore',
    '.env*',
    '*.log',
    'Dockerfile*',
    'compose*.yaml',
    cfg.language === 'node' ? 'node_modules\ndist\ncoverage' : null,
    cfg.language === 'python' ? '__pycache__\n.venv\nvenv\n*.pyc' : null,
    cfg.language === 'go' ? 'bin/\n*.test' : null,
    cfg.language === 'rust' ? 'target/' : null,
    cfg.language === 'java' ? 'target/\nbuild/' : null,
    cfg.language === 'php' ? 'vendor/' : null,
    cfg.language === 'dotnet' ? 'bin/\nobj/' : null,
  ]
    .filter(Boolean)
    .join('\n');

  const composeYaml = `services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    restart: unless-stopped
    ports:
      - "${port}:${port}"
${cfg.nonRoot ? '    read_only: true\n    tmpfs:\n      - /tmp:noexec,nosuid,size=32m\n    cap_drop:\n      - ALL\n    security_opt:\n      - no-new-privileges:true\n' : ''}    deploy:
      resources:
        limits:
          cpus: "1.0"
          memory: 512M`;

  return {
    optimizedLines,
    naiveLines,
    dockerignore,
    composeYaml,
    comparison: {
      goodSizeMb: goodBaseMb,
      badSizeMb,
      cacheSummaryGood: 'Manifests copied before source code so code changes hit cache cleanly',
      cacheSummaryBad: 'COPY . . first invalidates all dependencies on every single file edit',
      checks: [
        { label: 'Multi-stage build drops SDK & compilers', good: useMultiStage, bad: false },
        { label: 'Dependency lockfiles copied before source code', good: true, bad: false },
        { label: 'Runs as non-root user (not UID 0)', good: cfg.nonRoot, bad: false },
        { label: 'Exec-form CMD forwards SIGTERM cleanly', good: true, bad: false },
        { label: 'HEALTHCHECK probes readiness', good: cfg.healthcheck && !isDistroless, bad: false },
      ],
    },
  };
}
