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
    path.join(ROOT, 'src/data/guides/fieldGuides.ts'),
    path.join(ROOT, 'src/data/onboarding/stages.ts'),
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

test('zero @xyflow/react, 3D, RoughJS, Patrick Hand, or ReadingDepth usages exist anywhere in src/', () => {
  const allSrcFiles = walkFiles(path.join(ROOT, 'src'));
  const hits = [];
  for (const file of allSrcFiles) {
    const text = fs.readFileSync(file, 'utf8');
    if (
      text.includes('@xyflow/react') ||
      text.includes('@react-three') ||
      /from\s+['"]three['"]/.test(text) ||
      /from\s+['"]roughjs['"]/.test(text) ||
      text.includes('@fontsource/patrick-hand') ||
      text.includes('ReadingDepth')
    ) {
      hits.push(path.relative(ROOT, file));
    }
  }
  assert.deepEqual(hits, [], `Found forbidden legacy/3D/reading-mode references in: ${hits.join(', ')}`);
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
    assert.ok(
      !extractedText.includes('`pgdata:/var/lib/...`') && !extractedText.includes('`unless-stopped`'),
      'Expected PDF text to strip raw Markdown inline-code backticks cleanly'
    );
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

    // P3 Gate 5: Supabase Schema, RLS, and Authoritative Badge Enforcement verification
    const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/001_initial_schema.sql'), 'utf8');
    for (const tbl of [
      'profiles',
      'lesson_progress',
      'guide_progress',
      'project_progress',
      'quiz_attempts',
      'badge_awards',
      'share_cards',
    ]) {
      assert.ok(
        sql.includes(`ALTER TABLE public.${tbl} ENABLE ROW LEVEL SECURITY`),
        `Missing RLS enablement for table ${tbl}`
      );
    }
    assert.ok(
      !sql.includes('ON public.badge_awards FOR INSERT') &&
        !sql.includes('ON public.badge_awards FOR UPDATE') &&
        !sql.includes('ON public.badge_awards FOR DELETE'),
      'badge_awards must remain read-only for clients (server triggers/RPC only)'
    );
    assert.ok(
      sql.includes('reconcile_user_badges') && sql.includes('sync_my_badges'),
      'Expected server-side badge reconciliation trigger & RPC'
    );
    assert.ok(
      !sql.includes('service_role'),
      'Frontend/migration files must never hardcode service_role keys'
    );

    // Confirm service_role is never referenced inside src/
    const allSrc = walkFiles(path.join(ROOT, 'src'));
    for (const f of allSrc) {
      assert.ok(
        !fs.readFileSync(f, 'utf8').includes('service_role'),
        `Forbidden service_role reference in ${path.relative(ROOT, f)}`
      );
    }
  } finally {
    await server.close();
  }
});

test('all 16 custom SVGs enforce playback timers, accessible roles, registry wiring, and IBM Plex Sans diagram typography', async () => {
  const svgDir = path.join(ROOT, 'src/components/illustrations/diagrams');
  const svgFiles = fs.readdirSync(svgDir).filter((f) => f.endsWith('.tsx')).sort();
  assert.equal(svgFiles.length, 16, `Expected 16 custom SVG components, found ${svgFiles.length}`);

  for (const file of svgFiles) {
    const src = fs.readFileSync(path.join(svgDir, file), 'utf8');
    assert.ok(src.includes('<svg'), `${file} missing <svg element`);
    assert.ok(src.includes('role="img"'), `${file} missing accessible role="img"`);
    assert.ok(src.includes('StepControls'), `${file} missing StepControls`);
    assert.ok(
      src.includes('useEffect') && src.includes('setInterval'),
      `${file} missing automatic Play interval timer in useEffect`
    );
  }

  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/styles/index.css'), 'utf8');
  assert.ok(
    /--font-diagram:\s*"IBM Plex Sans"/.test(cssSrc),
    'Expected --font-diagram in src/styles/index.css to use "IBM Plex Sans"'
  );

  const diagramStyleDoc = fs.readFileSync(path.join(ROOT, 'DIAGRAM_STYLE.md'), 'utf8');
  for (const styleHeading of [
    'Architecture Diagram',
    'Network Topology',
    'Layered Diagram',
    'Process Flow',
    'Sequence Diagram',
    'Comparison Diagram',
  ]) {
    assert.ok(
      diagramStyleDoc.includes(styleHeading),
      `DIAGRAM_STYLE.md missing diagram style specification: ${styleHeading}`
    );
  }

  const { createServer } = await import('vite');
  const server = await createServer({
    root: ROOT,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });

  try {
    const regMod = await server.ssrLoadModule('/src/diagrams/registry.ts');
    const customIndexSrc = fs.readFileSync(path.join(svgDir, 'index.ts'), 'utf8');
    const customKeys = [...customIndexSrc.matchAll(/'([a-z0-9-]+)':/g)].map((m) => m[1]);
    assert.equal(customKeys.length, 15, 'Expected 15 registry entries in CUSTOM_ILLUSTRATION_COMPONENTS');
    for (const id of customKeys) {
      assert.ok(
        regMod.getDiagramById(id),
        `CUSTOM_ILLUSTRATION_COMPONENTS key "${id}" missing from registry.ts`
      );
    }

    // Pending Phase 1 Gate: All 16 Field Guides resolve related lessons and pass schema checks
    const guidesMod = await server.ssrLoadModule('/src/data/guides/fieldGuides.ts');
    const chaptersMod = await server.ssrLoadModule('/src/data/curriculum/chapters.ts');
    const validLessonPaths = new Set(
      chaptersMod.ALL_LESSONS.map((l) => chaptersMod.getLessonUrl(l.chapterSlug, l.slug))
    );

    const requiredGuideIds = [
      'install-docker',
      'hello-world',
      'docker-desktop-vs-engine',
      'installing-docker-compose',
      'linux-docker-permissions',
      'docker-hub-publishing',
      'common-installation-errors',
      'docker-networking-troubleshooting',
      'docker-volume-backup-and-restore',
      'docker-deployment-on-aws-ec2',
    ];
    for (const reqId of requiredGuideIds) {
      assert.ok(
        guidesMod.FIELD_GUIDES.some((g) => g.id === reqId),
        `Missing required field guide: ${reqId}`
      );
    }
    assert.ok(guidesMod.FIELD_GUIDES.length >= 16, `Expected >= 16 guides, got ${guidesMod.FIELD_GUIDES.length}`);

    for (const guide of guidesMod.FIELD_GUIDES) {
      assert.ok(guide.title && guide.summary && guide.whenToUse, `Missing metadata in guide ${guide.id}`);
      assert.ok(
        validLessonPaths.has(guide.relatedLessonUrl),
        `Broken relatedLessonUrl "${guide.relatedLessonUrl}" in guide ${guide.id}`
      );
      assert.ok(guide.sections.length >= 1, `Expected >= 1 section in guide ${guide.id}`);
      assert.ok(guide.quickCommands.length >= 2, `Expected >= 2 quickCommands in guide ${guide.id}`);
      if (guide.checkpoint) {
        assert.ok(
          guide.checkpoint.correctIndex >= 0 &&
            guide.checkpoint.correctIndex < guide.checkpoint.options.length,
          `Invalid checkpoint correctIndex in guide ${guide.id}`
        );
      }
    }

    // Verify dedicated slugs + custom stage deltas across every step + final connected architecture diagram for all 8 projects
    const projectsMod = await server.ssrLoadModule('/src/data/projects/index.ts');
    const labR1 = await server.ssrLoadModule('/src/components/projects/renderers/renderLabs01To04.tsx');
    const labR2 = await server.ssrLoadModule('/src/components/projects/renderers/renderLabs05To08.tsx');
    assert.equal(projectsMod.GUIDED_PROJECTS.length, 8, 'Expected 8 guided projects');
    const expectedSlugs = ['nginx', 'nodejs', 'react', 'node-mongodb', 'mern', 'compose', 'multistage', 'aws-ec2'];
    assert.deepEqual(projectsMod.GUIDED_PROJECTS.map((p) => p.slug), expectedSlugs);
    for (const proj of projectsMod.GUIDED_PROJECTS) {
      assert.ok(proj.finalConcepts && proj.finalConcepts.length >= 3, `Missing finalConcepts on ${proj.id}`);
      const projNum = Number.parseInt(proj.number, 10);
      const seenStepIds = new Set();
      for (let i = 0; i < proj.steps.length; i += 1) {
        const st = proj.steps[i];
        const expectedStepId = `p${projNum}-s${i + 1}`;
        assert.equal(st.id, expectedStepId, `Expected sequential step id ${expectedStepId}, got ${st.id}`);
        assert.ok(!seenStepIds.has(st.id), `Duplicate step id ${st.id}`);
        seenStepIds.add(st.id);

        assert.ok(st.intro && st.intro.length > 15, `Missing intro on ${proj.id} step ${i + 1}`);
        assert.ok(st.whyItMatters && st.whyItMatters.length > 15, `Missing whyItMatters on ${proj.id} step ${i + 1}`);
        assert.ok(st.whereToRun && st.whereToRun.length > 5, `Missing whereToRun on ${proj.id} step ${i + 1}`);
        assert.ok(st.commandBreakdown && st.commandBreakdown.length >= 1, `Missing commandBreakdown on ${proj.id} step ${i + 1}`);
        assert.ok(st.outputExplanation && st.outputExplanation.length > 10, `Missing outputExplanation on ${proj.id} step ${i + 1}`);
        assert.ok(st.keyTakeaways && st.keyTakeaways.length >= 1, `Missing keyTakeaways on ${proj.id} step ${i + 1}`);

        for (const file of st.files ?? []) {
          assert.ok(file.path && file.content.trim().length > 0, `Empty file content in ${proj.id}/${st.id}: ${file.path}`);
        }
        for (const cmd of st.commands ?? []) {
          assert.ok(cmd.command && cmd.command.trim().length > 0, `Empty command in ${proj.id}/${st.id}`);
          assert.ok(cmd.expectedOutput && cmd.expectedOutput.trim().length > 0, `Empty expectedOutput in ${proj.id}/${st.id}: ${cmd.label}`);
        }

        const meta =
          labR1.getLab01To04StageChanges(proj.id, i) ??
          labR2.getLab05To08StageChanges(proj.id, i);
        assert.ok(meta && meta.before && meta.after && meta.highlight, `Missing stage delta for ${proj.id} step ${i + 1}`);
      }
      const finalSvg = ['lab-01', 'lab-02', 'lab-03', 'lab-04'].includes(proj.id)
        ? labR1.renderFinalLab01To04Svg(proj.id)
        : labR2.renderFinalLab05To08Svg(proj.id);
      assert.ok(finalSvg, `Missing final architecture SVG for ${proj.id}`);
    }
  } finally {
    await server.close();
  }
});

test('final release gates: no left accent stripes, 7-state lifecycle SVG, welcome popup & SEO/GitHub files exist', () => {
  const diagramKit = fs.readFileSync(path.join(ROOT, 'src/components/illustrations/diagramKit.tsx'), 'utf8');
  assert.ok(!diagramKit.includes('width={3.5}'), 'diagramKit.tsx must not contain vertical left accent stripe rects');

  const pdfGen = fs.readFileSync(path.join(ROOT, 'src/lib/cheatSheetGenerator.ts'), 'utf8');
  assert.ok(
    !pdfGen.includes('doc.rect(x, y + 1.8, 0.9'),
    'cheatSheetGenerator.ts must not draw vertical left accent stripe on command cards'
  );

  const homeTsx = fs.readFileSync(path.join(ROOT, 'src/pages/Home/HomePage.tsx'), 'utf8');
  assert.ok(
    !homeTsx.includes('New to Docker? Follow these 10 steps in order'),
    'HomePage.tsx must not contain removed newcomer 10-step section'
  );

  const lifecycleSvg = fs.readFileSync(
    path.join(ROOT, 'src/components/illustrations/diagrams/ContainerLifecycleSvg.tsx'),
    'utf8'
  );
  for (const state of ['Created', 'Running', 'Paused', 'Restarting', 'Exited', 'Dead', 'Removed']) {
    assert.ok(lifecycleSvg.includes(state), `ContainerLifecycleSvg.tsx missing lifecycle state: ${state}`);
  }

  for (const rel of [
    'src/components/onboarding/WelcomePopup.tsx',
    'src/lib/seoSchemas.ts',
    'public/robots.txt',
    'public/favicon.svg',
    'scripts/postbuild-seo.mjs',
    '.github/ISSUE_TEMPLATE/bug_report.yml',
    '.github/ISSUE_TEMPLATE/feature_request.yml',
    '.github/pull_request_template.md',
    'CONTRIBUTING.md',
    'SECURITY.md',
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing required release artifact: ${rel}`);
  }

  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(indexHtml.includes('favicon.svg'), 'index.html must reference favicon.svg');
});

test('sequential project step sanitizer blocks Step 10 jumps and enforces single-open sidebar logic', async () => {
  const { createServer } = await import('vite');
  const server = await createServer({
    root: ROOT,
    logLevel: 'silent',
    server: { middlewareMode: true },
    appType: 'custom',
  });
  try {
    const storeMod = await server.ssrLoadModule('/src/stores/useLearningStore.ts');
    const jumped = storeMod.sanitizeProjectProgress({ currentStep: 9, completedSteps: [] }, 10);
    assert.deepEqual(jumped, { currentStep: 0, completedSteps: [] });

    const partial = storeMod.sanitizeProjectProgress({ currentStep: 8, completedSteps: [0, 1, 9] }, 10);
    assert.deepEqual(partial, { currentStep: 2, completedSteps: [0, 1] });
    assert.equal(storeMod.getHighestUnlockedStepIndex(partial.completedSteps, 10), 2);

    const store = storeMod.useLearningStore;
    store.getState().expandChapter('chapter-02');
    assert.deepEqual(store.getState().expandedChapterIds, ['chapter-02']);
    store.getState().toggleChapterExpanded('chapter-04');
    assert.deepEqual(store.getState().expandedChapterIds, ['chapter-04']);
    store.getState().toggleChapterExpanded('chapter-04');
    assert.deepEqual(store.getState().expandedChapterIds, []);

    // Phase C: Persist migration when project step counts grow/shrink & unknown project IDs
    const projectsMod = await server.ssrLoadModule('/src/data/projects/index.ts');
    assert.equal(projectsMod.getProjectStepCount('lab-01') >= 5, true);
    assert.equal(projectsMod.getProjectStepCount('unknown-lab-id'), undefined);

    const grownMigrated = storeMod.migrateLearningState(
      {
        completedLabIds: ['lab-01'],
        xp: 175,
        projectStepProgress: {
          'lab-01': { currentStep: 4, completedSteps: [0, 1, 2, 3, 4] },
          'custom-unlisted': { currentStep: 7, completedSteps: [0, 1, 2, 3, 4, 5, 6] },
        },
      },
      0,
      (id) => (id === 'lab-01' ? 9 : undefined)
    );
    assert.deepEqual(grownMigrated.completedLabIds, ['lab-01']);
    assert.equal(grownMigrated.xp, 175);
    assert.deepEqual(grownMigrated.projectStepProgress['lab-01'], {
      currentStep: 5,
      completedSteps: [0, 1, 2, 3, 4],
    });
    assert.deepEqual(grownMigrated.projectStepProgress['custom-unlisted'], {
      currentStep: 7,
      completedSteps: [0, 1, 2, 3, 4, 5, 6],
    });

    const shrunkMigrated = storeMod.migrateLearningState(
      {
        completedLabIds: ['lab-02'],
        projectStepProgress: {
          'lab-02': { currentStep: 7, completedSteps: [0, 1, 2, 3, 4, 5, 6, 7] },
        },
      },
      0,
      () => 5
    );
    assert.deepEqual(shrunkMigrated.projectStepProgress['lab-02'], {
      currentStep: 4,
      completedSteps: [0, 1, 2, 3, 4],
    });

    // Phase C: Sync merge pure logic (Previous Step preserved + Reset not resurrected by cloud)
    const syncMod = await server.ssrLoadModule('/src/lib/progressSync.ts');
    const merged = syncMod.mergeProjectProgress(
      {
        'lab-01': { currentStep: 1, completedSteps: [0, 1, 2] }, // User navigated Previous Step from 3 -> 1
      },
      ['lab-02'],
      [
        { project_id: 'lab-01', current_step: 3, completed_steps: [0, 1, 2], completed: false },
        { project_id: 'lab-02', current_step: 4, completed_steps: [0, 1, 2, 3, 4], completed: true }, // Pending reset!
        { project_id: 'lab-03', current_step: 2, completed_steps: [0, 1], completed: false }, // Cloud-only project
      ],
      ['lab-02'],
      (id) => ({ 'lab-01': 9, 'lab-02': 9, 'lab-03': 8 }[id])
    );
    assert.equal(merged.projectStepProgress['lab-01'].currentStep, 1, 'Previous Step must not snap forward');
    assert.equal(merged.projectStepProgress['lab-02'], undefined, 'Pending reset must skip cloud resurrection');
    assert.equal(merged.completedLabIds.includes('lab-02'), false);
    assert.deepEqual(merged.projectStepProgress['lab-03'], { currentStep: 2, completedSteps: [0, 1] });

    // Phase F: Simulate in-flight sync revision bump guarding against lost-update overwrites
    store.getState().resetProgress();
    const revBefore = store.getState().localProgressRevision;
    store.getState().markProjectStepComplete('lab-01', 0, 9, { advance: true });
    assert.equal(store.getState().localProgressRevision, revBefore + 1);
    assert.equal(store.getState().projectStepProgress['lab-01'].currentStep, 1);

    // Concurrent user advance while a sync snapshot from revBefore+1 is in flight
    const staleStartRev = store.getState().localProgressRevision;
    store.getState().markProjectStepComplete('lab-01', 1, 9, { advance: true });
    const latestAfterAdvance = store.getState();
    assert.notEqual(latestAfterAdvance.localProgressRevision, staleStartRev, 'Revision must advance on local click');
    assert.equal(latestAfterAdvance.projectStepProgress['lab-01'].currentStep, 2);

    // Reset records pendingProjectResets and removes completedLabIds cleanly
    store.getState().markLabComplete('lab-01');
    store.getState().resetProjectProgress('lab-01');
    assert.equal(store.getState().pendingProjectResets.includes('lab-01'), true);
    assert.equal(store.getState().completedLabIds.includes('lab-01'), false);
  } finally {
    await server.close();
  }
});
