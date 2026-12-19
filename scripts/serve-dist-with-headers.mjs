import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const VERCEL_CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
const PORT = Number(process.env.PORT || 4178);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

const globalHeaders = {};
for (const h of VERCEL_CONFIG.headers?.[0]?.headers ?? []) {
  globalHeaders[h.key] = h.value;
}

function getCacheControl(urlPath) {
  if (urlPath.startsWith('/assets/')) return 'public, max-age=31536000, immutable';
  if (urlPath === '/index.html' || urlPath === '/sitemap.xml' || urlPath === '/robots.txt' || !path.extname(urlPath)) {
    return 'no-cache';
  }
  return 'public, max-age=3600';
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const reqPath = decodeURIComponent(urlObj.pathname);
  const safeRel = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
  const candidateFile = path.join(DIST_DIR, safeRel);
  const isAssetOrFile = reqPath.startsWith('/assets/') || Boolean(path.extname(reqPath));

  let fileToServe = null;
  let statusCode = 200;

  if (fs.existsSync(candidateFile) && fs.statSync(candidateFile).isFile()) {
    fileToServe = candidateFile;
  } else if (fs.existsSync(candidateFile) && fs.statSync(candidateFile).isDirectory()) {
    const dirIndex = path.join(candidateFile, 'index.html');
    if (fs.existsSync(dirIndex)) {
      fileToServe = dirIndex;
    }
  }

  if (!fileToServe) {
    if (isAssetOrFile) {
      res.writeHead(404, { ...globalHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    fileToServe = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(fileToServe);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(statusCode, {
    ...globalHeaders,
    'Cache-Control': getCacheControl(reqPath),
    'Content-Type': contentType,
  });
  fs.createReadStream(fileToServe).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[header-server] Serving dist/ with vercel.json security headers at http://127.0.0.1:${PORT}`);
});
