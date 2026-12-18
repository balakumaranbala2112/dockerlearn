import type { ChapterMeta, FlattenedLesson } from './types';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/^\./, 'dot-')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface RawTopic {
  number: number;
  title: string;
  summary: string;
  readingTimeMinutes: number;
  keyConcepts: string[];
}

interface RawChapter {
  number: string;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  topics: RawTopic[];
}

const RAW_CURRICULUM: RawChapter[] = [
  {
    number: '01',
    slug: 'why-docker-exists',
    title: 'WHY DOCKER EXISTS',
    shortTitle: 'Why Docker Exists',
    description:
      'Understand the infrastructure, dependency, and deployment problems that led to OS-level virtualization and containerization.',
    level: 'Beginner',
    topics: [
      {
        number: 1,
        title: 'Life Before Docker',
        summary: 'Manual server provisioning, shared host runtimes, and fragile deployment runbooks.',
        readingTimeMinutes: 5,
        keyConcepts: ['Bare-metal servers', 'Shared runtime state', 'Configuration drift'],
      },
      {
        number: 2,
        title: 'Works on My Machine Problem',
        summary: 'Why identical application code behaves differently across developer laptops and production servers.',
        readingTimeMinutes: 5,
        keyConcepts: ['Environment parity', 'OS library versions', 'Implicit host assumptions'],
      },
      {
        number: 3,
        title: 'Dependency Hell',
        summary: 'Conflicting language runtimes, system packages, and transitive shared library collisions.',
        readingTimeMinutes: 6,
        keyConcepts: ['Shared libraries', 'Version conflicts', 'Runtime isolation'],
      },
      {
        number: 4,
        title: 'Traditional Deployment',
        summary: 'From bare-metal provisioning and configuration management tools to immutable artifacts.',
        readingTimeMinutes: 6,
        keyConcepts: ['Mutable infrastructure', 'SSH runbooks', 'Artifact packaging'],
      },
      {
        number: 5,
        title: 'Virtual Machine Architecture',
        summary: 'Hardware virtualization through Type-1 and Type-2 hypervisors and full guest operating systems.',
        readingTimeMinutes: 7,
        keyConcepts: ['Hypervisor', 'Guest OS', 'Hardware virtualization'],
      },
      {
        number: 6,
        title: 'Container vs VM',
        summary: 'Comparing kernel sharing, memory footprint, startup latency, and isolation boundaries.',
        readingTimeMinutes: 7,
        keyConcepts: ['Shared host kernel', 'Hypervisor overhead', 'Process isolation'],
      },
      {
        number: 7,
        title: 'History of Containers',
        summary: 'Tracing chroot, FreeBSD Jails, Solaris Zones, cgroups, and Linux namespaces.',
        readingTimeMinutes: 6,
        keyConcepts: ['chroot', 'LXC', 'Namespaces & cgroups'],
      },
      {
        number: 8,
        title: 'Why Docker Was Created',
        summary: 'How Docker standardized layered images, portable packaging, and developer ergonomics over LXC.',
        readingTimeMinutes: 5,
        keyConcepts: ['dotCloud', 'Standardized image format', 'Developer workflow'],
      },
      {
        number: 9,
        title: 'Docker Evolution Timeline',
        summary: 'From LXC wrapper to libcontainer, OCI standards, containerd, and cloud-native ecosystems.',
        readingTimeMinutes: 6,
        keyConcepts: ['OCI specification', 'libcontainer', 'containerd'],
      },
      {
        number: 10,
        title: 'Docker Problem-Solution Diagram',
        summary: 'Mapping every traditional shipping bottleneck directly to the Docker architectural primitive that solves it.',
        readingTimeMinutes: 5,
        keyConcepts: ['Immutable images', 'Declarative builds', 'Portable runtime'],
      },
    ],
  },
  {
    number: '02',
    slug: 'docker-fundamentals',
    title: 'DOCKER FUNDAMENTALS',
    shortTitle: 'Docker Fundamentals',
    description:
      'Explore the client-server architecture, containerd, runc, image blueprints, and the full lifecycle of a container.',
    level: 'Beginner',
    topics: [
      {
        number: 11,
        title: 'Docker Architecture',
        summary: 'End-to-end flow from Docker CLI commands through the daemon, containerd, and runc.',
        readingTimeMinutes: 8,
        keyConcepts: ['Docker CLI', 'dockerd', 'containerd', 'runc'],
      },
      {
        number: 12,
        title: 'Docker Engine Internals',
        summary: 'Inside the modular components that build images, manage state, and spawn OCI containers.',
        readingTimeMinutes: 8,
        keyConcepts: ['REST API', 'containerd-shim', 'OCI runtime'],
      },
      {
        number: 13,
        title: 'Docker Client-Server Architecture',
        summary: 'Unix sockets, TCP endpoints, and remote Docker context communication.',
        readingTimeMinutes: 6,
        keyConcepts: ['Unix socket', 'Docker REST API', 'Remote contexts'],
      },
      {
        number: 14,
        title: 'Docker Image Architecture',
        summary: 'Read-only filesystem layers, image manifests, and content-addressable SHA-256 digests.',
        readingTimeMinutes: 7,
        keyConcepts: ['Content-addressable storage', 'Image manifest', 'Read-only layers'],
      },
      {
        number: 15,
        title: 'Docker Container Lifecycle',
        summary: 'Transitioning through created, running, paused, stopped, and removed states.',
        readingTimeMinutes: 6,
        keyConcepts: ['State machine', 'SIGTERM vs SIGKILL', 'Container exit codes'],
      },
      {
        number: 16,
        title: 'Image vs Container',
        summary: 'Understanding read-only templates versus live isolated processes with a writable layer.',
        readingTimeMinutes: 5,
        keyConcepts: ['Read-only template', 'Copy-on-write layer', 'PID 1 process'],
      },
      {
        number: 17,
        title: 'Docker Hub Workflow',
        summary: 'How registries store manifests, deduplicate blobs, and serve pull and push requests.',
        readingTimeMinutes: 6,
        keyConcepts: ['Registry API', 'Layer digests', 'Pull & push flow'],
      },
      {
        number: 18,
        title: 'Docker Installation Architecture',
        summary: 'How Docker runs natively on Linux versus inside a lightweight VM on macOS and Windows.',
        readingTimeMinutes: 7,
        keyConcepts: ['Linux native engine', 'WSL 2 backend', 'Docker Desktop VM'],
      },
    ],
  },
  {
    number: '03',
    slug: 'docker-images',
    title: 'DOCKER IMAGES',
    shortTitle: 'Docker Images',
    description:
      'Master Dockerfiles, union filesystems, build cache mechanics, build contexts, and multi-stage image optimization.',
    level: 'Beginner',
    topics: [
      {
        number: 19,
        title: 'Dockerfile Anatomy',
        summary: 'Every core Dockerfile instruction and how each directive shapes image metadata or layers.',
        readingTimeMinutes: 8,
        keyConcepts: ['FROM / RUN / COPY', 'WORKDIR / ENV', 'CMD vs ENTRYPOINT'],
      },
      {
        number: 20,
        title: 'Docker Image Build Process',
        summary: 'Step-by-step execution inside temporary build containers and BuildKit DAG evaluation.',
        readingTimeMinutes: 7,
        keyConcepts: ['BuildKit', 'Step execution', 'Layer commit'],
      },
      {
        number: 21,
        title: 'Docker Image Layers',
        summary: 'OverlayFS lowerdir, upperdir, merged views, and why layer order determines image footprint.',
        readingTimeMinutes: 8,
        keyConcepts: ['OverlayFS', 'Immutable layers', 'Layer deduplication'],
      },
      {
        number: 22,
        title: 'Image Layer Caching',
        summary: 'Cache key invalidation rules and ordering instructions from least to most frequently changed.',
        readingTimeMinutes: 7,
        keyConcepts: ['Cache hit / miss', 'Instruction ordering', 'Dependency pre-copy'],
      },
      {
        number: 23,
        title: 'Docker Build Context',
        summary: 'How the client packages and streams the build directory to the daemon or BuildKit worker.',
        readingTimeMinutes: 6,
        keyConcepts: ['Context tarball', 'Daemon transfer', 'Scope minimization'],
      },
      {
        number: 24,
        title: '.dockerignore Workflow',
        summary: 'Excluding node_modules, git history, and secrets from entering the build context.',
        readingTimeMinutes: 5,
        keyConcepts: ['Pattern matching', 'Build speed', 'Secret leakage prevention'],
      },
      {
        number: 25,
        title: 'Multi-stage Build Architecture',
        summary: 'Separating build-time toolchains from minimal runtime artifacts in a single Dockerfile.',
        readingTimeMinutes: 8,
        keyConcepts: ['Builder stage', 'COPY --from', 'Minimal runtime'],
      },
      {
        number: 26,
        title: 'Image Optimization',
        summary: 'Choosing Alpine, Distroless, or slim bases, combining RUN steps, and eliminating bloat.',
        readingTimeMinutes: 7,
        keyConcepts: ['Alpine vs Debian slim', 'Distroless', 'Layer squashing'],
      },
      {
        number: 27,
        title: 'Image Tagging Strategy',
        summary: 'Semantic versioning, git SHA tags, immutable digests, and why latest breaks reproducibility.',
        readingTimeMinutes: 6,
        keyConcepts: ['SemVer tags', 'Digest pinning', 'Tag mutability'],
      },
    ],
  },
  {
    number: '04',
    slug: 'docker-containers',
    title: 'DOCKER CONTAINERS',
    shortTitle: 'Docker Containers',
    description:
      'Dive into Linux namespaces, cgroups, container filesystems, signal handling, logging drivers, and restart policies.',
    level: 'Intermediate',
    topics: [
      {
        number: 28,
        title: 'Container Creation Flow',
        summary: 'What happens inside the kernel when docker run allocates namespaces, cgroups, and rootfs.',
        readingTimeMinutes: 8,
        keyConcepts: ['Rootfs mount', 'Namespace clone', 'veth pair setup'],
      },
      {
        number: 29,
        title: 'Container Lifecycle',
        summary: 'PID 1 responsibilities, zombie process reaping, graceful shutdown, and exit status codes.',
        readingTimeMinutes: 7,
        keyConcepts: ['PID 1 signal handling', 'SIGTERM grace period', 'Exit codes'],
      },
      {
        number: 30,
        title: 'Container Filesystem',
        summary: 'Copy-on-Write mechanics in OverlayFS when reading, modifying, or deleting files.',
        readingTimeMinutes: 7,
        keyConcepts: ['Copy-up', 'Whiteout files', 'Merged mount'],
      },
      {
        number: 31,
        title: 'Container Isolation',
        summary: 'Deep dive into PID, NET, MNT, UTS, IPC, and USER namespaces alongside cgroups.',
        readingTimeMinutes: 8,
        keyConcepts: ['Linux namespaces', 'cgroups v2', 'Process visibility'],
      },
      {
        number: 32,
        title: 'Container Environment Variables',
        summary: 'Build-time ARG versus runtime ENV, env-file precedence, and avoiding sensitive defaults.',
        readingTimeMinutes: 6,
        keyConcepts: ['ENV vs ARG', '--env-file', 'Runtime injection'],
      },
      {
        number: 33,
        title: 'Container Logs Architecture',
        summary: 'How stdout and stderr streams flow through json-file, journald, and external log drivers.',
        readingTimeMinutes: 6,
        keyConcepts: ['stdout / stderr streams', 'json-file driver', 'Log rotation'],
      },
      {
        number: 34,
        title: 'Container Resource Limits',
        summary: 'Enforcing memory hard caps, swap behavior, CPU shares, and CFS quota throttling.',
        readingTimeMinutes: 7,
        keyConcepts: ['--memory', '--cpus', 'OOM killer'],
      },
      {
        number: 35,
        title: 'Container Restart Policies',
        summary: 'Comparing no, on-failure, always, and unless-stopped with exponential backoff.',
        readingTimeMinutes: 5,
        keyConcepts: ['unless-stopped', 'on-failure', 'Restart backoff'],
      },
    ],
  },
  {
    number: '05',
    slug: 'docker-networking',
    title: 'DOCKER NETWORKING',
    shortTitle: 'Docker Networking',
    description:
      'Trace packets across Linux bridges, veth pairs, iptables NAT rules, embedded DNS, and isolated container networks.',
    level: 'Intermediate',
    topics: [
      {
        number: 36,
        title: 'Docker Networking Architecture',
        summary: 'The Container Network Model (CNM), network drivers, sandboxes, and endpoints.',
        readingTimeMinutes: 8,
        keyConcepts: ['CNM model', 'Network namespace', 'veth pairs'],
      },
      {
        number: 37,
        title: 'Bridge Network',
        summary: 'How the default docker0 Linux bridge routes traffic and isolates container subnets.',
        readingTimeMinutes: 7,
        keyConcepts: ['docker0 bridge', 'Private subnet', 'NAT masquerade'],
      },
      {
        number: 38,
        title: 'User-defined Bridge Network',
        summary: 'Why custom bridges unlock automatic service discovery and cleaner network segmentation.',
        readingTimeMinutes: 7,
        keyConcepts: ['Custom bridge', 'Service isolation', 'DNS-enabled bridge'],
      },
      {
        number: 39,
        title: 'Port Mapping',
        summary: 'Tracing host-to-container packets through iptables DNAT and docker-proxy.',
        readingTimeMinutes: 7,
        keyConcepts: ['-p host:container', 'iptables DNAT', '0.0.0.0 vs 127.0.0.1'],
      },
      {
        number: 40,
        title: 'Host Network',
        summary: 'Sharing the host network stack directly without NAT overhead and its security tradeoffs.',
        readingTimeMinutes: 5,
        keyConcepts: ['--network host', 'Zero NAT latency', 'Port collision'],
      },
      {
        number: 41,
        title: 'None Network',
        summary: 'Loopback-only sandboxing for offline batch jobs and air-gapped processing.',
        readingTimeMinutes: 5,
        keyConcepts: ['--network none', 'Loopback interface', 'Air-gapped container'],
      },
      {
        number: 42,
        title: 'Docker DNS Resolution',
        summary: 'How the embedded 127.0.0.11 resolver maps container names and aliases to internal IPs.',
        readingTimeMinutes: 7,
        keyConcepts: ['127.0.0.11 resolver', '/etc/resolv.conf', 'Upstream forwarding'],
      },
      {
        number: 43,
        title: 'Container-to-Container Communication',
        summary: 'Packet path from an API container to a database container across shared or multi-network setups.',
        readingTimeMinutes: 7,
        keyConcepts: ['Service names', 'Multi-network attachment', 'Internal ports'],
      },
      {
        number: 44,
        title: 'Docker Network Inspection',
        summary: 'Diagnosing subnet conflicts, gateway IPs, and attached endpoints with network inspect.',
        readingTimeMinutes: 6,
        keyConcepts: ['docker network inspect', 'Subnet & gateway', 'Connectivity debugging'],
      },
    ],
  },
  {
    number: '06',
    slug: 'docker-volumes-and-storage',
    title: 'DOCKER VOLUMES AND STORAGE',
    shortTitle: 'Volumes & Storage',
    description:
      'Persist stateful workloads cleanly by mastering volumes, bind mounts, tmpfs, and database backup workflows.',
    level: 'Intermediate',
    topics: [
      {
        number: 45,
        title: 'Container Storage Architecture',
        summary: 'Storage drivers, mount points, and separating ephemeral container state from persistent data.',
        readingTimeMinutes: 7,
        keyConcepts: ['Storage drivers', 'Mount propagation', 'Host storage paths'],
      },
      {
        number: 46,
        title: 'Why Containers Lose Data',
        summary: 'Understanding why removing a container discards its writable upperdir layer.',
        readingTimeMinutes: 5,
        keyConcepts: ['Ephemeral writable layer', 'docker rm impact', 'Stateless design'],
      },
      {
        number: 47,
        title: 'Docker Volumes',
        summary: 'Daemon-managed storage in /var/lib/docker/volumes for portable, performant persistence.',
        readingTimeMinutes: 7,
        keyConcepts: ['Named volumes', 'Volume drivers', 'Lifecycle independence'],
      },
      {
        number: 48,
        title: 'Bind Mounts',
        summary: 'Mapping arbitrary host directories directly into containers for live local development.',
        readingTimeMinutes: 6,
        keyConcepts: ['Host path mapping', 'File permissions', 'Hot reload'],
      },
      {
        number: 49,
        title: 'tmpfs Mounts',
        summary: 'Keeping ephemeral sensitive files or high-churn scratch data strictly in host RAM.',
        readingTimeMinutes: 5,
        keyConcepts: ['In-memory filesystem', 'Non-persisted secrets', 'Linux-only behavior'],
      },
      {
        number: 50,
        title: 'Volume vs Bind Mount',
        summary: 'Choosing the right mount type based on portability, performance, backups, and ownership.',
        readingTimeMinutes: 6,
        keyConcepts: ['--mount syntax', 'Portability', 'macOS/Windows I/O'],
      },
      {
        number: 51,
        title: 'MongoDB Persistent Storage',
        summary: 'Wiring /data/db and config volumes for stateful MongoDB containers across restarts and upgrades.',
        readingTimeMinutes: 7,
        keyConcepts: ['/data/db', 'UID permissions', 'Container upgrade safety'],
      },
      {
        number: 52,
        title: 'Database Backup and Restore',
        summary: 'Running logical dumps and tar archive backups safely using ephemeral helper containers.',
        readingTimeMinutes: 7,
        keyConcepts: ['mongodump / pg_dump', '--volumes-from', 'Consistent snapshots'],
      },
    ],
  },
  {
    number: '07',
    slug: 'docker-compose',
    title: 'DOCKER COMPOSE',
    shortTitle: 'Docker Compose',
    description:
      'Orchestrate multi-container stacks declaratively with Compose networks, healthchecks, profiles, and environment overlays.',
    level: 'Intermediate',
    topics: [
      {
        number: 53,
        title: 'Why Docker Compose Exists',
        summary: 'Replacing brittle multi-flag docker run scripts with declarative multi-service specifications.',
        readingTimeMinutes: 5,
        keyConcepts: ['Declarative YAML', 'Reproducible stacks', 'Single-command lifecycle'],
      },
      {
        number: 54,
        title: 'Docker Compose Architecture',
        summary: 'How Compose V2 translates compose.yaml into Docker Engine network, volume, and container API calls.',
        readingTimeMinutes: 7,
        keyConcepts: ['Compose V2 plugin', 'Project namespace', 'Resource reconciliation'],
      },
      {
        number: 55,
        title: 'Compose Startup Workflow',
        summary: 'Resource creation order: networks first, volumes second, image pulls/builds, then services.',
        readingTimeMinutes: 6,
        keyConcepts: ['docker compose up', 'Idempotent diffs', 'Parallel startup'],
      },
      {
        number: 56,
        title: 'Service Dependency',
        summary: 'Using depends_on with condition: service_healthy rather than naive container start order.',
        readingTimeMinutes: 7,
        keyConcepts: ['depends_on', 'HEALTHCHECK', 'service_healthy'],
      },
      {
        number: 57,
        title: 'Environment Configuration',
        summary: 'Variable interpolation, .env files, env_file directives, and precedence rules.',
        readingTimeMinutes: 6,
        keyConcepts: ['.env interpolation', 'env_file', 'Precedence order'],
      },
      {
        number: 58,
        title: 'Compose Networking',
        summary: 'Automatic default project bridge networks, service name DNS, and multi-tier isolation.',
        readingTimeMinutes: 7,
        keyConcepts: ['Default network', 'Internal-only networks', 'Service DNS'],
      },
      {
        number: 59,
        title: 'Compose Volume Architecture',
        summary: 'Top-level named volumes, external volumes, and sharing data across Compose services.',
        readingTimeMinutes: 6,
        keyConcepts: ['Top-level volumes', 'external: true', 'Compose down -v'],
      },
      {
        number: 60,
        title: 'Development vs Production Compose',
        summary: 'Using compose.override.yaml, profiles, watch mode, and hardened production configs.',
        readingTimeMinutes: 7,
        keyConcepts: ['Override files', 'Compose watch', 'Profiles'],
      },
    ],
  },
  {
    number: '08',
    slug: 'docker-security',
    title: 'DOCKER SECURITY',
    shortTitle: 'Docker Security',
    description:
      'Harden containers against privilege escalation by dropping capabilities, eliminating root, managing secrets, and scanning images.',
    level: 'Advanced',
    topics: [
      {
        number: 61,
        title: 'Docker Security Architecture',
        summary: 'Defense-in-depth across host kernel, daemon socket, Linux security modules, and container runtime.',
        readingTimeMinutes: 8,
        keyConcepts: ['Seccomp', 'AppArmor / SELinux', 'Socket protection'],
      },
      {
        number: 62,
        title: 'Root vs Non-root Containers',
        summary: 'Why UID 0 inside a container is dangerous and how USER directives and user namespaces mitigate it.',
        readingTimeMinutes: 7,
        keyConcepts: ['UID mapping', 'USER directive', 'Rootless Docker'],
      },
      {
        number: 63,
        title: 'Linux Capabilities',
        summary: 'Splitting root omnipotence with --cap-drop=ALL and granting only minimal capabilities.',
        readingTimeMinutes: 7,
        keyConcepts: ['--cap-drop=ALL', 'CAP_NET_BIND_SERVICE', 'no-new-privileges'],
      },
      {
        number: 64,
        title: 'Secrets Management',
        summary: 'Why ENV and baked-in files leak credentials and how BuildKit --mount=type=secret and runtime secrets work.',
        readingTimeMinutes: 7,
        keyConcepts: ['BuildKit secrets', 'Mounted secret files', 'Image history leaks'],
      },
      {
        number: 65,
        title: 'Image Security Scanning',
        summary: 'SBOM generation, CVE scanning with Docker Scout or Trivy, and minimal base image selection.',
        readingTimeMinutes: 6,
        keyConcepts: ['SBOM', 'CVE detection', 'Supply chain security'],
      },
      {
        number: 66,
        title: 'Docker Attack Surface',
        summary: 'Securing /var/run/docker.sock, read-only root filesystems, and avoiding --privileged.',
        readingTimeMinutes: 7,
        keyConcepts: ['Docker socket risk', '--read-only', 'Privilege escalation'],
      },
    ],
  },
  {
    number: '09',
    slug: 'production-docker',
    title: 'PRODUCTION DOCKER',
    shortTitle: 'Production Docker',
    description:
      'Ship resilient containerized systems with reverse proxies, CI/CD pipelines, AWS EC2 deployments, monitoring, and zero-downtime updates.',
    level: 'Advanced',
    topics: [
      {
        number: 67,
        title: 'Production Docker Architecture',
        summary: 'Designing reliable single-host and orchestrated topologies with healthchecks, TLS, and resource governance.',
        readingTimeMinutes: 8,
        keyConcepts: ['Immutable releases', 'Health probes', 'Resource budgets'],
      },
      {
        number: 68,
        title: 'Multi-stage Production Build',
        summary: 'Hardening production Node, Go, and React builds with deterministic lockfiles and non-root runtime stages.',
        readingTimeMinutes: 7,
        keyConcepts: ['Deterministic builds', 'Production stage', 'Artifact pruning'],
      },
      {
        number: 69,
        title: 'Reverse Proxy Architecture',
        summary: 'Routing TLS-terminated traffic through Nginx or Caddy to internal application containers.',
        readingTimeMinutes: 7,
        keyConcepts: ['TLS termination', 'Upstream routing', 'Internal network isolation'],
      },
      {
        number: 70,
        title: 'Dockerized MERN Architecture',
        summary: 'Connecting React static assets, Express API, and persistent MongoDB behind a single reverse proxy.',
        readingTimeMinutes: 8,
        keyConcepts: ['Full-stack topology', 'API proxying', 'Persistent DB tier'],
      },
      {
        number: 71,
        title: 'Docker Deployment on AWS EC2',
        summary: 'Provisioning EC2 instances, security groups, registry authentication, EBS persistence, and systemd/Compose.',
        readingTimeMinutes: 8,
        keyConcepts: ['EC2 security groups', 'ECR / Registry pull', 'EBS volume persistence'],
      },
      {
        number: 72,
        title: 'CI/CD Docker Pipeline',
        summary: 'Automated testing, BuildKit layer caching, image signing, and zero-downtime rollouts in CI.',
        readingTimeMinutes: 7,
        keyConcepts: ['GitHub Actions', 'Registry cache', 'Rolling deploys'],
      },
      {
        number: 73,
        title: 'Docker Logging and Monitoring',
        summary: 'Collecting container metrics via cAdvisor/Prometheus and centralizing structured JSON logs.',
        readingTimeMinutes: 7,
        keyConcepts: ['cAdvisor metrics', 'Structured logs', 'Health alerts'],
      },
      {
        number: 74,
        title: 'Production Container Lifecycle',
        summary: 'Graceful connection draining, pre-stop hooks, rollback strategies, and image garbage collection.',
        readingTimeMinutes: 7,
        keyConcepts: ['Graceful draining', 'Rollback strategy', 'System pruning'],
      },
    ],
  },
];

