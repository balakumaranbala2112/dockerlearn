export type ProjectVisualKind =
  | 'port-map'
  | 'layer-cache'
  | 'multi-stage'
  | 'bridge-dns'
  | 'tier-isolation'
  | 'compose-stack'
  | 'ec2-prod'
  | 'file-tree';

export interface ProjectStepVisual {
  kind: ProjectVisualKind;
  caption: string;
  highlightLabel?: string;
  treeLines?: string[];
}

export interface ProjectStepCheckpoint {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CommandArgumentExplanation {
  token: string;
  meaning: string;
}

export interface ProjectStep {
  id: string;
  title: string;
  intro: string;
  goal: string;
  whyItMatters: string;
  prerequisites?: string;
  whereToRun: string;
  language: 'bash' | 'dockerfile' | 'yaml' | 'nginx' | 'json' | 'text';
  filename?: string;
  commandOrCode: string;
  commandBreakdown: CommandArgumentExplanation[];
  expectedOutput: string;
  outputExplanation: string;
  whatThisDoes: string;
  verifyCommand?: string;
  verifyOutput?: string;
  verifyExplanation?: string;
  whatsHappeningInside: ProjectStepVisual;
  commonError?: {
    symptom: string;
    fix: string;
  };
  keyTakeaways: string[];
  nextStepHint?: string;
  checkpoint?: ProjectStepCheckpoint;
}

export interface GuidedProject {
  id: string;
  slug: string;
  number: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  estimatedMinutes: number;
  learningObjectives: string[];
  finalConcepts?: string[];
  prerequisites?: string[];
  relatedDoc: string;
  steps: ProjectStep[];
}
