import { compileDiagramSpec } from '@/components/diagrams/engine/layoutEngine';
import type { FlowDiagramDefinition } from '@/components/diagrams/engine/types';

export const chapter06Specs: FlowDiagramDefinition[] = [
  compileDiagramSpec({
    id: 'why-containers-lose-data',
    title: 'Ephemeral Upperdir vs Persistent Volume Lifecycle',
    chapterLabel: 'Chapter 06 · Topic 46',
    lessonUrl: '/docs/docker-volumes-and-storage/why-containers-lose-data',
    layout: 'split-compare',
    summary: 'Shows why writes inside an unmounted container vanish on `docker rm` while named volumes survive upgrades.',
    nodes: [
      { id: 'eph-write', lane: 'left', label: 'Write to /data/db (No Volume)', category: 'storage', description: 'Lands in container OverlayFS upperdir.' },
      { id: 'eph-rm', lane: 'left', label: 'docker rm -> Data Destroyed', category: 'problem', description: 'Upperdir lifecycle is coupled to the container.' },
      { id: 'vol-write', lane: 'right', label: 'Write to Named Volume', category: 'storage', description: 'Stored under /var/lib/docker/volumes/pgdata.' },
      { id: 'vol-rm', lane: 'right', label: 'docker rm -> Volume Retained', category: 'solution', description: 'New upgraded container mounts the exact same data.', cliCommand: 'docker volume ls' },
    ],
    edges: [
      { source: 'eph-write', target: 'eph-rm', protocol: 'Deletes' },
      { source: 'vol-write', target: 'vol-rm', protocol: 'Preserves' },
    ],
  }),
  compileDiagramSpec({
    id: 'docker-volumes',
    title: 'Docker Named Volume Lifecycle',
    chapterLabel: 'Chapter 06 · Topic 47',
    lessonUrl: '/docs/docker-volumes-and-storage/docker-volumes',
    layout: 'left-to-right',
    summary: 'Follows creating a named volume, populating initial image files on first mount, and attaching to an upgraded container.',
    nodes: [
      { id: 'create', label: '1. docker volume create', sublabel: 'Managed Host Storage', category: 'storage', description: 'Allocates persistent directory managed by dockerd.', cliCommand: 'docker volume create pgdata' },
      { id: 'attach1', label: '2. Mount in v1 Container', sublabel: 'pgdata:/var/lib/postgresql/data', category: 'app', description: 'First mount copies non-empty image target contents into empty volume.' },
      { id: 'upgrade', label: '3. Re-Attach in v2 Container', sublabel: 'Zero Data Loss Upgrade', category: 'solution', description: 'Remove v1 container and mount pgdata into newer image tag.' },
    ],
  }),
  compileDiagramSpec({
    id: 'bind-mounts',
    title: 'Bind Mount Host-to-Container Live Sync',
    chapterLabel: 'Chapter 06 · Topic 48',
    lessonUrl: '/docs/docker-volumes-and-storage/bind-mounts',
    layout: 'left-to-right',
    summary: 'Illustrates direct inode/folder mapping from host workspace to container `/app` for hot reload.',
    nodes: [
      { id: 'ide', label: 'Host Code Editor', sublabel: './src/server.ts Saved', category: 'client', description: 'Developer edits source files on host machine.' },
      { id: 'mount', label: 'Bind Mount (-v ./src:/app/src)', sublabel: 'Host Path Override', category: 'storage', description: 'Masks container /app/src with live host directory.', cliCommand: 'docker run -v ./src:/app/src:ro node:22-alpine' },
      { id: 'watch', label: 'Container Dev Watcher', sublabel: 'Instant Hot Reload', category: 'app', description: 'Vite/nodemon detects file changes immediately without rebuilding.' },
    ],
  }),
  compileDiagramSpec({
    id: 'tmpfs-mounts',
    title: 'In-Memory tmpfs Mount Architecture',
    chapterLabel: 'Chapter 06 · Topic 49',
    lessonUrl: '/docs/docker-volumes-and-storage/tmpfs-mounts',
    layout: 'layered-stack',
    summary: 'Shows how tmpfs keeps sensitive tokens and scratch files purely in volatile host RAM.',
    nodes: [
      { id: 'app', label: 'Container Process', sublabel: 'Reads /run/tokens', category: 'app', description: 'Accesses ephemeral credentials or high-speed cache files.' },
      { id: 'ram', label: 'Host Kernel Page Cache (RAM)', sublabel: '--mount type=tmpfs,dst=/run/tokens', category: 'security', description: 'Never flushed to disk; vanishes immediately on container stop.', cliCommand: 'docker run --mount type=tmpfs,dst=/tmp,tmpfs-size=64m alpine' },
    ],
  }),
  compileDiagramSpec({
    id: 'mongodb-persistent-storage',
    title: 'MongoDB Persistent Volume & Config Mapping',
    chapterLabel: 'Chapter 06 · Topic 51',
    lessonUrl: '/docs/docker-volumes-and-storage/mongodb-persistent-storage',
    layout: 'left-to-right',
    summary: 'Wires MongoDB’s `/data/db` and `/data/configdb` to persistent named volumes with UID ownership safety.',
    nodes: [
      { id: 'mongo', label: 'MongoDB Container (mongo:7)', sublabel: 'UID 999 (mongodb)', category: 'registry', description: 'Runs mongod writing WiredTiger data files.' },
      { id: 'datadb', label: 'Volume: mongo_data', sublabel: 'Mounted at /data/db', category: 'storage', description: 'Persists collections, indexes, and journal files across restarts.' },
      { id: 'cfgdb', label: 'Volume: mongo_config', sublabel: 'Mounted at /data/configdb', category: 'storage', description: 'Persists keyfiles and cluster metadata.', cliCommand: 'docker run -d -v mongo_data:/data/db -v mongo_config:/data/configdb mongo:7' },
    ],
    edges: [
      { source: 'mongo', target: 'datadb', protocol: 'WiredTiger RW' },
      { source: 'mongo', target: 'cfgdb', protocol: 'Config RW' },
    ],
  }),
  compileDiagramSpec({
    id: 'database-backup-restore',
    title: 'Volume Backup & Restore via Ephemeral Helper',
    chapterLabel: 'Chapter 06 · Topic 52',
    lessonUrl: '/docs/docker-volumes-and-storage/database-backup-and-restore',
    layout: 'left-to-right',
    summary: 'Demonstrates safe online logical dumps (pg_dump) and offline tar snapshots (after stopping the DB) via an Alpine helper container.',
    nodes: [
      { id: 'vol', label: 'Named Volume (pgdata)', sublabel: 'Stopped DB (for tar) / Live (pg_dump)', category: 'storage', description: 'Holds database files decoupled from containers; stop the database first before taking raw tar archives.' },
      { id: 'helper', label: 'Ephemeral Alpine Helper', sublabel: '--rm + :ro Volume + ./backups Bind', category: 'daemon', description: 'Archives quiesced volume files cleanly into host ./backups folder.', cliCommand: 'docker stop pg-db && docker run --rm -v pgdata:/src:ro -v ./backups:/dst alpine tar czf /dst/pg.tar.gz -C /src .' },
      { id: 'offsite', label: 'Host Archive / S3 Bucket', sublabel: 'backup-2026-12-15.tar.gz', category: 'solution', description: 'Off-host backup ready for disaster recovery tests.' },
    ],
  }),
];
