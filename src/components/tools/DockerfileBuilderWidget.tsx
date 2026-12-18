import { useEffect, useState, useMemo } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  GitCompare,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CodeBlock } from '@/components/documentation/CodeBlock';
import {
  BUILDER_LANGUAGES,
  generateBuilderOutputs,
  getDefaultBuilderConfig,
  type BaseImageStyle,
  type BuilderLanguage,
  type DockerfileBuilderConfig,
} from '@/lib/dockerfileBuilder/generator';
import { useLearningStore } from '@/stores/useLearningStore';
import { cn } from '@/lib/utils';

type OutputTab = 'dockerfile' | 'dockerignore' | 'compose';

export function DockerfileBuilderWidget({
  defaultLanguage,
  compact = false,
}: {
  defaultLanguage?: BuilderLanguage;
  compact?: boolean;
}) {
  const preferredStack = useLearningStore((s) => s.preferredStack);
  const initialLang: BuilderLanguage = defaultLanguage ?? preferredStack;

  const [config, setConfig] = useState<DockerfileBuilderConfig>(() =>
    getDefaultBuilderConfig(initialLang)
  );
  const [activeTab, setActiveTab] = useState<OutputTab>('dockerfile');
  const [showBadVsGood, setShowBadVsGood] = useState(false);
  const [selectedLineIdx, setSelectedLineIdx] = useState<number>(0);
  const [copiedTab, setCopiedTab] = useState<string | null>(null);

  useEffect(() => {
    if (!defaultLanguage) {
      setConfig(getDefaultBuilderConfig(preferredStack));
      setSelectedLineIdx(0);
    }
  }, [defaultLanguage, preferredStack]);

  const langMeta = BUILDER_LANGUAGES[config.language];
  const output = useMemo(() => generateBuilderOutputs(config), [config]);

  const dockerfileText = output.optimizedLines.map((l) => l.text).join('\n');
  const activeExplanation =
    output.optimizedLines[selectedLineIdx]?.explanation ??
    'Hover or click any Dockerfile line to inspect what it does and why it belongs there.';

  const handleLanguageChange = (nextLang: BuilderLanguage) => {
    setConfig(getDefaultBuilderConfig(nextLang));
    setSelectedLineIdx(0);
  };

  const handleFrameworkChange = (fwId: string) => {
    const fw = langMeta.frameworks.find((f) => f.id === fwId) ?? langMeta.frameworks[0];
    setConfig((prev) => ({
      ...prev,
      framework: fw.id,
      port: fw.defaultPort,
      startCommand: fw.defaultCmd,
    }));
  };

  const activeContent =
    activeTab === 'dockerfile'
      ? dockerfileText
      : activeTab === 'dockerignore'
      ? output.dockerignore
      : output.composeYaml;

  const activeFilename =
    activeTab === 'dockerfile'
      ? 'Dockerfile'
      : activeTab === 'dockerignore'
      ? '.dockerignore'
      : 'compose.yaml';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopiedTab(activeTab);
      setTimeout(() => setCopiedTab(null), 1500);
    } catch {
      // ignore clipboard error
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFilename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={cn('my-6 space-y-4', compact && 'rounded-2xl border border-border bg-surface/40 p-4 sm:p-5')}>
      {/* Controls Bar */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 bg-surface/60 py-3">
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <FileCode2 className="h-4 w-4 text-brand" />
            <span>Interactive Dockerfile Builder</span>
            <Badge variant="outline" className="font-mono text-xs font-normal">
              docker init stacks
            </Badge>
          </CardTitle>

          <Button
            type="button"
            size="sm"
            variant={showBadVsGood ? 'brand' : 'outline'}
            onClick={() => setShowBadVsGood((v) => !v)}
          >
            <GitCompare className="h-3.5 w-3.5" />
            {showBadVsGood ? 'Hide Bad vs Good' : 'Compare Bad vs Good'}
          </Button>
        </CardHeader>

        <CardContent className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground" htmlFor="builder-lang">
              Language / Stack
            </label>
            <select
              id="builder-lang"
              value={config.language}
              onChange={(e) => handleLanguageChange(e.target.value as BuilderLanguage)}
              className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
            >
              {Object.values(BUILDER_LANGUAGES).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground" htmlFor="builder-version">
              Runtime Version
            </label>
            <select
              id="builder-version"
              value={config.version}
              onChange={(e) => setConfig((p) => ({ ...p, version: e.target.value }))}
              className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
            >
              {langMeta.versions.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground" htmlFor="builder-fw">
              Framework Preset
            </label>
            <select
              id="builder-fw"
              value={config.framework}
              onChange={(e) => handleFrameworkChange(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
            >
              {langMeta.frameworks.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground" htmlFor="builder-pm">
              Package Manager
            </label>
            <select
              id="builder-pm"
              value={config.packageManager}
              onChange={(e) => setConfig((p) => ({ ...p, packageManager: e.target.value }))}
              className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
            >
              {langMeta.packageManagers.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground" htmlFor="builder-base">
              Base Image Flavour
            </label>
            <select
              id="builder-base"
              value={config.baseImage}
              onChange={(e) => {
                const nextBase = e.target.value as BaseImageStyle;
                setConfig((p) => ({
                  ...p,
                  baseImage: nextBase,
                  multiStage: nextBase === 'distroless' ? true : p.multiStage,
                }));
              }}
              className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-foreground"
            >
              {langMeta.supportedBases.map((b) => (
                <option key={b} value={b}>
                  {b === 'alpine'
                    ? 'Alpine (~minimal musl)'
                    : b === 'slim'
                    ? 'Slim (minimal Debian glibc)'
                    : 'Distroless (no shell / tiny)'}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground" htmlFor="builder-port">
              Exposed Port
            </label>
            <Input
              id="builder-port"
              type="number"
              min={1}
              max={65535}
              value={config.port}
              onChange={(e) => setConfig((p) => ({ ...p, port: Number(e.target.value) || 8080 }))}
              className="h-9 font-mono text-sm"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-foreground" htmlFor="builder-cmd">
              Start Command
            </label>
            <Input
              id="builder-cmd"
              type="text"
              value={config.startCommand}
              onChange={(e) => setConfig((p) => ({ ...p, startCommand: e.target.value }))}
              className="h-9 font-mono text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 sm:col-span-2 lg:col-span-4">
            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={config.multiStage || config.baseImage === 'distroless'}
                disabled={config.baseImage === 'distroless'}
                onChange={(e) => setConfig((p) => ({ ...p, multiStage: e.target.checked }))}
                className="h-4 w-4 accent-brand"
              />
              Multi-stage build {config.baseImage === 'distroless' ? '(required for distroless)' : ''}
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={config.nonRoot}
                onChange={(e) => setConfig((p) => ({ ...p, nonRoot: e.target.checked }))}
                className="h-4 w-4 accent-brand"
              />
              Non-root runtime user
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={config.healthcheck}
                disabled={config.baseImage === 'distroless'}
                onChange={(e) => setConfig((p) => ({ ...p, healthcheck: e.target.checked }))}
                className="h-4 w-4 accent-brand"
              />
              Include HEALTHCHECK {config.baseImage === 'distroless' ? '(requires non-distroless shell/runtime)' : ''}
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Bad vs Good Comparison View OR Standard Tabbed View */}
      {showBadVsGood ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card className="border-danger/40">
              <CardHeader className=" bg-danger-subtle/30 py-3">
                <CardTitle className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-danger">
                  <span>Naive (&ldquo;Bad&rdquo;) Single-Stage Dockerfile</span>
                  <span className="font-mono">~{output.comparison.badSizeMb} MB</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-4">
                <div className="overflow-x-auto rounded-lg border border-code-border bg-code-bg p-3 font-mono text-xs space-y-1">
                  {output.naiveLines.map((line, i) => (
                    <div key={i} className="space-y-0.5">
                      <div className="text-foreground whitespace-pre">{line.text}</div>
                      <div className="text-xs text-danger/90 font-sans">↳ {line.explanation}</div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{output.comparison.cacheSummaryBad}</p>
              </CardContent>
            </Card>

            <Card className="border-success/40">
              <CardHeader className=" bg-success-subtle/30 py-3">
                <CardTitle className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-success">
                  <span>Optimized (&ldquo;Good&rdquo;) Production Dockerfile</span>
                  <span className="font-mono">~{output.comparison.goodSizeMb} MB</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 p-4">
                <div className="overflow-x-auto rounded-lg border border-code-border bg-code-bg p-3 font-mono text-xs space-y-1">
                  {output.optimizedLines
                    .filter((l) => l.text.trim().length > 0)
                    .map((line, i) => (
                      <div key={i} className="text-foreground whitespace-pre">
                        {line.text}
                      </div>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground">{output.comparison.cacheSummaryGood}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2 lg:grid-cols-5">
              {output.comparison.checks.map((chk) => (
                <div
                  key={chk.label}
                  className="flex items-start gap-2 rounded-lg border border-border bg-surface/50 p-2.5 text-xs"
                >
                  {chk.good ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  )}
                  <span className="text-prose leading-snug">{chk.label}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 bg-surface/60 py-2.5">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'dockerfile', label: 'Dockerfile' },
                  { id: 'dockerignore', label: '.dockerignore' },
                  { id: 'compose', label: 'compose.yaml' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={cn(
                    'rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer',
                    activeTab === t.id
                      ? 'bg-background text-foreground shadow-2xs border border-border'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={handleCopy}>
                {copiedTab === activeTab ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleDownload}>
                <Download className="h-3.5 w-3.5" />
                Download
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {activeTab === 'dockerfile' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="overflow-x-auto bg-code-bg p-3 font-mono text-xs sm:text-sm lg:col-span-8">
                  {output.optimizedLines.map((line, idx) => (
                    <button
                      key={`${idx}-${line.text}`}
                      type="button"
                      onMouseEnter={() => setSelectedLineIdx(idx)}
                      onClick={() => setSelectedLineIdx(idx)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded px-2 py-1 text-left transition-colors cursor-pointer',
                        selectedLineIdx === idx
                          ? 'bg-brand-subtle/60 text-foreground'
                          : 'hover:bg-accent/50 text-prose'
                      )}
                    >
                      <span className="w-5 shrink-0 select-none text-right text-muted-foreground">
                        {idx + 1}
                      </span>
                      <code className="whitespace-pre [overflow-wrap:anywhere]">
                        {line.text || ' '}
                      </code>
                    </button>
                  ))}
                </div>

                <div className="flex flex-col justify-between bg-surface/40 p-4 lg:col-span-4 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Line {selectedLineIdx + 1} Explanation</span>
                    </div>
                    <p className="text-sm leading-relaxed text-prose">{activeExplanation}</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-3 text-xs space-y-1">
                    <div className="font-semibold text-foreground">Estimated Image Size</div>
                    <div className="font-mono text-brand">
                      ~{output.comparison.goodSizeMb} MB{' '}
                      <span className="text-muted-foreground">
                        (vs ~{output.comparison.badSizeMb} MB naive)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4">
                <CodeBlock
                  language={activeTab === 'compose' ? 'yaml' : 'bash'}
                  filename={activeFilename}
                  code={activeContent}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
