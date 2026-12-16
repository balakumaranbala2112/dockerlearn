import type { GuidedProject } from './types';

export const PROJECT_01: GuidedProject = {
  id: 'lab-01',
  number: '01',
  title: 'Running your first Nginx container',
  level: 'Beginner',
  summary:
    'Check your Docker setup, download an official web server image, map a host port cleanly, inspect live logs, and replace its HTML welcome page.',
  estimatedMinutes: 15,
  relatedDoc: '/docs/docker-fundamentals/docker-container-lifecycle',
  steps: [
    {
      id: 'p1-s1',
      title: 'Check that Docker Engine is ready',
      goal: 'Verify that both your Docker CLI client and background Engine are installed and responding.',
      language: 'bash',
      commandOrCode: 'docker version',
      whatThisDoes:
        'Asks the Docker command line tool to talk to the local Docker Engine (via socket or Docker Desktop) and print both version numbers.',
      expectedOutput: 'Client: Docker Engine - Community 27.3.1\nServer: Docker Engine - Community 27.3.1',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Docker CLI sends an HTTP request to the local Docker daemon socket.',
        treeLines: ['docker CLI  --->  /var/run/docker.sock  --->  dockerd Engine'],
      },
      commonError: {
        symptom: 'Cannot connect to the Docker daemon. Is the docker daemon running?',
        fix: 'Open Docker Desktop on macOS/Windows or run sudo systemctl start docker on Linux.',
      },
      checkpoint: {
        question: 'If docker version prints Client info cleanly but errors on Server, what is wrong?',
        options: [
          'The background Docker Engine daemon is stopped or not running.',
          'You forgot to pull nginx:alpine first.',
          'Port 80 is already blocked by a browser tab.',
        ],
        correctIndex: 0,
        explanation: 'The CLI binary is installed, so it prints Client info, but it cannot reach the background dockerd server.',
      },
    },
    {
      id: 'p1-s2',
      title: 'Download the nginx:alpine image',
      goal: 'Pull the compact official Nginx web server image from Docker Hub onto your machine.',
      language: 'bash',
      commandOrCode: 'docker pull nginx:alpine',
      whatThisDoes:
        'Downloads read-only filesystem layers for Nginx built on tiny Alpine Linux so you have a reusable template ready locally.',
      expectedOutput:
        'alpine: Pulling from library/nginx\nDigest: sha256:9f84b2c1...\nStatus: Downloaded newer image for nginx:alpine',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Docker fetches only missing compressed layers and verifies their SHA-256 digests.',
        highlightLabel: 'nginx:alpine (43.2 MB)',
      },
      commonError: {
        symptom: 'Error response from daemon: pull access denied or network timeout',
        fix: 'Double-check spelling (`nginx:alpine`, not `ngnix`) and confirm you have internet connectivity.',
      },
      checkpoint: {
        question: 'Why choose nginx:alpine instead of the default nginx tag for learning?',
        options: [
          'It includes Python and Node.js preinstalled.',
          'It uses tiny Alpine Linux (~43 MB vs ~187 MB), pulling much faster with fewer unneeded tools.',
          'Alpine automatically runs a public HTTPS website.',
        ],
        correctIndex: 1,
        explanation: 'Alpine variants strip extra packages so downloads finish fast and attack surface stays smaller.',
      },
    },
    {
      id: 'p1-s3',
      title: 'Confirm the downloaded image in your local cache',
      goal: 'List all Docker images stored on your computer right now.',
      language: 'bash',
      commandOrCode: 'docker images nginx',
      whatThisDoes:
        'Checks your local image store to confirm nginx:alpine arrived cleanly and shows its exact tag, short ID, and size.',
      expectedOutput: 'REPOSITORY   TAG      IMAGE ID       CREATED       SIZE\nnginx        alpine   a1b2c3d4e501   3 days ago    43.2MB',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Local read-only image store now holds the base OS + Nginx layers.',
        treeLines: ['Local Image Cache/', '  └── nginx:alpine (read-only layers, 43.2 MB)'],
      },
      commonError: {
        symptom: 'Empty table printed with headers only.',
        fix: 'Check capitalization (image names are lowercase) or run `docker images` without any filter.',
      },
      checkpoint: {
        question: 'Is a downloaded image a running Nginx web server yet?',
        options: [
          'Yes, pulling immediately opens port 80 on your laptop.',
          'No. An image is a frozen blueprint on disk until you start a container from it.',
          'Yes, if you ran docker pull with sudo.',
        ],
        correctIndex: 1,
        explanation: 'An image is just a static template; no Nginx process runs until docker run launches a container.',
      },
    },
    {
      id: 'p1-s4',
      title: 'Start Nginx detached with port mapping',
      goal: 'Launch a named background container forwarding host port 8080 into container port 80.',
      language: 'bash',
      commandOrCode: 'docker run -d --name my-nginx -p 8080:80 nginx:alpine',
      whatThisDoes:
        'Creates a private container from nginx:alpine, runs Nginx in the background (-d), names it my-nginx, and connects localhost:8080 to container port 80.',
      expectedOutput: '4e9b2f81d1c0a3a89d60f4b7e5f2b31198c1a774b7f809f5e64d211b9087b1a0',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Traffic hitting host localhost:8080 crosses the Docker bridge into my-nginx port 80.',
        highlightLabel: '8080 -> 80',
      },
      commonError: {
        symptom: 'Bind for 0.0.0.0:8080 failed: port is already allocated.',
        fix: 'Another program uses host port 8080. Change only the left number, e.g. `-p 8085:80`.',
      },
      checkpoint: {
        question: 'In `-p 8080:80`, which number is the port on your own computer (host)?',
        options: [
          'The right number (80)',
          'Both numbers must always match',
          'The left number (8080)',
        ],
        correctIndex: 2,
        explanation: 'Port mapping syntax is always HOST_PORT:CONTAINER_PORT (`-p host:container`).',
      },
    },
    {
      id: 'p1-s5',
      title: 'Verify the running container',
      goal: 'Confirm my-nginx shows status Up and active port bindings.',
      language: 'bash',
      commandOrCode: 'docker ps',
      whatThisDoes:
        'Lists every currently active container so you can verify status, uptime, and mapped ports.',
      expectedOutput:
        'CONTAINER ID   IMAGE          STATUS         PORTS                  NAMES\n4e9b2f81d1c0   nginx:alpine   Up 8 seconds   0.0.0.0:8080->80/tcp   my-nginx',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Docker reports the container process alive and the host proxy forwarding port 8080.',
        highlightLabel: 'Up 8 seconds',
      },
      commonError: {
        symptom: 'my-nginx is missing from docker ps.',
        fix: 'Run `docker ps -a` to inspect exited containers, then `docker logs my-nginx` to spot startup errors.',
      },
      checkpoint: {
        question: 'If a container crashed 2 seconds after starting, how do you still find it?',
        options: [
          'Run `docker images`',
          'Run `docker ps -a` to include stopped and exited containers',
          'Run `docker pull` again',
        ],
        correctIndex: 1,
        explanation: '`docker ps` hides stopped containers by default; adding `-a` shows every container and its exit code.',
      },
    },
    {
      id: 'p1-s6',
      title: 'Request the live welcome page',
      goal: 'Confirm Nginx answers HTTP requests on http://localhost:8080.',
      language: 'bash',
      commandOrCode: 'curl -I http://localhost:8080',
      whatThisDoes:
        'Fetches the HTTP response headers from localhost:8080 (or open http://localhost:8080 in any web browser).',
      expectedOutput: 'HTTP/1.1 200 OK\nServer: nginx/1.27.3\nContent-Type: text/html',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Your HTTP GET travels: Host :8080 -> veth interface -> nginx :80 -> 200 OK.',
        highlightLabel: 'HTTP 200 OK',
      },
      commonError: {
        symptom: 'curl: (7) Failed to connect to localhost port 8080.',
        fix: 'Check `docker ps` to verify `-p 8080:80` is mapped cleanly and the container status is `Up`.',
      },
      checkpoint: {
        question: 'Why does http://localhost:80 fail unless you added `-p 80:80`?',
        options: [
          'Containers have an isolated network namespace; host ports only open when published with `-p`.',
          'Nginx refuses requests on port 80.',
          'curl cannot send HTTP requests on port 80.',
        ],
        correctIndex: 0,
        explanation: 'Every container owns its own private network stack; `-p` creates the host-to-container port bridge.',
      },
    },
    {
      id: 'p1-s7',
      title: 'Watch live Nginx access logs',
      goal: 'Read the stdout access log recorded by your previous request.',
      language: 'bash',
      commandOrCode: 'docker logs my-nginx',
      whatThisDoes:
        'Prints everything Nginx sent to standard output and error since container startup, including every HTTP request.',
      expectedOutput:
        '172.17.0.1 - - [16/Dec/2026:10:02:11 +0000] "HEAD / HTTP/1.1" 200 0 "-" "curl/8.7.1"',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Docker daemon captures container stdout/stderr JSON log lines on the host.',
        treeLines: ['PID 1 (nginx) stdout  --->  Docker logging driver  --->  docker logs'],
      },
      commonError: {
        symptom: 'docker logs shows startup notices only with no HTTP lines.',
        fix: 'Hit `http://localhost:8080` again (hard refresh browser), then run `docker logs --tail 20 my-nginx`.',
      },
      checkpoint: {
        question: 'What happens if you run `docker logs -f my-nginx` and then press Ctrl+C?',
        options: [
          'It immediately kills the Nginx container.',
          'It only closes your log stream watcher; my-nginx stays running safely.',
          'It deletes all container logs.',
        ],
        correctIndex: 1,
        explanation: '`docker logs -f` watches a read-only stream, so Ctrl+C detaches safely without stopping PID 1.',
      },
    },
    {
      id: 'p1-s8',
      title: 'Inspect files inside the running container',
      goal: 'Explore Nginx HTML and config directories inside my-nginx using a shell.',
      language: 'bash',
      commandOrCode: 'docker exec -it my-nginx sh -c "ls -la /usr/share/nginx/html"',
      whatThisDoes:
        'Runs an inline `ls` command inside the already-running container namespaces to reveal where Nginx reads `index.html`.',
      expectedOutput:
        'total 16\n-rw-r--r-- 1 root root 615 Nov 20 14:00 index.html\n-rw-r--r-- 1 root root 497 Nov 20 14:00 50x.html',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'docker exec enters the live container mount namespace without booting a second server.',
        treeLines: ['my-nginx:/usr/share/nginx/html/', '  ├── index.html', '  └── 50x.html'],
      },
      commonError: {
        symptom: 'OCI runtime exec failed: exec: "bash": executable file not found',
        fix: 'Alpine containers ship lightweight `sh`, not `bash`. Always use `sh` on Alpine images.',
      },
      checkpoint: {
        question: 'Does `docker exec` launch a brand-new container?',
        options: [
          'Yes, it pulls the image again.',
          'No, it runs a command inside the existing running container.',
          'Only if you add the `--rm` flag.',
        ],
        correctIndex: 1,
        explanation: '`docker exec` attaches a command right into the target container namespaces.',
      },
    },
    {
      id: 'p1-s9',
      title: 'Update the served homepage',
      goal: 'Overwrite index.html cleanly inside the running container writable layer.',
      language: 'bash',
      commandOrCode:
        'docker exec my-nginx sh -c \'echo "<h1>Hello from DockerLearn Nginx</h1>" > /usr/share/nginx/html/index.html\' && curl -s http://localhost:8080',
      whatThisDoes:
        'Writes custom HTML into the container writable layer (leaving the underlying nginx:alpine image completely untouched) and verifies immediately.',
      expectedOutput: '<h1>Hello from DockerLearn Nginx</h1>',
      whatsHappeningInside: {
        kind: 'layer-cache',
        caption: 'Copy-on-Write copies index.html into the dashed upperdir while the base image stays read-only.',
        highlightLabel: 'Writable upperdir',
      },
      commonError: {
        symptom: 'Page still serves the old welcome screen after echoing.',
        fix: 'Verify exact path `/usr/share/nginx/html/index.html` with no typo, then hard-refresh browser cache.',
      },
      checkpoint: {
        question: 'If you run `docker rm -f my-nginx` and start a new Nginx container, will your custom <h1> still appear?',
        options: [
          'Yes, docker exec permanently alters the nginx:alpine image.',
          'No. Writes inside a container writable layer vanish when the container is removed unless mounted via a volume/Dockerfile.',
          'Yes, if you use the same port 8080.',
        ],
        correctIndex: 1,
        explanation: 'Base images are strictly immutable. Edits live only in that container private writable layer.',
      },
    },
    {
      id: 'p1-s10',
      title: 'Stop and remove your test container cleanly',
      goal: 'Stop my-nginx gracefully and free host port 8080.',
      language: 'bash',
      commandOrCode: 'docker stop my-nginx && docker rm my-nginx',
      whatThisDoes:
        'Sends SIGTERM to stop Nginx cleanly and removes the stopped container and its writable layer from disk.',
      expectedOutput: 'my-nginx\nmy-nginx',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Host port 8080 is released and container upperdir is cleaned up while nginx:alpine stays cached.',
        treeLines: ['Host :8080 (free)', 'nginx:alpine image (still cached locally for instant reuse)'],
      },
      commonError: {
        symptom: 'cannot remove running container: Stop the container before attempting removal or force remove',
        fix: 'Either stop first (`docker stop my-nginx`) or combine both with `docker rm -f my-nginx`.',
      },
      checkpoint: {
        question: 'After `docker rm my-nginx`, do you have to download `nginx:alpine` again next time?',
        options: [
          'Yes, docker rm deletes images too.',
          'No. `docker rm` only deletes the container; `nginx:alpine` remains cached until `docker rmi`.',
          'Yes, unless you saved a tarball.',
        ],
        correctIndex: 1,
        explanation: 'Containers and images are separate lifecycle objects; removing containers leaves the cached image ready.',
      },
    },
  ],
};
