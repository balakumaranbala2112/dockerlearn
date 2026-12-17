import { motion, useReducedMotion } from 'framer-motion';
import {
  Arrow,
  CylinderNode,
  GroupRegion,
  Layer,
  SvgArrowDefs,
} from '@/components/illustrations/primitives';
import { useIsCompactDiagram } from '@/components/illustrations/useIllustrationLayout';

export type DbHealthState = 'stopped' | 'starting' | 'healthy' | 'unhealthy';

export interface ComposeSceneCanvasProps {
  /** 0 = stopped, 1 = network & volume ready, 2 = db starting/healthy, 3 = api running, 4 = web live */
  stage: 0 | 1 | 2 | 3 | 4;
  dbHealth: DbHealthState;
  networkExists: boolean;
  volumeExists: boolean;
  activeService: 'network' | 'db' | 'api' | 'web' | 'none';
}

export function ComposeSceneCanvas({
  stage,
  dbHealth,
  networkExists,
  volumeExists,
  activeService,
}: ComposeSceneCanvasProps) {
  const isCompact = useIsCompactDiagram();
  const prefersReduced = useReducedMotion();

  const dbRunning = stage >= 2;
  const apiRunning = stage >= 3 && dbHealth === 'healthy';
  const webRunning = stage >= 4 && dbHealth === 'healthy';

  const dbSubtitle =
    dbHealth === 'healthy'
      ? 'healthy (pg_isready OK)'
      : dbHealth === 'starting'
        ? 'starting (healthcheck...)'
        : dbHealth === 'unhealthy'
          ? 'unhealthy (exit 1)'
          : 'stopped';

  const dbColor =
    dbHealth === 'healthy'
      ? 'var(--success)'
      : dbHealth === 'unhealthy'
        ? 'var(--danger)'
        : dbHealth === 'starting'
          ? 'var(--warning)'
          : 'var(--muted-foreground)';

  if (isCompact) {
    return (
      <svg
        viewBox="0 0 360 760"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Docker Compose architecture showing app-net, db with healthcheck and pgdata volume, api, and web"
      >
        <SvgArrowDefs />

        <GroupRegion
          x={10}
          y={10}
          width={340}
          height={740}
          title="Docker host"
          subtitle="docker compose"
          stroke="var(--muted-foreground)"
          fill="var(--surface)"
          fillOpacity={0.28}
        />

        <GroupRegion
          x={22}
          y={50}
          width={316}
          height={496}
          title={networkExists ? 'Network: app-net' : 'Network: (not created)'}
          subtitle={networkExists ? '172.24.0.0/16' : 'awaiting up'}
          stroke={networkExists ? 'var(--ch-05)' : 'var(--muted-foreground)'}
          titleColor={networkExists ? 'var(--ch-05)' : 'var(--muted-foreground)'}
          fill="var(--surface-elevated)"
          fillOpacity={networkExists ? 0.45 : 0.15}
          dashed
        />

        {/* 1. db */}
        <Layer
          x={34}
          y={94}
          width={292}
          height={96}
          label="1. db (postgres:16)"
          sublabel={dbRunning ? `Health: ${dbSubtitle}` : 'Waiting for compose up'}
          sizeLabel=":5432"
          fill={dbRunning ? 'var(--ch-06-subtle)' : 'var(--surface)'}
          stroke={dbRunning ? dbColor : 'var(--muted-foreground)'}
          accent={dbColor}
          icon="server"
          active={activeService === 'db' || dbHealth === 'unhealthy'}
          dimmed={!dbRunning}
        />

        <Arrow
          x1={180}
          y1={194}
          x2={180}
          y2={238}
          label={
            dbHealth === 'unhealthy'
              ? 'blocked (unhealthy)'
              : 'condition: service_healthy'
          }
          active={apiRunning}
          dashed={!apiRunning}
          animatePacket={!prefersReduced && apiRunning}
          color={dbHealth === 'unhealthy' ? 'var(--danger)' : 'var(--success)'}
        />

        {/* 2. api */}
        <Layer
          x={34}
          y={242}
          width={292}
          height={96}
          label="2. api (node-api)"
          sublabel={
            apiRunning
              ? 'Running on app-net (DB ready)'
              : dbHealth === 'unhealthy'
                ? 'Blocked waiting for db healthy'
                : 'Waiting for db healthcheck'
          }
          sizeLabel=":3000"
          fill={apiRunning ? 'var(--ch-07-subtle)' : 'var(--surface)'}
          stroke={
            apiRunning
              ? 'var(--ch-07)'
              : dbHealth === 'unhealthy'
                ? 'var(--danger)'
                : 'var(--muted-foreground)'
          }
          accent="var(--ch-07)"
          icon="container"
          active={activeService === 'api'}
          dimmed={!apiRunning}
        />

        <Arrow
          x1={180}
          y1={342}
          x2={180}
          y2={386}
          label="depends_on: [api]"
          active={webRunning}
          dashed={!webRunning}
          animatePacket={!prefersReduced && webRunning}
          color="var(--brand)"
        />

        {/* 3. web */}
        <Layer
          x={34}
          y={390}
          width={292}
          height={96}
          label="3. web (nginx:alpine)"
          sublabel={webRunning ? 'Listening localhost:8080 -> :80' : 'Starts last after api'}
          sizeLabel="8080:80"
          fill={webRunning ? 'var(--brand-subtle)' : 'var(--surface)'}
          stroke={webRunning ? 'var(--brand)' : 'var(--muted-foreground)'}
          accent="var(--brand)"
          icon="cloud"
          active={activeService === 'web'}
          dimmed={!webRunning}
        />

        <Arrow
          x1={180}
          y1={548}
          x2={180}
          y2={590}
          label="/var/lib/postgresql/data"
          active={volumeExists && dbRunning}
          dashed={!volumeExists || !dbRunning}
          color="var(--ch-06)"
        />

        {/* Volume pgdata */}
        <g opacity={volumeExists ? 1 : 0.5}>
          <CylinderNode
            x={22}
            y={594}
            width={316}
            height={120}
            title={volumeExists ? 'Volume: pgdata (Persisted)' : 'Volume: (deleted by down -v)'}
            subtitle={
              volumeExists
                ? 'Survives docker compose down'
                : 'All database data wiped'
            }
            fill={volumeExists ? 'var(--ch-06-subtle)' : 'var(--surface)'}
            stroke={volumeExists ? 'var(--ch-06)' : 'var(--danger)'}
            accent="var(--ch-06)"
            active={volumeExists}
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 980 492"
      className="h-auto w-full select-none"
      role="img"
      aria-label="Docker Compose architecture showing app-net network, pgdata volume, and startup order db to api to web"
    >
      <SvgArrowDefs />

      {/* Outer Docker host */}
      <GroupRegion
        x={12}
        y={10}
        width={956}
        height={470}
        title="Docker host"
        subtitle="docker compose up"
        stroke="var(--muted-foreground)"
        fill="var(--surface)"
        fillOpacity={0.25}
      />

      {/* Shared Compose Network wrapping all 3 service boxes */}
      <GroupRegion
        x={28}
        y={48}
        width={924}
        height={274}
        title={networkExists ? 'Network: app-net (bridge)' : 'Network: app-net (not created)'}
        subtitle={
          networkExists
            ? '172.24.0.0/16 + DNS 127.0.0.11'
            : 'Created first by compose'
        }
        stroke={networkExists ? 'var(--ch-05)' : 'var(--muted-foreground)'}
        titleColor={networkExists ? 'var(--ch-05)' : 'var(--muted-foreground)'}
        fill="var(--surface-elevated)"
        fillOpacity={networkExists ? 0.45 : 0.14}
        dashed
      />

      {/* SERVICE 1: DB */}
      <GroupRegion
        x={44}
        y={92}
        width={268}
        height={216}
        title="1. Service: db"
        subtitle={dbHealth === 'stopped' ? 'stopped' : dbHealth}
        stroke={dbRunning ? dbColor : 'var(--muted-foreground)'}
        titleColor={dbRunning ? dbColor : 'var(--muted-foreground)'}
        fill="var(--surface)"
        fillOpacity={dbRunning ? 0.85 : 0.3}
        dashed={!dbRunning}
      />
      <Layer
        x={58}
        y={136}
        width={240}
        height={72}
        label="postgres:16-alpine"
        sublabel={dbRunning ? '172.24.0.2:5432' : 'Not started'}
        sizeLabel=":5432"
        fill={dbRunning ? 'var(--ch-06-subtle)' : 'var(--surface)'}
        stroke={dbRunning ? 'var(--ch-06)' : 'var(--muted-foreground)'}
        accent="var(--ch-06)"
        icon="server"
        active={activeService === 'db'}
        dimmed={!dbRunning}
      />
      <Layer
        x={58}
        y={224}
        width={240}
        height={74}
        label="Healthcheck: pg_isready"
        sublabel={dbSubtitle}
        sizeLabel={
          dbHealth === 'healthy'
            ? 'OK'
            : dbHealth === 'starting'
              ? 'wait'
              : dbHealth === 'unhealthy'
                ? 'FAIL'
                : 'off'
        }
        fill={
          dbHealth === 'healthy'
            ? 'var(--success-subtle)'
            : dbHealth === 'unhealthy'
              ? 'var(--danger-subtle)'
              : 'var(--surface-elevated)'
        }
        stroke={dbColor}
        accent={dbColor}
        icon="clock"
        active={dbRunning}
        dimmed={!dbRunning}
      />

      {/* ARROW 1: db -> api (service_healthy gate) */}
      <Arrow
        x1={314}
        y1={206}
        x2={364}
        y2={206}
        label={dbHealth === 'unhealthy' ? 'blocked' : 'healthy'}
        active={apiRunning}
        dashed={!apiRunning}
        animatePacket={!prefersReduced && apiRunning}
        color={dbHealth === 'unhealthy' ? 'var(--danger)' : 'var(--success)'}
      />

      {/* SERVICE 2: API */}
      <GroupRegion
        x={366}
        y={92}
        width={260}
        height={216}
        title="2. Service: api"
        subtitle={
          apiRunning
            ? 'running'
            : dbHealth === 'unhealthy'
              ? 'blocked'
              : 'waiting'
        }
        stroke={
          apiRunning
            ? 'var(--ch-07)'
            : dbHealth === 'unhealthy'
              ? 'var(--danger)'
              : 'var(--muted-foreground)'
        }
        titleColor={
          apiRunning
            ? 'var(--ch-07)'
            : dbHealth === 'unhealthy'
              ? 'var(--danger)'
              : 'var(--muted-foreground)'
        }
        fill="var(--surface)"
        fillOpacity={apiRunning ? 0.85 : 0.3}
        dashed={!apiRunning}
      />
      <Layer
        x={380}
        y={136}
        width={232}
        height={72}
        label="node-api:1.0"
        sublabel={apiRunning ? '172.24.0.3:3000' : 'Waits for db'}
        sizeLabel=":3000"
        fill={apiRunning ? 'var(--ch-07-subtle)' : 'var(--surface)'}
        stroke={apiRunning ? 'var(--ch-07)' : 'var(--muted-foreground)'}
        accent="var(--ch-07)"
        icon="container"
        active={activeService === 'api'}
        dimmed={!apiRunning}
      />
      <Layer
        x={380}
        y={224}
        width={232}
        height={74}
        label="depends_on: db"
        sublabel="condition: service_healthy"
        fill="var(--surface-elevated)"
        stroke={apiRunning ? 'var(--success)' : 'var(--muted-foreground)'}
        accent="var(--ch-07)"
        icon="branch"
        dimmed={!apiRunning}
      />

      {/* ARROW 2: api -> web */}
      <Arrow
        x1={628}
        y1={206}
        x2={676}
        y2={206}
        label="depends"
        active={webRunning}
        dashed={!webRunning}
        animatePacket={!prefersReduced && webRunning}
        color="var(--brand)"
      />

      {/* SERVICE 3: WEB */}
      <GroupRegion
        x={678}
        y={92}
        width={258}
        height={216}
        title="3. Service: web"
        subtitle={webRunning ? 'port 8080:80' : 'waiting'}
        stroke={webRunning ? 'var(--brand)' : 'var(--muted-foreground)'}
        titleColor={webRunning ? 'var(--brand)' : 'var(--muted-foreground)'}
        fill="var(--surface)"
        fillOpacity={webRunning ? 0.85 : 0.3}
        dashed={!webRunning}
      />
      <Layer
        x={692}
        y={136}
        width={230}
        height={72}
        label="nginx:alpine"
        sublabel={webRunning ? '172.24.0.4:80' : 'Starts after api'}
        sizeLabel="8080:80"
        fill={webRunning ? 'var(--brand-subtle)' : 'var(--surface)'}
        stroke={webRunning ? 'var(--brand)' : 'var(--muted-foreground)'}
        accent="var(--brand)"
        icon="cloud"
        active={activeService === 'web'}
        dimmed={!webRunning}
      />
      <Layer
        x={692}
        y={224}
        width={230}
        height={74}
        label="proxy_pass http://api:3000"
        sublabel={webRunning ? 'Live user traffic on :8080' : 'Paused until api starts'}
        fill="var(--surface-elevated)"
        stroke={webRunning ? 'var(--brand)' : 'var(--muted-foreground)'}
        accent="var(--brand)"
        icon="network"
        dimmed={!webRunning}
      />

      {/* BOTTOM LEFT: Named Volume pgdata mounted into db */}
      <Arrow
        x1={178}
        y1={310}
        x2={178}
        y2={370}
        label="/var/lib/postgresql/data"
        active={volumeExists && dbRunning}
        dashed={!volumeExists || !dbRunning}
        color="var(--ch-06)"
      />
      <g opacity={volumeExists ? 1 : 0.5}>
        <CylinderNode
          x={44}
          y={374}
          width={356}
          height={88}
          title={volumeExists ? 'Volume: pgdata (Persisted)' : 'Volume: pgdata (Deleted by down -v)'}
          subtitle={
            volumeExists
              ? 'Survives docker compose down'
              : 'Wiped cleanly with down -v'
          }
          fill={volumeExists ? 'var(--ch-06-subtle)' : 'var(--surface)'}
          stroke={volumeExists ? 'var(--ch-06)' : 'var(--danger)'}
          accent="var(--ch-06)"
          active={volumeExists}
        />
      </g>

      {/* BOTTOM RIGHT: Live Startup Order & Traffic Path */}
      <GroupRegion
        x={436}
        y={362}
        width={514}
        height={102}
        title="Compose startup sequence & service DNS"
        subtitle={webRunning ? 'All 3 healthy' : `Stage ${stage} of 4`}
        stroke={webRunning ? 'var(--success)' : 'var(--muted-foreground)'}
        titleColor={webRunning ? 'var(--success)' : 'var(--foreground)'}
        fill="var(--surface-elevated)"
        fillOpacity={0.55}
      />
      <text
        x={693}
        y={420}
        textAnchor="middle"
        fill={dbHealth === 'unhealthy' ? 'var(--danger)' : 'var(--foreground)'}
        fontSize="14.5"
        fontWeight="700"
        fontFamily="var(--font-diagram)"
      >
        {dbHealth === 'unhealthy'
          ? 'db failed healthcheck -> api & web held back'
          : webRunning
            ? 'Browser -> :8080 web -> http://api:3000 -> db:5432'
            : 'Order: 1. app-net & pgdata -> 2. db healthy -> 3. api -> 4. web'}
      </text>
      <text
        x={693}
        y={444}
        textAnchor="middle"
        fill="var(--muted-foreground)"
        fontSize="13.5"
        fontFamily="var(--font-diagram)"
      >
        Services resolve each other by service name inside app-net
      </text>

      {/* Animated request badge along Compose path when fully live */}
      {webRunning && !prefersReduced && (
        <motion.circle
          cx={678}
          cy={206}
          r={5}
          fill="var(--brand)"
          animate={{ cx: [678, 366, 180], opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
    </svg>
  );
}
