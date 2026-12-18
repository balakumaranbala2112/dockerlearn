export interface GlossaryEntry {
  term: string;
  label: string;
  short: string;
  category: 'Fundamentals' | 'Images' | 'Containers' | 'Networking' | 'Storage' | 'Security' | 'Production';
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  container: {
    term: 'container',
    label: 'Container',
    short: 'A running, isolated copy of your app along with only the libraries it needs, sharing the host computer’s operating system kernel.',
    category: 'Fundamentals',
  },
  image: {
    term: 'image',
    label: 'Docker Image',
    short: 'A read-only, packaged blueprint containing your app code, runtime, and libraries. Think of an image as a recipe and a container as the cooked meal.',
    category: 'Images',
  },
  dockerfile: {
    term: 'dockerfile',
    label: 'Dockerfile',
    short: 'A plain-text recipe listing step-by-step instructions (`FROM`, `COPY`, `RUN`, `CMD`) to build a Docker image.',
    category: 'Images',
  },
  dependency: {
    term: 'dependency',
    label: 'Dependency',
    short: 'Any external package, runtime (like Node.js or Python), or system library that your code needs in order to run.',
    category: 'Fundamentals',
  },
  'configuration-drift': {
    term: 'configuration-drift',
    label: 'Configuration Drift',
    short: 'When two servers that started out identical slowly become different over time because of manual updates, hotfixes, and patches.',
    category: 'Fundamentals',
  },
  hypervisor: {
    term: 'hypervisor',
    label: 'Hypervisor',
    short: 'Software that slices one physical computer into multiple independent Virtual Machines, giving each VM its own virtual CPU, memory, and disk.',
    category: 'Fundamentals',
  },
  kernel: {
    term: 'kernel',
    label: 'Operating System Kernel',
    short: 'The core engine of an operating system that talks directly to hardware (CPU, RAM, disk, network) and schedules running programs.',
    category: 'Fundamentals',
  },
  runtime: {
    term: 'runtime',
    label: 'Runtime',
    short: 'The environment needed to execute code (for example Node.js or Python), or the low-level tool (like runc) that starts containers.',
    category: 'Containers',
  },
  daemon: {
    term: 'daemon',
    label: 'Docker Daemon (dockerd)',
    short: 'The background service running on your machine that builds images, manages networks/volumes, and starts containers when the CLI asks.',
    category: 'Fundamentals',
  },
  registry: {
    term: 'registry',
    label: 'Container Registry',
    short: 'An online library (like Docker Hub or GitHub Container Registry) where you store, share, push, and pull Docker images.',
    category: 'Images',
  },
  namespace: {
    term: 'namespace',
    label: 'Linux Namespace',
    short: 'A Linux kernel feature that hides other processes, files, and networks so each container thinks it has the machine to itself.',
    category: 'Containers',
  },
  cgroup: {
    term: 'cgroup',
    label: 'Control Group (cgroup)',
    short: 'A Linux kernel feature that caps how much CPU, memory, and disk bandwidth a container is allowed to use.',
    category: 'Containers',
  },
  overlayfs: {
    term: 'overlayfs',
    label: 'OverlayFS',
    short: 'A filesystem that stacks read-only image layers beneath one thin writable container layer so files appear merged in one folder.',
    category: 'Images',
  },
  abi: {
    term: 'abi',
    label: 'ABI (Application Binary Interface)',
    short: 'The low-level binary contract between compiled programs and system libraries (like OpenSSL or glibc). If versions mismatch, programs crash.',
    category: 'Fundamentals',
  },
  oci: {
    term: 'oci',
    label: 'OCI (Open Container Initiative)',
    short: 'The open industry standard defining how container images are packaged and how container runtimes start them.',
    category: 'Fundamentals',
  },
  volume: {
    term: 'volume',
    label: 'Docker Volume',
    short: 'Persistent storage managed by Docker outside the container so database files survive even if you delete and replace the container.',
    category: 'Storage',
  },
  'port-mapping': {
    term: 'port-mapping',
    label: 'Port Mapping',
    short: 'Forwarding traffic from a port on your computer (like `8080`) to a port inside a container (like `80`) using `-p 8080:80`.',
    category: 'Networking',
  },
  cli: {
    term: 'cli',
    label: 'Docker CLI (docker)',
    short: 'The command-line tool where you type commands like `docker run` or `docker ps`. It translates what you type into API requests for the Docker daemon.',
    category: 'Fundamentals',
  },
  containerd: {
    term: 'containerd',
    label: 'containerd',
    short: 'The container supervisor service underneath `dockerd` that downloads image blobs, prepares filesystem layers, and tracks running containers.',
    category: 'Fundamentals',
  },
  runc: {
    term: 'runc',
    label: 'runc',
    short: 'The short-lived low-level tool that asks the Linux kernel for isolation (namespaces and cgroups), starts the app inside, and immediately exits.',
    category: 'Containers',
  },
  socket: {
    term: 'socket',
    label: 'Unix Socket (docker.sock)',
    short: 'A local inter-process communication file (`/var/run/docker.sock`) allowing the Docker CLI to send HTTP requests to `dockerd` without using TCP networking.',
    category: 'Fundamentals',
  },
  manifest: {
    term: 'manifest',
    label: 'Image Manifest',
    short: 'A JSON table of contents listing an image’s configuration file, exact layer digests, and supported CPU architectures (such as `amd64` and `arm64`).',
    category: 'Images',
  },
  digest: {
    term: 'digest',
    label: 'SHA-256 Digest',
    short: 'A unique cryptographic fingerprint of an image or layer’s exact bytes (`sha256:...`). Even a tiny change produces a completely different digest.',
    category: 'Images',
  },
  'pid-1': {
    term: 'pid-1',
    label: 'PID 1 (Main Container Process)',
    short: 'The primary foreground process launched when a container starts. If PID 1 finishes or crashes, the container stops right away.',
    category: 'Containers',
  },
  sigterm: {
    term: 'sigterm',
    label: 'SIGTERM & SIGKILL',
    short: 'Linux shutdown signals: `SIGTERM` politely asks an app to finish requests and close cleanly, while `SIGKILL` terminates it immediately.',
    category: 'Containers',
  },
  wsl2: {
    term: 'wsl2',
    label: 'WSL 2',
    short: 'Windows Subsystem for Linux 2: a lightweight Linux kernel utility VM built into Windows so Docker can run Linux containers smoothly.',
    category: 'Fundamentals',
  },
  'build-context': {
    term: 'build-context',
    label: 'Build Context',
    short: 'The folder of local files sent to the Docker builder when you run `docker build`. `COPY` instructions can only read paths inside this folder.',
    category: 'Images',
  },
  dockerignore: {
    term: 'dockerignore',
    label: '.dockerignore',
    short: 'A rule file (similar to `.gitignore`) telling Docker which heavy folders (`node_modules`, `.git`) and secrets (`.env`) to skip before uploading the build context.',
    category: 'Images',
  },
  'cache-invalidation': {
    term: 'cache-invalidation',
    label: 'Cache Invalidation',
    short: 'When a modified line or changed file forces Docker to re-run that Dockerfile step, and every single instruction written below it.',
    category: 'Images',
  },
  'multi-stage': {
    term: 'multi-stage',
    label: 'Multi-Stage Build',
    short: 'A Dockerfile with multiple `FROM` steps: compile or bundle in a rich builder stage, then copy only the finished artifact into a tiny final image.',
    category: 'Images',
  },
  distroless: {
    term: 'distroless',
    label: 'Distroless Image',
    short: 'A stripped-down runtime image containing your app dependencies without a shell (`/bin/sh`), package manager, or extra Linux tools.',
    category: 'Images',
  },
  'image-tag': {
    term: 'image-tag',
    label: 'Image Tag',
    short: 'A mutable label (such as `:1.8.4` or `:latest`) attached to an image digest, similar to a Git branch pointer.',
    category: 'Images',
  },
  buildkit: {
    term: 'buildkit',
    label: 'BuildKit',
    short: 'Docker’s modern build engine that builds independent stages in parallel, mounts caches/secrets cleanly, and speeds up rebuilds.',
    category: 'Images',
  },
  'exec-form': {
    term: 'exec-form',
    label: 'JSON Exec Form',
    short: 'Writing `CMD` or `ENTRYPOINT` as `["node", "server.js"]` so Docker launches your app directly as PID 1 instead of wrapping it inside a shell.',
    category: 'Images',
  },
  'zombie-process': {
    term: 'zombie-process',
    label: 'Zombie Process',
    short: 'A finished child process whose entry remains in the OS process table because its parent (usually PID 1) has not yet called `wait()` to collect its exit status.',
    category: 'Containers',
  },
  tini: {
    term: 'tini',
    label: 'tini (--init)',
    short: 'A lightweight 15 KB init process injected via `docker run --init` that sits at PID 1, reaps orphaned zombie processes, and forwards signals cleanly to your app.',
    category: 'Containers',
  },
  'veth-pair': {
    term: 'veth-pair',
    label: 'veth Pair',
    short: 'A virtual Ethernet patch cable connecting two Linux network namespaces: one end becomes `eth0` inside the container, and the other plugs into a Docker bridge.',
    category: 'Networking',
  },
  seccomp: {
    term: 'seccomp',
    label: 'seccomp-bpf',
    short: 'A Linux kernel syscall filter enabled by default in Docker that blocks roughly 44 dangerous system calls (like `reboot` or kernel module loading) inside containers.',
    category: 'Security',
  },
  'oom-killer': {
    term: 'oom-killer',
    label: 'OOM Killer',
    short: 'The Linux kernel Out-Of-Memory killer that terminates a container with exit code `137` if it exceeds its configured `--memory` cgroup cap.',
    category: 'Containers',
  },
  'log-rotation': {
    term: 'log-rotation',
    label: 'Log Rotation',
    short: 'Capping log file size and history (`max-size`, `max-file`) so old log chunks automatically rotate out before filling 100% of your server’s hard drive.',
    category: 'Containers',
  },
  'restart-policy': {
    term: 'restart-policy',
    label: 'Restart Policy',
    short: 'A rule (`no`, `on-failure`, `always`, `unless-stopped`) telling Docker when to automatically restart an exited container or start it after a server reboot.',
    category: 'Containers',
  },
  cnm: {
    term: 'cnm',
    label: 'Container Network Model (CNM)',
    short: 'Docker’s portable networking blueprint combining a Sandbox (network stack), Endpoint (virtual plug), and Network (virtual switch/driver).',
    category: 'Networking',
  },
  'linux-bridge': {
    term: 'linux-bridge',
    label: 'Linux Bridge',
    short: 'A virtual Layer-2 Ethernet switch inside the Linux kernel (`docker0` or `br-*`) connecting containers on the same host.',
    category: 'Networking',
  },
  masquerade: {
    term: 'masquerade',
    label: 'NAT / MASQUERADE',
    short: 'Source address translation that rewrites private container IPs (like `172.17.0.2`) into the host’s real IP so internet responses return cleanly.',
    category: 'Networking',
  },
  'docker-dns': {
    term: 'docker-dns',
    label: 'Docker Embedded DNS (127.0.0.11)',
    short: 'The internal DNS server active on user-defined Docker networks that resolves peer container names and `--network-alias` entries automatically.',
    category: 'Networking',
  },
  loopback: {
    term: 'loopback',
    label: 'Loopback (127.0.0.1 / localhost)',
    short: 'Each container’s private self-only network device (`lo`). Binding a server strictly to `127.0.0.1` rejects connections entering from `eth0`.',
    category: 'Networking',
  },
  netshoot: {
    term: 'netshoot',
    label: 'nicolaka/netshoot',
    short: 'A specialized network troubleshooting image (`curl`, `dig`, `ss`, `tcpdump`) you can attach via `--network container:<name>` without modifying app images.',
    category: 'Networking',
  },
  'bind-mount': {
    term: 'bind-mount',
    label: 'Bind Mount',
    short: 'Directly links a specific host file or directory (such as `./src`) into a container (`/app/src`) so edits appear live on both sides.',
    category: 'Storage',
  },
  tmpfs: {
    term: 'tmpfs',
    label: 'tmpfs Mount',
    short: 'An ultra-fast temporary filesystem kept strictly in host RAM rather than disk. Everything in it vanishes the moment the container stops.',
    category: 'Storage',
  },
  'anonymous-volume': {
    term: 'anonymous-volume',
    label: 'Anonymous Volume',
    short: 'A Docker volume given a random 64-character ID instead of a readable name, commonly created automatically when images declare `VOLUME` and you forget `-v name:/path`.',
    category: 'Storage',
  },
  'mount-shadowing': {
    term: 'mount-shadowing',
    label: 'Directory Shadowing',
    short: 'When mounting a folder over `/app` hides whatever files the Dockerfile originally installed there (such as `/app/node_modules`).',
    category: 'Storage',
  },
  'logical-dump': {
    term: 'logical-dump',
    label: 'Logical Dump (pg_dump / mongodump)',
    short: 'An online, consistent database export generated via the database engine protocol so you can back up data cleanly without downtime.',
    category: 'Storage',
  },
  compose: {
    term: 'compose',
    label: 'Docker Compose (compose.yaml)',
    short: 'A declarative YAML file and `docker compose` CLI tool that launches, connects, and stops an entire multi-container application stack with one command.',
    category: 'Production',
  },
  idempotent: {
    term: 'idempotent',
    label: 'Idempotent Operations',
    short: 'Safe to run repeatedly: when you run `docker compose up -d` again, Compose checks what changed and replaces only edited services instead of throwing errors.',
    category: 'Production',
  },
  healthcheck: {
    term: 'healthcheck',
    label: 'HEALTHCHECK Probe',
    short: 'A periodic command inside a container (such as `pg_isready` or `redis-cli ping`) verifying the app is actually ready to accept connections.',
    category: 'Containers',
  },
  interpolation: {
    term: 'interpolation',
    label: 'YAML Interpolation (${VAR})',
    short: 'Replacing `${VAR}` placeholders inside `compose.yaml` using your `.env` file or host shell environment before Compose talks to Docker Engine.',
    category: 'Production',
  },
  'compose-watch': {
    term: 'compose-watch',
    label: 'Compose Watch (develop.watch)',
    short: 'A modern dev workflow that syncs edited code or triggers rebuilds when dependencies change, often faster and cleaner than whole-folder bind mounts.',
    category: 'Production',
  },
  'capability': {
    term: 'capability',
    label: 'Linux Capabilities',
    short: 'Individual slices of root power (like binding port 80 or changing file owners) that Linux can grant or drop independently instead of all-or-nothing root.',
    category: 'Security',
  },
  'sbom': {
    term: 'sbom',
    label: 'SBOM (Software Bill of Materials)',
    short: 'A machine-readable inventory listing every OS package and library inside an image so scanners can flag vulnerabilities without guessing.',
    category: 'Security',
  },
  'cve': {
    term: 'cve',
    label: 'CVE (Known Vulnerability)',
    short: 'A public ID for a documented security flaw in a specific software version, tracked alongside severity ratings and fixed versions.',
    category: 'Security',
  },
  'rootless': {
    term: 'rootless',
    label: 'Rootless Docker',
    short: 'Running both the Docker daemon and its containers under an unprivileged host user account so container breakout does not grant host root.',
    category: 'Security',
  },
  'imdsv2': {
    term: 'imdsv2',
    label: 'AWS IMDSv2',
    short: 'EC2 instance metadata service requiring session tokens and strict hop limits so compromised containers cannot trivially steal cloud IAM credentials.',
    category: 'Security',
  },
  'least-privilege': {
    term: 'least-privilege',
    label: 'Least Privilege',
    short: 'Giving a container only the minimum user rights, kernel capabilities, files, and network paths required for its job and nothing extra.',
    category: 'Security',
  },
  'reverse-proxy': {
    term: 'reverse-proxy',
    label: 'Reverse Proxy',
    short: 'A front-door server (Nginx, Caddy, or Traefik) that accepts public HTTPS traffic, enforces limits, and forwards clean requests to private backend containers.',
    category: 'Production',
  },
  'tls-termination': {
    term: 'tls-termination',
    label: 'TLS Termination',
    short: 'Decrypting incoming HTTPS connections once at the edge reverse proxy so internal app containers do not have to manage certificates or TLS handshakes themselves.',
    category: 'Production',
  },
  'immutable-tag': {
    term: 'immutable-tag',
    label: 'Immutable Release Tag (SHA / SemVer)',
    short: 'Pinning a build with a permanent identifier like sha-9f4c21a instead of floating :latest so you always know what code is live and can roll back cleanly.',
    category: 'Production',
  },
  'layer': {
    term: 'layer',
    label: 'Image Layer',
    short: 'An immutable read-only filesystem snapshot created by each `FROM`, `RUN`, `COPY`, or `ADD` instruction and stacked via OverlayFS.',
    category: 'Images',
  },
  'non-root': {
    term: 'non-root',
    label: 'Non-Root Container User',
    short: 'Running the container process as an unprivileged UID/GID (`USER 10001:10001`) instead of UID `0` to limit blast radius if compromised.',
    category: 'Security',
  },
  'cadvisor': {
    term: 'cadvisor',
    label: 'cAdvisor (Container Advisor)',
    short: 'Google’s lightweight exporter that reads Linux cgroup CPU, memory, and disk stats per container so Prometheus and Grafana can chart resource usage over time.',
    category: 'Production',
  },
};

const GLOSSARY_ALIASES: Record<string, string> = {
  multistage: 'multi-stage',
  dns: 'docker-dns',
};

export function getGlossaryEntry(term: string): GlossaryEntry | undefined {
  const normalized = term.toLowerCase().trim();
  return GLOSSARY[GLOSSARY_ALIASES[normalized] ?? normalized];
}