export const CHAPTER_PREREQUISITES: Record<string, string[]> = {
  '03': ['Ch 02: Docker Fundamentals'],
  '04': ['Ch 02: Container Lifecycle', 'Ch 03: Docker Images'],
  '05': ['Ch 04: Docker Containers'],
  '06': ['Ch 04: Container Filesystem'],
  '07': ['Ch 03: Images', 'Ch 05: Networking', 'Ch 06: Volumes'],
  '08': ['Ch 03: Image Layers', 'Ch 04: Container Isolation'],
  '09': ['Ch 05: Networking', 'Ch 07: Docker Compose', 'Ch 08: Security'],
};

export const CHAPTERS: ChapterMeta[] = RAW_CURRICULUM.map((chapter) => ({
  id: `chapter-${chapter.number}`,
  number: chapter.number,
  slug: chapter.slug,
  title: chapter.title,
  shortTitle: chapter.shortTitle,
  description: chapter.description,
  level: chapter.level,
  prerequisites: CHAPTER_PREREQUISITES[chapter.number],
  lessons: chapter.topics.map((topic) => {
    const slug = slugify(topic.title);
    return {
      id: `lesson-${String(topic.number).padStart(2, '0')}`,
      number: topic.number,
      slug,
      title: topic.title,
      chapterId: `chapter-${chapter.number}`,
      chapterSlug: chapter.slug,
      summary: topic.summary,
      readingTimeMinutes: topic.readingTimeMinutes,
      hasInteractiveDiagram: true,
      keyConcepts: topic.keyConcepts,
    };
  }),
}));

