import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const dockerClientServerDiagram: FlowDiagramDefinition = compileDiagramSpec({
  id: 'docker-client-server',
  title: 'Docker Client-Server Architecture',
  chapterLabel: 'Chapter 02 · Topic 13',
  lessonUrl: '/docs/docker-fundamentals/docker-client-server-architecture',
  layout: 'left-to-right',
  summary:
    'Demonstrates how the Docker CLI communicates with local or remote Docker daemons over Unix sockets, SSH tunnels, or mutual-TLS TCP.',
  explanation:
    'Because the Docker CLI and Docker Daemon are decoupled processes speaking HTTP/REST, your local `docker` CLI can seamlessly control either the local daemon or a remote server via `docker context`.',
  nodes: [
    {
      id: 'local-cli',
      label: 'Local Docker CLI',
      sublabel: 'Developer Workstation',
      layerTag: 'Client',
      category: 'client',
      description: 'CLI configured with default or custom `docker context`.',
      details: ['Switches between local and remote hosts via DOCKER_HOST or `docker context use`.'],
      cliCommand: 'docker context ls',
    },
    {
      id: 'ci-cli',
      label: 'CI/CD Runner CLI',
      sublabel: 'Remote Automation',
      layerTag: 'Client',
      category: 'client',
      description: 'Automated build/deploy runner issuing Docker CLI or SDK calls over SSH/TLS.',
      details: ['Uses SSH keys or mutual TLS client certificates for authentication.'],
    },
    {
      id: 'unix-sock',
      label: 'Unix Domain Socket',
      sublabel: 'unix:///var/run/docker.sock',
      layerTag: 'Transport',
      category: 'runtime',
      description: 'Default local IPC socket on Linux hosts (and inside the Docker Desktop VM).',
      details: ['Root-equivalent privilege: never mount docker.sock into untrusted containers.'],
    },
    {
      id: 'remote-transport',
      label: 'SSH / TLS TCP (:2376)',
      sublabel: 'ssh://user@prod-host',
      layerTag: 'Transport',
      category: 'security',
      description: 'Encrypted network transport allowing remote Docker management without exposing plaintext port 2375.',
      details: ['SSH contexts tunnel directly into the remote host Unix socket cleanly.'],
      cliCommand: 'docker -H ssh://ubuntu@203.0.113.10 ps',
    },
    {
      id: 'rest-api',
      label: 'Docker Engine REST API',
      sublabel: '/v1.45/containers/json',
      layerTag: 'Server API',
      category: 'daemon',
      description: 'HTTP JSON endpoint inside dockerd handling container, image, volume, and network operations.',
      details: ['Same API consumed by Docker CLI, Docker Compose, and Testcontainers SDKs.'],
    },
  ],
  edges: [
    { id: 'e-local-sock', source: 'local-cli', target: 'unix-sock', protocol: 'Local IPC' },
    { id: 'e-ci-remote', source: 'ci-cli', target: 'remote-transport', protocol: 'Encrypted' },
    { id: 'e-sock-api', source: 'unix-sock', target: 'rest-api', protocol: 'HTTP' },
    { id: 'e-remote-api', source: 'remote-transport', target: 'rest-api', protocol: 'HTTP' },
  ],
  steps: [
    {
      title: 'Local Unix Socket Flow',
      description: 'On a developer machine, the CLI talks to dockerd over `/var/run/docker.sock` without touching TCP.',
      focusedNodeId: 'unix-sock',
      activeNodeIds: ['local-cli', 'unix-sock', 'rest-api'],
      activeEdgeIds: ['e-local-sock', 'e-sock-api'],
    },
    {
      title: 'Remote SSH / TLS Flow',
      description: 'Remote clients or CI runners connect securely over SSH or mTLS to reach the exact same REST API.',
      focusedNodeId: 'remote-transport',
      activeNodeIds: ['ci-cli', 'remote-transport', 'rest-api'],
      activeEdgeIds: ['e-ci-remote', 'e-remote-api'],
    },
  ],
});
