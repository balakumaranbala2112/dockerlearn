import type { GuidedProject } from './types';

export const PROJECT_04: GuidedProject = {
  id: 'lab-04',
  slug: 'node-mongodb',
  number: '04',
  title: 'Connecting Node.js with MongoDB',
  level: 'Intermediate',
  summary:
    'Build a multi-container Node API and MongoDB stack step by step: watch containers join a user-defined bridge, trace eth0/veth/DNS packet paths, separate outbound NAT from inbound ports, and prove volume persistence.',
  estimatedMinutes: 25,
  learningObjectives: [
    'Create a private bridge network (`mern-net`) with built-in container DNS resolution.',
    'Run MongoDB backed by a durable named volume decoupled from container lifecycles.',
    'Trace internal `eth0 -> veth -> bridge` packets, outbound `NAT/MASQUERADE`, and inbound `-p` DNAT.',
  ],
  prerequisites: ['Project 02: Dockerizing a Node.js application'],
  relatedDoc: '/docs/docker-networking/docker-dns-resolution',
  finalConcepts: [
    'User-defined bridge subnets vs default docker0 (why custom bridges include DNS)',
    'Named volume lifecycle independence from `docker rm`',
    'Internal packet flow: API -> eth0 -> veth -> Linux bridge -> veth -> Mongo eth0',
    'Outbound MASQUERADE NAT vs inbound -p DNAT port publishing',
  ],
  steps: [
    {
      id: 'p4-s1',
      title: 'Create a private Docker bridge network',
      intro:
        'Containers running on Docker’s legacy default `bridge` network cannot find each other by name. Creating your own user-defined bridge enables built-in Docker DNS so containers resolve `mongo` cleanly.',
      goal: 'Create a private bridge network named `mern-net` so the API and MongoDB can discover each other by name.',
      whyItMatters:
        'Container IP addresses change whenever containers restart. Hardcoding IPs breaks apps; a user-defined bridge provides stable hostname resolution (`mongo`) automatically.',
      prerequisites: 'Local Docker Engine running (`my-node-api:1.0` available from Project 02).',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker network create mern-net',
      commandBreakdown: [
        { token: 'docker network create', meaning: 'Creates an isolated virtual software switch (Linux bridge) on the Docker host.' },
        { token: 'mern-net', meaning: 'Name of the private bridge network containers will attach to.' },
      ],
      expectedOutput: '7b91e044a2c8d1f09b12a34c567890abcdef1234567890abcdef1234567890ab (unique network ID)',
      outputExplanation:
        'Docker prints the generated network ID and exits cleanly. Notice no containers are running inside `mern-net` yet.',
      whatThisDoes:
        'Provisions an isolated virtual Linux bridge (`br-...`) with an assigned private subnet (typically `172.18.0.0/16` or `172.19.0.0/16` depending on existing networks) and attaches Docker’s embedded DNS server (`127.0.0.11`). Creating the network does NOT launch any containers.',
      verifyCommand: 'docker network inspect mern-net --format "{{range .IPAM.Config}}{{.Subnet}}{{end}}"',
      verifyOutput: '172.19.0.0/16 (exact CIDR subnet assigned by your daemon)',
      verifyExplanation:
        'Confirms `mern-net` exists with an allocated private CIDR block ready to assign container IPs.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Docker Host now holds empty `mern-net` bridge (zero containers attached yet).',
        highlightLabel: 'mern-net created',
      },
      commonError: {
        symptom: 'Node throws `ECONNREFUSED 127.0.0.1:27017` when connecting across containers',
        fix: 'Inside a container, `localhost` (`127.0.0.1`) points to that container alone, NOT another container. Always use shared network DNS names like `mongo`.',
      },
      keyTakeaways: [
        'Creating a network builds an empty private bridge; containers must still explicitly join it.',
        'User-defined bridges automatically provide embedded container-name DNS (`127.0.0.11`).',
      ],
      nextStepHint: 'Start the MongoDB container inside `mern-net` attached to a durable named volume.',
      checkpoint: {
        question: 'Why must we create `mern-net` instead of using Docker default `bridge` (`docker0`)?',
        options: [
          'Only user-defined bridges provide embedded DNS (`127.0.0.11`) for container-name lookup like `mongo`.',
          'Default `bridge` blocks TCP traffic on port 27017.',
          'User-defined bridges encrypt traffic by default.',
        ],
        correctIndex: 0,
        explanation: 'User-defined bridges attach Docker embedded DNS so containers discover each other by name even when IPs change.',
      },
    },
    {
      id: 'p4-s2',
      title: 'Start MongoDB inside mern-net with persistent storage',
      intro:
        'In Step 01 of Project 01, we saw container writable layers vanish on deletion. Database records must survive restarts and upgrades, so we attach a Docker-managed named volume.',
      goal: 'Run `mongo` inside `mern-net` backed by a durable named volume `mongo-data` mounted at `/data/db`.',
      whyItMatters:
        'A named volume lives outside the container lifecycle on the Docker host. Deleting or upgrading the `mongo` container leaves `mongo-data` completely untouched.',
      prerequisites: '`mern-net` created in Step 01.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      commandBreakdown: [
        { token: '--name mongo', meaning: 'Sets container hostname to `mongo` so `api` can reach `mongodb://mongo:27017`.' },
        { token: '--network mern-net', meaning: 'Connects MongoDB’s virtual interface (`eth0`) into the `mern-net` bridge.' },
        { token: '-v mongo-data:/data/db', meaning: 'Creates/mounts managed volume `mongo-data` onto MongoDB’s data folder `/data/db`.' },
      ],
      expectedOutput: '91a20e44b1c80f123456... (unique container ID)',
      outputExplanation:
        'MongoDB starts in the background with NO `-p 27017:27017` host port published, keeping your database invisible to external network scanners.',
      whatThisDoes:
        'Pulls `mongo:7` if not cached, provisions managed host storage `mongo-data`, attaches a virtual network interface inside `mern-net` (e.g. `172.19.0.2`), and binds MongoDB’s storage path cleanly onto that external volume.',
      verifyCommand: 'docker volume ls --filter "name=mongo-data" && docker ps --filter "name=mongo"',
      verifyOutput: `DRIVER    VOLUME NAME
local     mongo-data
NAMES     STATUS          PORTS
mongo     Up 4 seconds    27017/tcp`,
      verifyExplanation:
        'Notice `PORTS` says `27017/tcp` (internal to `mern-net` only, NO `0.0.0.0:...->` host exposure) and `mongo-data` sits registered under `docker volume ls`.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: '`mongo` runs inside `mern-net` wired to durable external volume `mongo-data`.',
        highlightLabel: '+ mongo + volume',
      },
      commonError: {
        symptom: 'Database documents disappear after deleting and recreating `mongo`',
        fix: 'Confirm the volume target matches MongoDB’s exact internal directory (`/data/db`, not `/data` or `/var/lib/mongodb`).',
      },
      keyTakeaways: [
        'A container is disposable compute; a named volume is independent persistent storage.',
        'Removing a container (`docker rm mongo`) never deletes its named volume (`mongo-data`).',
      ],
      nextStepHint: 'Start the Node.js API container on `mern-net` pointing its `MONGO_URI` at hostname `mongo`.',
    },
    {
      id: 'p4-s3',
      title: 'Start the Node.js API container on mern-net',
      intro:
        'Now start your API container on the exact same `mern-net` bridge. Both `api` and `mongo` remain completely isolated processes with their own filesystems, sharing only this private network.',
      goal: 'Launch `api` on `mern-net` configured via `MONGO_URI=mongodb://mongo:27017/app`.',
      whyItMatters:
        'Keeping Node and MongoDB in separate containers lets each scale, restart, and update independently.',
      prerequisites: '`mongo` running on `mern-net` and `my-node-api:1.0` image available locally.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name api --network mern-net -e MONGO_URI=mongodb://mongo:27017/app my-node-api:1.0',
      commandBreakdown: [
        { token: '--network mern-net', meaning: 'Plugs `api` into the same bridge as `mongo`.' },
        { token: '-e MONGO_URI=...', meaning: 'Injects the database connection string using DNS hostname `mongo` rather than a raw IP.' },
      ],
      expectedOutput: '2b84f190c3a281... (unique container ID)',
      outputExplanation:
        '`api` starts cleanly on `mern-net` and dials `mongo:27017` across the private bridge.',
      whatThisDoes:
        'Creates a separate network namespace for `api` with its own `eth0` interface and private bridge IP (for example `172.19.0.3`), distinct from `mongo` (`172.19.0.2`).',
      verifyCommand: 'docker network inspect mern-net --format "{{range .Containers}}{{.Name}}={{.IPv4Address}} {{end}}"',
      verifyOutput: 'mongo=172.19.0.2/16 api=172.19.0.3/16 (exact IPs assigned sequentially)',
      verifyExplanation:
        'Verifies both containers occupy separate IP addresses on the shared `mern-net` subnet.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: '`api` and `mongo` run as separate containers with distinct `eth0` IPs on `mern-net`.',
        highlightLabel: '+ api on mern-net',
      },
      keyTakeaways: [
        'Each container receives its own private IP and network interface on the shared bridge.',
        'Environment variables (`-e`) keep database hostnames configurable per environment.',
      ],
      nextStepHint: 'Trace how packets physically travel from `api` through `veth` pairs and Linux bridge DNS to `mongo`.',
      checkpoint: {
        question: 'Can `api` reach `mongo:27017` on `mern-net` even though `mongo` has no `-p` flag?',
        options: [
          'Yes! Same-network containers talk directly over bridge interfaces without publishing ports to the host.',
          'No, `-p 27017:27017` is mandatory for all container communication.',
          'Only when running as root.',
        ],
        correctIndex: 0,
        explanation: '`-p` publishes ports outward to the host machine; containers on the same Docker network reach each other directly.',
      },
    },
    {
      id: 'p4-s4',
      title: 'Trace container-to-container packet flow and DNS',
      intro:
        'How does a Node query to `mongodb://mongo:27017` actually cross container boundaries? Let us inspect DNS lookup and packet traversal step by step.',
      goal: 'Confirm `api` resolves `mongo` via Docker DNS (`127.0.0.11`) and reaches it across the Linux bridge.',
      whyItMatters:
        'Knowing how namespaces, virtual Ethernet (`veth`) cables, the Linux bridge, and `127.0.0.11` work helps you diagnose real microservices networking failures fast.',
      prerequisites: 'Both `api` (`node:20-alpine` includes BusyBox `nslookup` and `ping`) and `mongo` running on `mern-net`.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode: 'docker exec api nslookup mongo && docker exec api ping -c 2 mongo',
      commandBreakdown: [
        { token: 'nslookup mongo', meaning: 'Queries Docker’s internal DNS server (`127.0.0.11`) inside `api` to translate `mongo` into its current bridge IP.' },
        { token: 'ping -c 2 mongo', meaning: 'Sends 2 ICMP packets from `api` across `veth -> Linux bridge -> veth` to `mongo`.' },
      ],
      expectedOutput: `Server:    127.0.0.11
Address 1: 172.19.0.2 mongo.mern-net
PING mongo (172.19.0.2): 56 data bytes, 2 packets transmitted, 2 received`,
      outputExplanation:
        'Notice `Server: 127.0.0.11` is Docker’s embedded DNS daemon. It translates container name `mongo` to `172.19.0.2` dynamically, then two ping frames succeed across the bridge.',
      whatThisDoes:
        'Each container lives in an isolated Linux network namespace with its own `eth0`. A virtual wire (`veth` pair) connects `api eth0` to the `mern-net` Linux bridge, and another `veth` pair connects the bridge to `mongo eth0`. Because container IPs change whenever recreated, always connect using the Docker DNS name (`mongo`) instead of raw IPs.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Packet path: Node API -> eth0 -> veth -> Linux Bridge (+ DNS 127.0.0.11) -> veth -> eth0 -> MongoDB.',
        highlightLabel: 'Bridge + DNS Path',
      },
      commonError: {
        symptom: '`nslookup: not found` in non-Alpine Debian-slim images',
        fix: 'Alpine images include BusyBox `nslookup`/`ping`; on minimal images lacking diagnostics, test DNS from an ephemeral container: `docker run --rm --network mern-net busybox nslookup mongo`.',
      },
      keyTakeaways: [
        'Traffic walks: `API -> eth0 -> veth -> Linux bridge -> veth -> Mongo eth0`.',
        'Container DNS names stay constant even when container IPs change on restart.',
      ],
      nextStepHint: 'See how a container on a private bridge reaches the external internet via outbound NAT.',
    },
    {
      id: 'p4-s5',
      title: 'Understand outbound internet connectivity (NAT)',
      intro:
        'Your containers hold private `172.19.0.x` IP addresses that internet routers drop. How does `api` download npm packages or call external APIs on the internet?',
      goal: 'Send an outbound HTTPS request from inside `api` and understand Linux `MASQUERADE` source NAT.',
      whyItMatters:
        'Confusing outbound NAT (container -> internet) with inbound port publishing (internet -> container) is a common beginner blocker.',
      prerequisites: 'Container `api` running on `mern-net` with internet connectivity on the host.',
      whereToRun: 'Your local terminal (Alpine includes `wget`; minimal images lacking `wget`/`curl` can test via `node -e "fetch(...)"`).',
      language: 'bash',
      commandOrCode: 'docker exec api wget -qO- https://api.github.com/zen',
      commandBreakdown: [
        { token: 'wget -qO-', meaning: 'Fetches an external HTTPS URL quietly and prints the response directly to stdout.' },
      ],
      expectedOutput: 'Practicality beats purity. (Live GitHub Zen quote)',
      outputExplanation:
        'Proves packets successfully leave `api`, traverse external internet routers, and return safely inside the container.',
      whatThisDoes:
        'Packets travel `Node container -> eth0 -> Docker bridge -> Host routing`, where Linux `iptables MASQUERADE` rewrites the private `172.19.0.3` source IP to your host’s real public/LAN IP so external servers know where to send replies back.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Outbound path: Container -> eth0 -> Bridge -> Host routing -> NAT/MASQUERADE -> External network.',
        highlightLabel: 'Outbound NAT',
      },
      commonError: {
        symptom: 'Outbound request works locally, yet external clients still cannot reach `:3000` on your container',
        fix: 'Outbound NAT (`MASQUERADE`) NEVER opens inbound host ports. You still need `-p 3000:3000` for inbound client requests.',
      },
      keyTakeaways: [
        'Outbound NAT lets private containers initiate external connections automatically.',
        'Outbound internet access works without `-p`; inbound traffic explicitly requires `-p`.',
      ],
      nextStepHint: 'Publish host port `3000` with `-p 3000:3000` and prove MongoDB’s volume survives container deletion.',
    },
    {
      id: 'p4-s6',
      title: 'Publish the Node.js API port and verify volume persistence',
      intro:
        'Right now `api` listens inside `mern-net` on port 3000, unreachable from your laptop browser. Let us publish `-p 3000:3000` so external clients hit `api` cleanly while `mongo` stays private.',
      goal: 'Recreate `api` with `-p 3000:3000` and prove `mongo-data` survives deleting and recreating `mongo`.',
      whyItMatters:
        'In real stacks, only the public entrypoint (`api` or proxy) exposes a `-p` port while databases stay internal with durable volumes.',
      prerequisites: '`mern-net`, `mongo`, and `mongo-data` active from previous steps.',
      whereToRun: 'Your local terminal.',
      language: 'bash',
      commandOrCode:
        'docker rm -f api && docker run -d --name api --network mern-net -p 3000:3000 -e MONGO_URI=mongodb://mongo:27017/app my-node-api:1.0',
      commandBreakdown: [
        { token: 'docker rm -f api', meaning: 'Removes the internal-only `api` container before recreating it with port mapping.' },
        { token: '-p 3000:3000', meaning: 'Adds an inbound `iptables DNAT` rule mapping Host port `3000` -> Container port `3000`.' },
      ],
      expectedOutput: `api
9c77f01a8d42... (new published api container ID)`,
      outputExplanation:
        'Understand the three port concepts: **Container port** (`3000` inside Node), **Host port** (`3000` on your machine), and **Published port** (`-p 3000:3000` DNAT rule connecting them).',
      whatThisDoes:
        'Browser/Postman requests hit `Host port 3000`, Docker kernel forwarding (`DNAT`) rewrites the destination to `172.19.0.3:3000`, `api` queries `mongo:27017` internally over `mern-net`, and `mongo` persists state safely in `mongo-data`.',
      verifyCommand: 'curl -s http://localhost:3000/health && docker rm -f mongo && docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      verifyOutput: `{"status":"ok","db":"connected"}
(Recreating mongo remounts existing mongo-data volume with zero data loss)`,
      verifyExplanation:
        'First command proves host traffic reaches `api` -> `mongo`; recreating `mongo` against `mongo-data` preserves every stored document.',
      whatsHappeningInside: {
        kind: 'port-map',
        caption: 'Browser/Postman -> Host :3000 -> iptables DNAT -> API container :3000.',
        highlightLabel: 'Published :3000',
      },
      commonError: {
        symptom: 'Port 3000 already bound error when starting published `api`',
        fix: 'Stop any local non-Docker `node` process running on 3000 or publish `-p 3001:3000` cleanly.',
      },
      keyTakeaways: [
        'Container port = internal listener; Host port = laptop socket; `-p HOST:CONTAINER` publishes the DNAT rule.',
        'Database containers stay safest with zero `-p` flags and a dedicated named volume.',
      ],
      checkpoint: {
        question: 'What happens to data inside `mongo-data` if you run `docker rm -f mongo`?',
        options: [
          'The data survives safely inside the host Docker volume and reattaches to new `mongo` containers.',
          'All collections are deleted together with the container.',
          'Docker deletes named volumes unless `--keep-vol` is passed.',
        ],
        correctIndex: 0,
        explanation: 'Named volumes live independently of containers and are removed only when explicitly deleted (`docker volume rm`).',
      },
    },
  ],
};
