export type CommandCategory =
  | 'All'
  | 'Images'
  | 'Containers'
  | 'Run Flag Variants'
  | 'Exec & Logs'
  | 'Networks'
  | 'Volumes'
  | 'Build & Buildx'
  | 'Registry'
  | 'Compose'
  | 'System & Cleanup'
  | 'Inspect & Debug'
  | 'Contexts';

export interface CommandFlag {
  flag: string;
  takesValue?: string;
  explanation: string;
}

export interface CommandEntry {
  id: string;
  command: string;
  category: Exclude<CommandCategory, 'All'>;
  syntax: string;
  explanation: string;
  flags: CommandFlag[];
  example: string;
  output: string;
  commonMistakes: string;
  relatedCommands: string[];
}

export const COMMAND_CATEGORIES: CommandCategory[] = [
  'All',
  'Images',
  'Containers',
  'Run Flag Variants',
  'Exec & Logs',
  'Networks',
  'Volumes',
  'Build & Buildx',
  'Registry',
  'Compose',
  'System & Cleanup',
  'Inspect & Debug',
  'Contexts',
];
