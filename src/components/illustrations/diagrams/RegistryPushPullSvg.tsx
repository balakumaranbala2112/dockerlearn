import { useState } from 'react';
import { Arrow, Label, Layer, Registry, SvgArrowDefs } from '../primitives';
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
      <svg viewBox="0 0 960 280" className="h-auto w-full select-none" role="img" aria-label="Registry push and pull layer deduplication">
        <SvgArrowDefs />

        <Layer
          x={28}
          y={74}
          width={230}
          height={96}
          label="Local Docker Engine"
          sublabel="Cached Local Layers"
          fill="var(--ch-02-subtle)"
          stroke="var(--ch-02)"
          accent="var(--ch-02)"
          icon="server"
          active={step === 0}
          onClick={() => setSelected('local')}
        />

        <Arrow x1={258} y1={104} x2={342} y2={104} label="push (4 MB diff)" active={step >= 1} animatePacket={step === 2 || playing} color="var(--brand)" />
        <Arrow x1={342} y1={144} x2={258} y2={144} label="pull (verify SHA)" active={step === 0} color="var(--ch-05)" />

        <Layer
          x={348}
          y={74}
          width={250}
          height={96}
          label="OCI Manifest JSON"
          sublabel="sha256 layer digest index"
          fill="var(--surface-elevated)"
          stroke="var(--ch-03)"
          accent="var(--ch-03)"
          icon="package"
          locked
          active={step === 1}
          onClick={() => setSelected('manifest')}
        />

        <Arrow x1={598} y1={122} x2={686} y2={122} label="TLS HTTPS" active={step >= 1} animatePacket={step >= 1 || playing} color="var(--ch-03)" />

        <Registry
          x={692}
          y={74}
          width={240}
          height={96}
          title="Docker Registry"
          subtitle="Hub · GHCR · AWS ECR"
          active={step === 2}
          onClick={() => setSelected('remote')}
        />

        <Label fromX={472} fromY={170} toX={472} toY={224} title="Base layers skipped automatically" subtitle="Existing sha256 blobs mount instantly without re-upload" align="center" color="var(--success)" />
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
