import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();

function walkFiles(dir, ext) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, ext));
    } else if (!ext || entry.name.endsWith(ext)) {
      results.push(full);
    }
  }
  return results;
}

test('curriculum preserves all 9 chapters and 74 sequential topics', () => {
  const chaptersSource = fs.readFileSync(
    path.join(ROOT, 'src/data/curriculum/chapters.ts'),
    'utf8'
  );
  const chapterMatches = [...chaptersSource.matchAll(/number:\s*'(\d{2})'/g)];
  assert.equal(chapterMatches.length, 9, 'Expected exactly 9 chapters');

  const topicNumbers = [...chaptersSource.matchAll(/number:\s*(\d+),/g)].map((m) =>
    Number(m[1])
  );
  assert.equal(topicNumbers.length, 74, 'Expected exactly 74 topics');
  for (let i = 1; i <= 74; i += 1) {
    assert.equal(topicNumbers[i - 1], i, `Expected topic ${i} in sequence`);
  }
});

test('all 74 MDX lesson files exist and have valid TOC anchors', () => {
  const mdxFiles = walkFiles(path.join(ROOT, 'src/content'), '.mdx');
  assert.equal(mdxFiles.length, 74, `Expected 74 MDX files, found ${mdxFiles.length}`);

  const seenNumbers = new Set();
  const builtInSectionIds = new Set([
    'learning-objectives',
    'key-takeaways',
    'knowledge-check',
    'recap',
    'try-it',
    'the-problem',
  ]);

  for (const file of mdxFiles) {
    const base = path.basename(file);
    const numMatch = /^(\d{2})-/.exec(base);
    assert.ok(numMatch, `Invalid MDX filename prefix: ${base}`);
    seenNumbers.add(Number(numMatch[1]));

    const content = fs.readFileSync(file, 'utf8');
    assert.ok(content.length > 400, `Lesson file looks unexpectedly short: ${base}`);
    assert.ok(
      content.includes('export const sections'),
      `Missing exported sections array in ${base}`
    );

    const sectionsMatch = /export\s+const\s+sections\s*=\s*\[([\s\S]*?)\];/.exec(content);
    assert.ok(sectionsMatch, `Could not parse sections array in ${base}`);

    const sectionIds = [...sectionsMatch[1].matchAll(/id:\s*['"]([^'"]+)['"]/g)].map(
      (m) => m[1]
    );
    assert.ok(sectionIds.length >= 3, `Expected at least 3 TOC sections in ${base}`);

    for (const secId of sectionIds) {
      if (builtInSectionIds.has(secId)) continue;
      const hasDomId = new RegExp(`id=["']${secId}["']`).test(content);
      assert.ok(hasDomId, `Missing matching id="${secId}" in ${base}`);
    }
  }

  for (let i = 1; i <= 74; i += 1) {
    assert.ok(seenNumbers.has(i), `Missing MDX file for topic ${i}`);
  }
});

