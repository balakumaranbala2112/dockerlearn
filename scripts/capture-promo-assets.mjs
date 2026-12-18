import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const OUT_DIR = path.join(process.cwd(), 'output', 'promo');
fs.mkdirSync(OUT_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, retries = 30) {
  for (let i = 0; i < retries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // wait
    }
    await sleep(250);
  }
  throw new Error(`Preview server did not respond on ${url}`);
}

const srv = spawn(
  'node',
  ['node_modules/vite/bin/vite.js', 'preview', '--port', '4174', '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore' },
);

try {
  const BASE = 'http://127.0.0.1:4174';
  await waitForServer(BASE);

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: OUT_DIR,
      size: { width: 1920, height: 1080 },
    },
  });

  const page = await context.newPage();

  // Disable onboarding popup interruption during clean marketing captures
  await page.addInitScript(() => {
    window.localStorage.setItem('dockerlearn_tour_seen', '1');
  });

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await sleep(1200);
  await page.screenshot({ path: path.join(OUT_DIR, '01-home-hero-1080p.png') });

  await page.evaluate(() => window.scrollBy(0, 950));
  await sleep(800);
  await page.screenshot({ path: path.join(OUT_DIR, '02-home-pipeline-1080p.png') });

  await page.goto(`${BASE}/docs/docker-networking/docker-dns-resolution`, { waitUntil: 'networkidle' });
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, '03-docs-lesson-1080p.png') });

  await page.goto(`${BASE}/projects?project=lab-04`, { waitUntil: 'networkidle' });
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, '04-project-networking-1080p.png') });

  await page.goto(`${BASE}/commands`, { waitUntil: 'networkidle' });
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, '05-commands-reference-1080p.png') });

  await page.goto(`${BASE}/guides`, { waitUntil: 'networkidle' });
  await sleep(900);
  await page.screenshot({ path: path.join(OUT_DIR, '06-field-guides-1080p.png') });

  const recordedVideoPath = await page.video()?.path();
  await context.close();
  await browser.close();

  if (recordedVideoPath && fs.existsSync(recordedVideoPath)) {
    const dest = path.join(OUT_DIR, 'walkthrough.webm');
    fs.copyFileSync(recordedVideoPath, dest);
    console.log(`Captured video walkthrough: ${dest}`);
  }
  console.log(`Captured 1920x1080 keyframes in: ${OUT_DIR}`);
} finally {
  srv.kill();
}
