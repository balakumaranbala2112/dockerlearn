import { useEffect, useState } from 'react';
import { Arrow, GroupRegion, Label, Layer, Registry, SvgArrowDefs } from '../primitives';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';
import { CompactVerticalDiagram } from '../CompactVerticalDiagram';

const DETAILS: Record<string, HotspotDetails> = {
  local: {
    title: 'Local Image Store',
    subtitle: 'Content-Addressable Blobs',
    description: 'Docker stores layers by SHA256 digest so unchanged base OS and dependency blobs are uploaded once.',
    cliCommand: 'docker push myorg/api:1.4.0',
  },
  manifest: {
    title: 'OCI Manifest List',
    subtitle: 'linux/amd64 · linux/arm64',
    description: 'Points image tags to architecture-specific configs and ordered read-only layer digests.',
    cliCommand: 'docker manifest inspect nginx:alpine',
  },
  remote: {
    title: 'Container Registry',
    subtitle: 'Docker Hub · GHCR · AWS ECR',
    description: 'Verifies layer digests, skips blobs already present on the server, and serves CDN downloads during docker pull.',
    cliCommand: 'docker pull myorg/api:1.4.0',
  },
};

const STEPS = [
  { title: '1. Inspect Tag & Manifest', description: 'docker push or pull resolves username/repo:tag and fetches or prepares the OCI manifest JSON.' },
  { title: '2. Skip Shared Base Layers', description: 'Unchanged base layers (Node / Alpine) already exist remotely, so zero duplicate megabytes move over the wire.' },
  { title: '3. Transfer Only Missing Diffs', description: 'Only new or modified layer digests stream over TLS, verified end-to-end by SHA256 checksum.' },
];

export function RegistryPushPullSvg() {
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
          ariaLabel="Registry push and pull"
          nodes={[
            { id: 'local', label: 'Local Docker Engine', sublabel: 'Cached local blobs', icon: 'server', arrowLabel: 'push / pull', fill: 'var(--ch-02-subtle)', stroke: 'var(--ch-02)', accent: 'var(--ch-02)', active: step === 0, onClick: () => setSelected('local') },
            { id: 'manifest', label: 'OCI Manifest JSON', sublabel: 'sha256 digest list', icon: 'package', locked: true, arrowLabel: 'HTTPS', fill: 'var(--surface-elevated)', stroke: 'var(--ch-03)', accent: 'var(--ch-03)', active: step === 1, onClick: () => setSelected('manifest') },
            { id: 'remote', label: 'Docker Registry', sublabel: 'Hub · GHCR · AWS ECR', icon: 'registry', locked: true, fill: 'var(--ch-03-subtle)', stroke: 'var(--ch-03)', accent: 'var(--ch-03)', active: step === 2, onClick: () => setSelected('remote') },
          ]}
        />
      ) : (
      <svg viewBox="0 0 960 326" className="h-auto w-full select-none" role="img" aria-label="Registry push and pull layer deduplication">
        <SvgArrowDefs />

        {/* Metadata header pill */}
        <Layer
          x={315}
          y={12}
          width={330}
          height={54}
          label="OCI Manifest JSON Index"
          sublabel="Compares sha256 layer digests first"
          fill="var(--surface-elevated)"
          stroke="var(--ch-03)"
          accent="var(--ch-03)"
          icon="package"
          locked
          active={step === 0}
          onClick={() => setSelected('manifest')}
        />

        {/* Zone 1: Local Engine */}
        <GroupRegion
          x={24}
          y={84}
          width={376}
          height={186}
          title="Local Docker Engine"
          subtitle="Build & Tag Cache"
          stroke="var(--ch-02)"
          titleColor="var(--ch-02)"
          fill="var(--surface)"
          fillOpacity={0.25}
        />
        <Layer
          x={44}
          y={128}
          width={336}
          height={56}
          label="App Diff Layer (dist/)"
          sublabel="sha256:9f4c... (New commit)"
          sizeLabel="4 MB"
          fill="var(--brand-subtle)"
          stroke="var(--brand)"
          accent="var(--brand)"
          icon="layers"
          active={step === 2}
          onClick={() => setSelected('local')}
        />
        <Layer
          x={44}
          y={196}
          width={336}
          height={56}
          label="Base Node / Alpine Layers"
          sublabel="sha256:a1b2... (Already remote)"
          sizeLabel="49 MB"
          fill="var(--ch-02-subtle)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="server"
          locked
          active={step === 1}
          onClick={() => setSelected('local')}
        />

        {/* Transfer Channel */}
        <Arrow x1={404} y1={156} x2={552} y2={156} label="push 4 MB diff" active={step === 2} animatePacket={step === 2 || playing} color="var(--brand)" />
        <Arrow x1={404} y1={224} x2={552} y2={224} label="0 B skipped!" dashed active={step === 1} color="var(--success)" />

        {/* Zone 2: Remote Registry */}
        <GroupRegion
          x={556}
          y={84}
          width={380}
          height={186}
          title="Container Registry"
          subtitle="Docker Hub · GHCR · ECR"
          stroke="var(--ch-03)"
          titleColor="var(--ch-03)"
          fill="var(--surface)"
          fillOpacity={0.25}
        />
        <Registry
          x={576}
          y={124}
          width={340}
          height={62}
          title="Receives Only Missing Blobs"
          subtitle="Stores sha256:9f4c... (4 MB)"
          active={step === 2}
          onClick={() => setSelected('remote')}
        />
        <Layer
          x={576}
          y={196}
          width={340}
          height={56}
          label="Mounted Base Blob"
          sublabel="Layer already exists -> instant link"
          sizeLabel="49 MB"
          fill="var(--success-subtle)"
          stroke="var(--success)"
          accent="var(--success)"
          icon="shield"
          locked
          active={step === 1}
          onClick={() => setSelected('remote')}
        />

        <Label fromX={478} fromY={272} toX={478} toY={292} title="Only unique SHA-256 layer blobs cross TLS" subtitle="pull reverses the exact same digest check locally" align="center" color="var(--success)" />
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