test('all embedded LessonDiagram IDs and internal /docs links resolve', () => {
  const registryText = fs.readFileSync(
    path.join(ROOT, 'src/diagrams/registry.ts'),
    'utf8'
  );
  const diagramFiles = walkFiles(path.join(ROOT, 'src/diagrams'), '.ts');
  const definedDiagramIds = new Set();

  for (const file of [path.join(ROOT, 'src/diagrams/registry.ts'), ...diagramFiles]) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/id:\s*'([^']+)'/g)) {
      definedDiagramIds.add(match[1]);
    }
  }

  const mdxFiles = walkFiles(path.join(ROOT, 'src/content'), '.mdx');
  for (const file of mdxFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const hasDiagram =
      /<LessonDiagram\s+[^>]*diagramId=/.test(content) ||
      /<InteractiveDiagram\s+[^>]*diagramId=/.test(content);
    assert.ok(hasDiagram, `Lesson ${path.basename(file)} is missing a diagram`);
    assert.ok(
      !/<InteractiveDiagram\s+[^>]*nodes=/.test(content),
      `Legacy vertical-stack nodes prop still present in ${path.basename(file)}`
    );
    for (const match of content.matchAll(/diagramId=["']([^"']+)["']/g)) {
      assert.ok(
        definedDiagramIds.has(match[1]),
        `Unknown diagramId="${match[1]}" in ${path.basename(file)}`
      );
    }
  }
  assert.ok(registryText.includes('ARCHITECTURE_DIAGRAMS'));

  // Verify every /docs/:chapter/:lesson link in diagrams & projects matches a real chapter & topic slug
  const chaptersRaw = fs.readFileSync(
    path.join(ROOT, 'src/data/curriculum/chapters.ts'),
    'utf8'
  );
  const validChapterSlugs = new Set(
    [...chaptersRaw.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1])
  );
  const validLessonSlugs = new Set(
    [...chaptersRaw.matchAll(/title:\s*'([^']+)'/g)].map((m) =>
      m[1]
        .toLowerCase()
        .replace(/^\./, 'dot-')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
    )
  );

  const linkFiles = [
    ...diagramFiles,
    path.join(ROOT, 'src/diagrams/registry.ts'),
    path.join(ROOT, 'src/pages/Projects/ProjectsPage.tsx'),
  ];

  for (const file of linkFiles) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/['"]\/docs\/([^/'"]+)\/([^/'"]+)['"]/g)) {
      const [, chapSlug, lessonSlug] = match;
      assert.ok(
        validChapterSlugs.has(chapSlug),
        `Invalid chapter slug "${chapSlug}" in ${path.basename(file)}`
      );
      assert.ok(
        validLessonSlugs.has(lessonSlug),
        `Invalid lesson slug "${lessonSlug}" in ${path.basename(file)}`
      );
    }
  }
});

test('no sub-12.5px font size classes exist anywhere in src/', () => {
  const sourceFiles = [
    ...walkFiles(path.join(ROOT, 'src'), '.ts'),
    ...walkFiles(path.join(ROOT, 'src'), '.tsx'),
  ];
  const violations = [];
  for (const file of sourceFiles) {
    const text = fs.readFileSync(file, 'utf8');
    const matches = [...text.matchAll(/text-\[(?:[0-9]|1[0-2](?:\.[0-4])?)px\]/g)];
    if (matches.length > 0) {
      violations.push(`${path.relative(ROOT, file)} (${matches.length})`);
    }
  }
  assert.deepEqual(violations, [], `Found sub-12.5px text classes in: ${violations.join(', ')}`);
});

test('zero @xyflow/react imports exist anywhere in src/', () => {
  const allSrcFiles = walkFiles(path.join(ROOT, 'src'));
  const hits = [];
  for (const file of allSrcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    if (text.includes('@xyflow/react')) {
      hits.push(path.relative(ROOT, file));
    }
  }
  assert.deepEqual(hits, [], `Found forbidden @xyflow/react imports in: ${hits.join(', ')}`);
});

test('zero em dashes (\\u2014) exist anywhere in src/', () => {
  const allSrcFiles = walkFiles(path.join(ROOT, 'src'));
  const hits = [];
  for (const file of allSrcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    if (text.includes('\u2014')) {
      const count = text.split('\u2014').length - 1;
      hits.push(`${path.relative(ROOT, file)} (${count})`);
    }
  }
  assert.deepEqual(hits, [], `Found forbidden em dash (\\u2014) in: ${hits.join(', ')}`);
});

