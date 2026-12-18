export type GuideLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Production';

export interface GuideCodeSnippet {
  code: string;
  language: string;
  filename?: string;
}

export interface GuideSection {
  heading: string;
  explanation: string;
  code?: GuideCodeSnippet;
  note?: string;
}

export interface GuideQuickCommand {
  cmd: string;
  purpose: string;
}

export interface FieldGuide {
  id: string;
  title: string;
  level: GuideLevel;
  readMinutes: number;
  relatedChapter: string;
  relatedLessonUrl: string;
  summary: string;
  whenToUse: string;
  sections: GuideSection[];
  quickCommands: GuideQuickCommand[];
}

export const FIELD_GUIDES: FieldGuide[] = [
  {
    id: 'contexts-and-alternatives',
    title: 'Docker Desktop Alternatives & Multi-Host Contexts',
    level: 'Beginner',
    readMinutes: 6,
    relatedChapter: 'Chapter 02: Fundamentals',
    relatedLessonUrl: '/docs/02-docker-fundamentals/18-docker-installation-architecture',
    summary:
      'Compare OrbStack, Colima, Rancher Desktop, and WSL2 native Docker Engine, and learn how docker context switches your CLI cleanly between local and remote daemons.',
    whenToUse:
      'When choosing a lighter local Docker runtime on macOS or Windows, or when running commands against a remote staging host over SSH without changing shell scripts.',
    sections: [
      {
        heading: 'Comparing Local Container Runtimes on macOS and Windows',
        explanation:
          'Containers always run inside a Linux kernel. On Linux hosts, Docker Engine runs directly on your machine with zero VM overhead. On macOS and Windows, every Docker runtime wraps a lightweight Linux VM behind the standard Docker socket. Docker Desktop adds a commercial GUI, Kubernetes toggle, and extensions, while lighter open or native alternatives keep only the daemon and CLI compatibility.',
        code: {
          language: 'bash',
          filename: 'colima-setup.sh',
          code: `# macOS lightweight runtime with Colima (Homebrew)
brew install colima docker docker-compose
colima start --cpu 4 --memory 6 --disk 40

# Verify standard Docker CLI talks to Colima's VM socket
docker context show
docker run --rm hello-world`,
        },
        note: 'On Windows 11, installing Docker Engine directly inside an Ubuntu WSL2 distribution avoids VM license restrictions while sharing the WSL2 kernel.',
      },
      {
        heading: 'Choosing the Right Runtime Option',
        explanation:
          'Docker Desktop excels for zero-config onboarding and Scout/Compose V2 integration. OrbStack focuses on fast macOS boot times and low idle CPU/RAM. Colima is open-source, scriptable, and uses Lima under the hood. Rancher Desktop pairs containerd/dockerd with an optional k3s Kubernetes cluster. Podman Desktop runs daemonless rootless containers and aliases most Docker commands.',
      },
      {
        heading: 'Switching Daemons Safely with docker context',
        explanation:
          'Rather than exporting fragile DOCKER_HOST environment variables in every terminal tab, docker context stores named endpoint profiles (local Unix socket, Colima socket, or remote SSH server) in ~/.docker/config.json. One command switches where docker ps, docker build, and docker compose execute.',
        code: {
          language: 'bash',
          filename: 'docker-contexts.sh',
          code: `# Register a remote Linux host reachable over SSH
docker context create staging-vm --docker "host=ssh://deploy@staging.example.com"

# List all configured contexts (* marks the active context)
docker context ls

# Run commands on staging, then return to default
docker context use staging-vm
docker ps
docker context use default`,
        },
      },
    ],
    quickCommands: [
      { cmd: 'docker context ls', purpose: 'Show all local and remote daemon endpoints' },
      { cmd: 'docker context use <name>', purpose: 'Switch the active Docker CLI target' },
      { cmd: 'docker --context staging ps', purpose: 'Run a single command on another host' },
    ],
  },
  {
    id: 'troubleshooting-playbook',
    title: 'Container Troubleshooting & Exit Code Playbook',
    level: 'Intermediate',
    readMinutes: 8,
    relatedChapter: 'Chapter 04: Containers',
    relatedLessonUrl: '/docs/04-docker-containers/29-container-lifecycle',
    summary:
      'Diagnose crashing, hanging, or out-of-memory containers systematically using exit codes, inspect queries, events, filesystem diffs, and ephemeral debug containers.',
    whenToUse:
      'Whenever a container exits immediately after docker run, enters a Restarting loop, fails DNS lookups, or runs out of memory in production.',
    sections: [
      {
        heading: 'Decode the Container Exit Code First',
        explanation:
          'A container exits when PID 1 stops. Exit code 1 means the app threw an error; 126 means the binary lacks executable permission or wrong format; 127 means the entrypoint binary or shell was not found in PATH; 137 (128 + 9 SIGKILL) usually means the Linux OOM killer or docker kill terminated the process; 139 indicates a segmentation fault (often native binary or wrong CPU architecture); 143 (128 + 15 SIGTERM) is a clean shutdown signal.',
        code: {
          language: 'bash',
          filename: 'diagnose-exit.sh',
          code: `# Inspect exact exit code, OOM status, and error string in one line
docker inspect --format 'exit={{.State.ExitCode}} oom={{.State.OOMKilled}} err={{.State.Error}}' api-server

# Read the last 100 log lines including timestamps
docker logs --tail 100 --timestamps api-server

# Stream live daemon lifecycle events (die, oom, kill, health_status)
docker events --since 10m`,
        },
        note: 'Exit 137 is not always OOM: an unresponsive app during docker stop hits the 10-second timeout and receives SIGKILL (137). Always check State.OOMKilled.',
      },
      {
        heading: 'Inspect Filesystem Changes and Distroless Containers',
        explanation:
          'Minimal production images (distroless or scratch) intentionally ship without bash or curl, so docker exec -it sh fails. Use docker diff to list every file created, modified, or deleted in the container writable layer, or attach a debug network/tools container directly into the target namespace.',
        code: {
          language: 'bash',
          filename: 'debug-distroless.sh',
          code: `# List added (A), changed (C), and deleted (D) files in the writable layer
docker diff api-server

# Inspect network traffic/DNS from inside api-server's exact network namespace
docker run --rm -it --network container:api-server nicolaka/netshoot nslookup postgres

# Docker Desktop / Docker CLI debug shell into a running or stopped container
docker debug api-server`,
        },
      },
    ],
    quickCommands: [
      { cmd: 'docker inspect --format "{{.State.OOMKilled}}" <c>', purpose: 'Check whether Linux killed the process for memory' },
      { cmd: 'docker diff <c>', purpose: 'Inspect runtime writes inside container layer' },
      { cmd: 'docker events --filter event=die', purpose: 'Watch container crashes in real time' },
    ],
  },
  {
    id: 'multiarch-buildx',
    title: 'Multi-Architecture Images with Buildx & QEMU',
    level: 'Intermediate',
    readMinutes: 7,
    relatedChapter: 'Chapter 03: Images',
    relatedLessonUrl: '/docs/03-docker-images/27-image-tagging-strategy',
    summary:
      'Build images that run seamlessly on both Apple Silicon (linux/arm64) laptops and x86_64/Graviton cloud servers using Buildx multi-platform manifests.',
    whenToUse:
      'When teammates on M-series Macs push images that fail with "exec format error" on linux/amd64 CI runners or EC2 instances.',
    sections: [
      {
        heading: 'Create a Multi-Platform Builder with Buildx',
        explanation:
          'The default docker driver only targets your host CPU architecture unless configured with the containerd image store. Creating a docker-container builder with docker buildx unlocks simultaneous multi-architecture builds and pushes an OCI Image Index (manifest list) under one tag so every host pulls the right CPU variant automatically.',
        code: {
          language: 'bash',
          filename: 'buildx-multiarch.sh',
          code: `# Create and activate a buildx builder capable of multi-platform manifests
docker buildx create --name multi --driver docker-container --bootstrap --use

# Build and push one tag containing both amd64 and arm64 images
docker buildx build \
  --platform linux/amd64,linux/arm64 \
  -t ghcr.io/acme/api:1.4.0 \
  --push .

# Verify both architecture digests exist inside the pushed manifest list
docker buildx imagetools inspect ghcr.io/acme/api:1.4.0`,
        },
      },
      {
        heading: 'QEMU Emulation vs Native Cross-Compilation',
        explanation:
          'Running foreign-architecture RUN steps under QEMU binfmt_misc emulation can make npm install or cargo build 5x to 15x slower. For compiled languages like Go or Rust, run the compiler natively on the builder CPU using --platform=$BUILDPLATFORM and read TARGETOS and TARGETARCH to cross-compile instantaneously, copying only the target binary into a lightweight runtime stage.',
        code: {
          language: 'dockerfile',
          filename: 'Dockerfile.crosscompile',
          code: `# syntax=docker/dockerfile:1
FROM --platform=$BUILDPLATFORM golang:1.23-alpine AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
ARG TARGETOS TARGETARCH
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -o /out/app ./cmd/server

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=builder /out/app /app
ENTRYPOINT ["/app"]`,
        },
        note: '--push pushes directly to a registry because local Docker Engine without containerd image store cannot hold a multi-arch manifest list via --load.',
      },
    ],
    quickCommands: [
      { cmd: 'docker buildx ls', purpose: 'List builders and supported CPU platforms' },
      { cmd: 'docker buildx build --platform linux/amd64,linux/arm64 --push .', purpose: 'Publish a multi-arch image index' },
      { cmd: 'docker buildx imagetools inspect <image>', purpose: 'Verify platform digests in a tag' },
    ],
  },
  {
    id: 'buildkit-secrets-bake',
    title: 'BuildKit Secrets, Caches, Heredocs & Bake',
    level: 'Advanced',
    readMinutes: 7,
    relatedChapter: 'Chapter 03: Images',
    relatedLessonUrl: '/docs/03-docker-images/20-docker-image-build-process',
    summary:
      'Keep private tokens and SSH keys out of image layers using BuildKit secret mounts, speed up builds with cache mounts, inline scripts with heredocs, and coordinate builds with Bake.',
    whenToUse:
      'When installing private npm/pip/Git dependencies during docker build, or orchestrating builds across multiple Dockerfiles cleanly.',
    sections: [
      {
        heading: 'Secret Mounts, SSH Forwarding, and Persistent Package Caches',
        explanation:
          'Passing --build-arg NPM_TOKEN=... burns the secret into image history (`docker history`) even if you delete a file later in another RUN instruction. BuildKit --mount=type=secret mounts credentials ephemerally in memory for a single RUN step only. Similarly, --mount=type=cache keeps /root/.npm or pip wheels cached across rebuilds without bloating the final image layer.',
        code: {
          language: 'dockerfile',
          filename: 'Dockerfile.buildkit',
          code: `# syntax=docker/dockerfile:1
FROM python:3.12-slim AS builder
WORKDIR /app
COPY requirements.txt .

# Secret file never touches any layer; cache persists across builds
RUN --mount=type=secret,id=pip_netrc,target=/root/.netrc \
    --mount=type=cache,target=/root/.cache/pip \
    pip install -r requirements.txt

# Inline multi-line script without chaining && \ or extra .sh files
RUN <<EOF
useradd --create-home --shell /bin/sh appuser
mkdir -p /app/data
chown -R appuser:appuser /app
EOF`,
        },
        note: 'Invoke this build with: docker build --secret id=pip_netrc,src=$HOME/.netrc -t myapp:latest .',
      },
      {
        heading: 'Declarative Multi-Image Builds with docker buildx bake',
        explanation:
          'When a monorepo builds api, worker, and nginx images with shared tags, platforms, and build args, maintaining a long shell script becomes brittle. A docker-bake.hcl (or compose.yaml) file lets Buildx resolve a shared dependency graph and build targets in parallel.',
        code: {
          language: 'hcl',
          filename: 'docker-bake.hcl',
          code: `variable "TAG" {
  default = "dev"
}

group "default" {
  targets = ["api", "worker"]
}

target "api" {
  context    = "./api"
  dockerfile = "Dockerfile"
  platforms  = ["linux/amd64", "linux/arm64"]
  tags       = ["ghcr.io/acme/api:\${TAG}"]
}`,
        },
      },
    ],
    quickCommands: [
      { cmd: 'docker build --secret id=mysec,src=./secret.txt .', purpose: 'Mount an ephemeral build secret without leaking into layers' },
      { cmd: 'docker build --ssh default .', purpose: 'Forward your SSH agent for private Git clones during build' },
      { cmd: 'docker buildx bake', purpose: 'Build all targets declared in docker-bake.hcl in parallel' },
    ],
  },
  {
    id: 'compose-advanced',
    title: 'Compose Profiles, Include, Extends & Live Watch',
    level: 'Intermediate',
    readMinutes: 6,
    relatedChapter: 'Chapter 07: Docker Compose',
    relatedLessonUrl: '/docs/07-docker-compose/60-development-vs-production-compose',
    summary:
      'Keep large compose.yaml setups clean using optional profiles, modular include files, DRY extends templates, and automatic file sync with docker compose watch.',
    whenToUse:
      'When your stack grows past 4 services, or when switching from manual bind mounts to fast hot-reloading workflows.',
    sections: [
      {
        heading: 'Toggle Optional Tools with Compose Profiles and Include',
        explanation:
          'Developers rarely need Prometheus, Mailpit, or database admin UIs running on every `docker compose up`. Assigning `profiles: ["tools"]` skips those services by default until requested with `--profile tools`. For multi-team stacks, `include:` splits independent subsystems into separate compose files without fragile `-f` flag ordering.',
        code: {
          language: 'yaml',
          filename: 'compose.yaml',
          code: `include:
  - ./infra/observability.compose.yaml

services:
  api:
    build: ./api
    ports:
      - "3000:3000"
    develop:
      watch:
        - action: sync
          path: ./api/src
          target: /app/src
        - action: rebuild
          path: ./api/package.json

  adminer:
    image: adminer:4
    profiles: ["debug"]
    ports:
      - "8081:8080"`,
        },
      },
      {
        heading: 'Live Development Without Full Bind-Mount Friction',
        explanation:
          'Running `docker compose watch` monitors host files declared under `develop.watch`. Source code edits use `action: sync` to copy changed files directly into the running container, avoiding macOS/Windows bind-mount file-sharing latency, while dependency lockfile changes trigger `action: rebuild` automatically.',
        code: {
          language: 'bash',
          filename: 'compose-workflows.sh',
          code: `# Start core services with live file sync & auto-rebuild
docker compose watch

# Also start optional services tagged with the debug profile
docker compose --profile debug up -d`,
        },
      },
    ],
    quickCommands: [
      { cmd: 'docker compose watch', purpose: 'Sync source edits and rebuild images on dependency changes' },
      { cmd: 'docker compose --profile debug up -d', purpose: 'Start default services plus services in the debug profile' },
      { cmd: 'docker compose config', purpose: 'Print the fully merged and interpolated Compose configuration' },
    ],
  },
  {
    id: 'isolation-signing-deploy',
    title: 'Rootless Runtimes, Cosign Signing & Production Rollouts',
    level: 'Production',
    readMinutes: 8,
    relatedChapter: 'Chapter 08 & 09: Security & Production',
    relatedLessonUrl: '/docs/08-docker-security/61-docker-security-architecture',
    summary:
      'Harden hosts with userns-remap, rootless Docker, or microVM sandboxes (gVisor/Kata), sign images with Cosign, and understand Blue-Green rollouts and managed orchestrators.',
    whenToUse:
      'When preparing multi-tenant workloads, regulated production clusters, or moving from a single-VM Compose stack to zero-downtime orchestration.',
    sections: [
      {
        heading: 'Stronger Kernel Isolation: Rootless, userns-remap, gVisor & Kata',
        explanation:
          'Standard Docker runs `dockerd` as host root, sharing one Linux kernel across containers. Enabling `userns-remap` maps UID 0 inside containers to an unprivileged high UID (such as 100000) on the host. Rootless Docker goes further by running the daemon itself as a regular host user. For untrusted third-party code, alternate OCI runtimes replace runc: gVisor (`runsc`) intercepts syscalls in user-space, while Kata Containers wraps each pod in a tiny hardware-virtualized microVM.',
        code: {
          language: 'json',
          filename: '/etc/docker/daemon.json',
          code: `{
  "userns-remap": "default",
  "no-new-privileges": true,
  "runtimes": {
    "runsc": {
      "path": "/usr/local/bin/runsc"
    }
  }
}`,
        },
      },
      {
        heading: 'Supply Chain Signing with Cosign & Blue-Green Reverse Proxy Rollouts',
        explanation:
          'Vulnerability scanners like Trivy catch known CVEs, while cryptographic signing proves an image actually came from your CI pipeline and was not tampered with in the registry. Cosign attaches an OIDC-backed signature to the image digest. On single-server production hosts, avoid downtime from `docker compose up -d` port conflicts by keeping a reverse proxy (Caddy or Traefik) in front of alternating `api-blue` and `api-green` containers before draining the old color.',
        code: {
          language: 'bash',
          filename: 'sign-and-verify.sh',
          code: `# Always sign and verify by immutable digest (@sha256:...), not mutable tag
DIGEST="ghcr.io/acme/api@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
cosign sign "$DIGEST"
cosign verify --certificate-identity-regexp="github.com/acme/.*" "$DIGEST"`,
        },
        note: 'When a single host is no longer enough, Compose concepts map directly to managed platforms: Compose services become ECS Task Definitions / Kubernetes Deployments, Compose networks map to VPC Security Groups / Kubernetes Services, and secrets move to cloud secret managers.',
      },
    ],
    quickCommands: [
      { cmd: 'dockerd-rootless-setuptool.sh install', purpose: 'Install rootless Docker daemon running without host root' },
      { cmd: 'cosign sign <image@sha256:...>', purpose: 'Cryptographically sign a pushed OCI image digest' },
      { cmd: 'docker run --runtime=runsc --rm alpine', purpose: 'Run a container inside gVisor user-space kernel sandbox' },
    ],
  },
];
