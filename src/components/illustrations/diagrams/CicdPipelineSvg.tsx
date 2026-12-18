import { useEffect, useState } from 'react';
import { Arrow, Label, Layer, Registry, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  git: {
    title: 'Git Push (Commit SHA)',
    subtitle: 'Trigger CI Workflow',
    description: 'Each merge produces an immutable Git commit SHA used to tag the exact built artifact.',
  },
  build: {
    title: 'BuildKit Multi-Stage Build (--load / cache)',
    subtitle: 'docker buildx build --cache-from type=gha --load',
    description: 'Builds the local scanned candidate image first using CI layer caches before running CVE gates.',
    cliCommand: 'docker buildx build --load -t ghcr.io/org/app:sha-9f4c21a .',
  },
  scan: {
    title: 'Trivy CVE Scan + Cosign Signature',
    subtitle: 'Fail on HIGH/CRITICAL CVEs',
    description: 'Scans OS libraries and signs the immutable manifest digest before anything can reach production.',
    cliCommand: 'trivy image --exit-code 1 --severity CRITICAL api:sha-9f4c21a',
  },
  registry: {
    title: 'Container Registry (Immutable Tags)',
    subtitle: 'GHCR · Docker Hub · AWS ECR',
    description: 'Stores signed immutable sha-... releases; never overwrite :latest in automated deploys.',
  },
  deploy: {
    title: 'Production Pull & Health-Gated Swap',
    subtitle: 'docker compose pull && docker compose up -d',
    description: 'Production hosts pull pre-built compressed layers (zero compilation on live servers) and verify /healthz passes.',
  },
};

const STEPS = [
  { title: '1. Commit triggers BuildKit CI', description: 'Merging code kicks off a multi-stage BuildKit build using cached base and dependency layers.' },
  { title: '2. Scan CVEs & Sign Digest', description: 'Trivy blocks known critical vulnerabilities and Cosign cryptographically signs the built image.' },
  { title: '3. Push Immutable SHA Tag', description: 'Only tested, signed images upload to the registry under an immutable commit tag.' },
  { title: '4. Server Pulls Prebuilt Image', description: 'Production hosts pull compressed layers without burning CPU on live builds and verify /healthz.' },
];

export function CicdPipelineSvg() {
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
          ariaLabel="CI/CD Docker pipeline"
          nodes={[
            { id: 'git', label: 'Git Push (SHA)', sublabel: 'Triggers CI workflow', icon: 'branch', arrowLabel: 'build', fill: 'var(--ch-01-subtle)', stroke: 'var(--ch-01)', accent: 'var(--ch-01)', active: step === 0, onClick: () => setSelected('git') },
            { id: 'build', label: 'BuildKit Multi-Arch', sublabel: 'Multi-stage + cache', icon: 'cpu', arrowLabel: 'scan', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', active: step === 0, onClick: () => setSelected('build') },
            { id: 'scan', label: 'Trivy + Cosign', sublabel: 'CVE gate & signature', icon: 'shield', locked: true, arrowLabel: 'push', fill: 'var(--ch-08-subtle)', stroke: 'var(--ch-08)', accent: 'var(--ch-08)', active: step === 1, onClick: () => setSelected('scan') },
            { id: 'registry', label: 'Registry (sha tag)', sublabel: 'Immutable release', icon: 'registry', locked: true, arrowLabel: 'pull', fill: 'var(--ch-03-subtle)', stroke: 'var(--ch-03)', accent: 'var(--ch-03)', active: step === 2, onClick: () => setSelected('registry') },
            { id: 'deploy', label: 'Prod Rolling Swap', sublabel: 'Zero-downtime deploy', icon: 'server', fill: 'var(--success-subtle)', stroke: 'var(--success)', accent: 'var(--success)', active: step === 3, onClick: () => setSelected('deploy') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 280" className="h-auto w-full select-none" role="img" aria-label="CI CD Docker pipeline from Git to production">
        <SvgArrowDefs />

        <Layer
          x={18}
          y={76}
          width={142}
          height={86}
          label="Git Push"
          sublabel="sha-9f4c21a"
          fill="var(--ch-01-subtle)"
          stroke="var(--ch-01)"
          accent="var(--ch-01)"
          icon="branch"
          active={step === 0}
          onClick={() => setSelected('git')}
        />
        <Arrow x1={160} y1={119} x2={198} y2={119} label="build" active={step >= 0} animatePacket={step === 0 || playing} />

        <Layer
          x={202}
          y={76}
          width={176}
          height={86}
          label="BuildKit CI"
          sublabel="Build candidate (--load)"
          fill="var(--ch-02-subtle)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="cpu"
          active={step === 0}
          onClick={() => setSelected('build')}
        />
        <Arrow x1={378} y1={119} x2={416} y2={119} label="scan" active={step >= 1} animatePacket={step === 1 || playing} />

        <Layer
          x={420}
          y={76}
          width={166}
          height={86}
          label="Scan & Sign"
          sublabel="Trivy + Cosign"
          fill="var(--ch-08-subtle)"
          stroke="var(--ch-08)"
          accent="var(--ch-08)"
          icon="shield"
          locked
          active={step === 1}
          onClick={() => setSelected('scan')}
        />
        <Arrow x1={586} y1={119} x2={624} y2={119} label="push" active={step >= 2} animatePacket={step === 2 || playing} />

        <Registry
          x={628}
          y={76}
          width={148}
          height={86}
          title="Registry"
          subtitle="Immutable tag"
          active={step === 2}
          onClick={() => setSelected('registry')}
        />
        <Arrow x1={776} y1={119} x2={812} y2={119} label="pull" active={step >= 3} animatePacket={step === 3 || playing} />

        <Layer
          x={816}
          y={76}
          width={148}
          height={86}
          label="Prod Swap"
          sublabel="Health-gated"
          fill="var(--success-subtle)"
          stroke="var(--success)"
          accent="var(--success)"
          icon="server"
          active={step === 3}
          onClick={() => setSelected('deploy')}
        />

        <Label fromX={505} fromY={162} toX={505} toY={216} title="Never compile TypeScript on live production servers" subtitle="Immutable images guarantee identical bytes in CI, staging, and EC2" align="center" color="var(--brand)" />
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