test('all 74 lessons contain 4-5 mixed-type interactive questions with valid schemas', () => {
  const mdxFiles = walkFiles(path.join(ROOT, 'src/content'), '.mdx');
  for (const file of mdxFiles) {
    const base = path.basename(file);
    const content = fs.readFileSync(file, 'utf8');
    const match = /<KnowledgeCheck[\s\S]*?questions=\{\[([\s\S]*?)\]\}\s*\/>/.exec(content);
    assert.ok(match, `Missing <KnowledgeCheck questions={[...]} /> in ${base}`);

    const questions = vm.runInNewContext(`[${match[1]}]`);
    assert.ok(
      questions.length >= 4 && questions.length <= 5,
      `Expected 4-5 questions in ${base}, found ${questions.length}`
    );

    const seenTypes = new Set();
    for (const q of questions) {
      const qType = q.type ?? 'multiple-choice';
      seenTypes.add(qType);
      assert.ok(q.question && q.explanation, `Missing question or explanation in ${base}`);
      if (qType === 'multiple-choice') {
        assert.ok(Array.isArray(q.options) && q.options.length >= 3, `Invalid options in ${base}`);
        assert.ok(
          q.correctIndex >= 0 && q.correctIndex < q.options.length,
          `Out-of-bounds correctIndex in ${base}`
        );
      } else if (qType === 'multi-select') {
        assert.ok(Array.isArray(q.correctIndices) && q.correctIndices.length >= 1, `Invalid multi-select in ${base}`);
      } else if (qType === 'order-steps') {
        const sorted = [...q.correctOrder].sort((a, b) => a - b);
        assert.equal(sorted.length, q.steps.length, `Order length mismatch in ${base}`);
        assert.ok(sorted.every((v, i) => v === i), `Invalid permutation in ${base}`);
      } else if (qType === 'fill-command') {
        assert.ok(q.template.includes('____') && q.answer, `Invalid fill-command in ${base}`);
      } else if (qType === 'spot-bug') {
        assert.ok(
          q.buggyLineIndex >= 0 && q.buggyLineIndex < q.lines.length,
          `Out-of-bounds buggyLineIndex in ${base}`
        );
      } else {
        assert.fail(`Unknown question type "${qType}" in ${base}`);
      }
    }

    assert.ok(seenTypes.size >= 2, `Expected mixed question types in ${base}`);
  }
});

test('CLI Command Reference contains at least 120 verified commands and zero divider borders exist in src/', () => {
  const cmdFiles = walkFiles(path.join(ROOT, 'src/data/commands'), '.ts').filter((f) =>
    path.basename(f).startsWith('catalog')
  );
  let cmdCount = 0;
  for (const f of cmdFiles) {
    const content = fs.readFileSync(f, 'utf8');
    const matches = content.match(/^\s*id:\s*['"][^'"]+['"]/gm);
    cmdCount += matches ? matches.length : 0;
  }
  assert.ok(cmdCount >= 120, `Expected >= 120 CLI commands, found ${cmdCount}`);

  const tsxFiles = walkFiles(path.join(ROOT, 'src'), '.tsx');
  const dividerHits = [];
  for (const f of tsxFiles) {
    const text = fs.readFileSync(f, 'utf8');
    if (/(?:border-b\s+border-border|border-t\s+border-border|divide-y|<hr\b)/.test(text)) {
      dividerHits.push(path.relative(ROOT, f));
    }
  }
  assert.deepEqual(dividerHits, [], `Found forbidden divider borders in: ${dividerHits.join(', ')}`);
});

