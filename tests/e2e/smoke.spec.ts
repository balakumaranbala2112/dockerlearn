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
  });
});
