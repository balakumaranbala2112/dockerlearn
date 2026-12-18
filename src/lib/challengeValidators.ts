export interface ChallengeValidationResult {
  passed: boolean;
  message: string;
}

export interface DockerfileInstruction {
  instruction: string;
  args: string;
  rawLine: string;
}

/** Parses a Dockerfile into normalized instructions, joining backslash continuations and skipping comments. */
export function parseDockerfileInstructions(source: string): DockerfileInstruction[] {
  const lines = source.split(/\r?\n/);
  const logical: string[] = [];
  let buffer = '';

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!buffer && (!trimmed || trimmed.startsWith('#'))) {
      continue;
    }
    if (trimmed.endsWith('\\')) {
      buffer += `${trimmed.slice(0, -1)} `;
    } else {
      buffer += trimmed;
      if (buffer.trim()) {
        logical.push(buffer.trim());
      }
      buffer = '';
    }
  }
  if (buffer.trim()) {
    logical.push(buffer.trim());
  }

  return logical
    .map((line) => {
      const match = /^([A-Za-z]+)\s+(.*)$/.exec(line);
      if (!match) return null;
      return {
        instruction: match[1].toUpperCase(),
        args: match[2].trim(),
        rawLine: line,
      };
    })
    .filter((item): item is DockerfileInstruction => item !== null);
}

/** Joins shell line continuations and splits a command line into unquoted tokens. */
export function tokenizeShellCommand(source: string): string[] {
  const joined = source.replace(/\\\r?\n/g, ' ');
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < joined.length; i += 1) {
    const ch = joined[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return tokens;
}

export interface YamlNode {
  key: string;
  value: string;
  indent: number;
  children: YamlNode[];
  listItems: string[];
}

/** Lightweight indentation-tree parser for Docker Compose YAML verification. */
export function parseYamlTree(source: string): YamlNode[] {
  const roots: YamlNode[] = [];
  const stack: YamlNode[] = [];

  for (const rawLine of source.split(/\r?\n/)) {
    const noComment = rawLine.replace(/\s+#.*$/, '');
    if (!noComment.trim() || noComment.trim().startsWith('#')) continue;

    const indent = noComment.search(/\S/);
    const trimmed = noComment.trim();

    if (trimmed.startsWith('- ')) {
      const listVal = trimmed.slice(2).trim();
      while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
        stack.pop();
      }
      const parent = stack[stack.length - 1];
      if (parent) {
        parent.listItems.push(listVal);
      }
      continue;
    }

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    const value = trimmed.slice(colonIdx + 1).trim();
    const node: YamlNode = { key, value, indent, children: [], listItems: [] };

    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1];
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
    stack.push(node);
  }

  return roots;
}

function findYamlPath(nodes: YamlNode[], path: string[]): YamlNode | undefined {
  let currentList = nodes;
  let found: YamlNode | undefined;
  for (const segment of path) {
    found = currentList.find((n) => n.key === segment);
    if (!found) return undefined;
    currentList = found.children;
  }
  return found;
}

export function verifyChallenge01(code: string): ChallengeValidationResult {
  const tokens = tokenizeShellCommand(code);
  const runIdx = tokens.indexOf('run');
  if (!tokens.includes('docker') || runIdx === -1) {
    return { passed: false, message: 'Keep a valid docker run command to start web-portal.' };
  }

  const published: string[] = [];
  for (let i = runIdx + 1; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok === '-p' || tok === '--publish') {
      if (tokens[i + 1]) published.push(tokens[i + 1]);
    } else if (tok.startsWith('--publish=')) {
      published.push(tok.slice('--publish='.length));
    } else if (tok.startsWith('-p') && tok.length > 2) {
      published.push(tok.slice(2));
    }
  }

  const maps8080To80 = published.some((spec) =>
    /^(?:127\.0\.0\.1:|0\.0\.0\.0:)?8080:80(?:\/tcp)?$/.test(spec)
  );
  if (maps8080To80) {
    return {
      passed: true,
      message: 'Fixed! Host port 8080 now forwards cleanly to Nginx container port 80.',
    };
  }
  return {
    passed: false,
    message: 'Publish host port 8080 to container port 80 (-p 8080:80) instead of 3000.',
  };
}

