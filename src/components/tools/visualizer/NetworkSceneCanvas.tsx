import { motion, useReducedMotion } from 'framer-motion';
import {
  Arrow,
  Cloud,
  GroupRegion,
  Label,
  Layer,
  Network,
  SvgArrowDefs,
  WhaleFreeIcon,
} from '@/components/illustrations/primitives';
import { SketchBox, SketchLine } from '@/components/illustrations/roughEngine';
import { useIsCompactDiagram } from '@/components/illustrations/useIllustrationLayout';

export interface SimNetwork {
  id: string;
  name: string;
  subnet: string;
  driver: 'bridge';
}

export interface SimContainerNode {
  id: string;
  name: string;
  image: string;
  networkId: string; // network name or 'host' | 'none'
  ip: string;
  hostPort: number | null;
  containerPort: number;
}

export type NetTraceAction =
  | 'idle'
  | 'ingress'
  | 'egress'
  | 'same-net-dns'
  | 'cross-net-blocked'
  | 'host-mode'
  | 'none-mode';

export interface NetworkSceneCanvasProps {
  networks: SimNetwork[];
  containers: SimContainerNode[];
  activeAction: NetTraceAction;
  pulseSeq: number;
  selectedMode: 'bridge' | 'host' | 'none';
}

export function NetworkSceneCanvas({
  networks,
  containers,
  activeAction,
  pulseSeq,
  selectedMode,
}: NetworkSceneCanvasProps) {
  const isCompact = useIsCompactDiagram();
  const prefersReduced = useReducedMotion();

  const publishedContainer = containers.find((c) => c.hostPort !== null && c.networkId !== 'none');
  const firstBridgeNet = networks[0];
  const primaryNetContainers = firstBridgeNet
    ? containers.filter((c) => c.networkId === firstBridgeNet.name)
    : [];
  const secondBridgeNet = networks[1];
  const secondNetContainers = secondBridgeNet
    ? containers.filter((c) => c.networkId === secondBridgeNet.name)
    : [];

  if (isCompact) {
    const netCount = selectedMode === 'bridge' ? Math.max(1, networks.length) : 1;
    const bodyHeight = selectedMode === 'bridge' ? netCount * 226 : 190;
    const totalH = 300 + bodyHeight;

    return (
      <svg
        viewBox={`0 0 360 ${totalH}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label="Docker host networking diagram showing bridge subnets, veth pairs, DNS, NAT, and internet egress"
      >
        <SvgArrowDefs />

        {/* Browser & Internet Top Pair */}
        <Layer
          x={14}
          y={10}
          width={158}
          height={64}
          label="Browser"
          sublabel={publishedContainer ? `:${publishedContainer.hostPort}` : 'External'}
          fill="var(--ch-01-subtle)"
          stroke="var(--ch-01)"
          accent="var(--ch-01)"
          icon="user"
          active={activeAction === 'ingress'}
        />
        <Cloud
          x={182}
          y={4}
          width={168}
          height={82}
          title="Internet"
          subtitle="api.github.com"
        />

        <Arrow
          x1={92}
          y1={74}
          x2={92}
          y2={122}
          label={publishedContainer ? `:${publishedContainer.hostPort}` : 'blocked'}
          active={activeAction === 'ingress'}
          dashed={!publishedContainer}
          animatePacket={activeAction === 'ingress'}
          color="var(--ch-05)"
        />
        <Arrow
          x1={266}
          y1={122}
          x2={266}
          y2={76}
          label="SNAT"
          active={activeAction === 'egress'}
          animatePacket={activeAction === 'egress'}
          color="var(--ch-09)"
        />

        <GroupRegion
          x={10}
          y={124}
          width={340}
          height={totalH - 134}
          title="Docker host"
          subtitle="eth0 192.168.1.50"
          stroke="var(--muted-foreground)"
          fill="var(--surface)"
          fillOpacity={0.3}
        />

        <Layer
          x={22}
          y={162}
          width={316}
          height={58}
          label="iptables NAT + Host eth0"
          sublabel={
            activeAction === 'egress'
              ? 'SNAT rewrites src -> 192.168.1.50'
              : publishedContainer
                ? `DNAT :${publishedContainer.hostPort} -> ${publishedContainer.ip}:${publishedContainer.containerPort}`
                : 'DNAT ingress / MASQUERADE egress'
          }
          fill="var(--ch-05-subtle)"
          stroke="var(--ch-05)"
          accent="var(--ch-05)"
          icon="network"
          active={activeAction === 'ingress' || activeAction === 'egress'}
        />

        {selectedMode === 'host' ? (
          <Layer
            x={22}
            y={252}
            width={316}
            height={92}
            label="--network host (shared NIC)"
            sublabel="Container binds host eth0 directly. Zero bridge or NAT hop."
            fill="var(--warning-subtle)"
            stroke="var(--warning)"
            accent="var(--warning)"
            icon="server"
            active
          />
        ) : selectedMode === 'none' ? (
          <Layer
            x={22}
            y={252}
            width={316}
            height={92}
            label="--network none (air-gapped)"
            sublabel="Only lo (127.0.0.1). Zero eth0, zero DNS, zero internet."
            fill="var(--surface-elevated)"
            stroke="var(--muted-foreground)"
            accent="var(--muted-foreground)"
            dashed
            icon="shield"
            active
          />
        ) : (
          networks.map((net, idx) => {
            const ny = 248 + idx * 222;
            const list = containers.filter((c) => c.networkId === net.name);
            return (
              <g key={net.id}>
                <GroupRegion
                  x={22}
                  y={ny}
                  width={316}
                  height={204}
                  title={net.name}
                  subtitle={net.subnet}
                  stroke={idx === 0 ? 'var(--ch-05)' : 'var(--ch-04)'}
                  titleColor={idx === 0 ? 'var(--ch-05)' : 'var(--ch-04)'}
                  fill="var(--surface-elevated)"
                  fillOpacity={0.5}
                />
                <Network
                  x={34}
                  y={ny + 34}
                  width={292}
                  height={38}
                  label={`br-${net.name}`}
                  subnet="DNS 127.0.0.11"
                />
                {list.slice(0, 2).map((c, cIdx) => {
                  const cw = list.length === 1 ? 292 : 140;
                  const cx = 34 + cIdx * 152;
                  return (
                    <g key={c.id}>
                      <Arrow
                        x1={cx + cw / 2}
                        y1={ny + 72}
                        x2={cx + cw / 2}
                        y2={ny + 106}
                        label="veth"
                        active
                        animatePacket={activeAction === 'same-net-dns' && idx === 0}
                        color="var(--ch-05)"
                      />
                      <Layer
                        x={cx}
                        y={ny + 110}
                        width={cw}
                        height={76}
                        label={c.name}
                        sublabel={c.ip}
                        fill="var(--brand-subtle)"
                        stroke="var(--brand)"
                        accent="var(--brand)"
                        active={activeAction === 'same-net-dns' && idx === 0}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })
        )}
      </svg>
    );
  }

  // Desktop Canvas geometry
  const bridgeRows = selectedMode === 'bridge' ? Math.ceil(Math.max(1, networks.length) / 2) : 1;
  const hostInnerBottom = selectedMode === 'bridge' ? 248 + bridgeRows * 268 : 470;
  const viewH = Math.max(520, hostInnerBottom + 24);

  return (
    <svg
      viewBox={`0 0 980 ${viewH}`}
      className="h-auto w-full select-none"
      role="img"
      aria-label="Docker host networking canvas showing created bridge networks, subnets, veth pairs, DNS 127.0.0.11, NAT ingress, outbound internet masquerade, host mode, and none mode"
    >
      <SvgArrowDefs />

      {/* TOP OUTER: Browser (Left) & Internet Cloud (Right) */}
      <Layer
        x={22}
        y={14}
        width={210}
        height={84}
        label="Browser"
        sublabel={publishedContainer ? `http://localhost:${publishedContainer.hostPort}` : 'External client'}
        fill="var(--ch-01-subtle)"
        stroke="var(--ch-01)"
        accent="var(--ch-01)"
        icon="user"
        active={activeAction === 'ingress'}
      />

      <Cloud
        x={734}
        y={8}
        width={226}
        height={94}
        title="Internet"
        subtitle="api.github.com (HTTPS)"
      />

      {/* Ingress Arrow: Browser -> Host Port (x=196 clears top-left "Docker host" title) */}
      <Arrow
        x1={196}
        y1={98}
        x2={196}
        y2={156}
        label={publishedContainer ? `TCP :${publishedContainer.hostPort}` : 'no -p'}
        active={Boolean(publishedContainer) && activeAction !== 'none-mode'}
        dashed={!publishedContainer || activeAction === 'none-mode'}
        animatePacket={activeAction === 'ingress' && Boolean(publishedContainer)}
        color={publishedContainer ? 'var(--ch-05)' : 'var(--muted-foreground)'}
      />

      {/* Egress Arrow: Host NIC eth0 -> Internet */}
      <Arrow
        x1={804}
        y1={158}
        x2={804}
        y2={100}
        label="MASQUERADE"
        active={activeAction === 'egress'}
        dashed={activeAction !== 'egress'}
        animatePacket={activeAction === 'egress'}
        color="var(--ch-09)"
      />

      {/* MAIN DOCKER HOST REGION */}
      <GroupRegion
        x={12}
        y={114}
        width={956}
        height={viewH - 126}
        title="Docker host"
        stroke="var(--muted-foreground)"
        fill="var(--surface)"
        fillOpacity={0.26}
      />

      {/* Top Row Inside Host: Host Port DNAT | NAT Engine | Host NIC eth0 */}
      <Layer
        x={30}
        y={158}
        width={270}
        height={70}
        label={publishedContainer ? `Host :${publishedContainer.hostPort} -> DNAT` : 'Host Ports (-p)'}
        sublabel={
          publishedContainer
            ? `Forwards to ${publishedContainer.name} :${publishedContainer.containerPort}`
            : 'Publish with -p 8080:80'
        }
        fill={activeAction === 'ingress' ? 'var(--ch-05-subtle)' : 'var(--surface-elevated)'}
        stroke={activeAction === 'ingress' ? 'var(--brand)' : 'var(--ch-05)'}
        accent="var(--ch-05)"
        icon="network"
        active={activeAction === 'ingress'}
      />

      <Arrow
        x1={300}
        y1={193}
        x2={358}
        y2={193}
        label={activeAction === 'egress' ? 'SNAT' : 'route'}
        active={activeAction === 'egress'}
        dashed={activeAction !== 'egress'}
        animatePacket={activeAction === 'egress'}
        color="var(--ch-09)"
      />

      <Layer
        x={362}
        y={158}
        width={296}
        height={70}
        label="Linux NAT (iptables / nftables)"
        sublabel={
          activeAction === 'egress'
            ? 'Rewrites src 172.20.0.2 -> 192.168.1.50'
            : 'Masquerades outbound · DNAT inbound'
        }
        fill={activeAction === 'egress' ? 'var(--ch-09-subtle)' : 'var(--surface-elevated)'}
        stroke={activeAction === 'egress' ? 'var(--ch-09)' : 'var(--foreground)'}
        accent="var(--ch-09)"
        icon="shield"
        active={activeAction === 'egress'}
      />

      <Arrow
        x1={658}
        y1={193}
        x2={722}
        y2={193}
        label="NIC"
        active={activeAction === 'egress'}
        animatePacket={activeAction === 'egress'}
        color="var(--ch-09)"
      />

      <Layer
        x={726}
        y={158}
        width={224}
        height={70}
        label="Host NIC (eth0)"
        sublabel="192.168.1.50"
        fill={
          activeAction === 'egress' || selectedMode === 'host'
            ? 'var(--ch-09-subtle)'
            : 'var(--surface-elevated)'
        }
        stroke={selectedMode === 'host' ? 'var(--warning)' : 'var(--ch-09)'}
        accent="var(--ch-09)"
        icon="server"
        active={activeAction === 'egress' || selectedMode === 'host'}
      />

      {/* BODY OF DOCKER HOST: Bridge Networks OR Host Mode OR None Mode */}
      {selectedMode === 'host' ? (
        <g>
          <GroupRegion
            x={160}
            y={264}
            width={660}
            height={196}
            title="--network host (No Network Namespace)"
            subtitle="Shares 192.168.1.50 directly"
            stroke="var(--warning)"
            titleColor="var(--warning)"
            fill="var(--warning-subtle)"
            fillOpacity={0.25}
          />
          <Arrow
            x1={780}
            y1={288}
            x2={838}
            y2={228}
            label="direct eth0"
            active
            animatePacket
            color="var(--warning)"
          />
          <Layer
            x={210}
            y={312}
            width={560}
            height={102}
            label={
              containers.find((c) => c.networkId === 'host')?.name ?? 'edge-proxy (nginx)'
            }
            sublabel="Binds host :80 directly. No bridge hop, no veth pair, no -p NAT translation."
            sizeLabel="host net"
            fill="var(--surface-elevated)"
            stroke="var(--warning)"
            accent="var(--warning)"
            icon="server"
            active
          />
        </g>
      ) : selectedMode === 'none' ? (
        <g>
          <GroupRegion
            x={180}
            y={264}
            width={620}
            height={196}
            title="--network none (Air-Gapped Sandbox)"
            subtitle="Loopback lo only (127.0.0.1)"
            stroke="var(--muted-foreground)"
            titleColor="var(--foreground)"
            fill="var(--surface-elevated)"
            fillOpacity={0.45}
          />
          <Layer
            x={230}
            y={314}
            width={520}
            height={98}
            label={containers.find((c) => c.networkId === 'none')?.name ?? 'batch-worker (alpine)'}
            sublabel="Zero eth0 interface. Cannot reach other containers, host LAN, or Internet."
            sizeLabel="lo only"
            fill="var(--surface)"
            stroke="var(--muted-foreground)"
            accent="var(--muted-foreground)"
            dashed
            icon="shield"
            active
          />
        </g>
      ) : (
        <g>
          {networks.map((net, nIdx) => {
            const col = nIdx % 2;
            const row = Math.floor(nIdx / 2);
            const nx = 30 + col * 474;
            const ny = 252 + row * 268;
            const nw = 446;
            const nh = 248;
            const attached = containers.filter((c) => c.networkId === net.name);
            const netStroke = nIdx === 0 ? 'var(--ch-05)' : nIdx === 1 ? 'var(--ch-04)' : 'var(--ch-07)';
            const isPrimarySameNet = nIdx === 0 && activeAction === 'same-net-dns';

            return (
              <g key={net.id}>
                <GroupRegion
                  x={nx}
                  y={ny}
                  width={nw}
                  height={nh}
                  title={`Network: ${net.name}`}
                  subtitle={`${net.subnet} | DNS 127.0.0.11`}
                  stroke={netStroke}
                  titleColor={netStroke}
                  fill="var(--surface-elevated)"
                  fillOpacity={0.45}
                />

                {/* Bridge Strip inside top of Network Box */}
                <Network
                  x={nx + 16}
                  y={ny + 36}
                  width={nw - 32}
                  height={40}
                  label={`Bridge (br-${net.name})`}
                  subnet="DNS 127.0.0.11"
                />

                {/* Upward link from Primary Bridge to NAT when egress */}
                {nIdx === 0 && activeAction === 'egress' && (
                  <Arrow
                    x1={nx + nw - 80}
                    y1={ny + 36}
                    x2={490}
                    y2={228}
                    label="egress"
                    active
                    animatePacket
                    color="var(--ch-09)"
                  />
                )}

                {/* Upward link from published container bridge to Host NAT when ingress */}
                {activeAction === 'ingress' && publishedContainer && publishedContainer.networkId === net.name && (
                  <Arrow
                    x1={165}
                    y1={228}
                    x2={nx + 110}
                    y2={ny + 36}
                    label="to bridge"
                    active
                    animatePacket
                    color="var(--ch-05)"
                  />
                )}

                {attached.length === 0 ? (
                  <text
                    x={nx + nw / 2}
                    y={ny + 164}
                    textAnchor="middle"
                    fill="var(--muted-foreground)"
                    fontSize="15"
                    fontFamily="var(--font-diagram)"
                  >
                    {`Empty subnet. Run: docker run -d --network ${net.name} ...`}
                  </text>
                ) : (
                  attached.slice(0, 3).map((c, cIdx) => {
                    const count = Math.min(attached.length, 3);
                    const gap = count >= 3 ? 12 : 22;
                    const cw = count === 1 ? nw - 32 : Math.floor((nw - 32 - gap * (count - 1)) / count);
                    const cx = nx + 16 + cIdx * (cw + gap);
                    const cy = ny + 124;
                    const isPacketLeg =
                      isPrimarySameNet ||
                      (activeAction === 'egress' && cIdx === 0) ||
                      (activeAction === 'ingress' && publishedContainer?.id === c.id);

                    return (
                      <g key={c.id}>
                        <Arrow
                          x1={cx + cw / 2}
                          y1={ny + 76}
                          x2={cx + cw / 2}
                          y2={cy}
                          label={`veth${cIdx}`}
                          active
                          bidirectional={isPrimarySameNet}
                          animatePacket={isPacketLeg}
                          color={netStroke}
                        />
                        <SketchBox
                          x={cx}
                          y={cy}
                          width={cw}
                          height={102}
                          radius={12}
                          fill={
                            isPacketLeg
                              ? 'var(--brand-subtle)'
                              : 'var(--background)'
                          }
                          stroke={isPacketLeg ? 'var(--brand)' : netStroke}
                          strokeWidth={isPacketLeg ? 2.4 : 1.8}
                          seedKey={`net-ct-${c.id}`}
                        />
                        <WhaleFreeIcon
                          kind="container"
                          x={cx + 14}
                          y={cy + 14}
                          color={isPacketLeg ? 'var(--brand)' : netStroke}
                          size={17}
                        />
                        <text
                          x={cx + 38}
                          y={cy + 27}
                          fill="var(--foreground)"
                          fontSize="16"
                          fontWeight="700"
                          fontFamily="var(--font-diagram)"
                        >
                          {c.name}
                        </text>
                        <text
                          x={cx + 14}
                          y={cy + 52}
                          fill="var(--ch-05)"
                          fontSize="13.5"
                          fontWeight="700"
                          fontFamily="var(--font-mono)"
                        >
                          {c.ip}
                        </text>
                        <text
                          x={cx + 14}
                          y={cy + 74}
                          fill="var(--muted-foreground)"
                          fontSize="12.5"
                          fontFamily="var(--font-mono)"
                        >
                          {c.hostPort
                            ? `-p ${c.hostPort}:${c.containerPort} | ${c.image}`
                            : `:${c.containerPort} | ${c.image}`}
                        </text>
                      </g>
                    );
                  })
                )}
              </g>
            );
          })}

          {/* Animated Same-Network DNS Packet Callout */}
          {activeAction === 'same-net-dns' && primaryNetContainers.length >= 2 && (
            <g>
              <Label
                fromX={253}
                fromY={330}
                toX={253}
                toY={338}
                title={`DNS: ${primaryNetContainers[1].name} -> ${primaryNetContainers[1].ip}`}
                align="center"
                color="var(--success)"
              />
              {!prefersReduced && (
                <motion.circle
                  key={`same-net-${pulseSeq}`}
                  r="5.5"
                  fill="var(--success)"
                  initial={{ cx: 145, cy: 368 }}
                  animate={{ cx: [145, 255, 360], cy: [368, 308, 368] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
            </g>
          )}

          {/* Cross-Network Isolation Wall (Blocked Traffic) */}
          {networks.length >= 2 && secondNetContainers.length >= 1 && (
            <g>
              <SketchLine
                x1={488}
                y1={270}
                x2={488}
                y2={496}
                stroke={activeAction === 'cross-net-blocked' ? 'var(--danger)' : 'var(--muted-foreground)'}
                strokeWidth={activeAction === 'cross-net-blocked' ? 2.6 : 1.6}
                dashed
                dashArray="6 6"
              />
              {activeAction === 'cross-net-blocked' && (
                <g>
                  <SketchBox
                    x={404}
                    y={356}
                    width={168}
                    height={46}
                    radius={10}
                    fill="var(--danger-subtle)"
                    stroke="var(--danger)"
                    strokeWidth={2}
                    seedKey="drop-wall"
                  />
                  <text
                    x={488}
                    y={376}
                    textAnchor="middle"
                    fill="var(--danger)"
                    fontSize="14.5"
                    fontWeight="700"
                    fontFamily="var(--font-diagram)"
                  >
                    iptables DROP
                  </text>
                  <text
                    x={488}
                    y={394}
                    textAnchor="middle"
                    fill="var(--danger)"
                    fontSize="12"
                    fontFamily="var(--font-mono)"
                  >
                    isolated bridges
                  </text>
                </g>
              )}
            </g>
          )}
        </g>
      )}
    </svg>
  );
}
