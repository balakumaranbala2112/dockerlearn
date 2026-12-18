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
  status: 'Up 1 second' | 'Up 1 minute' | 'Created' | 'Exited (0)';
  ports: string[]; // e.g. ['8080->80/tcp']
  network: string;
  volumes: string[]; // e.g. ['pg_data:/var/lib/postgresql/data']
  env: Record<string, string>;
  logs: string[];
  cmd: string;
  autoRemove?: boolean;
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

function splitShellSequence(raw: string): Array<{ cmd: string; op: '&&' | ';' | null }> {
  const parts: Array<{ cmd: string; op: '&&' | ';' | null }> = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let subDepth = 0;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote) {
      if (ch === quote) quote = null;
      current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '$' && raw[i + 1] === '(') {
      subDepth += 1;
      current += '$(';
      i += 1;
      continue;
    }
    if (ch === ')' && subDepth > 0) {
      subDepth -= 1;
      current += ch;
      continue;
    }
    if (subDepth === 0) {
      if (ch === '&' && raw[i + 1] === '&') {
        if (current.trim()) parts.push({ cmd: current.trim(), op: '&&' });
        current = '';
        i += 1;
        continue;
      }
      if (ch === ';') {
        if (current.trim()) parts.push({ cmd: current.trim(), op: ';' });
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) {
    parts.push({ cmd: current.trim(), op: null });
  }
  return parts;
}

function expandSubshells(state: SimState, raw: string): string {
  return raw.replace(/\$\((docker\s+[^)]+)\)/gi, (_full, inner: string) => {
    const res = executeSingleCommand(state, inner.trim(), false);
    if (res.isError || !res.output.trim()) return '';
    return res.output.trim().split(/\s+/).join(' ');
  });
}

function parseImageRef(ref: string): { repository: string; tag: string } {
  const cleanRef = ref.includes('@sha256:') ? ref : ref;
  if (cleanRef.includes('@')) {
    const [repo, digest] = cleanRef.split('@');
    return { repository: repo, tag: digest.slice(0, 14) };
  }
  const lastColon = cleanRef.lastIndexOf(':');
  const lastSlash = cleanRef.lastIndexOf('/');
  if (lastColon > lastSlash) {
    return { repository: cleanRef.slice(0, lastColon), tag: cleanRef.slice(lastColon + 1) || 'latest' };
  }
  return { repository: cleanRef, tag: 'latest' };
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

  const segments = splitShellSequence(trimmed);
  if (segments.length > 1) {
    let curState = state;
    const outputs: string[] = [];
    for (const seg of segments) {
      const res = executeSingleCommand(curState, seg.cmd, true);
      curState = res.nextState;
      if (res.clearTerminal) {
        return { ...res, nextState: { ...curState, commandHistory: [...state.commandHistory, trimmed] } };
      }
      if (res.output) outputs.push(res.output);
      if (res.isError && seg.op === '&&') {
        return {
          nextState: { ...curState, commandHistory: [...state.commandHistory, trimmed] },
          output: outputs.join('\n'),
          isError: true,
        };
      }
    }
    return {
      nextState: { ...curState, commandHistory: [...state.commandHistory, trimmed] },
      output: outputs.join('\n'),
    };
  }

  return executeSingleCommand(state, trimmed, true);
}

