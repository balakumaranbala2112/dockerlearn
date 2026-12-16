import { useState, useMemo } from 'react';
import { Check, Copy, Search, Terminal } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  COMMAND_CATEGORIES as CATEGORIES,
  DOCKER_COMMANDS as COMMANDS,
  type CommandCategory,
} from '@/data/commands';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function CommandReferencePage() {
  useDocumentTitle('Docker Command Reference | DockerLearn');
  const [activeCategory, setActiveCategory] = useState<CommandCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMANDS.filter((entry) => {
      const matchesCategory = activeCategory === 'All' || entry.category === activeCategory;
      const matchesQuery =
        !q ||
        entry.command.toLowerCase().includes(q) ||
        entry.explanation.toLowerCase().includes(q) ||
        entry.syntax.toLowerCase().includes(q) ||
        entry.example.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, query]);

  const handleCopy = async (commandName: string, example: string) => {
    try {
      await navigator.clipboard.writeText(example);
      setCopiedCmd(commandName);
      setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <PageContainer>
      <div className="mb-8 space-y-2 border-b border-border pb-6">
        <Badge variant="brand" className="font-mono">
          Command Reference
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Docker CLI Command Reference
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {COMMANDS.length} essential commands organized across Images, Containers, Networks,
          Volumes, Docker Compose, System Management, Inspection, and Troubleshooting.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                activeCategory === category
                  ? 'border-brand bg-brand-subtle text-brand'
                  : 'border-border bg-surface text-muted-foreground hover:text-foreground'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter commands..."
            className="pl-8 text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface p-8 text-center text-sm text-muted-foreground">
          No commands match &ldquo;{query}&rdquo; in {activeCategory}.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <Card key={item.command} className="overflow-hidden">
              <CardHeader className="border-b border-border bg-surface/60 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 font-mono text-sm">
                    <Terminal className="h-3.5 w-3.5 text-brand" />
                    {item.command}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {item.category}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.command, item.example)}
                      aria-label={`Copy ${item.command} example`}
                      className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {copiedCmd === item.command ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <p className="pt-1 text-sm text-prose">{item.explanation}</p>
              </CardHeader>
              <CardContent className="space-y-3 pt-4 text-xs">
                <div>
                  <span className="font-semibold uppercase tracking-wider text-xs text-muted-foreground">
                    Syntax
                  </span>
                  <pre className="mt-1 overflow-x-auto rounded border border-code-border bg-code-bg p-2.5 font-mono text-xs text-foreground">
                    {item.syntax}
                  </pre>
                </div>
                <div>
                  <span className="font-semibold uppercase tracking-wider text-xs text-muted-foreground">
                    Example
                  </span>
                  <pre className="mt-1 overflow-x-auto rounded border border-code-border bg-code-bg p-2.5 font-mono text-xs text-brand">
                    $ {item.example}
                  </pre>
                </div>
                <div>
                  <span className="font-semibold uppercase tracking-wider text-xs text-muted-foreground">
                    Expected Output
                  </span>
                  <pre className="mt-1 overflow-x-auto rounded border border-code-border bg-code-bg p-2.5 font-mono text-xs text-muted-foreground">
                    {item.output}
                  </pre>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