export function verifyChallenge02(code: string): ChallengeValidationResult {
  const instructions = parseDockerfileInstructions(code);
  const cmds = instructions.filter((i) => i.instruction === 'CMD');
  const lastCmd = cmds[cmds.length - 1];
  if (!lastCmd) {
    return { passed: false, message: 'Add a CMD instruction at the end of the Dockerfile.' };
  }

  if (!lastCmd.args.startsWith('[')) {
    return {
      passed: false,
      message: 'Still using shell-form CMD; convert to JSON array exec form ["node", "dist/server.js"].',
    };
  }

  try {
    const parsed: unknown = JSON.parse(lastCmd.args.replace(/'/g, '"'));
    if (
      Array.isArray(parsed) &&
      parsed.length >= 2 &&
      parsed[0] === 'node' &&
      String(parsed[1]).includes('server.js')
    ) {
      return {
        passed: true,
        message: 'Fixed! JSON exec-form CMD delivers SIGTERM directly to Node.js as PID 1.',
      };
    }
  } catch {
    return {
      passed: false,
      message: 'CMD exec form is invalid JSON. Expected CMD ["node", "dist/server.js"].',
    };
  }

  return {
    passed: false,
    message: 'CMD array should launch ["node", "dist/server.js"].',
  };
}

export function verifyChallenge03(code: string): ChallengeValidationResult {
  const tree = parseYamlTree(code);
  const apiEnv = findYamlPath(tree, ['services', 'api', 'environment']);
  const mongoSvc = findYamlPath(tree, ['services', 'mongo']);
  if (!mongoSvc) {
    return { passed: false, message: 'Keep the mongo service declared under services.' };
  }
  if (!apiEnv) {
    return { passed: false, message: 'Keep environment configured under services.api.' };
  }

  const envMapNode = apiEnv.children.find((c) => c.key === 'MONGO_URI');
  const envListItem = apiEnv.listItems.find((item) => item.startsWith('MONGO_URI='));
  const rawUri = envMapNode?.value ?? (envListItem ? envListItem.slice('MONGO_URI='.length) : '');
  const cleanUri = rawUri.replace(/^["']|["']$/g, '');

  if (cleanUri.includes('localhost') || cleanUri.includes('127.0.0.1')) {
    return {
      passed: false,
      message: 'MONGO_URI still points to localhost inside api instead of the mongo service name.',
    };
  }
  if (/^mongodb:\/\/mongo:27017\//.test(cleanUri)) {
    return {
      passed: true,
      message: 'Fixed! API now resolves the mongo service via Compose embedded DNS.',
    };
  }
  return {
    passed: false,
    message: 'Set MONGO_URI to mongodb://mongo:27017/mydb inside services.api.environment.',
  };
}

export function verifyChallenge04(code: string): ChallengeValidationResult {
  const instructions = parseDockerfileInstructions(code);
  const idxPkgCopy = instructions.findIndex(
    (i) => i.instruction === 'COPY' && /package.*\.json/i.test(i.args)
  );
  const idxInstall = instructions.findIndex(
    (i) => i.instruction === 'RUN' && /\bnpm\s+(ci|install)\b/i.test(i.args)
  );

  // Broad source copy after npm ci: `COPY . .`, `COPY ./ ./`, `COPY src`, `COPY server.js`, etc.
  const idxAppCopyAfterInstall = instructions.findIndex(
    (i, idx) =>
      idx > idxInstall &&
      i.instruction === 'COPY' &&
      !/package.*\.json/i.test(i.args)
  );

  if (idxPkgCopy === -1) {
    return {
      passed: false,
      message: 'Copy package.json / package*.json separately before running npm ci.',
    };
  }
  if (idxInstall === -1) {
    return { passed: false, message: 'Keep RUN npm ci --omit=dev in the build steps.' };
  }
  if (idxPkgCopy > idxInstall) {
    return {
      passed: false,
      message: 'Move COPY package*.json BEFORE RUN npm ci so dependency installs can cache.',
    };
  }
  if (idxAppCopyAfterInstall === -1) {
    return {
      passed: false,
      message: 'Copy your application source files AFTER RUN npm ci so code edits do not bust the dependency cache.',
    };
  }

  return {
    passed: true,
    message: 'Fixed! Manifests copy before npm ci, keeping dependency installs cached across code edits.',
  };
}

export function verifyChallenge05(code: string): ChallengeValidationResult {
  const instructions = parseDockerfileInstructions(code);
  const hasSecretLeak = instructions.some((inst) => {
    if (inst.rawLine.includes('prod_secret_991')) return true;
    if (inst.instruction === 'ENV' || inst.instruction === 'ARG') {
      const normalized = inst.args.trim();
      return /^DB_PASSWORD(?:\s*=|\s+)/i.test(normalized) && !/^DB_PASSWORD_FILE/i.test(normalized);
    }
    return false;
  });

  if (hasSecretLeak) {
    return {
      passed: false,
      message: 'Hardcoded DB_PASSWORD secret still exists in a Dockerfile ENV or ARG instruction.',
    };
  }

  return {
    passed: true,
    message: 'Fixed! Hardcoded credential removed from Dockerfile image layers.',
  };
}

export function verifyChallenge06(code: string): ChallengeValidationResult {
  const tree = parseYamlTree(code);
  const dbHealth = findYamlPath(tree, ['services', 'db', 'healthcheck']);
  const dbCond = findYamlPath(tree, ['services', 'api', 'depends_on', 'db', 'condition']);

  if (!dbHealth) {
    return { passed: false, message: 'Keep the healthcheck block under services.db.' };
  }

  if (dbCond?.value.replace(/^["']|["']$/g, '') === 'service_healthy') {
    return {
      passed: true,
      message: 'Fixed! Compose now waits for Postgres healthcheck readiness before launching api.',
    };
  }

  return {
    passed: false,
    message: 'Under services.api.depends_on.db, set condition: service_healthy.',
  };
}
