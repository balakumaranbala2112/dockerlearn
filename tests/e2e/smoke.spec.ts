import { test, expect, type Page } from '@playwright/test';

async function stubExternalFonts(page: Page) {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (route) => route.abort());
}

test.describe('DockerLearn E2E Smoke Suite', () => {
  test('1. Home page renders hero, learning paths, landmarks, and zero console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await stubExternalFonts(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Understand Docker. Visually.' })).toBeVisible();
    await expect(page.getByText('Absolute Beginner')).toBeVisible();
    await expect(page.getByText('MERN Developer')).toBeVisible();
    await expect(page.getByText('DevOps & Production')).toBeVisible();
    await expect(page.locator('main#main-content')).toBeVisible();
    await expect(page.locator('a[href="#main-content"]')).toBeAttached();

    expect(errors).toEqual([]);
  });

  test('2. Lesson page renders diagram, dynamic SEO meta, interactive quiz, and completion XP', async ({ page }) => {
    await stubExternalFonts(page);
    await page.goto('/docs/docker-images/image-layer-caching', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'Image Layer Caching' })).toBeVisible();
    await expect(page).toHaveTitle(/Image Layer Caching — Chapter 03 \| DockerLearn/);

    const metaDesc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(metaDesc).toBeTruthy();

    // Verify Mark Complete updates XP counter in Navbar
    const completeBtn = page.getByRole('button', { name: /Mark Complete/i }).first();
    await completeBtn.click();
    await expect(page.getByText(/25 XP/)).toBeVisible();

    // Answer Q1 (Order Steps) and verify feedback appears
    const checkOrderBtn = page.getByRole('button', { name: 'Check Order' }).first();
    await checkOrderBtn.scrollIntoViewIfNeeded();
    await checkOrderBtn.click();
    await expect(page.locator('#knowledge-check').getByText(/Correct:|Not quite:/)).toBeVisible();
  });

  test('3. Interactive Architecture Lab diagram responds to step controls and node inspection', async ({ page }) => {
    await stubExternalFonts(page);
    await page.goto('/architecture?diagram=docker-architecture', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: /Interactive Docker Architecture Explorer/i })).toBeVisible();
    await expect(page.locator('.react-flow__node').first()).toBeVisible();

    const stepForward = page.getByRole('button', { name: /Step forward/i });
    if (await stepForward.isVisible()) {
      await stepForward.click();
    }
    await expect(page.getByText(/Click node to inspect/i)).toBeVisible();
  });

  test('4. Dockerfile Builder switches stacks and renders Bad vs Good comparison', async ({ page }) => {
    await stubExternalFonts(page);
    await page.goto('/tools/dockerfile-builder', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: /Dockerfile, \.dockerignore & Compose Builder/i })).toBeVisible();

    await page.locator('#builder-lang').selectOption('python');
    await expect(page.locator('#builder-fw')).toHaveValue('fastapi');
    await expect(page.getByText(/COPY requirements\.txt/).first()).toBeVisible();

    await page.getByRole('button', { name: /Compare Bad vs Good/i }).click();
    await expect(page.getByText(/Naive \(“Bad”\) Single-Stage Dockerfile/i)).toBeVisible();
    await expect(page.getByText(/Optimized \(“Good”\) Production Dockerfile/i)).toBeVisible();
  });

  test('5. Simulated Docker Terminal executes commands and updates Live Engine Topology', async ({ page }) => {
    await stubExternalFonts(page);
    await page.goto('/tools/terminal', { waitUntil: 'domcontentloaded' });

    await expect(page.getByText('Simulated Environment:')).toBeVisible();

    const input = page.getByLabel('Simulated Docker command input');
    await input.fill('docker run -d --name smoke-api -p 3000:3000 node:20-alpine');
    await page.getByRole('button', { name: 'Run', exact: true }).click();

    await expect(page.getByText('1 running')).toBeVisible();
    await expect(page.getByText('smoke-api').first()).toBeVisible();

    await input.fill('docker ps');
    await page.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(page.getByText(/CONTAINER ID/)).toBeVisible();
  });
});
