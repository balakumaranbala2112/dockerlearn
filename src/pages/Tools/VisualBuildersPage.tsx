import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Boxes,
  Check,
  Copy,
  Plus,
  Terminal,
  Trash2,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

type BuilderMode = 'run' | 'compose';

interface ComposeServiceDraft {
  id: string;
  name: string;
  image: string;
  port: string;
  network: 'edge_net' | 'db_net';
  volume: string;
  dependsOn: string;
  restart: 'unless-stopped' | 'no' | 'on-failure';
}

const SERVICE_TEMPLATES: Record<string, Omit<ComposeServiceDraft, 'id'>> = {
  proxy: {
    name: 'proxy',
    image: 'nginx:1.27-alpine',
    port: '80:80',
    network: 'edge_net',
    volume: './nginx.conf:/etc/nginx/nginx.conf:ro',
    dependsOn: 'api',
    restart: 'unless-stopped',
  },
  api: {
    name: 'api',
    image: 'myorg/api:1.0.0',
    port: '3000:3000',
    network: 'edge_net',
    volume: '',
    dependsOn: 'postgres',
    restart: 'unless-stopped',
  },
  postgres: {
    name: 'postgres',
    image: 'postgres:16-alpine',
    port: '',
    network: 'db_net',
    volume: 'pg_data:/var/lib/postgresql/data',
    dependsOn: '',
    restart: 'unless-stopped',
  },
  redis: {
    name: 'redis',
    image: 'redis:7-alpine',
    port: '',
    network: 'db_net',
    volume: '',
    dependsOn: '',
    restart: 'unless-stopped',
  },
};

