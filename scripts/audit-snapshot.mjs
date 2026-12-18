import fs from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();

const chaptersSrc = await fs.readFile(path.join(root, 'src/data/curriculum/chapters.ts'), 'utf8');
const chapterCount = (chaptersSrc.match(/shortTitle:\s*'/g) ?? []).length;
const lessonCount = (chaptersSrc.match(/^\s+number:\s+\d+,/gm) ?? []).length;

const projectsDir = path.join(root, 'src/data/projects');
const projectFiles = (await fs.readdir(projectsDir))
  .filter((f) => /^project\d+\.ts$/.test(f))
  .sort();

const projectSummary = [];
for (const file of projectFiles) {
  const src = await fs.readFile(path.join(projectsDir, file), 'utf8');
  const idMatch = src.match(/id:\s*'(lab-\d+)'/);
  const slugMatch = src.match(/slug:\s*'([^']+)'/);
  const stepMatches = src.match(/id:\s*'p\d+-s\d+'/g) ?? [];
  projectSummary.push({
    file,
    id: idMatch?.[1] ?? 'unknown',
    slug: slugMatch?.[1] ?? 'unknown',
    steps: stepMatches.length,
  });
}

let sitemapRoutes = 0;
try {
  const sitemap = await fs.readFile(path.join(root, 'dist/sitemap.xml'), 'utf8');
  sitemapRoutes = (sitemap.match(/<loc>/g) ?? []).length;
} catch {
  // dist may not exist yet
}

console.log(
  JSON.stringify(
    {
      chapters: chapterCount,
      lessons: lessonCount,
      projects: projectSummary.length,
      totalProjectSteps: projectSummary.reduce((sum, p) => sum + p.steps, 0),
      projectBreakdown: projectSummary,
      sitemapRoutes,
    },
    null,
    2
  )
);
