export interface SimImage {
  id: string;
  repository: string;
  tag: string;
  size: string;
}

export interface SimContainer {
  id: string;
  name: string;
  image: string;
  status: 'Up 1 second' | 'Up 1 minute' | 'Exited (0)';
  ports: string[]; // e.g. ['8080->80/tcp']
  network: string;
  volumes: string[]; // e.g. ['pg_data:/var/lib/postgresql/data']
  env: Record<string, string>;
  logs: string[];
  cmd: string;
}

export interface SimNetwork {
  name: string;
  driver: 'bridge' | 'host' | 'none';
  subnet: string;
  internal: boolean;
}

export interface SimVolume {
  name: string;
  driver: 'local';
  mountpoint: string;
}

export interface SimState {
  images: SimImage[];
  containers: SimContainer[];
  networks: SimNetwork[];
  volumes: SimVolume[];
  commandHistory: string[];
}

export interface SimCommandResult {
  nextState: SimState;
  output: string;
  isError?: boolean;
  clearTerminal?: boolean;
}

const DEFAULT_IMAGES: SimImage[] = [
  { id: 'sha256:a1b2c3d4e501', repository: 'nginx', tag: 'alpine', size: '43.2MB' },
  { id: 'sha256:b2c3d4e5f602', repository: 'alpine', tag: 'latest', size: '7.8MB' },
  { id: 'sha256:c3d4e5f6a703', repository: 'node', tag: '20-alpine', size: '135MB' },
];

export function createInitialSimState(): SimState {
  return {
    images: [...DEFAULT_IMAGES],
    containers: [],
    networks: [
      { name: 'bridge', driver: 'bridge', subnet: '172.17.0.0/16', internal: false },
      { name: 'host', driver: 'host', subnet: 'host', internal: false },
      { name: 'none', driver: 'none', subnet: 'none', internal: false },
    ],
    volumes: [],
    commandHistory: [],
  };
}

function makeShortId(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return (hash.toString(16).padStart(8, '0') + 'c4a9').slice(0, 12);
}

