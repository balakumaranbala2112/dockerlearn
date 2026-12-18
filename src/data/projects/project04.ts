import type { GuidedProject } from './types';

export const PROJECT_04: GuidedProject = {
  id: 'lab-04',
  number: '04',
  title: 'Connecting Node.js with MongoDB',
  level: 'Intermediate',
  summary:
    'Build a multi-container Node API + MongoDB network step by step: watch containers join a custom bridge, trace veth/DNS packet flows, separate outbound NAT from inbound ports, and prove volume persistence.',
  estimatedMinutes: 20,
  learningObjectives: [
    'Provision a user-defined Docker bridge network (`mern-net`) with automatic DNS resolution.',
    'Connect MongoDB and Node.js containers without publishing database ports to the host.',
    'Trace internal `eth0 -> veth -> bridge` packets, outbound `NAT/MASQUERADE`, and inbound `-p` DNAT.',
  ],
  prerequisites: ['Project 02: Dockerizing a Node.js application', 'Ch 05 & 06: Bridge DNS + Volumes'],
  relatedDoc: '/docs/docker-networking/docker-dns-resolution',
  steps: [
    {
      id: 'p4-s1',
      title: 'Create a user-defined bridge network',
      goal: 'Provision custom network mern-net so containers can resolve each other by name cleanly.',
      language: 'bash',
      commandOrCode: 'docker network create mern-net',
      whatThisDoes:
        'Creates an isolated software bridge (`br-mern-net`) on the Docker host with its own subnet (`172.19.0.0/16`) and embedded DNS resolver (`127.0.0.11`). Legacy default `docker0` lacks automatic container-name DNS.',
      expectedOutput: '7b91e044a2c8d1f09b12a34c567890abcdef1234567890abcdef1234567890ab',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Docker Host now has `mern-net` (172.19.0.0/16) ready; zero containers attached yet.',
        highlightLabel: 'mern-net created',
      },
      commonError: {
        symptom: 'Mongoose throws `ECONNREFUSED 127.0.0.1:27017` when connecting across containers.',
        fix: 'Never use `localhost` to reach another container; connect to `mongodb://mongo:27017` on a shared custom network.',
      },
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
      title: 'Add MongoDB with persistent volume storage',
      goal: 'Launch the database container on mern-net backed by named volume mongo-data.',
      language: 'bash',
      commandOrCode: 'docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      whatThisDoes:
        'Creates named volume `mongo-data` automatically if absent, starts `mongo` inside `mern-net` (`172.19.0.2`), and mounts persistent storage at `/data/db`. No `-p 27017:27017` is exposed to the outside world.',
      expectedOutput: '91a20e44b1c80f1234567890abcdef1234567890abcdef1234567890abcdef12',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: '`mongo` joins `mern-net` via `eth0 (172.19.0.2)` + `veth` pair and mounts `mongo-data`.',
        highlightLabel: '+ mongo (172.19.0.2)',
      },
      commonError: {
        symptom: 'Database records vanish after recreating the `mongo` container.',
        fix: 'Confirm `-v mongo-data:/data/db` matches MongoDB exact data path (`/data/db`).',
      },
    },
    {
      id: 'p4-s3',
      title: 'Add the Node.js API container to mern-net',
      goal: 'Attach api to mern-net passing MONGO_URI=mongodb://mongo:27017/app.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name api --network mern-net -e MONGO_URI=mongodb://mongo:27017/app my-node-api:1.0',
      whatThisDoes:
        'Plugs a second container (`api`, `172.19.0.3`) onto `mern-net`. Because both `api` and `mongo` attach to the same Linux bridge, they talk directly over internal bridge networking.',
      expectedOutput: '2b84f190c3a2...',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Both `api` (`172.19.0.3`) and `mongo` (`172.19.0.2`) sit inside `mern-net` wired via `veth` pairs.',
        highlightLabel: '+ api (172.19.0.3)',
      },
      checkpoint: {
        question: 'Can `api` reach `mongo:27017` on `mern-net` even though `mongo` has no `-p` flag?',
        options: [
          'Yes! Same-network containers talk over internal bridge interfaces without exposing ports to the host.',
          'No, `-p 27017:27017` is mandatory for all container communication.',
          'Only when running as root.',
        ],
        correctIndex: 0,
        explanation: '`-p` only publishes ports outward to the host; containers on a shared bridge reach each other directly.',
      },
    },
    {
      id: 'p4-s4',
      title: 'Trace container-to-container packet flow & DNS',
      goal: 'Test how api resolves "mongo" via 127.0.0.11 and sends frames across veth + bridge.',
      language: 'bash',
      commandOrCode: 'docker exec api nslookup mongo && docker exec api ping -c 2 mongo',
      whatThisDoes:
        'Shows Docker embedded DNS (`127.0.0.11`) resolving hostname `mongo` -> `172.19.0.2`. Packets travel: `api process -> eth0 -> veth pair -> Linux bridge (br-mern-net) -> veth pair -> mongo eth0 -> mongod`.',
      expectedOutput: `Server:    127.0.0.11
Address 1: 172.19.0.2 mongo.mern-net
PING mongo (172.19.0.2): 56 data bytes, 2 packets transmitted, 2 received`,
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'api -> eth0 -> veth -> br-mern-net -> veth -> eth0 -> mongo (+ 127.0.0.11 DNS).',
        highlightLabel: 'veth -> Bridge Flow',
      },
    },
    {
      id: 'p4-s5',
      title: 'Inspect outbound internet NAT (MASQUERADE)',
      goal: 'Understand how internal bridge containers reach external registries or APIs safely.',
      language: 'bash',
      commandOrCode: 'docker exec api wget -qO- https://api.github.com/zen',
      whatThisDoes:
        'When `api` reaches an external host, packets leave `api eth0 -> br-mern-net -> Host kernel routing`, where Linux `iptables MASQUERADE` rewrites the private `172.19.0.3` source IP to the host public NIC IP so replies return.',
      expectedOutput: 'Design for failure.',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Outbound NAT rewrites private container IP -> Host IP when leaving toward external internet.',
        highlightLabel: 'Outbound MASQUERADE',
      },
    },
    {
      id: 'p4-s6',
      title: 'Publish inbound port (-p 3000:3000) & prove volume safety',
      goal: 'Expose ONLY api externally with DNAT and confirm mongo-data survives container replacement.',
      language: 'bash',
      commandOrCode:
        'docker rm -f api && docker run -d --name api --network mern-net -p 3000:3000 -e MONGO_URI=mongodb://mongo:27017/app my-node-api:1.0 && docker rm -f mongo && docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      whatThisDoes:
        'Distinguishes **inbound DNAT** (`Browser -> Host :3000 -> DNAT -> api :3000`) from outbound NAT, while proving that deleting and recreating `mongo` preserves every database document inside `mongo-data`.',
      expectedOutput: '(API accessible at localhost:3000; mongo-data volume reattached cleanly with zero data loss)',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Inbound DNAT exposes :3000 cleanly while `mongo` stays private and `mongo-data` survives `rm`.',
        highlightLabel: 'DNAT + Persistence',
      },
      checkpoint: {
        question: 'What happens to data inside `mongo-data` if you run `docker rm -f mongo`?',
        options: [
          'The data survives safely inside the host Docker volume and reattaches to new `mongo` containers.',
          'All collections are deleted together with the container.',
          'Docker deletes named volumes unless `--keep-vol` is passed.',
        ],
        correctIndex: 0,
        explanation: 'Named volumes exist independently of containers and are only deleted manually with `docker volume rm`.',
      },
    },
  ],
};
