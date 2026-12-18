export type GuideLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Production';
export type GuideCategory =
  | 'Installation'
  | 'Networking'
  | 'Storage'
  | 'Security'
  | 'Docker Compose'
  | 'Production'
  | 'Troubleshooting';

export const GUIDE_CATEGORIES: GuideCategory[] = [
  'Installation',
  'Networking',
  'Storage',
  'Security',
  'Docker Compose',
  'Production',
  'Troubleshooting',
];

export function getGuideCategory(guideId: string): GuideCategory {
  switch (guideId) {
    case 'install-docker':
    case 'hello-world':
    case 'docker-desktop-vs-engine':
    case 'contexts-and-alternatives':
      return 'Installation';
    case 'docker-networking-troubleshooting':
      return 'Networking';
    case 'docker-volume-backup-and-restore':
      return 'Storage';
    case 'linux-docker-permissions':
    case 'buildkit-secrets-bake':
      return 'Security';
    case 'installing-docker-compose':
    case 'compose-advanced':
      return 'Docker Compose';
    case 'common-installation-errors':
    case 'troubleshooting-playbook':
      return 'Troubleshooting';
    default:
      return 'Production';
  }
}

export function getGuideUrl(guideId: string): string {
  return `/guides/${guideId}`;
}

export interface GuideCodeSnippet {
  code: string;
  language: string;
  filename?: string;
}

export interface GuideSection {
  heading: string;
  explanation: string;
  code?: GuideCodeSnippet;
  expectedOutput?: string;
  note?: string;
}

export interface GuideQuickCommand {
  cmd: string;
  purpose: string;
}

export interface GuideCheckpoint {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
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
  prerequisites?: string[];
  learningObjectives?: string[];
  hasOsSelector?: boolean;
  diagramId?: 'hello-world';
  sections: GuideSection[];
  troubleshooting?: { symptom: string; fix: string }[];
  quickCommands: GuideQuickCommand[];
  checkpoint?: GuideCheckpoint;
}

