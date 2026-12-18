import type { GuidedProject } from './types';

export const PROJECT_01: GuidedProject = {
  id: 'lab-01',
  slug: 'nginx',
  number: '01',
  title: 'Running your first Nginx container',
  level: 'Beginner',
  summary:
    'Pull an official web server image, run it in the background with a published host port, inspect live logs, and see Copy-on-Write filesystem isolation firsthand.',
  estimatedMinutes: 12,
  learningObjectives: [
    'Pull read-only OCI image layers from Docker Hub into your local daemon cache.',
    'Publish a container port safely with -p 8080:80 so your browser can reach Nginx.',
    'Inspect live stdout logs and modify files inside the ephemeral container writable layer.',
  ],
      relatedDoc: '/docs/docker-containers/container-creation-flow',
  finalConcepts: [
    'Local image layer caching vs running containers',
    'Host-to-container port publishing (-p HOST:CONTAINER)',
    'Container stdout logging with docker logs',
    'Ephemeral Copy-on-Write writable layers vs immutable images',
  ],
  steps: [
    {
      id: 'p1-s1',
      title: 'Pull the nginx:alpine image',
      goal: 'Verify Docker Engine responds and download the lightweight nginx:alpine image layers.',
      language: 'bash',
      commandOrCode: 'docker pull nginx:alpine',
      whatThisDoes:
        'Connects your Docker CLI to the background daemon and downloads read-only `nginx:alpine` image layers (~43 MB) from Docker Hub into your local cache.',
      expectedOutput: `alpine: Pulling from library/nginx
Digest: sha256:6d9b8f3c...
Status: Downloaded newer image for nginx:alpine`,
      verifyCommand: 'docker images nginx:alpine',
      verifyOutput: `REPOSITORY   TAG      SIZE
nginx        alpine   43.2MB`,
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Docker pulls immutable read-only layers into local cache; no container is running yet.',
        treeLines: [
          'Local Image Cache:',
          '  └── nginx:alpine (~43 MB · read-only OCI layers)',
        ],
      },
      commonError: {
        symptom: 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock',
        fix: 'Start Docker Desktop (macOS/Windows) or run `sudo systemctl start docker` on Linux.',
      },
    },
    {
      id: 'p1-s2',
      title: 'Run Nginx detached with port mapping',
      goal: 'Start a background container named web and expose port 80 on host port 8080.',
      language: 'bash',
      commandOrCode: 'docker run -d --name web -p 8080:80 nginx:alpine',
      whatThisDoes:
        'Creates a fresh container from `nginx:alpine`, attaches an empty writable top layer, and forwards host port `8080` to Nginx port `80` inside the container.',
      expectedOutput: '9b4e18f7c3b2019c8e12a34f567890abcdef1234567890abcdef1234567890ab',
      verifyCommand: 'docker ps --filter "name=web"',
      verifyOutput: `NAMES   STATUS         PORTS
web     Up 4 seconds   0.0.0.0:8080->80/tcp`,
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Host port 8080 forwards via DNAT into the isolated `web` container port 80.',
        highlightLabel: '-p 8080:80',
      },
      commonError: {
        symptom: 'Bind for 0.0.0.0:8080 failed: port is already allocated',
        fix: 'Pick a free host port such as `-p 8085:80` while leaving container port `:80` unchanged.',
      },
      checkpoint: {
        question: 'In `-p 8080:80`, which port is opened on your host laptop or server?',
        options: [
          'Port 80 on the host -> Port 8080 inside Nginx.',
          'Port 8080 on the host -> Port 80 inside the container.',
          'Both ports 8080 and 80 open publicly inside the container.',
        ],
        correctIndex: 1,
        explanation: 'The `-p` flag always follows `HOST_PORT:CONTAINER_PORT`.',
      },
    },
    {
      id: 'p1-s3',
      title: 'Request the live server & inspect logs',
      goal: 'Confirm Nginx returns HTTP 200 OK and stream the access log entry via docker logs.',
      language: 'bash',
      commandOrCode: 'curl -I http://localhost:8080 && docker logs --tail 5 web',
      whatThisDoes:
        'Sends an HTTP request to host port 8080, which Nginx serves from `/usr/share/nginx/html`. Docker captures Nginx stdout/stderr access logs cleanly without needing SSH.',
      expectedOutput: `HTTP/1.1 200 OK
Server: nginx
172.17.0.1 - - "HEAD / HTTP/1.1" 200 0`,
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'curl traffic hits Host :8080 -> NAT -> `web` :80 -> access log streamed to `docker logs`.',
        highlightLabel: 'HTTP 200 + Logs',
      },
    },
    {
      id: 'p1-s4',
      title: 'Update index.html inside the writable layer',
      goal: 'Edit the served webpage inside the running container and observe Copy-on-Write isolation.',
      language: 'bash',
      commandOrCode:
        'docker exec web sh -c "echo \'<h1>Hello from DockerLearn</h1>\' > /usr/share/nginx/html/index.html" && curl -s http://localhost:8080',
      whatThisDoes:
        '`docker exec` opens a temporary command inside the running `web` container namespaces. Writing to `index.html` copies ONLY that file into the thin container writable layer; the underlying `nginx:alpine` image never changes.',
      expectedOutput: '<h1>Hello from DockerLearn</h1>',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Copy-on-Write puts the edited `index.html` in the container writable lid while lower image layers stay untouched.',
        treeLines: [
          'Container web merged view:',
          '  ├── [writable upperdir] /usr/share/nginx/html/index.html (updated)',
          '  └── [read-only nginx:alpine] /usr/sbin/nginx + OS files (locked)',
        ],
      },
      checkpoint: {
        question: 'If you start a second container `web2` from `nginx:alpine`, will it show your edited heading?',
        options: [
          'No. Writes happen only in `web` container writable layer, never inside the shared image.',
          'Yes, editing files inside a container mutates `nginx:alpine` permanently.',
          'Only if you pass `-d`.',
        ],
        correctIndex: 0,
        explanation: 'Every container receives its own private writable layer; base image layers stay immutable.',
      },
    },
    {
      id: 'p1-s5',
      title: 'Stop and remove the test container cleanly',
      goal: 'Gracefully stop web and delete its writable layer while keeping nginx:alpine cached.',
      language: 'bash',
      commandOrCode: 'docker stop web && docker rm web',
      whatThisDoes:
        'Sends SIGTERM to gracefully stop Nginx, then deletes the container metadata and its temporary writable layer. Re-running `docker run` later launches immediately from cached `nginx:alpine`.',
      expectedOutput: `web
web`,
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Container writable layer deleted cleanly; cached `nginx:alpine` image remains ready.',
        treeLines: [
          'Active Containers: 0',
          'Cached Images: nginx:alpine (~43 MB preserved)',
        ],
      },
      commonError: {
        symptom: 'Error response from daemon: You cannot remove a running container',
        fix: 'Stop it first with `docker stop web`, or combine both via `docker rm -f web`.',
      },
    },
  ],
};
