import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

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
