import type { ArchNodeCategory } from '@/components/diagrams/engine/types';

export interface IllustrationTone {
  fill: string;
  stroke: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
  dashed?: boolean;
  locked?: boolean;
}

export const CATEGORY_TONES: Record<ArchNodeCategory, IllustrationTone> = {
  client: {
    fill: 'var(--ch-01-subtle)',
    stroke: 'var(--ch-01)',
    accent: 'var(--ch-01)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-01)',
  },
  daemon: {
    fill: 'var(--ch-02-subtle)',
    stroke: 'var(--ch-02)',
    accent: 'var(--ch-02)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-02)',
  },
  runtime: {
    fill: 'var(--ch-04-subtle)',
    stroke: 'var(--ch-04)',
    accent: 'var(--ch-04)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-04)',
  },
  kernel: {
    fill: 'var(--surface)',
    stroke: 'var(--ch-09)',
    accent: 'var(--ch-09)',
    badgeBg: 'var(--ch-09-subtle)',
    badgeText: 'var(--ch-09)',
    locked: true,
  },
  hardware: {
    fill: 'var(--surface)',
    stroke: 'var(--muted-foreground)',
    accent: 'var(--muted-foreground)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--foreground)',
  },
  os: {
    fill: 'var(--ch-09-subtle)',
    stroke: 'var(--ch-09)',
    accent: 'var(--ch-09)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-09)',
  },
  app: {
    fill: 'var(--brand-subtle)',
    stroke: 'var(--brand)',
    accent: 'var(--brand)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--brand)',
    dashed: true,
  },
  registry: {
    fill: 'var(--ch-03-subtle)',
    stroke: 'var(--ch-03)',
    accent: 'var(--ch-03)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-03)',
    locked: true,
  },
  problem: {
    fill: 'var(--danger-subtle)',
    stroke: 'var(--danger)',
    accent: 'var(--danger)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--danger)',
  },
  solution: {
    fill: 'var(--success-subtle)',
    stroke: 'var(--success)',
    accent: 'var(--success)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--success)',
  },
  network: {
    fill: 'var(--ch-05-subtle)',
    stroke: 'var(--ch-05)',
    accent: 'var(--ch-05)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-05)',
  },
  storage: {
    fill: 'var(--ch-06-subtle)',
    stroke: 'var(--ch-06)',
    accent: 'var(--ch-06)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-06)',
  },
  security: {
    fill: 'var(--ch-08-subtle)',
    stroke: 'var(--ch-08)',
    accent: 'var(--ch-08)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-08)',
    locked: true,
  },
  compose: {
    fill: 'var(--ch-07-subtle)',
    stroke: 'var(--ch-07)',
    accent: 'var(--ch-07)',
    badgeBg: 'var(--background)',
    badgeText: 'var(--ch-07)',
  },
};
