import type { GuidedProject } from './types';

export const PROJECT_01: GuidedProject = {
  id: 'lab-01',
  slug: 'nginx',
  number: '01',
  title: 'Running your first Nginx container',
  level: 'Beginner',
  summary:
    'Verify your Docker Engine, pull an official Nginx image, run it detached with host port mapping, inspect live logs, edit a page in the writable layer, compare bind mounts, and clean up safely.',
  outcomeSummary:
    'You verified Docker Engine health, served live web traffic from an isolated nginx:alpine container on port 8080, observed Copy-on-Write isolation vs host bind mounts, inspected image layers, and cleaned up without port conflicts.',
  estimatedMinutes: 25,
  learningObjectives: [
    'Verify Docker CLI and daemon connectivity before launching containers.',
    'Pull read-only OCI image layers from Docker Hub into your local daemon cache.',
    'Publish a container port with -p 8080:80 so your browser and curl can reach Nginx.',
    'Inspect stdout logs, container metadata, image layer history, Copy-on-Write edits, and bind mounts.',
  ],
  prerequisites: ['Docker Desktop (Windows/macOS) or Docker Engine (Linux) installed and running'],
  relatedDoc: '/docs/docker-containers/container-creation-flow',
  finalConcepts: [
    'Separating read-only cached images from disposable running containers',
    'Port mapping syntax (-p HOST_PORT:CONTAINER_PORT)',
    'Streaming container stdout/stderr logs with docker logs',
    'Copy-on-Write (CoW) isolation vs persistent host bind mounts',
    'Inspecting container JSON state and image layer history',
  ],
  steps: [
    {
      id: 'p1-s1',
      title: 'Check that Docker CLI and Engine are running',
      intro:
        'Docker uses a client-server architecture: the `docker` CLI command you type sends API requests to the background `dockerd` daemon that manages images and containers. Checking both early prevents confusing connection errors later.',
      goal: 'Confirm your Docker CLI can reach the running Docker Engine daemon and inspect its storage driver.',
      whyItMatters:
        'Almost every beginner Docker failure comes from the daemon not running yet. Checking `docker version` and `docker info` takes five seconds and confirms your local runtime is healthy.',
      prerequisites: 'Docker Desktop started (macOS/Windows) or `docker.service` active (Linux).',
      whereToRun: 'Your local terminal (macOS Terminal, Linux shell, or Windows PowerShell).',
      language: 'bash',
      beforeYouStart: [
        'Open Docker Desktop on Windows or macOS and wait until the status bar says Engine running.',
        'Open a fresh terminal window (PowerShell on Windows, Terminal on macOS/Linux).',
      ],
      commandOrCode: 'docker version && docker info --format "Server={{.ServerVersion}} Driver={{.Driver}} Containers={{.Containers}} Images={{.Images}}"',
      commandBreakdown: [
        { token: 'docker version', meaning: 'Prints both Client (CLI) and Server (daemon) version numbers and architectures.' },
        { token: 'docker info', meaning: 'Displays host-level daemon metrics including storage driver, CPUs, memory, and image counts.' },
        { token: '--format "..."', meaning: 'Uses a Go template to print only the key daemon fields cleanly.' },
      ],
      commands: [
        {
          label: 'Verify Docker CLI and Engine versions',
          command: 'docker version',
          explanation: 'Checks that both the CLI client and the background Engine server respond cleanly.',
          breakdown: [
            { token: 'Client', meaning: 'The `docker` binary running in your terminal.' },
            { token: 'Server: Docker Engine', meaning: 'The background daemon building images and running Linux containers.' },
          ],
          expectedOutput: `Client:
 Version:           27.5.1
 API version:       1.47
 Go version:        go1.22.11
 OS/Arch:           linux/amd64
 Context:           default

Server: Docker Engine - Community
 Engine:
  Version:          27.5.1
  API version:      1.47 (minimum version 1.24)
  OS/Arch:          linux/amd64`,
          outputAnnotations: [
            { match: 'Client:', note: 'Confirms the `docker` CLI binary is on your PATH.' },
            { match: 'Server: Docker Engine', note: 'Proves the daemon is running and reachable over the Docker socket.' },
          ],
          variesNote: 'Your Version (for example 27.x or 28.x) and OS/Arch (such as darwin/arm64 on Apple Silicon or windows/amd64 client) will reflect your machine.',
        },
        {
          label: 'Inspect daemon storage driver and resource counts',
          command: 'docker info --format "Server={{.ServerVersion}} Driver={{.Driver}} Containers={{.Containers}} Images={{.Images}}"',
          explanation: 'Prints a concise summary of the daemon storage backend and current container/image inventory.',
          expectedOutput: 'Server=27.5.1 Driver=overlay2 Containers=0 Images=0',
          outputAnnotations: [
            { match: 'Driver=overlay2', note: 'Shows the Copy-on-Write union filesystem driver (overlay2 or overlayfs) backing container layers.' },
            { match: 'Containers=0', note: 'Confirms how many containers currently exist on your host.' },
          ],
          variesNote: 'Recent Docker Desktop builds may report `Driver=overlayfs` (containerd image store), and your existing container/image counts may be non-zero.',
        },
      ],
      expectedOutput: `Client: Docker Engine 27.5.1
Server: Docker Engine 27.5.1
Server=27.5.1 Driver=overlay2 Containers=0 Images=0`,
      outputExplanation:
        'Seeing both `Client` and `Server` sections proves your terminal can talk to `dockerd`, and `Driver=overlay2` (or `overlayfs`) confirms layered Copy-on-Write storage is ready.',
      whatThisDoes:
        'Sends two read-only HTTP-over-socket requests (`/_ping` / `/version` and `/info`) from the CLI to the Docker daemon without modifying any images or containers.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Docker CLI communicates over the local socket with Docker Engine (dockerd), which manages images and overlay storage.',
        highlightLabel: 'Engine Ready',
      },
      doneWhen: [
        'Both `Client` and `Server` appear in `docker version` output without daemon connection errors.',
        '`docker info` prints a valid `Server=` version and `Driver=` (`overlay2` or `overlayfs`).',
      ],
      troubleshooting: [
        {
          symptom: 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock (or npipe:////./pipe/docker_engine)',
          cause: 'Docker Desktop is not running, or the Linux systemd docker service is stopped.',
          fix: 'Launch Docker Desktop and wait for the green status indicator, or run `sudo systemctl start docker` on Linux.',
        },
        {
          symptom: 'permission denied while trying to connect to the Docker daemon socket on Linux',
          cause: 'Your Linux user is not a member of the `docker` group.',
          fix: 'Run `sudo usermod -aG docker $USER`, then log out and log back in (or run `newgrp docker`).',
        },
      ],
      keyTakeaways: [
        'The `docker` CLI is only a client; the `dockerd` daemon does the actual container work.',
        'Checking `docker version` first separates daemon startup issues from image or syntax errors.',
      ],
      nextStepHint: 'Now that Docker Engine is confirmed healthy, pull the official `nginx:alpine` image.',
    },
    {
      id: 'p1-s2',
      title: 'Pull the nginx:alpine image from Docker Hub',
      intro:
        'Before Docker can launch an Nginx web server, it needs the Nginx image cached locally. Think of an image as an immutable blueprint holding Alpine Linux libraries, the Nginx binary, and default HTML files.',
      goal: 'Download the compact `nginx:alpine` image layers into your local Docker image store.',
      whyItMatters:
        'Pulling explicitly with `docker pull` separates downloading artifacts from starting containers and highlights why picking `:alpine` saves bandwidth and disk space.',
      prerequisites: 'Step 01 completed (Docker Engine running and internet access available).',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Verify you have internet connectivity to `registry-1.docker.io` (Docker Hub).',
      ],
      commandOrCode: 'docker pull nginx:alpine',
      commandBreakdown: [
        { token: 'docker pull', meaning: 'Instructs `dockerd` to download image manifest and compressed layers from a registry.' },
        { token: 'nginx', meaning: 'Official Docker Hub library repository for the Nginx web server.' },
        { token: ':alpine', meaning: 'Tag selecting the minimal Alpine Linux variant (~43 MB vs ~190 MB Debian).' },
      ],
      commands: [
        {
          label: 'Download nginx:alpine from Docker Hub',
          command: 'docker pull nginx:alpine',
          explanation: 'Fetches the multi-architecture manifest and extracts each read-only layer into local image storage.',
          expectedOutput: `alpine: Pulling from library/nginx
4abcf2066143: Pull complete
21f5c3e1a9d0: Pull complete
8d4e7f2b1c3a: Pull complete
Digest: sha256:6d9b8f3c4e21a8b9d0c1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3
Status: Downloaded newer image for nginx:alpine
docker.io/library/nginx:alpine`,
          outputAnnotations: [
            { match: 'Pull complete', note: 'Each line represents an independent compressed filesystem layer verified and unpacked.' },
            { match: 'Digest: sha256:', note: 'Cryptographic content hash uniquely identifying this exact build of `nginx:alpine`.' },
            { match: 'Status: Downloaded newer image', note: 'Confirms all layers are now stored locally (or `Image is up to date` if already pulled).' },
          ],
          variesNote: 'Layer IDs, Digest SHA-256 hash, and line count change whenever Nginx publishes a newer `:alpine` build.',
        },
        {
          label: 'Confirm the image is stored locally',
          command: 'docker images nginx:alpine',
          explanation: 'Lists only images matching repository `nginx` and tag `alpine` in your local cache.',
          expectedOutput: `REPOSITORY   TAG      IMAGE ID       CREATED       SIZE
nginx        alpine   a1b2c3d4e5f6   2 weeks ago   47.2MB`,
          outputAnnotations: [
            { match: 'IMAGE ID', note: 'Short 12-character prefix of the image config SHA-256 digest.' },
            { match: '47.2MB', note: 'Total unpacked size on disk, roughly 4x smaller than standard Debian-based `nginx:latest`.' },
          ],
          variesNote: 'Exact `IMAGE ID`, `CREATED`, and `SIZE` (typically 43 to 52 MB depending on architecture) vary by release.',
        },
      ],
      expectedOutput: `Status: Downloaded newer image for nginx:alpine
REPOSITORY   TAG      IMAGE ID       CREATED       SIZE
nginx        alpine   a1b2c3d4e5f6   2 weeks ago   47.2MB`,
      outputExplanation:
        'Docker pulled the read-only layers and registered `nginx:alpine` locally. Nothing is running yet because an image is strictly a static template.',
      whatThisDoes:
        'The daemon queries Docker Hub for the `nginx:alpine` manifest matching your CPU architecture (`amd64` or `arm64`), downloads each layer blob over HTTPS, verifies checksums, and indexes them in the local image store.',
      verifyCommand: 'docker images nginx:alpine',
      verifyOutput: `REPOSITORY   TAG      IMAGE ID       CREATED       SIZE
nginx        alpine   a1b2c3d4e5f6   2 weeks ago   47.2MB`,
      verifyExplanation: 'Confirms `nginx:alpine` sits ready in local storage.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Docker pulls immutable read-only layers from Docker Hub into local storage.',
        highlightLabel: 'nginx:alpine cached',
      },
      doneWhen: [
        '`docker pull nginx:alpine` finishes without TLS or rate-limit errors.',
        '`docker images nginx:alpine` displays one row for `nginx` with tag `alpine`.',
      ],
      troubleshooting: [
        {
          symptom: 'toomanyrequests: You have reached your unauthenticated pull rate limit',
          cause: 'Docker Hub limits anonymous pulls per shared IP address.',
          fix: 'Sign in with a free Docker Hub account using `docker login` and retry `docker pull nginx:alpine`.',
        },
        {
          symptom: 'tls: failed to verify certificate or proxy timeout',
          cause: 'Corporate VPN or HTTPS proxy intercepts registry traffic without root CA trust.',
          fix: 'Configure proxy settings in Docker Desktop -> Settings -> Resources -> Proxies, or disconnect VPN briefly.',
        },
      ],
      cleanup: 'docker rmi nginx:alpine',
      keyTakeaways: [
        'Pulling an image downloads a read-only template; it never launches a container.',
        'Using `:alpine` tags dramatically shrinks downloads and OS package footprint.',
      ],
      nextStepHint: 'Create and start a detached Nginx container from this image with port 8080 mapped to 80.',
    },
    {
      id: 'p1-s3',
      title: 'Run Nginx in the background with port mapping',
      intro:
        'Images are idle blueprints. To serve HTTP traffic, launch a running container named `web` from `nginx:alpine` and publish host port `8080` to Nginx port `80` inside the container.',
      goal: 'Start a detached container named `web` forwarding `localhost:8080` -> container port `80`.',
      whyItMatters:
        'Containers run inside isolated network namespaces by default. Without `-p 8080:80`, Nginx listens privately on port 80 inside the container and cannot be reached from your host browser.',
      prerequisites: 'Step 02 completed (`nginx:alpine` cached locally).',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Ensure nothing else on your laptop is already listening on port `8080`.',
      ],
      commandOrCode: 'docker run -d --name web -p 8080:80 nginx:alpine',
      commandBreakdown: [
        { token: 'docker run', meaning: 'Creates a container with a fresh writable layer and starts its main process.' },
        { token: '-d', meaning: 'Detached mode: runs Nginx in the background and prints the container ID.' },
        { token: '--name web', meaning: 'Names the container `web` so later commands are short and readable.' },
        { token: '-p 8080:80', meaning: 'Publishes host TCP port `8080` mapped -> container TCP port `80`.' },
      ],
      commands: [
        {
          label: 'Launch detached container web on port 8080',
          command: 'docker run -d --name web -p 8080:80 nginx:alpine',
          explanation: 'Creates container `web`, attaches a virtual network interface, binds host port 8080, and launches Nginx.',
          expectedOutput: '9b4e18f7c3b2019c8e12a34f567890abcdef1234567890abcdef1234567890ab',
          outputAnnotations: [
            { match: '9b4e18f7c3b2...', note: 'Full 64-character container ID returned when `-d` detached mode starts cleanly.' },
          ],
          variesNote: 'Every new container receives a freshly generated random 64-character hexadecimal ID.',
        },
        {
          label: 'Verify container status and port binding',
          command: 'docker ps --filter "name=web"',
          explanation: 'Lists active containers matching `web` so you can verify `STATUS` and `PORTS`.',
          expectedOutput: `CONTAINER ID   IMAGE          COMMAND                  CREATED         STATUS         PORTS                  NAMES
9b4e18f7c3b2   nginx:alpine   "/docker-entrypoint.…"   5 seconds ago   Up 4 seconds   0.0.0.0:8080->80/tcp   web`,
          outputAnnotations: [
            { match: 'Up 4 seconds', note: 'Confirms PID 1 inside `web` is actively running and has not crashed.' },
            { match: '0.0.0.0:8080->80/tcp', note: 'Proves host port 8080 forwards TCP connections into container port 80.' },
          ],
          variesNote: 'Container ID prefix and elapsed time (`Up X seconds`) will differ.',
        },
      ],
      expectedOutput: `9b4e18f7c3b2019c8e12a34f567890abcdef1234567890abcdef1234567890ab
CONTAINER ID   IMAGE          STATUS         PORTS                  NAMES
9b4e18f7c3b2   nginx:alpine   Up 4 seconds   0.0.0.0:8080->80/tcp   web`,
      outputExplanation:
        'Docker returned the new container ID immediately, and `docker ps` confirms `web` is `Up` with `0.0.0.0:8080->80/tcp` active.',
      whatThisDoes:
        'Mounts the read-only `nginx:alpine` image layers underneath a new thin writable layer, sets up a container network namespace on the default bridge, installs a host port-forwarding rule (`8080 -> 80`), and launches Nginx as `PID 1`.',
      verifyCommand: 'docker ps --filter "name=web"',
      verifyOutput: `CONTAINER ID   IMAGE          STATUS         PORTS                  NAMES
9b4e18f7c3b2   nginx:alpine   Up 4 seconds   0.0.0.0:8080->80/tcp   web`,
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host port 8080 forwards into container `web` port 80 while lower image layers stay read-only.',
        highlightLabel: '-p 8080:80',
      },
      doneWhen: [
        '`docker ps --filter "name=web"` lists `web` with status `Up`.',
        'The `PORTS` column shows `0.0.0.0:8080->80/tcp`.',
      ],
      troubleshooting: [
        {
          symptom: 'Bind for 0.0.0.0:8080 failed: port is already allocated',
          cause: 'Another local server or forgotten container is already bound to host port 8080.',
          fix: 'Run `docker ps` to find any existing container on 8080 and remove it (`docker rm -f <name>`), or map a free port like `-p 8085:80`.',
        },
        {
          symptom: 'Conflict. The container name "/web" is already in use',
          cause: 'A stopped or running container named `web` already exists.',
          fix: 'Remove the old container first with `docker rm -f web`, then re-run `docker run`.',
        },
      ],
      cleanup: 'docker rm -f web',
      keyTakeaways: [
        'Port mapping syntax is always `-p HOST_PORT:CONTAINER_PORT`.',
        'Detached mode (`-d`) keeps the server running in the background while freeing your terminal.',
      ],
      nextStepHint: 'Send a real HTTP request to `http://localhost:8080` using `curl` and your web browser.',
      checkpoint: {
        question: 'In `-p 8080:80`, which port is opened on your host laptop or server?',
        options: [
          'Port 80 on the host -> Port 8080 inside Nginx.',
          'Port 8080 on the host -> Port 80 inside the container.',
          'Both ports 8080 and 80 open publicly inside the container.',
        ],
        correctIndex: 1,
        explanation: 'The `-p` flag always maps HOST_PORT (left) to CONTAINER_PORT (right).',
      },
    },
    {
      id: 'p1-s4',
      title: 'Verify Nginx responds with curl and your browser',
      intro:
        'Now test the network path from your host terminal and browser into the containerized Nginx process. Using `curl -i` prints both HTTP response headers and the served HTML body.',
      goal: 'Fetch HTTP headers and HTML from `http://localhost:8080` and confirm `200 OK`.',
      whyItMatters:
        'Seeing `docker ps` report `Up` only means the process started; sending an HTTP request proves port forwarding and Nginx request handling actually work end to end.',
      prerequisites: 'Container `web` running (`Up`) on host port 8080.',
      whereToRun: 'Your local terminal (macOS/Linux uses `curl`, Windows PowerShell uses `curl.exe` to avoid the `Invoke-WebRequest` alias).',
      language: 'bash',
      beforeYouStart: [
        'Confirm `docker ps` still shows `web` is running on port `8080`.',
      ],
      commandOrCode: 'curl -i http://localhost:8080',
      commandBreakdown: [
        { token: 'curl -i', meaning: 'Includes HTTP response status and headers above the response body.' },
        { token: 'curl.exe -i', meaning: 'In Windows PowerShell, `.exe` invokes real curl instead of the `Invoke-WebRequest` alias.' },
        { token: 'http://localhost:8080', meaning: 'Targets host port 8080 forwarded into container `web` port 80.' },
      ],
      commands: [
        {
          label: 'Fetch headers and HTML body from port 8080',
          command: 'curl -i http://localhost:8080',
          windowsCommand: 'curl.exe -i http://localhost:8080',
          explanation: 'Sends an HTTP GET `/` request to `localhost:8080` and prints both response headers and body.',
          expectedOutput: `HTTP/1.1 200 OK
Server: nginx/1.27.4
Date: Mon, 15 Dec 2026 10:12:00 GMT
Content-Type: text/html
Content-Length: 615
Connection: keep-alive

<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
...`,
          outputAnnotations: [
            { match: 'HTTP/1.1 200 OK', note: 'Nginx accepted the forwarded TCP connection and served the default welcome page.' },
            { match: 'Server: nginx/', note: 'Confirms the response came from Nginx inside your container.' },
          ],
          variesNote: 'Nginx patch version (`1.27.x`), `Date`, and `Content-Length` vary by image release.',
        },
      ],
      expectedOutput: `HTTP/1.1 200 OK
Server: nginx/1.27.4
Content-Type: text/html
<title>Welcome to nginx!</title>`,
      outputExplanation:
        '`HTTP/1.1 200 OK` plus the HTML title `Welcome to nginx!` proves traffic traveled cleanly from your host into container `web`. You can also open `http://localhost:8080` in Chrome, Edge, or Safari.',
      whatThisDoes:
        'Your client opens a TCP socket to `127.0.0.1:8080`, Docker port forwarding routes the packet to `web` port `80`, and Nginx reads `/usr/share/nginx/html/index.html` from its read-only image layer.',
      verifyCommand: 'curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080',
      verifyOutput: '200',
      verifyExplanation: 'Prints only the numeric HTTP status code (`200`).',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Browser and curl -> localhost:8080 -> port forward -> container web :80 -> index.html.',
        highlightLabel: 'HTTP 200 OK',
      },
      doneWhen: [
        '`curl -i` / `curl.exe -i` returns `HTTP/1.1 200 OK` and Nginx HTML.',
        'Opening `http://localhost:8080` in a browser renders the "Welcome to nginx!" page.',
      ],
      troubleshooting: [
        {
          symptom: 'PowerShell prompts for a `Uri` or rejects `-i` when running `curl -i`',
          cause: 'Windows PowerShell aliases `curl` to `Invoke-WebRequest`, which uses different flags.',
          fix: 'Type `curl.exe -i http://localhost:8080` explicitly (or use `Invoke-WebRequest http://localhost:8080`).',
        },
        {
          symptom: 'curl: (7) Failed to connect to localhost port 8080',
          cause: 'Container `web` stopped or was started without `-p 8080:80`.',
          fix: 'Run `docker ps -a` to inspect `web`. If missing or exited, re-run Step 03.',
        },
      ],
      cleanup: 'docker rm -f web',
      keyTakeaways: [
        'On Windows PowerShell, always use `curl.exe` when passing standard curl flags like `-i`.',
        'Testing both headers and body immediately confirms end-to-end port mapping.',
      ],
      nextStepHint: 'Check `docker logs` to see how Nginx recorded your request automatically.',
    },
    {
      id: 'p1-s5',
      title: 'Inspect live access logs with docker logs',
      intro:
        'Containerized services send logs directly to `stdout` and `stderr` instead of burying them inside `/var/log` files. Docker captures those streams automatically so you can read or tail them from outside the container.',
      goal: 'Generate a fresh request and read container access logs with `docker logs`.',
      whyItMatters:
        'Never SSH into containers just to check logs. Knowing `docker logs --tail`, `--timestamps`, and `-f` is the fastest way to debug startup crashes and HTTP errors.',
      prerequisites: 'Container `web` running and serving port 8080.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Keep container `web` running from Step 03.',
      ],
      commandOrCode: 'docker logs --tail 10 --timestamps web',
      commandBreakdown: [
        { token: 'docker logs', meaning: 'Fetches captured stdout/stderr lines emitted by the container PID 1 process.' },
        { token: '--tail 10', meaning: 'Limits output to the most recent 10 log lines.' },
        { token: '--timestamps', meaning: 'Prepends an RFC3339 timestamp added by Docker to every log line.' },
      ],
      commands: [
        {
          label: 'Trigger a request and inspect recent timestamped logs',
          command: 'curl -s -o /dev/null http://localhost:8080/hello && docker logs --tail 10 --timestamps web',
          windowsCommand: 'curl.exe -s -o NUL http://localhost:8080/hello; docker logs --tail 10 --timestamps web',
          explanation: 'Hits `/hello` (expected 404) so you see both a `200` and `404` entry recorded inside Nginx stdout/stderr.',
          expectedOutput: `2026-12-15T10:12:00.128491000Z 172.17.0.1 - - [15/Dec/2026:10:12:00 +0000] "GET / HTTP/1.1" 200 615 "-" "curl/8.7.1"
2026-12-15T10:14:22.541902000Z 172.17.0.1 - - [15/Dec/2026:10:14:22 +0000] "GET /hello HTTP/1.1" 404 153 "-" "curl/8.7.1"
2026-12-15T10:14:22.541955000Z 2026/12/15 10:14:22 [error] 29#29: *2 open() "/usr/share/nginx/html/hello" failed (2: No such file or directory)`,
          outputAnnotations: [
            { match: '172.17.0.1', note: 'Bridge gateway IP forwarding your host request into the container.' },
            { match: '"GET /hello HTTP/1.1" 404', note: 'Access log line written to stdout.' },
            { match: '[error]', note: 'Error log line written to stderr, captured in the exact same `docker logs` stream.' },
          ],
          variesNote: 'Timestamps, bridge IP (`172.17.0.1` or `192.168.x.x` in Docker Desktop), and curl version will differ.',
        },
        {
          label: 'Optional: follow live logs in real time (press Ctrl+C to exit)',
          command: 'docker logs -f --tail 5 web',
          explanation: 'Streams new log lines live as requests arrive. Press `Ctrl+C` when finished so you get your prompt back.',
          expectedOutput: `(Streams live log lines until you press Ctrl+C; container web keeps running)`,
          outputAnnotations: [
            { match: '-f', note: 'Follow mode keeps the stream open without stopping the container when you press Ctrl+C.' },
          ],
        },
      ],
      expectedOutput: `2026-12-15T10:12:00.128Z 172.17.0.1 - - "GET / HTTP/1.1" 200 615
2026-12-15T10:14:22.541Z 172.17.0.1 - - "GET /hello HTTP/1.1" 404 153`,
      outputExplanation:
        'Nginx links `/var/log/nginx/access.log` -> `/dev/stdout` and `error.log` -> `/dev/stderr`, allowing `docker logs` to display both seamlessly.',
      whatThisDoes:
        'Reads the container JSON log file managed by `dockerd` on the host without spawning any extra shell process inside `web`.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'HTTP requests hit Nginx :80 -> stdout/stderr -> Docker Engine log driver -> `docker logs`.',
        highlightLabel: 'stdout + stderr',
      },
      doneWhen: [
        'You can see both the `200` request to `/` and the `404` request to `/hello` in `docker logs`.',
      ],
      troubleshooting: [
        {
          symptom: 'Terminal appears frozen after running `docker logs -f web`',
          cause: 'Follow mode (`-f`) intentionally keeps listening for future log lines.',
          fix: 'Press `Ctrl+C` to detach the log stream; `web` keeps running safely in the background.',
        },
      ],
      cleanup: 'docker rm -f web',
      keyTakeaways: [
        'Standard container apps write logs to `stdout`/`stderr` so `docker logs` works identically across languages.',
        'Detaching from `docker logs -f` with `Ctrl+C` never stops a detached container.',
      ],
      nextStepHint: 'Edit `index.html` inside the running container to observe the writable Copy-on-Write layer.',
    },
    {
      id: 'p1-s6',
      title: 'Edit index.html inside the writable CoW layer',
      intro:
        'Images are read-only, yet containers look writable when you run commands inside them. Let us overwrite `index.html` inside `web` via `docker exec` and use `docker diff` to prove the change lives only in the container top layer.',
      goal: 'Modify `/usr/share/nginx/html/index.html` inside `web` and inspect the Copy-on-Write filesystem diff.',
      whyItMatters:
        'Understanding Copy-on-Write (CoW) prevents the classic mistake of storing important edits or uploads inside a container filesystem that disappears when the container is replaced.',
      prerequisites: 'Container `web` running from earlier steps.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Confirm `web` is running (`docker ps --filter "name=web"`).',
      ],
      commandOrCode:
        'docker exec web sh -c "echo \'<h1>Hello from DockerLearn</h1>\' > /usr/share/nginx/html/index.html"',
      commandBreakdown: [
        { token: 'docker exec web', meaning: 'Runs a command inside the namespaces of already-running container `web`.' },
        { token: 'sh -c "..."', meaning: 'Starts Alpine `sh` inside the container so `>` writes inside the container, not on your host.' },
        { token: 'docker diff web', meaning: 'Lists every file added (`A`), changed (`C`), or deleted (`D`) in the container writable layer.' },
      ],
      commands: [
        {
          label: 'Overwrite index.html inside container web',
          command: 'docker exec web sh -c "echo \'<h1>Hello from DockerLearn</h1>\' > /usr/share/nginx/html/index.html"',
          explanation: 'Replaces `/usr/share/nginx/html/index.html` inside the container writable upper layer.',
          expectedOutput: '(Exits silently with status 0 on success)',
          outputAnnotations: [
            { match: 'sh -c', note: 'Wraps the redirection `>` so it executes inside `web` rather than creating a file on your laptop.' },
          ],
        },
        {
          label: 'Verify the updated response and inspect the CoW layer diff',
          command: 'curl -s http://localhost:8080 && docker diff web',
          windowsCommand: 'curl.exe -s http://localhost:8080; docker diff web',
          explanation: 'Confirms Nginx serves the edited HTML and shows which filesystem paths changed relative to the base image.',
          expectedOutput: `<h1>Hello from DockerLearn</h1>
C /usr
C /usr/share
C /usr/share/nginx
C /usr/share/nginx/html
C /usr/share/nginx/html/index.html`,
          outputAnnotations: [
            { match: '<h1>Hello from DockerLearn</h1>', note: 'Nginx reads the updated copy from the writable layer.' },
            { match: 'C /usr/share/nginx/html/index.html', note: '`C` marks the file modified in the container upperdir; the read-only `nginx:alpine` image underneath is unchanged.' },
          ],
          variesNote: 'Nginx runtime files such as `/run/nginx.pid` or `/var/cache/nginx` may also appear in `docker diff web`.',
        },
      ],
      expectedOutput: `<h1>Hello from DockerLearn</h1>
C /usr/share/nginx/html/index.html`,
      outputExplanation:
        'OverlayFS copies `index.html` into the container writable layer (`upperdir`) on edit, leaving the shared `nginx:alpine` base layers untouched.',
      whatThisDoes:
        'Executes a short-lived `sh` process inside `web` to modify a file, demonstrating OverlayFS Copy-on-Write shadowing.',
      verifyCommand: 'curl -s http://localhost:8080',
      verifyOutput: '<h1>Hello from DockerLearn</h1>',
      verifyExplanation: 'Confirms the live HTTP response changed immediately.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Modified index.html lives in the container writable upperdir while image lowerdir layers stay locked.',
        highlightLabel: 'CoW writable layer',
      },
      doneWhen: [
        '`curl -s http://localhost:8080` prints `<h1>Hello from DockerLearn</h1>`.',
        '`docker diff web` lists `C /usr/share/nginx/html/index.html`.',
      ],
      troubleshooting: [
        {
          symptom: 'Bash or PowerShell says `Permission denied` or `No such file or directory: /usr/share/nginx/html/index.html` on host',
          cause: 'The `>` operator was evaluated by your local terminal instead of inside `sh -c "..."`.',
          fix: 'Keep the entire `echo ... > /usr/...` string inside quotes passed to `sh -c`.',
        },
      ],
      cleanup: 'docker rm -f web',
      keyTakeaways: [
        '`docker exec` enters an existing container; it does not start a new one.',
        '`docker diff` reveals every change sitting in the ephemeral writable layer.',
      ],
      nextStepHint: 'Inspect the container runtime metadata and the read-only image layer history.',
      checkpoint: {
        question: 'If you launch a second container `web2` from `nginx:alpine`, will it serve `Hello from DockerLearn`?',
        options: [
          'No. Edits happen solely in `web` writable layer, never inside the shared `nginx:alpine` image.',
          'Yes, editing files inside a container modifies `nginx:alpine` permanently.',
          'Only if you pass `-d`.',
        ],
        correctIndex: 0,
        explanation: 'Each container gets its own thin writable layer; underlying image layers are strictly read-only.',
      },
    },
    {
      id: 'p1-s7',
      title: 'Inspect container metadata and image layers',
      intro:
        'Before trusting any container in production, engineers inspect its exact IP, port bindings, restart state, and the build instructions that created its base image.',
      goal: 'Read structured runtime metadata with `docker inspect` and layer sizes with `docker image history`.',
      whyItMatters:
        '`docker inspect` exposes the ground truth of container configuration (IPs, mounts, env vars, health), while `docker image history` shows how much disk space each layer adds.',
      prerequisites: 'Container `web` running.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Keep `web` running so `docker inspect` can read live state and network settings.',
      ],
      commandOrCode:
        'docker inspect --format "Status={{.State.Status}} PID={{.State.Pid}} IP={{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" web && docker image history nginx:alpine',
      commandBreakdown: [
        { token: 'docker inspect --format "..." web', meaning: 'Queries full container JSON state and formats selected fields with a Go template.' },
        { token: '.State.Pid', meaning: 'Shows the Linux host PID of Nginx running inside `web`.' },
        { token: 'docker image history nginx:alpine', meaning: 'Lists every layer and Dockerfile instruction inside `nginx:alpine`.' },
      ],
      commands: [
        {
          label: 'Inspect live status, PID, and bridge IP of web',
          command: 'docker inspect --format "Status={{.State.Status}} PID={{.State.Pid}} IP={{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}" web',
          explanation: 'Extracts container status, host process ID, and private bridge IP without printing hundreds of JSON lines.',
          expectedOutput: 'Status=running PID=1842 IP=172.17.0.2',
          outputAnnotations: [
            { match: 'Status=running', note: 'Live lifecycle state recorded by the daemon.' },
            { match: 'PID=1842', note: 'Proves a container is simply an isolated Linux process visible from the host kernel.' },
            { match: 'IP=172.17.0.2', note: 'Private bridge IP assigned automatically to `web`.' },
          ],
          variesNote: '`PID` and `IP` depend on active processes and containers on your host.',
        },
        {
          label: 'View the read-only image layers inside nginx:alpine',
          command: 'docker image history nginx:alpine',
          explanation: 'Shows each layer size and the Dockerfile instruction (`ADD`, `RUN`, `EXPOSE`, `CMD`) that built it.',
          expectedOutput: `IMAGE          CREATED       CREATED BY                                      SIZE      COMMENT
a1b2c3d4e5f6   2 weeks ago   CMD ["nginx" "-g" "daemon off;"]                0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   STOPSIGNAL SIGQUIT                              0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   EXPOSE 80                                       0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   ENTRYPOINT ["/docker-entrypoint.sh"]            0B        buildkit.dockerfile.v0
<missing>      2 weeks ago   RUN /bin/sh -c set -x && apk add --no-cache ... 39.2MB    buildkit.dockerfile.v0
<missing>      2 weeks ago   ADD alpine-minirootfs-3.21.x.tar.gz /           7.8MB     buildkit.dockerfile.v0`,
          outputAnnotations: [
            { match: '0B', note: 'Metadata-only instructions (`CMD`, `EXPOSE`, `ENTRYPOINT`) add zero filesystem bytes.' },
            { match: '39.2MB / 7.8MB', note: 'Filesystem layers (`ADD` Alpine rootfs + `RUN apk add` Nginx) contribute all disk weight.' },
          ],
          variesNote: 'Exact layer sizes, Alpine version, and timestamps vary across upstream Nginx releases.',
        },
      ],
      expectedOutput: `Status=running PID=1842 IP=172.17.0.2
IMAGE          CREATED BY                         SIZE
a1b2c3d4e5f6   CMD ["nginx" "-g" "daemon off;"]   0B
<missing>      RUN ... apk add nginx              39.2MB`,
      outputExplanation:
        'You can see both the runtime properties of the live container (`Status`, `PID`, `IP`) and the immutable stack of layers inside the image.',
      whatThisDoes:
        'Queries daemon metadata endpoints (`/containers/web/json` and `/images/nginx:alpine/history`) in read-only mode.',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Container metadata tracks live PID/IP while image history reveals stacked read-only layers.',
        highlightLabel: 'Inspect + History',
      },
      doneWhen: [
        '`docker inspect` reports `Status=running` with a valid non-empty `IP=`.',
        '`docker image history nginx:alpine` lists Alpine rootfs and Nginx package layers plus `CMD`.',
      ],
      troubleshooting: [
        {
          symptom: 'Template parsing error or empty IP in PowerShell',
          cause: 'Incorrect quoting around Go template braces `{{...}}`.',
          fix: 'Keep the entire format argument inside double quotes `"Status={{.State.Status}}..."` as shown.',
        },
      ],
      cleanup: 'docker rm -f web',
      keyTakeaways: [
        'Metadata instructions (`EXPOSE`, `CMD`, `ENV`) take `0B` of disk space in image history.',
        '`docker inspect --format` lets you script quick checks without parsing raw JSON manually.',
      ],
      nextStepHint: 'Compare ephemeral CoW edits with mounting a real host folder into Nginx.',
    },
    {
      id: 'p1-s8',
      title: 'Mount a local host folder into Nginx (bind mount basics)',
      intro:
        'Editing files with `docker exec` disappears when a container is deleted. When developing locally or serving host configs, you mount a host directory directly into the container using `-v HOST_PATH:CONTAINER_PATH`.',
      goal: 'Create a local `site/index.html` file and serve it via a read-only bind mount on port 8082.',
      whyItMatters:
        'Bind mounts let you edit files with your normal code editor on your host while Nginx serves the updated file immediately inside the container.',
      prerequisites: 'Local terminal inside an empty practice directory (or desktop/projects folder).',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Create a dedicated `nginx-bind-lab` folder so your host filesystem stays tidy.',
      ],
      files: [
        {
          path: 'site/index.html',
          language: 'text',
          content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Host Bind Mount</title>
</head>
<body>
  <h1>Served from a Host Bind Mount!</h1>
  <p>Edit site/index.html on your machine and refresh to see changes instantly.</p>
</body>
</html>`,
          explanation: [
            { lines: '1-11', note: 'Complete static HTML document saved on your host disk inside `site/index.html`.' },
          ],
        },
      ],
      commandOrCode: 'docker run -d --name web-bind -p 8082:80 -v "$(pwd)/site:/usr/share/nginx/html:ro" nginx:alpine',
      commandBreakdown: [
        { token: '-p 8082:80', meaning: 'Maps host port `8082` so `web-bind` runs side-by-side with `web` on `8080`.' },
        { token: '-v "$(pwd)/site:/usr/share/nginx/html:ro"', meaning: 'Bind-mounts host `./site` onto Nginx web root as read-only (`:ro`).' },
        { token: ':ro', meaning: 'Prevents processes inside the container from modifying files on your host.' },
      ],
      commands: [
        {
          label: 'Create the host site directory and launch web-bind',
          command: 'mkdir -p site && cat << \'EOF\' > site/index.html\n<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Host Bind Mount</title>\n</head>\n<body>\n  <h1>Served from a Host Bind Mount!</h1>\n</body>\n</html>\nEOF\ndocker run -d --name web-bind -p 8082:80 -v "$(pwd)/site:/usr/share/nginx/html:ro" nginx:alpine',
          windowsCommand: 'mkdir site -Force | Out-Null; @"\n<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Host Bind Mount</title>\n</head>\n<body>\n  <h1>Served from a Host Bind Mount!</h1>\n</body>\n</html>\n"@ | Set-Content -Path site/index.html -Encoding UTF8; docker run -d --name web-bind -p 8082:80 -v "${PWD}/site:/usr/share/nginx/html:ro" nginx:alpine',
          explanation: 'Creates `site/index.html` on your host and starts a second Nginx container `web-bind` mounting that folder read-only.',
          expectedOutput: '7c31b2d9a01234567890abcdef1234567890abcdef1234567890abcdef123456',
          outputAnnotations: [
            { match: '7c31b2d9a012...', note: 'Unique container ID for `web-bind`, running independently alongside `web`.' },
          ],
          variesNote: 'Container ID differs on every run. Keep `${PWD}` (PowerShell) or `$(pwd)` (bash/zsh) because `-v` requires an absolute host path.',
        },
        {
          label: 'Verify Nginx serves your host file on port 8082',
          command: 'curl -s http://localhost:8082',
          windowsCommand: 'curl.exe -s http://localhost:8082',
          explanation: 'Fetches the page served by `web-bind` directly from your mounted host directory.',
          expectedOutput: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Host Bind Mount</title>
</head>
<body>
  <h1>Served from a Host Bind Mount!</h1>
</body>
</html>`,
          outputAnnotations: [
            { match: 'Served from a Host Bind Mount!', note: 'Nginx inside the container is reading directly from your host `site/` folder.' },
          ],
        },
      ],
      expectedOutput: `<h1>Served from a Host Bind Mount!</h1>`,
      outputExplanation:
        'Meanwhile `http://localhost:8080` (`web`) still serves your CoW edit, and `http://localhost:8082` (`web-bind`) serves your persistent host `site/index.html`.',
      whatThisDoes:
        'Shadows `/usr/share/nginx/html` inside `web-bind` with a live host directory mount marked read-only (`:ro`).',
      verifyCommand: 'curl -s http://localhost:8082',
      verifyOutput: '<h1>Served from a Host Bind Mount!</h1>',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Host folder ./site mounts read-only over /usr/share/nginx/html inside container web-bind.',
        highlightLabel: 'Bind Mount (:ro)',
      },
      doneWhen: [
        '`http://localhost:8082` returns `Served from a Host Bind Mount!`.',
        'Both `web` (:8080) and `web-bind` (:8082) appear in `docker ps`.',
      ],
      troubleshooting: [
        {
          symptom: 'docker: Error response from daemon: invalid volume specification: relative path',
          cause: '`-v` with a bind mount requires an absolute host path (or named volume), not `./site:...`.',
          fix: 'Use `"$(pwd)/site:/usr/share/nginx/html:ro"` on macOS/Linux or `"${PWD}/site:/usr/share/nginx/html:ro"` in PowerShell.',
        },
        {
          symptom: 'Nginx returns `403 Forbidden` or directory listing',
          cause: 'Host directory was mounted empty or `index.html` is misspelled.',
          fix: 'Verify `site/index.html` exists on your host before running `docker run`.',
        },
      ],
      cleanup: 'docker rm -f web web-bind',
      keyTakeaways: [
        'Bind mounts require an absolute host path (`$(pwd)/...` or `${PWD}/...`).',
        'Adding `:ro` lets Nginx read your host files without allowing container writes to your host disk.',
      ],
      nextStepHint: 'Stop and remove both test containers cleanly and verify ports are released.',
    },
    {
      id: 'p1-s9',
      title: 'Stop and remove test containers cleanly',
      intro:
        'Leaving unused containers running wastes RAM and reserves host ports like `:8080` and `:8082`. Let us stop both containers gracefully, remove them, and confirm `nginx:alpine` stays cached for future labs.',
      goal: 'Stop and delete `web` and `web-bind`, then verify `docker ps -a` and `docker images`.',
      whyItMatters:
        'Knowing the difference between `docker stop` (halts process), `docker rm` (deletes container + writable layer), and `docker rmi` (deletes cached image) keeps your machine clean and predictable.',
      prerequisites: 'Containers `web` and `web-bind` created in earlier steps.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      beforeYouStart: [
        'Run `docker ps` if you want to double-check container names before stopping them.',
      ],
      commandOrCode: 'docker stop web web-bind && docker rm web web-bind',
      commandBreakdown: [
        { token: 'docker stop web web-bind', meaning: 'Sends `SIGTERM` (then `SIGKILL` after 10s if needed) so Nginx exits cleanly.' },
        { token: 'docker rm web web-bind', meaning: 'Deletes stopped container metadata and their CoW writable layers.' },
        { token: 'docker ps -a', meaning: 'Lists ALL containers (running and stopped) to confirm none remain.' },
      ],
      commands: [
        {
          label: 'Gracefully stop and remove both Nginx containers',
          command: 'docker stop web web-bind && docker rm web web-bind',
          windowsCommand: 'docker stop web web-bind; docker rm web web-bind',
          explanation: 'Stops Nginx cleanly in both containers, frees ports 8080 and 8082, and deletes their writable layers.',
          expectedOutput: `web
web-bind
web
web-bind`,
          outputAnnotations: [
            { match: 'web / web-bind', note: 'Echoes each container name as it is stopped and then removed.' },
          ],
        },
        {
          label: 'Verify zero test containers remain and image cache is intact',
          command: 'docker ps -a --filter "ancestor=nginx:alpine" && docker images nginx:alpine',
          windowsCommand: 'docker ps -a --filter "ancestor=nginx:alpine"; docker images nginx:alpine',
          explanation: 'Confirms no `nginx:alpine` containers exist anymore while the base image remains cached.',
          expectedOutput: `CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
REPOSITORY   TAG      IMAGE ID       CREATED       SIZE
nginx        alpine   a1b2c3d4e5f6   2 weeks ago   47.2MB`,
          outputAnnotations: [
            { match: 'CONTAINER ID ... (empty)', note: 'Zero running or stopped containers from `nginx:alpine` remain.' },
            { match: 'nginx        alpine', note: 'Your local image cache keeps `nginx:alpine` ready for instant reuse.' },
          ],
        },
      ],
      expectedOutput: `web
web-bind
(0 containers returned in docker ps -a)
nginx   alpine   47.2MB`,
      outputExplanation:
        'Both containers and their CoW edits are gone, ports 8080 and 8082 are free, your host `site/index.html` file is untouched, and `nginx:alpine` remains cached.',
      whatThisDoes:
        'Terminates the containerized Nginx processes, removes their overlay writable layers and port-forwarding rules, and preserves host bind-mounted files and local images.',
      verifyCommand: 'docker ps -a --filter "name=web"',
      verifyOutput: 'CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES',
      verifyExplanation: 'Empty table confirms clean container teardown.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Containers & CoW layers removed; host ./site files and cached nginx:alpine image remain intact.',
        highlightLabel: 'Clean Teardown',
      },
      doneWhen: [
        '`docker ps -a` shows neither `web` nor `web-bind`.',
        '`docker images nginx:alpine` still shows the cached image.',
      ],
      troubleshooting: [
        {
          symptom: 'Error response from daemon: You cannot remove a running container',
          cause: 'Tried `docker rm` before running `docker stop`.',
          fix: 'Run `docker stop <name>` first, or combine stop + remove with `docker rm -f <name>`.',
        },
      ],
      keyTakeaways: [
        'Deleting a container erases its CoW writable layer, never bind-mounted host files or cached images.',
        'Regularly checking `docker ps -a` prevents orphaned containers from holding ports.',
      ],
    },
  ],
};