export function VisualBuildersPage() {
  useDocumentTitle('Visual Command & Compose Builders | DockerLearn');
  const [mode, setMode] = useState<BuilderMode>('run');
  const [copied, setCopied] = useState(false);

  // docker run builder state
  const [runImage, setRunImage] = useState('nginx:1.27-alpine');
  const [runName, setRunName] = useState('web-server');
  const [runDetached, setRunDetached] = useState(true);
  const [runRm, setRunRm] = useState(false);
  const [runPort, setRunPort] = useState('8080:80');
  const [runVolume, setRunVolume] = useState('');
  const [runNetwork, setRunNetwork] = useState('app-net');
  const [runEnv, setRunEnv] = useState('NODE_ENV=production');
  const [runRestart, setRunRestart] = useState('unless-stopped');
  const [runMemory, setRunMemory] = useState('512m');
  const [runUser, setRunUser] = useState('');

  // Compose stack builder state
  const [services, setServices] = useState<ComposeServiceDraft[]>([
    { ...SERVICE_TEMPLATES.api, id: 'svc-1' },
    { ...SERVICE_TEMPLATES.postgres, id: 'svc-2' },
  ]);

  const runTokens: { flag: string; reason: string }[] = [
    { flag: 'docker run', reason: 'Creates and starts a new container from an image' },
  ];
  if (runDetached) runTokens.push({ flag: '-d', reason: 'Runs in background and prints container ID' });
  if (runRm) runTokens.push({ flag: '--rm', reason: 'Auto-removes container filesystem when it stops' });
  if (runName.trim()) runTokens.push({ flag: `--name ${runName.trim()}`, reason: 'Assigns a memorable DNS/CLI name' });
  if (runPort.trim()) runTokens.push({ flag: `-p ${runPort.trim()}`, reason: 'Forwards host port → container port' });
  if (runVolume.trim()) runTokens.push({ flag: `-v ${runVolume.trim()}`, reason: 'Attaches persistent volume or host bind mount' });
  if (runNetwork.trim()) runTokens.push({ flag: `--network ${runNetwork.trim()}`, reason: 'Joins bridge network for DNS name discovery' });
  if (runEnv.trim()) runTokens.push({ flag: `-e ${runEnv.trim()}`, reason: 'Passes runtime environment variable' });
  if (runMemory.trim()) runTokens.push({ flag: `--memory ${runMemory.trim()}`, reason: 'Caps container RAM via Linux cgroups' });
  if (runUser.trim()) runTokens.push({ flag: `--user ${runUser.trim()}`, reason: 'Runs process under non-root UID' });
  if (!runRm && runRestart !== 'no') runTokens.push({ flag: `--restart ${runRestart}`, reason: 'Auto-restarts container after crashes/reboots' });
  runTokens.push({ flag: runImage.trim() || 'alpine:latest', reason: 'Source OCI image' });

  const runCommandText = runTokens.map((t) => t.flag).join(' \\\n  ');

  const moveService = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= services.length) return;
    const next = [...services];
    [next[idx], next[target]] = [next[target], next[idx]];
    setServices(next);
  };

  const addTemplate = (key: string) => {
    const tpl = SERVICE_TEMPLATES[key];
    if (!tpl) return;
    const suffix = services.some((s) => s.name === tpl.name) ? `-${services.length + 1}` : '';
    setServices((prev) => [
      ...prev,
      { ...tpl, id: `svc-${Date.now()}`, name: `${tpl.name}${suffix}` },
    ]);
  };

  const namedVolumes = services
    .map((s) => s.volume.trim())
    .filter((v) => v && !v.startsWith('.') && !v.startsWith('/'))
    .map((v) => v.split(':')[0]);

  const removeService = (svc: ComposeServiceDraft) => {
    setServices((prev) =>
      prev
        .filter((x) => x.id !== svc.id)
        .map((x) => (x.dependsOn === svc.name ? { ...x, dependsOn: '' } : x))
    );
  };

  const composeLines: string[] = ['services:'];
  for (const s of services) {
    composeLines.push(`  ${s.name || 'service'}:`);
    composeLines.push(`    image: ${s.image || 'alpine:latest'}`);
    if (s.restart !== 'no') composeLines.push(`    restart: ${s.restart}`);
    if (s.port.trim()) {
      composeLines.push('    ports:', `      - "${s.port.trim()}"`);
    }
    if (s.volume.trim()) {
      composeLines.push('    volumes:', `      - ${s.volume.trim()}`);
    }
    if (s.dependsOn.trim() && services.some((other) => other.name === s.dependsOn.trim())) {
      composeLines.push('    depends_on:', `      - ${s.dependsOn.trim()}`);
    }
    const depOnDb =
      s.dependsOn.trim() &&
      services.some((other) => other.name === s.dependsOn.trim() && other.network === 'db_net');
    const nets = depOnDb && s.network !== 'db_net' ? [s.network, 'db_net'] : [s.network];
    composeLines.push('    networks:', ...nets.map((n) => `      - ${n}`));
  }
  composeLines.push('', 'networks:', '  edge_net:', '  db_net:', '    internal: true');
  if (namedVolumes.length > 0) {
    composeLines.push('', 'volumes:');
    for (const v of [...new Set(namedVolumes)]) {
      composeLines.push(`  ${v}:`);
    }
  }
  const composeText = composeLines.join('\n');

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <PageContainer>
      <div className="mb-6 space-y-2 pb-6">
        <Link
          to="/tools"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Interactive Tools
        </Link>
        <div>
          <Badge variant="brand" className="font-mono">
            Visual Builders
          </Badge>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          docker run &amp; Compose Stack Builders
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Assemble production-safe <code className="font-mono">docker run</code> flags or wire a
          multi-tier <code className="font-mono">compose.yaml</code> visually with instant YAML and
          plain-English flag breakdowns.
        </p>

        <div className="flex flex-wrap gap-2 pt-2">
          <Button
            type="button"
            size="sm"
            variant={mode === 'run' ? 'brand' : 'outline'}
            onClick={() => setMode('run')}
          >
            <Terminal className="h-3.5 w-3.5" />
            docker run Flag Builder
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === 'compose' ? 'brand' : 'outline'}
            onClick={() => setMode('compose')}
          >
            <Boxes className="h-3.5 w-3.5" />
            Visual Compose Stack Builder
          </Button>
        </div>
      </div>

      {mode === 'run' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Container Runtime Flags</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Image[:tag]</label>
                <Input value={runImage} onChange={(e) => setRunImage(e.target.value)} className="h-9 font-mono text-xs" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Container --name</label>
                <Input value={runName} onChange={(e) => setRunName(e.target.value)} className="h-9 font-mono text-xs" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Port Map (-p host:cont)</label>
                <Input value={runPort} onChange={(e) => setRunPort(e.target.value)} placeholder="8080:80" className="h-9 font-mono text-xs" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Volume / Mount (-v)</label>
                <Input value={runVolume} onChange={(e) => setRunVolume(e.target.value)} placeholder="pg_data:/data" className="h-9 font-mono text-xs" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Network (--network)</label>
                <Input value={runNetwork} onChange={(e) => setRunNetwork(e.target.value)} className="h-9 font-mono text-xs" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Env Variable (-e)</label>
                <Input value={runEnv} onChange={(e) => setRunEnv(e.target.value)} className="h-9 font-mono text-xs" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Memory Cap (--memory)</label>
                <Input value={runMemory} onChange={(e) => setRunMemory(e.target.value)} placeholder="512m" className="h-9 font-mono text-xs" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Restart Policy</label>
                <select
                  value={runRestart}
                  disabled={runRm}
                  onChange={(e) => setRunRestart(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-background px-2 font-mono text-xs"
                >
                  <option value="unless-stopped">unless-stopped</option>
                  <option value="always">always</option>
                  <option value="on-failure">on-failure</option>
                  <option value="no">no</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Non-Root User (--user)</label>
                <Input value={runUser} onChange={(e) => setRunUser(e.target.value)} placeholder="10001:10001" className="h-9 font-mono text-xs" />
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-5">
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" checked={runDetached} onChange={(e) => setRunDetached(e.target.checked)} className="h-4 w-4 accent-brand" />
                  -d (detached)
                </label>
                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input type="checkbox" checked={runRm} onChange={(e) => setRunRm(e.target.checked)} className="h-4 w-4 accent-brand" />
                  --rm (ephemeral)
                </label>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 bg-surface/60 py-3">
              <CardTitle className="text-sm">Generated CLI Command</CardTitle>
              <div className="flex items-center gap-2">
                <Button asChild size="sm" variant="brand">
                  <Link
                    to={`/tools/terminal?cmd=${encodeURIComponent(
                      runTokens.map((t) => t.flag).join(' ')
                    )}`}
                  >
                    <Terminal className="h-3.5 w-3.5" />
                    Try in Terminal
                  </Link>
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => handleCopy(runTokens.map((t) => t.flag).join(' '))}>
                  {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy One-Line'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <pre className="overflow-x-auto rounded-lg border border-code-border bg-code-bg p-3.5 font-mono text-xs text-brand">
                {runCommandText}
              </pre>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Flag-by-Flag Explanation
                </div>
                {runTokens.map((t, i) => (
                  <div key={i} className="flex items-start justify-between gap-3 rounded border border-border bg-surface/40 px-3 py-1.5 text-xs">
                    <code className="font-mono font-semibold text-foreground shrink-0">{t.flag}</code>
                    <span className="text-right text-prose">{t.reason}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <CardTitle className="text-sm">Services ({services.length})</CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  {(['proxy', 'api', 'postgres', 'redis'] as const).map((tpl) => (
                    <Button key={tpl} type="button" size="sm" variant="outline" onClick={() => addTemplate(tpl)} className="h-7 px-2 text-xs">
                      <Plus className="h-3 w-3" />
                      {tpl}
                    </Button>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {services.map((svc, idx) => (
                  <div key={svc.id} className="rounded-lg border border-border bg-surface/40 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-brand">#{idx + 1} Service</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label="Move service up"
                          disabled={idx === 0}
                          onClick={() => moveService(idx, -1)}
                          className="rounded border border-border bg-background p-1 text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move service down"
                          disabled={idx === services.length - 1}
                          onClick={() => moveService(idx, 1)}
                          className="rounded border border-border bg-background p-1 text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${svc.name}`}
                          onClick={() => removeService(svc)}
                          className="rounded border border-border bg-background p-1 text-muted-foreground hover:text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Input
                        value={svc.name}
                        onChange={(e) => {
                          const prevName = svc.name;
                          const nextName = e.target.value;
                          setServices((p) =>
                            p.map((x) =>
                              x.id === svc.id
                                ? { ...x, name: nextName }
                                : x.dependsOn === prevName
                                  ? { ...x, dependsOn: nextName }
                                  : x
                            )
                          );
                        }}
                        placeholder="Service name"
                        className="h-8 font-mono text-xs"
                      />
                      <Input
                        value={svc.image}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((x) => (x.id === svc.id ? { ...x, image: e.target.value } : x))
                          )
                        }
                        placeholder="Image"
                        className="h-8 font-mono text-xs"
                      />
                      <Input
                        value={svc.port}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((x) => (x.id === svc.id ? { ...x, port: e.target.value } : x))
                          )
                        }
                        placeholder="Ports (e.g. 3000:3000)"
                        className="h-8 font-mono text-xs"
                      />
                      <select
                        value={svc.network}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((x) =>
                              x.id === svc.id
                                ? { ...x, network: e.target.value as 'edge_net' | 'db_net' }
                                : x
                            )
                          )
                        }
                        className="h-8 rounded-md border border-border bg-background px-2 font-mono text-xs"
                      >
                        <option value="edge_net">edge_net (public bridge)</option>
                        <option value="db_net">db_net (internal: true)</option>
                      </select>
                      <Input
                        value={svc.volume}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((x) => (x.id === svc.id ? { ...x, volume: e.target.value } : x))
                          )
                        }
                        placeholder="Volume (e.g. pg_data:/data)"
                        className="h-8 font-mono text-xs"
                      />
                      <Input
                        value={svc.dependsOn}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((x) => (x.id === svc.id ? { ...x, dependsOn: e.target.value } : x))
                          )
                        }
                        placeholder="depends_on service"
                        className="h-8 font-mono text-xs"
                      />
                      <select
                        value={svc.restart}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((x) =>
                              x.id === svc.id
                                ? {
                                    ...x,
                                    restart: e.target.value as 'unless-stopped' | 'no' | 'on-failure',
                                  }
                                : x
                            )
                          )
                        }
                        className="h-8 rounded-md border border-border bg-background px-2 font-mono text-xs sm:col-span-2"
                      >
                        <option value="unless-stopped">restart: unless-stopped</option>
                        <option value="on-failure">restart: on-failure</option>
                        <option value="no">restart: no</option>
                      </select>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card className="lg:col-span-6">
            <CardHeader className="flex flex-row items-center justify-between bg-surface/60 py-3">
              <CardTitle className="font-mono text-sm">compose.yaml</CardTitle>
              <Button type="button" size="sm" variant="outline" onClick={() => handleCopy(composeText)}>
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy YAML'}
              </Button>
            </CardHeader>
            <CardContent className="p-4">
              <pre className={cn('overflow-x-auto rounded-lg border border-code-border bg-code-bg p-4 font-mono text-xs text-foreground')}>
                {composeText}
              </pre>
            </CardContent>
          </Card>
        </div>
      )}
    </PageContainer>
  );
}
