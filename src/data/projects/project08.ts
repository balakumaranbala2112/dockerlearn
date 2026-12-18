import type { GuidedProject } from './types';

export const PROJECT_08: GuidedProject = {
  id: 'lab-08',
  number: '08',
  title: 'Production deployment on AWS EC2',
  level: 'Advanced',
  summary:
    'Harden an EC2 Ubuntu server, configure Docker log rotation, connect securely using SSH contexts, pull prebuilt registry images cleanly, wire TLS reverse proxying, and ship safe updates.',
  estimatedMinutes: 35,
  prerequisites: ['Project 06: Docker Compose', 'Ch 08 & 09: Security + Production'],
  relatedDoc: '/docs/production-docker/docker-deployment-on-aws-ec2',
  steps: [
    {
      id: 'p8-s1',
      title: 'Lock down the EC2 Security Group firewall',
      goal: 'Expose ONLY ports 22 (SSH restricted), 80 (HTTP redirect), and 443 (HTTPS) publicly on EC2.',
      language: 'text',
      filename: 'AWS EC2 Inbound Rules',
      commandOrCode: 'Port 22   SSH    -> Your Admin IP/CIDR only\nPort 80   HTTP   -> 0.0.0.0/0 (ACME TLS + redirect to 443)\nPort 443  HTTPS  -> 0.0.0.0/0 (Caddy / Nginx TLS ingress)\nPorts 3000, 5432, 27017, 2375 -> CLOSED externally!',
      whatThisDoes:
        'Prevents bots from probing internal API ports, databases, or raw Docker sockets on your public EC2 IP.',
      expectedOutput: '(Security Group inbound rules hardened)',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'All internet traffic terminates cleanly on HTTPS 443 before crossing Docker internal bridges.',
        highlightLabel: 'Only 80/443 public',
      },
      commonError: {
        symptom: 'Opening port 2375 TCP to `0.0.0.0/0` for remote Docker commands.',
        fix: 'NEVER expose TCP 2375 unencrypted! Use SSH-tunneled `docker context` over port 22.',
      },
      checkpoint: {
        question: 'Why keep port 5432 (Postgres) and 3000 (Express) closed in the EC2 Security Group?',
        options: [
          'Only the TLS reverse proxy inside Docker Compose talks to `api:3000` and `db:5432` privately; closing them publicly blocks external attacks.',
          'Docker Compose refuses to run if port 5432 is open.',
          'EC2 blocks port 3000 by law.',
        ],
        correctIndex: 0,
        explanation: 'Internal container traffic stays private inside Docker bridges while edge TLS handles public traffic.',
      },
    },
    {
      id: 'p8-s2',
      title: 'Configure Docker daemon log rotation BEFORE running production apps',
      goal: 'Cap container JSON log file growth in /etc/docker/daemon.json so logs never fill up your EBS disk.',
      language: 'json',
      filename: '/etc/docker/daemon.json',
      commandOrCode: `{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  }
}`,
      whatThisDoes:
        'Caps logs per container at `5 x 10 MB = 50 MB` automatically across the entire EC2 server so a noisy error loop never crashes Linux with "No space left on device".',
      expectedOutput: '(/etc/docker/daemon.json applied + sudo systemctl restart docker)',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Every container defaults to rotating json-file logs capped cleanly at 50 MB max.',
        highlightLabel: 'Log rotation active',
      },
      commonError: {
        symptom: 'Server freezes cleanly out of disk space 4 months after launch because default Docker json-file logs grow unbounded.',
        fix: 'Write `/etc/docker/daemon.json` with `max-size` + `max-file` right when provisioning every server.',
      },
      checkpoint: {
        question: 'What is the maximum disk space ONE container can consume for logs with `max-size: "10m"` and `max-file: "5"`?',
        options: [
          '10 MB',
          '50 MB (5 rotated files x 10 MB each)',
          'Unlimited',
        ],
        correctIndex: 1,
        explanation: 'Docker rotates up to `max-file` archives of `max-size` bytes each, then deletes oldest logs automatically.',
      },
    },
    {
      id: 'p8-s3',
      title: 'Connect cleanly from your laptop using Docker SSH Context',
      goal: 'Register an encrypted SSH context pointing at EC2 without copying manual SSH commands constantly.',
      language: 'bash',
      commandOrCode: 'docker context create prod-ec2 --docker "host=ssh://ubuntu@203.0.113.10"',
      whatThisDoes:
        'Creates a local CLI profile that transparently forwards Docker and Compose CLI commands over your SSH key straight to EC2.',
      expectedOutput: 'prod-ec2\nSuccessfully created context "prod-ec2"',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Local CLI speaks encrypted SSH tunnel (port 22) directly to remote `/var/run/docker.sock`.',
        highlightLabel: 'SSH Context tunnel',
      },
      commonError: {
        symptom: 'Forgetting you switched `docker context use prod-ec2` globally and running destructive test commands later!',
        fix: 'Prefer per-command `--context prod-ec2` or check `docker context show` cleanly before destructive actions.',
      },
      checkpoint: {
        question: 'Why use `docker context` over SSH instead of enabling raw TCP Docker Engine ports?',
        options: [
          'SSH authenticates using your existing keys and encrypts all Docker API traffic natively without opening extra ports.',
          'SSH contexts build images 10x faster.',
          'Docker Compose forbids local contexts.',
        ],
        correctIndex: 0,
        explanation: 'SSH contexts provide encrypted remote Docker management with zero extra firewall holes.',
      },
    },
    {
      id: 'p8-s4',
      title: 'Build and push tagged images from CI (NOT on EC2)',
      goal: 'Understand why building images in CI/CD and pushing immutable version tags avoids crashing small EC2 instances.',
      language: 'bash',
      commandOrCode: 'docker buildx build --platform linux/amd64 -t ghcr.io/acme/api:v1.4.2 --push .',
      whatThisDoes:
        'Builds the Linux amd64 production image cleanly inside CI (GitHub Actions) and uploads an immutable semantic/SHA tag (`v1.4.2`) to your registry.',
      expectedOutput:
        '=> exporting to image\n=> pushing manifest for ghcr.io/acme/api:v1.4.2\n1.4.2: digest: sha256:88f4c1...',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'CI handles heavy TypeScript/npm compilation; EC2 simply pulls lightweight finished runtime layers.',
        highlightLabel: 'Build in CI -> Pull on EC2',
      },
      commonError: {
        symptom: 'Running `npm run build` / `docker compose build` on a 1 GB RAM EC2 t3.micro and triggering an OS freeze.',
        fix: 'Always compile in CI (`--platform linux/amd64` matching EC2 CPU) and pull prebuilt images on EC2.',
      },
      checkpoint: {
        question: 'If you develop locally on an Apple Silicon Mac (arm64) and deploy to standard x86 EC2, which flag builds compatible layers?',
        options: [
          '--platform linux/amd64',
          '--platform darwin/arm64',
          '--cpu-only',
        ],
        correctIndex: 0,
        explanation: 'Matching `--platform linux/amd64` ensures EC2 executes native binaries rather than crashing with `exec format error`.',
      },
    },
    {
      id: 'p8-s5',
      title: 'Write compose.prod.yaml with TLS reverse proxy & pinned tags',
      goal: 'Define Caddy/Nginx TLS edge routing, app API, and Postgres volume cleanly in compose.prod.yaml.',
      language: 'yaml',
      filename: 'compose.prod.yaml',
      commandOrCode: `services:
  caddy:
    image: caddy:2.8-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data

  api:
    image: ghcr.io/acme/api:\${APP_TAG}
    restart: unless-stopped
    env_file: .env.prod
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:16-alpine
    restart: unless-stopped
    env_file: .env.prod
    volumes:
      - pgdata_prod:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      retries: 5

volumes:
  caddy_data:
  pgdata_prod:`,
      whatThisDoes:
        'Uses immutable registry tags (`${APP_TAG}`), `unless-stopped` reboot resilience, automatic HTTPS Let’s Encrypt certificates via Caddy (`caddy_data`), and persistent database storage.',
      expectedOutput: '(production compose.prod.yaml defined)',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'EC2 runs TLS Caddy on 80/443 + prebuilt API + Postgres backed by EBS volumes.',
        highlightLabel: 'TLS + unless-stopped',
      },
      commonError: {
        symptom: 'Forgetting `caddy_data:/data` volume, hitting Let’s Encrypt certificate rate limits after restarting containers 5 times!',
        fix: 'Persist TLS certs in a named volume (`caddy_data`) so certs survive container updates.',
      },
      checkpoint: {
        question: 'Why use `restart: unless-stopped` on production services?',
        options: [
          'If EC2 reboots or a process crashes, Docker restarts the service automatically, while keeping it stopped if you intentionally ran `docker compose stop`.',
          'It installs OS security updates every night.',
          'It disables container healthchecks.',
        ],
        correctIndex: 0,
        explanation: '`unless-stopped` balances resilience across server reboots with predictable manual maintenance.',
      },
    },
    {
      id: 'p8-s6',
      title: 'Authenticate EC2 safely to your private registry',
      goal: 'Log EC2 in to GHCR/Docker Hub with a read-only token via --password-stdin.',
      language: 'bash',
      commandOrCode: 'echo "$GHCR_READ_TOKEN" | docker --context prod-ec2 login ghcr.io -u acme-deploy --password-stdin',
      whatThisDoes:
        'Grants your EC2 server minimal read-only pull permission to fetch tagged images from your private GitHub Container Registry.',
      expectedOutput: 'Login Succeeded',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Scoped read:packages token lets EC2 pull images without write/push rights.',
        highlightLabel: 'Read-only pull token',
      },
      commonError: {
        symptom: 'Storing personal admin passwords inside EC2 `.docker/config.json`.',
        fix: 'Issue a scoped, revocable read-only package token dedicated solely to deployments.',
      },
      checkpoint: {
        question: 'Why pipe tokens with `--password-stdin` instead of passing `-p TOKEN` directly on the CLI?',
        options: [
          'Passing `-p TOKEN` leaks secrets in `~/.bash_history` and `ps aux` process listings.',
          '`--password-stdin` compresses the token.',
          'Registry servers reject `-p` unconditionally.',
        ],
        correctIndex: 0,
        explanation: 'STDIN keeps tokens completely out of shell history files and process lists.',
      },
    },
    {
      id: 'p8-s7',
      title: 'Pull immutable prebuilt images onto EC2',
      goal: 'Download new registry layers onto EC2 ahead of restarting containers.',
      language: 'bash',
      commandOrCode: 'docker --context prod-ec2 compose -f compose.prod.yaml pull',
      whatThisDoes:
        'Fetches new layers cleanly in the background while your old production containers continue serving traffic uninterrupted.',
      expectedOutput: '[+] Pulling 3/3\n ✔ caddy Pulled\n ✔ api Pulled\n ✔ db Pulled',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Image download finishes before any container stops, cutting deploy downtime to ~1 second.',
        highlightLabel: 'Pre-pull layers cleanly',
      },
      commonError: {
        symptom: 'Running `up -d` directly without pre-pulling on slow links, stretching container downtime while layers download.',
        fix: 'Always run `pull` first, then `up -d --wait`.',
      },
      checkpoint: {
        question: 'How does pre-running `docker compose -f compose.prod.yaml pull` improve deployments?',
        options: [
          'New image layers finish downloading before old containers are stopped, minimizing downtime.',
          'It restarts containers automatically without running `up`.',
          'It runs database migrations.',
        ],
        correctIndex: 0,
        explanation: 'Pre-pulling eliminates network transfer time from the container swap window.',
      },
    },
    {
      id: 'p8-s8',
      title: 'Start production containers and wait for health',
      goal: 'Swap updated containers cleanly and confirm all healthchecks pass.',
      language: 'bash',
      commandOrCode: 'docker --context prod-ec2 compose -f compose.prod.yaml up -d --wait --remove-orphans',
      whatThisDoes:
        'Recreates only changed containers cleanly (leaving `db` untouched when only `APP_TAG` updates!) and waits until health probes succeed.',
      expectedOutput: '[+] Running 4/4\n ✔ Network prod_default    Created\n ✔ Container prod-db-1     Healthy\n ✔ Container prod-api-1    Started\n ✔ Container prod-caddy-1  Started',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Compose updates changed services surgically while db and EBS volumes remain alive.',
        highlightLabel: 'Prod Stack Healthy',
      },
      commonError: {
        symptom: 'Deploying updates by running `docker compose down && docker compose up -d`, causing complete downtime across ALL services.',
        fix: 'Run `docker compose up -d` directly; Compose leaves unchanged containers like `db` running untouched!',
      },
      checkpoint: {
        question: 'If ONLY `APP_TAG` changed for `api`, what happens to your running `db` container when you run `docker compose up -d`?',
        options: [
          'Compose stops and deletes `db` every deploy.',
          'Compose detects `db` config & image did not change and leaves `db` running uninterrupted!',
          'Compose duplicates `db` into `db-2`.',
        ],
        correctIndex: 1,
        explanation: 'Compose diffs container hashes and replaces only modified services.',
      },
    },
    {
      id: 'p8-s9',
      title: 'Inspect live HTTPS health and resource headroom',
      goal: 'Confirm public TLS endpoint works and check EC2 container RAM/CPU usage.',
      language: 'bash',
      commandOrCode: 'docker --context prod-ec2 stats --no-stream && curl -I https://api.example.com/health',
      whatThisDoes:
        'Verifies production containers stay comfortably below memory limits and confirms end-to-end TLS certificates work.',
      expectedOutput: 'NAME          CPU %   MEM USAGE / LIMIT   MEM %\nprod-api-1    0.25%   64MiB / 512MiB    12.5%\nprod-db-1     0.40%   98MiB / 1GiB      9.5%\nHTTP/2 200',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'End-to-end TLS traffic flows HTTPS :443 -> Caddy -> api:3000 -> db:5432 safely.',
        highlightLabel: 'HTTP/2 200 OK',
      },
      commonError: {
        symptom: 'TLS issuance fails silently because Security Group port 80 was closed.',
        fix: 'Keep port 80 open publicly alongside 443 so Let’s Encrypt HTTP-01 challenges succeed cleanly.',
      },
      checkpoint: {
        question: 'Why must port 80 remain open when deploying automatic HTTPS with Caddy or Certbot?',
        options: [
          'Let’s Encrypt HTTP-01 domain verification and HTTP-to-HTTPS browser redirects rely on port 80.',
          'TLS certificates transmit private keys over port 80.',
          'Docker forbids port 443 without port 80 open.',
        ],
        correctIndex: 0,
        explanation: 'Automatic ACME HTTP-01 validation connects on port 80, and browsers default to HTTP before redirecting to HTTPS.',
      },
    },
    {
      id: 'p8-s10',
      title: 'Practice safe rollback and weekly disk hygiene',
      goal: 'Know how to roll back to an old tag quickly and clean old unused images safely without touching volumes.',
      language: 'bash',
      commandOrCode: 'docker --context prod-ec2 image prune -a --filter "until=168h" -f',
      whatThisDoes:
        'Deletes unused images older than 7 days so EC2 EBS storage never fills up while preserving recent tags for instant rollback (`APP_TAG=v1.4.1 compose up -d`).',
      expectedOutput: 'Deleted Images:\nuntagged: ghcr.io/acme/api:v1.3.0\nTotal reclaimed space: 410.5MB',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Old week-old images cleaned cleanly while `pgdata_prod` volumes & rollback tags stay untouched.',
        highlightLabel: 'Safe cleanup (no --volumes)',
      },
      commonError: {
        symptom: 'Scheduling `docker system prune -a --volumes -f` in cron and losing database backups if a stack was briefly stopped.',
        fix: 'Use `image prune` with `until=168h` and NEVER run `--volumes` automatically on production DB servers.',
      },
      checkpoint: {
        question: 'How do you roll back immediately if `v1.4.2` introduces a regression on EC2?',
        options: [
          'Rebuild from scratch directly on EC2.',
          'Set `APP_TAG=v1.4.1` and run `docker compose -f compose.prod.yaml up -d` to swap cleanly back to the immutable cached tag.',
          'Run `docker system prune -a` first.',
        ],
        correctIndex: 1,
        explanation: 'Because tags are immutable and cached locally/in-registry, switching `APP_TAG` restores the exact prior build in seconds.',
      },
    },
  ],
};
