import type { GuidedProject } from './types';

export const PROJECT_08: GuidedProject = {
  id: 'lab-08',
  slug: 'aws-ec2',
  number: '08',
  title: 'Production deployment on AWS EC2',
  level: 'Advanced',
  summary:
    'Harden an EC2 Ubuntu server firewall and Docker daemon logs, connect remotely over encrypted SSH context, pull CI-built tagged images, wire automatic HTTPS TLS proxying, and ship surgical updates.',
  estimatedMinutes: 30,
  prerequisites: ['Project 06: Docker Compose', 'Ch 08 & 09: Security + Production'],
  relatedDoc: '/docs/production-docker/docker-deployment-on-aws-ec2',
  learningObjectives: [
    'Lock down EC2 Security Group ports (only admin SSH, 80, 443) and cap daemon log disk usage.',
    'Operate remote Docker Engine safely via encrypted SSH contexts instead of TCP sockets.',
    'Compile `linux/amd64` images in CI and pull immutable registry tags cleanly onto EC2.',
    'Deploy automatic HTTPS TLS (Caddy) + API + Postgres cleanly and verify zero-DB-restart updates.',
  ],
  finalConcepts: [
    'Host hardening: minimal inbound ports + `/etc/docker/daemon.json` log rotation',
    'Encrypted remote CLI control via `docker context` over SSH',
    'Decoupling heavy CI image builds (`linux/amd64`) from lean production EC2 pulls',
    'Automatic HTTPS volume persistence (`caddy_data`) & fast immutable tag rollback',
  ],
  steps: [
    {
      id: 'p8-s1',
      title: 'Harden EC2 firewall rules and Docker log rotation',
      intro:
        'Default Docker logs grow endlessly until they fill your entire EC2 EBS disk and crash the server. And exposing database or Docker daemon ports to `0.0.0.0/0` invites automated bot attacks within minutes.',
      goal: 'Lock EC2 Security Group ports to 22 (admin IP), 80, 443 and cap Docker JSON logs at 50 MB per container.',
      whyItMatters:
        'Both fixes must happen BEFORE deploying production workloads so disk space and internal services remain safe under load.',
      prerequisites: 'An Ubuntu AWS EC2 instance with Docker Engine installed.',
      whereToRun: 'AWS Console Security Group inbound rules + SSH shell inside your EC2 Ubuntu host (`/etc/docker/daemon.json`).',
      language: 'json',
      filename: '/etc/docker/daemon.json',
      commandOrCode: `{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  }
}`,
      commandBreakdown: [
        { token: 'Security Group', meaning: 'Allow TCP 22 (`<YOUR_ADMIN_IP>/32` only), TCP 80 & 443 (`0.0.0.0/0`). Keep 3000, 5432, and 2375 CLOSED.' },
        { token: 'max-size: "10m", max-file: "5"', meaning: 'Rotates up to 5 x 10 MB files (50 MB max total per container) before pruning old logs.' },
      ],
      expectedOutput: '(Saved /etc/docker/daemon.json and ran: sudo systemctl restart docker)',
      outputExplanation:
        'Restarting Docker activates log rotation globally for every future container launched on EC2.',
      whatThisDoes:
        'Prevents noisy error loops from crashing the host OS with `No space left on device` and eliminates public access to internal database and API sockets.',
      verifyCommand: 'sudo docker info --format "Logging={{.LoggingDriver}}"',
      verifyOutput: 'Logging=json-file',
      verifyExplanation:
        'Confirms the EC2 Docker daemon reloaded cleanly with `json-file` active.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Inbound firewall restricts public traffic strictly to HTTPS edge while daemon caps logs at 50 MB.',
        highlightLabel: '80/443 + 50 MB cap',
      },
      commonError: {
        symptom: 'Opening TCP port 2375 publicly to run remote Docker commands',
        fix: 'NEVER expose unencrypted Docker daemon port 2375! Use SSH-tunneled `docker context` over port 22 next.',
      },
      keyTakeaways: [
        'Always cap container logs in `/etc/docker/daemon.json` when provisioning a new Linux host.',
        'Keep DB and raw Docker socket ports completely closed in the EC2 Security Group.',
      ],
      nextStepHint: 'Create an encrypted SSH Docker context on your laptop to control EC2 safely.',
      checkpoint: {
        question: 'What is the maximum disk space ONE container can use for logs with `max-size: "10m"` and `max-file: "5"`?',
        options: [
          '10 MB',
          '50 MB (5 rotated files x 10 MB each)',
          'Unlimited',
        ],
        correctIndex: 1,
        explanation: 'Docker rotates up to 5 archives of 10 MB each, automatically deleting the oldest archive.',
      },
    },
    {
      id: 'p8-s2',
      title: 'Connect cleanly from your laptop via SSH Docker Context',
      intro:
        'Instead of manually SSHing into EC2 to type commands or exposing insecure remote Docker TCP sockets, `docker context` tunnels local CLI commands over your existing SSH key.',
      goal: 'Register a local CLI context named `prod-ec2` targeting your EC2 server via SSH.',
      whyItMatters:
        'Tunnels all commands cleanly through encrypted SSH port 22 with zero extra firewall openings.',
      prerequisites: 'Key-based SSH access verified (`ssh ubuntu@<EC2_PUBLIC_IP>`).',
      whereToRun: 'Your local laptop terminal (replace placeholder `<EC2_PUBLIC_IP>` with your server IP/hostname).',
      language: 'bash',
      commandOrCode: 'docker context create prod-ec2 --docker "host=ssh://ubuntu@<EC2_PUBLIC_IP>"',
      commandBreakdown: [
        { token: 'docker context create prod-ec2', meaning: 'Creates a reusable remote CLI target profile named `prod-ec2`.' },
        { token: 'host=ssh://ubuntu@<EC2_PUBLIC_IP>', meaning: 'Forwards CLI API traffic through an encrypted SSH tunnel to EC2 `/var/run/docker.sock`.' },
      ],
      expectedOutput: `prod-ec2
Successfully created context "prod-ec2"`,
      outputExplanation:
        'Notice your default local context stays untouched unless you pass `--context prod-ec2`.',
      whatThisDoes:
        'Stores an SSH endpoint definition locally so `docker --context prod-ec2 ps` queries your EC2 server seamlessly.',
      verifyCommand: 'docker --context prod-ec2 version --format "Server={{.Server.Version}}"',
      verifyOutput: 'Server=27.x.x (EC2 Docker Engine responding over SSH)',
      verifyExplanation:
        'Confirms your laptop talks encrypted Docker API cleanly to your remote EC2 daemon.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Laptop CLI speaks encrypted SSH (port 22) directly to EC2 `/var/run/docker.sock`.',
        highlightLabel: 'SSH Context Tunnel',
      },
      commonError: {
        symptom: 'Switching `docker context use prod-ec2` globally and running destructive test commands on prod by mistake',
        fix: 'Prefer passing `--context prod-ec2` explicitly on production commands rather than changing your global default context.',
      },
      keyTakeaways: [
        'Use explicit `--context <name>` flags to avoid mixing local experiments with production servers.',
      ],
      nextStepHint: 'Compile and push `linux/amd64` tagged images from CI instead of building directly inside EC2 RAM.',
    },
    {
      id: 'p8-s3',
      title: 'Build and push immutable linux/amd64 images in CI',
      intro:
        'Small EC2 servers (`t3.micro` with 1 GB RAM) easily freeze when running `npm install` or TypeScript compilation. Always compile in CI and push immutable version tags to your registry.',
      goal: 'Build an x86-64 `linux/amd64` production image in CI and push version tag `:v1.4.2` to GHCR.',
      whyItMatters:
        'Pushing from an Apple Silicon Mac (`arm64`) without `--platform linux/amd64` causes `exec format error` crashes on standard x86 EC2 instances.',
      prerequisites: 'GitHub Container Registry (or Docker Hub) repository and write token inside CI.',
      whereToRun: 'Your CI workflow runner (or local buildx setup replacing `<your-org>` with your actual registry namespace).',
      language: 'bash',
      commandOrCode: 'docker buildx build --platform linux/amd64 -t ghcr.io/<your-org>/api:v1.4.2 --push .',
      commandBreakdown: [
        { token: '--platform linux/amd64', meaning: 'Ensures compiled Linux binaries match standard x86 EC2 CPUs.' },
        { token: ':v1.4.2', meaning: 'Immutable release tag (never `:latest`) enabling clean instant rollbacks.' },
        { token: '--push', meaning: 'Uploads finished manifest and compressed image layers directly to GHCR.' },
      ],
      expectedOutput: `=> exporting to image
=> pushing manifest for ghcr.io/<your-org>/api:v1.4.2
v1.4.2: digest: sha256:88f4c1...`,
      outputExplanation:
        'The SHA-256 digest locks the exact image bytes uploaded to GHCR.',
      whatThisDoes:
        'Offloads heavy compilation to disposable CI runners so production EC2 only pulls minimal runtime layers.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'CI compiles `linux/amd64` image and publishes `:v1.4.2` to GHCR registry.',
        highlightLabel: 'CI -> Registry',
      },
      commonError: {
        symptom: 'Container fails immediately on EC2 with `exec /usr/local/bin/node: exec format error`',
        fix: 'You built an `arm64` image on an M-series Mac and shipped it to an x86 EC2 server; add `--platform linux/amd64`.',
      },
      keyTakeaways: [
        'Never run heavy builds on tiny production instances.',
        'Always verify target CPU architecture (`linux/amd64` vs `linux/arm64`).',
      ],
      nextStepHint: 'Write `compose.prod.yaml` combining automatic HTTPS Caddy, pinned API tag `${APP_TAG}`, and Postgres EBS storage.',
    },
    {
      id: 'p8-s4',
      title: 'Write compose.prod.yaml with TLS reverse proxy',
      intro:
        'Production needs automatic HTTPS certificates, `unless-stopped` reboot resilience, and durable named volumes for both Postgres data and TLS certificates.',
      goal: 'Author `compose.prod.yaml` wiring Caddy TLS proxy (`:80/:443`), pinned API image, and Postgres `pgdata_prod`.',
      whyItMatters:
        'Forgetting `caddy_data:/data` regenerates SSL certificates on every deploy, quickly hitting Let’s Encrypt weekly rate limits.',
      prerequisites: 'Domain DNS (`api.example.com`) pointing to your EC2 public IP; `.env.prod` secrets file stored safely on EC2.',
      whereToRun: 'Save as `compose.prod.yaml` alongside your `Caddyfile` and `.env.prod` on the EC2 server (replacing `<your-org>`).',
      language: 'yaml',
      filename: 'compose.prod.yaml',
      commandOrCode: `services:
  caddy:
    image: caddy:2.8-alpine
    restart: unless-stopped
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data

  api:
    image: ghcr.io/<your-org>/api:\${APP_TAG}
    restart: unless-stopped
    env_file: .env.prod
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:16-alpine
    restart: unless-stopped
    env_file: .env.prod
    volumes: [pgdata_prod:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      retries: 5

volumes:
  caddy_data:
  pgdata_prod:`,
      commandBreakdown: [
        { token: 'restart: unless-stopped', meaning: 'Restarts containers automatically after EC2 reboots or crashes unless manually stopped.' },
        { token: 'caddy_data:/data', meaning: 'Persists issued Let’s Encrypt HTTPS certificates across container updates.' },
        { token: 'image: ...:${APP_TAG}', meaning: 'Pulls pinned version tags cleanly without rebuilding code on EC2.' },
      ],
      expectedOutput: '(Saved production compose.prod.yaml cleanly)',
      outputExplanation:
        'Notice `db` exposes zero host ports (`ports:` omitted): only `api` inside Compose’s private bridge talks to `db:5432`.',
      whatThisDoes:
        'Configures HTTPS termination at Caddy, internal HTTP forwarding to `api`, and health-gated Postgres database persistence.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Caddy handles TLS :443 -> `api` -> healthy `db` backed by persistent volumes.',
        highlightLabel: 'TLS + Pinned Tags',
      },
      commonError: {
        symptom: 'Let’s Encrypt rate-limit error after recreating the proxy container multiple times',
        fix: 'Verify `caddy_data:/data` volume exists under top-level `volumes:` so certs persist safely.',
      },
      keyTakeaways: [
        'Persist proxy TLS certificate directories inside named volumes.',
        'Keep production databases off host port bindings.',
      ],
      nextStepHint: 'Authenticate EC2 read-only to GHCR, pre-pull image layers, and perform a clean rolling swap.',
    },
    {
      id: 'p8-s5',
      title: 'Log in read-only, pre-pull layers, and deploy cleanly',
      intro:
        'Pulling image layers BEFORE swapping containers cuts deploy downtime from minutes to roughly one second while leaving unchanged database containers running untouched.',
      goal: 'Authenticate via `--password-stdin`, pre-pull images onto EC2, and apply `up -d --wait --remove-orphans`.',
      whyItMatters:
        'Running `docker compose down && up` takes your database offline needlessly on every API deploy; running `up -d` directly recreates only changed services.',
      prerequisites: 'Scoped read-only `packages:read` token exported in `$GHCR_READ_TOKEN`; `.env.prod` holds `APP_TAG=v1.4.2`.',
      whereToRun: 'Your local laptop terminal using `--context prod-ec2` in the directory holding `compose.prod.yaml`.',
      language: 'bash',
      commandOrCode:
        'echo "$GHCR_READ_TOKEN" | docker --context prod-ec2 login ghcr.io -u deploy-readonly --password-stdin && docker --context prod-ec2 compose -f compose.prod.yaml pull && docker --context prod-ec2 compose -f compose.prod.yaml up -d --wait --remove-orphans',
      commandBreakdown: [
        { token: '--password-stdin', meaning: 'Pipes registry token cleanly without exposing secrets in shell history or `ps` lists.' },
        { token: 'compose ... pull', meaning: 'Downloads updated image layers while existing containers keep serving users.' },
        { token: 'up -d --wait --remove-orphans', meaning: 'Swaps only changed services (`api`) and waits until healthchecks pass.' },
      ],
      expectedOutput: `Login Succeeded
[+] Pulling 3/3
 ✔ Container prod-db-1     Healthy
 ✔ Container prod-api-1    Started
 ✔ Container prod-caddy-1  Started`,
      outputExplanation:
        'Compose compares config hashes and swaps `prod-api-1` cleanly while keeping `prod-db-1` running uninterrupted.',
      whatThisDoes:
        'Executes a low-downtime update using immutable pre-built artifacts.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Only changed `api` container swaps cleanly while `db` and EBS storage stay online.',
        highlightLabel: 'Surgical Update',
      },
      commonError: {
        symptom: 'Passing `-p TOKEN` directly on CLI instead of `--password-stdin`',
        fix: 'Always pipe tokens via STDIN (`--password-stdin`) so tokens never leak in `~/.bash_history`.',
      },
      keyTakeaways: [
        'Pre-running `pull` eliminates registry network delay during the container swap window.',
      ],
      nextStepHint: 'Verify live HTTPS status, inspect resource headroom, and confirm instant tag rollback.',
      checkpoint: {
        question: 'If ONLY `APP_TAG` updated for `api`, what happens to your running `db` container during `docker compose up -d`?',
        options: [
          'Compose deletes and recreates `db` every deploy.',
          'Compose sees `db` config & image did not change and leaves `db` running uninterrupted.',
          'Compose duplicates `db` into `db-2`.',
        ],
        correctIndex: 1,
        explanation: 'Compose compares container config hashes and recreates strictly modified services.',
      },
    },
    {
      id: 'p8-s6',
      title: 'Verify live HTTPS health and practice tag rollback',
      intro:
        'Confirm your live HTTPS endpoint returns `HTTP/2 200`, verify containers sit well inside memory limits via `docker stats`, and note how fast rolling back an immutable tag is.',
      goal: 'Check live container resource consumption and test public HTTPS endpoint health.',
      whyItMatters:
        'Shipping cleanly means verifying memory headroom and knowing your 5-second rollback path before traffic spikes.',
      prerequisites: 'Production stack running on EC2 with domain `<YOUR_DOMAIN>` configured.',
      whereToRun: 'Your local laptop terminal.',
      language: 'bash',
      commandOrCode: 'docker --context prod-ec2 stats --no-stream && curl -I https://api.example.com/health',
      commandBreakdown: [
        { token: 'docker stats --no-stream', meaning: 'Takes a single snapshot of CPU and RAM consumption for every container on EC2.' },
        { token: 'curl -I https://api.example.com/health', meaning: 'Confirms end-to-end TLS handshake and `HTTP/2 200` status (substitute your own domain).' },
      ],
      expectedOutput: `NAME          CPU %   MEM USAGE / LIMIT   MEM %
prod-api-1    0.25%   64MiB / 980MiB    6.5%
prod-db-1     0.40%   98MiB / 980MiB    10.0%
HTTP/2 200`,
      outputExplanation:
        'Check `MEM %` stays well below 80% on low-RAM instances and HTTPS returns `200`. Exact RAM figures vary with traffic.',
      whatThisDoes:
        'Confirms full production health. If a new release misbehaves, rollback instantly by switching `APP_TAG=v1.4.1` and re-running `docker --context prod-ec2 compose -f compose.prod.yaml up -d`.',
      verifyCommand: 'APP_TAG=v1.4.1 docker --context prod-ec2 compose -f compose.prod.yaml config --images',
      verifyOutput: `caddy:2.8-alpine
ghcr.io/<your-org>/api:v1.4.1
postgres:16-alpine`,
      verifyExplanation:
        'Dry-runs what rollback tag Compose would deploy without mutating running containers.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Live HTTPS :443 -> Caddy -> `api` -> `db` verified healthy with low RAM usage.',
        highlightLabel: 'HTTP/2 200 OK',
      },
      keyTakeaways: [
        'Immutable semantic/SHA image tags turn rollbacks into a single `up -d` command.',
        'Monitor `docker stats` regularly on small cloud VMs.',
      ],
    },
  ],
};
