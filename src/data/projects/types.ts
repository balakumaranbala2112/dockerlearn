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

export interface ProjectCommand {
  label: string;
  command: string;
  windowsCommand?: string;
  explanation: string;
  breakdown?: CommandArgumentExplanation[];
  expectedOutput: string;
  outputAnnotations?: { match: string; note: string }[];
  variesNote?: string;
}

export interface ProjectFile {
  path: string;
  language: ProjectStep['language'];
  content: string;
  explanation?: { lines: string; note: string }[];
}

export interface ProjectTroubleshootingItem {
  symptom: string;
  cause: string;
  fix: string;
}

export interface ProjectStep {
  id: string;
  title: string;
  intro: string;
  goal: string;
  whyItMatters: string;
  prerequisites?: string;
  whereToRun: string;
  language: 'bash' | 'dockerfile' | 'yaml' | 'nginx' | 'json' | 'javascript' | 'ini' | 'text';
  filename?: string;
  commandOrCode: string;
  commandBreakdown: CommandArgumentExplanation[];
  expectedOutput: string;
  outputExplanation: string;
  whatThisDoes: string;
  verifyCommand?: string;
  verifyOutput?: string;
  verifyExplanation?: string;
  beforeYouStart?: string[];
  files?: ProjectFile[];
  commands?: ProjectCommand[];
  doneWhen?: string[];
  troubleshooting?: ProjectTroubleshootingItem[];
  cleanup?: string;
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
  outcomeSummary?: string;
  estimatedMinutes: number;
  learningObjectives: string[];
  finalConcepts?: string[];
  prerequisites?: string[];
  relatedDoc: string;
  steps: ProjectStep[];
}
