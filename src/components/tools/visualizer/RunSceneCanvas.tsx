import { motion, useReducedMotion } from 'framer-motion';
import {
  Arrow,
  GroupRegion,
  Label,
  Layer,
  SvgArrowDefs,
  WhaleFreeIcon,
} from '@/components/illustrations/primitives';
import { SketchBox } from '@/components/illustrations/roughEngine';
import { useIsCompactDiagram } from '@/components/illustrations/useIllustrationLayout';

export interface ActiveRunContainer {
  name: string;
  image: string;
  pid1: string;
  hostPort: number | null;
  containerPort: number;
  memoryLimit: string;
  cpuLimit: string;
  stopped?: boolean;
}

export interface RunSceneCanvasProps {
  container: ActiveRunContainer | null;
  addedCount: number;
  copiedUpCount: number;
  whiteoutCount: number;
  activeLayerTarget: 'upper' | 'lower' | 'volume' | 'all';
  onSelectTarget: (target: 'upper' | 'lower' | 'volume' | 'all') => void;
  packetPulse: number;
  trafficActive: boolean;
}

export function RunSceneCanvas({
  container,
  addedCount,
  copiedUpCount,
  whiteoutCount,
  activeLayerTarget,
  onSelectTarget,
  packetPulse,
  trafficActive,
}: RunSceneCanvasProps) {
  const isCompact = useIsCompactDiagram();
  const prefersReduced = useReducedMotion();

  const hasPortMapping = Boolean(container && !container.stopped && container.hostPort !== null);
  const browserUrl = container?.hostPort ? `localhost:${container.hostPort}` : 'no host port';

  if (isCompact) {
    return (
      <svg
        viewBox="0 0 360 760"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Docker host running container with image layers, writable lid, PID 1, limits, and NAT port mapping"
      >
        <SvgArrowDefs />

        {/* Browser outside host */}
        <Layer
          x={24}
          y={12}
          width={312}
          height={64}
          label="Browser / Client"
          sublabel={hasPortMapping ? `GET http://${browserUrl}` : 'No published -p port'}
          fill="var(--ch-01-subtle)"
          stroke="var(--ch-01)"
          accent="var(--ch-01)"
          icon="user"
          active={trafficActive}
        />

        <Arrow
          x1={180}
          y1={76}
          x2={180}
          y2={122}
          label={hasPortMapping ? `:${container?.hostPort}` : 'blocked'}
          active={hasPortMapping}
          dashed={!hasPortMapping}
          animatePacket={Boolean(hasPortMapping && trafficActive)}
          color={hasPortMapping ? 'var(--ch-05)' : 'var(--danger)'}
        />

        {/* Docker Host Group */}
        <GroupRegion
          x={12}
          y={126}
          width={336}
          height={620}
          title="Docker host"
          subtitle={container ? 'containerd-shim active' : 'idle'}
          stroke="var(--muted-foreground)"
          fill="var(--surface)"
          fillOpacity={0.3}
        />

        {/* Host Port + NAT */}
        <Layer
          x={24}
          y={164}
          width={312}
          height={66}
          label={
            hasPortMapping
              ? `Host :${container?.hostPort} -> NAT -> :${container?.containerPort}`
              : 'NAT (Unpublished)'
          }
          sublabel={hasPortMapping ? 'iptables DNAT forwards to container' : 'Use -p 8080:80 to expose'}
          fill={hasPortMapping ? 'var(--ch-05-subtle)' : 'var(--surface-elevated)'}
          stroke={hasPortMapping ? 'var(--ch-05)' : 'var(--muted-foreground)'}
          accent="var(--ch-05)"
          dashed={!hasPortMapping}
          icon="network"
          active={hasPortMapping && trafficActive}
        />

        <Arrow
          x1={180}
          y1={230}
          x2={180}
          y2={274}
          label={container ? `:${container.containerPort}` : undefined}
          active={Boolean(hasPortMapping)}
          dashed={!hasPortMapping}
          animatePacket={Boolean(hasPortMapping && trafficActive)}
          color="var(--ch-05)"
        />

        {container ? (
          <g>
            <GroupRegion
              x={22}
              y={278}
              width={316}
              height={452}
              title={container.stopped ? `Container: ${container.name} (Stopped)` : `Container: ${container.name}`}
              subtitle={container.stopped ? 'Exited (0) · upperdir preserved' : container.image}
              stroke={container.stopped ? 'var(--warning)' : 'var(--brand)'}
              titleColor={container.stopped ? 'var(--warning)' : 'var(--brand)'}
              fill="var(--surface-elevated)"
              fillOpacity={0.5}
            />

            {/* PID 1 + Resource Limits */}
            <SketchBox
              x={34}
              y={316}
              width={292}
              height={54}
              radius={10}
              fill="var(--ch-04-subtle)"
              stroke="var(--ch-04)"
              strokeWidth={1.8}
              seedKey={`m-pid-${container.name}`}
            />
            <text
              x={48}
              y={339}
              fill="var(--foreground)"
              fontSize="14.5"
              fontWeight="700"
              fontFamily="var(--font-diagram)"
            >
              {`PID 1: ${container.pid1}`}
            </text>
            <text
              x={48}
              y={360}
              fill="var(--muted-foreground)"
              fontSize="12.5"
              fontFamily="var(--font-mono)"
            >
              {`RAM ${container.memoryLimit} | CPU ${container.cpuLimit}`}
            </text>

            {/* Thin Writable Layer */}
            <Layer
              x={34}
              y={384}
              width={292}
              height={60}
              label="Thin writable layer"
              sublabel={`+${addedCount} new, ${copiedUpCount} copy-up, ${whiteoutCount} .wh`}
              sizeLabel="R/W"
              fill="var(--brand-subtle)"
              stroke="var(--brand)"
              accent="var(--brand)"
              dashed
              active={activeLayerTarget === 'upper'}
              onClick={() => onSelectTarget('upper')}
            />

            {/* Read-only Image Layers */}
            <Layer
              x={34}
              y={458}
              width={292}
              height={56}
              label="App files (/app)"
              sublabel="Read-only layer"
              sizeLabel="24 MB"
              fill="var(--ch-03-subtle)"
              stroke="var(--ch-03)"
              accent="var(--ch-03)"
              locked
              active={activeLayerTarget === 'lower'}
              onClick={() => onSelectTarget('lower')}
            />
            <Layer
              x={34}
              y={526}
              width={292}
              height={56}
              label={`Runtime (${container.image.split(':')[0]})`}
              sublabel="Read-only layer"
              sizeLabel="112 MB"
              fill="var(--ch-03-subtle)"
              stroke="var(--ch-03)"
              accent="var(--ch-03)"
              locked
              active={activeLayerTarget === 'lower'}
              onClick={() => onSelectTarget('lower')}
            />
            <Layer
              x={34}
              y={594}
              width={292}
              height={56}
              label="Base OS (alpine:3.20)"
              sublabel="Read-only base"
              sizeLabel="7.4 MB"
              fill="var(--ch-03-subtle)"
              stroke="var(--ch-03)"
              accent="var(--ch-03)"
              locked
              active={activeLayerTarget === 'lower'}
              onClick={() => onSelectTarget('lower')}
            />
          </g>
        ) : (
          <text
            x={180}
            y={420}
            textAnchor="middle"
            fill="var(--muted-foreground)"
            fontSize="16"
            fontFamily="var(--font-diagram)"
          >
            No container running. Type docker run below!
          </text>
        )}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 980 462"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Docker host showing container process PID 1, CPU and memory limits, read-only layers, writable layer, and browser-to-container port NAT"
    >
      <SvgArrowDefs />

      {/* LEFT OUTER: Browser Client */}
      <Layer
        x={8}
        y={172}
        width={176}
        height={100}
        label="Browser"
        sublabel={hasPortMapping ? `http://${browserUrl}` : 'No published -p port'}
        fill="var(--ch-01-subtle)"
        stroke="var(--ch-01)"
        accent="var(--ch-01)"
        icon="user"
        active={trafficActive}
      />

      {/* Arrow Browser -> Host Port */}
      <Arrow
        x1={184}
        y1={222}
        x2={246}
        y2={222}
        label={hasPortMapping ? `:${container?.hostPort}` : 'blocked'}
        active={hasPortMapping}
        dashed={!hasPortMapping}
        animatePacket={Boolean(hasPortMapping && trafficActive)}
        color={hasPortMapping ? 'var(--ch-05)' : 'var(--danger)'}
      />

      {/* LARGE DOCKER HOST REGION */}
      <GroupRegion
        x={246}
        y={12}
        width={722}
        height={436}
        title="Docker host"
        subtitle={container ? 'Linux kernel 6.x + containerd' : 'Host idle (no container running)'}
        stroke="var(--muted-foreground)"
        fill="var(--surface)"
        fillOpacity={0.28}
      />

      {/* Host Port -> NAT Bridge inside Host */}
      <g>
        <SketchBox
          x={266}
          y={152}
          width={140}
          height={138}
          radius={14}
          fill={hasPortMapping ? 'var(--ch-05-subtle)' : 'var(--surface-elevated)'}
          stroke={hasPortMapping ? 'var(--ch-05)' : 'var(--muted-foreground)'}
          strokeWidth={hasPortMapping ? 2.1 : 1.5}
          dashed={!hasPortMapping}
          seedKey="host-nat-box"
        />
        <WhaleFreeIcon
          kind="network"
          x={280}
          y={166}
          color={hasPortMapping ? 'var(--ch-05)' : 'var(--muted-foreground)'}
          size={18}
        />
        <text
          x={304}
          y={180}
          fill="var(--foreground)"
          fontSize="15.5"
          fontWeight="700"
          fontFamily="var(--font-diagram)"
        >
          {hasPortMapping ? `Host :${container?.hostPort}` : 'No -p flag'}
        </text>
        <text
          x={280}
          y={212}
          fill={hasPortMapping ? 'var(--ch-05)' : 'var(--muted-foreground)'}
          fontSize="13"
          fontWeight="700"
          fontFamily="var(--font-mono)"
        >
          iptables DNAT
        </text>
        <text
          x={280}
          y={236}
          fill="var(--muted-foreground)"
          fontSize="13.5"
          fontFamily="var(--font-diagram)"
        >
          {hasPortMapping ? `Rewrites to :${container?.containerPort}` : 'Port stays private'}
        </text>
        <text
          x={280}
          y={272}
          fill="var(--muted-foreground)"
          fontSize="12"
          fontFamily="var(--font-mono)"
        >
          {hasPortMapping ? `-p ${container?.hostPort}:${container?.containerPort}` : 'Add -p 8080:80'}
        </text>
      </g>

      {/* Arrow NAT -> Container Port */}
      <Arrow
        x1={408}
        y1={221}
        x2={468}
        y2={221}
        label={hasPortMapping ? `:${container?.containerPort}` : undefined}
        active={Boolean(hasPortMapping)}
        dashed={!hasPortMapping}
        animatePacket={Boolean(hasPortMapping && trafficActive)}
        color="var(--ch-05)"
      />

      {/* Animated Request Packet pill floating cleanly above the NAT channel */}
      {hasPortMapping && trafficActive && !prefersReduced && (
        <motion.g
          key={`http-pulse-${packetPulse}`}
          initial={{ x: 0, opacity: 0 }}
          animate={{ x: [0, 145, 290], opacity: [0.3, 1, 0.25] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
        >
          <SketchBox
            x={168}
            y={110}
            width={68}
            height={24}
            radius={8}
            fill="var(--brand)"
            stroke="var(--brand)"
            strokeWidth={1.5}
            seedKey="http-pkt"
          />
          <text
            x={202}
            y={126}
            textAnchor="middle"
            fill="var(--brand-foreground)"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="var(--font-mono)"
          >
            GET /
          </text>
        </motion.g>
      )}

      {/* RIGHT INSIDE HOST: Running Container Box */}
      {container ? (
        <g>
          <GroupRegion
            x={472}
            y={46}
            width={476}
            height={386}
            title={container.stopped ? `Container: ${container.name} (Stopped)` : `Container: ${container.name}`}
            subtitle={container.stopped ? 'Exited (0) · upperdir kept until docker rm' : `Image: ${container.image}`}
            stroke={container.stopped ? 'var(--warning)' : 'var(--brand)'}
            titleColor={container.stopped ? 'var(--warning)' : 'var(--brand)'}
            fill="var(--surface-elevated)"
            fillOpacity={0.55}
          />

          {/* Process as PID 1 + Resource Caps (cgroups) */}
          <SketchBox
            x={490}
            y={86}
            width={236}
            height={58}
            radius={12}
            fill="var(--ch-04-subtle)"
            stroke="var(--ch-04)"
            strokeWidth={1.9}
            seedKey={`pid1-${container.name}`}
          />
          <WhaleFreeIcon kind="terminal" x={504} y={104} color="var(--ch-04)" size={17} />
          <text
            x={528}
            y={111}
            fill="var(--foreground)"
            fontSize="15.5"
            fontWeight="700"
            fontFamily="var(--font-diagram)"
          >
            Process (PID 1)
          </text>
          <text
            x={528}
            y={131}
            fill="var(--muted-foreground)"
            fontSize="12.5"
            fontFamily="var(--font-mono)"
          >
            {container.pid1.length > 23 ? `${container.pid1.slice(0, 21)}..` : container.pid1}
          </text>

          <SketchBox
            x={736}
            y={86}
            width={194}
            height={58}
            radius={12}
            fill="var(--ch-06-subtle)"
            stroke="var(--ch-06)"
            strokeWidth={1.9}
            seedKey={`cgroups-${container.memoryLimit}-${container.cpuLimit}`}
          />
          <WhaleFreeIcon kind="cpu" x={748} y={104} color="var(--ch-06)" size={17} />
          <text
            x={772}
            y={111}
            fill="var(--foreground)"
            fontSize="15"
            fontWeight="700"
            fontFamily="var(--font-diagram)"
          >
            CPU &amp; Memory caps
          </text>
          <text
            x={772}
            y={131}
            fill="var(--ch-06)"
            fontSize="12.5"
            fontWeight="600"
            fontFamily="var(--font-mono)"
          >
            {`${container.memoryLimit} | ${container.cpuLimit} CPU`}
          </text>

          {/* Thin Writable Layer (Dashed upperdir) */}
          <Layer
            x={490}
            y={162}
            width={440}
            height={58}
            label={`Thin writable layer (+${addedCount} new, ${copiedUpCount} copy-up, ${whiteoutCount} .wh)`}
            sublabel="upperdir: container writes & deleted file whiteouts"
            sizeLabel="R/W"
            fill="var(--brand-subtle)"
            stroke="var(--brand)"
            accent="var(--brand)"
            dashed
            icon="container"
            active={activeLayerTarget === 'upper'}
            onClick={() => onSelectTarget('upper')}
          />

          {/* Read-Only Image Layers Stacked Below */}
          <Layer
            x={490}
            y={234}
            width={440}
            height={54}
            label="Read-only layer 3: /app source & config"
            sublabel="Immutable image layer"
            sizeLabel="24 MB"
            fill="var(--ch-03-subtle)"
            stroke="var(--ch-03)"
            accent="var(--ch-03)"
            locked
            active={activeLayerTarget === 'lower'}
            onClick={() => onSelectTarget('lower')}
          />
          <Layer
            x={490}
            y={298}
            width={440}
            height={54}
            label={`Read-only layer 2: ${container.image.split(':')[0]} runtime`}
            sublabel="Immutable image layer"
            sizeLabel="112 MB"
            fill="var(--ch-03-subtle)"
            stroke="var(--ch-03)"
            accent="var(--ch-03)"
            locked
            active={activeLayerTarget === 'lower'}
            onClick={() => onSelectTarget('lower')}
          />
          <Layer
            x={490}
            y={362}
            width={440}
            height={54}
            label="Read-only layer 1: alpine:3.20 base OS"
            sublabel="Immutable base layer"
            sizeLabel="7.4 MB"
            fill="var(--ch-03-subtle)"
            stroke="var(--ch-03)"
            accent="var(--ch-03)"
            locked
            active={activeLayerTarget === 'lower'}
            onClick={() => onSelectTarget('lower')}
          />
        </g>
      ) : (
        <g>
          <GroupRegion
            x={472}
            y={120}
            width={476}
            height={230}
            title="Container removed"
            stroke="var(--muted-foreground)"
            fill="none"
            dashed
          />
          <Label
            fromX={710}
            fromY={220}
            toX={710}
            toY={248}
            title="No running container inside Docker host"
            subtitle="Run docker run -d --name web -p 8080:80 nginx below"
            align="center"
            color="var(--brand)"
          />
        </g>
      )}
    </svg>
  );
}
