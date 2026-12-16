import type { AnyDiagramDefinition } from '@/components/diagrams/engine/types';
import { virtualMachineArchitectureDiagram } from './chapter-01/virtualMachineArchitecture';
import { dockerProblemSolutionDiagram } from './chapter-01/dockerProblemSolutionDiagram';
import { dockerArchitectureDiagram } from './chapter-02/dockerArchitecture';
import { dockerClientServerDiagram } from './chapter-02/dockerClientServerDiagram';
import { containerIsolationDiagram } from './chapter-04/containerIsolationDiagram';
import { dockerNetworkingDiagram } from './chapter-05/dockerNetworkingDiagram';
import { dockerStorageDiagram } from './chapter-06/dockerStorageDiagram';
import { dockerComposeDiagram } from './chapter-07/dockerComposeDiagram';
import { dockerSecurityDiagram } from './chapter-08/dockerSecurityDiagram';
import { productionDockerDiagram } from './chapter-09/productionDockerDiagram';
import { chapter01Specs } from './specs/chapter01Specs';
import { chapter02Specs } from './specs/chapter02Specs';
import { chapter03Specs } from './specs/chapter03Specs';
import { chapter04Specs } from './specs/chapter04Specs';
import { chapter05Specs } from './specs/chapter05Specs';
import { chapter06Specs } from './specs/chapter06Specs';
import { chapter07Specs } from './specs/chapter07Specs';
import { chapter08Specs } from './specs/chapter08Specs';
import { chapter09Specs } from './specs/chapter09Specs';

export const CUSTOM_ILLUSTRATED_DIAGRAMS: AnyDiagramDefinition[] = [
  {
    id: 'container-vs-vm',
    kind: 'custom',
    title: 'Container vs Virtual Machine',
    chapterLabel: 'Chapter 01 · Topic 06',
    lessonUrl: '/docs/why-docker-exists/container-vs-vm',
    summary:
      'Illustrated "Separate Houses vs Apartment Building" analogy and interactive kernel/hypervisor stack comparison.',
    explanation:
      'Virtual machines emulate hardware and boot a dedicated Guest OS per workload. Containers share the host Linux kernel and isolate processes using kernel namespaces and cgroups.',
  },
  {
    id: 'docker-image-layers',
    kind: 'custom',
    title: 'Docker Image Layers & Copy-on-Write',
    chapterLabel: 'Chapter 03 · Topic 21',
    lessonUrl: '/docs/docker-images/docker-image-layers',
    summary:
      'Interactive OverlayFS stack demonstrating zero-copy reads, Copy-on-Write copy-up, and whiteout deletions.',
    explanation:
      'Each Dockerfile instruction creates an immutable read-only layer. When a container runs, OverlayFS mounts a thin writable upperdir on top.',
  },
  {
    id: 'multi-stage-build',
    kind: 'custom',
    title: 'Multi-Stage Build Pipeline',
    chapterLabel: 'Chapter 03 · Topic 25',
    lessonUrl: '/docs/docker-images/multi-stage-build-architecture',
    summary:
      'Illustrated two-stage build comparison showing how COPY --from=builder drops 90% of image bloat.',
    explanation:
      'Separating heavy SDKs, compilers, and devDependencies into a discarded builder stage keeps production images tiny and hardened.',
  },
  {
    id: 'port-mapping',
    kind: 'custom',
    title: 'Port Mapping & iptables DNAT',
    chapterLabel: 'Chapter 05 · Topic 39',
    lessonUrl: '/docs/docker-networking/port-mapping',
    summary:
      'Animated packet journey comparing -p 8080:80, -p 127.0.0.1:8080:80, and -P ephemeral publishing.',
    explanation:
      'Docker uses iptables DNAT rules on the host to rewrite incoming packets bound to host ports into the container network namespace.',
  },
  {
    id: 'bridge-dns',
    kind: 'custom',
    title: 'User-Defined Bridge & 127.0.0.11 DNS',
    chapterLabel: 'Chapter 05 · Topic 38 & 42',
    lessonUrl: '/docs/docker-networking/docker-dns-resolution',
    summary:
      'Interactive subnet diagram contrasting user-defined bridge automatic DNS lookup against legacy default docker0.',
    explanation:
      'User-defined bridges attach Docker’s embedded DNS resolver (127.0.0.11) so containers communicate cleanly by name.',
  },
  {
    id: 'storage-mounts',
    kind: 'custom',
    title: 'Volumes vs Bind Mounts vs tmpfs',
    chapterLabel: 'Chapter 06 · Topic 45 & 50',
    lessonUrl: '/docs/docker-volumes-and-storage/volume-vs-bind-mount',
    summary:
      'Interactive lifecycle test showing which storage tiers survive `docker rm` versus ephemeral upperdir and RAM.',
    explanation:
      'Named volumes decouple database state from container lifecycle, bind mounts map host folders for development, and tmpfs stores transient secrets in RAM.',
  },
  {
    id: 'compose-startup',
    kind: 'custom',
    title: 'Compose Startup Order & service_healthy',
    chapterLabel: 'Chapter 07 · Topic 55',
    lessonUrl: '/docs/docker-compose/compose-startup-workflow',
    summary:
      'Interactive staggered startup timeline showing network/volume initialization and HEALTHCHECK readiness gating.',
    explanation:
      'Compose provisions networks and volumes first, boots dependencies, and waits for HEALTHCHECK success when condition: service_healthy is configured.',
  },
  {
    id: 'healthcheck-lifecycle',
    kind: 'custom',
    title: 'Container HEALTHCHECK Lifecycle',
    chapterLabel: 'Chapter 07 · Topic 56',
    lessonUrl: '/docs/docker-compose/service-dependency',
    summary:
      'Trace starting grace windows, periodic probes, healthy readiness, and consecutive retry thresholds.',
    explanation:
      'Docker waits through --start-period before running periodic checks every --interval and flipping state to healthy or unhealthy.',
  },
];

export const LAB_FEATURED_DIAGRAMS: AnyDiagramDefinition[] = [
  ...CUSTOM_ILLUSTRATED_DIAGRAMS,
  dockerArchitectureDiagram,
  virtualMachineArchitectureDiagram,
  dockerProblemSolutionDiagram,
  dockerClientServerDiagram,
  containerIsolationDiagram,
  dockerNetworkingDiagram,
  dockerStorageDiagram,
  dockerComposeDiagram,
  dockerSecurityDiagram,
  productionDockerDiagram,
];

export const ARCHITECTURE_DIAGRAMS: AnyDiagramDefinition[] = [
  ...LAB_FEATURED_DIAGRAMS,
  ...chapter01Specs,
  ...chapter02Specs,
  ...chapter03Specs,
  ...chapter04Specs,
  ...chapter05Specs,
  ...chapter06Specs,
  ...chapter07Specs,
  ...chapter08Specs,
  ...chapter09Specs,
];

export function getDiagramById(id: string): AnyDiagramDefinition | undefined {
  return ARCHITECTURE_DIAGRAMS.find((d) => d.id === id);
}
