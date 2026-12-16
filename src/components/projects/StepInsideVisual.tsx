import { FolderTree } from 'lucide-react';
import {
  Arrow,
  Container,
  Host,
  Layer,
  Network,
  Registry,
  SvgArrowDefs,
  Volume,
} from '@/components/illustrations/primitives';
import type { ProjectStepVisual } from '@/data/projects';

export function StepInsideVisual({ visual }: { visual: ProjectStepVisual }) {
  if (visual.kind === 'file-tree' && visual.treeLines) {
    return (
      <div className="rounded-2xl bg-surface/75 p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <FolderTree className="h-4 w-4" aria-hidden="true" />
          <span>What is happening inside</span>
        </div>
        <p className="text-sm text-foreground">{visual.caption}</p>
        <pre className="overflow-x-auto rounded-xl bg-background/90 p-3.5 font-mono text-xs leading-6 text-foreground">
          {visual.treeLines.join('\n')}
        </pre>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-surface/75 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">
          What is happening inside
        </span>
        {visual.highlightLabel && (
          <span className="rounded-full bg-primary/12 px-2.5 py-0.5 font-mono text-xs font-semibold text-primary">
            {visual.highlightLabel}
          </span>
        )}
      </div>

      <p className="text-sm text-foreground">{visual.caption}</p>

      <div className="w-full overflow-hidden rounded-xl bg-background/70 p-2 sm:p-3">
        <svg viewBox="0 0 680 180" className="h-auto w-full" role="img" aria-label={visual.caption}>
          <SvgArrowDefs />
          {visual.kind === 'port-map' && (
            <>
              <Layer x={18} y={48} width={150} height={80} label="Host Laptop" sublabel="localhost port" />
              <Arrow x1={168} y1={88} x2={252} y2={88} label="-p map" animatePacket />
              <Container x={258} y={32} width={220} height={116} title="Running Container" subtitle="Isolated process" writableLabel="writable upperdir" active />
              <Arrow x1={478} y1={88} x2={542} y2={88} label="logs" dashed />
              <Layer x={546} y={54} width={116} height={68} label="stdout" sublabel="docker logs" />
            </>
          )}

          {visual.kind === 'layer-cache' && (
            <>
              <Layer x={18} y={48} width={170} height={80} label="Base Layer" sublabel="OS + Runtime" locked />
              <Arrow x1={188} y1={88} x2={242} y2={88} label="cached" active />
              <Layer x={246} y={48} width={186} height={80} label="Deps Layer" sublabel="package / lockfile" locked active />
              <Arrow x1={432} y1={88} x2={486} y2={88} label="copy" animatePacket />
              <Layer x={490} y={48} width={172} height={80} label="Source Layer" sublabel="Thin app edits" dashed fill="var(--brand-subtle)" stroke="var(--brand)" />
            </>
          )}

          {visual.kind === 'multi-stage' && (
            <>
              <Layer x={16} y={38} width={190} height={100} label="Stage 1: Build" sublabel="Compilers + devDeps" fill="var(--ch-03-subtle)" stroke="var(--ch-03)" />
              <Arrow x1={206} y1={88} x2={288} y2={88} label="COPY --from" animatePacket />
              <Layer x={294} y={48} width={190} height={80} label="Stage 2: Runtime" sublabel="Compiled files only" fill="var(--success-subtle)" stroke="var(--success)" active />
              <Arrow x1={484} y1={88} x2={544} y2={88} label="drop" dashed />
              <Layer x={548} y={54} width={116} height={68} label="Discarded" sublabel="Stage 1 tools" />
            </>
          )}

          {visual.kind === 'bridge-dns' && (
            <>
              <Container x={16} y={38} width={174} height={104} title="api container" subtitle="mern-net" writableLabel="eth0" />
              <Arrow x1={190} y1={88} x2={252} y2={88} label="DNS" animatePacket />
              <Network x={256} y={54} width={166} height={68} label="Bridge DNS" subnet="127.0.0.11" />
              <Arrow x1={422} y1={88} x2={480} y2={88} label="route" animatePacket />
              <Container x={484} y={38} width={180} height={104} title="mongo container" subtitle="27017 + volume" writableLabel="eth0" active />
            </>
          )}

          {visual.kind === 'tier-isolation' && (
            <>
              <Layer x={12} y={50} width={132} height={76} label="Nginx Proxy" sublabel="edge_net :80" />
              <Arrow x1={144} y1={88} x2={196} y2={88} label="edge" animatePacket />
              <Container x={200} y={38} width={174} height={104} title="Express API" subtitle="Dual-homed" writableLabel="edge + db" active />
              <Arrow x1={374} y1={88} x2={428} y2={88} label="db_net" animatePacket />
              <Volume x={432} y={52} width={230} height={74} label="MongoDB + mongo_data" sublabel="--internal isolated" active />
            </>
          )}

          {visual.kind === 'compose-stack' && (
            <>
              <Layer x={14} y={50} width={154} height={78} label="compose.yaml" sublabel="+ .env file" />
              <Arrow x1={168} y1={88} x2={224} y2={88} label="up -d" animatePacket />
              <Container x={228} y={36} width={184} height={106} title="db (healthy)" subtitle="pg_isready OK" writableLabel="1st" active />
              <Arrow x1={412} y1={88} x2={472} y2={88} label="gate" animatePacket />
              <Container x={476} y={36} width={188} height={106} title="api service" subtitle="starts after healthy" writableLabel="2nd" />
            </>
          )}

          {visual.kind === 'ec2-prod' && (
            <>
              <Registry x={14} y={48} width={144} height={82} title="CI Registry" subtitle="ghcr.io tag" />
              <Arrow x1={158} y1={88} x2={216} y2={88} label="SSH pull" animatePacket />
              <Host x={220} y={14} width={444} height={152} title="AWS EC2 Server (Firewall: 80/443 only)">
                <Layer x={236} y={62} width={170} height={80} label="Caddy TLS" sublabel="Auto HTTPS :443" active />
                <Arrow x1={406} y1={102} x2={456} y2={102} label="proxy" animatePacket />
                <Volume x={460} y={64} width={186} height={76} label="API + EBS DB" sublabel="log-rotated" />
              </Host>
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
