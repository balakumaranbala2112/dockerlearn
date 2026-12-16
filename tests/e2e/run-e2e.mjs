import { spawn } from 'node:child_process';

const srv = spawn(
  'node',
  ['node_modules/vite/bin/vite.js', 'preview', '--port', '4173', '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore' }
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, retries = 30) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // wait
    }
    await sleep(250);
  }
  throw new Error('Vite preview server did not start on :4173');
}

try {
  await waitForServer('http://127.0.0.1:4173/');
  const pw = spawn(
    'node',
    ['node_modules/@playwright/test/cli.js', 'test', '--config=playwright.config.ts'],
    {
      stdio: 'inherit',
      env: { ...process.env, PW_EXTERNAL_SERVER: '1' },
    }
  );
  const code = await new Promise((resolve) => pw.on('exit', resolve));
  process.exitCode = code ?? 1;
} finally {
  srv.kill();
}