test('every route link in ToolsHubPage and SearchDialog resolves to a Router.tsx route', () => {
  const routerSource = fs.readFileSync(path.join(ROOT, 'src/app/Router.tsx'), 'utf8');
  const routePatterns = [...routerSource.matchAll(/<Route\s+path="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((p) => p !== '*');

  const routeRegexes = routePatterns.map((pattern) => {
    const escaped = pattern
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/:[^/]+/g, '[^/]+');
    return new RegExp(`^${escaped}$`);
  });

  const targetFiles = [
    'src/pages/Tools/ToolsHubPage.tsx',
    'src/components/navigation/SearchDialog.tsx',
  ];

  for (const rel of targetFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const links = [
      ...[...src.matchAll(/\bto:\s*'([^']+)'/g)].map((m) => m[1]),
      ...[...src.matchAll(/\bto="([^"]+)"/g)].map((m) => m[1]),
    ];
    assert.ok(links.length > 0, `Expected route links in ${rel}`);
    for (const rawTarget of links) {
      const cleanPath = rawTarget.split('?')[0];
      const matchesRoute = routeRegexes.some((re) => re.test(cleanPath));
      assert.ok(
        matchesRoute,
        `Unmatched route "${rawTarget}" in ${rel}. Registered routes: ${routePatterns.join(', ')}`,
      );
    }
  }

  assert.ok(routePatterns.includes('/cheatsheet'), 'Router must define /cheatsheet');
  assert.ok(routePatterns.includes('/cheat-sheet'), 'Router must redirect /cheat-sheet');
});

test('cheat sheet Markdown and PDF generators produce non-empty outputs with every selected category', async () => {
  const { createServer } = await import('vite');
  const zlib = await import('node:zlib');
  const server = await createServer({
    root: ROOT,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });

  try {
    const mod = await server.ssrLoadModule('/src/lib/cheatSheetGenerator.ts');
    const selected = mod.ALL_CHEAT_SHEET_CATEGORIES;
    assert.ok(selected.length >= 10, `Expected >= 10 cheat sheet categories, got ${selected.length}`);

    const md = mod.buildCheatSheetMarkdown({
      categories: selected,
      includeFlags: true,
      includeExamples: true,
    });
    assert.ok(md.length > 2000, 'Expected substantial Markdown cheat sheet output');
    for (const cat of selected) {
      assert.ok(md.includes(`## ${cat}`), `Markdown output missing category "${cat}"`);
    }

    const pdfBytes = await mod.generateCheatSheetPdfBytes({
      categories: selected,
      includeFlags: true,
      includeExamples: true,
    });
    assert.ok(pdfBytes instanceof Uint8Array && pdfBytes.byteLength > 3000, 'Expected non-empty PDF bytes');
    const pdfLatin = Buffer.from(pdfBytes).toString('latin1');
    assert.ok(pdfLatin.startsWith('%PDF-'), 'Expected valid PDF header');

    let extractedText = pdfLatin;
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match;
    while ((match = streamRegex.exec(pdfLatin)) !== null) {
      const rawBuf = Buffer.from(match[1], 'latin1');
      try {
        extractedText += '\n' + zlib.inflateSync(rawBuf).toString('latin1');
      } catch {
        // Ignore uncompressed/font streams
      }
    }

    assert.ok(extractedText.includes('DockerLearn'), 'Expected site header in PDF');
    assert.ok(extractedText.includes('Page 1 of '), 'Expected footer page numbers in PDF');
    for (const cat of selected) {
      assert.ok(extractedText.includes(cat.toUpperCase()), `PDF output missing category "${cat}"`);
    }

    // P3 Gate 1: Glossary integrity across all 74 MDX files (via getGlossaryEntry + aliases)
    const glossaryMod = await server.ssrLoadModule('/src/data/glossary.ts');
    assert.ok(Object.keys(glossaryMod.GLOSSARY).length >= 40, 'Expected populated glossary dictionary');
    const mdxFiles = walkFiles(path.join(ROOT, 'src/content'), '.mdx');
    const missingGlossary = [];
    for (const file of mdxFiles) {
      const text = fs.readFileSync(file, 'utf8');
      for (const m of text.matchAll(/<GlossaryTerm\s+term=(?:"([^"]+)"|'([^']+)'|\{'([^']+)'\}|\{"([^"]+)"\})/g)) {
        const key = m[1] ?? m[2] ?? m[3] ?? m[4];
        if (key && !glossaryMod.getGlossaryEntry(key)) {
          missingGlossary.push(`${path.basename(file)}:${key}`);
        }
      }
    }
    assert.deepEqual(
      missingGlossary,
      [],
      `Found unresolved <GlossaryTerm> references: ${missingGlossary.join(', ')}`
    );

    // P3 Gate 2: Command Reference -> Simulator parity across all 138+ examples
    const simMod = await server.ssrLoadModule('/src/lib/dockerSim/engine.ts');
    const cmdMod = await server.ssrLoadModule('/src/data/commands.ts');
    const cmdExamples = cmdMod.DOCKER_COMMANDS.filter((c) => Boolean(c && c.example));
    assert.ok(cmdExamples.length >= 120, `Expected >= 120 command examples, got ${cmdExamples.length}`);
    const parityFailures = [];
    for (const item of cmdExamples) {
      const cmd = item.example;
      const base = simMod.createInitialSimState();
      const cName = /(?:--name(?:\s+|=))([^\s"']+)/.exec(cmd)?.[1];
      const cNet = /network\s+create\b.*?([^\s-][^\s]*)\s*$/.exec(cmd)?.[1];
      const cVol = /volume\s+create\b.*?([^\s-][^\s]*)\s*$/.exec(cmd)?.[1];
      const seededState = {
        ...base,
        networks: [
          ...base.networks,
          ...(cNet === 'app-net'
            ? []
            : [{ name: 'app-net', driver: 'bridge', subnet: '172.19.0.0/16', internal: false }]),
        ],
        volumes:
          cVol === 'pgdata'
            ? []
            : [{ name: 'pgdata', driver: 'local', mountpoint: '/var/lib/docker/volumes/pgdata/_data' }],
        containers: [
          {
            id: '4e9b2f81d1c0a3a89d60f4b7e5f2b311',
            name: 'web',
            image: 'nginx:alpine',
            status: 'Up 1 minute',
            ports: ['0.0.0.0:8080->80/tcp'],
            network: 'bridge',
            volumes: [],
            env: {},
            cmd: 'nginx',
            logs: ['ok'],
          },
          {
            id: '8d1a00249c1b91e20a7b8c1d4e9b2f81',
            name: 'api',
            image: 'node:20-alpine',
            status: 'Up 1 minute',
            ports: ['0.0.0.0:3000->3000/tcp'],
            network: 'app-net',
            volumes: [],
            env: { NODE_ENV: 'production', PORT: '3000' },
            cmd: 'node',
            logs: ['ok'],
          },
          {
            id: '91c8f10ab402123456789abcdef01234',
            name: 'db',
            image: 'postgres:16-alpine',
            status: 'Up 1 minute',
            ports: [],
            network: 'app-net',
            volumes: ['pgdata:/var/lib/postgresql/data'],
            env: { POSTGRES_USER: 'postgres' },
            cmd: 'postgres',
            logs: ['ok'],
          },
          {
            id: 'a7c4e91f02b834567890fedcba123456',
            name: 'redis',
            image: 'redis:7-alpine',
            status: 'Up 1 minute',
            ports: ['6379/tcp'],
            network: 'bridge',
            volumes: [],
            env: {},
            cmd: 'redis-server',
            logs: ['Ready to accept connections tcp'],
          },
        ].filter((c) => c.name !== cName),
      };
      const res = simMod.executeSimulatedDockerCommand(seededState, cmd);
      if (res.isError) {
        parityFailures.push(`${item.id} (${cmd}): ${res.output}`);
      }
    }
    assert.deepEqual(
      parityFailures,
      [],
      `Command Reference examples failed simulator execution:\n${parityFailures.join('\n')}`
    );

    // P3 Gate 3: Dockerfile Builder exhaustive language x base x option matrix
    const builderMod = await server.ssrLoadModule('/src/lib/dockerfileBuilder/generator.ts');
    let matrixCombos = 0;
    for (const [langKey, langMeta] of Object.entries(builderMod.BUILDER_LANGUAGES)) {
      for (const baseImage of langMeta.supportedBases) {
        for (const pkg of langMeta.packageManagers) {
          for (const fw of langMeta.frameworks) {
            for (const multiStage of [false, true]) {
              for (const nonRoot of [false, true]) {
                for (const healthcheck of [false, true]) {
                  matrixCombos += 1;
                  const out = builderMod.generateBuilderOutputs({
                    language: langKey,
                    version: langMeta.versions[0],
                    framework: fw.id,
                    packageManager: pkg.id,
                    port: fw.defaultPort,
                    startCommand: fw.defaultCmd,
                    baseImage,
                    multiStage,
                    nonRoot,
                    healthcheck,
                  });
                  const dfText = out.optimizedLines.map((l) => l.text).join('\n');
                  assert.ok(dfText.includes('FROM '), `Missing FROM for ${langKey}/${baseImage}`);
                  assert.ok(dfText.includes('CMD ['), `Missing exec-form CMD for ${langKey}/${baseImage}`);

                  if (nonRoot) {
                    assert.ok(
                      /^USER\s+\S+/m.test(dfText),
                      `Missing USER directive when nonRoot=true (${langKey}/${baseImage}/${pkg.id})`
                    );
                  }

                  const stages = dfText.split(/\nFROM\s+/);
                  const finalStage = stages[stages.length - 1] ?? '';
                  if (baseImage === 'distroless') {
                    assert.ok(
                      !/^RUN\s+/m.test(finalStage),
                      `Distroless final stage must not execute shell RUN (${langKey}/${pkg.id})`
                    );
                    assert.ok(
                      !/^HEALTHCHECK\s+/m.test(finalStage),
                      `Distroless stage must omit shell HEALTHCHECK (${langKey})`
                    );
                  }
                }
              }
            }
          }
        }
      }
    }
    assert.ok(matrixCombos >= 100, `Expected >= 100 builder combinations verified, ran ${matrixCombos}`);

    // P3 Gate 4: Chapter Final Tests & Challenges AST Validators integrity
    const quizMod = await server.ssrLoadModule('/src/data/quizzes/chapterTests.ts');
    assert.equal(quizMod.CHAPTER_FINAL_TESTS.length, 9, 'Expected 9 chapter final tests');
    for (const chTest of quizMod.CHAPTER_FINAL_TESTS) {
      assert.ok(chTest.questions.length >= 6, `Expected >= 6 questions in Ch ${chTest.chapterNumber} test`);
      for (const q of chTest.questions) {
        const qType = q.type ?? 'multiple-choice';
        assert.ok(q.question && q.explanation, `Missing prompt/explanation in Ch ${chTest.chapterNumber}`);
        if (qType === 'multiple-choice') {
          assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
        } else if (qType === 'multi-select') {
          assert.ok(q.correctIndices.length >= 1 && q.correctIndices.every((i) => i >= 0 && i < q.options.length));
        } else if (qType === 'order-steps') {
          const sorted = [...q.correctOrder].sort((a, b) => a - b);
          assert.equal(sorted.length, q.steps.length);
          assert.ok(sorted.every((v, i) => v === i));
        } else if (qType === 'fill-command') {
          assert.ok(q.template.includes('____') && q.answer);
        } else if (qType === 'spot-bug') {
          assert.ok(q.buggyLineIndex >= 0 && q.buggyLineIndex < q.lines.length);
        }
      }
    }

    const valMod = await server.ssrLoadModule('/src/lib/challengeValidators.ts');
    assert.equal(valMod.verifyChallenge01('docker run -d --name web-portal -p 8080:3000 nginx').passed, false);
    assert.equal(valMod.verifyChallenge01('docker run -d --name web-portal -p 127.0.0.1:8080:80 nginx').passed, true);
    assert.equal(valMod.verifyChallenge02('CMD node dist/server.js').passed, false);
    assert.equal(valMod.verifyChallenge02('CMD ["node", "dist/server.js"]').passed, true);
    assert.equal(
      valMod.verifyChallenge03('services:\n  api:\n    environment:\n      MONGO_URI: mongodb://localhost:27017/mydb\n  mongo:\n    image: mongo:7').passed,
      false
    );
    assert.equal(
      valMod.verifyChallenge03('services:\n  api:\n    environment:\n      MONGO_URI: mongodb://mongo:27017/mydb\n  mongo:\n    image: mongo:7').passed,
      true
    );
    assert.equal(valMod.verifyChallenge04('FROM node:22\nCOPY . .\nRUN npm ci').passed, false);
    assert.equal(valMod.verifyChallenge04('FROM node:22\nCOPY package*.json ./\nRUN npm ci\nCOPY server.js ./').passed, true);
    assert.equal(valMod.verifyChallenge05('FROM node:22\nENV DB_PASSWORD=prod_secret_991\nCOPY . .').passed, false);
    assert.equal(valMod.verifyChallenge05('FROM node:22\nENV DB_PASSWORD_FILE=/run/secrets/db_pw\nCOPY . .').passed, true);
    assert.equal(
      valMod.verifyChallenge06('services:\n  api:\n    depends_on:\n      - db\n  db:\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready"]').passed,
      false
    );
    assert.equal(
      valMod.verifyChallenge06('services:\n  api:\n    depends_on:\n      db:\n        condition: service_healthy\n  db:\n    healthcheck:\n      test: ["CMD-SHELL", "pg_isready"]').passed,
      true
    );
  } finally {
    await server.close();
  }
});
