import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const chapter04Specs: FlowDiagramDefinition[] = [
  compileDiagramSpec({
    id: 'container-creation-flow',
    title: 'Kernel Provisioning During docker run',
    chapterLabel: 'Chapter 04 · Topic 28',
    lessonUrl: '/docs/docker-containers/container-creation-flow',
    layout: 'left-to-right',
    summary: 'Follows the exact steps when `docker run` allocates OverlayFS, namespaces, cgroups, veth pairs, and PID 1.',
    nodes: [
      { id: 'rootfs', label: '1. Mount OverlayFS', sublabel: 'lowerdir + upperdir', category: 'storage', description: 'Assembles the container’s merged root filesystem.' },
      { id: 'cg', label: '2. Apply cgroups Caps', sublabel: 'RAM & CPU Budgets', category: 'kernel', description: 'Sets cgroups resource limits before container startup.' },
      { id: 'ns', label: '3. Clone Namespaces & veth', sublabel: 'PID · NET · MNT + eth0', category: 'network', description: 'Creates isolated views of processes, mounts, and wires virtual networking.' },
      { id: 'pid1', label: '4. Exec PID 1', sublabel: 'ENTRYPOINT + CMD', category: 'app', description: 'Uses pivot_root and execve to start your app, while runc exits.' },
    ],
  }),
  compileDiagramSpec({
    id: 'container-lifecycle-signals',
    title: 'PID 1 Signal Handling & Graceful Shutdown',
    chapterLabel: 'Chapter 04 · Topic 29',
    lessonUrl: '/docs/docker-containers/container-lifecycle',
    layout: 'left-to-right',
    summary: 'Demonstrates `docker stop` sending SIGTERM, waiting for graceful drain, and falling back to SIGKILL (exit 137).',
    nodes: [
      { id: 'stop', label: 'docker stop web', sublabel: 'Default 10s Timeout', category: 'client', description: 'Daemon asks containerd-shim to signal PID 1.' },
      { id: 'sigterm', label: 'SIGTERM (Signal 15)', sublabel: 'Graceful Drain Window', category: 'app', description: 'App closes HTTP sockets and flushes DB transactions cleanly.' },
      { id: 'sigkill', label: 'SIGKILL (Signal 9)', sublabel: 'Exit Code 137 if Unhandled', category: 'problem', description: 'Sent if PID 1 ignores SIGTERM (common with shell-form CMD).', cliCommand: 'docker run --init node:22-alpine' },
    ],
  }),
  compileDiagramSpec({
    id: 'container-filesystem',
    title: 'OverlayFS Read, Copy-Up & Whiteout Mechanics',
    chapterLabel: 'Chapter 04 · Topic 30',
    lessonUrl: '/docs/docker-containers/container-filesystem',
    layout: 'layered-stack',
    summary: 'Visualizes how OverlayFS merges read-only image layers with the writable upperdir and whiteout markers.',
    nodes: [
      { id: 'merged', label: 'Merged View (/)', sublabel: 'What the Container Sees', category: 'app', description: 'Unified POSIX directory tree presented inside the MNT namespace.' },
      { id: 'upper', label: 'upperdir (Read-Write)', sublabel: 'New Files · Copy-Up · .wh.* Whiteouts', category: 'storage', description: 'Stores all container runtime modifications without altering image layers.' },
      { id: 'lower', label: 'lowerdir[] (Read-Only)', sublabel: 'Shared Immutable Image Layers', category: 'registry', description: 'Stacked base OS and app layers shared across containers.' },
    ],
  }),
  compileDiagramSpec({
    id: 'container-env-vars',
    title: 'Build-Time ARG vs Runtime ENV Precedence',
    chapterLabel: 'Chapter 04 · Topic 32',
    lessonUrl: '/docs/docker-containers/container-environment-variables',
    layout: 'split-compare',
    summary: 'Separates Dockerfile build-time ARG values from runtime ENV configuration injected via -e or --env-file.',
    nodes: [
      { id: 'arg', lane: 'left', label: 'Dockerfile ARG', sublabel: 'Available During docker build Only', category: 'daemon', description: 'Used for base image versions or build flags; vanishes in running container.' },
      { id: 'df-env', lane: 'left', label: 'Dockerfile ENV', sublabel: 'Baked Into Image Config', category: 'problem', description: 'Persists in image history: never store secrets in ENV!' },
      { id: 'env-file', lane: 'right', label: '--env-file .env', sublabel: 'Runtime Defaults', category: 'client', description: 'Injects environment configuration at container startup.' },
      { id: 'flag-e', lane: 'right', label: '-e KEY=VAL Override', sublabel: 'Highest Precedence', category: 'solution', description: 'Overrides both Dockerfile ENV and --env-file values.', cliCommand: 'docker run --env-file .env -e PORT=4000 api' },
    ],
    edges: [
      { source: 'df-env', target: 'flag-e', protocol: 'Overridden by' },
      { source: 'env-file', target: 'flag-e', protocol: 'Overridden by' },
    ],
  }),
  compileDiagramSpec({
    id: 'container-logs-arch',
    title: 'Container stdout / stderr Logging Pipeline',
    chapterLabel: 'Chapter 04 · Topic 33',
    lessonUrl: '/docs/docker-containers/container-logs-architecture',
    layout: 'left-to-right',
    summary: 'Traces log output from container PID 1 file descriptors through containerd-shim to json-file or remote drivers.',
    nodes: [
      { id: 'app', label: 'App Writes stdout / stderr', sublabel: 'FD 1 & FD 2 Streams', category: 'app', description: 'Twelve-factor apps write structured logs to standard streams rather than local files.' },
      { id: 'shim', label: 'containerd-shim Pipes', sublabel: 'Captures Streams', category: 'runtime', description: 'Reads container stdio pipes without blocking the app.' },
      { id: 'driver', label: 'Logging Driver (json-file)', sublabel: 'max-size · max-file Rotation', category: 'storage', description: 'Writes rotated JSON logs on disk or ships to Fluentd/journald/AWS.', cliCommand: 'docker logs -f --tail 100 api' },
    ],
  }),
  compileDiagramSpec({
    id: 'container-resource-limits',
    title: 'cgroups v2 CPU, Memory & PID Enforcement',
    chapterLabel: 'Chapter 04 · Topic 34',
    lessonUrl: '/docs/docker-containers/container-resource-limits',
    layout: 'grid',
    summary: 'Shows how kernel cgroups caps prevent memory leaks or fork bombs from taking down the entire Docker host.',
    nodes: [
      { id: 'mem', label: 'Memory Hard Cap', sublabel: '--memory=512m', category: 'kernel', description: 'Exceeding cap triggers kernel OOM killer (exit code 137).' },
      { id: 'cpu', label: 'CPU Quota', sublabel: '--cpus=1.5', category: 'runtime', description: 'Throttles CFS CPU bandwidth to 1.5 cores even under load.' },
      { id: 'pids', label: 'PIDs Cap', sublabel: '--pids-limit=256', category: 'security', description: 'Blocks fork bombs from exhausting host process table.' },
      { id: 'oom', label: 'Noisy Neighbor Protection', sublabel: 'Host Stability Preserved', category: 'solution', description: 'Keeps other containers and SSH daemon responsive.', cliCommand: 'docker stats --no-stream' },
    ],
  }),
  compileDiagramSpec({
    id: 'container-restart-policies',
    title: 'Docker Restart Policies & Exponential Backoff',
    chapterLabel: 'Chapter 04 · Topic 35',
    lessonUrl: '/docs/docker-containers/container-restart-policies',
    layout: 'grid',
    summary: 'Compares no, on-failure, always, and unless-stopped restart behaviors across crashes and host reboots.',
    nodes: [
      { id: 'no', label: 'no (Default)', sublabel: 'Never Restart', category: 'client', description: 'Used for one-off CLI jobs and migration tasks.' },
      { id: 'fail', label: 'on-failure[:max]', sublabel: 'Non-Zero Exit Only', category: 'os', description: 'Restarts after crashes (exit != 0) with backoff; stays stopped on exit 0.' },
      { id: 'always', label: 'always', sublabel: 'Restarts Even After docker stop on Reboot', category: 'daemon', description: 'Daemon automatically restarts container whenever dockerd boots.' },
      { id: 'unless', label: 'unless-stopped', sublabel: 'Production Default', category: 'solution', description: 'Restarts on crash or reboot unless an operator explicitly ran docker stop.', cliCommand: 'docker run -d --restart unless-stopped api' },
    ],
  }),
];
