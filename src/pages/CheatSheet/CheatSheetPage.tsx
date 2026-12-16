import { Link } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DOCKER_COMMANDS } from '@/data/commands';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const DOCKERFILE_QUICK = [
  ['FROM node:22-alpine AS build', 'Pick base OS image (alias for multi-stage)'],
  ['WORKDIR /app', 'Set active directory for remaining instructions'],
  ['COPY package*.json ./', 'Copy dependency manifests first for cache hits'],
  ['RUN npm ci --omit=dev', 'Install pinned dependencies during build'],
  ['COPY --from=build /app/dist ./dist', 'Pull compiled output into clean runtime stage'],
  ['USER 10001:10001', 'Drop root privileges before entrypoint'],
  ['EXPOSE 3000', 'Document internal port (pair with -p at runtime)'],
  ['CMD ["node", "dist/server.js"]', 'Exec form launches PID 1 cleanly (receives SIGTERM)'],
];

const COMPOSE_QUICK = [
  ['docker compose up -d --build', 'Rebuild changed images and start stack detached'],
  ['docker compose ps', 'Inspect service status and healthcheck state'],
  ['docker compose logs -f api', 'Follow live stdout/stderr logs for one service'],
  ['docker compose exec db psql -U app', 'Open interactive command inside running service'],
  ['docker compose down', 'Stop & remove containers + networks (keeps volumes)'],
  ['docker compose config', 'Print resolved YAML after .env interpolation'],
];

export function CheatSheetPage() {
  useDocumentTitle('Printable Docker Cheat Sheet | DockerLearn');

  return (
    <PageContainer className="print:max-w-none print:p-0">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end print:border-none print:pb-3">
        <div className="space-y-1.5">
          <Link
            to="/tools"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors print:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Interactive Tools
          </Link>
          <div className="print:hidden">
            <Badge variant="brand" className="font-mono">
              Printable Desk Reference
            </Badge>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl print:text-xl">
            Docker &amp; Compose Cheat Sheet
          </h1>
          <p className="text-sm text-muted-foreground print:text-xs">
            Essential CLI commands, Dockerfile instructions, and Compose workflows.
          </p>
        </div>

        <Button
          type="button"
          variant="brand"
          size="sm"
          onClick={() => window.print()}
          className="print:hidden shrink-0"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 print:grid-cols-2 print:gap-3">
        <Card className="print:shadow-none">
          <CardHeader className="py-3 border-b border-border bg-surface/60">
            <CardTitle className="text-sm font-bold">Core Docker CLI Commands</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {DOCKER_COMMANDS.slice(0, 10).map((cmd) => (
              <div key={cmd.command} className="px-4 py-2.5 text-xs space-y-0.5">
                <div className="font-mono font-semibold text-brand">{cmd.example}</div>
                <div className="text-prose">{cmd.explanation}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-5 print:space-y-3">
          <Card className="print:shadow-none">
            <CardHeader className="py-3 border-b border-border bg-surface/60">
              <CardTitle className="text-sm font-bold">Dockerfile Instructions</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {DOCKERFILE_QUICK.map(([inst, desc]) => (
                <div key={inst} className="px-4 py-2 text-xs space-y-0.5">
                  <div className="font-mono font-semibold text-foreground">{inst}</div>
                  <div className="text-muted-foreground">{desc}</div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="print:shadow-none">
            <CardHeader className="py-3 border-b border-border bg-surface/60">
              <CardTitle className="text-sm font-bold">Docker Compose Essentials</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {COMPOSE_QUICK.map(([cmd, desc]) => (
                <div key={cmd} className="px-4 py-2 text-xs space-y-0.5">
                  <div className="font-mono font-semibold text-brand">{cmd}</div>
                  <div className="text-muted-foreground">{desc}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
