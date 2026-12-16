import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const chapter01Specs: FlowDiagramDefinition[] = [
  compileDiagramSpec({
    id: 'life-before-docker',
    title: 'Shared-Host Deployment Collisions',
    chapterLabel: 'Chapter 01 · Topic 01',
    lessonUrl: '/docs/why-docker-exists/life-before-docker',
    layout: 'layered-stack',
    summary: 'Shows how co-located apps collide over shared global OS libraries and mutable server state.',
    nodes: [
      { id: 'apps', label: 'App A (Python 2.7) + App B (Python 3.8)', sublabel: 'Competing Runtimes', category: 'app', description: 'Both applications share one global server and compete for system packages and ports.', details: ['Upgrading a package for App B risks crashing App A.'] },
      { id: 'libs', label: 'Shared System Libraries', sublabel: '/usr/lib · /etc · OpenSSL', category: 'problem', description: 'A single mutable filesystem tree supplies shared C libraries and global configs to every app.', details: ['Configuration drift accumulates over months of manual hotfixes.'] },
      { id: 'host', label: 'Single Pet Server OS', sublabel: 'Long-Lived Linux / Windows', category: 'os', description: 'Maintained manually via SSH scripts and wiki runbooks instead of immutable builds.' },
    ],
  }),
  compileDiagramSpec({
    id: 'works-on-my-machine',
    title: 'Environment Parity Breakdown',
    chapterLabel: 'Chapter 01 · Topic 02',
    lessonUrl: '/docs/why-docker-exists/works-on-my-machine-problem',
    layout: 'left-to-right',
    summary: 'Follows code across macOS/Windows laptops, CI runners, and production Linux servers where hidden OS differences break builds.',
    nodes: [
      { id: 'laptop', label: 'Developer Laptop', sublabel: 'APFS/NTFS · Local Tools', category: 'client', description: 'Case-insensitive disk and Homebrew packages mask missing dependencies.' },
      { id: 'ci', label: 'CI Runner', sublabel: 'Fresh Ubuntu VM', category: 'runtime', description: 'Lacks manually installed local libraries, causing native builds or scripts to fail.' },
      { id: 'prod', label: 'Production Server', sublabel: 'Case-Sensitive ext4 · Strict Libs', category: 'problem', description: 'Crashes at runtime when OpenSSL, glibc, or file-casing assumptions differ.' },
    ],
    edges: [
      { source: 'laptop', target: 'ci', protocol: 'git push' },
      { source: 'ci', target: 'prod', protocol: 'deploy artifact' },
    ],
  }),
  compileDiagramSpec({
    id: 'dependency-hell',
    title: 'Shared Library Collision vs Isolated Rootfs',
    chapterLabel: 'Chapter 01 · Topic 03',
    lessonUrl: '/docs/why-docker-exists/dependency-hell',
    layout: 'split-compare',
    summary: 'Contrasts global shared OS libraries on a single host with private container root filesystems.',
    nodes: [
      { id: 'host-a', lane: 'left', label: 'Legacy App (OpenSSL 1.1)', category: 'app', description: 'Needs older libssl ABI on the host.' },
      { id: 'host-b', lane: 'left', label: 'Modern API (OpenSSL 3.0)', category: 'problem', description: 'Cannot coexist cleanly in /usr/lib with OpenSSL 1.1.' },
      { id: 'ct-a', lane: 'right', label: 'Container A Rootfs', sublabel: 'Private OpenSSL 1.1', category: 'solution', description: 'Bundled inside its own immutable image layers.', cliCommand: 'docker run --rm legacy-app' },
      { id: 'ct-b', lane: 'right', label: 'Container B Rootfs', sublabel: 'Private OpenSSL 3.0', category: 'solution', description: 'Isolated mount view lets both run side by side.', cliCommand: 'docker run --rm modern-api' },
    ],
    edges: [
      { source: 'host-a', target: 'host-b', protocol: 'Conflict' },
      { source: 'ct-a', target: 'ct-b', protocol: 'Isolated' },
    ],
  }),
  compileDiagramSpec({
    id: 'traditional-deployment',
    title: 'Mutable Runbooks vs Immutable Artifacts',
    chapterLabel: 'Chapter 01 · Topic 04',
    lessonUrl: '/docs/why-docker-exists/traditional-deployment',
    layout: 'split-compare',
    summary: 'Compares mutating live production servers over SSH with shipping pre-built immutable container images.',
    nodes: [
      { id: 'trad-ssh', lane: 'left', label: 'SSH + git pull on Live Host', category: 'problem', description: 'Runs package installs directly on production.' },
      { id: 'trad-drift', lane: 'left', label: 'Partial Failure & Drift', category: 'problem', description: 'Rollbacks require manual undo scripts.' },
      { id: 'imm-build', lane: 'right', label: 'Build Immutable Image in CI', category: 'solution', description: 'Locks code and OS packages once.', cliCommand: 'docker build -t api:1.2.0 .' },
      { id: 'imm-swap', lane: 'right', label: 'Atomic Container Swap', category: 'solution', description: 'Rollbacks simply boot the previous image tag.', cliCommand: 'docker run -d api:1.1.0' },
    ],
    edges: [
      { source: 'trad-ssh', target: 'trad-drift', protocol: 'Mutates Host' },
      { source: 'imm-build', target: 'imm-swap', protocol: 'Replaces Cleanly' },
    ],
  }),
  compileDiagramSpec({
    id: 'history-of-containers',
    title: 'Evolution of OS Isolation Primitives',
    chapterLabel: 'Chapter 01 · Topic 07',
    lessonUrl: '/docs/why-docker-exists/history-of-containers',
    layout: 'timeline',
    summary: 'Traces three decades of kernel isolation from 1979 chroot through FreeBSD Jails, cgroups, namespaces, and LXC.',
    nodes: [
      { id: 'chroot', label: '1979 · chroot()', sublabel: 'Directory Jail', category: 'os', description: 'Changed apparent root directory (/) for a process.' },
      { id: 'jails', label: '2000 · FreeBSD Jails', sublabel: 'Process + IP Isolation', category: 'runtime', description: 'Enabled multi-tenant OS partitioning on BSD.' },
      { id: 'cgroups', label: '2006 · Linux cgroups', sublabel: 'Resource Caps', category: 'kernel', description: 'Added CPU, memory, and I/O metering to Linux.' },
      { id: 'ns', label: '2008 · Namespaces + LXC', sublabel: 'Mainline Linux Containers', category: 'solution', description: 'Combined namespaces and cgroups into LXC tooling.' },
    ],
  }),
  compileDiagramSpec({
    id: 'why-docker-created',
    title: 'How Docker Unified Developer Workflow',
    chapterLabel: 'Chapter 01 · Topic 08',
    lessonUrl: '/docs/why-docker-exists/why-docker-was-created',
    layout: 'left-to-right',
    summary: 'Shows how Docker wrapped raw Linux isolation in a Dockerfile, portable image layers, and a single CLI.',
    nodes: [
      { id: 'df', label: 'Declarative Dockerfile', sublabel: 'FROM · COPY · RUN', category: 'client', description: 'Version-controlled recipe replacing setup wikis.' },
      { id: 'img', label: 'Layered OCI Image', sublabel: 'docker push / pull', category: 'registry', description: 'Deduplicated artifact shared across teams and CI.' },
      { id: 'run', label: 'Single-Command Runtime', sublabel: 'docker run', category: 'daemon', description: 'Wires namespaces, cgroups, and rootfs automatically.', cliCommand: 'docker run -p 8080:80 app' },
    ],
  }),
  compileDiagramSpec({
    id: 'docker-evolution',
    title: 'Docker Evolution: Monolith to Open Standards',
    chapterLabel: 'Chapter 01 · Topic 09',
    lessonUrl: '/docs/why-docker-exists/docker-evolution-timeline',
    layout: 'timeline',
    summary: 'Tracks Docker from its 2013 LXC wrapper to libcontainer, OCI/runc, containerd, and BuildKit.',
    nodes: [
      { id: 'lxc', label: '2013 · Docker 0.1', sublabel: 'LXC + AUFS', category: 'os', description: 'Initial wrapper over external LXC tools.' },
      { id: 'lib', label: '2014 · libcontainer', sublabel: 'Native Go Syscalls', category: 'runtime', description: 'Removed dependency on LXC.' },
      { id: 'oci', label: '2015 · OCI & runc', sublabel: 'Open Runtime Spec', category: 'kernel', description: 'Donated runtime and image specs to Linux Foundation.' },
      { id: 'ctd', label: '2017+ · containerd & BuildKit', sublabel: 'Modular CNCF Stack', category: 'solution', description: 'Separated supervisor daemon and parallel DAG builder.' },
    ],
  }),
];
