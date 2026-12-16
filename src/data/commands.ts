export {
  COMMAND_CATEGORIES,
  type CommandCategory,
  type CommandEntry,
  type CommandFlag,
} from './commands/types';

export {
  DOCKER_FLAG_DEFINITIONS,
  extractDockerFlagsFromCode,
  lookupDockerFlag,
  type FlagTooltipDefinition,
} from './commands/flags';

import { COMMANDS_CATALOG_A } from './commands/catalogA';
import { COMMANDS_CATALOG_B } from './commands/catalogB';
import { COMMANDS_CATALOG_C } from './commands/catalogC';
import type { CommandEntry } from './commands/types';

export const DOCKER_COMMANDS: CommandEntry[] = [
  ...COMMANDS_CATALOG_A,
  ...COMMANDS_CATALOG_B,
  ...COMMANDS_CATALOG_C,
];
