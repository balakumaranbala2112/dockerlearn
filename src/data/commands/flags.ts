export interface FlagTooltipDefinition {
  flag: string;
  title: string;
  explanation: string;
  contextHint?: string;
}

/**
 * Shared verified Docker CLI flag dictionary used across:
 * 1) Command Reference flag explanations
 * 2) Hover/focus tooltips inside lesson `docker ...` code blocks & terminal blocks
 * Verified against https://docs.docker.com/reference/cli/docker/
 */
export const DOCKER_FLAG_DEFINITIONS: Record<string, FlagTooltipDefinition> = {
  '-d': {
    flag: '-d, --detach',
    title: 'Run in background (detached)',
    explanation: 'Runs the container or Compose stack in the background and prints its ID without tying up your terminal.',
  },
  '--detach': {
    flag: '-d, --detach',
    title: 'Run in background (detached)',
    explanation: 'Runs the container or Compose stack in the background and prints its ID without tying up your terminal.',
  },
  '-i': {
    flag: '-i, --interactive',
    title: 'Keep STDIN open',
    explanation: 'Keeps standard input open so you can send keyboard input even if not attached to a terminal.',
  },
  '--interactive': {
    flag: '-i, --interactive',
    title: 'Keep STDIN open',
    explanation: 'Keeps standard input open so you can send keyboard input to the container process.',
  },
  '-t': {
    flag: '-t',
    title: 'Allocate TTY or Name Tag',
    explanation: 'Allocates a pseudo-TTY in run/exec, adds timestamps in logs, or names repository:tag in docker build.',
  },
  '--tty': {
    flag: '-t, --tty',
    title: 'Allocate a pseudo-TTY',
    explanation: 'Connects a terminal driver so interactive prompts, colors, and shells render properly.',
  },
  '-it': {
    flag: '-it (-i + -t)',
    title: 'Interactive shell terminal',
    explanation: 'Combines --interactive (keep STDIN open) and --tty (pseudo-terminal) for shells like sh or bash.',
  },
  '-ti': {
    flag: '-ti (-t + -i)',
    title: 'Interactive shell terminal',
    explanation: 'Combines --tty and --interactive for interactive terminal sessions.',
  },
  '--rm': {
    flag: '--rm',
    title: 'Auto-remove container on exit',
    explanation: 'Deletes the container and its writable layer automatically as soon as PID 1 stops. Cannot be combined with --restart.',
  },
  '-p': {
    flag: '-p, --publish HOST:CONTAINER',
    title: 'Publish container port to host',
    explanation: 'Maps a host TCP/UDP port (left) to a container listening port (right), e.g. -p 8080:80.',
  },
  '--publish': {
    flag: '-p, --publish HOST:CONTAINER',
    title: 'Publish container port to host',
    explanation: 'Forwards traffic from a host port into a port inside the container network namespace.',
  },
  '-P': {
    flag: '-P, --publish-all',
    title: 'Publish all EXPOSEd ports',
    explanation: 'Maps every EXPOSEd container port to a random ephemeral high port on the host.',
  },
  '--publish-all': {
    flag: '-P, --publish-all',
    title: 'Publish all EXPOSEd ports',
    explanation: 'Publishes every port declared via EXPOSE in the Dockerfile to ephemeral host ports.',
  },
  '-v': {
    flag: '-v, --volume',
    title: 'Mount volume, bind mount, or verbose',
    explanation: 'Mounts host path or named volume SRC:DEST into a container (or removes volumes on compose down -v).',
  },
  '--volume': {
    flag: '-v, --volume SRC:DEST[:OPTS]',
    title: 'Mount volume or bind mount',
    explanation: 'Attaches persistent named storage or a host directory into a container path.',
  },
  '--volumes': {
    flag: '--volumes',
    title: 'Include volumes in operation',
    explanation: 'Deletes named/anonymous volumes in compose down or prunes anonymous volumes in system prune.',
  },
  '--mount': {
    flag: '--mount type=...,source=...,target=...',
    title: 'Explicit structured mount',
    explanation: 'Key-value mount syntax supporting volume, bind, and tmpfs mounts with explicit options and clearer errors.',
  },
  '-e': {
    flag: '-e, --env KEY=VALUE',
    title: 'Set environment variable',
    explanation: 'Passes a runtime environment variable (or forwards an existing shell variable by KEY alone) into the container.',
  },
  '--env': {
    flag: '-e, --env KEY=VALUE',
    title: 'Set environment variable',
    explanation: 'Sets an environment variable inside the container process.',
  },
  '--env-file': {
    flag: '--env-file PATH',
    title: 'Load variables from .env file',
    explanation: 'Reads KEY=VALUE pairs from a file on the host instead of leaking secrets directly into shell history.',
  },
  '--name': {
    flag: '--name NAME',
    title: 'Assign container or builder name',
    explanation: 'Sets a custom name (instead of a random two-word name) used for DNS resolution and CLI commands.',
  },
  '--network': {
    flag: '--network NAME',
    title: 'Attach to Docker network',
    explanation: 'Connects the container to a user-defined bridge, host, none, or custom network for DNS isolation.',
  },
  '--net': {
    flag: '--net / --network',
    title: 'Attach to Docker network',
    explanation: 'Legacy alias for --network that attaches the container to a named network.',
  },
  '--memory': {
    flag: '-m, --memory BYTES',
    title: 'Hard RAM limit (cgroups)',
    explanation: 'Caps maximum container RAM (e.g. 512m, 2g). Exceeding this triggers the Linux OOM killer (exit code 137).',
  },
  '-m': {
    flag: '-m, --memory (or commit message)',
    title: 'Memory limit or Commit message',
    explanation: 'Sets hard RAM limit in docker run/update (e.g. -m 512m) or commit message in docker commit.',
  },
  '--cpus': {
    flag: '--cpus DECIMAL',
    title: 'CPU quota cap',
    explanation: 'Limits CPU share across all cores (e.g. --cpus="1.5" grants up to 1.5 cores worth of CPU time).',
  },
  '--pids-limit': {
    flag: '--pids-limit N',
    title: 'Limit process / thread count',
    explanation: 'Caps total processes and threads inside the container to prevent fork-bomb exhaustion.',
  },
  '--restart': {
    flag: '--restart POLICY',
    title: 'Container restart policy',
    explanation: 'Controls daemon auto-restart on exit or daemon reboot: no, on-failure[:max], always, or unless-stopped.',
  },
  '--read-only': {
    flag: '--read-only',
    title: 'Mount container rootfs read-only',
    explanation: 'Locks the container writable layer read-only for hardening; pair with --tmpfs /tmp or volumes for writable paths.',
  },
  '-u': {
    flag: '-u, --user USER[:GROUP]',
    title: 'Override runtime user / UID',
    explanation: 'Runs the process as a specific non-root UID:GID instead of the default USER in the image.',
  },
  '--user': {
    flag: '-u, --user USER[:GROUP]',
    title: 'Override runtime user / UID',
    explanation: 'Sets the UID/username and optional GID/group for the container process.',
  },
  '-w': {
    flag: '-w, --workdir PATH',
    title: 'Override working directory',
    explanation: 'Sets the current working directory inside the container for the command.',
  },
  '--workdir': {
    flag: '-w, --workdir PATH',
    title: 'Override working directory',
    explanation: 'Overrides the Dockerfile WORKDIR for a single run or exec command.',
  },
  '--entrypoint': {
    flag: '--entrypoint BINARY',
    title: 'Override image ENTRYPOINT',
    explanation: 'Replaces the image default ENTRYPOINT executable (useful for debugging scratch or distroless images).',
  },
  '--init': {
    flag: '--init',
    title: 'Run lightweight init as PID 1',
    explanation: 'Injects tini as PID 1 to forward signals cleanly and reap orphaned zombie processes.',
  },
  '--cap-drop': {
    flag: '--cap-drop CAP|ALL',
    title: 'Drop Linux kernel capabilities',
    explanation: 'Removes privileges from the container (commonly --cap-drop=ALL for least-privilege hardening).',
  },
  '--cap-add': {
    flag: '--cap-add CAP',
    title: 'Grant specific Linux capability',
    explanation: 'Adds back only a specific kernel capability (e.g. NET_BIND_SERVICE) instead of full root.',
  },
  '--security-opt': {
    flag: '--security-opt OPTION',
    title: 'Configure LSM / seccomp policy',
    explanation: 'Applies kernel security options such as no-new-privileges:true or custom seccomp/AppArmor profiles.',
  },
  '--tmpfs': {
    flag: '--tmpfs PATH[:OPTS]',
    title: 'Mount ephemeral RAM filesystem',
    explanation: 'Creates an in-memory tmpfs mount inside the container that never touches host disk and vanishes on stop.',
  },
  '-a': {
    flag: '-a, --all',
    title: 'Show or act on all items',
    explanation: 'Includes stopped containers in docker ps, intermediate images/prune targets, or all tags on pull/push.',
  },
  '--all': {
    flag: '-a, --all',
    title: 'Include all stopped/unused resources',
    explanation: 'Expands scope from only active/dangling resources to every matching resource (or all tags).',
  },
  '-q': {
    flag: '-q, --quiet',
    title: 'Only print numeric/hex IDs',
    explanation: 'Suppresses headers and columns so IDs can be piped into docker rm, docker stop, or scripting.',
  },
  '--quiet': {
    flag: '-q, --quiet',
    title: 'Suppress verbose output / IDs only',
    explanation: 'Outputs bare resource IDs or hides layer progress bars.',
  },
  '--format': {
    flag: '--format TEMPLATE',
    title: 'Format output using Go template',
    explanation: 'Shapes output into custom tables, fields, or json (e.g. "{{.Names}}\\t{{.Status}}" or "json").',
  },
  '-f': {
    flag: '-f, --follow / --force / --file / --filter',
    title: 'Context-dependent: follow, force, file, or filter',
    explanation: 'Follows live output in logs, forces removal/prune without prompt, specifies Dockerfile/compose YAML, or filters ls.',
  },
  '--filter': {
    flag: '--filter KEY=VALUE',
    title: 'Filter output by condition',
    explanation: 'Narrows listed or pruned items by status, name, label, dangling state, or timestamp (e.g. status=exited).',
  },
  '--follow': {
    flag: '-f, --follow',
    title: 'Stream live log output',
    explanation: 'Keeps stdout/stderr streaming in real time until you press Ctrl+C.',
  },
  '--tail': {
    flag: '--tail N|all',
    title: 'Limit initial log lines shown',
    explanation: 'Prints only the last N lines from the end of container logs instead of dumping gigabytes of history.',
  },
  '-n': {
    flag: '-n, --tail / --last',
    title: 'Limit count of lines or containers',
    explanation: 'Shows last N log lines (in logs) or last N created containers (in ps).',
  },
  '--since': {
    flag: '--since TIMESTAMP|DURATION',
    title: 'Filter logs or events after time',
    explanation: 'Shows entries since a relative duration (10m, 2h) or RFC3339 timestamp.',
  },
  '--until': {
    flag: '--until TIMESTAMP|DURATION',
    title: 'Filter logs or events before time',
    explanation: 'Stops log/event output at the specified relative duration or timestamp.',
  },
  '--timestamps': {
    flag: '-t, --timestamps',
    title: 'Prepend RFC3339 timestamps',
    explanation: 'Prefixes every log line with the daemon UTC timestamp.',
  },
  '--details': {
    flag: '--details',
    title: 'Show extra log metadata labels',
    explanation: 'Includes extra attributes passed via --log-opt when printing logs.',
  },
  '--no-trunc': {
    flag: '--no-trunc',
    title: 'Disable output truncation',
    explanation: 'Prints full 64-character SHA-256 IDs and complete command strings without ellipsis.',
  },
  '--no-cache': {
    flag: '--no-cache',
    title: 'Bypass BuildKit layer cache',
    explanation: 'Forces every Dockerfile instruction to re-run cleanly from scratch without reusing cached layers.',
  },
  '--pull': {
    flag: '--pull',
    title: 'Always pull fresh base image',
    explanation: 'Checks the registry for a newer digest of the FROM image before building or starting.',
  },
  '--target': {
    flag: '--target STAGE',
    title: 'Stop multi-stage build at stage',
    explanation: 'Builds only up to a named AS <stage> inside a multi-stage Dockerfile.',
  },
  '--build-arg': {
    flag: '--build-arg KEY=VALUE',
    title: 'Pass build-time ARG variable',
    explanation: 'Supplies a build-time variable consumed by Dockerfile ARG instructions (never use for secrets).',
  },
  '--secret': {
    flag: '--secret id=KEY,src=PATH',
    title: 'Expose build secret safely',
    explanation: 'Mounts a secret temporarily via BuildKit RUN --mount=type=secret without baking it into layers.',
  },
  '--platform': {
    flag: '--platform OS/ARCH',
    title: 'Target CPU architecture & OS',
    explanation: 'Specifies target platform like linux/amd64 or linux/arm64 (comma-separated in buildx for multi-arch).',
  },
  '--load': {
    flag: '--load',
    title: 'Export buildx image to local daemon',
    explanation: 'Loads the single-platform buildx result into local `docker images` (shorthand for --output=type=docker).',
  },
  '--push': {
    flag: '--push',
    title: 'Push buildx result straight to registry',
    explanation: 'Pushes multi-platform images and manifest index directly to the configured container registry.',
  },
  '--progress': {
    flag: '--progress auto|plain|tty',
    title: 'Set BuildKit output format',
    explanation: 'Use --progress=plain in CI or debugging to see uncollapsed stdout from every RUN step.',
  },
  '--build': {
    flag: '--build',
    title: 'Rebuild images before starting',
    explanation: 'Compiles Dockerfile services before starting containers during docker compose up.',
  },
  '--remove-orphans': {
    flag: '--remove-orphans',
    title: 'Remove deleted Compose services',
    explanation: 'Stops and removes containers belonging to services no longer listed in compose.yaml.',
  },
  '--force-recreate': {
    flag: '--force-recreate',
    title: 'Recreate containers unconditionally',
    explanation: 'Recreates Compose containers even when image digests and configuration have not changed.',
  },
  '--wait': {
    flag: '--wait',
    title: 'Block until services become healthy',
    explanation: 'Exits docker compose up only after every service reports running or healthy (implies -d).',
  },
  '--no-deps': {
    flag: '--no-deps',
    title: 'Skip starting depends_on services',
    explanation: 'Starts or runs only the named service without bringing up its linked dependencies.',
  },
  '--no-stream': {
    flag: '--no-stream',
    title: 'Print one stats snapshot and exit',
    explanation: 'Captures a single CPU/RAM/IO snapshot instead of streaming live updates continuously.',
  },
  '--tag': {
    flag: '-t, --tag NAME[:TAG]',
    title: 'Tag built image',
    explanation: 'Applies a repository name and optional version tag to the newly built image.',
  },
  '--force': {
    flag: '-f, --force',
    title: 'Skip confirmation / force stop',
    explanation: 'Forces removal of running containers/in-use resources or skips confirmation prompts during prune.',
  },
  '--internal': {
    flag: '--internal',
    title: 'Isolate network from external internet',
    explanation: 'Prevents containers on this bridge network from routing packets out of the host.',
  },
  '--subnet': {
    flag: '--subnet CIDR',
    title: 'Specify IPv4/IPv6 CIDR range',
    explanation: 'Assigns a custom subnet like 172.28.0.0/16 when creating a Docker network.',
  },
  '--driver': {
    flag: '-d, --driver NAME',
    title: 'Specify plugin driver',
    explanation: 'Chooses network driver (bridge, overlay), volume driver (local), or buildx driver (docker-container).',
  },
  '--all-tags': {
    flag: '-a, --all-tags',
    title: 'Pull or push every repository tag',
    explanation: 'Downloads or uploads all tags in the repository rather than just one tag.',
  },
  '--password-stdin': {
    flag: '--password-stdin',
    title: 'Read registry token from STDIN',
    explanation: 'Avoids leaking credentials in shell history or `ps` by piping a token cleanly into docker login.',
  },
};

export function lookupDockerFlag(token: string): FlagTooltipDefinition | undefined {
  const bare = token.split('=')[0].trim();
  return DOCKER_FLAG_DEFINITIONS[bare];
}

/** Extracts unique verified flag definitions occurring in any `docker ...` code snippet. */
export function extractDockerFlagsFromCode(code: string): FlagTooltipDefinition[] {
  if (!/(^|\s)docker\s+/m.test(code)) return [];
  const seen = new Set<string>();
  const results: FlagTooltipDefinition[] = [];
  const regex = /(?:^|\s)(--[a-z][a-z0-9-]*|-[a-zA-Z]{1,3})(?=\s|=|$)/gm;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(code)) !== null) {
    const def = DOCKER_FLAG_DEFINITIONS[match[1]];
    if (def && !seen.has(def.flag)) {
      seen.add(def.flag);
      results.push(def);
    }
  }
  return results;
}
