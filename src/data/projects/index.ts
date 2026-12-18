export type {
  CommandArgumentExplanation,
  GuidedProject,
  ProjectCommand,
  ProjectFile,
  ProjectStep,
  ProjectStepCheckpoint,
  ProjectStepVisual,
  ProjectTroubleshootingItem,
  ProjectVisualKind,
} from './types';

import { PROJECT_01 } from './project01';
import { PROJECT_02 } from './project02';
import { PROJECT_03 } from './project03';
import { PROJECT_04 } from './project04';
import { PROJECT_05 } from './project05';
import { PROJECT_06 } from './project06';
import { PROJECT_07 } from './project07';
import { PROJECT_08 } from './project08';
import type { GuidedProject } from './types';

export const GUIDED_PROJECTS: GuidedProject[] = [
  PROJECT_01,
  PROJECT_02,
  PROJECT_03,
  PROJECT_04,
  PROJECT_05,
  PROJECT_06,
  PROJECT_07,
  PROJECT_08,
];

export function getProjectBySlugOrId(slugOrId?: string | null): GuidedProject | undefined {
  if (!slugOrId) return undefined;
  return GUIDED_PROJECTS.find((p) => p.slug === slugOrId || p.id === slugOrId);
}

/** Single source of truth for step counts derived directly from GUIDED_PROJECTS. */
export function getProjectStepCount(projectId?: string | null): number | undefined {
  const project = getProjectBySlugOrId(projectId);
  return project?.steps.length;
}

export function getProjectUrl(project: Pick<GuidedProject, 'slug'>): string {
  return `/projects/${project.slug}`;
}
