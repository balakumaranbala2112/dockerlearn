import React, { useState } from 'react';
import { Globe, Network as NetworkIcon, RotateCcw, Shield, WifiOff } from 'lucide-react';
import {
  NetworkSceneCanvas,
  type NetTraceAction,
  type SimContainerNode,
  type SimNetwork,
} from './NetworkSceneCanvas';
import { useDockerSimStore } from '@/stores/useDockerSimStore';
import { cn } from '@/lib/utils';

const INITIAL_NETWORKS: SimNetwork[] = [
  { id: 'net-app', name: 'app-net', subnet: '172.20.0.0/16', driver: 'bridge' },
  { id: 'net-billing', name: 'billing-net', subnet: '172.21.0.0/16', driver: 'bridge' },
];

const INITIAL_CONTAINERS: SimContainerNode[] = [
  {
    id: 'ct-api',
    name: 'api',
    image: 'node-api:1.0',
    networkId: 'app-net',
    ip: '172.20.0.2',
    hostPort: 8080,
    containerPort: 80,
  },
  {
    id: 'ct-db',
    name: 'db',
    image: 'postgres:16',
    networkId: 'app-net',
    ip: '172.20.0.3',
    hostPort: null,
    containerPort: 5432,
  },
  {
    id: 'ct-ledger',
    name: 'ledger',
    image: 'go-worker:1.0',
    networkId: 'billing-net',
    ip: '172.21.0.2',
    hostPort: null,
    containerPort: 9000,
  },
];

const QUICK_COMMANDS = [
  'docker network create payments-net',
  'docker run -d --name worker --network payments-net redis:alpine',
  'docker exec api curl http://db:5432',
  'docker exec api curl http://ledger:9000',
  'docker exec api curl https://api.github.com',
  'curl localhost:8080',
  'docker run -d --name edge --network host nginx:alpine',
  'docker run -d --name sandbox --network none alpine',
];

function computeNextSubnet(index: number): string {
  return `172.${20 + index}.0.0/16`;
}

function computeNextIp(subnet: string, existingCount: number): string {
  const prefix = subnet.split('.').slice(0, 2).join('.');
  return `${prefix}.0.${2 + existingCount}`;
}