export const ALL_LESSONS: FlattenedLesson[] = CHAPTERS.flatMap((chapter) =>
  chapter.lessons.map((lesson) => ({
    ...lesson,
    chapterTitle: chapter.shortTitle,
    chapterNumber: chapter.number,
    chapterLevel: chapter.level,
  }))
);

export const TOTAL_CHAPTERS = CHAPTERS.length;
export const TOTAL_LESSONS = ALL_LESSONS.length;

export function getChapterBySlug(chapterSlug: string): ChapterMeta | undefined {
  return CHAPTERS.find((c) => c.slug === chapterSlug);
}

export function getLessonByPath(
  chapterSlug?: string,
  lessonSlug?: string
): { chapter: ChapterMeta; lesson: FlattenedLesson } | undefined {
  if (!chapterSlug && !lessonSlug) {
    const firstChapter = CHAPTERS[0];
    const firstLesson = ALL_LESSONS[0];
    if (!firstChapter || !firstLesson) return undefined;
    return { chapter: firstChapter, lesson: firstLesson };
  }

  const normalizedChapter = chapterSlug?.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  const chapter = CHAPTERS.find((c) => c.slug === normalizedChapter);
  if (!chapter) return undefined;

  if (!lessonSlug) {
    const firstInChapter = ALL_LESSONS.find((l) => l.chapterSlug === chapter.slug);
    if (!firstInChapter) return undefined;
    return { chapter, lesson: firstInChapter };
  }

  const rawLesson = lessonSlug
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.mdx$/, '');
  const normalizedLesson = rawLesson.replace(/^\d{1,2}-/, '');

  const lesson = ALL_LESSONS.find(
    (l) =>
      l.chapterSlug === chapter.slug &&
      (l.slug === rawLesson || l.slug === normalizedLesson)
  );
  if (!lesson) return undefined;
  return { chapter, lesson };
}

export function getAdjacentLessons(lessonId: string): {
  previous: FlattenedLesson | null;
  next: FlattenedLesson | null;
} {
  const index = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  if (index === -1) return { previous: null, next: null };
  return {
    previous: index > 0 ? ALL_LESSONS[index - 1] : null,
    next: index < ALL_LESSONS.length - 1 ? ALL_LESSONS[index + 1] : null,
  };
}

export function getLessonUrl(chapterSlug: string, lessonSlug: string): string {
  return `/docs/${chapterSlug}/${lessonSlug}`;
}