export const FIELD_GUIDES: FieldGuide[] = [
  {
    id: 'install-docker',
    title: 'Install Docker on Your Operating System',
    level: 'Beginner',
    readMinutes: 10,
    relatedChapter: 'Chapter 02: Fundamentals',
    relatedLessonUrl: '/docs/docker-fundamentals/docker-installation-architecture',
    summary:
      'Step-by-step official installation instructions for Windows (WSL2 + Docker Desktop), macOS Apple Silicon and Intel, Ubuntu, Debian, Fedora, and RHEL-based distributions.',
    whenToUse:
      'When setting up Docker for the first time on your laptop or configuring a clean Linux workstation or VM.',
    prerequisites: [
      '64-bit operating system with virtualization enabled (for Windows/macOS VMs)',
      'Administrator or sudo privileges to install packages and start the Docker service',
    ],
    learningObjectives: [
      'Pick the official Docker installation route for your operating system',
      'Start the Docker daemon and verify CLI-to-Engine communication with docker version',
      'Resolve the most common socket permission and WSL2 setup errors',
    ],
    hasOsSelector: true,
    sections: [
      {
        heading: 'Linux Native vs Desktop VM Architecture',
        explanation:
          'Containers rely on Linux kernel namespaces and cgroups. On Ubuntu, Debian, Fedora, or RHEL, Docker Engine runs directly on the host Linux kernel. On Windows and macOS, Docker runs inside a lightweight Linux VM (WSL2 on Windows; Apple Virtualization / LinuxKit on macOS) so standard Docker images run identically everywhere.',
        note: 'Select your exact operating system below to see verified installation commands, verification output, and OS-specific troubleshooting.',
      },
    ],
    quickCommands: [
      { cmd: 'docker version', purpose: 'Confirm both Client and Server (Engine) versions respond' },
      { cmd: 'docker compose version', purpose: 'Verify Docker Compose V2 plugin is installed' },
      { cmd: 'docker run --rm hello-world', purpose: 'Verify registry pull and container startup' },
    ],
    checkpoint: {
      question: 'Why do Windows and macOS require a lightweight Linux VM behind Docker while Ubuntu does not?',
      options: [
        'Windows and macOS kernels do not natively provide Linux namespaces, cgroups, and OverlayFS.',
        'Ubuntu does not support Docker images above 50 MB.',
        'Docker Desktop disables container isolation on Linux hosts.',
      ],
      correctIndex: 0,
      explanation:
        'Standard Docker containers are Linux processes. Ubuntu already runs a Linux kernel natively, whereas Windows and macOS host a slim Linux VM behind the Docker socket.',
    },
  },
  {
    id: 'hello-world',
    title: 'Run Your First Container: Hello World Step by Step',
    level: 'Beginner',
    readMinutes: 7,
    relatedChapter: 'Chapter 02: Fundamentals',
    relatedLessonUrl: '/docs/docker-fundamentals/docker-container-lifecycle',
    summary:
      'Trace docker version, docker pull hello-world, docker images, docker run hello-world, and docker ps -a to understand exactly what happens behind the scenes.',
    whenToUse:
      'Right after installing Docker, when you want to verify everything works AND understand every internal message printed on screen.',
    prerequisites: [
      'Docker Desktop or Docker Engine installed and running on your machine',
    ],
    learningObjectives: [
      'Verify both client and daemon responsiveness with docker version',
      'Distinguish between pulling an image (docker pull) and running a container (docker run)',
      'Inspect exited containers using docker ps -a and understand exit status 0',
    ],
    diagramId: 'hello-world',
    sections: [
      {
        heading: '1. Verify Client and Engine Connection (docker version)',
        explanation:
          'Before running containers, confirm your terminal CLI can talk to the running Docker daemon over /var/run/docker.sock (or Docker Desktop pipe). Notice docker version prints two sections: Client and Server.',
        code: {
          language: 'bash',
          filename: 'step1-version.sh',
          code: 'docker version',
        },
        expectedOutput: `Client: Docker Engine - Community
 Version:           27.x.x
Server: Docker Engine - Community
 Engine:
  Version:          27.x.x
  OS/Arch:          linux/amd64`,
      },
      {
        heading: '2. Pull and Inspect the Local Image (docker pull + docker images)',
        explanation:
          'An image is a read-only packaged blueprint. Running docker pull downloads hello-world:latest from Docker Hub into local image storage. Running docker images shows its repository, tag, ID, and tiny size (~13 KB).',
        code: {
          language: 'bash',
          filename: 'step2-pull-images.sh',
          code: `docker pull hello-world
docker images hello-world`,
        },
        expectedOutput: `REPOSITORY    TAG       IMAGE ID       CREATED        SIZE
hello-world   latest    d2c94e258dcb   18 months ago  13.3kB`,
      },
      {
        heading: '3. Create, Execute, and Inspect Container Exit (docker run + docker ps -a)',
        explanation:
          'docker run hello-world asks dockerd to create a container via containerd + runc, execute its single compiled program (which prints the welcome message to stdout), and stop with exit code 0. Because the process finished, plain docker ps hides it, while docker ps -a reveals the Exited (0) container.',
        code: {
          language: 'bash',
          filename: 'step3-run-and-ps.sh',
          code: `docker run hello-world
docker ps -a`,
        },
        expectedOutput: `Hello from Docker!
This message shows that your installation appears to be working correctly.

CONTAINER ID   IMAGE         COMMAND    CREATED         STATUS                     NAMES
8f2b1c4e9d1a   hello-world   "/hello"   4 seconds ago   Exited (0) 3 seconds ago   serene_darwin`,
      },
    ],
    troubleshooting: [
      {
        symptom: 'Cannot connect to the Docker daemon during docker run hello-world',
        fix: 'Start Docker Desktop (macOS/Windows) or run `sudo systemctl start docker` (Linux) before issuing CLI commands.',
      },
      {
        symptom: 'Error response from daemon: Get "https://registry-1.docker.io/v2/": dial tcp: lookup timeout',
        fix: 'Check corporate proxy / VPN DNS settings or configure proxy env vars inside Docker Desktop -> Resources -> Proxies.',
      },
    ],
    quickCommands: [
      { cmd: 'docker version', purpose: 'Verify CLI client and Engine server API respond cleanly' },
      { cmd: 'docker pull hello-world', purpose: 'Download the hello-world image without starting a container' },
      { cmd: 'docker images', purpose: 'List locally cached read-only images' },
      { cmd: 'docker ps -a', purpose: 'List running AND exited containers with exit codes' },
    ],
    checkpoint: {
      question: 'After `docker run hello-world` prints its message, why does plain `docker ps` show zero containers?',
      options: [
        'Plain docker ps only lists currently running containers; hello-world exited with status 0, so use docker ps -a.',
        'docker run automatically deletes every container when it finishes.',
        'hello-world runs on Docker Hub servers rather than locally.',
      ],
      correctIndex: 0,
      explanation:
        'A container stays alive only while its main process (PID 1) runs. Once /hello prints to stdout and exits 0, the stopped container appears under `docker ps -a`.',
    },
  },
  {
    id: 'docker-desktop-vs-engine',
    title: 'Docker Desktop vs Docker Engine',
    level: 'Beginner',
    readMinutes: 5,
    relatedChapter: 'Chapter 02: Fundamentals',
    relatedLessonUrl: '/docs/docker-fundamentals/docker-installation-architecture',
    summary:
      'Clarify the difference between open-source Docker Engine on Linux servers and the Docker Desktop application for macOS and Windows developers.',
    whenToUse:
      'When teammates confuse Docker Desktop licensing or ask why cloud Linux servers only install docker-ce instead of Docker Desktop.',
    learningObjectives: [
      'Understand what components belong to Docker Engine vs Docker Desktop',
      'Choose the right setup for laptops, CI runners, and production EC2/VPS hosts',
    ],
    sections: [
      {
        heading: 'Core Engine vs Integrated Desktop Wrapper',
        explanation:
          'Docker Engine (docker-ce) is the Linux daemon, CLI, Buildx, and Compose V2 runtime installed directly on Ubuntu, Debian, Fedora, or RHEL servers with no GUI. Docker Desktop bundles Docker Engine inside a managed Linux VM along with GUI dashboards, VirtioFS file sharing, credential helpers, and commercial team governance for macOS and Windows.',
        note: 'Inside CI runners and AWS EC2 production servers, always run native Docker Engine (or containerd) directly rather than Docker Desktop.',
      },
    ],
    quickCommands: [
      { cmd: 'docker info --format "{{.OperatingSystem}}"', purpose: 'Check whether your daemon runs in Docker Desktop VM or native Linux' },
      { cmd: 'docker context ls', purpose: 'Inspect which Docker Engine endpoint (default, desktop-linux, or remote SSH) is active' },
    ],
  },
  {
    id: 'installing-docker-compose',
    title: 'Installing & Verifying Docker Compose V2',
    level: 'Beginner',
    readMinutes: 5,
    relatedChapter: 'Chapter 07: Docker Compose',
    relatedLessonUrl: '/docs/docker-compose/why-docker-compose-exists',
    summary:
      'Install the modern Go-based `docker compose` CLI plugin cleanly and retire the legacy V1 Python `docker-compose` binary.',
    whenToUse:
      'When `docker compose` returns "docker: \'compose\' is not a docker command" on a fresh Linux server.',
    sections: [
      {
        heading: 'Install docker-compose-plugin Cleanly',
        explanation:
          'Compose V2 is written in Go and ships as a native subcommand plugin (`docker compose`, with a space) rather than the deprecated V1 Python binary (`docker-compose`, hyphenated). Docker Desktop includes Compose V2 out of the box; on Linux servers install the official `docker-compose-plugin` package.',
        code: {
          language: 'bash',
          filename: 'install-compose-v2.sh',
          code: `# Ubuntu / Debian
sudo apt-get update && sudo apt-get install -y docker-compose-plugin

# Fedora / RHEL
sudo dnf install -y docker-compose-plugin

# Verify installation
docker compose version`,
        },
        expectedOutput: 'Docker Compose version v2.29.x',
      },
    ],
    quickCommands: [
      { cmd: 'docker compose version', purpose: 'Verify Compose V2 CLI plugin availability' },
      { cmd: 'which docker-compose', purpose: 'Check if deprecated V1 binary is still shadowed in PATH' },
    ],
  },
  {
    id: 'linux-docker-permissions',
    title: 'Docker Permissions on Linux & Socket Safety',
    level: 'Beginner',
    readMinutes: 5,
    relatedChapter: 'Chapter 08: Security',
    relatedLessonUrl: '/docs/docker-security/root-vs-non-root-containers',
    summary:
      'Run Docker commands without sudo safely, fix permission denied errors on /var/run/docker.sock, and understand why socket access equals root.',
    whenToUse:
      'When Ubuntu or Fedora prints "Got permission denied while trying to connect to the Docker daemon socket".',
    sections: [
      {
        heading: 'Adding Your Linux User to the docker Group',
        explanation:
          'By default /var/run/docker.sock is owned by root:docker. Adding your user to the `docker` group avoids typing `sudo docker` on every workstation command. However, remember anyone able to talk to docker.sock can bind-mount `/` and gain host root, so grant `docker` group membership only to trusted administrators (or use Rootless Docker on shared machines).',
        code: {
          language: 'bash',
          filename: 'linux-docker-group.sh',
          code: `sudo groupadd -f docker
sudo usermod -aG docker "$USER"
newgrp docker

# Verify non-sudo execution
docker run --rm hello-world`,
        },
      },
    ],
    quickCommands: [
      { cmd: 'groups $USER', purpose: 'Confirm docker appears in active shell groups' },
      { cmd: 'ls -l /var/run/docker.sock', purpose: 'Inspect daemon Unix socket ownership and mode' },
    ],
  },
  {
    id: 'docker-hub-publishing',
    title: 'Docker Hub Account & Publishing Your Image',
    level: 'Beginner',
    readMinutes: 6,
    relatedChapter: 'Chapter 02: Fundamentals',
    relatedLessonUrl: '/docs/docker-fundamentals/docker-hub-workflow',
    summary:
      'Authenticate safely with scoped Personal Access Tokens, tag local builds with your namespace, and push reproducible images to Docker Hub or GHCR.',
    whenToUse:
      'When you are ready to move a locally built image onto a cloud server or share it across CI/CD pipelines.',
    sections: [
      {
        heading: 'Authenticate with an Access Token & Push Tagged Builds',
        explanation:
          'Never use your main account password in scripts or CI. Generate a scoped Personal Access Token in Docker Hub -> Account Settings -> Security, pass it via `--password-stdin`, tag your image as `<namespace>/<repo>:<tag>`, and run `docker push`.',
        code: {
          language: 'bash',
          filename: 'hub-publish.sh',
          code: `# Authenticate cleanly without leaving passwords in shell history
echo "$DOCKER_PAT" | docker login -u yourusername --password-stdin

# Tag local image with your Docker Hub username and semantic version
docker build -t yourusername/orders-api:1.0.0 .
docker push yourusername/orders-api:1.0.0`,
        },
      },
    ],
    quickCommands: [
      { cmd: 'docker login', purpose: 'Authenticate CLI credentials cleanly for registry pushes' },
      { cmd: 'docker tag <src> <user>/<repo>:<tag>', purpose: 'Attach a registry destination tag to an existing image' },
      { cmd: 'docker push <user>/<repo>:<tag>', purpose: 'Upload missing compressed layers and image manifest' },
    ],
  },
  {
    id: 'common-installation-errors',
    title: 'Common Docker Installation & Daemon Errors',
    level: 'Beginner',
    readMinutes: 6,
    relatedChapter: 'Chapter 04: Containers',
    relatedLessonUrl: '/docs/docker-containers/container-creation-flow',
    summary:
      'Quick solutions for the top installation, WSL2 virtualization, systemd socket, and Linux firewall errors beginners hit on day one.',
    whenToUse:
      'When a fresh install fails to start or a first container refuses network or disk access.',
    sections: [
      {
        heading: 'Top 5 Day-One Fixes',
        explanation:
          'Most installation failures boil down to four root causes: (1) daemon service not started (`systemctl start docker` or Docker Desktop closed), (2) missing `/var/run/docker.sock` group permissions, (3) outdated WSL2 kernel or disabled BIOS virtualization (VT-x / SVM) on Windows, or (4) old unofficial `docker.io` / `podman-docker` packages conflicting with official `docker-ce`.',
      },
    ],
    troubleshooting: [
      {
        symptom: 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock',
        fix: 'Ensure Docker Desktop is running, or run `sudo systemctl enable --now docker` on Linux.',
      },
      {
        symptom: 'Docker Desktop failed to start: WSL 2 kernel update required',
        fix: 'Run `wsl --update` and `wsl --set-default-version 2` inside an elevated PowerShell prompt.',
      },
      {
        symptom: 'Hardware assisted virtualization and data execution protection must be enabled in BIOS',
        fix: 'Reboot into UEFI/BIOS setup and enable Intel VT-x / AMD SVM virtualization.',
      },
      {
        symptom: 'dial tcp: lookup registry-1.docker.io: temporary failure in name resolution',
        fix: 'Check VPN/proxy DNS rules or add explicit DNS servers (`"dns": ["1.1.1.1", "8.8.8.8"]`) in `/etc/docker/daemon.json`.',
      },
    ],
    quickCommands: [
      { cmd: 'sudo journalctl -u docker -n 50 --no-pager', purpose: 'Inspect Linux Docker daemon startup errors' },
      { cmd: 'docker context ls', purpose: 'Confirm CLI is targeting the active local socket' },
    ],
  },
  {
    id: 'contexts-and-alternatives',
    title: 'Docker Desktop Alternatives & Multi-Host Contexts',
    level: 'Beginner',
    readMinutes: 6,
    relatedChapter: 'Chapter 02: Fundamentals',
    relatedLessonUrl: '/docs/docker-fundamentals/docker-installation-architecture',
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
    relatedLessonUrl: '/docs/docker-containers/container-lifecycle',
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
    relatedLessonUrl: '/docs/docker-images/image-tagging-strategy',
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
docker buildx build \\
  --platform linux/amd64,linux/arm64 \\
  -t ghcr.io/acme/api:1.4.0 \\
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
    relatedLessonUrl: '/docs/docker-images/docker-image-build-process',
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
RUN --mount=type=secret,id=pip_netrc,target=/root/.netrc \\
    --mount=type=cache,target=/root/.cache/pip \\
    pip install -r requirements.txt

# Inline multi-line script without chaining && \\ or extra .sh files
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
    relatedLessonUrl: '/docs/docker-compose/development-vs-production-compose',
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
    relatedLessonUrl: '/docs/docker-security/docker-security-architecture',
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
  {
    id: 'docker-networking-troubleshooting',
    title: 'Docker Networking Troubleshooting Playbook',
    level: 'Intermediate',
    readMinutes: 9,
    relatedChapter: 'Chapter 05: Docker Networking',
    relatedLessonUrl: '/docs/docker-networking/docker-network-inspection',
    summary:
      'Step-by-step diagnostic workflow for Connection refused, container DNS failures on 127.0.0.11, loopback binding bugs, and cross-network isolation.',
    whenToUse:
      'When browser requests time out, two services in the same Compose stack cannot resolve each other by name, or published host ports refuse connections.',
    prerequisites: [
      'Basic familiarity with docker run, published ports (-p), and bridge networks',
      'At least one running container or Docker Compose stack to inspect',
    ],
    learningObjectives: [
      'Spot when an app listens only on 127.0.0.1 inside the container instead of 0.0.0.0',
      'Inspect container-to-container DNS (127.0.0.11) from an ephemeral diagnostic sidecar',
      'Separate default bridge behavior from user-defined bridge service discovery',
    ],
    sections: [
      {
        heading: 'Step 1: Verify Port Bindings and Listening Interfaces Inside the Container',
        explanation:
          'When `curl http://localhost:8080` returns `Connection refused` or `Empty reply from server` even though `-p 8080:3000` is set, check two things: confirm Docker mapped the host port with `docker port`, and verify the app process inside the container is listening on `0.0.0.0` (all interfaces) rather than container loopback `127.0.0.1`. Forwarding from the host bridge enters through the container `eth0` interface, never `lo`.',
        code: {
          language: 'bash',
          filename: 'inspect-ports.sh',
          code: `# 1. Verify published host bindings
docker port api

# 2. Share the api container network namespace temporarily to inspect live sockets
docker run --rm --network container:api nicolaka/netshoot ss -tlnp`,
        },
        expectedOutput: `3000/tcp -> 0.0.0.0:8080
State    Recv-Q   Send-Q     Local Address:Port      Peer Address:Port
LISTEN   0        511              0.0.0.0:3000           0.0.0.0:*    users:(("node",pid=1,fd=18))`,
        note: 'If `Local Address:Port` shows `127.0.0.1:3000`, host traffic arriving over veth/eth0 is dropped at the container boundary. Update your server host bind config to `0.0.0.0`.',
      },
      {
        heading: 'Step 2: Verify Bridge Membership and Embedded DNS (127.0.0.11)',
        explanation:
          'Docker only activates built-in service DNS on user-defined bridge networks (including Compose default networks). Inspect the network to confirm both containers sit inside the same `Containers` map, then launch a short-lived debug container attached to that network to test name resolution and TCP reachability directly.',
        code: {
          language: 'bash',
          filename: 'verify-dns-bridge.sh',
          code: `# List containers attached to app-net alongside their assigned IPs
docker network inspect app-net --format '{{range .Containers}}{{.Name}} -> {{.IPv4Address}}{{"\\n"}}{{end}}'

# Test Docker embedded DNS + TCP port reachability from an ephemeral sidecar
docker run --rm --network app-net nicolaka/netshoot sh -c "getent hosts db && nc -zv db 5432"`,
        },
        expectedOutput: `api -> 172.19.0.3/16
db -> 172.19.0.2/16
172.19.0.2      db
Connection to db (172.19.0.2) 5432 port [tcp/postgresql] succeeded!`,
      },
      {
        heading: 'Step 3: Diagnose Loopback Confusion & Default Bridge Pitfalls',
        explanation:
          'Each container receives its own isolated Linux network namespace (`CLONE_NEWNET`), meaning `localhost` inside `api` refers strictly to `api` itself and never reaches `db` unless they intentionally share a namespace (`--network container:...`). Likewise, containers attached only to the legacy default `bridge` network cannot resolve each other by name and require migrating onto a named custom bridge (`docker network create`).',
        code: {
          language: 'bash',
          filename: 'fix-network-attachment.sh',
          code: `# Attach an existing container onto app-net without recreating it from scratch
docker network connect app-net worker

# Check whether an upstream host port is reachable from a Linux container (if extra_hosts configured)
docker run --rm --add-host=host.docker.internal:host-gateway curlimages/curl -I http://host.docker.internal:9000`,
        },
      },
    ],
    troubleshooting: [
      {
        symptom: 'Connection refused on http://localhost:8080 despite container status Up',
        fix: 'Verify with `ss -tlnp` that the container process binds to `0.0.0.0:<port>`, not `127.0.0.1:<port>`, and confirm `-p 8080:<containerPort>` targets the exact container listening port.',
      },
      {
        symptom: 'Service DNS lookup returns NXDOMAIN or Could not resolve host: db',
        fix: 'Ensure both containers belong to the same user-defined bridge network (`docker network inspect <net>`). Containers on the default `bridge` cannot resolve container names via DNS.',
      },
      {
        symptom: 'API connects to localhost:5432 locally but fails inside Compose',
        fix: 'Replace `localhost` in the container DB connection string with the Compose service name (`db` or `postgres`), because `localhost` inside a container points back to the API container itself.',
      },
    ],
    quickCommands: [
      { cmd: 'docker port <container>', purpose: 'Verify active host-to-container port mappings' },
      { cmd: 'docker network inspect <net>', purpose: 'List attached containers, IPs, gateway, and subnet CIDR' },
      { cmd: 'docker run --rm --network <net> nicolaka/netshoot sh', purpose: 'Open a full TCP/DNS diagnostic toolkit inside any Docker network' },
    ],
    checkpoint: {
      question: 'Running curl localhost:3000 inside the api container succeeds, yet curl localhost:3000 from the Docker host fails even with -p 3000:3000. What is the most likely cause?',
      options: [
        'The app inside api is bound only to 127.0.0.1:3000 instead of 0.0.0.0:3000, so packets forwarded onto container eth0 are rejected.',
        'Docker Compose disables published ports whenever user-defined bridges are enabled.',
        'Port 3000 is reserved by Docker embedded DNS (127.0.0.11).',
      ],
      correctIndex: 0,
      explanation: 'Published host ports route packets from the Docker bridge to the container eth0 interface. Any process bound strictly to loopback 127.0.0.1 ignores traffic arriving on eth0.',
    },
  },
  {
    id: 'docker-volume-backup-and-restore',
    title: 'Docker Volume Backup, Migration & Restore',
    level: 'Intermediate',
    readMinutes: 8,
    relatedChapter: 'Chapter 06: Docker Volumes and Storage',
    relatedLessonUrl: '/docs/docker-volumes-and-storage/database-backup-and-restore',
    summary:
      'Safely back up named Docker volumes using logical database dumps and clean tar snapshots, migrate data between hosts, and verify volume restores.',
    whenToUse:
      'Before schema migrations, server upgrades, moving stateful services between hosts, or setting up repeatable disaster-recovery backups.',
    prerequisites: [
      'A named Docker volume attached to a database or stateful container',
      'Write access to a host directory where backup archives will be saved',
    ],
    learningObjectives: [
      'Distinguish hot logical database dumps (pg_dump / mongodump) from cold volume tarball snapshots',
      'Archive named volumes cleanly using --volumes-from and relative -C tar paths',
      'Restore and inspect backup archives inside a fresh Docker volume without data loss',
    ],
    sections: [
      {
        heading: 'Step 1: Take Online Logical Dumps While Databases Stay Running',
        explanation:
          'Never copy raw `/var/lib/postgresql/data` or `/data/db` files with `tar` while a database is actively processing writes: buffered memory pages and write-ahead log (WAL) files will be out of sync, risking corrupted restores. When zero downtime is required, use the database engine own logical dump tool inside `docker exec`.',
        code: {
          language: 'bash',
          filename: 'online-db-dump.sh',
          code: `# PostgreSQL custom-format compressed dump (app stays online)
docker exec pg pg_dump -U postgres -Fc appdb > ./pg-appdb-$(date +%F).dump

# Restore into a fresh PostgreSQL container later
docker exec -i pg-new pg_restore -U postgres -d appdb < ./pg-appdb-2026-12-18.dump`,
        },
        expectedOutput: `# ./pg-appdb-2026-12-18.dump created (consistent transactional snapshot)`,
      },
      {
        heading: 'Step 2: Create a Cold Volume Tarball Backup with --volumes-from',
        explanation:
          'For file uploads, static assets, or stopped databases where you want an exact copy of everything in a named volume, stop the writing container first, mount its volumes into a temporary `alpine` container with `--volumes-from`, bind-mount your current host folder to `/backup`, and use `-C` inside `tar` so archived paths stay relative.',
        code: {
          language: 'bash',
          filename: 'tar-volume-backup.sh',
          code: `# 1. Pause writes cleanly
docker stop pg

# 2. Archive the volume contents using relative paths (-C /var/lib/postgresql/data .)
docker run --rm \\
  --volumes-from pg \\
  -v "$(pwd):/backup" \\
  alpine tar czf /backup/pgdata-cold.tar.gz -C /var/lib/postgresql/data .

# 3. Start the container back up immediately
docker start pg`,
        },
        note: 'Using `-C <mountPath> .` prevents storing absolute `/var/lib/...` prefixes inside the archive so restoring later into `/target` places files directly in the root of the new volume.',
      },
      {
        heading: 'Step 3: Restore Into a Fresh Named Volume and Inspect Contents',
        explanation:
          'Create a brand-new named volume, unpack the tarball into its mountpoint using a second short-lived `alpine` container, inspect the top-level files to verify ownership and layout, and attach the new volume to your target container.',
        code: {
          language: 'bash',
          filename: 'tar-volume-restore.sh',
          code: `docker volume create pgdata-restored

docker run --rm \\
  -v pgdata-restored:/target \\
  -v "$(pwd):/backup:ro" \\
  alpine sh -c "tar xzf /backup/pgdata-cold.tar.gz -C /target && ls -la /target"`,
        },
        expectedOutput: `total 128
drwx------ 19 999 ping 4096 Dec 18 06:00 .
drwxr-xr-x  1 root root 4096 Dec 18 06:00 ..
-rw-------  1 999 ping    3 Dec 18 05:50 PG_VERSION
drwx------  6 999 ping 4096 Dec 18 05:50 base`,
      },
    ],
    troubleshooting: [
      {
        symptom: 'Restored volume contains nested /var/lib/postgresql/data inside the mountpoint',
        fix: 'Re-create the archive with `-C /var/lib/postgresql/data .` instead of archiving the absolute path directly, or restore with `--strip-components` matching the extra depth.',
      },
      {
        symptom: 'Database refuses to start after restore due to file ownership mismatch',
        fix: 'Official database images run as non-root numeric UIDs (e.g., `999` or `70`). Keep `tar` numeric ownership intact on Linux hosts and never extract archives as unprivileged Windows/macOS host folders before re-packing.',
      },
      {
        symptom: 'tar: backup.tar.gz: Cannot open: Permission denied on SELinux hosts (Fedora/RHEL)',
        fix: 'Append `:Z` to the host backup bind mount (`-v "$(pwd):/backup:Z"`) so SELinux permits the helper container to write the archive.',
      },
    ],
    quickCommands: [
      { cmd: 'docker volume inspect <name>', purpose: 'Show driver, labels, and host _data mountpoint' },
      { cmd: 'docker run --rm -v vol:/src -v "$(pwd):/out" alpine tar czf /out/vol.tar.gz -C /src .', purpose: 'Export any named volume into a host archive' },
      { cmd: 'docker exec <pg> pg_dump -U postgres -Fc <db> > dump.fc', purpose: 'Create a hot consistent PostgreSQL backup online' },
    ],
    checkpoint: {
      question: 'Why is running tar directly over a live PostgreSQL named volume while the database accepts writes unsafe compared to pg_dump or stopping the container first?',
      options: [
        'tar copies bytes sequentially without database locks, so dirty memory buffers and WAL state can drift mid-copy and corrupt the restored files.',
        'Docker blocks bind mounts from attaching to any container running PostgreSQL.',
        'Named volumes only store temporary files in memory unless pg_dump is executed.',
      ],
      correctIndex: 0,
      explanation: 'Active databases hold uncommitted pages in RAM and split writes across data files and write-ahead logs. Logical tools like pg_dump capture a transactionally consistent snapshot, whereas tar snapshots should only run once the writer is stopped.',
    },
  },
  {
    id: 'docker-deployment-on-aws-ec2',
    title: 'Deploy Docker & Compose to AWS EC2 Ubuntu',
    level: 'Production',
    readMinutes: 11,
    relatedChapter: 'Chapter 09: Production Docker',
    relatedLessonUrl: '/docs/production-docker/docker-deployment-on-aws-ec2',
    summary:
      'Production deployment checklist for AWS EC2 Ubuntu 24.04 LTS: Security Group firewalling, official Docker Engine + Compose V2 installation, log rotation, HTTPS reverse proxy, and safe image updates.',
    whenToUse:
      'When deploying a Dockerized web API, database, and HTTPS reverse proxy onto a single cloud virtual machine such as AWS EC2.',
    prerequisites: [
      'An AWS EC2 Ubuntu 24.04 LTS instance (t3.small or larger recommended for multi-container builds)',
      'SSH key access, public IP or Elastic IP, and a domain name pointing A record to the instance',
    ],
    learningObjectives: [
      'Configure EC2 Security Group rules so databases remain completely isolated from the public internet',
      'Install official Docker Engine and Docker Compose V2 on Ubuntu and enforce JSON log rotation',
      'Terminate HTTPS automatically with Caddy in front of Compose services and perform clean updates',
    ],
    sections: [
      {
        heading: 'Step 1: Lock Down EC2 Security Group & Install Official Docker Engine',
        explanation:
          'Before installing packages, restrict the EC2 Security Group inbound rules to TCP `80` (HTTP redirect), TCP `443` (HTTPS), and TCP `22` (restricted to your admin IP or VPN). Never expose port `5432`, `27017`, or Docker port `2375` in EC2 Security Groups. Then SSH into Ubuntu and install Docker Engine + Compose from Docker official APT repository.',
        code: {
          language: 'bash',
          filename: 'ec2-bootstrap.sh',
          code: `sudo apt-get update && sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \\
$(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \\
sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"`,
        },
        expectedOutput: `# Reconnect SSH so docker group membership activates, then verify:
Docker Compose version v2.29.x`,
      },
      {
        heading: 'Step 2: Configure Daemon Log Rotation & Production Compose Stack',
        explanation:
          'By default Docker `json-file` logs have no size limit and will eventually fill an EC2 EBS disk during noisy crash loops. Add log caps in `/etc/docker/daemon.json`, keep PostgreSQL/MongoDB completely unpublished (no `ports:` block), and terminate HTTPS with a reverse proxy such as Caddy on ports `80`/`443`.',
        code: {
          language: 'yaml',
          filename: 'compose.prod.yaml',
          code: `services:
  proxy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
    depends_on:
      - api

  api:
    image: ghcr.io/your-org/app-api:v1.4.0
    restart: unless-stopped
    env_file:
      - .env.production
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:16-alpine
    restart: unless-stopped
    # Notice: NO ports mapping! Only proxy/api network members can reach db:5432.
    environment:
      POSTGRES_DB: appdb
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      retries: 5

volumes:
  caddy_data:
  pgdata:`,
        },
      },
      {
        heading: 'Step 3: Deploy Versioned Tags & Prune Stale Images Safely',
        explanation:
          'Avoid running `docker build` directly on small production VMs whenever CI can push pre-built versioned images (`v1.4.0` or commit SHAs) to GHCR or Docker Hub. Pull tagged images cleanly, recreate only updated containers, verify health, and reclaim unused image layers without touching named volumes.',
        code: {
          language: 'bash',
          filename: 'ec2-deploy.sh',
          code: `# Apply daemon log caps once (/etc/docker/daemon.json -> max-size: 10m, max-file: 3)
echo '{"log-driver":"json-file","log-opts":{"max-size":"10m","max-file":"3"}}' | sudo tee /etc/docker/daemon.json
sudo systemctl reload docker

# Pull & roll out compose.prod.yaml
docker compose -f compose.prod.yaml pull
docker compose -f compose.prod.yaml up -d --remove-orphans
docker compose -f compose.prod.yaml ps

# Clean dangling layers safely (never pass --volumes in deploy scripts!)
docker image prune -f`,
        },
        note: 'Never run `docker system prune -a --volumes` inside automated deploy scripts, as detached backups or stopped service volumes could be permanently deleted.',
      },
    ],
    troubleshooting: [
      {
        symptom: 'EC2 root disk reaches 100% full (no space left on device)',
        fix: 'Inspect disk usage with `docker system df`. Configure `max-size` / `max-file` in `/etc/docker/daemon.json` and prune unreferenced images with `docker image prune -a --filter "until=168h"`.',
      },
      {
        symptom: 'Domain loads Connection timed out despite docker compose ps showing healthy',
        fix: 'Open TCP 80 and 443 in the EC2 Security Group inbound rules and verify OS UFW/iptables does not drop incoming bridge traffic.',
      },
      {
        symptom: 'External scanners hit database container directly on EC2 public IP',
        fix: 'Remove `ports:` from `db` in `compose.prod.yaml` (or bind strictly `127.0.0.1:5432:5432` for SSH-tunnel-only access) and ensure the EC2 Security Group blocks port 5432.',
      },
    ],
    quickCommands: [
      { cmd: 'docker compose -f compose.prod.yaml up -d --remove-orphans', purpose: 'Start or recreate changed services using production Compose file' },
      { cmd: 'docker system df', purpose: 'Inspect disk space consumed by images, containers, logs, and build cache' },
      { cmd: 'docker compose -f compose.prod.yaml logs -f --tail=100 api', purpose: 'Stream recent live logs from production API container' },
    ],
    checkpoint: {
      question: 'You want your Node API container on EC2 to query PostgreSQL while preventing anyone on the internet from reaching Postgres. What is the safest configuration?',
      options: [
        'Omit the ports section on the db service so Postgres stays reachable only over the internal Compose network, and allow only 80/443/restricted 22 in the EC2 Security Group.',
        'Expose ports: ["5432:5432"] on db so the Node API can dial the public EC2 IP.',
        'Run the database container using --network host for lower latency.',
      ],
      correctIndex: 0,
      explanation: 'Compose services talk directly by service name (`db:5432`) over their shared private bridge network without publishing any port on the host public interface.',
    },
  },
];