function executeSingleCommand(
  state: SimState,
  rawCmd: string,
  recordHistory: boolean
): SimCommandResult {
  let trimmed = rawCmd.trim();
  const nextHistory = recordHistory ? [...state.commandHistory, trimmed] : state.commandHistory;

  // Handle common piped patterns like `echo "$TOKEN" | docker login ...`
  const pipeDockerLogin = /^echo\s+.+?\s*\|\s*(docker\s+login\b.*)$/i.exec(trimmed);
  if (pipeDockerLogin) {
    trimmed = pipeDockerLogin[1].trim();
  }

  // Strip harmless inspection tails after `docker ... | head ...` or `docker ... | grep ...`
  if (/^docker\s+/i.test(trimmed) && /\s*\|\s*(?:head|tail|grep|jq|sort|wc)\b/.test(trimmed)) {
    trimmed = trimmed.split(/\s*\|\s*(?:head|tail|grep|jq|sort|wc)\b/)[0].trim();
  }

  // Expand inline subshells such as $(docker ps -q)
  if (trimmed.includes('$(')) {
    trimmed = expandSubshells(state, trimmed).trim();
  }

  const tokens = tokenizeCommand(trimmed);
  if (tokens.length === 0) {
    return { nextState: state, output: '' };
  }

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
        '  docker pull [--platform os/arch] <image[:tag]>',
        '  docker images | docker image ls',
        '  docker build -t <name:tag> .',
        '  docker create | run [-d] [--name <n>] [-p host:cont] [-v vol:path] [--network net] [-e K=V] <image>',
        '  docker ps [-a] [-q]',
        '  docker logs [-f] [-t] [--tail N] [--since 15m] <container>',
        '  docker exec [-it] [-u uid] [-w dir] <container> <cmd>',
        '  docker start | stop [-t sec] | restart | rm [-f] <container>',
        '  docker network ls | create <name> | connect | disconnect | inspect | rm | prune',
        '  docker volume ls | create <name> | inspect | rm | prune',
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

  // Strip global docker CLI flags (e.g. --context prod-ec2, -H tcp://..., --debug)
  let idx = 1;
  const GLOBAL_VALUE_FLAGS = new Set(['--context', '-c', '--host', '-H', '--config', '--log-level', '-l', '--tlscacert', '--tlscert', '--tlskey']);
  while (idx < tokens.length && tokens[idx].startsWith('-')) {
    const flag = tokens[idx];
    if (flag.includes('=')) {
      idx += 1;
    } else if (GLOBAL_VALUE_FLAGS.has(flag) && idx + 1 < tokens.length) {
      idx += 2;
    } else {
      idx += 1;
    }
  }

  const sub = tokens[idx];
  const args = tokens.slice(idx + 1);

  if (!sub || sub === '--help' || sub === 'help') {
    return executeSingleCommand(state, 'help', recordHistory);
  }

  // docker pull
  if (sub === 'pull') {
    let ref = '';
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if ((a === '--platform' || a === '--disable-content-trust') && !a.includes('=') && args[i + 1] && a === '--platform') {
        i += 1;
      } else if (!a.startsWith('-')) {
        ref = a;
        break;
      }
    }
    if (!ref) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: 'Usage: docker pull [OPTIONS] NAME[:TAG|@DIGEST]',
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

  // docker create / run
  if (sub === 'run' || sub === 'create') {
    const isCreateOnly = sub === 'create';
    let detached = isCreateOnly;
    let autoRemove = false;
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
      '--network-alias', '--hostname', '-h', '--ip', '--dns', '--ulimit',
      '--device', '--gpus', '--health-cmd', '--health-interval', '--health-timeout',
      '--health-retries', '--stop-signal', '--stop-timeout', '--shm-size', '--cidfile',
    ]);

    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if (!imageRef) {
        if (a === '-d' || a === '--detach') {
          detached = true;
        } else if (a === '--rm') {
          autoRemove = true;
        } else if (a === '-it' || a === '-ti' || a === '-i' || a === '-t' || a === '--read-only' || a === '--init') {
          // acknowledged flag
        } else if (/^-[a-zA-Z]{2,}$/.test(a)) {
          if (a.includes('d')) detached = true;
        } else if (a === '-P' || a === '--publish-all') {
          ports.push('0.0.0.0:32768->80/tcp');
        } else if (a === '--name' && args[i + 1]) {
          name = args[++i];
        } else if (a.startsWith('--name=')) {
          name = a.slice('--name='.length);
        } else if ((a === '-p' || a === '--publish') && args[i + 1]) {
          const mapping = args[++i];
          const parts = mapping.split(':');
          const hostP = parts.length === 3 ? `${parts[0]}:${parts[1]}` : parts[0];
          const contP = parts.length === 3 ? parts[2] : parts[1];
          ports.push(contP ? `${hostP.includes('.') ? '' : '0.0.0.0:'}${hostP}->${contP}/tcp` : `${hostP}/tcp`);
        } else if ((a === '-v' || a === '--volume') && args[i + 1]) {
          volumes.push(args[++i]);
        } else if ((a === '--mount' || a.startsWith('--mount=')) && (a.includes('=') || args[i + 1])) {
          const mountSpec = a.includes('=') ? a.slice('--mount='.length) : args[++i];
          const srcMatch = /(?:source|src)=([^,]+)/.exec(mountSpec);
          const dstMatch = /(?:target|dst|destination)=([^,]+)/.exec(mountSpec);
          if (srcMatch && dstMatch) volumes.push(`${srcMatch[1]}:${dstMatch[1]}`);
        } else if (a === '--network' && args[i + 1]) {
          network = args[++i];
        } else if (a.startsWith('--network=')) {
          network = a.slice('--network='.length);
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
        output: `docker ${sub} requires an image name, e.g. docker ${sub} -p 8080:80 nginx:alpine`,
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
      if (volSource && !volSource.startsWith('.') && !volSource.startsWith('/') && !volSource.startsWith('$')) {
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
      status: isCreateOnly ? 'Created' : 'Up 1 second',
      ports,
      network,
      volumes,
      env,
      cmd,
      autoRemove,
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
    const targets: string[] = [];
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if ((a === '-t' || a === '--time' || a === '-s' || a === '--signal') && !a.includes('=') && args[i + 1]) {
        i += 1;
      } else if (!a.startsWith('-')) {
        targets.push(a);
      }
    }
    if (targets.length === 0) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: 'docker stop requires at least 1 container name or ID.',
        isError: true,
      };
    }
    let containers = state.containers;
    const stoppedNames: string[] = [];
    for (const target of targets) {
      const found = findContainer(state, target);
      if (!found) {
        return {
          nextState: { ...state, commandHistory: nextHistory },
          output: `Error response from daemon: No such container: ${target}`,
          isError: true,
        };
      }
      if (found.autoRemove) {
        containers = containers.filter((c) => c.id !== found.id);
      } else {
        containers = containers.map((c) => (c.id === found.id ? { ...c, status: 'Exited (0)' } : c));
      }
      stoppedNames.push(found.name);
    }
    return {
      nextState: {
        ...state,
        containers,
        commandHistory: nextHistory,
      },
      output: stoppedNames.join('\n'),
    };
  }

  // docker rm
  if (sub === 'rm') {
    const force = args.includes('-f') || args.includes('--force') || args.includes('-fv') || args.includes('-vf');
    const targets = args.filter((a) => !a.startsWith('-'));
    if (targets.length === 0) {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: 'docker rm requires at least 1 container name or ID.',
        isError: true,
      };
    }
    let containers = state.containers;
    const removedNames: string[] = [];
    for (const target of targets) {
      const found = findContainer(state, target);
      if (!found) {
        return {
          nextState: { ...state, commandHistory: nextHistory },
          output: `Error response from daemon: No such container: ${target}`,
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
      containers = containers.filter((c) => c.id !== found.id);
      removedNames.push(found.name);
    }
    return {
      nextState: {
        ...state,
        containers,
        commandHistory: nextHistory,
      },
      output: removedNames.join('\n'),
    };
  }

  // docker logs
  if (sub === 'logs') {
    let target = '';
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if ((a === '--tail' || a === '-n' || a === '--since' || a === '--until') && !a.includes('=') && args[i + 1]) {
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
    const EXEC_VALUE_FLAGS = new Set(['-u', '--user', '-w', '--workdir', '-e', '--env', '--env-file', '--detach-keys']);
    let target = '';
    const cmdParts: string[] = [];
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i];
      if (!target) {
        if (EXEC_VALUE_FLAGS.has(a) && !a.includes('=') && args[i + 1]) {
          i += 1;
        } else if (a.startsWith('-')) {
          // -d, -i, -t, -it, --privileged, or inline --flag=val
        } else {
          target = a;
        }
      } else {
        cmdParts.push(a);
      }
    }
    const cmd = cmdParts.join(' ');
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
    const subArgs = args.slice(1);
    if (action === 'ls') {
      const quiet = subArgs.includes('-q') || subArgs.includes('--quiet');
      if (quiet) {
        return {
          nextState: { ...state, commandHistory: nextHistory },
          output: state.networks.map((n) => makeShortId(n.name)).join('\n'),
        };
      }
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
      const internal = subArgs.includes('--internal');
      let driver: 'bridge' | 'host' | 'none' = 'bridge';
      let subnet = `172.${18 + state.networks.length}.0.0/16`;
      let netName = '';
      const NET_VALUE_FLAGS = new Set(['-d', '--driver', '--subnet', '--gateway', '--ip-range', '-o', '--opt', '--label', '--scope']);
      for (let i = 0; i < subArgs.length; i += 1) {
        const a = subArgs[i];
        if ((a === '-d' || a === '--driver') && subArgs[i + 1]) {
          const d = subArgs[++i];
          if (d === 'host' || d === 'none' || d === 'bridge') driver = d;
        } else if (a === '--subnet' && subArgs[i + 1]) {
          subnet = subArgs[++i];
        } else if (NET_VALUE_FLAGS.has(a) && !a.includes('=') && subArgs[i + 1]) {
          i += 1;
        } else if (!a.startsWith('-')) {
          netName = a;
        }
      }
      if (!netName) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: 'Usage: docker network create [--internal] [-d DRIVER] [--subnet CIDR] NAME', isError: true };
      }
      if (state.networks.some((n) => n.name === netName)) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: `network with name ${netName} already exists`, isError: true };
      }
      const nextNet: SimNetwork = {
        name: netName,
        driver,
        subnet,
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
    if (action === 'connect' || action === 'disconnect') {
      const pos: string[] = [];
      for (let i = 0; i < subArgs.length; i += 1) {
        const a = subArgs[i];
        if ((a === '--ip' || a === '--ip6' || a === '--alias' || a === '--link' || a === '--driver-opt') && !a.includes('=') && subArgs[i + 1]) {
          i += 1;
        } else if (!a.startsWith('-')) {
          pos.push(a);
        }
      }
      const [netName, containerTarget] = pos;
      const foundNet = state.networks.find((n) => n.name === netName);
      const foundCont = containerTarget ? findContainer(state, containerTarget) : undefined;
      if (!foundNet) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: `Error response from daemon: network ${netName ?? ''} not found`, isError: true };
      }
      if (!foundCont) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: `Error response from daemon: No such container: ${containerTarget ?? ''}`, isError: true };
      }
      const nextContainers = state.containers.map((c) => {
        if (c.id !== foundCont.id) return c;
        const nets = c.network.split(',').map((s) => s.trim()).filter(Boolean);
        if (action === 'connect') {
          if (!nets.includes(netName)) nets.push(netName);
        } else {
          const remaining = nets.filter((n) => n !== netName);
          return { ...c, network: remaining[0] ?? 'none' };
        }
        return { ...c, network: nets.join(', ') };
      });
      return {
        nextState: { ...state, containers: nextContainers, commandHistory: nextHistory },
        output: `[network ${action}] ${foundCont.name} <-> ${netName}`,
      };
    }
    if (action === 'inspect') {
      const netName = subArgs.find((a) => !a.startsWith('-'));
      const found = state.networks.find((n) => n.name === netName);
      if (!found) {
        return { nextState: { ...state, commandHistory: nextHistory }, output: `No such network: ${netName ?? ''}`, isError: true };
      }
      const attached = state.containers.filter((c) => c.network.split(',').map((s) => s.trim()).includes(found.name)).map((c) => c.name);
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: JSON.stringify([{ Name: found.name, Driver: found.driver, Internal: found.internal, Subnet: found.subnet, Containers: attached }], null, 2),
      };
    }
    if (action === 'rm') {
      const netName = subArgs.find((a) => !a.startsWith('-'));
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
    if (action === 'prune') {
      const usedNets = new Set(state.containers.flatMap((c) => c.network.split(',').map((s) => s.trim())));
      const kept = state.networks.filter((n) => ['bridge', 'host', 'none'].includes(n.name) || usedNets.has(n.name));
      const deleted = state.networks.filter((n) => !kept.some((k) => k.name === n.name)).map((n) => n.name);
      return {
        nextState: { ...state, networks: kept, commandHistory: nextHistory },
        output: deleted.length > 0 ? `Deleted Networks:\n${deleted.join('\n')}` : 'Deleted Networks:\n(none)',
      };
    }
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: `Unknown docker network subcommand "${action}". Try ls, create, connect, disconnect, inspect, rm, prune.`,
      isError: true,
    };
  }

  // docker volume
  if (sub === 'volume') {
    const action = args[0] ?? 'ls';
    const subArgs = args.slice(1);
    if (action === 'ls') {
      const header = 'DRIVER    VOLUME NAME';
      const rows = state.volumes.map((v) => `${v.driver.padEnd(10)}${v.name}`);
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: [header, ...rows].join('\n'),
      };
    }
    if (action === 'create') {
      let volName = '';
      for (let i = 0; i < subArgs.length; i += 1) {
        const a = subArgs[i];
        if ((a === '-d' || a === '--driver' || a === '-o' || a === '--opt' || a === '--label') && !a.includes('=') && subArgs[i + 1]) {
          i += 1;
        } else if (!a.startsWith('-')) {
          volName = a;
        }
      }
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
      const volName = subArgs.find((a) => !a.startsWith('-'));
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
      const volName = subArgs.find((a) => !a.startsWith('-'));
      return {
        nextState: {
          ...state,
          volumes: state.volumes.filter((v) => v.name !== volName),
          commandHistory: nextHistory,
        },
        output: volName ?? '',
      };
    }
    if (action === 'prune') {
      const inUse = new Set(state.containers.flatMap((c) => c.volumes.map((v) => v.split(':')[0])));
      const kept = state.volumes.filter((v) => inUse.has(v.name));
      const removed = state.volumes.filter((v) => !inUse.has(v.name)).map((v) => v.name);
      return {
        nextState: { ...state, volumes: kept, commandHistory: nextHistory },
        output: `Deleted Volumes:\n${removed.length ? removed.join('\n') : '(none)'}\nTotal reclaimed space: ${removed.length * 14}MB`,
      };
    }
    return {
      nextState: { ...state, commandHistory: nextHistory },
      output: `Unknown docker volume subcommand "${action}". Try ls, create, inspect, rm, prune.`,
      isError: true,
    };
  }

  // docker compose
  if (sub === 'compose') {
    const cleanArgs = args.filter((a, idx) => a !== '-f' && args[idx - 1] !== '-f');
    const action = cleanArgs[0] ?? 'ps';
    const actArgs = cleanArgs.slice(1);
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
      const dropVolumes = actArgs.includes('-v') || actArgs.includes('--volumes');
      return {
        nextState: {
          ...state,
          containers: state.containers.filter((c) => !c.name.startsWith('app-')),
          networks: state.networks.filter((n) => n.name !== 'compose_default'),
          volumes: dropVolumes ? state.volumes.filter((v) => v.name !== 'pgdata') : state.volumes,
          commandHistory: nextHistory,
        },
        output: dropVolumes
          ? '[+] Running 4/4\n ✔ Container app-api-1  Removed\n ✔ Container app-db-1   Removed\n ✔ Volume pgdata        Removed\n ✔ Network compose_default  Removed'
          : '[+] Running 3/3\n ✔ Container app-api-1  Removed\n ✔ Container app-db-1   Removed\n ✔ Network compose_default  Removed',
      };
    }
    if (action === 'ps') {
      const showAll = actArgs.includes('-a') || actArgs.includes('--all');
      const composeList = state.containers.filter(
        (c) => c.name.startsWith('app-') && (showAll || c.status.startsWith('Up'))
      );
      const header = 'NAME        IMAGE                SERVICE   STATUS         PORTS';
      const rows = composeList.map((c) => {
        const svc = c.name.replace(/^app-/, '').replace(/-\d+$/, '');
        return `${c.name.padEnd(12)}${c.image.padEnd(21)}${svc.padEnd(10)}${c.status.padEnd(15)}${c.ports[0] ?? ''}`;
      });
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: [header, ...rows].join('\n'),
      };
    }
    if (action === 'logs') {
      const services = actArgs.filter((a) => !a.startsWith('-'));
      const matched = state.containers.filter(
        (c) =>
          c.name.startsWith('app-') &&
          (services.length === 0 || services.some((s) => c.name.includes(`-${s}-`) || c.name === s))
      );
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output:
          matched.length > 0
            ? matched.flatMap((c) => c.logs.map((l) => `${c.name}  | ${l}`)).join('\n')
            : 'No compose containers running. Run: docker compose up -d',
      };
    }
    if (action === 'exec' || action === 'run') {
      const svcName = actArgs.find((a) => !a.startsWith('-')) ?? 'api';
      const cmdRest = actArgs.slice(actArgs.indexOf(svcName) + 1).join(' ');
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: `[compose ${action} on service "${svcName}"] Executed: ${cmdRest || 'sh'}`,
      };
    }
    if (action === 'build' || action === 'pull' || action === 'restart' || action === 'watch' || action === 'config') {
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output:
          action === 'config'
            ? 'services:\n  db:\n    image: postgres:16-alpine\n  api:\n    image: myorg/api:prod\nnetworks:\n  compose_default:\nvolumes:\n  pgdata:'
            : `[+] docker compose ${action} ${actArgs.join(' ')} completed cleanly.`,
      };
    }
    return executeSingleCommand(state, 'docker ps', recordHistory);
  }

  // docker inspect / top / stats / port / diff / start / restart / pause / unpause / kill / update / wait
  if (sub === 'inspect') {
    const target = [...args].reverse().find((a) => !a.startsWith('-') && !a.includes('{{'));
    const foundC = target ? findContainer(state, target) : undefined;
    if (foundC) {
      const primaryNet = foundC.network.split(',')[0].trim();
      const netIdx = Math.max(0, state.networks.findIndex((n) => n.name === primaryNet));
      const sameNetIdx = state.containers
        .filter((c) => c.network.split(',')[0].trim() === primaryNet)
        .findIndex((c) => c.id === foundC.id);
      const computedIp =
        primaryNet === 'none'
          ? ''
          : primaryNet === 'host'
          ? '192.168.1.50'
          : `172.${17 + netIdx}.0.${2 + Math.max(0, sameNetIdx)}`;
      return {
        nextState: { ...state, commandHistory: nextHistory },
        output: JSON.stringify(
          [{ Id: foundC.id, Name: `/${foundC.name}`, Image: foundC.image, State: { Status: foundC.status.startsWith('Up') ? 'running' : foundC.status.toLowerCase(), ExitCode: 0, OOMKilled: false }, NetworkSettings: { Networks: { [primaryNet]: { IPAddress: computedIp } } }, Mounts: foundC.volumes }],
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
