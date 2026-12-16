export type CommandCategory =
  | 'All'
  | 'Images'
  | 'Containers'
  | 'Networks'
  | 'Volumes'
  | 'Docker Compose'
  | 'System Management'
  | 'Inspection'
  | 'Troubleshooting';

export interface CommandEntry {
  command: string;
  category: Exclude<CommandCategory, 'All'>;
  syntax: string;
  explanation: string;
  example: string;
  output: string;
}

export const COMMAND_CATEGORIES: CommandCategory[] = [
  'All',
  'Images',
  'Containers',
  'Networks',
  'Volumes',
  'Docker Compose',
  'System Management',
  'Inspection',
  'Troubleshooting',
];

export const DOCKER_COMMANDS: CommandEntry[] = [
  {
    command: 'docker build',
    category: 'Images',
    syntax: 'docker build [OPTIONS] PATH | URL',
    explanation: 'Builds an OCI image from a Dockerfile and a specified build context directory.',
    example: 'docker build -t myapp:1.0.0 .',
    output:
      '=> [internal] load build definition from Dockerfile\n=> exporting to image\n=> naming to docker.io/library/myapp:1.0.0',
  },
  {
    command: 'docker images',
    category: 'Images',
    syntax: 'docker images [OPTIONS] [REPOSITORY[:TAG]]',
    explanation: 'Lists locally cached images along with tags, image IDs, and virtual sizes.',
    example: 'docker images --format "table {{.Repository}}\\t{{.Tag}}\\t{{.Size}}"',
    output: 'REPOSITORY   TAG     SIZE\nnginx        alpine  43.2MB\nmyapp        1.0.0   142MB',
  },
  {
    command: 'docker tag',
    category: 'Images',
    syntax: 'docker tag SOURCE_IMAGE[:TAG] TARGET_IMAGE[:TAG]',
    explanation: 'Applies a new repository/tag pointer to an existing local image digest.',
    example: 'docker tag myapp:1.0.0 ghcr.io/acme/myapp:1.0.0',
    output: '(no output on success; creates alias pointing to same image ID)',
  },
  {
    command: 'docker run',
    category: 'Containers',
    syntax: 'docker run [OPTIONS] IMAGE [COMMAND] [ARG...]',
    explanation: 'Creates a writable container layer over an image and starts its PID 1 process.',
    example: 'docker run -d --name web -p 8080:80 --restart unless-stopped nginx:alpine',
    output: '4e9b2f81d1c0a3a89d60f4b7e5f2b31198c1a774b7f809f5e64d211b9087b1a0',
  },
  {
    command: 'docker ps',
    category: 'Containers',
    syntax: 'docker ps [OPTIONS]',
    explanation: 'Lists running containers. Pass -a to include stopped and exited containers.',
    example: 'docker ps -a',
    output:
      'CONTAINER ID   IMAGE          STATUS         PORTS                  NAMES\n4e9b2f81d1c0   nginx:alpine   Up 2 minutes   0.0.0.0:8080->80/tcp   web',
  },
  {
    command: 'docker exec',
    category: 'Containers',
    syntax: 'docker exec [OPTIONS] CONTAINER COMMAND [ARG...]',
    explanation:
      'Spawns an interactive shell or diagnostic command inside a running container’s namespaces.',
    example: 'docker exec -it web sh',
    output: '/ # id\nuid=0(root) gid=0(root) groups=0(root)',
  },
  {
    command: 'docker network create',
    category: 'Networks',
    syntax: 'docker network create [OPTIONS] NETWORK',
    explanation:
      'Creates a user-defined bridge network with automatic embedded DNS resolution (127.0.0.11).',
    example: 'docker network create --driver bridge app-net',
    output: '8c4a129a77e1d4c8b13e9c80455a8f6a9910e4e2a50317c910a912a1d32a78f0',
  },
  {
    command: 'docker network inspect',
    category: 'Networks',
    syntax: 'docker network inspect [OPTIONS] NETWORK [NETWORK...]',
    explanation:
      'Displays subnet CIDR, gateway IP, driver options, and attached container endpoints.',
    example: 'docker network inspect app-net --format "{{json .IPAM.Config}}"',
    output: '[{"Subnet":"172.20.0.0/16","Gateway":"172.20.0.1"}]',
  },
  {
    command: 'docker volume create',
    category: 'Volumes',
    syntax: 'docker volume create [OPTIONS] [VOLUME]',
    explanation: 'Provisions a persistent named volume managed by the Docker daemon.',
    example: 'docker volume create mongo-data',
    output: 'mongo-data',
  },
  {
    command: 'docker volume ls',
    category: 'Volumes',
    syntax: 'docker volume ls [OPTIONS]',
    explanation: 'Lists all daemon-managed named and anonymous volumes on the host.',
    example: 'docker volume ls -f dangling=true',
    output: 'DRIVER    VOLUME NAME\nlocal     mongo-data',
  },
  {
    command: 'docker compose up',
    category: 'Docker Compose',
    syntax: 'docker compose up [OPTIONS] [SERVICE...]',
    explanation:
      'Creates and starts networks, volumes, and containers defined in compose.yaml.',
    example: 'docker compose up -d --build',
    output:
      '[+] Running 3/3\n ✔ Network app_default  Created\n ✔ Container app-db-1   Healthy\n ✔ Container app-api-1  Started',
  },
  {
    command: 'docker compose down',
    category: 'Docker Compose',
    syntax: 'docker compose down [OPTIONS]',
    explanation:
      'Stops and removes project containers and networks while preserving named volumes unless -v is passed.',
    example: 'docker compose down --remove-orphans',
    output:
      '[+] Running 3/3\n ✔ Container app-api-1  Removed\n ✔ Container app-db-1   Removed\n ✔ Network app_default  Removed',
  },
  {
    command: 'docker system df',
    category: 'System Management',
    syntax: 'docker system df [OPTIONS]',
    explanation:
      'Displays disk space consumed by images, containers, local volumes, and BuildKit cache.',
    example: 'docker system df',
    output:
      'TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE\nImages          6         2         1.24GB    890MB (71%)\nBuild Cache     18        0         412MB     412MB',
  },
  {
    command: 'docker system prune',
    category: 'System Management',
    syntax: 'docker system prune [OPTIONS]',
    explanation: 'Removes stopped containers, unused networks, dangling images, and build cache.',
    example: 'docker system prune -f',
    output: 'Deleted build cache objects...\nTotal reclaimed space: 1.12GB',
  },
  {
    command: 'docker inspect',
    category: 'Inspection',
    syntax: 'docker inspect [OPTIONS] NAME|ID [NAME|ID...]',
    explanation:
      'Outputs low-level JSON metadata including mounts, IP addresses, limits, and exit codes.',
    example: 'docker inspect --format "{{.State.Status}} {{.State.OOMKilled}}" web',
    output: 'running false',
  },
  {
    command: 'docker stats',
    category: 'Inspection',
    syntax: 'docker stats [OPTIONS] [CONTAINER...]',
    explanation:
      'Streams live CPU %, memory usage vs limit, network I/O, and block I/O per container.',
    example: 'docker stats --no-stream',
    output:
      'CONTAINER   NAME   CPU %   MEM USAGE / LIMIT     MEM %   PIDS\n4e9b2f81    web    0.12%   18.4MiB / 512MiB      3.59%   5',
  },
  {
    command: 'docker logs',
    category: 'Troubleshooting',
    syntax: 'docker logs [OPTIONS] CONTAINER',
    explanation: 'Fetches stdout and stderr streams captured by the configured logging driver.',
    example: 'docker logs -f --tail 50 web',
    output: '172.17.0.1 - - [15/Dec/2026:05:10:00 +0000] "GET / HTTP/1.1" 200 615',
  },
  {
    command: 'docker events',
    category: 'Troubleshooting',
    syntax: 'docker events [OPTIONS]',
    explanation:
      'Streams real-time daemon lifecycle events including OOM kills, health transitions, and restarts.',
    example: 'docker events --since 15m --filter event=die',
    output: '2026-12-15T11:20:04Z container die 4e9b2f81... (exitCode=137, name=api)',
  },
];
