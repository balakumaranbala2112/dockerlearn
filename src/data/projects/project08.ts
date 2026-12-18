import type { GuidedProject } from './types';

export const PROJECT_08: GuidedProject = {
  id: 'lab-08',
  slug: 'aws-ec2',
  number: '08',
  title: 'Production deployment on AWS EC2',
  level: 'Advanced',
  summary:
    'Harden an EC2 Ubuntu server, configure daemon log rotation, connect securely using SSH contexts, pull prebuilt CI images, wire automatic HTTPS TLS proxying, and ship low-downtime updates.',
  estimatedMinutes: 25,
  prerequisites: ['Project 06: Docker Compose', 'Ch 08 & 09: Security + Production'],
  relatedDoc: '/docs/production-docker/docker-deployment-on-aws-ec2',
  finalConcepts: [
    'EC2 Security Group minimal ingress (22 admin SSH, 80/443 HTTPS) & daemon log caps',
    'Encrypted remote Docker management over SSH contexts',
    'Compiling linux/amd64 images in CI & pulling immutable registry tags',
    'Zero-DB-restart updates with Caddy automatic TLS & instant tag rollback',
  ],
  learningObjectives: [
    'Lock down EC2 Security Group ports (only 80/443 public) and cap daemon log growth',
    'Manage remote Docker hosts over encrypted SSH contexts instead of insecure TCP ports',
    'Build Linux amd64 images in CI and ship pinned registry tags to EC2',
    'Deploy TLS Caddy + API + Postgres cleanly and verify runtime headroom',
  ],
  steps: [
    {
      id: 'p8-s1',
      title: 'Lock down EC2 firewall rules and daemon log rotation',
      goal: 'Restrict EC2 inbound ports to SSH (admin IP) + 80/443 HTTPS, and cap container logs in /etc/docker/daemon.json.',
      language: 'json',
      filename: '/etc/docker/daemon.json + Security Group',
      commandOrCode: `// Inbound EC2 Security Group:
// Port 22 (SSH)   -> Admin IP/CIDR ONLY
// Port 80/443     -> 0.0.0.0/0 (Caddy/Nginx TLS ingress)
// Ports 3000, 5432, 2375 -> CLOSED externally

// /etc/docker/daemon.json on EC2:
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  }
}`,
      whatThisDoes:
        'Blocks scanners from probing internal DB/API ports or raw Docker sockets publicly, while capping container JSON log archives at `5 x 10 MB = 50 MB` max per container so disk never fills up unexpectedly.',
      expectedOutput: '(Security Group locked + daemon log rotation reloaded)',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Public traffic terminates strictly on ports 80/443 while daemon rotates logs automatically.',
        highlightLabel: '80/443 only + 50 MB log cap',
      },
      commonError: {
        symptom: 'Opening TCP port 2375 publicly, or leaving unbounded container logs to fill up the EBS disk.',
        fix: 'Keep 2375 closed forever (use SSH contexts) and apply `/etc/docker/daemon.json` log limits on every host.',
      },
      checkpoint: {
        question: 'What is the maximum disk space ONE container can use for logs with `max-size: "10m"` and `max-file: "5"`?',
        options: [
          '10 MB',
          '50 MB (5 rotated files x 10 MB each)',
          'Unlimited',
        ],
        correctIndex: 1,
        explanation: 'Docker rotates up to 5 archives of 10 MB each, purging the oldest automatically.',
      },
    },
    {
      id: 'p8-s2',
      title: 'Connect cleanly from your laptop using Docker SSH Context',
      goal: 'Register an encrypted SSH profile targeting your EC2 server over port 22.',
      language: 'bash',
      commandOrCode: 'docker context create prod-ec2 --docker "host=ssh://ubuntu@203.0.113.10"',
      whatThisDoes:
        'Tunnels local Docker and Compose CLI commands cleanly through your SSH key over port 22 rather than opening dangerous remote Docker TCP ports.',
      expectedOutput: 'prod-ec2\nSuccessfully created context "prod-ec2"',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Local CLI connects through an encrypted SSH tunnel on port 22 to remote `/var/run/docker.sock`.',
        highlightLabel: 'SSH context tunnel',
      },
      commonError: {
        symptom: 'Switching `docker context use prod-ec2` globally and accidentally modifying production during local work.',
        fix: 'Pass `--context prod-ec2` explicitly per production command so local commands stay pointed at localhost.',
      },
    },
    {
      id: 'p8-s3',
      title: 'Build and push immutable linux/amd64 images in CI',
      goal: 'Build EC2-compatible images in CI and publish an immutable version tag instead of compiling on EC2.',
      language: 'bash',
      commandOrCode: 'docker buildx build --platform linux/amd64 -t ghcr.io/acme/api:v1.4.2 --push .',
      whatThisDoes:
        'Keeps heavy TypeScript/npm compilation on CI runners (`--platform linux/amd64` matching standard EC2 CPUs) so small production instances only pull lean prebuilt layers.',
      expectedOutput:
        '=> exporting to image\n=> pushing manifest for ghcr.io/acme/api:v1.4.2\ndigest: sha256:88f4c1...',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'CI compiles and pushes `ghcr.io/acme/api:v1.4.2`; EC2 never compiles app source directly.',
        highlightLabel: 'CI Build -> Registry',
      },
      commonError: {
        symptom: 'Running `docker compose build` on a 1 GB RAM t3.micro EC2 box, triggering OOM freezes, or hitting `exec format error` from arm64 Mac pushes.',
        fix: 'Compile in CI with explicit `--platform linux/amd64` and push pinned version tags.',
      },
    },
    {
      id: 'p8-s4',
      title: 'Define compose.prod.yaml with TLS reverse proxy and pinned tags',
      goal: 'Configure Caddy automatic HTTPS, prebuilt API image tag ${APP_TAG}, and Postgres EBS volume.',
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
    volumes: [pgdata_prod:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      retries: 5

volumes:
  caddy_data:
  pgdata_prod:`,
      whatThisDoes:
        'Combines automatic HTTPS certificates (`caddy_data` persisted cleanly), `unless-stopped` reboot resilience, immutable `${APP_TAG}` images, and private internal DB communication.',
      expectedOutput: '(production compose.prod.yaml defined)',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Caddy terminates HTTPS :443, forwards privately to `api:3000`, which queries healthy `db:5432` backed by `pgdata_prod`.',
        highlightLabel: 'TLS + pinned tags',
      },
      commonError: {
        symptom: 'Omitting `caddy_data:/data`, triggering Let’s Encrypt rate-limit bans after repeated restarts.',
        fix: 'Persist TLS certs in a named volume (`caddy_data`).',
      },
    },
    {
      id: 'p8-s5',
      title: 'Authenticate, pre-pull image layers, and roll out cleanly',
      goal: 'Log EC2 into GHCR with a read-only token, pre-download layers while old containers serve traffic, and swap cleanly.',
      language: 'bash',
      commandOrCode:
        'echo "$GHCR_READ_TOKEN" | docker --context prod-ec2 login ghcr.io -u acme-deploy --password-stdin && docker --context prod-ec2 compose -f compose.prod.yaml pull && docker --context prod-ec2 compose -f compose.prod.yaml up -d --wait --remove-orphans',
      whatThisDoes:
        '`--password-stdin` keeps credentials out of shell history; pre-running `pull` finishes network downloads before swapping; `up -d --wait` replaces only changed services (`api`) while keeping `db` running untouched.',
      expectedOutput:
        'Login Succeeded\n[+] Pulling 3/3\n ✔ Container prod-db-1     Healthy\n ✔ Container prod-api-1    Started\n ✔ Container prod-caddy-1  Started',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Only changed containers (`api`) recreate cleanly while `db` and persistent EBS volumes remain alive.',
        highlightLabel: 'Surgical swap + --wait',
      },
      commonError: {
        symptom: 'Running `docker compose down && up -d`, taking down healthy Postgres unnecessarily on every API release.',
        fix: 'Run `pull` followed by `up -d --wait`; Compose diffs configuration hashes and restarts only changed services.',
      },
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
      title: 'Verify live HTTPS health and roll back cleanly if needed',
      goal: 'Check container RAM/CPU headroom, confirm HTTP/2 200 TLS response, and verify fast tag rollback.',
      language: 'bash',
      commandOrCode:
        'docker --context prod-ec2 stats --no-stream && curl -I https://api.example.com/health\n# Instant rollback if needed: APP_TAG=v1.4.1 docker --context prod-ec2 compose -f compose.prod.yaml up -d',
      whatThisDoes:
        'Confirms containers stay well within memory headroom (`docker stats`), validates live TLS responses, and demonstrates immutable tag rollback to `v1.4.1` in seconds.',
      expectedOutput: 'NAME         CPU %   MEM USAGE / LIMIT   MEM %\nprod-api-1   0.25%   64MiB / 512MiB    12.5%\nHTTP/2 200',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'End-to-end HTTPS :443 -> Caddy -> `api:3000` -> `db:5432` verified healthy on EC2.',
        highlightLabel: 'HTTP/2 200 OK',
      },
    },
  ],
};
