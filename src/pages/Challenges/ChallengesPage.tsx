import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bug,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLearningStore } from '@/stores/useLearningStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

interface FixChallenge {
  id: string;
  number: string;
  title: string;
  severity: 'High' | 'Medium' | 'Critical';
  filename: string;
  symptomLog: string;
  brokenCode: string;
  hint: string;
  explanation: string;
  verify: (code: string) => { passed: boolean; message: string };
}

const CHALLENGES: FixChallenge[] = [
  {
    id: 'challenge-01',
    number: '01',
    title: 'Web App Returns Connection Refused on Host Port 8080',
    severity: 'Medium',
    filename: 'run.sh',
    symptomLog: '$ curl http://localhost:8080\ncurl: (7) Failed to connect to localhost port 8080: Connection refused',
    brokenCode: `docker run -d \\
  --name web-portal \\
  -p 8080:3000 \\
  nginx:1.27-alpine`,
    hint: 'Stock Nginx listens inside the container on port 80, not port 3000!',
    explanation: 'Docker port mapping uses -p HOST_PORT:CONTAINER_PORT. Fix it to -p 8080:80.',
    verify: (code) =>
      /-p\s+8080:80\b/.test(code)
        ? { passed: true, message: 'Fixed! Host port 8080 now forwards cleanly to Nginx container port 80.' }
        : { passed: false, message: 'Traffic still targets port 3000 inside the container instead of Nginx port 80.' },
  },
  {
    id: 'challenge-02',
    number: '02',
    title: 'Deploys Hang 10 Seconds and Crash With Exit Code 137',
    severity: 'High',
    filename: 'Dockerfile',
    symptomLog: '$ docker stop orders-api\n[waits 10 seconds...]\n$ docker inspect orders-api --format "{{.State.ExitCode}}"\n137',
    brokenCode: `FROM node:22-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
USER 10001:10001
CMD node dist/server.js`,
    hint: 'Shell-form CMD wraps Node in /bin/sh -c, swallowing SIGTERM. Use JSON exec form CMD ["node", "dist/server.js"].',
    explanation: 'JSON exec form launches Node directly as PID 1 so SIGTERM drains active HTTP connections immediately.',
    verify: (code) =>
      /CMD\s*\[\s*["']node["']\s*,\s*["']dist\/server\.js["']\s*\]/.test(code)
        ? { passed: true, message: 'Fixed! JSON exec-form CMD delivers SIGTERM directly to Node.js.' }
        : { passed: false, message: 'Still using shell-form CMD; convert to JSON array exec form.' },
  },
  {
    id: 'challenge-03',
    number: '03',
    title: 'Express API Throws ECONNREFUSED 127.0.0.1:27017 in Compose',
    severity: 'High',
    filename: 'compose.yaml',
    symptomLog: 'api-1  | MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017',
    brokenCode: `services:
  api:
    image: myorg/api:1.0
    environment:
      MONGO_URI: mongodb://localhost:27017/mydb
  mongo:
    image: mongo:7.0`,
    hint: 'Inside the api container, localhost points to api itself. Replace localhost with the Compose service DNS name `mongo`.',
    explanation: 'Compose bridge DNS resolves sibling containers by service name (`mongodb://mongo:27017/mydb`).',
    verify: (code) =>
      /mongodb:\/\/mongo:27017\/mydb/.test(code) && !/localhost:27017/.test(code)
        ? { passed: true, message: 'Fixed! API now resolves the mongo container via Compose embedded DNS.' }
        : { passed: false, message: 'API still points to localhost:27017 instead of the mongo service name.' },
  },
  {
    id: 'challenge-04',
    number: '04',
    title: 'CI Re-Downloads Every npm Package After Any 1-Line Source Edit',
    severity: 'Medium',
    filename: 'Dockerfile',
    symptomLog: '[+] Building 49.2s\n => CACHED [2/4] WORKDIR /app\n => [3/4] COPY . .         1.2s\n => [4/4] RUN npm ci       46.1s  <-- Cache missed!',
    brokenCode: `FROM node:22-alpine
WORKDIR /app
COPY . .
RUN npm ci --omit=dev
CMD ["node", "server.js"]`,
    hint: 'Copy package.json / package*.json BEFORE `RUN npm ci --omit=dev`, then copy the rest of the source (`COPY . .`) AFTER npm ci.',
    explanation: 'Separating dependency manifests from app code preserves the heavy npm ci cache layer across daily edits.',
    verify: (code) => {
      const idxPkg = code.search(/COPY\s+package[^\n]+/i);
      const idxNpm = code.search(/RUN\s+npm\s+ci/i);
      const idxAll = code.search(/COPY\s+\.\s+\./i);
      if (idxPkg !== -1 && idxNpm !== -1 && idxAll !== -1 && idxPkg < idxNpm && idxNpm < idxAll) {
        return { passed: true, message: 'Fixed! Manifests are copied first, npm ci stays cached across code changes!' };
      }
      return { passed: false, message: 'Ensure COPY package*.json comes BEFORE RUN npm ci, and COPY . . comes AFTER RUN npm ci.' };
    },
  },
  {
    id: 'challenge-05',
    number: '05',
    title: 'Database Password Leaked Into Plaintext Image History',
    severity: 'Critical',
    filename: 'Dockerfile',
    symptomLog: '$ docker history myorg/api:1.0 --no-trunc\nENV DB_PASSWORD=prod_secret_991   <-- Readable by everyone!',
    brokenCode: `FROM node:22-alpine
WORKDIR /app
ENV DB_PASSWORD=prod_secret_991
COPY . .
CMD ["node", "server.js"]`,
    hint: 'Delete the hardcoded ENV DB_PASSWORD secret from the Dockerfile (use runtime /run/secrets or secret files instead).',
    explanation: 'Never bake credentials into ENV or ARG inside Dockerfiles; inject runtime secrets outside image layers.',
    verify: (code) =>
      !/prod_secret_991/.test(code) && !/ENV\s+DB_PASSWORD=/i.test(code)
        ? { passed: true, message: 'Fixed! Hardcoded credential removed from Dockerfile layers.' }
        : { passed: false, message: 'Hardcoded DB_PASSWORD secret still exists inside the Dockerfile.' },
  },
  {
    id: 'challenge-06',
    number: '06',
    title: 'Compose Fails Over Race Condition Waiting for PostgreSQL Boot',
    severity: 'High',
    filename: 'compose.yaml',
    symptomLog: 'api-1 | Error: connect ECONNREFUSED 172.21.0.2:5432 (postgres still initializing WAL)',
    brokenCode: `services:
  api:
    image: myorg/api:1.0
    depends_on:
      - db
  db:
    image: postgres:16-alpine
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]`,
    hint: 'Change `depends_on` on `api` to `condition: service_healthy` under `db:`.',
    explanation: 'Waiting for `condition: service_healthy` holds API startup until `pg_isready` returns 0.',
    verify: (code) =>
      /condition:\s*service_healthy/.test(code)
        ? { passed: true, message: 'Fixed! Compose now waits for Postgres healthcheck readiness before launching api.' }
        : { passed: false, message: 'depends_on still waits only for container start instead of condition: service_healthy.' },
  },
];

export function ChallengesPage() {
  useDocumentTitle('Break-It / Fix-It Challenges | DockerLearn');
  const [selectedId, setSelectedId] = useState<string>(CHALLENGES[0].id);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, { passed: boolean; message: string }>>({});
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});

  const { completedChallengeIds, markChallengeComplete } = useLearningStore();

  const active = CHALLENGES.find((c) => c.id === selectedId) ?? CHALLENGES[0];
  const codeValue = drafts[active.id] ?? active.brokenCode;
  const activeResult = results[active.id];

  const handleTestFix = () => {
    const res = active.verify(codeValue);
    setResults((p) => ({ ...p, [active.id]: res }));
    if (res.passed) {
      markChallengeComplete(active.id);
    }
  };

  return (
    <PageContainer>
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Link
            to="/tools"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Interactive Tools
          </Link>
          <div className="flex items-center gap-2">
            <Badge variant="brand" className="font-mono">
              Diagnostic Incidents
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {completedChallengeIds.length} / {CHALLENGES.length} fixed (+60 XP each)
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Break-It / Fix-It Challenges
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Read real container failure logs, diagnose the root cause inside broken Dockerfiles or
            Compose files, edit the configuration directly, and test your fix.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-4">
          {CHALLENGES.map((ch) => {
            const selected = ch.id === active.id;
            const fixed = completedChallengeIds.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setSelectedId(ch.id)}
                className={cn(
                  'w-full rounded-lg border p-3.5 text-left transition-colors cursor-pointer space-y-1',
                  selected
                    ? 'border-brand bg-brand-subtle/30 ring-1 ring-brand/25'
                    : 'border-border bg-card hover:border-foreground/25'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-brand">
                    <Bug className="h-3.5 w-3.5" />
                    INCIDENT {ch.number}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {fixed && <CheckCircle2 className="h-4 w-4 text-success" />}
                    <Badge variant="outline" className="text-xs">
                      {ch.severity}
                    </Badge>
                  </div>
                </div>
                <div className="text-sm font-semibold text-foreground">{ch.title}</div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8">
          <Card>
            <CardHeader className="border-b border-border bg-surface/60">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-danger flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  INCIDENT {active.number} · {active.severity.toUpperCase()}
                </span>
                {completedChallengeIds.includes(active.id) && (
                  <Badge variant="outline" className="gap-1 border-success/50 text-success font-mono text-xs">
                    <Sparkles className="h-3 w-3" />
                    Fixed (+60 XP)
                  </Badge>
                )}
              </div>
              <CardTitle className="text-xl">{active.title}</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Inspect the failure output below, edit <code className="font-mono">{active.filename}</code>, and click Test Fix.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 pt-5">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Observed Failure Log
                </div>
                <pre className="overflow-x-auto rounded-lg border border-danger/35 bg-danger-subtle/20 p-3.5 font-mono text-xs text-foreground">
                  {active.symptomLog}
                </pre>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5" htmlFor="challenge-editor">
                    <Wrench className="h-3.5 w-3.5 text-brand" />
                    Edit {active.filename}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setDrafts((p) => ({ ...p, [active.id]: active.brokenCode }));
                      setResults((p) => {
                        const n = { ...p };
                        delete n[active.id];
                        return n;
                      });
                    }}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Snippet
                  </button>
                </div>
                <textarea
                  id="challenge-editor"
                  rows={8}
                  value={codeValue}
                  onChange={(e) => setDrafts((p) => ({ ...p, [active.id]: e.target.value }))}
                  spellCheck={false}
                  className="w-full rounded-lg border border-code-border bg-code-bg p-3.5 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="brand" size="sm" onClick={handleTestFix}>
                  <Play className="h-3.5 w-3.5" />
                  Test Fix
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowHint((p) => ({ ...p, [active.id]: !p[active.id] }))}
                >
                  <Lightbulb className="h-3.5 w-3.5 text-warning" />
                  {showHint[active.id] ? 'Hide Hint' : 'Show Hint'}
                </Button>
              </div>

              {showHint[active.id] && (
                <div className="rounded-lg border border-warning/35 bg-warning-subtle/30 p-3 text-xs text-prose">
                  <strong className="text-foreground">Hint: </strong>
                  {active.hint}
                </div>
              )}

              {activeResult && (
                <div
                  className={cn(
                    'space-y-1.5 rounded-lg border p-3.5 text-sm',
                    activeResult.passed
                      ? 'border-success/50 bg-success-subtle/35 text-foreground'
                      : 'border-danger/50 bg-danger-subtle/35 text-foreground'
                  )}
                >
                  <div className="flex items-start gap-2 font-medium">
                    {activeResult.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                    )}
                    <span>{activeResult.message}</span>
                  </div>
                  {activeResult.passed && (
                    <p className="text-xs text-prose pl-6">{active.explanation}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