export function NetworkVisualizer() {
  const [networks, setNetworks] = useState<SimNetwork[]>(() => INITIAL_NETWORKS.map((n) => ({ ...n })));
  const [containers, setContainers] = useState<SimContainerNode[]>(() =>
    INITIAL_CONTAINERS.map((c) => ({ ...c }))
  );
  const [selectedMode, setSelectedMode] = useState<'bridge' | 'host' | 'none'>('bridge');
  const [activeAction, setActiveAction] = useState<NetTraceAction>('same-net-dns');
  const [pulseSeq, setPulseSeq] = useState(0);
  const [commandInput, setCommandInput] = useState('docker network create payments-net');
  const [whatHappened, setWhatHappened] = useState<string>(
    'Containers api and db share app-net (172.20.0.0/16) via veth pairs and resolve names with 127.0.0.11 DNS.'
  );
  const [terminalLog, setTerminalLog] = useState<string[]>([
    '$ docker network create app-net && docker network create billing-net',
    'Bridge app-net (172.20.0.0/16) and billing-net (172.21.0.0/16) created with embedded 127.0.0.11 DNS.',
  ]);

  const executeCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    if (cmd === 'reset' || cmd === 'clear') {
      setNetworks(INITIAL_NETWORKS.map((n) => ({ ...n })));
      setContainers(INITIAL_CONTAINERS.map((c) => ({ ...c })));
      setSelectedMode('bridge');
      setActiveAction('same-net-dns');
      setPulseSeq((n) => n + 1);
      const msg = 'Reset Docker host networks to app-net, billing-net, and default containers.';
      setWhatHappened(msg);
      setTerminalLog(['$ reset', msg]);
      return;
    }

    // 1. docker network create <name>
    const netCreateMatch = cmd.match(/^docker\s+network\s+create\s+(?:--driver\s+\S+\s+)?([a-zA-Z0-9_-]+)/);
    if (netCreateMatch) {
      const netName = netCreateMatch[1];
      setSelectedMode('bridge');
      if (networks.some((n) => n.name === netName)) {
        const msg = `Network "${netName}" already exists inside the Docker host.`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }
      const nextSubnet = computeNextSubnet(networks.length);
      setNetworks((prev) => [
        ...prev,
        { id: `net-${netName}`, name: netName, subnet: nextSubnet, driver: 'bridge' },
      ]);
      useDockerSimStore.getState().runCommand(cmd);
      setActiveAction('idle');
      const msg = `Created bridge network "${netName}" (${nextSubnet}) with embedded DNS 127.0.0.11 inside Docker host.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    // 2. docker run ... --network <net|host|none>
    if (cmd.startsWith('docker run')) {
      const tokens = cmd.match(/"[^"]+"|'[^']+'|\S+/g) ?? [];
      let name = `app-${containers.length + 1}`;
      let netTarget = networks[0]?.name ?? 'app-net';
      let hostPort: number | null = null;
      let containerPort = 80;
      let image = 'alpine';

      for (let i = 0; i < tokens.length; i += 1) {
        const t = tokens[i];
        if (t === '--name' && tokens[i + 1]) name = tokens[++i];
        else if (t.startsWith('--name=')) name = t.slice(7);
        else if ((t === '--network' || t === '--net') && tokens[i + 1]) netTarget = tokens[++i];
        else if (t.startsWith('--network=')) netTarget = t.slice(10);
        else if (t === '-p' && tokens[i + 1]) {
          const [hp, cp] = tokens[++i].split(':');
          hostPort = Number(hp) || 8080;
          containerPort = Number(cp) || 80;
        } else if (
          i >= 2 &&
          !t.startsWith('-') &&
          !['--name', '--network', '--net', '-p'].includes(tokens[i - 1])
        ) {
          image = t;
        }
      }

      if (netTarget === 'host') {
        setSelectedMode('host');
        setActiveAction('host-mode');
        setContainers((prev) => [
          ...prev.filter((c) => c.networkId !== 'host'),
          { id: `ct-${name}`, name, image, networkId: 'host', ip: '192.168.1.50 (host)', hostPort: null, containerPort: 80 },
        ]);
        const msg = `Started "${name}" with --network host: shares host eth0 directly (zero NAT or docker0 bridge overhead).`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }

      if (netTarget === 'none') {
        setSelectedMode('none');
        setActiveAction('none-mode');
        setContainers((prev) => [
          ...prev.filter((c) => c.networkId !== 'none'),
          { id: `ct-${name}`, name, image, networkId: 'none', ip: '127.0.0.1 (lo)', hostPort: null, containerPort: 0 },
        ]);
        const msg = `Started "${name}" with --network none: only loopback lo exists (no eth0, no internet, no LAN).`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }

      setSelectedMode('bridge');
      let targetNetObj = networks.find((n) => n.name === netTarget);
      let updatedNetworks = networks;
      if (!targetNetObj) {
        const nextSubnet = computeNextSubnet(networks.length);
        targetNetObj = { id: `net-${netTarget}`, name: netTarget, subnet: nextSubnet, driver: 'bridge' };
        updatedNetworks = [...networks, targetNetObj];
        setNetworks(updatedNetworks);
      }

      const existingInNet = containers.filter((c) => c.networkId === netTarget).length;
      const ip = computeNextIp(targetNetObj.subnet, existingInNet);
      const newCt: SimContainerNode = {
        id: `ct-${name}-${Date.now()}`,
        name,
        image,
        networkId: netTarget,
        ip,
        hostPort,
        containerPort,
      };
      setContainers((prev) => [...prev.filter((c) => c.name !== name), newCt]);
      useDockerSimStore.getState().runCommand(cmd);
      setActiveAction(hostPort ? 'ingress' : 'same-net-dns');
      setPulseSeq((n) => n + 1);
      const msg = `Attached "${name}" (${ip}) to bridge "${netTarget}" via a veth pair${hostPort ? ` and published :${hostPort}->:${containerPort}` : ''}.`;
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    // 3. Structured docker exec <src> curl <url> honoring network membership & none mode
    const execMatch = cmd.match(/^docker\s+exec\s+(\S+)\s+curl\s+(\S+)/i);
    if (execMatch) {
      const [, srcName, targetUrl] = execMatch;
      const srcCt = containers.find((c) => c.name === srcName);
      if (!srcCt) {
        const msg = `Error response from daemon: No such running container "${srcName}".`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }

      if (srcCt.networkId === 'none') {
        setSelectedMode('none');
        setActiveAction('none-mode');
        setPulseSeq((n) => n + 1);
        const msg = `Blocked in "${srcName}": --network none removes eth0 and DNS, so ${targetUrl} fails with "Could not resolve host".`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }

      if (targetUrl.startsWith('https://') || targetUrl.includes('.com') || targetUrl.includes('.org')) {
        setSelectedMode(srcCt.networkId === 'host' ? 'host' : 'bridge');
        setActiveAction(srcCt.networkId === 'host' ? 'host-mode' : 'egress');
        setPulseSeq((n) => n + 1);
        const msg =
          srcCt.networkId === 'host'
            ? `Host-mode container "${srcName}" connected straight out via host NIC eth0 (no NAT).`
            : `Container "${srcName}" sent packet -> veth0 -> ${srcCt.networkId} -> NAT MASQUERADE (src rewritten to host 192.168.1.50) -> Internet.`;
        setWhatHappened(msg);
        setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        return;
      }

      const hostOnly = targetUrl.replace(/^https?:\/\//i, '').split(/[/:]/)[0];
      const tgtCt = containers.find((c) => c.name === hostOnly);
      if (tgtCt) {
        setSelectedMode('bridge');
        if (srcCt.networkId === tgtCt.networkId) {
          setActiveAction('same-net-dns');
          setPulseSeq((n) => n + 1);
          const msg = `Docker DNS 127.0.0.11 resolved "${tgtCt.name}" -> ${tgtCt.ip} inside ${srcCt.networkId}; packet crossed bridge cleanly.`;
          setWhatHappened(msg);
          setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        } else {
          setActiveAction('cross-net-blocked');
          setPulseSeq((n) => n + 1);
          const msg = `Blocked by bridge isolation: "${srcCt.name}" (${srcCt.networkId}) cannot reach "${tgtCt.name}" (${tgtCt.networkId}). Connect both to a shared network first.`;
          setWhatHappened(msg);
          setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
        }
        return;
      }
    }

    if (cmd.startsWith('curl localhost') || cmd.includes('8080')) {
      setSelectedMode('bridge');
      setActiveAction('ingress');
      setPulseSeq((n) => n + 1);
      const msg =
        'Browser packet entered Host :8080 -> iptables DNAT -> br-app-net -> veth0 -> container api :80 (200 OK).';
      setWhatHappened(msg);
      setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, msg]);
      return;
    }

    const helpMsg =
      'Try: docker network create <name>, docker run -d --name <n> --network <net|host|none> <img >, docker exec api curl http://db:5432, or reset';
    setWhatHappened(helpMsg);
    setTerminalLog((prev) => [...prev.slice(-5), `$ ${cmd}`, helpMsg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeCommand(commandInput);
  };

  return (
    <div className="space-y-6">
      {/* Top Scenario Switcher Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Network mode and packet trace">
          <button
            type="button"
            onClick={() => {
              setSelectedMode('bridge');
              setActiveAction('same-net-dns');
              setPulseSeq((n) => n + 1);
              setWhatHappened(
                'Same-network DNS: 127.0.0.11 resolves "db" -> 172.20.0.3 across veth pairs on app-net.'
              );
            }}
            className={cn(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              selectedMode === 'bridge' && activeAction === 'same-net-dns'
                ? 'bg-brand text-brand-foreground'
                : 'bg-surface text-foreground hover:bg-accent'
            )}
          >
            <NetworkIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bridge &amp; DNS</span>
          </button>

          <button
            type="button"
            onClick={() => executeCommand('docker exec api curl http://ledger:9000')}
            className={cn(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              selectedMode === 'bridge' && activeAction === 'cross-net-blocked'
                ? 'bg-danger text-destructive-foreground'
                : 'bg-surface text-foreground hover:bg-accent'
            )}
          >
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cross-Network Blocked</span>
          </button>

          <button
            type="button"
            onClick={() => executeCommand('curl localhost:8080')}
            className={cn(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              selectedMode === 'bridge' && activeAction === 'ingress'
                ? 'bg-brand text-brand-foreground'
                : 'bg-surface text-foreground hover:bg-accent'
            )}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browser -&gt; -p 8080:80</span>
          </button>

          <button
            type="button"
            onClick={() => executeCommand('docker exec api curl https://api.github.com')}
            className={cn(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              selectedMode === 'bridge' && activeAction === 'egress'
                ? 'bg-brand text-brand-foreground'
                : 'bg-surface text-foreground hover:bg-accent'
            )}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Container -&gt; Internet (NAT)</span>
          </button>

          <button
            type="button"
            onClick={() => executeCommand('docker run -d --name edge --network host nginx:alpine')}
            className={cn(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              selectedMode === 'host'
                ? 'bg-warning text-foreground'
                : 'bg-surface text-foreground hover:bg-accent'
            )}
          >
            <span>--network host</span>
          </button>

          <button
            type="button"
            onClick={() => executeCommand('docker run -d --name sandbox --network none alpine')}
            className={cn(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              selectedMode === 'none'
                ? 'bg-foreground text-background'
                : 'bg-surface text-foreground hover:bg-accent'
            )}
          >
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>--network none</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => executeCommand('reset')}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-surface px-4 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* RoughJS Networks & Internet Scene Canvas */}
      <NetworkSceneCanvas
        networks={networks}
        containers={containers}
        activeAction={activeAction}
        pulseSeq={pulseSeq}
        selectedMode={selectedMode}
      />

      {/* One-line "What just happened:" narration */}
      <p className="text-center text-sm leading-relaxed text-prose" aria-live="polite">
        <span className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-brand">
          What just happened:
        </span>
        {whatHappened}
      </p>

      {/* Interactive Network Terminal + Preset Commands */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_COMMANDS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setCommandInput(preset);
                executeCommand(preset);
              }}
              className="min-h-[36px] max-w-full break-all rounded-lg bg-surface px-2.5 py-1.5 text-left font-mono text-xs text-foreground transition-colors hover:bg-brand-subtle hover:text-brand cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex min-w-0 gap-2">
          <label htmlFor="network-sim-cmd" className="sr-only">
            Run Docker networking command
          </label>
          <input
            id="network-sim-cmd"
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder="Try: docker network create app-net | docker run -d --name worker --network payments-net redis"
            className="min-h-[44px] min-w-0 flex-1 rounded-xl bg-code-bg px-3.5 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            className="min-h-[44px] shrink-0 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 cursor-pointer"
          >
            Run
          </button>
        </form>

        <div
          aria-live="polite"
          className="space-y-1.5 overflow-x-auto rounded-xl bg-zinc-950 p-3.5 font-mono text-xs text-zinc-200 dark:bg-zinc-900"
        >
          {terminalLog.map((line, idx) => (
            <div
              key={`${idx}-${line.slice(0, 12)}`}
              className={`break-words ${line.startsWith('$') ? 'text-amber-300' : 'text-zinc-300'}`}
            >
              {line}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
