import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

function getProjectStepCountFromData(fileName: string): number {
  const src = fs.readFileSync(path.join(process.cwd(), 'src/data/projects', fileName), 'utf8');
  return (src.match(/id:\s*'p\d+-s\d+'/g) ?? []).length;
}

async function stubExternalNetwork(page: Page) {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort());
  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"stargazers_count":42}' })
  );
}

test.describe('DockerLearn Full Platform E2E Verification Suite', () => {
  test('1. Home page renders hero autoplay architecture, 10-step Guided Tour, 9-chapter curriculum & zero errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await stubExternalNetwork(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Understand Docker. Visually.' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Start Learning/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Explore Projects/i }).first()).toBeVisible();

    // Old sections must be completely removed
    await expect(page.locator('section#start-here')).toHaveCount(0);
    await expect(page.getByText(/New to Docker\? Follow these 10 steps in order/i)).toHaveCount(0);
    await expect(page.getByText(/See why containers lose unsaved files/i)).toHaveCount(0);

    // First-visit 10-step Guided Tour works cleanly (Next, Previous, Skip, Persist, Replay)
    const tourDialog = page.getByRole('dialog', { name: 'Welcome to DockerLearn' });
    await expect(tourDialog).toBeVisible();
    await expect(tourDialog.getByText('Step 1 of 10')).toBeVisible();
    await tourDialog.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText('Step 2 of 10')).toBeVisible();
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(page.getByText('Step 1 of 10')).toBeVisible();
    await page.getByRole('button', { name: 'Skip tour' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Replay tour button reopens tour cleanly
    await page.getByRole('button', { name: /Replay website tour/i }).first().click();
    await expect(page.getByText('Step 1 of 10')).toBeVisible();
    await page.getByRole('button', { name: 'Skip tour' }).click();

    await expect(page.locator('main#main-content')).toBeVisible();
    await expect(page.locator('a[href="#main-content"]')).toBeAttached();

    // Hero architecture autoplays and renders 2D SVG cleanly without 3D canvas
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('svg[role="img"]').first()).toBeVisible();
    const heroStep2Tab = page.getByRole('tab', { name: /Step 2:/i }).first();
    await expect(heroStep2Tab).toHaveAttribute('aria-selected', 'true', { timeout: 6000 });

    // Interactive Build -> Image -> Container flow tabs work on Home
    await page.getByRole('tab', { name: 'Build Phase' }).click();
    await expect(page.getByText(/docker build.*streams only allowed workspace files/i)).toBeVisible();

    const bodyText = await page.locator('body').innerText();
    expect(bodyText.includes('\u2014')).toBe(false);
    expect(errors).toEqual([]);
  });

  test('2. Lesson page supports Copy Markdown, Stack Toggle, Flag Hover Tooltip, Contribution Links & no reading-depth switch', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.goto('/docs/docker-images/docker-image-layers', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Docker Image Layers', exact: true, level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: /Copy Markdown/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /View Markdown/i })).toBeVisible();

    // Confirm Beginner Guide / Deep Internals toggle is removed
    await expect(page.getByRole('group', { name: 'Reading depth mode' })).toHaveCount(0);

    // Stack Switcher
    await page.getByRole('group', { name: 'Lesson example stack' }).getByRole('button', { name: 'Python' }).click();
    await expect(page.getByText(/Showing examples for Python/i).first()).toBeVisible();
    await expect(page.getByText(/requirements\.txt/).first()).toBeVisible();

    // CodeBlock Copy feedback
    const copyBtn = page.getByRole('button', { name: /Copy code/i }).first();
    await copyBtn.click();
    await expect(page.getByText('Copied').first()).toBeVisible();

    // Mark Complete updates progress
    await page.getByRole('button', { name: /Mark Complete/i }).first().click();
    await expect(page.getByText('1%').first()).toBeVisible();

    // Structured contribution links (no direct Edit this page button)
    await expect(page.getByRole('link', { name: /Edit this page/i })).toHaveCount(0);
    await expect(
      page.locator('#main-content').getByRole('link', { name: /Suggest an improvement/i })
    ).toBeVisible();

    // Inline Docker flag hover tooltip
    await page.goto('/docs/docker-containers/container-creation-flow', { waitUntil: 'domcontentloaded' });
    const flagBtn = page.locator('[data-docker-flag="-d"]').first();
    await flagBtn.scrollIntoViewIfNeeded();
    await flagBtn.hover();
    await expect(page.locator('[role="tooltip"]')).toBeVisible();

    // Right sidebar TOC IntersectionObserver tracking + Previous/Next cards
    const nextCard = page.getByRole('link', { name: /Next recommended/i }).first();
    await nextCard.scrollIntoViewIfNeeded();
    await expect(nextCard).toBeVisible();

    // Onboarding portal mounts in document.body above documentation layout
    await page.getByRole('button', { name: /Replay website tour/i }).first().click();
    const tourPortal = page.locator('body > [data-tour-portal="true"]');
    await expect(tourPortal).toBeVisible();
    await tourPortal.getByRole('button', { name: 'Skip tour' }).click();
  });

  test('3. Architecture Lab renders geometric 2D SVGs with zero 3D and zero React Flow', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.goto('/architecture?diagram=docker-architecture', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: /Interactive Docker Architecture Explorer/i })).toBeVisible();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('svg[role="img"]').first()).toBeVisible();
  });

  test('4. Build & Run Visualizer animates docker build and Copy-on-Write docker run', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.goto('/tools/visualizer?mode=build', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: /Watch docker build and docker run/i })).toBeVisible();
    await page.getByRole('button', { name: 'Python', exact: true }).click();
    await page.getByRole('button', { name: 'Next step' }).click();

    await page.getByRole('tab', { name: /What happens when you docker run/i }).click();
    const input = page.locator('#run-sim-cmd');
    await input.fill('rm /app/README.md');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.getByText('whiteout (.wh.)')).toBeVisible();

    await page.getByRole('tab', { name: /Docker Compose/i }).click();
    await page.getByRole('button', { name: 'Simulate db fail' }).click();
    await expect(page.locator('#compose-sim-cmd')).toBeVisible();
    await expect(page.getByText(/db healthcheck failed/i).first()).toBeVisible();

    await page.getByRole('tab', { name: /Registry push & pull/i }).click();
    await page.getByRole('button', { name: /Push acme\/api:1.0/i }).first().click();
    await expect(page.getByText(/uploaded 84.2 MB/i).first()).toBeVisible();
    await page.getByRole('button', { name: /Rebuild :1.1/i }).click();
    await expect(page.getByText(/Uploaded only 4.4 MB/i).first()).toBeVisible();
  });

  test('5. CLI Command Reference renders two-column responsive cards, expands inline flags, and launches terminal', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.goto('/commands', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: /138 Docker CLI commands/i })).toBeVisible();

    await page.getByRole('button', { name: 'Inspect details and flags for docker logs -f' }).click();
    const dialog = page.locator('div[role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Common mistake to avoid/i)).toBeVisible();

    await dialog.getByRole('link', { name: /Try in terminal/i }).click();
    await expect(page).toHaveURL(/\/tools\/terminal\?cmd=/);
    await expect(page.getByText(/Listening on :3000 inside app-net/i)).toBeVisible();
  });

  test('6. Projects landing cards, dedicated routes, sequential 1->2->3 steps, completion architecture & independent reset', async ({ page }) => {
    test.setTimeout(process.env.CI ? 60_000 : 30_000);
    await stubExternalNetwork(page);
    await page.setViewportSize({ width: 1366, height: 860 });

    // Seed corrupted jumped progress (currentStep: 9 with empty completedSteps) + dismissed tour
    await page.addInitScript(() => {
      localStorage.setItem('dockerlearn-welcome-dismissed', '1');
      if (!localStorage.getItem('dockerlearn-progress')) {
        localStorage.setItem(
          'dockerlearn-progress',
          JSON.stringify({
            state: {
              projectStepProgress: {
                'lab-01': { currentStep: 9, completedSteps: [] },
              },
            },
            version: 0,
          }),
        );
      }
    });

    // Landing page renders 8 project cards only (never step instructions below selector)
    await page.goto('/projects', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Learn real Docker workflows one step at a time/i })).toBeVisible();
    await expect(page.getByText('Step 1 Diagram')).toHaveCount(0);

    const p1Steps = getProjectStepCountFromData('project01.ts');
    const p4Steps = getProjectStepCountFromData('project04.ts');
    const pct1 = `${Math.round((1 / p1Steps) * 100)}%`;
    const pct3 = `${Math.round((3 / p1Steps) * 100)}%`;

    // Click Project 01 card -> opens dedicated route /projects/nginx
    await page.locator('a[href="/projects/nginx"]').first().click();
    await expect(page).toHaveURL(/\/projects\/nginx$/);

    // Sanitizer blocks stale jumped progress and starts safely on Step 1 of p1Steps
    await expect(page.getByText(`Step 1 of ${p1Steps}`, { exact: true })).toBeVisible();
    await expect(page.getByText('Step 1 Diagram')).toBeVisible();
    await expect(page.getByText(/Before You Start/i)).toBeVisible();
    await expect(page.getByText('What every part means').first()).toBeVisible();
    await expect(page.getByText('Understanding the output')).toBeVisible();
    await expect(page.getByText('What happens internally in Docker')).toBeVisible();
    await expect(page.getByText('Key Takeaways')).toBeVisible();
    // 2-column persistent project contents sidebar on desktop
    const projectSidebar = page.locator('aside[aria-label="Project contents"]');
    await expect(projectSidebar).toBeVisible();
    await expect(projectSidebar.getByText(`0/${p1Steps}`)).toBeVisible();
    // Final architecture must NOT appear before completing all steps
    await expect(page.getByText('Complete Project Architecture')).toHaveCount(0);

    // Locked final step button cannot be clicked prematurely
    const stageNav = projectSidebar.getByRole('navigation', { name: 'Steps in current project' });
    const lastStepBtn = stageNav.getByRole('button', {
      name: new RegExp(`Step ${String(p1Steps).padStart(2, '0')}:`, 'i'),
    });
    await expect(lastStepBtn).toBeDisabled();

    // Advance sequentially Step 1 -> Step 2 -> Step 3 (checkpoint) -> Previous Step 2
    await page.getByRole('button', { name: /^Next Step$/i }).click();
    await expect(page.getByText(`Step 2 of ${p1Steps}`, { exact: true })).toBeVisible();
    await expect(projectSidebar.getByText(pct1)).toBeVisible();

    await page.getByRole('button', { name: /^Next Step$/i }).click(); // -> Step 3
    await expect(page.getByText(`Step 3 of ${p1Steps}`, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Port 8080 on the host -> Port 80 inside the container/i }).click();
    await expect(projectSidebar.getByText(pct3)).toBeVisible();
    await page.getByRole('button', { name: /^Previous Step$/i }).click(); // -> back to Step 2
    await expect(page.getByText(`Step 2 of ${p1Steps}`, { exact: true })).toBeVisible();

    // Reload and verify Previous Step persistence (?step=2)
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText(`Step 2 of ${p1Steps}`, { exact: true })).toBeVisible();

    // Browser Back returns to /projects landing, Forward returns to /projects/nginx?step=2 preserving Step 2
    await page.goBack();
    await expect(page).toHaveURL(/\/projects$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/projects\/nginx(\?step=2)?$/);
    await expect(page.getByText(`Step 2 of ${p1Steps}`, { exact: true })).toBeVisible();

    // Direct URL access to Project 04 (derived steps) maintains independent progress
    await page.goto('/projects/node-mongodb', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(`Step 1 of ${p4Steps}`, { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Files to Create/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Done When/i })).toBeVisible();
    await page.goto('/projects/nginx', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(`Step 2 of ${p1Steps}`, { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Verify your work/i })).toBeVisible();

    // Finish steps 2..p1Steps sequentially to unlock Final Complete Project Architecture
    for (let s = 2; s < p1Steps; s += 1) {
      await page.getByRole('button', { name: /^Next Step$/i }).click();
      await expect(page.getByText(`Step ${s + 1} of ${p1Steps}`, { exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: /^Complete Project$/i }).click();
    await expect(page.getByText('Complete Project Architecture')).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Complete Project Architecture')).toBeVisible();

    // Reset clears ONLY current project back to Step 1
    await page.getByRole('button', { name: /^Restart Project$/i }).click();
    await expect(page.getByText(`Step 1 of ${p1Steps}`, { exact: true })).toBeVisible();
    await expect(projectSidebar.getByText('0%')).toBeVisible();
    await expect(page.getByText('Complete Project Architecture')).toHaveCount(0);

    // Mobile collapsible Project Contents drawer check (375px)
    await page.setViewportSize({ width: 375, height: 812 });
    const mobileToggle = page.getByRole('button', { name: new RegExp(`Project Contents · Step 1 of ${p1Steps}`, 'i') });
    await expect(mobileToggle).toBeVisible();
    await mobileToggle.click();
    await expect(page.getByRole('navigation', { name: 'Steps in current project' }).first()).toBeVisible();
    await page.setViewportSize({ width: 1366, height: 860 });

    // Verify all 8 dedicated project routes render bespoke step SVGs with non-empty text bounds
    for (const slug of ['nginx', 'nodejs', 'react', 'node-mongodb', 'mern', 'compose', 'multistage', 'aws-ec2']) {
      await page.goto(`/projects/${slug}`, { waitUntil: 'domcontentloaded' });
      const svg = page.locator('svg[role="img"]').first();
      await expect(svg, `Missing project SVG for /projects/${slug}`).toBeVisible();
      const metrics = await svg.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const emptyTexts = [...el.querySelectorAll('text')]
          .filter((t) => (t.textContent || '').trim().length > 0)
          .filter((t) => {
            const tr = t.getBoundingClientRect();
            return tr.width <= 0 || tr.height <= 0;
          }).length;
        return { width: rect.width, height: rect.height, emptyTexts };
      });
      expect(metrics.width, `Project SVG width too narrow for ${slug}`).toBeGreaterThan(200);
      expect(metrics.height, `Project SVG height collapsed for ${slug}`).toBeGreaterThan(100);
      expect(metrics.emptyTexts, `Empty SVG text bounds for ${slug}`).toBe(0);
    }
  });

  test('7. Responsive check across 375, 768, 1024, 1366, and 1920px viewports', async ({ page }) => {
    test.setTimeout(process.env.CI ? 60_000 : 30_000);
    await stubExternalNetwork(page);

    for (const vp of [
      { width: 375, height: 812 },
      { width: 768, height: 1024 },
      { width: 1024, height: 800 },
      { width: 1366, height: 900 },
      { width: 1920, height: 1080 },
    ]) {
      await page.setViewportSize(vp);
      for (const route of ['/', '/guides', '/projects', '/commands', '/docs/docker-images/docker-image-layers', '/profile', '/login']) {
        await page.goto(route, { waitUntil: 'domcontentloaded' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.width}px`).toBe(false);
      }
    }

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/docs/docker-images/docker-image-layers', { waitUntil: 'domcontentloaded' });
    const openLessonsBtn = page.getByRole('button', { name: 'Open lessons' });
    await expect(openLessonsBtn).toBeVisible();
    await expect(openLessonsBtn.locator('..').getByText('Curriculum')).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(1);

    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    const lessonsHeading = page.getByText('Lessons (9 Chapters)');
    const exploreHeading = page.getByLabel('Mobile Site Links').getByText('Explore');
    await expect(lessonsHeading).toBeVisible();
    await expect(exploreHeading).toBeVisible();
    const lessonsBox = await lessonsHeading.boundingBox();
    const exploreBox = await exploreHeading.boundingBox();
    expect(Boolean(lessonsBox && exploreBox && lessonsBox.y < exploreBox.y)).toBe(true);
  });

  test('8. Single-open sidebar accordion, /cheat-sheet redirect & PDF/Markdown cheat sheet downloads', async ({ page }) => {
    await stubExternalNetwork(page);

    await page.addInitScript(() => {
      localStorage.setItem('dockerlearn-welcome-dismissed', '1');
      localStorage.setItem(
        'dockerlearn-progress',
        JSON.stringify({
          state: {
            completedLessonIds: [],
            bookmarkedLessonIds: [],
            recentLessonIds: [],
            expandedChapterIds: ['chapter-01', 'chapter-02', 'chapter-03'],
            preferredStack: 'nodejs',
          },
          version: 0,
        }),
      );
    });

    await page.goto('/docs/docker-images/docker-image-layers', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Docker Image Layers', exact: true, level: 1 })).toBeVisible();
    const storedAfterRoute = await page.evaluate(() => {
      const parsed = JSON.parse(localStorage.getItem('dockerlearn-progress') || '{}');
      return parsed?.state?.expandedChapterIds ?? [];
    });
    expect(storedAfterRoute).toEqual(['chapter-03']);

    const sidebar = page.locator('aside[aria-label="Curriculum chapters"]');
    await expect(sidebar.getByRole('button', { name: /Docker Images/i })).toHaveAttribute('aria-expanded', 'true');
    // Opening Chapter 01 closes Chapter 03 cleanly (single-open accordion)
    await sidebar.getByRole('button', { name: /Why Docker Exists/i }).click();
    await expect(sidebar.getByRole('button', { name: /Why Docker Exists/i })).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar.getByRole('button', { name: /Docker Images/i })).toHaveAttribute('aria-expanded', 'false');
    // Clicking already-open Chapter 01 closes it
    await sidebar.getByRole('button', { name: /Why Docker Exists/i }).click();
    await expect(sidebar.getByRole('button', { name: /Why Docker Exists/i })).toHaveAttribute('aria-expanded', 'false');

    await page.goto('/cheat-sheet', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/cheatsheet$/);
    await expect(page.getByRole('heading', { name: /Docker & Compose Cheat Sheet/i })).toBeVisible();

    await page.goto('/commands', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Download cheat sheet/i }).click();
    const dialog = page.getByRole('dialog', { name: 'Download cheat sheet' });
    await expect(dialog).toBeVisible();

    await dialog.getByRole('radio', { name: /Markdown/i }).click();
    const [mdDownload] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: 'Download Markdown' }).click(),
    ]);
    expect(mdDownload.suggestedFilename()).toBe('docker-cheatsheet.md');

    await page.getByRole('button', { name: /Download cheat sheet/i }).click();
    const dialogPdf = page.getByRole('dialog', { name: 'Download cheat sheet' });
    await dialogPdf.getByRole('radio', { name: /PDF/i }).click();
    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      dialogPdf.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toBe('docker-cheatsheet.pdf');
  });

  test('9. Interactive SVG Play walkthrough, OS Install Guides, Hello World, Challenges & Auth/Profile pages', async ({ page }) => {
    await stubExternalNetwork(page);

    // SVG bounding box + Play walkthrough advancement on Architecture Lab
    await page.goto('/architecture?diagram=docker-architecture', { waitUntil: 'domcontentloaded' });
    const mainSvg = page.locator('svg[role="img"]').first();
    await expect(mainSvg).toBeVisible();
    const svgBox = await mainSvg.boundingBox();
    expect(Boolean(svgBox && svgBox.width > 200 && svgBox.height > 120)).toBe(true);

    const step1Tab = page.getByRole('tab', { name: /Step 1:/i }).first();
    const step2Tab = page.getByRole('tab', { name: /Step 2:/i }).first();
    await expect(step1Tab).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Play walkthrough' }).click();
    await expect(step2Tab).toHaveAttribute('aria-selected', 'true', { timeout: 5000 });

    // Guides card landing page & category filter -> dedicated guide reader
    await page.goto('/guides', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Operational playbooks and setup walkthroughs/i })).toBeVisible();
    await page.getByRole('tab', { name: 'Networking' }).click();
    await page.getByRole('link', { name: /Docker Networking Troubleshooting Playbook/i }).click();
    await expect(page).toHaveURL(/\/guides\/docker-networking-troubleshooting$/);
    await expect(page.getByText(/127\.0\.0\.11/).first()).toBeVisible();

    // Legacy ?guide= redirects cleanly & OS Install Guide tabs work
    await page.goto('/guides?guide=install-docker', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/guides\/install-docker$/);
    await expect(page.getByRole('heading', { name: /Install Docker on Your Operating System/i })).toBeVisible();
    await page.getByRole('tab', { name: 'Ubuntu' }).click();
    await expect(page.getByText(/docker-ce docker-ce-cli containerd.io/i)).toBeVisible();

    await page.goto('/guides/hello-world', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Hello World Step by Step/i })).toBeVisible();
    await expect(page.locator('svg[role="img"]').first()).toBeVisible();

    await page.goto('/guides/docker-volume-backup-and-restore', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Docker Volume Backup, Migration & Restore/i })).toBeVisible();
    await expect(page.getByText(/--volumes-from/).first()).toBeVisible();

    await page.goto('/guides/docker-deployment-on-aws-ec2', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Deploy Docker & Compose to AWS EC2 Ubuntu/i })).toBeVisible();
    await expect(page.getByText(/compose\.prod\.yaml/).first()).toBeVisible();

    // Challenges structural validator
    await page.goto('/challenges', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Client-Side Structural Validator')).toBeVisible();
    await page.getByRole('button', { name: /Test Fix/i }).click();
    await expect(page.getByText(/instead of 3000/i)).toBeVisible();
    await page.locator('textarea').first().fill('docker run -d --name web-portal -p 8080:80 nginx:1.27-alpine');
    await page.getByRole('button', { name: /Test Fix/i }).click();
    await expect(page.getByText(/Host port 8080 now forwards cleanly/i)).toBeVisible();

    // Auth & Profile routes render cleanly in anonymous mode
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Sign in to sync your progress/i })).toBeVisible();
    await page.goto('/register', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Create your learning account/i })).toBeVisible();
    await page.goto('/profile', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /Anonymous Docker Learner/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Shareable Achievement Card/i })).toBeVisible();

    // Standalone GitHub-style achievement emblems + accessible tooltip popover on click/hover
    const emblemList = page.getByRole('list', { name: 'DockerLearn achievement emblems' });
    await expect(emblemList).toBeVisible();
    // Descriptions must stay inside interactive popovers, never permanently rendered under badges
    await expect(page.getByText('Complete your first DockerLearn lesson.')).toHaveCount(0);
    await page.getByRole('button', { name: /First Steps achievement badge/i }).click();
    const badgeTooltip = page.getByRole('tooltip');
    await expect(badgeTooltip).toBeVisible();
    await expect(badgeTooltip.getByText('Complete your first DockerLearn lesson.')).toBeVisible();
    await expect(badgeTooltip.getByText(/Requirement:/)).toBeVisible();
  });

  test('10. All 16 custom SVGs render geometric shapes, non-empty text bounds, and advance on Play', async ({ page }) => {
    test.setTimeout(120_000);
    await stubExternalNetwork(page);

    const labDiagramIds = [
      'docker-architecture',
      'docker-image-layers',
      'container-vs-vm',
      'image-build-process',
      'docker-hub-workflow',
      'container-lifecycle-cycle',
      'container-isolation',
      'port-mapping',
      'bridge-dns',
      'docker-networking',
      'storage-mounts',
      'multi-stage-build',
      'compose-startup',
      'healthcheck-lifecycle',
      'cicd-docker-pipeline',
    ];

    const routes = [
      ...labDiagramIds.map((id) => ({ id, url: `/architecture?diagram=${id}` })),
      { id: 'hello-world', url: '/guides?guide=hello-world' },
    ];

    for (const entry of routes) {
      await page.goto(entry.url, { waitUntil: 'domcontentloaded' });
      const svg = page.locator('svg[role="img"]').first();
      await expect(svg, `SVG not visible for ${entry.id}`).toBeVisible();

      const metrics = await svg.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        const emptyTexts = [...el.querySelectorAll('text')]
          .filter((t) => (t.textContent || '').trim().length > 0)
          .filter((t) => {
            const tr = t.getBoundingClientRect();
            return tr.width <= 0 || tr.height <= 0;
          }).length;
        return { width: rect.width, height: rect.height, emptyTexts };
      });
      expect(metrics.width, `SVG width too narrow for ${entry.id}`).toBeGreaterThan(200);
      expect(metrics.height, `SVG height collapsed for ${entry.id}`).toBeGreaterThan(100);
      expect(metrics.emptyTexts, `Found zero-area SVG text in ${entry.id}`).toBe(0);

      const playBtn = page.getByRole('button', { name: 'Play walkthrough' }).first();
      await expect(playBtn, `Missing Play walkthrough button for ${entry.id}`).toBeVisible();
      const step2Tab = page.getByRole('tab', { name: /Step 2:/i }).first();
      await playBtn.click();
      await expect(step2Tab, `Play walkthrough did not advance Step 2 for ${entry.id}`).toHaveAttribute(
        'aria-selected',
        'true',
        { timeout: 6000 }
      );
    }
  });

  test('11. Dockerfile Builder matrix UI, Bad vs Good diff, and live Terminal visualizer sync', async ({ page }) => {
    await stubExternalNetwork(page);

    await page.goto('/tools/dockerfile-builder', { waitUntil: 'domcontentloaded' });
    await page.locator('#builder-lang').selectOption('go');
    await page.locator('#builder-base').selectOption('distroless');
    await expect(page.getByText(/gcr\.io\/distroless\/static/i).first()).toBeVisible();

    await page.getByRole('button', { name: /Compare Bad vs Good/i }).click();
    await expect(page.getByText(/Naive .* Single-Stage Dockerfile/i)).toBeVisible();
    await expect(page.getByText(/Optimized .* Production Dockerfile/i)).toBeVisible();

    await page.getByRole('button', { name: /Hide Bad vs Good/i }).click();
    await page.getByRole('button', { name: 'compose.yaml', exact: true }).click();
    await expect(page.getByText(/services:/i).first()).toBeVisible();

    await page.goto('/tools/terminal', { waitUntil: 'domcontentloaded' });
    const termInput = page.locator('input[aria-label*="Docker command"], input[placeholder*="docker"]').first();
    await termInput.fill('docker network create demo-net');
    await termInput.press('Enter');
    await termInput.fill('docker run -d --name svc --network demo-net nginx:alpine');
    await termInput.press('Enter');
    await expect(page.getByText(/demo-net/).first()).toBeVisible();
    await expect(page.getByText(/svc/).first()).toBeVisible();
  });

  test('12. FloatingPortal tooltips (glossary & Docker flags) render unclipped above sidebars on desktop and mobile', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.addInitScript(() => {
      localStorage.setItem('dockerlearn-welcome-dismissed', '1');
    });

    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/docs/why-docker-exists/container-vs-vm', { waitUntil: 'domcontentloaded' });

    const cgroupsTrigger = page.getByRole('button', { name: /^cgroups$/i }).first();
    await cgroupsTrigger.scrollIntoViewIfNeeded();
    await cgroupsTrigger.hover();

    const tooltip = page.getByRole('tooltip').first();
    await expect(tooltip).toBeVisible();

    const cgroupsCheck = await tooltip.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const hit = document.elementFromPoint(cx, cy);
      return {
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        vw: window.innerWidth,
        vh: window.innerHeight,
        insideTooltip: Boolean(hit && (el === hit || el.contains(hit))),
      };
    });
    expect(cgroupsCheck.left).toBeGreaterThanOrEqual(11);
    expect(cgroupsCheck.top).toBeGreaterThanOrEqual(11);
    expect(cgroupsCheck.right).toBeLessThanOrEqual(cgroupsCheck.vw - 11);
    expect(cgroupsCheck.bottom).toBeLessThanOrEqual(cgroupsCheck.vh - 11);
    expect(cgroupsCheck.insideTooltip).toBe(true);

    // Dismiss via mouse leave (150ms grace), then re-hover and dismiss via Escape
    await page.mouse.move(10, 10);
    await expect(page.getByRole('tooltip')).toHaveCount(0, { timeout: 2000 });

    await cgroupsTrigger.hover();
    await expect(page.getByRole('tooltip').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toHaveCount(0);

    // Docker CLI flag tooltip on desktop (1366x768)
    await page.goto('/docs/docker-containers/container-creation-flow', { waitUntil: 'domcontentloaded' });
    const flagBtn = page.locator('[data-docker-flag="-p"], [data-docker-flag="-d"]').first();
    await flagBtn.scrollIntoViewIfNeeded();
    await flagBtn.hover();
    const flagTooltip = page.getByRole('tooltip').first();
    await expect(flagTooltip).toBeVisible();
    const flagCheck = await flagTooltip.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        left: r.left,
        right: r.right,
        vw: window.innerWidth,
        insideTooltip: Boolean(hit && (el === hit || el.contains(hit))),
      };
    });
    expect(flagCheck.left).toBeGreaterThanOrEqual(11);
    expect(flagCheck.right).toBeLessThanOrEqual(flagCheck.vw - 11);
    expect(flagCheck.insideTooltip).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toHaveCount(0);

    // Mobile 390x844 tap interaction on flag button
    await page.setViewportSize({ width: 390, height: 844 });
    await flagBtn.scrollIntoViewIfNeeded();
    await flagBtn.click();
    const mobileTooltip = page.getByRole('tooltip').first();
    await expect(mobileTooltip).toBeVisible();
    const mobileBox = await mobileTooltip.boundingBox();
    expect(Boolean(mobileBox && mobileBox.x >= 10 && mobileBox.x + mobileBox.width <= 380)).toBe(true);
  });

  test('13. All Router routes load cleanly with zero console errors, 404 NotFoundPage, missing asset 404 & ?step deep-links', async ({ page }) => {
    test.setTimeout(process.env.CI ? 90_000 : 45_000);
    await stubExternalNetwork(page);
    await page.route('https://*.supabase.co/**', (route) => route.abort());

    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
    });

    await page.addInitScript(() => {
      localStorage.setItem('dockerlearn-welcome-dismissed', '1');
      if (!localStorage.getItem('dockerlearn-progress')) {
        localStorage.setItem(
          'dockerlearn-progress',
          JSON.stringify({
            state: {
              projectStepProgress: {
                'lab-01': { currentStep: 0, completedSteps: [0, 1] },
              },
            },
            version: 1,
          }),
        );
      }
    });

    // Deep-link ?step=3 works when unlocked, and ?step=99 clamps safely to highest unlocked Step 3
    const p1Steps = getProjectStepCountFromData('project01.ts');
    await page.goto('/projects/nginx?step=3', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(`Step 3 of ${p1Steps}`, { exact: true })).toBeVisible();

    await page.goto('/projects/nginx?step=99', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(`Step 3 of ${p1Steps}`, { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/projects\/nginx\?step=3$/);

    // Mobile 390x844 sticky bottom Previous/Next controls work smoothly
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Mobile Previous Step' }).click();
    await expect(page.getByText(`Step 2 of ${p1Steps}`, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Mobile Next Step' }).click();
    await expect(page.getByText(`Step 3 of ${p1Steps}`, { exact: true })).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });

    // Unknown route renders dedicated 404 NotFoundPage with noindex meta
    await page.goto('/non-existent-route-verification', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('404 · Route Not Found')).toBeVisible();
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robotsMeta).toBe('noindex, nofollow');

    // Missing /assets/* static file returns HTTP 404 (not SPA index.html 200), and security headers exist
    const homeHeadersRes = await page.request.get('/');
    expect(homeHeadersRes.status()).toBe(200);
    expect(homeHeadersRes.headers()['x-content-type-options']).toBe('nosniff');
    expect(homeHeadersRes.headers()['x-frame-options']).toBe('DENY');
    expect(homeHeadersRes.headers()['content-security-policy']).toContain("script-src 'self'");

    const missingAssetRes = await page.request.get('/assets/nonexistent-chunk-404.js');
    expect(missingAssetRes.status()).toBe(404);

    // Every Router.tsx route loads without runtime errors or em dashes
    const allRoutes = [
      '/',
      '/docs/why-docker-exists/container-vs-vm',
      '/docs/why-docker-exists/container-vs-vm/raw',
      '/quiz/why-docker-exists',
      '/architecture',
      '/tools',
      '/tools/visualizer',
      '/tools/dockerfile-builder',
      '/tools/terminal',
      '/tools/cache-simulator',
      '/tools/builders',
      '/challenges',
      '/guides',
      '/guides/install-docker',
      '/glossary',
      '/cheatsheet',
      '/commands',
      '/projects',
      '/projects/nginx',
      '/projects/nodejs',
      '/projects/react',
      '/projects/node-mongodb',
      '/projects/mern',
      '/projects/compose',
      '/projects/multistage',
      '/projects/aws-ec2',
      '/progress',
      '/profile',
      '/login',
      '/register',
      '/forgot-password',
      '/reset-password',
    ];

    for (const route of allRoutes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const bodyText = await page.locator('body').innerText();
      expect(bodyText.includes('\u2014'), `Found em dash on ${route}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });
});
