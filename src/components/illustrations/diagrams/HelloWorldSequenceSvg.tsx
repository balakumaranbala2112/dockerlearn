import { useEffect, useState } from 'react';
import { DiagramDefs, TechConnector, TechNode } from '../diagramKit';
import { StepControls } from '../StepControls';
import { FloatingNodeCallout, type HotspotDetails } from '../FloatingNodeCallout';
import { useIsCompactDiagram } from '../useIllustrationLayout';

const NODES: Record<string, HotspotDetails> = {
  cli: {
    title: 'Docker CLI',
    subtitle: 'docker run hello-world',
    description: 'Translates your terminal command into a POST request to create and start a container from hello-world:latest.',
    cliCommand: 'docker version',
  },
  daemon: {
    title: 'Docker Daemon (dockerd)',
    subtitle: 'Local Image Lookup',
    description: 'Checks local image storage first. When hello-world is missing, dockerd initiates an HTTPS pull.',
    cliCommand: 'docker images',
  },
  hub: {
    title: 'Docker Hub Registry',
    subtitle: 'docker.io/library/hello-world',
    description: 'Downloads the lightweight ~13 KB manifest and static binary tarball over TLS.',
    cliCommand: 'docker pull hello-world',
  },
  container: {
    title: 'hello-world Container',
    subtitle: 'Runs binary -> prints -> Exit 0',
    description: 'containerd + runc isolate a tiny container, run its compiled message binary to stdout, then cleanly exit with code 0.',
    cliCommand: 'docker ps -a',
  },
};

const STEPS = [
  { title: '1. CLI calls dockerd', description: 'docker run hello-world sends a create/start API call over docker.sock.' },
  { title: '2. Local image miss', description: 'dockerd inspects local image storage; Unable to find image hello-world:latest locally.' },
  { title: '3. Registry pull', description: 'dockerd downloads the manifest and static image blob from Docker Hub.' },
  { title: '4. Execute & exit 0', description: 'The container boots, prints the welcome text to stdout, and moves to Exited (0) in docker ps -a.' },
];

export function HelloWorldSequenceSvg() {
  const isCompact = useIsCompactDiagram();
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!isPlaying) return;
    const t = window.setInterval(() => {
      setStep((s) => {
        if (s + 1 >= STEPS.length) {
          setIsPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 2200);
    return () => window.clearInterval(t);
  }, [isPlaying]);

  return (
    <div className="my-4">
      {isCompact ? (
        <svg viewBox="0 0 360 350" className="h-auto w-full select-none" role="img" aria-label="Hello World execution steps">
          <DiagramDefs idPrefix="hw-m" />
          <TechNode x={20} y={12} width={320} height={58} title="1. Docker CLI" subtitle="docker run hello-world" glyph="cli" accent="var(--ch-01)" active={step === 0} onClick={() => setSelected('cli')} />
          <TechConnector d="M 180 70 L 180 94" active={step === 0 || step === 1} idPrefix="hw-m" />
          <TechNode x={20} y={96} width={320} height={58} title="2. dockerd Image Check" subtitle="Miss locally -> trigger pull" glyph="daemon" accent="var(--ch-02)" active={step === 1} onClick={() => setSelected('daemon')} />
          <TechConnector d="M 180 154 L 180 178" variant="dashed" active={step === 2} idPrefix="hw-m" />
          <TechNode x={20} y={180} width={320} height={58} title="3. Docker Hub Pull" subtitle="Download ~13 KB blob" glyph="storage" accent="var(--ch-03)" active={step === 2} onClick={() => setSelected('hub')} />
          <TechConnector d="M 180 238 L 180 262" active={step === 3} idPrefix="hw-m" />
          <TechNode x={20} y={264} width={320} height={66} title="4. Container Prints & Exits (0)" subtitle="Visible via docker ps -a" glyph="container" dashed accent="var(--ch-05)" active={step === 3} onClick={() => setSelected('container')} />
        </svg>
      ) : (
        <svg viewBox="0 0 880 310" className="h-auto w-full select-none" role="img" aria-label="Hello World sequence diagram across CLI, dockerd, Registry, and Container">
          <DiagramDefs idPrefix="hw-d" />
          {/* Lifelines */}
          {[112, 332, 552, 772].map((cx) => (
            <line key={cx} x1={cx} y1={84} x2={cx} y2={288} stroke="var(--border)" strokeWidth={1.5} strokeDasharray="5 4" />
          ))}

          <TechNode x={22} y={16} width={180} height={68} title="Docker CLI" subtitle="Terminal Client" glyph="cli" accent="var(--ch-01)" active={step === 0} onClick={() => setSelected('cli')} />
          <TechNode x={242} y={16} width={180} height={68} title="dockerd Engine" subtitle="Image + Runtime API" glyph="daemon" accent="var(--ch-02)" active={step === 1} onClick={() => setSelected('daemon')} />
          <TechNode x={462} y={16} width={180} height={68} title="Docker Hub" subtitle="library/hello-world" glyph="storage" accent="var(--ch-03)" active={step === 2} onClick={() => setSelected('hub')} />
          <TechNode x={682} y={16} width={180} height={68} title="hello-world Box" subtitle="containerd + runc" glyph="container" dashed accent="var(--ch-05)" active={step === 3} onClick={() => setSelected('container')} />

          <TechConnector d="M 116 116 L 328 116" label="POST /containers/create (miss locally)" labelX={222} labelY={104} active={step === 0 || step === 1} stepNumber={1} stepX={112} stepY={116} idPrefix="hw-d" />
          <TechConnector d="M 336 164 L 548 164" label="GET manifest + layer (~13 KB)" labelX={442} labelY={152} active={step === 2} stepNumber={2} stepX={332} stepY={164} idPrefix="hw-d" />
          <TechConnector d="M 548 206 L 336 206" variant="dashed" label="image verified locally" labelX={442} labelY={194} active={step === 2} idPrefix="hw-d" />
          <TechConnector d="M 336 248 L 768 248" label="start PID 1 -> print stdout -> Exit 0" labelX={552} labelY={236} active={step === 3} stepNumber={3} stepX={332} stepY={248} idPrefix="hw-d" />
          <TechConnector d="M 768 278 L 116 278" variant="dashed" color="var(--ch-05)" label="stream output to terminal; container Exited (0)" labelX={442} labelY={266} active={step === 3} idPrefix="hw-d" />
        </svg>
      )}
      <FloatingNodeCallout node={selected ? NODES[selected] : null} onClose={() => setSelected(null)} />
      <StepControls
        steps={STEPS}
        currentStep={step}
        onSelectStep={setStep}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onReset={() => {
          setIsPlaying(false);
          setStep(0);
          setSelected(null);
        }}
      />
    </div>
  );
}
