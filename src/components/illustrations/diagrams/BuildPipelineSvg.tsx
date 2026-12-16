import { useEffect, useState } from 'react';
import { Arrow, Label, Layer, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  context: {
    title: 'Build Context Folder',
    subtitle: 'Streamed via gRPC to BuildKit',
    description: 'Everything inside your project directory except paths excluded by .dockerignore.',
    cliCommand: 'docker build -t api:1.0 .',
  },
  ignore: {
    title: '.dockerignore Filter',
    subtitle: 'Drops .git, node_modules, .env',
    description: 'Prevents uploading hundreds of megabytes of local artifacts and stops secrets from leaking into COPY layers.',
  },
  buildkit: {
    title: 'BuildKit Step Executor',
    subtitle: 'Checks Content Hash & Cache',
    description: 'Runs FROM, COPY, and RUN in sequence. Unchanged steps reuse cached snapshots; one edit invalidates layers below it.',
  },
  image: {
    title: 'Tagged OCI Image',
    subtitle: 'Locked Immutable Stack',
    description: 'Final read-only layer stack stored locally with config JSON and SHA256 digest.',
    cliCommand: 'docker images',
  },
};

const STEPS = [
  { title: '1. Select Build Context', description: 'docker build packages the project folder (excluding .dockerignore rules) for the daemon.' },
  { title: '2. Filter with .dockerignore', description: 'BuildKit skips node_modules, .git, and secrets so transfers finish in milliseconds.' },
  { title: '3. Resolve Layer Cache', description: 'Each Dockerfile line checks cache: unchanged base and dependency layers return CACHED immediately.' },
  { title: '4. Commit Immutable Image', description: 'New diffs lock into read-only layers and receive the image tag (e.g. api:1.4.0).' },
];

export function BuildPipelineSvg() {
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
          ariaLabel="Docker build pipeline"
          nodes={[
            { id: 'context', label: 'Build Context', sublabel: 'Local project folder', sizeLabel: '1.2 MB', icon: 'package', arrowLabel: 'filter', fill: 'var(--ch-01-subtle)', stroke: 'var(--ch-01)', accent: 'var(--ch-01)', active: step === 0, onClick: () => setSelected('context') },
            { id: 'ignore', label: '.dockerignore', sublabel: 'Drops .git & node_modules', icon: 'shield', arrowLabel: 'DAG', fill: 'var(--ch-08-subtle)', stroke: 'var(--ch-08)', accent: 'var(--ch-08)', active: step === 1, onClick: () => setSelected('ignore') },
            { id: 'buildkit', label: 'BuildKit Builder', sublabel: 'Layer cache HIT / MISS', icon: 'cpu', arrowLabel: 'commit', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', active: step === 2, onClick: () => setSelected('buildkit') },
            { id: 'image', label: 'api:1.4.0 Image', sublabel: 'Immutable OCI stack', sizeLabel: '44 MB', icon: 'layers', locked: true, fill: 'var(--ch-03-subtle)', stroke: 'var(--ch-03)', accent: 'var(--ch-03)', active: step === 3, onClick: () => setSelected('image') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 980 280" className="h-auto w-full select-none" role="img" aria-label="Docker build pipeline horizontal diagram">
        <SvgArrowDefs />

        <Layer
          x={24}
          y={76}
          width={190}
          height={90}
          label="Build Context"
          sublabel="Local Project Folder"
          sizeLabel="1.2 MB"
          fill="var(--ch-01-subtle)"
          stroke="var(--ch-01)"
          accent="var(--ch-01)"
          icon="package"
          active={step === 0}
          onClick={() => setSelected('context')}
        />
        <Arrow x1={214} y1={121} x2={266} y2={121} label="stream" active={step >= 1} animatePacket={step === 1 || playing} />

        <Layer
          x={270}
          y={76}
          width={190}
          height={90}
          label=".dockerignore"
          sublabel="Drops .git & .env"
          fill="var(--ch-08-subtle)"
          stroke="var(--ch-08)"
          accent="var(--ch-08)"
          icon="shield"
          active={step === 1}
          onClick={() => setSelected('ignore')}
        />
        <Arrow x1={460} y1={121} x2={510} y2={121} label="DAG" active={step >= 2} animatePacket={step === 2 || playing} />

        <Layer
          x={514}
          y={76}
          width={205}
          height={90}
          label="BuildKit Builder"
          sublabel="Cache HIT vs MISS"
          fill="var(--ch-02-subtle)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="cpu"
          active={step === 2}
          onClick={() => setSelected('buildkit')}
        />
        <Arrow x1={719} y1={121} x2={768} y2={121} label="commit" active={step >= 3} animatePacket={step === 3 || playing} />

        <Layer
          x={772}
          y={76}
          width={184}
          height={90}
          label="api:1.4.0 Image"
          sublabel="Immutable Layers"
          sizeLabel="44 MB"
          fill="var(--ch-03-subtle)"
          stroke="var(--ch-03)"
          accent="var(--ch-03)"
          icon="layers"
          locked
          active={step === 3}
          onClick={() => setSelected('image')}
        />

        <Label fromX={365} fromY={166} toX={365} toY={216} title="Keep context small" subtitle="Avoid sending 500 MB node_modules" align="center" color="var(--ch-08)" />
        <Label fromX={616} fromY={166} toX={616} toY={216} title="COPY package*.json first" subtitle="Preserves npm ci cache across edits" align="center" color="var(--ch-02)" />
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
