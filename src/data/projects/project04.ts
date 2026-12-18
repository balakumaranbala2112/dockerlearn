import type { GuidedProject } from './types';

export const PROJECT_04: GuidedProject = {
  id: 'lab-04',
  number: '04',
  title: 'Connecting Node.js with MongoDB',
  level: 'Intermediate',
  summary:
    'Wire an API container and a MongoDB database container over a custom bridge network using automatic container-name DNS and persistent volume storage.',
  estimatedMinutes: 25,
  prerequisites: ['Project 02: Dockerizing Node.js', 'Ch 05 & 06: Bridge DNS + Volumes'],
  relatedDoc: '/docs/docker-volumes-and-storage/mongodb-persistent-storage',
  steps: [
    {
      id: 'p4-s1',
      title: 'Understand why localhost and default bridge fail',
      goal: 'Learn why an API container cannot talk to MongoDB at localhost:27017 or by name on docker0.',
      language: 'text',
      filename: 'networking mental model',
      commandOrCode: 'Inside API container:\n  mongodb://localhost:27017/app  -> WRONG (talks to API container itself!)\n  mongodb://mongo:27017/app      -> RIGHT (resolved by Docker DNS on custom bridge!)',
      whatThisDoes:
        'Fixes the number-one multi-container beginner bug: every container has its own `localhost`, so services find each other via container name on a custom network.',
      expectedOutput: '(bridge DNS model understood)',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Docker embedded DNS (127.0.0.11) translates `mongo` -> 172.19.0.2 ONLY on custom bridge networks.',
        highlightLabel: 'Custom Bridge DNS',
      },
      commonError: {
        symptom: 'Mongoose throws `ECONNREFUSED 127.0.0.1:27017` inside Docker.',
        fix: 'Replace `localhost` / `127.0.0.1` in `MONGO_URI` with the database container name `mongo` on a shared custom network.',
      },
      checkpoint: {
        question: 'Inside the `api` container, what does `localhost:27017` point to?',
        options: [
          'The MongoDB container automatically.',
          'The `api` container itself (its own isolated loopback), NOT the `mongo` container.',
          'Your laptop macOS/Windows host machine.',
        ],
        correctIndex: 1,
        explanation: 'Every container owns an isolated network namespace with its own separate `localhost`.',
      },
    },
    {
      id: 'p4-s2',
      title: 'Create a user-defined bridge network',
      goal: 'Provision custom network mern-net so attached containers can resolve each other by name.',
      language: 'bash',
      commandOrCode: 'docker network create mern-net',
      whatThisDoes:
        'Creates an isolated software bridge network with built-in automatic DNS resolution (`127.0.0.11`) for every container attached to `mern-net`.',
      expectedOutput: '7b91e044a2c8d1f09b12a34c567890abcdef1234567890abcdef1234567890ab',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'New user-defined bridge mern-net initialized with embedded DNS.',
        highlightLabel: 'mern-net created',
      },
      commonError: {
        symptom: 'Error response from daemon: network with name mern-net already exists.',
        fix: 'Inspect it with `docker network inspect mern-net` or reuse the existing network cleanly.',
      },
      checkpoint: {
        question: 'Does the built-in default `bridge` (`docker0`) support automatic container-name DNS lookup?',
        options: [
          'Yes, all Docker networks have automatic DNS.',
          'No. Only user-defined networks created with `docker network create` or Compose include automatic container-name DNS.',
          'Only if you expose port 53.',
        ],
        correctIndex: 1,
        explanation: 'Docker preserves legacy `docker0` without DNS; user-defined bridges unlock automatic service discovery.',
      },
    },
    {
      id: 'p4-s3',
      title: 'Create a persistent named volume for MongoDB',
      goal: 'Provision named volume mongo-data so database records survive container upgrades or deletions.',
      language: 'bash',
      commandOrCode: 'docker volume create mongo-data',
      whatThisDoes:
        'Allocates durable storage managed by the Docker daemon under `/var/lib/docker/volumes/mongo-data/_data` independent of container lifecycles.',
      expectedOutput: 'mongo-data',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Named storage created outside any temporary container writable layer.',
        treeLines: ['/var/lib/docker/volumes/', '  └── mongo-data/_data  (persistent across rm/recreate)'],
      },
      commonError: {
        symptom: 'Database starts completely blank after `docker rm -f mongo` and `docker run`.',
        fix: 'Attach `-v mongo-data:/data/db` so MongoDB writes outside the ephemeral container writable layer.',
      },
      checkpoint: {
        question: 'Where does the official `mongo:7` image store its database files inside the container?',
        options: [
          '/var/lib/postgresql/data',
          '/data/db',
          '/app/mongodb',
        ],
        correctIndex: 1,
        explanation: 'MongoDB writes data files to `/data/db` by default inside official `mongo` containers.',
      },
    },
    {
      id: 'p4-s4',
      title: 'Start MongoDB attached to mern-net and mongo-data',
      goal: 'Launch the database container on the custom network with persistent storage mounted at /data/db.',
      language: 'bash',
      commandOrCode: 'docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      whatThisDoes:
        'Runs MongoDB 7 detached as `mongo`, plugs its network interface onto `mern-net`, and connects durable volume `mongo-data` at `/data/db`. Notice no host `-p 27017:27017` is needed unless debugging from host tools.',
      expectedOutput: '91a20e44b1c80f1234567890abcdef1234567890abcdef1234567890abcdef12',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Container `mongo` registers `mongo -> IP` inside mern-net DNS and mounts `mongo-data`.',
        highlightLabel: 'mongo on mern-net',
      },
      commonError: {
        symptom: 'Exposing `-p 27017:27017` to `0.0.0.0` on cloud VMs without auth.',
        fix: 'Leave database ports unmapped (internal to `mern-net`) or bind strictly to `127.0.0.1:27017:27017` for local dev tools.',
      },
      checkpoint: {
        question: 'Can your `api` container on `mern-net` reach `mongo:27017` even without `-p 27017:27017`?',
        options: [
          'No, containers require `-p` to talk to each other.',
          'Yes! Containers on the same user-defined network communicate directly over internal ports without publishing ports to the host.',
          'Only over UDP.',
        ],
        correctIndex: 1,
        explanation: 'Publishing (`-p`) is strictly for outside host/internet traffic; internal containers connect directly over Docker virtual bridge.',
      },
    },
    {
      id: 'p4-s5',
      title: 'Verify MongoDB startup logs',
      goal: 'Confirm MongoDB initialized cleanly and is listening on port 27017.',
      language: 'bash',
      commandOrCode: 'docker logs --tail 15 mongo',
      whatThisDoes:
        'Checks the end of MongoDB stdout logs for its `"Waiting for connections"` readiness confirmation.',
      expectedOutput: '{"msg":"Waiting for connections","attr":{"port":27017}}',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'mongod initialized WiredTiger files in mongo-data and opened port 27017 inside mern-net.',
        treeLines: ['mongo container (172.19.0.2:27017) -> waiting for connections'],
      },
      commonError: {
        symptom: 'Container exits with `WiredTiger` permission error on host bind mounts.',
        fix: 'Use a Docker named volume (`-v mongo-data:/data/db`) instead of Windows/macOS host folder binds for MongoDB.',
      },
      checkpoint: {
        question: 'Why does MongoDB work reliably on Windows/macOS with named volumes instead of host bind mounts?',
        options: [
          'Named volumes live natively on the Linux VM ext4 filesystem, avoiding host OS locking/permission quirks.',
          'Host bind mounts cannot store JSON files.',
          'Named volumes double MongoDB query speed automatically via RAM.',
        ],
        correctIndex: 0,
        explanation: 'MongoDB WiredTiger storage relies on Linux POSIX file locking best served by native named volumes.',
      },
    },
    {
      id: 'p4-s6',
      title: 'Inspect mern-net to see MongoDB assigned IP',
      goal: 'Use docker network inspect to verify container endpoints attached to mern-net.',
      language: 'bash',
      commandOrCode: 'docker network inspect mern-net --format "{{json .Containers}}"',
      whatThisDoes:
        'Queries Docker daemon network state to verify `mongo` IPv4 address and confirm DNS registration.',
      expectedOutput: '{"91a20e44b1c8...":{"Name":"mongo","IPv4Address":"172.19.0.2/16"}}',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Docker assigns ephemeral bridge IPs dynamically while DNS maps the fixed name `mongo`.',
        highlightLabel: 'mongo -> 172.19.0.2',
      },
      commonError: {
        symptom: 'Hardcoding `172.19.0.2` in `.env` files.',
        fix: 'Never hardcode bridge IPs! Always use container hostname `mongo`, because IPs can shift on container restart.',
      },
      checkpoint: {
        question: 'Why should your app connect to `mongodb://mongo:27017/app` instead of `mongodb://172.19.0.2:27017/app`?',
        options: [
          'Bridge IPs are reassigned dynamically when containers recreate, whereas `mongo` DNS updates automatically.',
          'Node.js rejects IPv4 addresses in connection strings.',
          'Docker forbids IP connections.',
        ],
        correctIndex: 0,
        explanation: 'Container IPs are ephemeral; embedded DNS tracks container names reliably.',
      },
    },
    {
      id: 'p4-s7',
      title: 'Verify named volume mount in mongo inspect',
      goal: 'Double-check that /data/db points cleanly to named volume mongo-data.',
      language: 'bash',
      commandOrCode: 'docker inspect --format "{{json .Mounts}}" mongo',
      whatThisDoes:
        'Audits the active storage mounts of the running `mongo` container to make sure data hits `mongo-data`.',
      expectedOutput: '[{"Type":"volume","Name":"mongo-data","Destination":"/data/db","RW":true}]',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Mount inspection confirms Type="volume" RW=true mapped to `/data/db`.',
        treeLines: ['Type: volume | Name: mongo-data -> Container: /data/db (RW: true)'],
      },
      commonError: {
        symptom: 'A typo like `/data/dbs` leaves `/data/db` writing into the ephemeral writable layer.',
        fix: 'Inspect `.Mounts` and verify `Destination` is strictly `/data/db`.',
      },
      checkpoint: {
        question: 'What happens if you accidentally mount `mongo-data:/data/dbs` (extra s)?',
        options: [
          'Docker renames the MongoDB folder automatically.',
          'MongoDB writes real records to `/data/db` inside the ephemeral container layer, losing data on `docker rm`.',
          'MongoDB fails to start immediately.',
        ],
        correctIndex: 1,
        explanation: 'Mount destinations must match the exact directory path where the database writes.',
      },
    },
    {
      id: 'p4-s8',
      title: 'Start your Node.js API container on mern-net',
      goal: 'Launch the api container attached to mern-net passing MONGO_URI=mongodb://mongo:27017/app.',
      language: 'bash',
      commandOrCode:
        'docker run -d --name api --network mern-net -p 3000:3000 -e MONGO_URI=mongodb://mongo:27017/app node-api:1.0.0',
      whatThisDoes:
        'Connects `api` to `mern-net` alongside `mongo`, injects the database connection string dynamically via `-e`, and exposes HTTP port 3000.',
      expectedOutput: '2b84f190c3a2...',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: 'Both `api` and `mongo` sit on mern-net; `api` resolves `mongo` via 127.0.0.11.',
        highlightLabel: 'api -> mongo:27017',
      },
      commonError: {
        symptom: 'Mongoose connection times out after forgetting `--network mern-net` on the second `docker run`.',
        fix: 'Either recreate `api` with `--network mern-net` OR hot-plug it with `docker network connect mern-net api`.',
      },
      checkpoint: {
        question: 'Why pass `MONGO_URI` via `-e` at `docker run` rather than hardcoding it in Dockerfile `ENV`?',
        options: [
          'So the exact same image runs unchanged in dev, staging, and production just by swapping runtime env.',
          'Docker forbids `mongodb://` strings inside Dockerfiles.',
          'Because `-e` automatically encrypts network traffic.',
        ],
        correctIndex: 0,
        explanation: 'Keeping environment config separate from immutable images follows Twelve-Factor App practice.',
      },
    },
    {
      id: 'p4-s9',
      title: 'Test container-to-container DNS resolution live',
      goal: 'Verify from inside the api container that hostname `mongo` resolves cleanly.',
      language: 'bash',
      commandOrCode: 'docker exec api getent hosts mongo',
      whatThisDoes:
        'Queries DNS inside the running `api` container network namespace to verify Docker embedded DNS returns `mongo` bridge IP.',
      expectedOutput: '172.19.0.2      mongo  mongo',
      whatsHappeningInside: {
        kind: 'bridge-dns',
        caption: '`api` queries 127.0.0.11 -> resolves `mongo` -> 172.19.0.2 seamlessly.',
        highlightLabel: 'DNS lookup OK',
      },
      commonError: {
        symptom: 'Command prints nothing or fails to resolve.',
        fix: 'Run `docker network inspect mern-net` and make sure BOTH containers appear in the `Containers` list.',
      },
      checkpoint: {
        question: 'Which DNS server IP inside custom bridge containers handles resolving `mongo`?',
        options: [
          '8.8.8.8 (Google DNS)',
          '127.0.0.11 (Docker embedded DNS resolver)',
          '127.0.0.1',
        ],
        correctIndex: 1,
        explanation: 'Docker injects `127.0.0.11` into `/etc/resolv.conf` on user-defined bridge containers.',
      },
    },
    {
      id: 'p4-s10',
      title: 'Prove database persistence across container deletion',
      goal: 'Write a test record, destroy and recreate the mongo container, and verify data survives inside mongo-data.',
      language: 'bash',
      commandOrCode:
        'docker exec mongo mongosh --quiet --eval "db.notes.insertOne({ok:true})" && docker rm -f mongo && docker run -d --name mongo --network mern-net -v mongo-data:/data/db mongo:7',
      whatThisDoes:
        'Inserts a real document, forcefully destroys the database container, starts a fresh `mongo` container wired to the exact same `mongo-data` volume, keeping records intact.',
      expectedOutput: '{ acknowledged: true }\nmongo\n6c90e1a2b441...',
      whatsHappeningInside: {
        kind: 'file-tree',
        caption: 'Container destroyed and recreated cleanly; `mongo-data` stays mounted with original documents.',
        treeLines: ['Old mongo container (deleted)', 'mongo-data volume (INTACT) ---> New mongo:7 container'],
      },
      commonError: {
        symptom: 'Running `docker volume prune -a` while recreating containers and accidentally wiping `mongo-data`.',
        fix: 'Leave named volumes attached or avoid `-a`/`--volumes` prunes during upgrades.',
      },
      checkpoint: {
        question: 'When replacing `mongo:7` with a newer patch release attached to `-v mongo-data:/data/db`, what happens to existing collections?',
        options: [
          'They stay safely intact inside `mongo-data` and reattach to the new container.',
          'Docker initializes a blank database unless exported first.',
          'Docker merges old and new collections under a random volume name.',
        ],
        correctIndex: 0,
        explanation: 'Reattaching the same named volume preserves your database seamlessly across container replacements.',
      },
    },
  ],
};
