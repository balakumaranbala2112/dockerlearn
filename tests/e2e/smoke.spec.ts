import { test, expect, type Page } from '@playwright/test';

async function stubExternalNetwork(page: Page) {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort());
  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"stargazers_count":42}' })
  );
}

test.describe('DockerLearn Redesign E2E Verification Suite', () => {
  test('1. Home page renders warm hero, 9-chapter route, landmarks, and zero errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await stubExternalNetwork(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Understand Docker. Visually.' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Start Lesson 1/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Open the Build Visualizer/i })).toBeVisible();
    await expect(page.locator('main#main-content')).toBeVisible();
    await expect(page.locator('a[href="#main-content"]')).toBeAttached();

    // Ensure zero em dashes rendered on homepage
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.includes('\u2014')).toBe(false);

    expect(errors).toEqual([]);
  });

  test('2. Lesson page supports Copy Markdown, Stack Toggle, Code Copy, Flag Hover Tooltip & Progress', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.goto('/docs/docker-images/docker-image-layers', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Docker Image Layers' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Copy Markdown/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /View Markdown/i })).toBeVisible();

    // Test Stack Switcher
    await page.getByRole('group', { name: 'Lesson example stack' }).getByRole('button', { name: 'Python' }).click();
    await expect(page.getByText(/Showing examples for Python/i).first()).toBeVisible();
    await expect(page.getByText(/requirements\.txt/).first()).toBeVisible();

    // Test CodeBlock Copy button feedback
    const copyBtn = page.getByRole('button', { name: /Copy code/i }).first();
    await copyBtn.click();
    await expect(page.getByText('Copied').first()).toBeVisible();

    // Test Mark as Complete persists in progress pill
    await page.getByRole('button', { name: /Mark as Complete/i }).first().click();
    await expect(page.getByText('1%').first()).toBeVisible();

    // Test inline Docker flag hover tooltip on lesson 28
    await page.goto('/docs/docker-containers/container-creation-flow', { waitUntil: 'domcontentloaded' });
    const flagBtn = page.locator('[data-docker-flag="-d"]').first();
    await flagBtn.scrollIntoViewIfNeeded();
    await flagBtn.hover();
    await expect(page.locator('[role="tooltip"]')).toBeVisible();
  });

  test('3. Architecture Lab renders illustrated SVG diagrams with zero React Flow', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.goto('/architecture?diagram=docker-architecture', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: /Interactive Docker Architecture Explorer/i })).toBeVisible();
    await expect(page.locator('.react-flow__node')).toHaveCount(0);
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

  test('5. CLI Command Reference (138 commands) opens accessible popover and launches terminal', async ({ page }) => {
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

  test('6. Projects Guided Wizard advances step-by-step and persists progress in localStorage', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.goto('/projects', { waitUntil: 'domcontentloaded' });

    await expect(page.getByText('Step 1 of 10')).toBeVisible();
    await page.getByRole('button', { name: /The background Docker Engine daemon is stopped/i }).click();
    await expect(page.getByText('1/10 (10%)')).toBeVisible();

    await page.getByRole('button', { name: /Mark Complete & Next Step/i }).click();
    await expect(page.getByText('Step 2 of 10')).toBeVisible();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Step 2 of 10')).toBeVisible();
  });

  test('7. Responsive check: zero horizontal overflow at 360px mobile & drawer works', async ({ page }) => {
    await stubExternalNetwork(page);
    await page.setViewportSize({ width: 360, height: 800 });

    for (const route of ['/', '/docs/docker-images/docker-image-layers', '/tools/visualizer', '/commands', '/projects']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow, `Horizontal overflow on ${route} at 360px`).toBe(false);
    }

    // Mobile docs sticky bar has icon-only trigger (no "Curriculum" word) and single breadcrumb
    await page.goto('/docs/docker-images/docker-image-layers', { waitUntil: 'domcontentloaded' });
    const openLessonsBtn = page.getByRole('button', { name: 'Open lessons' });
    await expect(openLessonsBtn).toBeVisible();
    await expect(openLessonsBtn.locator('..').getByText('Curriculum')).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(1);

    // Navbar hamburger shows lessons accordion before site links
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

    // Seed old multi-chapter localStorage state and ensure migration keeps only 1 chapter
    await page.addInitScript(() => {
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
    await expect(page.getByRole('heading', { name: 'Docker Image Layers' })).toBeVisible();
    const storedAfterRoute = await page.evaluate(() => {
      const parsed = JSON.parse(localStorage.getItem('dockerlearn-progress') || '{}');
      return parsed?.state?.expandedChapterIds ?? [];
    });
    expect(storedAfterRoute).toEqual(['chapter-03']);

    // Clicking another chapter in desktop sidebar opens only that chapter and closes previous
    const sidebar = page.locator('aside[aria-label="Curriculum chapters"]');
    await sidebar.getByRole('button', { name: /Why Docker Exists/i }).click();
    await expect(sidebar.getByRole('button', { name: /Why Docker Exists/i })).toHaveAttribute('aria-expanded', 'true');
    await expect(sidebar.getByRole('button', { name: /Docker Images/i })).toHaveAttribute('aria-expanded', 'false');

    // /cheat-sheet redirects to /cheatsheet
    await page.goto('/cheat-sheet', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/cheatsheet$/);
    await expect(page.getByRole('heading', { name: /Docker & Compose Cheat Sheet/i })).toBeVisible();

    // /commands cheat sheet download dialog exports both Markdown and PDF
    await page.goto('/commands', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Download cheat sheet/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const mdRadio = dialog.getByRole('radio', { name: /Markdown/i });
    await mdRadio.click();
    const [mdDownload] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: 'Download Markdown' }).click(),
    ]);
    expect(mdDownload.suggestedFilename()).toBe('docker-cheatsheet.md');

    await page.getByRole('button', { name: /Download cheat sheet/i }).click();
    const dialogPdf = page.getByRole('dialog');
    await dialogPdf.getByRole('radio', { name: /PDF/i }).click();
    const [pdfDownload] = await Promise.all([
      page.waitForEvent('download'),
      dialogPdf.getByRole('button', { name: 'Download PDF' }).click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toBe('docker-cheatsheet.pdf');
  });

  test('9. Interactive SVG Play walkthrough advances steps cleanly, plus Field Guides & Structural Challenges pass', async ({ page }) => {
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

    // Field Guides page renders all playbooks & filters
    await page.goto('/guides', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Docker Field Guides' })).toBeVisible();
    await page.getByRole('tab', { name: 'Production' }).click();
    await expect(page.getByRole('heading', { name: /Rootless Runtimes, Cosign Signing/i })).toBeVisible();

    // Challenges structural validator rejects broken starter and accepts fixed config
    await page.goto('/challenges', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Client-Side Structural Validator')).toBeVisible();
    await page.getByRole('button', { name: /Test Fix/i }).click();
    await expect(page.getByText(/instead of 3000/i)).toBeVisible();
    const editor = page.locator('textarea').first();
    await editor.fill('docker run -d --name web-portal -p 8080:80 nginx:1.27-alpine');
    await page.getByRole('button', { name: /Test Fix/i }).click();
    await expect(page.getByText(/Host port 8080 now forwards cleanly/i)).toBeVisible();
  });
});
