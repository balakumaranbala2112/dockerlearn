import { useEffect, useState } from 'react';
import { Arrow, Container, GroupRegion, Layer, Network, SvgArrowDefs, Volume } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  infra: {
    title: 'Shared Network & Volume Provisioning',
    subtitle: 'app_default Bridge + pgdata Volume',
    description: 'Compose creates networks and named volumes first so every container joins the right DNS namespace at boot.',
    cliCommand: 'docker compose up -d',
  },
  volume: {
    title: 'pgdata (Named Volume)',
    subtitle: 'Host-Managed Persistent Storage',
    description: 'Mounted into /var/lib/postgresql/data so database tables survive docker compose down and container upgrades.',
    cliCommand: 'docker volume ls',
  },
  db: {
    title: 'db (Postgres + HEALTHCHECK)',
    subtitle: 'pg_isready -U postgres',
    description: 'Postgres runs database init scripts and passes healthchecks before dependent services launch.',
  },
  api: {
    title: 'api (depends_on: service_healthy)',
    subtitle: 'Waits cleanly for DB readiness',
    description: 'Starts only after db enters the healthy state, preventing startup ECONNREFUSED crash loops.',
  },
  web: {
    title: 'web (Nginx Proxy :80)',
    subtitle: 'Routes /api -> api:3000',
    description: 'Exposes a single origin to browsers while proxying API calls internally over Compose DNS.',
  },
};

const STEPS = [
  { title: 't = 0s · Create Network & Volumes', description: 'Compose provisions the project bridge network and pgdata volume before booting containers.' },
  { title: 't = 1s · Start db (starting)', description: 'Postgres initializes files; api stays paused safely until pg_isready passes.' },
  { title: 't = 4s · db becomes healthy', description: 'condition: service_healthy succeeds and Compose starts api and web containers.' },
  { title: 't = 5s · Full Stack Ready', description: 'Nginx routes public requests to api over Compose DNS while Postgres persists data safely.' },
];

export function ComposeStartupSvg() {
  const isCompact = useIsCompactDiagram();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setStep((s) => {
        if (s + 1 >= STEPS.length) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 2300);
    return () => window.clearInterval(t);
  }, [playing]);

  const dbStatus = step === 0 ? 'pending' : step === 1 ? 'starting...' : 'healthy';
  const apiStatus = step < 2 ? 'waiting (blocked)' : step === 2 ? 'starting...' : 'running :3000';
  const webStatus = step < 3 ? 'waiting' : 'running :80';

  return (
    <div>
      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Compose startup order"
          nodes={[
            { id: 'infra', label: 'Network & pgdata Volume', sublabel: 'Provisioned at t = 0s', icon: 'volume', arrowLabel: 'starts', fill: 'var(--ch-06-subtle)', stroke: 'var(--ch-06)', accent: 'var(--ch-06)', active: step >= 0, onClick: () => setSelected('infra') },
            { id: 'db', label: `db (Postgres): ${dbStatus}`, sublabel: 'HEALTHCHECK pg_isready', icon: 'server', arrowLabel: 'service_healthy', fill: step >= 2 ? 'var(--success-subtle)' : 'var(--warning-subtle)', stroke: step >= 2 ? 'var(--success)' : 'var(--warning)', accent: step >= 2 ? 'var(--success)' : 'var(--warning)', active: step === 1 || step === 2, onClick: () => setSelected('db') },
            { id: 'api', label: `api: ${apiStatus}`, sublabel: 'Waits for healthy db', icon: 'container', dashed: true, arrowLabel: 'ready', fill: 'var(--brand-subtle)', stroke: 'var(--brand)', accent: 'var(--brand)', active: step >= 2, onClick: () => setSelected('api') },
            { id: 'web', label: `web (Nginx): ${webStatus}`, sublabel: 'Reverse proxy on :80', icon: 'network', fill: 'var(--ch-05-subtle)', stroke: 'var(--ch-05)', accent: 'var(--ch-05)', active: step >= 3, onClick: () => setSelected('web') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 326" className="h-auto w-full select-none" role="img" aria-label="Docker Compose multi-service startup order">
        <SvgArrowDefs />

        <GroupRegion
          x={12}
          y={8}
          width={956}
          height={272}
          title="Docker Compose Stack"
          subtitle="compose.yaml"
          stroke="var(--ch-07)"
          titleColor="var(--ch-07)"
          fill="var(--surface)"
          fillOpacity={0.25}
        />

        {/* Horizontal Service Chain */}
        <Container
          x={24}
          y={44}
          width={215}
          height={112}
          title="web (Nginx :80)"
          subtitle={webStatus}
          writableLabel={step >= 3 ? 'up' : 'waiting'}
          active={step >= 3}
          onClick={() => setSelected('web')}
        />
        <Arrow x1={239} y1={100} x2={316} y2={100} label="api:3000" active={step >= 3} animatePacket={playing && step === 3} />

        <Container
          x={320}
          y={44}
          width={240}
          height={112}
          title="api (Node / Python)"
          subtitle={apiStatus}
          writableLabel={step >= 2 ? 'service_healthy OK' : 'blocked'}
          active={step >= 2}
          onClick={() => setSelected('api')}
        />
        <Arrow x1={560} y1={100} x2={644} y2={100} label="db:5432" active={step >= 2} animatePacket={playing && step >= 2} color="var(--success)" />

        <Layer
          x={648}
          y={52}
          width={304}
          height={96}
          label="db (Postgres 16)"
          sublabel={`HEALTHCHECK: ${dbStatus}`}
          sizeLabel={step >= 2 ? 'READY' : 'WAIT'}
          fill={step >= 2 ? 'var(--success-subtle)' : 'var(--warning-subtle)'}
          stroke={step >= 2 ? 'var(--success)' : 'var(--warning)'}
          accent={step >= 2 ? 'var(--success)' : 'var(--warning)'}
          icon="server"
          active={step === 1 || step === 2}
          onClick={() => setSelected('db')}
        />

        {/* Shared Compose Network + Volume underneath */}
        <Network x={24} y={208} width={580} height={48} label="app_default bridge + 127.0.0.11 DNS" subnet="shared DNS" />
        <Volume x={648} y={196} width={304} height={68} label="pgdata (Named Volume)" sublabel="Mounted into db before boot" active onClick={() => setSelected('volume')} />
        <Arrow x1={800} y1={148} x2={800} y2={192} color="var(--ch-06)" />
      </svg>
      )}

      <FloatingNodeCallout node={selected ? DETAILS[selected] : null} onClose={() => setSelected(null)} />
      <StepControls
        steps={STEPS}
        currentStep={step}
        onSelectStep={setStep}
        isPlaying={playing}
        onTogglePlay={() => setPlaying((p) => !p)}
        onReset={() => {
          setPlaying(false);
          setStep(0);
          setSelected(null);
        }}
      />
    </div>
  );
}
