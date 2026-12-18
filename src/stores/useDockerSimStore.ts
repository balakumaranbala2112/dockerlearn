import { create } from 'zustand';
import {
  createInitialSimState,
  executeSimulatedDockerCommand,
  type SimCommandResult,
  type SimState,
} from '@/lib/dockerSim/engine';

export type DockerSimEventType =
  | 'image:built'
  | 'image:pulled'
  | 'container:created'
  | 'container:started'
  | 'container:stopped'
  | 'container:removed'
  | 'network:created'
  | 'network:connected'
  | 'volume:created'
  | 'compose:up'
  | 'compose:down';

export interface DockerSimEvent {
  id: string;
  type: DockerSimEventType;
  summary: string;
  command: string;
  timestamp: string;
}

export function diffSimEvents(prev: SimState, next: SimState, command: string): DockerSimEvent[] {
  const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const events: DockerSimEvent[] = [];
  const push = (type: DockerSimEventType, summary: string) => {
    events.push({
      id: `${type}-${Date.now()}-${events.length}`,
      type,
      summary,
      command,
      timestamp: ts,
    });
  };

  for (const net of next.networks) {
    if (!prev.networks.some((n) => n.name === net.name)) {
      push(
        net.name === 'compose_default' ? 'compose:up' : 'network:created',
        `Network "${net.name}" (${net.subnet}) created`
      );
    }
  }
  if (prev.networks.some((n) => n.name === 'compose_default') && !next.networks.some((n) => n.name === 'compose_default')) {
    push('compose:down', 'Compose stack networks torn down');
  }

  for (const vol of next.volumes) {
    if (!prev.volumes.some((v) => v.name === vol.name)) {
      push('volume:created', `Volume "${vol.name}" provisioned`);
    }
  }

  for (const img of next.images) {
    if (!prev.images.some((i) => i.repository === img.repository && i.tag === img.tag)) {
      const isBuild = command.includes('build');
      push(isBuild ? 'image:built' : 'image:pulled', `Image ${img.repository}:${img.tag} stored locally`);
    }
  }

  for (const ct of next.containers) {
    const old = prev.containers.find((c) => c.id === ct.id);
    if (!old) {
      push('container:created', `Container "${ct.name}" (${ct.image}) created on ${ct.network}`);
    } else if (old.network !== ct.network) {
      push('network:connected', `Container "${ct.name}" networks updated (${ct.network})`);
    } else if (old.status !== ct.status) {
      if (ct.status.startsWith('Up')) {
        push('container:started', `Container "${ct.name}" started`);
      } else if (ct.status.startsWith('Exited')) {
        push('container:stopped', `Container "${ct.name}" stopped`);
      }
    }
  }

  for (const old of prev.containers) {
    if (!next.containers.some((c) => c.id === old.id)) {
      push('container:removed', `Container "${old.name}" removed`);
    }
  }

  return events;
}

interface DockerSimStoreState {
  simState: SimState;
  events: DockerSimEvent[];
  setSimState: (next: SimState, commandLabel?: string) => void;
  runCommand: (rawCmd: string) => SimCommandResult;
  resetSim: (customSeed?: SimState) => void;
}

export const useDockerSimStore = create<DockerSimStoreState>((set, get) => ({
  simState: createInitialSimState(),
  events: [],

  setSimState: (next, commandLabel = 'visualizer-sync') => {
    const prev = get().simState;
    const emitted = diffSimEvents(prev, next, commandLabel);
    set({
      simState: next,
      events: emitted.length > 0 ? [...get().events, ...emitted].slice(-25) : get().events,
    });
  },

  runCommand: (rawCmd) => {
    const prev = get().simState;
    const res = executeSimulatedDockerCommand(prev, rawCmd);
    const emitted = diffSimEvents(prev, res.nextState, rawCmd);
    set({
      simState: res.nextState,
      events: emitted.length > 0 ? [...get().events, ...emitted].slice(-25) : get().events,
    });
    return res;
  },

  resetSim: (customSeed) => {
    set({
      simState: customSeed ?? createInitialSimState(),
      events: [],
    });
  },
}));
