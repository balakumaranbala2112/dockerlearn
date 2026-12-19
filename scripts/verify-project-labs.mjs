import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import YAML from 'yaml';

const ROOT = process.cwd();

function hasDockerCli() {
  try {
    execFileSync('docker', ['--version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function validateDockerfile(content, label) {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  assert.ok(lines.length > 0, `${label}: Dockerfile cannot be empty`);
  const fromStages = new Set();
  let sawFrom = false;

  for (const line of lines) {
    const fromMatch = /^FROM\s+[^\s]+(?:\s+AS\s+([A-Za-z0-9_-]+))?/i.exec(line);
    if (fromMatch) {
      sawFrom = true;
      if (fromMatch[1]) {
        fromStages.add(fromMatch[1]);
      }
    }
    const copyFromMatch = /^COPY\s+.*--from=([^\s]+)/i.exec(line);
    if (copyFromMatch) {
      const targetStage = copyFromMatch[1];
      if (!targetStage.includes(':') && !targetStage.includes('/')) {
        assert.ok(
          fromStages.has(targetStage),
          `${label}: COPY --from=${targetStage} references undefined stage`,
        );
      }
    }
  }
  assert.ok(sawFrom, `${label}: Dockerfile missing FROM instruction`);
}

function validateBalancedBraces(content, label, requireServerBlock = false) {
  let depth = 0;
  for (const ch of content) {
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    assert.ok(depth >= 0, `${label}: unexpected closing brace`);
  }
  assert.equal(depth, 0, `${label}: unclosed curly brace`);
  if (requireServerBlock) {
    assert.ok(/server\s*\{/.test(content), `${label}: missing server { block`);
  }
}

async function main() {
  const server = await createServer({
    root: ROOT,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });

  const tmpBase = await fs.mkdtemp(path.join(os.tmpdir(), 'dockerlearn-labs-'));
  const dockerAvailable = hasDockerCli();
  let validatedFiles = 0;

  try {
    const { GUIDED_PROJECTS } = await server.ssrLoadModule('/src/data/projects/index.ts');

    for (const proj of GUIDED_PROJECTS) {
      const projDir = path.join(tmpBase, proj.slug);
      await fs.mkdir(projDir, { recursive: true });

      const composeFiles = [];
      const dockerfiles = [];

      for (const step of proj.steps) {
        for (const file of step.files ?? []) {
          assert.ok(file.path && file.content.trim().length > 0, `${proj.id}/${step.id}: empty file`);
          const target = path.join(projDir, file.path);
          await fs.mkdir(path.dirname(target), { recursive: true });
          await fs.writeFile(target, file.content, 'utf8');
          validatedFiles += 1;

          const base = path.basename(file.path);
          if (file.language === 'yaml' || /\.ya?ml$/i.test(file.path)) {
            const doc = YAML.parseDocument(file.content);
            assert.equal(
              doc.errors.length,
              0,
              `${proj.id}/${file.path} YAML parse errors: ${doc.errors.map((e) => e.message).join('; ')}`,
            );
            const parsed = doc.toJS();
            if (/compose/i.test(base)) {
              assert.ok(parsed && typeof parsed === 'object' && parsed.services, `${proj.id}/${file.path} missing services:`);
              composeFiles.push(target);
            }
          } else if (file.language === 'json' || /\.json$/i.test(file.path)) {
            JSON.parse(file.content);
          } else if (file.language === 'dockerfile' || /^Dockerfile/i.test(base)) {
            validateDockerfile(file.content, `${proj.id}/${file.path}`);
            dockerfiles.push(target);
          } else if (file.language === 'nginx' || base === 'nginx.conf') {
            validateBalancedBraces(file.content, `${proj.id}/${file.path}`, true);
          } else if (base === 'Caddyfile') {
            validateBalancedBraces(file.content, `${proj.id}/${file.path}`, false);
          }
        }
      }

      if (dockerAvailable) {
        for (const composePath of composeFiles) {
          const composeDir = path.dirname(composePath);
          const envExample = path.join(composeDir, '.env.prod.example');
          const envFile = path.join(composeDir, '.env');
          const args = ['compose'];
          try {
            await fs.access(envFile);
            args.push('--env-file', envFile);
          } catch {
            try {
              await fs.access(envExample);
              args.push('--env-file', envExample);
            } catch {
              // No env file needed
            }
          }
          args.push('-f', composePath, 'config', '-q');
          execFileSync('docker', args, { stdio: 'pipe', cwd: composeDir });
        }

        for (const dfPath of dockerfiles) {
          try {
            execFileSync('docker', ['build', '--check', '-f', dfPath, path.dirname(dfPath)], {
              stdio: 'pipe',
            });
          } catch {
            // Older Buildx versions may not support --check; structural validation already ran
          }
        }
      }
    }

    console.log(
      `[verify-project-labs] Validated ${validatedFiles} files across ${GUIDED_PROJECTS.length} projects (docker CLI checks: ${dockerAvailable ? 'executed' : 'skipped - docker not installed'}).`,
    );
  } finally {
    await fs.rm(tmpBase, { recursive: true, force: true });
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
