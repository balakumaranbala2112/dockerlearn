import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const chapter05Specs: FlowDiagramDefinition[] = [
  compileDiagramSpec({
    id: 'bridge-network',
    title: 'Default docker0 Bridge & NAT Masquerade',
    chapterLabel: 'Chapter 05 · Topic 37',
    lessonUrl: '/docs/docker-networking/bridge-network',
    layout: 'network-topology',
    summary: 'Shows how containers on the default docker0 bridge share an L2 virtual switch and reach the internet via outbound NAT.',
    nodes: [
      { id: 'c1', label: 'Container A (172.17.0.2)', sublabel: 'veth0', category: 'app', description: 'Assigned an IP in the default 172.17.0.0/16 subnet.' },
      { id: 'br0', label: 'docker0 Linux Bridge', sublabel: 'Gateway 172.17.0.1', category: 'network', description: 'Routes packets between attached containers and forwards outbound traffic.' },
      { id: 'nat', label: 'iptables MASQUERADE', sublabel: 'Host eth0 Outbound', category: 'kernel', description: 'Rewrites container private source IP to host IP for external internet requests.' },
    ],
  }),
  compileDiagramSpec({
    id: 'host-network',
    title: 'Host Network Mode (Zero NAT Stack)',
    chapterLabel: 'Chapter 05 · Topic 40',
    lessonUrl: '/docs/docker-networking/host-network',
    layout: 'split-compare',
    summary: 'Compares standard isolated bridge networking with `--network host` sharing the host network namespace directly.',
    nodes: [
      { id: 'br-c', lane: 'left', label: 'Bridge Container', sublabel: 'Own NET NS + veth + DNAT', category: 'network', description: 'Requires `-p` port mapping; isolated from host ports.' },
      { id: 'host-c', lane: 'right', label: 'Host-Mode Container', sublabel: '--network host (Linux)', category: 'os', description: 'Shares host eth0 and localhost directly with no NAT overhead, but port conflicts apply.', cliCommand: 'docker run --network host nginx' },
    ],
    edges: [],
  }),
  compileDiagramSpec({
    id: 'none-network',
    title: 'None Network Mode (Air-Gapped Sandbox)',
    chapterLabel: 'Chapter 05 · Topic 41',
    lessonUrl: '/docs/docker-networking/none-network',
    layout: 'layered-stack',
    summary: 'Illustrates `--network none`: a container with only a loopback (lo) interface and zero external connectivity.',
    nodes: [
      { id: 'proc', label: 'Offline Batch Job', sublabel: 'PDF / Crypto / ML Worker', category: 'app', description: 'Processes mounted input files without any network socket access.' },
      { id: 'lo', label: 'Loopback Only (127.0.0.1)', sublabel: 'No eth0 · No Default Route', category: 'security', description: 'Prevents data exfiltration and inbound connections completely.', cliCommand: 'docker run --rm --network none alpine ip addr' },
    ],
  }),
  compileDiagramSpec({
    id: 'container-to-container',
    title: 'Multi-Tier Container-to-Container Isolation',
    chapterLabel: 'Chapter 05 · Topic 43',
    lessonUrl: '/docs/docker-networking/container-to-container-communication',
    layout: 'network-topology',
    summary: 'Shows an edge proxy bridging a public-facing network and an internal database network.',
    nodes: [
      { id: 'proxy', label: 'Nginx Edge Proxy', sublabel: 'Attached to edge-net', category: 'network', description: 'Exposes port 80/443 publicly.' },
      { id: 'api', label: 'API Container', sublabel: 'edge-net + db-net', category: 'app', description: 'Bridges both networks so proxy reaches API and API reaches DB.' },
      { id: 'db', label: 'PostgreSQL Container', sublabel: 'db-net Only (--internal)', category: 'storage', description: 'Completely unreachable from the proxy or internet.' },
    ],
    edges: [
      { source: 'proxy', target: 'api', protocol: 'http://api:3000' },
      { source: 'api', target: 'db', protocol: 'postgres://db:5432' },
    ],
  }),
  compileDiagramSpec({
    id: 'docker-network-inspection',
    title: 'Diagnosing Subnets & Endpoints with network inspect',
    chapterLabel: 'Chapter 05 · Topic 44',
    lessonUrl: '/docs/docker-networking/docker-network-inspection',
    layout: 'left-to-right',
    summary: 'Follows the troubleshooting workflow from `docker network ls` to IPAM subnet inspection and container attachment checks.',
    nodes: [
      { id: 'ls', label: '1. docker network ls', sublabel: 'List Drivers & Names', category: 'client', description: 'Verify which network driver (bridge/host/none) exists.', cliCommand: 'docker network ls' },
      { id: 'inspect', label: '2. docker network inspect', sublabel: 'IPAM Subnet + Containers', category: 'network', description: 'Reveals attached container IPs, gateways, and subnet overlaps.', cliCommand: 'docker network inspect app-net' },
      { id: 'probe', label: '3. In-Container DNS Probe', sublabel: 'getent hosts / nc -zv', category: 'solution', description: 'Confirms 127.0.0.11 DNS resolution and target port reachability.' },
    ],
  }),
];
