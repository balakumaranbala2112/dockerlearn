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

export const ARCHITECTURE_DIAGRAMS: AnyDiagramDefinition[] = [
  dockerArchitectureDiagram,
  virtualMachineArchitectureDiagram,
  {
    id: 'container-vs-vm',
    kind: 'custom',
    title: 'Container vs Virtual Machine',
    chapterLabel: 'Chapter 01 · Topic 06',
    lessonUrl: '/docs/why-docker-exists/container-vs-vm',
    summary:
      'Side-by-side comparison of hardware-virtualized guest OS stacks versus host-kernel-shared Docker containers.',
    explanation:
      'Virtual machines emulate hardware and boot a dedicated Guest OS per workload. Containers share the host Linux kernel and isolate processes using kernel namespaces and cgroups—achieving millisecond startup and minimal memory overhead.',
  },
  dockerProblemSolutionDiagram,
  dockerClientServerDiagram,
  {
    id: 'docker-image-layers',
    kind: 'custom',
    title: 'Docker Image Layers & OverlayFS',
    chapterLabel: 'Chapter 03 · Topic 21',
    lessonUrl: '/docs/docker-images/docker-image-layers',
    summary:
      'Interactive stack showing immutable read-only image layers (`lowerdir`), writable container layer (`upperdir`), and Copy-on-Write.',
    explanation:
      'Each Dockerfile instruction creates an immutable content-addressable layer. When a container runs, OverlayFS mounts a thin writable upperdir on top so multiple containers share identical read-only base layers safely.',
  },
  containerIsolationDiagram,
  dockerNetworkingDiagram,
  dockerStorageDiagram,
  dockerComposeDiagram,
  dockerSecurityDiagram,
  productionDockerDiagram,
];

export function getDiagramById(id: string): AnyDiagramDefinition | undefined {
  return ARCHITECTURE_DIAGRAMS.find((d) => d.id === id);
}
