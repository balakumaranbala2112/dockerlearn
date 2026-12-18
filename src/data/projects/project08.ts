import type { GuidedProject } from './types';

export const PROJECT_08: GuidedProject = {
  id: 'lab-08',
  slug: 'aws-ec2',
  number: '08',
  title: 'Production deployment on AWS EC2',
  level: 'Advanced',
  summary:
    'Provision and harden an Ubuntu AWS EC2 host from scratch: lock down Security Group ports, install Docker Engine with log rotation, connect via encrypted SSH docker context, ship tagged linux/amd64 images behind Caddy auto-HTTPS, and perform zero-DB-restart updates and instant tag rollbacks.',
  outcomeSummary:
    'You will deploy a TLS-secured API + private PostgreSQL stack on EC2 controlled remotely via SSH docker context, ship an upgrade from 1.4.2 to 1.4.3 without restarting Postgres, practice instant rollback, and clean up AWS resources safely.',
  estimatedMinutes: 40,
  prerequisites: ['Project 06: Docker Compose', 'Ch 08 & 09: Security + Production'],
  relatedDoc: '/docs/production-docker/docker-deployment-on-aws-ec2',
  learningObjectives: [
    'Lock down EC2 Security Group ports (SSH 22 to `<YOUR_ADMIN_IP>/32`, HTTP 80 & HTTPS 443 public, never 2375 or 5432).',
    'Install Docker Engine + Compose plugin on Ubuntu, add `ubuntu` to `docker` group, and cap JSON logs in `/etc/docker/daemon.json`.',
    'Control remote EC2 Docker cleanly via encrypted SSH `docker context`, build `linux/amd64` tagged images, and wire DNS.',
    'Deploy Caddy auto-HTTPS + API + unexposed Postgres 16, ship zero-DB-restart upgrades (`1.4.3`), and execute instant rollbacks (`1.4.2`).',
  ],
  finalConcepts: [
    'Host hardening: minimal inbound ports + `/etc/docker/daemon.json` log rotation',
    'Encrypted remote CLI control via `docker context` over SSH',
    'Decoupling heavy `linux/amd64` image builds from lean EC2 pulls',
    'Automatic HTTPS volume persistence (`caddy_data`) & fast immutable tag rollback',
  ],
  steps: [
    {
      id: 'p8-s1',
      title: 'Lock down AWS EC2 Security Group inbound rules',
      intro:
        'Before booting or connecting to your Ubuntu EC2 server, configure its AWS Security Group firewall. Opening database ports (`5432`) or unencrypted Docker daemon sockets (`2375`) to `0.0.0.0/0` invites automated compromises within minutes.',
      goal: 'Allow inbound TCP 22 strictly from `<YOUR_ADMIN_IP>/32`, allow TCP 80 & 443 from `0.0.0.0/0`, and keep 2375, 3000, and 5432 closed.',
      whyItMatters:
        'A minimal network perimeter stops port scanners before packets ever reach Linux or Docker.',
      prerequisites: 'An AWS account with an Ubuntu 24.04/22.04 LTS EC2 instance (e.g. `t3.small` or `t3.micro`) and its `.pem` key pair downloaded.',
      whereToRun: 'AWS Console -> EC2 -> Security Groups -> Inbound rules (or AWS CLI from your laptop).',
      beforeYouStart: [
        'Find your current public IPv4 address (`curl -s https://checkip.amazonaws.com`).',
        'Attach an Elastic IP or note `<EC2_PUBLIC_IP>` for your EC2 instance.',
      ],
      language: 'text',
      filename: 'EC2 Security Group Inbound Rules',
      commandOrCode: `Type        Protocol  Port   Source              Purpose
SSH         TCP       22     <YOUR_ADMIN_IP>/32  Admin SSH & docker context tunnel only
HTTP        TCP       80     0.0.0.0/0           ACME HTTP-01 challenge + HTTPS redirect
HTTPS       TCP       443    0.0.0.0/0           Public TLS traffic terminated by Caddy

CLOSED (Never open publicly):
- TCP 2375 / 2376 (Raw Docker daemon socket)
- TCP 5432 (PostgreSQL)
- TCP 3000 (Internal Node API behind Caddy)`,
      commands: [
        {
          label: 'Check your public admin IP address',
          command: 'curl -s https://checkip.amazonaws.com',
          windowsCommand: 'curl.exe -s https://checkip.amazonaws.com',
          explanation: 'Prints your current public IPv4 address so you can enter `<YOUR_ADMIN_IP>/32` in the SSH rule.',
          expectedOutput: '203.0.113.42',
          variesNote: 'Prints your real ISP/VPN IPv4 address; append `/32` in the AWS Security Group rule.',
        },
      ],
      commandBreakdown: [
        { token: 'TCP 22 -> <YOUR_ADMIN_IP>/32', meaning: 'Restricts SSH access solely to your exact IP address.' },
        { token: 'TCP 80 & 443 -> 0.0.0.0/0', meaning: 'Required for public HTTPS visitors and Let’s Encrypt TLS certificate issuance.' },
      ],
      expectedOutput: 'Inbound rules saved: 22 (<YOUR_ADMIN_IP>/32), 80 (0.0.0.0/0), 443 (0.0.0.0/0)',
      outputExplanation: 'Only HTTP/HTTPS edge ports and your personal SSH IP are reachable from the internet.',
      whatThisDoes:
        'Configures AWS stateful packet filtering at the VPC hypervisor layer before traffic reaches Ubuntu.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'AWS Security Group permits only 22 (`<YOUR_ADMIN_IP>/32`), 80, and 443; 2375 and 5432 stay blocked.',
        highlightLabel: 'Firewall Locked',
      },
      doneWhen: [
        'SSH port 22 source is `<YOUR_ADMIN_IP>/32` (never `0.0.0.0/0`).',
        'Ports 80 and 443 are open to `0.0.0.0/0`.',
        'Ports 2375, 3000, and 5432 have NO inbound rules.',
      ],
      keyTakeaways: [
        'NEVER open Docker port 2375 publicly; anyone on the internet would gain root control of your EC2 host.',
      ],
      nextStepHint: 'Lock down your downloaded `.pem` key file permissions and verify SSH access.',
    },
    {
      id: 'p8-s2',
      title: 'Lock SSH .pem key permissions and test SSH access',
      intro:
        'SSH clients refuse to use private `.pem` keys if other users on your machine can read them. Restrict permissions first, then open an SSH session to your EC2 host.',
      goal: 'Set owner-only permissions on your `.pem` key (`chmod 400` or Windows `icacls`) and verify `ssh` connects to `ubuntu@<EC2_PUBLIC_IP>`.',
      whyItMatters:
        'Fixing `.pem` permissions once enables both direct SSH and encrypted `docker context` tunnels later.',
      prerequisites: 'EC2 Security Group allowing port 22 from `<YOUR_ADMIN_IP>/32`, plus your `.pem` key saved in `~/.ssh/`.',
      whereToRun: 'Your local laptop terminal.',
      language: 'bash',
      commandOrCode: 'chmod 400 ~/.ssh/dockerlearn-ec2.pem && ssh -i ~/.ssh/dockerlearn-ec2.pem ubuntu@<EC2_PUBLIC_IP>',
      commands: [
        {
          label: 'Lock private key permissions',
          command: 'chmod 400 ~/.ssh/dockerlearn-ec2.pem',
          windowsCommand: 'icacls "$env:USERPROFILE\\.ssh\\dockerlearn-ec2.pem" /inheritance:r /grant:r "$($env:USERNAME):(R)"',
          explanation: 'Restricts read access strictly to your user account (`chmod 400` on macOS/Linux; `icacls` inheritance reset on Windows).',
          expectedOutput: '(Exits cleanly; icacls prints: processed file ... Successfully processed 1 files)',
        },
        {
          label: 'Test SSH connection to EC2',
          command: 'ssh -i ~/.ssh/dockerlearn-ec2.pem ubuntu@<EC2_PUBLIC_IP>',
          windowsCommand: 'ssh -i "$env:USERPROFILE\\.ssh\\dockerlearn-ec2.pem" ubuntu@<EC2_PUBLIC_IP>',
          explanation: 'Connects to the Ubuntu instance over encrypted port 22.',
          expectedOutput: `Welcome to Ubuntu 24.04.x LTS ...
ubuntu@ip-172-31-x-x:~$`,
          variesNote: 'Replace `<EC2_PUBLIC_IP>` with your instance public IP; accept the host fingerprint prompt (`yes`) on first login.',
        },
      ],
      commandBreakdown: [
        { token: 'chmod 400', meaning: 'Sets read-only permission for owner only and zero access for group/world.' },
        { token: 'icacls ... /inheritance:r /grant:r', meaning: 'Windows equivalent removing inherited ACLs and granting read-only access solely to your user.' },
      ],
      expectedOutput: 'ubuntu@ip-172-31-x-x:~$',
      outputExplanation: 'You are now logged in to your EC2 Ubuntu server over SSH.',
      whatThisDoes:
        'Secures your private key locally and confirms network + Security Group SSH reachability.',
      verifyCommand: 'ssh -i ~/.ssh/dockerlearn-ec2.pem -o BatchMode=yes ubuntu@<EC2_PUBLIC_IP> "uname -a"',
      verifyOutput: 'Linux ip-172-31-x-x ... x86_64 GNU/Linux',
      verifyExplanation: 'Confirms non-interactive SSH works cleanly (required for `docker context` in Step 05).',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Owner-only `.pem` key authenticates encrypted SSH session on port 22.',
        highlightLabel: 'SSH Key Verified',
      },
      doneWhen: [
        '`.pem` permissions are locked to your user.',
        '`ssh` logs cleanly into `ubuntu@<EC2_PUBLIC_IP>`.',
      ],
      troubleshooting: [
        {
          symptom: '`Permissions 0644 for ...pem are too open` or `Permission denied (publickey)`',
          cause: 'Key permissions were not restricted or wrong username (`ec2-user` instead of `ubuntu`).',
          fix: 'Re-run `chmod 400` / `icacls`, and confirm the AMI uses user `ubuntu`.',
        },
      ],
      keyTakeaways: [
        'OpenSSH rejects private keys readable by group or other users.',
      ],
      nextStepHint: 'Install Docker Engine and the Compose v2 plugin on Ubuntu EC2.',
    },
    {
      id: 'p8-s3',
      title: 'Install Docker Engine and Compose plugin on Ubuntu EC2',
      intro:
        'Install the official Docker Engine and `docker-compose-plugin` from Docker’s apt repository, then add `ubuntu` to the `docker` group so remote SSH commands work without `sudo`.',
      goal: 'Install `docker-ce` + `docker-compose-plugin` on EC2 and run `sudo usermod -aG docker ubuntu`.',
      whyItMatters:
        'Distro packages (`docker.io`) lag behind official releases; Docker’s apt repo ships modern BuildKit and Compose v2 (`docker compose`).',
      prerequisites: 'Logged in via SSH as `ubuntu` on EC2.',
      whereToRun: 'Inside your EC2 SSH shell (`ubuntu@ip-...`).',
      language: 'bash',
      commandOrCode: `curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu`,
      commands: [
        {
          label: 'Install official Docker Engine and Compose v2 plugin',
          command: 'curl -fsSL https://get.docker.com | sudo sh',
          explanation: 'Configures Docker’s official Ubuntu apt repo and installs `docker-ce`, `docker-ce-cli`, `containerd.io`, and `docker-compose-plugin`.',
          expectedOutput: `...
Client: Docker Engine - Community
Server: Docker Engine - Community`,
        },
        {
          label: 'Add ubuntu user to the docker group and refresh session',
          command: 'sudo usermod -aG docker ubuntu && exit',
          explanation: 'Allows `ubuntu` to access `/var/run/docker.sock` without `sudo`; `exit` ends the session so your next SSH login loads the new group.',
          expectedOutput: 'Connection to <EC2_PUBLIC_IP> closed.',
        },
        {
          label: 'Reconnect and verify Docker without sudo',
          command: 'ssh -i ~/.ssh/dockerlearn-ec2.pem ubuntu@<EC2_PUBLIC_IP> "docker --version && docker compose version"',
          windowsCommand: 'ssh -i "$env:USERPROFILE\\.ssh\\dockerlearn-ec2.pem" ubuntu@<EC2_PUBLIC_IP> "docker --version; docker compose version"',
          explanation: 'Verifies `ubuntu` can run both `docker` and `docker compose` without `sudo`.',
          expectedOutput: `Docker version 27.x.x
Docker Compose version v2.x.x`,
        },
      ],
      commandBreakdown: [
        { token: 'sudo usermod -aG docker ubuntu', meaning: 'Grants `ubuntu` permission to talk to the local Docker socket.' },
      ],
      expectedOutput: `Docker version 27.x.x
Docker Compose version v2.x.x`,
      outputExplanation: 'Docker Engine and Compose v2 are installed and usable by `ubuntu`.',
      whatThisDoes:
        'Installs the container runtime and enables passwordless socket access for the `ubuntu` deploy user.',
      verifyCommand: 'ssh -i ~/.ssh/dockerlearn-ec2.pem ubuntu@<EC2_PUBLIC_IP> "docker info --format {{.ServerVersion}}"',
      verifyOutput: '27.x.x',
      verifyExplanation: 'Confirms `ubuntu` communicates directly with `dockerd`.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Ubuntu EC2 runs Docker Engine + Compose v2 with `ubuntu` in `docker` group.',
        highlightLabel: 'Docker Installed',
      },
      doneWhen: [
        '`docker --version` and `docker compose version` succeed on EC2 without `sudo`.',
      ],
      keyTakeaways: [
        'Always re-login after `usermod -aG docker` so Linux refreshes group memberships.',
      ],
      nextStepHint: 'Configure `/etc/docker/daemon.json` log rotation before launching any containers.',
    },
    {
      id: 'p8-s4',
      title: 'Configure /etc/docker/daemon.json log rotation and restart',
      intro:
        'By default, Docker writes unbounded JSON container logs until your entire EC2 EBS volume fills up and crashes the server. Cap logs globally at 50 MB per container now.',
      goal: 'Write `/etc/docker/daemon.json` (`max-size: 10m`, `max-file: 5`) and restart `docker`.',
      whyItMatters:
        'A noisy crash loop will otherwise consume every gigabyte of root disk space overnight.',
      prerequisites: 'Docker Engine installed on EC2 from Step 03.',
      whereToRun: 'Inside your EC2 SSH shell (`ssh -i ~/.ssh/dockerlearn-ec2.pem ubuntu@<EC2_PUBLIC_IP>`).',
      language: 'json',
      filename: '/etc/docker/daemon.json',
      commandOrCode: `{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  }
}`,
      files: [
        {
          path: '/etc/docker/daemon.json',
          language: 'json',
          content: `{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  }
}`,
          explanation: [
            { lines: '"log-driver": "json-file"', note: 'Keeps `docker logs` working cleanly with structured JSON.' },
            { lines: '"max-size": "10m", "max-file": "5"', note: 'Rotates up to 5 x 10 MB files (50 MB max total per container).' },
          ],
        },
      ],
      commands: [
        {
          label: 'Write /etc/docker/daemon.json and restart Docker daemon',
          command: `sudo tee /etc/docker/daemon.json >/dev/null <<'EOF'
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  }
}
EOF
sudo systemctl restart docker`,
          explanation: 'Saves `/etc/docker/daemon.json` cleanly as root and reloads `dockerd`.',
          expectedOutput: '(Exits cleanly with status 0)',
        },
        {
          label: 'Verify Docker daemon reloaded logging driver',
          command: 'docker info --format "Logging={{.LoggingDriver}}" && cat /etc/docker/daemon.json',
          explanation: 'Confirms `json-file` is active and `/etc/docker/daemon.json` contains valid JSON.',
          expectedOutput: `Logging=json-file
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "5"
  }
}`,
        },
      ],
      commandBreakdown: [
        { token: 'max-size: "10m", max-file: "5"', meaning: 'Caps each container’s disk log usage at 50 MB.' },
      ],
      expectedOutput: 'Logging=json-file',
      outputExplanation: 'Every future container created on this EC2 instance inherits automatic 50 MB log rotation.',
      whatThisDoes:
        'Prevents runaway log growth from exhausting EBS disk space.',
      verifyCommand: 'sudo systemctl is-active docker',
      verifyOutput: 'active',
      verifyExplanation: 'Confirms `dockerd` restarted cleanly without JSON syntax errors.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: '`/etc/docker/daemon.json` caps logs at 5 x 10 MB per container.',
        highlightLabel: '50 MB Log Cap',
      },
      doneWhen: [
        '`/etc/docker/daemon.json` exists and `sudo systemctl is-active docker` outputs `active`.',
      ],
      checkpoint: {
        question: 'What is the maximum disk space ONE container can consume for logs with `max-size: "10m"` and `max-file: "5"`?',
        options: [
          '10 MB',
          '50 MB (5 rotated files x 10 MB each)',
          'Unlimited',
        ],
        correctIndex: 1,
        explanation: 'Docker keeps up to 5 rotated files of 10 MB each, deleting the oldest archive automatically.',
      },
      keyTakeaways: [
        'Configure `/etc/docker/daemon.json` log rotation before launching production containers.',
      ],
      nextStepHint: 'Create an encrypted SSH `docker context` on your laptop to manage EC2 remotely.',
    },
    {
      id: 'p8-s5',
      title: 'Create encrypted SSH docker context prod-ec2',
      intro:
        'Instead of manually SSHing into EC2 to type deploy commands or exposing insecure TCP 2375, create a local `docker context` that tunnels Docker CLI traffic over encrypted SSH.',
      goal: 'Add `~/.ssh/config` host entry (if needed for `.pem`), create `prod-ec2`, and verify `docker --context prod-ec2 version`.',
      whyItMatters:
        'All remote `docker` and `docker compose` commands run from your laptop through encrypted port 22 with zero extra ports opened.',
      prerequisites: 'EC2 SSH access verified and `ubuntu` in `docker` group.',
      whereToRun: 'Your local laptop terminal.',
      language: 'bash',
      commandOrCode: 'docker context create prod-ec2 --docker "host=ssh://ubuntu@<EC2_PUBLIC_IP>"',
      commands: [
        {
          label: 'Ensure SSH uses your .pem key automatically for <EC2_PUBLIC_IP>',
          command: `cat <<'EOF' >> ~/.ssh/config
Host <EC2_PUBLIC_IP>
  User ubuntu
  IdentityFile ~/.ssh/dockerlearn-ec2.pem
EOF`,
          windowsCommand: `Add-Content -Path "$env:USERPROFILE\\.ssh\\config" -Value "\`nHost <EC2_PUBLIC_IP>\`n  User ubuntu\`n  IdentityFile ~/.ssh/dockerlearn-ec2.pem"`,
          explanation: 'Teaches OpenSSH which `.pem` key belongs to `<EC2_PUBLIC_IP>` so `docker context` connects without prompting.',
          expectedOutput: '(Appended Host entry to ~/.ssh/config)',
        },
        {
          label: 'Create prod-ec2 Docker context',
          command: 'docker context create prod-ec2 --docker "host=ssh://ubuntu@<EC2_PUBLIC_IP>"',
          explanation: 'Registers remote context `prod-ec2` while leaving your local `default` context untouched.',
          expectedOutput: `prod-ec2
Successfully created context "prod-ec2"`,
        },
        {
          label: 'Test remote Docker Engine over SSH context',
          command: 'docker --context prod-ec2 version --format "Server={{.Server.Version}}"',
          explanation: 'Queries your remote EC2 Docker daemon over encrypted SSH port 22.',
          expectedOutput: 'Server=27.x.x',
        },
      ],
      commandBreakdown: [
        { token: 'docker context create prod-ec2', meaning: 'Saves a named remote Docker endpoint locally.' },
        { token: '--context prod-ec2', meaning: 'Targets EC2 explicitly per command without changing your global default context.' },
      ],
      expectedOutput: 'Server=27.x.x',
      outputExplanation: 'Your laptop CLI now speaks securely to EC2 `/var/run/docker.sock` over SSH.',
      whatThisDoes:
        'Establishes an encrypted remote management plane without opening Docker TCP sockets.',
      verifyCommand: 'docker context ls',
      verifyOutput: `NAME       DESCRIPTION                               DOCKER ENDPOINT
default *  Current DOCKER_HOST based configuration     ...
prod-ec2                                             ssh://ubuntu@<EC2_PUBLIC_IP>`,
      verifyExplanation: 'Confirms `default` remains active (`*`) and `prod-ec2` targets SSH.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Laptop CLI tunnels commands via SSH port 22 directly to EC2 `/var/run/docker.sock`.',
        highlightLabel: 'SSH Context Tunnel',
      },
      doneWhen: [
        '`docker --context prod-ec2 version` returns the EC2 server version.',
      ],
      troubleshooting: [
        {
          symptom: '`error during connect: ... Permission denied (publickey)` when using `--context prod-ec2`',
          cause: 'OpenSSH could not find your `.pem` key for `ubuntu@<EC2_PUBLIC_IP>`.',
          fix: 'Verify `IdentityFile` inside `~/.ssh/config` points to your exact `.pem` file path, or run `ssh-add ~/.ssh/dockerlearn-ec2.pem`.',
        },
      ],
      keyTakeaways: [
        'Prefer passing `--context prod-ec2` explicitly rather than switching your global default context.',
      ],
      nextStepHint: 'Build and push a tagged `linux/amd64` production image (`1.4.2`) to your container registry.',
    },
    {
      id: 'p8-s6',
      title: 'Build and push a tagged linux/amd64 image (1.4.2)',
      intro:
        'Small EC2 instances (`t3.micro` / `t3.small`) run out of RAM fast if you compile TypeScript or install npm packages directly on the server. Build for `linux/amd64` in CI or locally and push immutable version tag `1.4.2` (never `:latest`).',
      goal: 'Build and push `ghcr.io/<your-org>/api:1.4.2` targeting `linux/amd64`.',
      whyItMatters:
        'Building on an Apple Silicon Mac (`arm64`) without `--platform linux/amd64` crashes x86 EC2 servers with `exec format error`. Explicit tags enable deterministic upgrades and rollbacks.',
      prerequisites: 'A multi-stage API `Dockerfile` (like Project 07) and a GHCR/Docker Hub repository.',
      whereToRun: 'Your CI workflow runner or local buildx terminal (replace `<your-org>` with your GitHub username/org).',
      language: 'bash',
      commandOrCode: 'docker buildx build --platform linux/amd64 -t ghcr.io/<your-org>/api:1.4.2 --push .',
      commands: [
        {
          label: 'Log in to GHCR locally or in CI',
          command: 'echo "$GHCR_TOKEN" | docker login ghcr.io -u <your-org> --password-stdin',
          windowsCommand: '$env:GHCR_TOKEN | docker login ghcr.io -u <your-org> --password-stdin',
          explanation: 'Authenticates `docker buildx` to push to GitHub Container Registry without putting tokens in shell history.',
          expectedOutput: 'Login Succeeded',
        },
        {
          label: 'Build and push linux/amd64 tag 1.4.2',
          command: 'docker buildx build --platform linux/amd64 -t ghcr.io/<your-org>/api:1.4.2 --push .',
          explanation: 'Cross-compiles if needed for x86_64 (`linux/amd64`) and pushes immutable release `1.4.2`.',
          expectedOutput: `=> exporting to image
=> pushing manifest for ghcr.io/<your-org>/api:1.4.2
1.4.2: digest: sha256:88f4c1...`,
        },
      ],
      commandBreakdown: [
        { token: '--platform linux/amd64', meaning: 'Produces x86-64 binaries compatible with standard AWS EC2 instances.' },
        { token: ':1.4.2', meaning: 'Immutable release version tag (never `:latest`).' },
        { token: '--push', meaning: 'Uploads finished layers and manifest directly to GHCR.' },
      ],
      expectedOutput: 'pushing manifest for ghcr.io/<your-org>/api:1.4.2',
      outputExplanation: 'Version `1.4.2` is published and ready for EC2 to pull cleanly.',
      whatThisDoes:
        'Offloads compilation away from production EC2 and locks exact release bytes under tag `1.4.2`.',
      verifyCommand: 'docker buildx imagetools inspect ghcr.io/<your-org>/api:1.4.2',
      verifyOutput: `Name:      ghcr.io/<your-org>/api:1.4.2
MediaType: application/vnd.oci.image.manifest.v1+json
Platform:  linux/amd64`,
      verifyExplanation: 'Confirms the pushed manifest targets `linux/amd64`.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'CI/Buildx compiles `linux/amd64` and pushes immutable tag `:1.4.2` to GHCR.',
        highlightLabel: 'Push :1.4.2 (amd64)',
      },
      doneWhen: [
        '`ghcr.io/<your-org>/api:1.4.2` exists in your registry with `Platform: linux/amd64`.',
      ],
      troubleshooting: [
        {
          symptom: '`exec /usr/local/bin/node: exec format error` on EC2',
          cause: 'Image was built on `arm64` without `--platform linux/amd64` and deployed to an x86 EC2 host.',
          fix: 'Rebuild and push with `--platform linux/amd64` (or use `linux/arm64` if running AWS Graviton `t4g` instances).',
        },
      ],
      keyTakeaways: [
        'Always match `--platform` to your EC2 CPU architecture (`linux/amd64` for `t3.*`).',
        'Never deploy `:latest` in production; tag every release (`1.4.2`, `1.4.3`).',
      ],
      nextStepHint: 'Point your domain DNS `A` record (`app.example.com`) to `<EC2_PUBLIC_IP>`.',
    },
    {
      id: 'p8-s7',
      title: 'Point DNS A record to <EC2_PUBLIC_IP>',
      intro:
        'Caddy obtains free Let’s Encrypt TLS certificates automatically over port 80/443, but Let’s Encrypt only issues a certificate after verifying your domain’s DNS `A` record resolves to `<EC2_PUBLIC_IP>`.',
      goal: 'Create an `A` record for `app.example.com` pointing to `<EC2_PUBLIC_IP>` and verify propagation.',
      whyItMatters:
        'Deploying Caddy before DNS resolves causes ACME validation failures and Let’s Encrypt rate limits.',
      prerequisites: 'A domain you control (replace `app.example.com` with your real hostname) and `<EC2_PUBLIC_IP>`.',
      whereToRun: 'Your DNS provider dashboard (Route 53, Cloudflare, Namecheap) + local laptop terminal to verify.',
      language: 'bash',
      commandOrCode: 'dig +short app.example.com A',
      commands: [
        {
          label: 'Verify DNS A record resolves to <EC2_PUBLIC_IP>',
          command: 'dig +short app.example.com A',
          windowsCommand: 'Resolve-DnsName app.example.com -Type A | Select-Object Name, IPAddress',
          explanation: 'Queries public DNS to confirm `app.example.com` returns `<EC2_PUBLIC_IP>` before starting Caddy.',
          expectedOutput: '<EC2_PUBLIC_IP>',
          variesNote: 'Wait 1-5 minutes if DNS TTL propagation is still in flight; disable orange-cloud proxy initially if testing direct Caddy TLS.',
        },
      ],
      commandBreakdown: [
        { token: 'A record -> <EC2_PUBLIC_IP>', meaning: 'Maps hostname `app.example.com` to your EC2 instance IPv4 address.' },
      ],
      expectedOutput: '<EC2_PUBLIC_IP>',
      outputExplanation: 'Public DNS resolvers now direct traffic for `app.example.com` to your EC2 host.',
      whatThisDoes:
        'Ensures Let’s Encrypt ACME HTTP-01 / TLS-ALPN-01 challenges reach Caddy on your EC2 server.',
      verifyCommand: 'dig +short app.example.com A',
      verifyOutput: '<EC2_PUBLIC_IP>',
      verifyExplanation: 'Confirms DNS returns your exact EC2 public IP.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'DNS `A` record resolves `app.example.com` -> `<EC2_PUBLIC_IP>` for auto-TLS.',
        highlightLabel: 'DNS Ready',
      },
      doneWhen: [
        '`dig` / `Resolve-DnsName` returns `<EC2_PUBLIC_IP>` for your domain.',
      ],
      keyTakeaways: [
        'Always verify DNS propagation before booting an auto-TLS proxy.',
      ],
      nextStepHint: 'Create `.env.prod`, `Caddyfile`, and `compose.prod.yaml` with unexposed Postgres and Caddy HTTPS.',
    },
    {
      id: 'p8-s8',
      title: 'Write .env.prod, Caddyfile, and compose.prod.yaml',
      intro:
        'Define the full production stack: `caddy:2-alpine` terminating HTTPS on `:80/:443` with persistent `caddy_data`, `api` pulling pinned `${APP_TAG}`, and `postgres:16-alpine` completely unexposed with `pg_isready` healthchecks.',
      goal: 'Create `.env.prod` (from `.env.prod.example`), `Caddyfile`, and `compose.prod.yaml` inside `/opt/app` on EC2 (or your deploy folder).',
      whyItMatters:
        'Persisting `caddy_data:/data` ensures Let’s Encrypt certificates survive container recreations, preventing rate-limit lockouts.',
      prerequisites: 'DNS resolving to `<EC2_PUBLIC_IP>` and image pushed in Step 06.',
      whereToRun: 'Save `.env.prod` on EC2 (`/opt/app/.env.prod`) and keep `compose.prod.yaml` + `Caddyfile` in your deploy directory (sync or save inside `/opt/app/` on EC2 and locally if running `compose` via context).',
      language: 'yaml',
      filename: 'compose.prod.yaml',
      commandOrCode: `services:
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    depends_on:
      - api

  api:
    image: ghcr.io/<your-org>/api:\${APP_TAG}
    restart: unless-stopped
    env_file: .env.prod
    environment:
      PORT: 3000
      DATABASE_URL: postgres://\${POSTGRES_USER}:\${POSTGRES_PASSWORD}@db:5432/\${POSTGRES_DB}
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
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER} -d \${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 15s

volumes:
  caddy_data:
  caddy_config:
  pgdata_prod:`,
      files: [
        {
          path: '.env.prod.example',
          language: 'text',
          content: `APP_TAG=1.4.2
DOMAIN=app.example.com
POSTGRES_USER=app
POSTGRES_PASSWORD=replace_with_strong_random_secret
POSTGRES_DB=app`,
          explanation: [
            { lines: 'APP_TAG=1.4.2', note: 'Pinned semantic version tag updated cleanly on each release.' },
            { lines: 'POSTGRES_PASSWORD', note: 'Copy to `.env.prod` on EC2 and generate a strong random password (`openssl rand -hex 24`).' },
          ],
        },
        {
          path: 'Caddyfile',
          language: 'text',
          content: `{$DOMAIN:app.example.com} {
  encode zstd gzip
  reverse_proxy api:3000
}`,
          explanation: [
            { lines: '{$DOMAIN:app.example.com}', note: 'Reads `DOMAIN` from environment/env_file and provisions automatic Let’s Encrypt HTTPS.' },
            { lines: 'reverse_proxy api:3000', note: 'Forwards decrypted traffic over Docker’s private Compose bridge to `api:3000`.' },
          ],
        },
        {
          path: 'compose.prod.yaml',
          language: 'yaml',
          content: `services:
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    depends_on:
      - api

  api:
    image: ghcr.io/<your-org>/api:\${APP_TAG}
    restart: unless-stopped
    env_file: .env.prod
    environment:
      PORT: 3000
      DATABASE_URL: postgres://\${POSTGRES_USER}:\${POSTGRES_PASSWORD}@db:5432/\${POSTGRES_DB}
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
      test: ["CMD-SHELL", "pg_isready -U \${POSTGRES_USER} -d \${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 15s

volumes:
  caddy_data:
  caddy_config:
  pgdata_prod:`,
          explanation: [
            { lines: 'caddy:2-alpine', note: 'Publishes only 80/443; `api` and `db` expose zero host ports.' },
            { lines: 'caddy_data:/data', note: 'Persists TLS certificates across deploys.' },
            { lines: 'restart: unless-stopped', note: 'Recovers automatically after crashes or EC2 reboots.' },
          ],
        },
      ],
      commands: [
        {
          label: 'Create /opt/app on EC2 and copy production config files',
          command: 'ssh ubuntu@<EC2_PUBLIC_IP> "sudo mkdir -p /opt/app && sudo chown ubuntu:ubuntu /opt/app" && scp Caddyfile compose.prod.yaml .env.prod ubuntu@<EC2_PUBLIC_IP>:/opt/app/',
          explanation: 'Creates `/opt/app` on EC2 and securely copies `Caddyfile`, `compose.prod.yaml`, and `.env.prod` onto the server.',
          expectedOutput: `Caddyfile         100%
compose.prod.yaml 100%
.env.prod         100%`,
        },
        {
          label: 'Lock permissions on .env.prod on EC2',
          command: 'ssh ubuntu@<EC2_PUBLIC_IP> "chmod 600 /opt/app/.env.prod"',
          explanation: 'Ensures only `ubuntu` can read database secrets in `.env.prod`.',
          expectedOutput: '(Exits cleanly with status 0)',
        },
      ],
      commandBreakdown: [
        { token: 'caddy_data:/data', meaning: 'Preserves Let’s Encrypt certificates safely across container updates.' },
        { token: 'env_file: .env.prod', meaning: 'Supplies secrets and `${DOMAIN}` / `${APP_TAG}` values.' },
      ],
      expectedOutput: 'Caddyfile, compose.prod.yaml, and .env.prod saved with 0600 permissions',
      outputExplanation: 'Production Compose stack and Caddy HTTPS proxy configuration are ready on EC2.',
      whatThisDoes:
        'Wires Caddy TLS termination, pinned API image tags, and unexposed Postgres 16 onto a single Compose bridge.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Caddy (:80/:443) -> `api:${APP_TAG}` -> healthy unexposed `postgres:16-alpine`.',
        highlightLabel: 'Prod Compose Ready',
      },
      doneWhen: [
        '`.env.prod`, `Caddyfile`, and `compose.prod.yaml` exist in `/opt/app` on EC2 (and locally if using `--env-file .env.prod`).',
        '`db` has NO `ports:` mapping.',
      ],
      keyTakeaways: [
        'Keep production databases off host ports (`ports:` omitted on `db`).',
        'Always mount `caddy_data:/data` to avoid Let’s Encrypt rate limits.',
      ],
      nextStepHint: 'Authenticate read-only to GHCR on EC2 and deploy `compose.prod.yaml`.',
    },
    {
      id: 'p8-s9',
      title: 'Deploy compose.prod.yaml on EC2 via SSH context',
      intro:
        'Log in to GHCR on EC2 with a scoped read-only token (`packages:read`) via `--password-stdin`, pull images cleanly, and start the stack.',
      goal: 'Authenticate EC2 read-only to GHCR and run `docker compose -f compose.prod.yaml --env-file .env.prod up -d`.',
      whyItMatters:
        'Using `--password-stdin` keeps registry tokens out of shell history, and using a `read-only` token limits blast radius if EC2 were compromised.',
      prerequisites: 'Scoped read-only token in `$GHCR_READ_TOKEN` and config files in `/opt/app` on EC2 (plus local copies or run over SSH).',
      whereToRun: 'Your laptop terminal using `--context prod-ec2` in your local deploy folder holding `compose.prod.yaml`, `Caddyfile`, and `.env.prod` (or inside `/opt/app` on EC2).',
      language: 'bash',
      commandOrCode: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait --remove-orphans',
      commands: [
        {
          label: 'Log in to GHCR on EC2 using --password-stdin',
          command: 'echo "$GHCR_READ_TOKEN" | docker --context prod-ec2 login ghcr.io -u deploy-readonly --password-stdin',
          windowsCommand: '$env:GHCR_READ_TOKEN | docker --context prod-ec2 login ghcr.io -u deploy-readonly --password-stdin',
          explanation: 'Stores read-only GHCR credentials on EC2 safely without exposing the token in `ps` or bash history.',
          expectedOutput: 'Login Succeeded',
        },
        {
          label: 'Pre-pull images and start production stack',
          command: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod pull && docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait --remove-orphans',
          windowsCommand: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod pull; docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait --remove-orphans',
          explanation: 'Downloads `caddy`, `api:1.4.2`, and `postgres:16-alpine` layers first, then starts `db` -> `api` -> `caddy`.',
          expectedOutput: `[+] Pulling 3/3
 ✔ db Pulled
 ✔ api Pulled
 ✔ caddy Pulled
[+] Running 4/4
 ✔ Network app_default     Created
 ✔ Container app-db-1      Healthy
 ✔ Container app-api-1     Started
 ✔ Container app-caddy-1   Started`,
        },
      ],
      commandBreakdown: [
        { token: '--env-file .env.prod', meaning: 'Supplies `${APP_TAG}` and `${POSTGRES_*}` variable interpolation to Compose.' },
        { token: 'up -d --wait --remove-orphans', meaning: 'Starts containers detached, waits for `db` health, and removes stale orphan services.' },
      ],
      expectedOutput: `✔ Container app-db-1      Healthy
 ✔ Container app-api-1     Started
 ✔ Container app-caddy-1   Started`,
      outputExplanation: 'All three production services are running on EC2 with Caddy obtaining a TLS certificate.',
      whatThisDoes:
        'Launches the full HTTPS production stack remotely over your encrypted SSH Docker context.',
      verifyCommand: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod ps',
      verifyOutput: `NAME          IMAGE                         SERVICE   STATUS
app-api-1     ghcr.io/<your-org>/api:1.4.2  api       Up 10 seconds
app-caddy-1   caddy:2-alpine                caddy     Up 10 seconds
app-db-1      postgres:16-alpine            db        Up 20 seconds (healthy)`,
      verifyExplanation: 'Confirms all three containers are Up and `db` is healthy.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'EC2 pulls tagged `:1.4.2` + `caddy` + `postgres` and starts stack cleanly.',
        highlightLabel: '3/3 Prod Deployed',
      },
      doneWhen: [
        '`app-db-1`, `app-api-1`, and `app-caddy-1` all report `Up` on EC2.',
      ],
      keyTakeaways: [
        'Always pipe registry credentials via `--password-stdin`.',
      ],
      nextStepHint: 'Verify live HTTPS `HTTP/2 200`, inspect the TLS certificate, and check `docker stats`.',
    },
    {
      id: 'p8-s10',
      title: 'Verify HTTPS /health, TLS certificate, and stats',
      intro:
        'Confirm your public domain responds over HTTPS with a valid Let’s Encrypt certificate and check container memory headroom on EC2.',
      goal: 'Run `curl -I https://app.example.com/health`, inspect TLS issuer details, and view `docker --context prod-ec2 stats --no-stream`.',
      whyItMatters:
        'Validating real TLS handshakes and RAM usage right after deployment catches certificate or OOM issues before users hit them.',
      prerequisites: 'Production stack running from Step 09.',
      whereToRun: 'Your local laptop terminal.',
      language: 'bash',
      commandOrCode: 'curl -I https://app.example.com/health && docker --context prod-ec2 stats --no-stream',
      commands: [
        {
          label: 'Verify HTTPS response and TLS certificate details',
          command: 'curl -vI https://app.example.com/health 2>&1 | grep -E "HTTP/|subject:|issuer:|expire date:"',
          windowsCommand: 'curl.exe -I https://app.example.com/health',
          explanation: 'Checks TLS certificate issuance (Let’s Encrypt) and `HTTP/2 200` status from `/health`.',
          expectedOutput: `*  subject: CN=app.example.com
*  expire date: ...
*  issuer: C=US; O=Let's Encrypt; CN=...
HTTP/2 200`,
          variesNote: 'Substitute your real domain for `app.example.com`; initial cert issuance can take 5-15 seconds on first boot.',
        },
        {
          label: 'Check container CPU & RAM headroom on EC2',
          command: 'docker --context prod-ec2 stats --no-stream',
          explanation: 'Takes a single snapshot of CPU and memory consumption across `caddy`, `api`, and `db`.',
          expectedOutput: `NAME          CPU %   MEM USAGE / LIMIT     MEM %
app-caddy-1   0.10%   22MiB / 1.92GiB       1.1%
app-api-1     0.25%   64MiB / 1.92GiB       3.3%
app-db-1      0.40%   98MiB / 1.92GiB       5.0%`,
        },
      ],
      commandBreakdown: [
        { token: 'curl -vI https://app.example.com/health', meaning: 'Performs a full TLS handshake and prints certificate metadata + response headers.' },
        { token: 'docker stats --no-stream', meaning: 'Reports live container resource consumption once and exits.' },
      ],
      expectedOutput: `HTTP/2 200
app-api-1  ~64MiB`,
      outputExplanation: 'Automatic HTTPS TLS is active and total RAM usage sits comfortably under limit.',
      whatThisDoes:
        'Verifies end-to-end encrypted traffic (`Browser -> Caddy :443 -> api:3000 -> db:5432`) and host stability.',
      verifyCommand: 'curl -s -o /dev/null -w "%{http_code}\n" https://app.example.com/health',
      verifyOutput: '200',
      verifyExplanation: 'Prints clean HTTP status `200`.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'HTTPS :443 (`Let’s Encrypt` TLS) -> `caddy` -> `api:3000` -> healthy `db` verified.',
        highlightLabel: 'HTTPS 200 OK',
      },
      doneWhen: [
        '`https://app.example.com/health` returns `HTTP/2 200` with a valid Let’s Encrypt certificate.',
        '`docker stats` shows healthy memory headroom.',
      ],
      troubleshooting: [
        {
          symptom: 'TLS handshake fails or Caddy logs `ACME challenge failed`',
          cause: 'Security Group port 80/443 closed or DNS `A` record not yet pointing to `<EC2_PUBLIC_IP>`.',
          fix: 'Verify Step 01 and Step 07, then check `docker --context prod-ec2 logs app-caddy-1`.',
        },
      ],
      keyTakeaways: [
        'Caddy automates TLS issuance and renewal with zero cron jobs when port 80/443 and `caddy_data` are configured.',
      ],
      nextStepHint: 'Practice a zero-DB-restart release upgrade by bumping `APP_TAG` from `1.4.2` to `1.4.3`.',
    },
    {
      id: 'p8-s11',
      title: 'Ship a zero-DB-restart release update (APP_TAG=1.4.3)',
      intro:
        'Never run `docker compose down && up` for a routine API release, because that takes your database offline unnecessarily. Pre-pull `1.4.3` and run `up -d` directly so Compose swaps ONLY `api`.',
      goal: 'Update `APP_TAG=1.4.3` in `.env.prod`, pull `api`, and apply `up -d --wait` while `db` stays running uninterrupted.',
      whyItMatters:
        'Compose compares container configuration hashes and leaves unchanged services (`db` and `caddy`) running untouched.',
      prerequisites: 'Release `1.4.3` pushed to `ghcr.io/<your-org>/api:1.4.3`.',
      whereToRun: 'Your local laptop terminal using `--context prod-ec2`.',
      language: 'bash',
      commandOrCode: 'APP_TAG=1.4.3 docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod pull api && APP_TAG=1.4.3 docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait',
      commands: [
        {
          label: 'Update APP_TAG=1.4.3 in .env.prod (locally and on EC2)',
          command: 'sed -i.bak "s/^APP_TAG=.*/APP_TAG=1.4.3/" .env.prod && rm -f .env.prod.bak',
          windowsCommand: '(Get-Content .env.prod) -replace "^APP_TAG=.*", "APP_TAG=1.4.3" | Set-Content .env.prod',
          explanation: 'Updates the pinned release tag inside `.env.prod` cleanly to `1.4.3`.',
          expectedOutput: '(Updated APP_TAG=1.4.3 in .env.prod)',
        },
        {
          label: 'Pre-pull api:1.4.3 then apply rolling swap',
          command: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod pull api && docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait',
          windowsCommand: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod pull api; docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait',
          explanation: 'Pre-fetches `1.4.3` layers while `1.4.2` keeps serving traffic, then recreates ONLY `app-api-1`.',
          expectedOutput: `[+] Pulling 1/1
 ✔ api Pulled
[+] Running 3/3
 ✔ Container app-db-1     Running
 ✔ Container app-api-1    Started
 ✔ Container app-caddy-1  Running`,
          outputAnnotations: [
            { match: 'Container app-db-1     Running', note: 'Unchanged: Postgres did NOT restart during the API upgrade.' },
            { match: 'Container app-api-1    Started', note: 'Recreated cleanly onto tag `1.4.3`.' },
          ],
        },
      ],
      commandBreakdown: [
        { token: 'compose ... pull api', meaning: 'Downloads new image layers before touching running containers.' },
        { token: 'compose ... up -d --wait', meaning: 'Recreates strictly modified services (`api`) and leaves `db` and `caddy` running.' },
      ],
      expectedOutput: `✔ Container app-db-1     Running
✔ Container app-api-1    Started
✔ Container app-caddy-1  Running`,
      outputExplanation: 'Notice `db-1` and `caddy-1` show `Running` (untouched) while only `api-1` restarted.',
      whatThisDoes:
        'Minimizes deploy downtime to ~1 second and eliminates database connection drops.',
      verifyCommand: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod ps',
      verifyOutput: `NAME          IMAGE                         STATUS
app-api-1     ghcr.io/<your-org>/api:1.4.3  Up 6 seconds
app-caddy-1   caddy:2-alpine                Up 12 minutes
app-db-1      postgres:16-alpine            Up 12 minutes (healthy)`,
      verifyExplanation: 'Confirms `app-db-1` uptime stayed 12 minutes while `app-api-1` updated to `1.4.3`.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: '`api` swaps to `:1.4.3` cleanly while `db` and `caddy` stay online uninterrupted.',
        highlightLabel: 'Zero-DB-Restart',
      },
      doneWhen: [
        '`app-api-1` runs `:1.4.3` while `app-db-1` kept its original uptime.',
      ],
      checkpoint: {
        question: 'When ONLY `APP_TAG` changes from `1.4.2` to `1.4.3`, what happens to `app-db-1` during `docker compose up -d`?',
        options: [
          'Compose recreates `app-db-1` on every deploy.',
          'Compose detects `db` config & image did not change and leaves `app-db-1` running untouched.',
          'Compose stops `db` for 60 seconds.',
        ],
        correctIndex: 1,
        explanation: 'Compose hashes each service configuration and recreates strictly services whose definition changed.',
      },
      keyTakeaways: [
        'Pre-pulling new image layers before `up -d` minimizes swap downtime.',
      ],
      nextStepHint: 'Practice an instant immutable tag rollback back to `APP_TAG=1.4.2`.',
    },
    {
      id: 'p8-s12',
      title: 'Execute an instant tag rollback (APP_TAG=1.4.2)',
      intro:
        'Suppose `1.4.3` introduces a regression in production. Because `1.4.2` is an immutable registry tag whose layers are already cached on EC2, rolling back takes one command and ~1 second.',
      goal: 'Switch `APP_TAG=1.4.2` back and run `up -d --wait`, keeping `db` running untouched.',
      whyItMatters:
        'Immutable version tags make rollbacks fast, reliable, and free of emergency rebuilds.',
      prerequisites: 'Step 11 completed (`1.4.3` deployed).',
      whereToRun: 'Your local laptop terminal using `--context prod-ec2`.',
      language: 'bash',
      commandOrCode: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait',
      commands: [
        {
          label: 'Revert APP_TAG=1.4.2 in .env.prod',
          command: 'sed -i.bak "s/^APP_TAG=.*/APP_TAG=1.4.2/" .env.prod && rm -f .env.prod.bak',
          windowsCommand: '(Get-Content .env.prod) -replace "^APP_TAG=.*", "APP_TAG=1.4.2" | Set-Content .env.prod',
          explanation: 'Restores the previous known-good release tag `1.4.2`.',
          expectedOutput: '(Updated APP_TAG=1.4.2 in .env.prod)',
        },
        {
          label: 'Roll back api instantly to 1.4.2',
          command: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait && docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod images',
          windowsCommand: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod up -d --wait; docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod images',
          explanation: 'Swaps `app-api-1` back onto cached `1.4.2` layers immediately without rebuilding or touching `db`.',
          expectedOutput: `[+] Running 3/3
 ✔ Container app-db-1     Running
 ✔ Container app-api-1    Started
 ✔ Container app-caddy-1  Running
CONTAINER     REPOSITORY                TAG
app-api-1     ghcr.io/<your-org>/api    1.4.2
app-caddy-1   caddy                     2-alpine
app-db-1      postgres                  16-alpine`,
        },
      ],
      commandBreakdown: [
        { token: 'APP_TAG=1.4.2 + up -d', meaning: 'Restores the exact previous immutable image digest.' },
      ],
      expectedOutput: `app-api-1  ghcr.io/<your-org>/api  1.4.2`,
      outputExplanation: 'Service `api` reverted cleanly to `1.4.2` while `db` and `caddy` stayed online.',
      whatThisDoes:
        'Executes a deterministic rollback using cached immutable image layers.',
      verifyCommand: 'curl -I https://app.example.com/health',
      verifyOutput: 'HTTP/2 200',
      verifyExplanation: 'Confirms rolled-back `1.4.2` serves healthy HTTPS responses.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Instant rollback switches `api` back to cached `:1.4.2` with zero DB restart.',
        highlightLabel: 'Rollback to :1.4.2',
      },
      doneWhen: [
        '`docker --context prod-ec2 compose ... images` shows `api` back on tag `1.4.2`.',
        '`https://app.example.com/health` returns `HTTP/2 200`.',
      ],
      keyTakeaways: [
        'Immutable semantic tags (`1.4.2` / `1.4.3`) turn emergency rollbacks into a 1-second `up -d` command.',
      ],
      nextStepHint: 'Clean up AWS resources and local context when finished experimenting so you avoid surprise cloud charges.',
    },
    {
      id: 'p8-s13',
      title: 'AWS cost and cleanup reminder',
      intro:
        'Running EC2 instances, attached EBS volumes, and unattached Elastic IPs accrue hourly AWS charges even when idle. Tear down test resources cleanly once you finish this lab.',
      goal: 'Stop the Compose stack, remove the local `prod-ec2` Docker context, and stop/terminate the EC2 instance plus release any Elastic IP in AWS.',
      whyItMatters:
        'Unattached Elastic IPs and idle EC2 VMs are the #1 source of unexpected cloud bills after tutorials.',
      prerequisites: 'Finished testing deployment and rollback in Steps 09 through 12.',
      whereToRun: 'Your local laptop terminal + AWS EC2 Console.',
      language: 'bash',
      commandOrCode: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod down && docker context rm prod-ec2',
      commands: [
        {
          label: 'Stop production containers on EC2 and remove local SSH context',
          command: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod down && docker context rm prod-ec2',
          windowsCommand: 'docker --context prod-ec2 compose -f compose.prod.yaml --env-file .env.prod down; docker context rm prod-ec2',
          explanation: 'Shuts down `caddy`, `api`, and `db` cleanly, then removes the local `prod-ec2` context.',
          expectedOutput: `[+] Running 4/4
 ✔ Container app-caddy-1  Removed
 ✔ Container app-api-1    Removed
 ✔ Container app-db-1     Removed
 ✔ Network app_default    Removed
prod-ec2`,
        },
        {
          label: 'AWS Console cleanup checklist (avoid ongoing billing)',
          command: '# In AWS Console -> EC2:\n# 1. Instances -> Instance state -> Terminate instance (or Stop)\n# 2. Network & Security -> Elastic IPs -> Disassociate & Release Elastic IP\n# 3. Elastic Block Store -> Volumes -> Verify test EBS volumes deleted',
          explanation: 'Note: AWS bills for unattached Elastic IPs and stopped EBS volumes, so terminate test instances and release unused Elastic IPs.',
          expectedOutput: '(EC2 instance terminated and Elastic IP released in AWS Console)',
        },
      ],
      commandBreakdown: [
        { token: 'docker context rm prod-ec2', meaning: 'Removes the saved SSH context from your laptop.' },
        { token: 'Terminate EC2 + Release Elastic IP', meaning: 'Stops all hourly compute, IP, and EBS storage billing in AWS.' },
      ],
      expectedOutput: 'prod-ec2 context removed; AWS resources terminated/released',
      outputExplanation: 'Local CLI and AWS account are clean with no idle infrastructure billing.',
      whatThisDoes:
        'Shuts down the lab stack cleanly and reminds you to release chargeable AWS compute, IP, and volume resources.',
      verifyCommand: 'docker context ls',
      verifyOutput: `NAME       DESCRIPTION
default *  Current DOCKER_HOST based configuration`,
      verifyExplanation: 'Confirms `prod-ec2` was removed and your CLI points safely back to `default`.',
      cleanup: 'Double-check AWS Billing / EC2 Dashboard after 5 minutes to confirm 0 running instances and 0 unattached Elastic IPs.',
      whatsHappeningInside: {
        kind: 'ec2-prod',
        caption: 'Stack stopped, `prod-ec2` context removed, and AWS EC2/Elastic IP cleaned up.',
        highlightLabel: 'AWS Clean Teardown',
      },
      doneWhen: [
        '`prod-ec2` context is removed locally.',
        'EC2 instance is stopped/terminated and any unused Elastic IP is released in AWS Console.',
      ],
      keyTakeaways: [
        'Always verify EC2 instances AND Elastic IPs + EBS volumes are released after cloud labs.',
      ],
    },
  ],
};
