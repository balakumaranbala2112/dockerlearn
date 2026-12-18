import type { GuidedProject } from './types';

export const PROJECT_01: GuidedProject = {
  id: 'lab-01',
  slug: 'nginx',
  number: '01',
  title: 'Running your first Nginx container',
  level: 'Beginner',
  summary:
    'Pull an official web server image, run it in the background with a published host port, inspect live logs, edit a page inside the writable layer, and clean up safely.',
  estimatedMinutes: 15,
  learningObjectives: [
    'Pull read-only OCI image layers from Docker Hub into your local daemon cache.',
    'Publish a container port with -p 8080:80 so your browser can reach Nginx safely.',
    'Inspect live stdout logs and modify files inside the ephemeral container writable layer.',
  ],
  relatedDoc: '/docs/docker-containers/container-creation-flow',
  finalConcepts: [
    'Separating read-only cached images from disposable running containers',
    'Port mapping syntax (-p HOST_PORT:CONTAINER_PORT)',
    'Streaming container stdout/stderr logs with docker logs',
    'Copy-on-Write (CoW) isolation when editing files inside a container',
  ],
  steps: [
    {
      id: 'p1-s1',
      title: 'Pull the nginx:alpine image from Docker Hub',
      intro:
        'Before Docker can launch an Nginx web server, it needs the Nginx image stored locally. Think of an image like a sealed software blueprint containing Linux utilities, Nginx binaries, and default web files.',
      goal: 'Download the lightweight nginx:alpine image layers into your local Docker image store.',
      whyItMatters:
        'Downloading explicitly with `docker pull` separates fetching software from running it, lets you verify your Docker Engine connection works, and avoids waiting during later `docker run` steps.',
      prerequisites: 'Docker Desktop (Windows/macOS) or Docker Engine service running locally.',
      whereToRun: 'Your local terminal (macOS Terminal, Linux shell, or Windows PowerShell/WSL2).',
      language: 'bash',
      commandOrCode: 'docker pull nginx:alpine',
      commandBreakdown: [
        { token: 'docker pull', meaning: 'Asks the local Docker daemon to download an image from a remote registry.' },
        { token: 'nginx', meaning: 'Official Docker Hub repository name for the Nginx web server.' },
        { token: ':alpine', meaning: 'Tag selecting a compact Alpine Linux base (~43 MB instead of ~190 MB Debian).' },
      ],
      expectedOutput: `alpine: Pulling from library/nginx
Digest: sha256:6d9b8f3c... (varies by current release)
Status: Downloaded newer image for nginx:alpine`,
      outputExplanation:
        '`Digest` is the cryptographic SHA-256 checksum identifying the exact image version (your actual hash will vary over time). `Status: Downloaded newer image` confirms the layers are now cached locally on disk.',
      whatThisDoes:
        'The Docker CLI sends an API request to the background `dockerd` daemon, which fetches compressed read-only image layers over HTTPS from Docker Hub and extracts them into your local image cache. No container is running yet.',
      verifyCommand: 'docker images nginx:alpine',
      verifyOutput: `REPOSITORY   TAG      IMAGE ID       CREATED       SIZE
nginx        alpine   a1b2c3d4e5f6   2 weeks ago   43.2MB`,
      verifyExplanation:
        'Shows `nginx` with tag `alpine` sitting locally in your image store. Generated `IMAGE ID` and timestamps depend on when you pulled.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Docker pulls immutable read-only layers from Docker Hub into local storage.',
      },
      commonError: {
        symptom: 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock',
        fix: 'Start Docker Desktop (macOS/Windows) or run `sudo systemctl start docker` on Linux before re-running `docker pull`.',
      },
      keyTakeaways: [
        'Pulling an image downloads a read-only template; it does not start a running container.',
        'Picking an `:alpine` tag dramatically reduces download time and disk usage.',
      ],
      nextStepHint: 'Now that `nginx:alpine` is cached locally, start a running container from it on port 8080.',
    },
    {
      id: 'p1-s2',
      title: 'Run Nginx in the background with port mapping',
      intro:
        'Images are static templates. To serve web pages, we create a running container from `nginx:alpine` and map one port from your laptop into Nginx inside the container.',
      goal: 'Start a detached container named `web` forwarding host port 8080 to container port 80.',
      whyItMatters:
        'Containers have isolated network interfaces by default. Without `-p 8080:80`, Nginx listens inside the container on port 80, completely unreachable from your browser.',
      prerequisites: 'Step 01 completed (`nginx:alpine` cached locally).',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run -d --name web -p 8080:80 nginx:alpine',
      commandBreakdown: [
        { token: 'docker run', meaning: 'Creates a new writable container layer from an image and starts its main process.' },
        { token: '-d', meaning: 'Detached mode: runs Nginx in the background and returns your terminal prompt.' },
        { token: '--name web', meaning: 'Assigns a memorable name (`web`) instead of a random name like `quirky_turing`.' },
        { token: '-p 8080:80', meaning: 'Maps host port `8080` on your laptop -> container port `80` where Nginx listens.' },
      ],
      expectedOutput: '9b4e18f7c3b2019c8e12a34f567890abcdef1234567890abcdef1234567890ab (unique container ID)',
      outputExplanation:
        'Docker prints the 64-character unique container ID (your exact ID will be different every time you create a container) and returns cleanly because `-d` keeps Nginx running in the background.',
      whatThisDoes:
        'Docker mounts the read-only `nginx:alpine` layers underneath, attaches a fresh thin writable layer on top, connects the container to the bridge network, adds a host port-forwarding rule (`8080 -> 80`), and launches Nginx as process `PID 1`.',
      verifyCommand: 'docker ps --filter "name=web"',
      verifyOutput: `CONTAINER ID   IMAGE          STATUS         PORTS
9b4e18f7c3b2   nginx:alpine   Up 4 seconds   0.0.0.0:8080->80/tcp`,
      verifyExplanation:
        '`STATUS` shows `Up` (container is healthy and running) and `PORTS` confirms `0.0.0.0:8080->80/tcp` is actively forwarding traffic.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host port 8080 forwards into container `web` port 80 while lower image layers stay read-only.',
        highlightLabel: '-p 8080:80',
      },
      commonError: {
        symptom: 'Bind for 0.0.0.0:8080 failed: port is already allocated',
        fix: 'Another app or container already uses port 8080. Stop it or run with a free host port like `-p 8085:80`.',
      },
      keyTakeaways: [
        'Port mappings always read `HOST_PORT:CONTAINER_PORT` from left to right.',
        'Detached `-d` containers keep running even without your terminal attached.',
      ],
      nextStepHint: 'Send a live HTTP request to `http://localhost:8080` and inspect Nginx access logs.',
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
      id: 'p1-s3',
      title: 'Send an HTTP request and read container logs',
      intro:
        'Now let us prove the web server actually answers requests from your machine and observe how Docker captures logs without ever needing SSH inside the container.',
      goal: 'Fetch HTTP headers from port 8080 and stream Nginx access logs via `docker logs`.',
      whyItMatters:
        'Official Docker images send logs directly to standard output (`stdout`) rather than hidden log files. Knowing `docker logs` lets you debug almost any container startup or HTTP issue in seconds.',
      prerequisites: 'Container `web` running (`Up`) on host port 8080.',
      whereToRun: 'Your local terminal (if `curl` is missing on older Windows, open `http://localhost:8080` in a browser or use PowerShell `Invoke-WebRequest http://localhost:8080`).',
      language: 'bash',
      commandOrCode: 'curl -I http://localhost:8080 && docker logs --tail 5 web',
      commandBreakdown: [
        { token: 'curl -I http://localhost:8080', meaning: 'Fetches only HTTP response headers from localhost port 8080.' },
        { token: 'docker logs', meaning: 'Reads captured stdout and stderr output from a container.' },
        { token: '--tail 5 web', meaning: 'Prints only the latest 5 log lines emitted by container `web`.' },
      ],
      expectedOutput: `HTTP/1.1 200 OK
Server: nginx/1.27.x
172.17.0.1 - - [timestamp] "HEAD / HTTP/1.1" 200 0`,
      outputExplanation:
        '`HTTP/1.1 200 OK` confirms Nginx answered cleanly. In the log line underneath, `172.17.0.1` is the host bridge gateway sending the forwarded request into Nginx.',
      whatThisDoes:
        'Your request hits host port 8080, passes across Docker port forwarding into container port 80, Nginx reads `/usr/share/nginx/html/index.html`, and writes the request line to stdout where the Docker daemon records it.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Browser/curl -> Host :8080 -> Nginx :80 -> access log streamed to `docker logs`.',
        highlightLabel: 'HTTP 200 + Logs',
      },
      commonError: {
        symptom: '`curl: (7) Failed to connect` or `command not found`',
        fix: 'Verify `docker ps` shows `web` is Up, or open `http://localhost:8080` directly in your web browser.',
      },
      keyTakeaways: [
        'Container applications write logs to stdout/stderr so `docker logs` works uniformly across tools.',
        'Check `docker logs <container>` first whenever a service behaves unexpectedly.',
      ],
      nextStepHint: 'Modify `index.html` inside the running container to observe Copy-on-Write isolation.',
    },
    {
      id: 'p1-s4',
      title: 'Edit index.html inside the writable layer',
      intro:
        'What happens if you modify a file inside a running container? Does it change the original `nginx:alpine` image on disk? Let us test it safely.',
      goal: 'Overwrite `/usr/share/nginx/html/index.html` inside `web` and verify Copy-on-Write isolation.',
      whyItMatters:
        'This proves the most fundamental container storage rule: edits made inside a container stay strictly inside that container’s disposable top layer and vanish if the container is deleted.',
      prerequisites: 'Container `web` running cleanly.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode:
        'docker exec web sh -c "echo \'<h1>Hello from DockerLearn</h1>\' > /usr/share/nginx/html/index.html"',
      commandBreakdown: [
        { token: 'docker exec web', meaning: 'Runs an additional command inside an already-running container (`web`).' },
        { token: 'sh -c "..."', meaning: 'Launches an Alpine shell (`sh`) so output redirection `>` writes inside the container, not on your laptop.' },
      ],
      expectedOutput: '(Command exits silently with status 0 when file write succeeds)',
      outputExplanation:
        'No terminal text prints on a successful redirection. Verify by fetching `http://localhost:8080` next.',
      whatThisDoes:
        'Using OverlayFS Copy-on-Write (CoW), Linux writes the modified `index.html` exclusively into the container’s thin writable layer (`upperdir`), shadowing the read-only copy underneath without mutating `nginx:alpine`.',
      verifyCommand: 'curl -s http://localhost:8080',
      verifyOutput: '<h1>Hello from DockerLearn</h1>',
      verifyExplanation:
        'Nginx immediately serves your modified HTML heading. Any second container started from `nginx:alpine` would still show the original Nginx welcome page.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Modified index.html lands in the container writable upperdir while image layers stay locked.',
      },
      commonError: {
        symptom: 'File overwritten on your own host laptop or `Permission denied` when forgetting `sh -c`',
        fix: 'Put the `>` redirection inside quotes passed to `sh -c` so it runs inside the container filesystem.',
      },
      keyTakeaways: [
        '`docker exec` enters a running container without starting a second container.',
        'Image layers are strictly read-only; container writes live solely in a per-container upper layer.',
      ],
      nextStepHint: 'Stop and remove `web` cleanly to see the container writable layer disappear while your image remains.',
      checkpoint: {
        question: 'If you start a second container `web2` from `nginx:alpine`, will it show your edited heading?',
        options: [
          'No. Writes happen only in `web` container writable layer, never inside the shared image.',
          'Yes, editing files inside a container mutates `nginx:alpine` permanently.',
          'Only if you pass `-d`.',
        ],
        correctIndex: 0,
        explanation: 'Each container gets its own writable layer; the underlying `nginx:alpine` image never changes.',
      },
    },
    {
      id: 'p1-s5',
      title: 'Stop and remove the test container cleanly',
      intro:
        'Clean teardown keeps your laptop free of orphaned containers and port conflicts while preserving cached base images for instant reuse.',
      goal: 'Gracefully stop `web` and delete its container writable layer while keeping `nginx:alpine` cached.',
      whyItMatters:
        'Leaving unused containers bound to host ports (like `:8080`) causes port conflicts in future projects.',
      prerequisites: 'Container `web` running from previous steps.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker stop web && docker rm web',
      commandBreakdown: [
        { token: 'docker stop web', meaning: 'Sends `SIGTERM` so Nginx shuts down gracefully before exiting.' },
        { token: 'docker rm web', meaning: 'Deletes the stopped container metadata and its thin writable layer.' },
      ],
      expectedOutput: `web
web`,
      outputExplanation:
        'Docker echoes the name of each container stopped and removed. Your modified `index.html` inside `web` is permanently deleted.',
      whatThisDoes:
        'Releases host port 8080, terminates Nginx `PID 1`, and deletes `web` container state from Docker while leaving `nginx:alpine` stored read-only in local image cache.',
      verifyCommand: 'docker ps -a --filter "name=web" && docker images nginx:alpine',
      verifyOutput: `CONTAINER ID   IMAGE   COMMAND   CREATED   STATUS   PORTS   NAMES
(0 containers returned)
REPOSITORY   TAG      SIZE
nginx        alpine   43.2MB`,
      verifyExplanation:
        'Zero `web` containers remain even with `-a` (all), yet `nginx:alpine` stays ready in local cache.',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Container & writable layer removed; cached `nginx:alpine` stays intact.',
      },
      commonError: {
        symptom: 'Error response from daemon: You cannot remove a running container',
        fix: 'Stop it first (`docker stop web`) or force stop+remove in one command (`docker rm -f web`).',
      },
      keyTakeaways: [
        'Deleting a container frees host ports and deletes unsaved container filesystem edits.',
        'Cached images stay on disk until explicitly deleted via `docker rmi`.',
      ],
    },
  ],
};
