import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const dockerSecurityDiagram: FlowDiagramDefinition = compileDiagramSpec({
  id: 'docker-security',
  title: 'Docker Defense-in-Depth Security Architecture',
  chapterLabel: 'Chapter 08 · Topic 61',
  lessonUrl: '/docs/docker-security/docker-security-architecture',
  layout: 'layered-stack',
  summary:
    'Layers non-root execution, capability dropping, read-only rootfs, seccomp filtering, and socket protection to shrink the container attack surface.',
  explanation:
    'Because containers share the host Linux kernel, security relies on layered containment: dropping root privileges and Linux capabilities inside the container, locking the filesystem read-only, filtering dangerous syscalls with seccomp/AppArmor, and protecting `/var/run/docker.sock`.',
  nodes: [
    {
      id: 'nonroot',
      label: '1. Non-Root User & Minimal Image',
      sublabel: 'USER appuser (UID 10001) · Distroless',
      layerTag: 'Image / User',
      category: 'solution',
      description: 'Eliminates UID 0 inside the container and strips shells/package managers (`curl`, `sh`, `apt`) attackers abuse.',
      details: ['Prevents trivial root file ownership abuse if a volume is misconfigured.'],
      cliCommand: 'USER 10001:10001',
    },
    {
      id: 'caps',
      label: '2. Dropped Linux Capabilities',
      sublabel: '--cap-drop=ALL · --security-opt=no-new-privileges',
      layerTag: 'Capabilities',
      category: 'security',
      description: 'Strips fine-grained kernel privileges like CAP_NET_RAW or CAP_SYS_ADMIN and blocks setuid escalation.',
      details: ['Add back only explicitly required capabilities (e.g. CAP_NET_BIND_SERVICE).'],
      cliCommand: 'docker run --cap-drop=ALL --security-opt=no-new-privileges:true app',
    },
    {
      id: 'ro-fs',
      label: '3. Read-Only Root Filesystem',
      sublabel: '--read-only + tmpfs /tmp',
      layerTag: 'Filesystem',
      category: 'storage',
      description: 'Prevents attackers from writing web shells or modifying binaries inside the container at runtime.',
      details: ['Mount ephemeral writable scratch paths as `tmpfs` with `noexec`.'],
    },
    {
      id: 'lsm',
      label: '4. Seccomp & AppArmor / SELinux',
      sublabel: 'Syscall Allowlist + MAC Policy',
      layerTag: 'Kernel Guard',
      category: 'kernel',
      description: 'Default Docker seccomp blocks ~44 hazardous syscalls (`reboot`, `kexec_load`, `mount`) before they reach the kernel.',
      details: ['AppArmor/SELinux enforce mandatory access control on host paths and capabilities.'],
    },
    {
      id: 'socket',
      label: 'Protected Docker Socket',
      sublabel: 'Never mount /var/run/docker.sock',
      layerTag: 'Control Plane',
      category: 'problem',
      description: 'Access to docker.sock equals full host root privilege because any caller can spawn a `--privileged -v /:/host` container.',
      details: ['Use rootless Docker or restricted API proxies if container orchestration metadata is needed.'],
    },
  ],
  edges: [
    { id: 'e-1-2', source: 'nonroot', target: 'caps', protocol: 'Privilege Reduction' },
    { id: 'e-2-3', source: 'caps', target: 'ro-fs', protocol: 'Immutable Runtime' },
    { id: 'e-3-4', source: 'ro-fs', target: 'lsm', protocol: 'Syscall Filter' },
    { id: 'e-3-sock', source: 'ro-fs', target: 'socket', protocol: 'Isolated From' },
  ],
  steps: [
    {
      title: 'Run Non-Root on Minimal Base',
      description: 'Start with a minimal/distroless image and drop UID 0 via `USER`.',
      focusedNodeId: 'nonroot',
      activeNodeIds: ['nonroot'],
      activeEdgeIds: [],
    },
    {
      title: 'Drop All Linux Capabilities',
      description: 'Pass `--cap-drop=ALL` and `no-new-privileges` so compromised processes cannot escalate privileges.',
      focusedNodeId: 'caps',
      activeNodeIds: ['nonroot', 'caps'],
      activeEdgeIds: ['e-1-2'],
    },
    {
      title: 'Enforce Read-Only Filesystem',
      description: 'Lock rootfs with `--read-only` so runtime exploits cannot drop binaries or tamper with code.',
      focusedNodeId: 'ro-fs',
      activeNodeIds: ['caps', 'ro-fs', 'socket'],
      activeEdgeIds: ['e-2-3', 'e-3-sock'],
    },
    {
      title: 'Kernel Seccomp & MAC Boundary',
      description: 'Seccomp and AppArmor/SELinux intercept dangerous kernel syscalls as the final kernel defense layer.',
      focusedNodeId: 'lsm',
      activeNodeIds: ['ro-fs', 'lsm'],
      activeEdgeIds: ['e-3-4'],
    },
  ],
});
