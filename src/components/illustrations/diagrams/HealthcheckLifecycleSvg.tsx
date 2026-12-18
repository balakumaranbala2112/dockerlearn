import { useEffect, useState } from 'react';
import { Arrow, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  starting: {
    title: 'starting (--start-period=10s)',
    subtitle: 'Initialization Grace Window',
    description: 'Failures during start-period do not count toward retries so slow database warmup or JVM boots are never killed prematurely.',
  },
  probe: {
    title: 'Periodic Probe (--interval=15s --timeout=3s)',
    subtitle: 'CMD curl -f http://localhost:3000/healthz',
    description: 'Docker executes your probe command inside the container. Exit 0 means pass; non-zero counts as a failure.',
    cliCommand: 'docker inspect --format "{{json .State.Health}}" api',
  },
  healthy: {
    title: 'healthy',
    subtitle: 'Traffic & Dependents Unlocked',
    description: 'Reverse proxies and Compose depends_on: service_healthy route live requests safely once healthy.',
  },
  unhealthy: {
    title: 'unhealthy (--retries=3)',
    subtitle: 'Consecutive Failures Trigger Alert',
    description: 'After N failed probes in a row, status flips to unhealthy for orchestrators, monitoring, or auto-heal tools.',
  },
};

const STEPS = [
  { title: '1. Container boots in starting state', description: 'During --start-period, failing probes wait politely without incrementing the failure counter.' },
  { title: '2. Interval timer runs probe command', description: 'Every --interval seconds Docker runs curl, wget, or pg_isready with a strict --timeout deadline.' },
  { title: '3. Exit 0 marks container healthy', description: 'One passing check sets status to healthy, unblocking downstream Compose services.' },
  { title: '4. Consecutive misses trigger unhealthy', description: 'Three straight failures move state to unhealthy so proxies stop sending live traffic there.' },
];

export function HealthcheckLifecycleSvg() {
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
    }, 2400);
    return () => window.clearInterval(t);
  }, [playing]);

  return (
    <div>
      {isCompact ? (
        <CompactVerticalDiagram
          ariaLabel="Container healthcheck lifecycle"
          nodes={[
            { id: 'starting', label: 'starting', sublabel: 'Probes run; grace ignores fails', icon: 'clock', arrowLabel: 'probes run', fill: 'var(--warning-subtle)', stroke: 'var(--warning)', accent: 'var(--warning)', active: step === 0, onClick: () => setSelected('starting') },
            { id: 'probe', label: 'Probe Command', sublabel: 'interval 15s · timeout 3s', icon: 'terminal', arrowLabel: 'exit 0 / err', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', active: step === 1, onClick: () => setSelected('probe') },
            { id: 'healthy', label: 'healthy', sublabel: 'Ready for Compose & traffic', icon: 'shield', hideNextArrow: true, fill: 'var(--success-subtle)', stroke: 'var(--success)', accent: 'var(--success)', active: step === 2, onClick: () => setSelected('healthy') },
            { id: 'unhealthy', label: 'unhealthy', sublabel: '3 failed probes (recovers on exit 0)', icon: 'branch', fill: 'var(--danger-subtle)', stroke: 'var(--danger)', accent: 'var(--danger)', active: step === 3, onClick: () => setSelected('unhealthy') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 300" className="h-auto w-full select-none" role="img" aria-label="Container HEALTHCHECK state lifecycle">
        <SvgArrowDefs />

        <Layer
          x={24}
          y={94}
          width={215}
          height={86}
          label="starting"
          sublabel="start-period ignores fails"
          fill="var(--warning-subtle)"
          stroke="var(--warning)"
          accent="var(--warning)"
          icon="clock"
          active={step === 0}
          onClick={() => setSelected('starting')}
        />
        <Arrow x1={239} y1={137} x2={304} y2={137} label="probes run" active={step >= 1} animatePacket={step === 1 || playing} />

        <Layer
          x={308}
          y={94}
          width={256}
          height={86}
          label="Probe Command"
          sublabel="interval: 15s · timeout: 3s"
          fill="var(--ch-02-subtle)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="terminal"
          active={step === 1}
          onClick={() => setSelected('probe')}
        />

        {/* Branch 1: Healthy (upper right) */}
        <Arrow x1={564} y1={118} x2={692} y2={66} curveOffset={-16} label="exit 0" active={step === 2} animatePacket={playing && step === 2} color="var(--success)" />
        <Layer
          x={696}
          y={28}
          width={254}
          height={76}
          label="healthy"
          sublabel="Ready for traffic & Compose"
          fill="var(--success-subtle)"
          stroke="var(--success)"
          accent="var(--success)"
          icon="shield"
          active={step === 2}
          onClick={() => setSelected('healthy')}
        />

        {/* Ongoing healthy <-> unhealthy transition loop */}
        <Arrow
          x1={795}
          y1={104}
          x2={795}
          y2={164}
          label="3 fails -> unhealthy"
          curveOffset={-28}
          color="var(--danger)"
          active={step >= 2}
        />
        <Arrow
          x1={860}
          y1={164}
          x2={860}
          y2={104}
          label="exit 0 recovers"
          curveOffset={-28}
          color="var(--success)"
          active={step >= 2}
        />

        {/* Branch 2: Unhealthy (lower right) */}
        <Arrow x1={564} y1={156} x2={692} y2={206} curveOffset={16} label="retries=3 fail" active={step === 3} animatePacket={playing && step === 3} color="var(--danger)" />
        <Layer
          x={696}
          y={166}
          width={254}
          height={76}
          label="unhealthy"
          sublabel="3 non-zero exits or timeouts"
          fill="var(--danger-subtle)"
          stroke="var(--danger)"
          accent="var(--danger)"
          icon="branch"
          active={step === 3}
          onClick={() => setSelected('unhealthy')}
        />

        <Label fromX={436} fromY={180} toX={436} toY={248} title="Healthchecks never auto-restart alone" subtitle="Use an orchestrator or monitor unhealthy alerts" align="center" color="var(--muted-foreground)" />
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
