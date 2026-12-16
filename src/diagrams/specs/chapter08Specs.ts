import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const chapter08Specs: FlowDiagramDefinition[] = [
  compileDiagramSpec({
    id: 'root-vs-nonroot',
    title: 'Root (UID 0) vs Non-Root Container Execution',
    chapterLabel: 'Chapter 08 · Topic 62',
    lessonUrl: '/docs/docker-security/root-vs-non-root-containers',
    layout: 'split-compare',
    summary: 'Contrasts default UID 0 container execution with hardened non-root `USER` and Rootless Docker.',
    nodes: [
      { id: 'r1', lane: 'left', label: 'Default Container (UID 0)', category: 'problem', description: 'Maps to host UID 0 unless user namespaces are enabled.' },
      { id: 'r2', lane: 'left', label: 'Bind-Mount Host File Risk', category: 'problem', description: 'Container breakout or writable mount grants root file write access.' },
      { id: 'nr1', lane: 'right', label: 'USER 10001:10001', category: 'solution', description: 'App runs unprivileged inside the container.' },
      { id: 'nr2', lane: 'right', label: 'Contained Blast Radius', category: 'security', description: 'Cannot write root-owned binaries or host system files.', cliCommand: 'docker run --user 10001:10001 my-api' },
    ],
    edges: [
      { source: 'r1', target: 'r2', protocol: 'Wide Blast Radius' },
      { source: 'nr1', target: 'nr2', protocol: 'Least Privilege' },
    ],
  }),
  compileDiagramSpec({
    id: 'linux-capabilities',
    title: 'Least-Privilege Linux Capabilities Model',
    chapterLabel: 'Chapter 08 · Topic 63',
    lessonUrl: '/docs/docker-security/linux-capabilities',
    layout: 'left-to-right',
    summary: 'Shows how `--cap-drop=ALL` strips default kernel privileges and selectively grants only what is required.',
    nodes: [
      { id: 'drop', label: '1. --cap-drop=ALL', sublabel: 'Zero Kernel Capabilities', category: 'security', description: 'Removes CAP_NET_RAW, CAP_CHOWN, CAP_SETUID, etc.' },
      { id: 'add', label: '2. --cap-add (Only If Needed)', sublabel: 'e.g. CAP_NET_BIND_SERVICE', category: 'kernel', description: 'Allows binding port 80/443 without full root.' },
      { id: 'nonew', label: '3. no-new-privileges:true', sublabel: 'Blocks setuid Escalation', category: 'solution', description: 'Prevents child processes from acquiring extra privileges.', cliCommand: 'docker run --cap-drop=ALL --security-opt=no-new-privileges:true api' },
    ],
  }),
  compileDiagramSpec({
    id: 'secrets-management',
    title: 'BuildKit Secret Mounts vs Leaky ENV/COPY',
    chapterLabel: 'Chapter 08 · Topic 64',
    lessonUrl: '/docs/docker-security/secrets-management',
    layout: 'split-compare',
    summary: 'Compares baking secrets into image layers (permanent leak) with BuildKit `--mount=type=secret` and runtime mounts.',
    nodes: [
      { id: 'bad-env', lane: 'left', label: 'ARG / ENV / COPY .env', category: 'problem', description: 'Remains recoverable in `docker history` and image layers.' },
      { id: 'bad-leak', lane: 'left', label: 'Leaked in Registry Push', category: 'problem', description: 'Anyone pulling the image extracts the secret.' },
      { id: 'good-bk', lane: 'right', label: 'RUN --mount=type=secret', category: 'security', description: 'Mounts secret transiently during build step only.' },
      { id: 'good-rt', lane: 'right', label: 'Runtime Secret File / Vault', category: 'solution', description: 'Zero secret bytes ever committed to image layers.', cliCommand: 'docker build --secret id=npmrc,src=$HOME/.npmrc .' },
    ],
    edges: [
      { source: 'bad-env', target: 'bad-leak', protocol: 'Persists in Layer' },
      { source: 'good-bk', target: 'good-rt', protocol: 'Clean Image' },
    ],
  }),
  compileDiagramSpec({
    id: 'image-security-scanning',
    title: 'SBOM & CVE Scanning Pipeline',
    chapterLabel: 'Chapter 08 · Topic 65',
    lessonUrl: '/docs/docker-security/image-security-scanning',
    layout: 'left-to-right',
    summary: 'Follows scanning built images with Trivy or Docker Scout to generate SBOMs and block critical CVEs before deploy.',
    nodes: [
      { id: 'build', label: 'Build OCI Image', sublabel: 'Alpine / Distroless Base', category: 'daemon', description: 'Produces layered artifact ready for inspection.' },
      { id: 'sbom', label: 'Generate SBOM', sublabel: 'OS + App Package Inventory', category: 'client', description: 'Catalogs every installed OS library and npm/pip dependency.' },
      { id: 'scan', label: 'Trivy / Docker Scout Gate', sublabel: 'Fail CI on CRITICAL CVEs', category: 'security', description: 'Blocks vulnerable images from pushing to production registry.', cliCommand: 'trivy image --severity HIGH,CRITICAL my-api:1.0.0' },
    ],
  }),
  compileDiagramSpec({
    id: 'docker-attack-surface',
    title: 'Hardening Container & Host Attack Surface',
    chapterLabel: 'Chapter 08 · Topic 66',
    lessonUrl: '/docs/docker-security/docker-attack-surface',
    layout: 'grid',
    summary: 'Summarizes the core attack vectors (`docker.sock`, `--privileged`, writable rootfs) and their mitigations.',
    nodes: [
      { id: 'sock', label: 'Protect docker.sock', sublabel: 'Never Mount Into Untrusted Apps', category: 'security', description: 'Socket access equals root host access.' },
      { id: 'priv', label: 'Ban --privileged', sublabel: 'Disables All Namespace/Cap Guards', category: 'problem', description: 'Grants container full host device access.' },
      { id: 'ro', label: 'Enforce --read-only', sublabel: 'Immutable Runtime Rootfs', category: 'solution', description: 'Blocks runtime tampering and dropped malware binaries.' },
      { id: 'lsm', label: 'Seccomp + AppArmor', sublabel: 'Default Syscall Filtering', category: 'kernel', description: 'Blocks ~44 risky syscalls automatically.' },
    ],
  }),
];