function tokenizeCommand(raw: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

function parseImageRef(ref: string): { repository: string; tag: string } {
  const [repo, tag = 'latest'] = ref.split(':');
  return { repository: repo, tag };
}

function findContainer(state: SimState, target: string): SimContainer | undefined {
  return state.containers.find(
    (c) => c.name === target || c.id === target || c.id.startsWith(target)
  );
}

export function executeSimulatedDockerCommand(
  state: SimState,
  rawInput: string
): SimCommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { nextState: state, output: '' };
  }

  const tokens = tokenizeCommand(trimmed);
  const nextHistory = [...state.commandHistory, trimmed];

  if (tokens[0] === 'clear') {
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: '',
      clearTerminal: true,
    };
  }

  if (tokens[0] === 'help') {
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: [
        'Simulated Docker CLI: Supported commands:',
        '  docker pull <image[:tag]>',
        '  docker images',
        '  docker build -t <name:tag> .',
        '  docker run [-d] [--name <n>] [-p host:cont] [-v vol:path] [--network net] [-e K=V] <image>',
        '  docker ps [-a]',
        '  docker logs <container>',
        '  docker exec [-it] <container> <cmd>',
        '  docker stop <container>',
        '  docker rm [-f] <container>',
        '  docker network ls | create <name> | inspect <name> | rm <name>',
        '  docker volume ls | create <name> | inspect <name> | rm <name>',
        '  clear | help',
      ].join('\n'),
    };
  }

  if (tokens[0] !== 'docker') {
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: `bash: ${tokens[0]}: command not recognized in simulator. Type "help" for supported Docker commands.`,
      isError: true,
    };
  }

  const sub = tokens[1];
  const args = tokens.slice(2);

  if (!sub || sub === '--help' || sub === 'help') {
    return executeSimulatedDockerCommand(state, 'help');
  }

  // docker pull
  if (sub === 'pull') {
    const ref = args[0];
    if (!ref) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: 'Usage: docker pull NAME[:TAG]',
        isError: true,
      };
    }
    const { repository, tag } = parseImageRef(ref);
    const exists = state.images.some((i) => i.repository === repository && i.tag === tag);
    const newImg: SimImage = {
      id: `sha256:${makeShortId(ref + Date.now())}`,
      repository,
      tag,
      size: repository.includes('mongo')
        ? '748MB'
        : repository.includes('postgres')
        ? '242MB'
        : repository.includes('redis')
        ? '41.5MB'
        : '48.6MB',
    };
    return {
      nextState: {
        ...state,
        images: exists ? state.images : [...state.images, newImg],
        commandHistory: nextHistory,
      },
      output: [
        `${tag}: Pulling from library/${repository}`,
        exists
          ? `Status: Image is up to date for ${repository}:${tag}`
          : `Digest: ${newImg.id}...\nStatus: Downloaded newer image for ${repository}:${tag}`,
      ].join('\n'),
    };
  }

  // docker images
  if (sub === 'images') {
    const header = 'REPOSITORY          TAG          IMAGE ID       SIZE';
    const rows = state.images.map(
      (i) =>
        `${i.repository.padEnd(20)}${i.tag.padEnd(13)}${i.id.slice(7, 19).padEnd(15)}${i.size}`
    );
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: [header, ...rows].join('\n'),
    };
  }

  // docker build
  if (sub === 'build') {
    let tag = 'app:latest';
    for (let i = 0; i < args.length; i += 1) {
      if ((args[i] === '-t' || args[i] === '--tag') && args[i + 1]) {
        tag = args[i + 1];
      }
    }
    const { repository, tag: parsedTag } = parseImageRef(tag);
    const imgId = `sha256:${makeShortId(tag + state.images.length)}`;
    const filtered = state.images.filter(
      (i) => !(i.repository === repository && i.tag === parsedTag)
    );
    return {
      nextState: {
        ...state,
        images: [...filtered, { id: imgId, repository, tag: parsedTag, size: '128MB' }],
        commandHistory: nextHistory,
      },
      output: [
        '[+] Building 1.8s (8/8) FINISHED',
        ' => [internal] load build definition from Dockerfile',
        ' => [1/4] FROM docker.io/library/node:20-alpine',
        ' => [2/4] COPY package*.json ./',
        ' => [3/4] RUN npm ci --omit=dev',
        ' => [4/4] COPY . .',
        ` => exporting to image (${imgId.slice(0, 19)})`,
        ` => naming to docker.io/library/${repository}:${parsedTag}`,
      ].join('\n'),
    };
  }

  // docker run
  if (sub === 'run') {
    let detached = false;
    let name = '';
    const ports: string[] = [];
    const volumes: string[] = [];
    const env: Record<string, string> = {};
    let network = 'bridge';
    let imageRef = '';
    const cmdTokens: string[] = [];

    const VALUE_FLAGS = new Set([
      '--memory', '-m', '--memory-swap', '--cpus', '--pids-limit', '--restart',
      '--env-file', '--mount', '--user', '-u', '--workdir', '-w', '--entrypoint',
      '--cap-add', '--cap-drop', '--security-opt', '--tmpfs', '--platform',
      '--pull', '--label', '-l', '--add-host', '--log-driver', '--log-opt',
    ]);

    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if (!imageRef) {
        if (a === '-d' || a === '--detach') {
          detached = true;
        } else if (a === '--rm' || a === '-it' || a === '-ti' || a === '-i' || a === '-t' || a === '--read-only' || a === '--init') {
          // acknowledged flag
        } else if (a === '-P' || a === '--publish-all') {
          ports.push('0.0.0.0:32768->80/tcp');
        } else if (a === '--name' && args[i + 1]) {
          name = args[++i];
        } else if ((a === '-p' || a === '--publish') && args[i + 1]) {
          const mapping = args[++i];
          const [hostP, contP] = mapping.split(':');
          ports.push(contP ? `0.0.0.0:${hostP}->${contP}/tcp` : `${hostP}/tcp`);
        } else if ((a === '-v' || a === '--volume') && args[i + 1]) {
          volumes.push(args[++i]);
        } else if (a === '--network' && args[i + 1]) {
          network = args[++i];
        } else if ((a === '-e' || a === '--env') && args[i + 1]) {
          const [k, ...rest] = args[++i].split('=');
          if (k) env[k] = rest.join('=') || '1';
        } else if (a.includes('=') && a.startsWith('-')) {
          // inline --flag=val
        } else if (VALUE_FLAGS.has(a) && args[i + 1]) {
          i += 1; // skip option value
        } else if (!a.startsWith('-')) {
          imageRef = a;
        }
      } else {
        cmdTokens.push(a);
      }
    }

    if (!imageRef) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: 'docker run requires an image name, e.g. docker run -d -p 8080:80 nginx:alpine',
        isError: true,
      };
    }

    if (!state.networks.some((n) => n.name === network)) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `Error response from daemon: network ${network} not found. Create it with: docker network create ${network}`,
        isError: true,
      };
    }

    if (name && state.containers.some((c) => c.name === name)) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `Error response from daemon: Conflict. The container name "/${name}" is already in use.`,
        isError: true,
      };
    }

    const { repository, tag } = parseImageRef(imageRef);
    let nextImages = state.images;
    const pullNotes: string[] = [];
    if (!nextImages.some((i) => i.repository === repository && i.tag === tag)) {
      pullNotes.push(`Unable to find image '${imageRef}' locally`, `${tag}: Pulling from library/${repository}`);
      nextImages = [
        ...nextImages,
        { id: `sha256:${makeShortId(imageRef)}`, repository, tag, size: '64.0MB' },
      ];
    }

    let nextVolumes = state.volumes;
    for (const v of volumes) {
      const volSource = v.split(':')[0];
      if (volSource && !volSource.startsWith('.') && !volSource.startsWith('/')) {
        if (!nextVolumes.some((vol) => vol.name === volSource)) {
          nextVolumes = [
            ...nextVolumes,
            {
              name: volSource,
              driver: 'local',
              mountpoint: `/var/lib/docker/volumes/${volSource}/_data`,
            },
          ];
        }
      }
    }

    const autoName = name || `${repository.replace(/[^a-z0-9]/gi, '')}-${state.containers.length + 1}`;
    const fullId = makeShortId(autoName + Date.now()) + '91e2a0f4b8c3d712a9';
    const cmd = cmdTokens.length > 0 ? cmdTokens.join(' ') : 'entrypoint';

    const created: SimContainer = {
      id: fullId,
      name: autoName,
      image: `${repository}:${tag}`,
      status: 'Up 1 second',
      ports,
      network,
      volumes,
      env,
      cmd,
      logs: [
        `[${autoName}] Container initialized from ${repository}:${tag} on network=${network}`,
        ports.length > 0
          ? `[${autoName}] Listening & mapped (${ports.join(', ')})`
          : `[${autoName}] Ready inside internal ${network} network`,
      ],
    };

    return {
      nextState: {
        ...state,
        images: nextImages,
        volumes: nextVolumes,
        containers: [created, ...state.containers],
        commandHistory: nextHistory,
      },
      output: [
        ...pullNotes,
        detached ? fullId : `[attached stdout] ${created.logs.join('\n')}`,
      ].join('\n'),
    };
  }

  // docker ps
  if (sub === 'ps') {
    const showAll = args.includes('-a') || args.includes('--all') || args.includes('-aq');
    const quiet = args.includes('-q') || args.includes('--quiet') || args.includes('-aq');
    const filterIdx = args.findIndex((a) => a === '--filter' || a === '-f');
    const filterVal = filterIdx !== -1 ? args[filterIdx + 1] ?? '' : '';
    let list = showAll
      ? state.containers
      : state.containers.filter((c) => c.status.startsWith('Up'));
    if (filterVal.startsWith('status=exited')) {
      list = state.containers.filter((c) => !c.status.startsWith('Up'));
    } else if (filterVal.startsWith('ancestor=')) {
      const anc = filterVal.slice('ancestor='.length);
      list = list.filter((c) => c.image.includes(anc));
    }
    if (quiet) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: list.map((c) => c.id.slice(0, 12)).join('\n'),
      };
    }
    const header = 'CONTAINER ID   IMAGE              STATUS         PORTS                   NAMES';
    if (list.length === 0) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: header,
      };
    }
    const rows = list.map(
      (c) =>
        `${c.id.slice(0, 12).padEnd(15)}${c.image.padEnd(19)}${c.status.padEnd(15)}${(c.ports[0] ?? '-').padEnd(24)}${c.name}`
    );
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: [header, ...rows].join('\n'),
    };
  }

  // docker stop
  if (sub === 'stop') {
    const target = args[0];
    const found = target ? findContainer(state, target) : undefined;
    if (!found) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `Error response from daemon: No such container: ${target ?? ''}`,
        isError: true,
      };
    }
    return {
      nextState: {
        ...state,
        containers: state.containers.map((c) =>
          c.id === found.id ? { ...c, status: 'Exited (0)' } : c
        ),
        commandHistory: nextHistory,
      },
      output: found.name,
    };
  }

  // docker rm
  if (sub === 'rm') {
    const force = args.includes('-f') || args.includes('--force');
    const target = args.find((a) => !a.startsWith('-'));
    const found = target ? findContainer(state, target) : undefined;
    if (!found) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `Error response from daemon: No such container: ${target ?? ''}`,
        isError: true,
      };
    }
    if (found.status.startsWith('Up') && !force) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `Error response from daemon: cannot remove running container "${found.name}". Stop it first or pass -f.`,
        isError: true,
      };
    }
    return {
      nextState: {
        ...state,
        containers: state.containers.filter((c) => c.id !== found.id),
        commandHistory: nextHistory,
      },
      output: found.name,
    };
  }

  // docker logs
  if (sub === 'logs') {
    let target = '';
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if ((a === '--tail' || a === '-n' || a === '--since' || a === '--until') && args[i + 1]) {
        i += 1;
      } else if (!a.startsWith('-')) {
        target = a;
        break;
      }
    }
    const found = target ? findContainer(state, target) : undefined;
    if (!found) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `Error response from daemon: No such container: ${target ?? ''}`,
        isError: true,
      };
    }
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: found.logs.join('\n'),
    };
  }

  // docker exec
  if (sub === 'exec') {
    const cleanArgs = args.filter((a) => a !== '-i' && a !== '-t' && a !== '-it');
    const target = cleanArgs[0];
    const cmd = cleanArgs.slice(1).join(' ');
    const found = target ? findContainer(state, target) : undefined;
    if (!found) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `Error response from daemon: No such container: ${target ?? ''}`,
        isError: true,
      };
    }
    if (!found.status.startsWith('Up')) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `Error response from daemon: container ${found.name} is not running`,
        isError: true,
      };
    }
    const simulatedOut =
      cmd.includes('env')
        ? Object.entries({ NODE_ENV: 'production', ...found.env })
            .map(([k, v]) => `${k}=${v}`)
            .join('\n')
        : cmd.includes('id')
        ? 'uid=10001(appuser) gid=10001(appgroup)'
        : cmd.includes('ping')
        ? `PING ${cmd.split(' ').pop()} (172.18.0.3): 56 data bytes\n64 bytes from 172.18.0.3: seq=0 ttl=64 time=0.08 ms`
        : `[exec inside ${found.name}] Executed: ${cmd || 'sh'}`;
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: simulatedOut,
    };
  }

  // docker network
  if (sub === 'network') {
    const action = args[0] ?? 'ls';
    if (action === 'ls') {
      const header = 'NETWORK ID     NAME          DRIVER    SUBNET';
      const rows = state.networks.map(
        (n) => `${makeShortId(n.name).padEnd(15)}${n.name.padEnd(14)}${n.driver.padEnd(10)}${n.subnet}`
      );
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: [header, ...rows].join('\n'),
      };
    }
    if (action === 'create') {
      const internal = args.includes('--internal');
      const netName = args.slice(1).find((a) => !a.startsWith('-'));
      if (!netName) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: 'Usage: docker network create [--internal] NAME', isError: true };
      }
      if (state.networks.some((n) => n.name === netName)) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: `network with name ${netName} already exists`, isError: true };
      }
      const nextNet: SimNetwork = {
        name: netName,
        driver: 'bridge',
        subnet: `172.${18 + state.networks.length}.0.0/16`,
        internal,
      };
      return {
        nextState: {
          ...state,
          networks: [...state.networks, nextNet],
          commandHistory: nextHistory,
        },
        output: makeShortId(netName + 'net') + 'e7c3f219a0',
      };
    }
    if (action === 'inspect') {
      const netName = args[1];
      const found = state.networks.find((n) => n.name === netName);
      if (!found) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: `No such network: ${netName ?? ''}`, isError: true };
      }
      const attached = state.containers.filter((c) => c.network === found.name).map((c) => c.name);
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: JSON.stringify([{ Name: found.name, Driver: found.driver, Internal: found.internal, Subnet: found.subnet, Containers: attached }], null, 2),
      };
    }
    if (action === 'rm') {
      const netName = args[1];
      if (!netName || ['bridge', 'host', 'none'].includes(netName)) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: `Cannot remove default network ${netName ?? ''}`, isError: true };
      }
      return {
        nextState: {
          ...state,
          networks: state.networks.filter((n) => n.name !== netName),
          commandHistory: nextHistory,
        },
        output: netName,
      };
    }
  }

  // docker volume
  if (sub === 'volume') {
    const action = args[0] ?? 'ls';
    if (action === 'ls') {
      const header = 'DRIVER    VOLUME NAME';
      const rows = state.volumes.map((v) => `${v.driver.padEnd(10)}${v.name}`);
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: [header, ...rows].join('\n'),
      };
    }
    if (action === 'create') {
      const volName = args[1];
      if (!volName) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: 'Usage: docker volume create NAME', isError: true };
      }
      if (state.volumes.some((v) => v.name === volName)) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: volName };
      }
      return {
        nextState: {
          ...state,
          volumes: [
            ...state.volumes,
            { name: volName, driver: 'local', mountpoint: `/var/lib/docker/volumes/${volName}/_data` },
          ],
          commandHistory: nextHistory,
        },
        output: volName,
      };
    }
    if (action === 'inspect') {
      const volName = args[1];
      const found = state.volumes.find((v) => v.name === volName);
      if (!found) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: `No such volume: ${volName ?? ''}`, isError: true };
      }
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: JSON.stringify([found], null, 2),
      };
    }
    if (action === 'rm') {
      const volName = args[1];
      return {
        nextState: {
          ...state,
          volumes: state.volumes.filter((v) => v.name !== volName),
          commandHistory: nextHistory,
        },
        output: volName ?? '',
      };
    }
  }

  // docker compose
  if (sub === 'compose') {
    const cleanArgs = args.filter((a, idx) => a !== '-f' && args[idx - 1] !== '-f');
    const action = cleanArgs[0] ?? 'ps';
    if (action === 'up') {
      const nextNets = state.networks.some((n) => n.name === 'compose_default')
        ? state.networks
        : [...state.networks, { name: 'compose_default', driver: 'bridge' as const, subnet: '172.22.0.0/16', internal: false }];
      const nextVols = state.volumes.some((v) => v.name === 'pgdata')
        ? state.volumes
        : [...state.volumes, { name: 'pgdata', driver: 'local' as const, mountpoint: '/var/lib/docker/volumes/pgdata/_data' }];
      const composeContainers: SimContainer[] = [
        {
          id: makeShortId('compose-db') + '81ab001',
          name: 'app-db-1',
          image: 'postgres:16-alpine',
          status: 'Up 1 second',
          ports: [],
          network: 'compose_default',
          volumes: ['pgdata:/var/lib/postgresql/data'],
          env: {},
          cmd: 'postgres',
          logs: ['database system is ready to accept connections'],
        },
        {
          id: makeShortId('compose-api') + '81ab002',
          name: 'app-api-1',
          image: 'myorg/api:prod',
          status: 'Up 1 second',
          ports: ['0.0.0.0:3000->3000/tcp'],
          network: 'compose_default',
          volumes: [],
          env: { NODE_ENV: 'production' },
          cmd: 'node dist/server.js',
          logs: ['API healthy and connected to db:5432'],
        },
      ];
      return {
        nextState: {
          ...state,
          networks: nextNets,
          volumes: nextVols,
          containers: [
            ...composeContainers,
            ...state.containers.filter((c) => !c.name.startsWith('app-')),
          ],
          commandHistory: nextHistory,
        },
        output: [
          '[+] Running 4/4',
          ' ✔ Network compose_default  Created',
          ' ✔ Volume "pgdata"          Created',
          ' ✔ Container app-db-1       Healthy',
          ' ✔ Container app-api-1      Started',
        ].join('\n'),
      };
    }
    if (action === 'down') {
      return {
        nextState: {
          ...state,
          containers: state.containers.filter((c) => !c.name.startsWith('app-')),
          networks: state.networks.filter((n) => n.name !== 'compose_default'),
          commandHistory: nextHistory,
        },
        output: '[+] Running 3/3\n ✔ Container app-api-1  Removed\n ✔ Container app-db-1   Removed\n ✔ Network compose_default  Removed',
      };
    }
    if (action === 'pull') {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: '[+] Pulling 2/2\n ✔ db Pulled\n ✔ api Pulled',
      };
    }
    return executeSimulatedDockerCommand(state, 'docker ps');
  }

  // docker inspect / top / stats / port / diff / start / restart / pause / unpause / kill / update / wait
  if (sub === 'inspect') {
    const target = [...args].reverse().find((a) => !a.startsWith('-') && !a.includes('{{'));
    const foundC = target ? findContainer(state, target) : undefined;
    if (foundC) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: JSON.stringify(
          [{ Id: foundC.id, Name: `/${foundC.name}`, Image: foundC.image, State: { Status: foundC.status.startsWith('Up') ? 'running' : 'exited', ExitCode: 0, OOMKilled: false }, NetworkSettings: { Networks: { [foundC.network]: { IPAddress: '172.18.0.2' } } }, Mounts: foundC.volumes }],
          null,
          2,
        ),
      };
    }
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: JSON.stringify([{ Id: 'sha256:a1b2c3d4e501', Architecture: 'amd64', Os: 'linux', Target: target ?? 'default' }], null, 2),
    };
  }

  if (sub === 'stats') {
    const rows = state.containers.map(
      (c) => `${c.id.slice(0, 12)}   ${c.name.padEnd(14)} 0.14%   24.6MiB / 512MiB   4.80%   6`,
    );
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: ['CONTAINER ID   NAME           CPU %   MEM USAGE / LIMIT    MEM %   PIDS', ...rows].join('\n'),
    };
  }

  if (sub === 'top') {
    const target = args.find((a) => !a.startsWith('-')) ?? 'container';
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: `UID   PID    PPID   CMD (${target})\nroot  19241  19220  sh /entrypoint.sh`,
    };
  }

  if (sub === 'diff') {
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: 'C /app\nA /app/session.lock\nC /tmp',
    };
  }

  if (sub === 'port') {
    const target = args[0] ?? '';
    const found = findContainer(state, target);
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: found && found.ports.length ? found.ports.join('\n') : '80/tcp -> 0.0.0.0:8080',
    };
  }

  if (sub === 'start' || sub === 'restart' || sub === 'unpause') {
    const target = args.find((a) => !a.startsWith('-')) ?? '';
    const found = target ? findContainer(state, target) : undefined;
    if (!found) {
      return { nextState: { ...state, commandHistory: nextHistory }, output: `No such container: ${target}`, isError: true };
    }
    return {
      nextState: {
        ...state,
        containers: state.containers.map((c) => (c.id === found.id ? { ...c, status: 'Up 1 second' } : c)),
        commandHistory: nextHistory,
      },
      output: found.name,
    };
  }

  if (sub === 'pause' || sub === 'kill' || sub === 'update' || sub === 'wait' || sub === 'cp' || sub === 'attach' || sub === 'commit') {
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: sub === 'wait' ? '0' : `[simulated] docker ${sub} completed cleanly.`,
    };
  }

  if (sub === 'tag' || sub === 'push' || sub === 'login' || sub === 'logout' || sub === 'search' || sub === 'manifest' || sub === 'rmi' || sub === 'save' || sub === 'load' || sub === 'export') {
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: `[simulated] docker ${sub} ${args.join(' ')} succeeded.`,
    };
  }

  if (sub === 'image' || sub === 'container') {
    const action = args[0] ?? 'ls';
    if (action === 'ls') {
      return executeSimulatedDockerCommand(state, sub === 'image' ? 'docker images' : 'docker ps');
    }
    if (action === 'prune') {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: 'Total reclaimed space: 318.4MB (simulated)',
      };
    }
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: `[simulated] docker ${sub} ${action} completed.`,
    };
  }

  if (sub === 'system' || sub === 'builder' || sub === 'buildx' || sub === 'context' || sub === 'events' || sub === 'version' || sub === 'info' || sub === 'debug' || sub === 'scout') {
    if (sub === 'system' && args[0] === 'df') {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `TYPE            TOTAL     ACTIVE    SIZE\nImages          ${state.images.length}         ${state.containers.length}         234MB\nLocal Volumes   ${state.volumes.length}         ${state.volumes.length}         42MB`,
      };
    }
    if (sub === 'system' && args[0] === 'prune') {
      const kept = state.containers.filter((c) => c.status.startsWith('Up'));
      return {
        nextState: { ...state, containers: kept, commandHistory: nextHistory },
        output: 'Total reclaimed space: 1.12GB (simulated)',
      };
    }
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: `[simulated] docker ${sub} ${args.join(' ')} OK`,
    };
  }

  return {
    nextState: { ...state, commandHistory: nextHistory },
    output: `Simulated CLI does not recognize "docker ${sub}". Type "help" for supported subcommands.`,
    isError: true,
  };
}
