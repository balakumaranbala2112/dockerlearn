import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

const rawOrigin = (
  process.env.VITE_PUBLIC_SITE_URL ||
  'https://dockerlearn.vercel.app'
).trim();

const ORIGIN = rawOrigin.replace(/\/+$/, '');

function escapeHtmlAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function injectRouteHead(baseHtml, routeMeta) {
  // Construct the canonical URL without trailing whitespace.
  const url = `${ORIGIN}${routeMeta.path === '/' ? '/' : routeMeta.path}`;

  const titleSafe = escapeHtmlAttr(routeMeta.title);
  const descSafe = escapeHtmlAttr(routeMeta.description);
  const urlSafe = escapeHtmlAttr(url);
  const ogType = escapeHtmlAttr(routeMeta.ogType || 'website');

  // Update the page title.
  let html = baseHtml.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${titleSafe}</title>`
  );

  // Update the meta description.
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${descSafe}" />`
  );

  // Update Open Graph type.
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${ogType}" />`
  );

  // Update Open Graph image.
  html = html.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(
      `${ORIGIN}/og-cover.svg`
    )}" />`
  );

  // Update Open Graph title.
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${titleSafe}" />`
  );

  // Update Open Graph description.
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${descSafe}" />`
  );

  // Update Twitter title.
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${titleSafe}" />`
  );

  // Update Twitter description.
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${descSafe}" />`
  );

  // Generate JSON-LD structured data when available.
  const jsonLdScript = routeMeta.jsonLd
    ? `\n    <script id="dockerlearn-jsonld" type="application/ld+json">${JSON.stringify(
      routeMeta.jsonLd
    )}</script>`
    : '';

  // Generate canonical URL and Open Graph URL.
  const extraHead = `
    <link rel="canonical" href="${urlSafe}" />
    <meta property="og:url" content="${urlSafe}" />${jsonLdScript}
  `;

  // Insert metadata immediately before the closing head tag.
  if (/<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `${extraHead}\n  </head>`);
  } else {
    throw new Error(
      `Missing closing </head> tag for route: ${routeMeta.path}`
    );
  }

  return html;
}

async function main() {
  if (!fs.existsSync(INDEX_HTML_PATH)) {
    throw new Error(`Missing build output at ${INDEX_HTML_PATH}`);
  }

  const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

  const vite = await createServer({
    root: ROOT,
    logLevel: 'silent',
    server: {
      middlewareMode: true,
    },
    appType: 'custom',
  });

  let chapters;
  let guidedProjects;
  let fieldGuides;

  try {
    const mod = await vite.ssrLoadModule(
      '/src/data/curriculum/chapters.ts'
    );

    chapters = mod.CHAPTERS;

    const projMod = await vite.ssrLoadModule(
      '/src/data/projects/index.ts'
    );

    guidedProjects = projMod.GUIDED_PROJECTS;

    const guideMod = await vite.ssrLoadModule(
      '/src/data/guides/fieldGuides.ts'
    );

    fieldGuides = guideMod.FIELD_GUIDES;
  } finally {
    await vite.close();
  }

  const totalLessons = chapters.reduce(
    (acc, chapter) => acc + chapter.lessons.length,
    0
  );

  if (chapters.length !== 9 || totalLessons !== 74) {
    throw new Error(
      `Expected 9 chapters and 74 lessons when generating SEO routes; found ${chapters.length} chapters / ${totalLessons} lessons.`
    );
  }

  // ==========================================
  // PUBLIC ROUTES
  // ==========================================

  const publicRoutes = [
    {
      path: '/',
      priority: '1.0',
      changefreq: 'weekly',
      title: 'DockerLearn: Understand Docker. Visually.',
      description:
        'Learn Docker from fundamentals to production through interactive 2D architecture diagrams, 74 visual lessons, 8 guided projects, and 138 CLI commands.',
      ogType: 'website',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'DockerLearn',
          url: ORIGIN,
          sameAs: [
            'https://github.com/balakumaranbala2112/dockerlearn',
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'DockerLearn',
          url: ORIGIN,
          description:
            'A visual Docker learning platform covering containers, images, networking, storage, Compose, security, and production deployments.',
        },
        {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: 'DockerLearn Visual Docker Curriculum',
          description:
            'Interactive 9-chapter, 74-lesson Docker learning curriculum from container fundamentals to production deployment.',
          provider: {
            '@type': 'Organization',
            name: 'DockerLearn',
            sameAs: ORIGIN,
          },
          isAccessibleForFree: true,
        },
      ],
    },
    {
      path: '/docs',
      priority: '0.9',
      changefreq: 'weekly',
      title: 'Docker Documentation Curriculum | DockerLearn',
      description:
        'Structured 9-chapter, 74-lesson visual Docker documentation curriculum.',
    },
    {
      path: '/guides',
      priority: '0.9',
      changefreq: 'weekly',
      title: 'Docker Setup & Field Guides | DockerLearn',
      description:
        'Install Docker on Windows WSL2, macOS, Ubuntu, Debian, Fedora, and RHEL, plus troubleshooting playbooks, Buildx, and security hardening.',
    },
    {
      path: '/projects',
      priority: '0.9',
      changefreq: 'weekly',
      title: 'Guided Docker Projects | DockerLearn',
      description:
        'Build real Nginx, Node.js, React, MongoDB, MERN, Docker Compose, multi-stage, and EC2 production architectures step by step.',
    },
    {
      path: '/commands',
      priority: '0.9',
      changefreq: 'weekly',
      title: 'Docker Command Reference | DockerLearn',
      description:
        'Browse 138 Docker and Docker Compose commands with flag explanations, examples, expected outputs, and PDF/Markdown cheat sheet export.',
    },
    {
      path: '/architecture',
      priority: '0.9',
      changefreq: 'weekly',
      title: 'Visual Architecture Lab | DockerLearn',
      description:
        'Explore 16 interactive 2D Docker architecture diagrams covering Engine internals, OverlayFS layers, networking, volumes, Compose, and CI/CD.',
    },
    {
      path: '/tools',
      priority: '0.8',
      changefreq: 'weekly',
      title: 'Docker Playground | DockerLearn',
      description:
        'Interactive Docker learning tools: Build & Run Visualizer, Dockerfile Builder, Simulated Terminal, Layer Cache Simulator, and Visual Builders.',
    },
    {
      path: '/tools/visualizer',
      priority: '0.8',
      changefreq: 'weekly',
      title: 'Build & Run Visualizer | DockerLearn',
      description:
        'Visualize docker build layer caching, container copy-on-write filesystems, bridge networking, volumes, Compose, and registries.',
    },
    {
      path: '/tools/dockerfile-builder',
      priority: '0.8',
      changefreq: 'monthly',
      title: 'Dockerfile Builder | DockerLearn',
      description:
        'Generate production multi-stage Dockerfiles, .dockerignore, and compose.yaml files.',
    },
    {
      path: '/tools/terminal',
      priority: '0.8',
      changefreq: 'monthly',
      title: 'Simulated Docker Terminal | DockerLearn',
      description:
        'Practice safe in-browser Docker CLI commands with synchronized container topology.',
    },
    {
      path: '/tools/cache-simulator',
      priority: '0.7',
      changefreq: 'monthly',
      title: 'Layer Cache Simulator | DockerLearn',
      description:
        'Reorder Dockerfile instructions to test BuildKit layer cache hits and misses.',
    },
    {
      path: '/tools/builders',
      priority: '0.7',
      changefreq: 'monthly',
      title: 'Visual Command & Compose Builders | DockerLearn',
      description:
        'Construct docker run and Compose commands interactively with live flag explanations.',
    },
    {
      path: '/challenges',
      priority: '0.8',
      changefreq: 'monthly',
      title: 'Break-It / Fix-It Challenges | DockerLearn',
      description:
        'Diagnose and repair broken Dockerfiles, Compose configurations, port mappings, and healthchecks.',
    },
    {
      path: '/glossary',
      priority: '0.7',
      changefreq: 'monthly',
      title: 'Docker Glossary | DockerLearn',
      description:
        'Plain-English definitions for containers, images, OverlayFS, namespaces, cgroups, and volumes.',
    },
    {
      path: '/cheatsheet',
      priority: '0.8',
      changefreq: 'monthly',
      title: 'Printable Docker Cheat Sheet | DockerLearn',
      description:
        'Customizable two-column PDF and Markdown Docker cheat sheet.',
    },
  ];

  // ==========================================
  // DOCKER LESSON ROUTES
  // ==========================================

  for (const chapter of chapters) {
    for (const lesson of chapter.lessons) {
      const lessonPath = `/docs/${chapter.slug}/${lesson.slug}`;

      publicRoutes.push({
        path: lessonPath,
        priority: '0.8',
        changefreq: 'monthly',
        title: `${lesson.title} (Chapter ${chapter.number}) | DockerLearn`,
        description: `${lesson.summary} Learn ${lesson.title} with interactive architecture diagrams and hands-on examples.`,
        ogType: 'article',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'LearningResource',
            name: lesson.title,
            description: lesson.summary,
            url: `${ORIGIN}${lessonPath}`,
            learningResourceType:
              'Interactive Documentation Lesson',
            educationalLevel: chapter.level,
            isAccessibleForFree: true,
            isPartOf: {
              '@type': 'Course',
              name: 'DockerLearn Visual Docker Curriculum',
              url: ORIGIN,
            },
            provider: {
              '@type': 'Organization',
              name: 'DockerLearn',
              url: ORIGIN,
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: `${ORIGIN}/`,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Docs',
                item: `${ORIGIN}/docs`,
              },
              {
                '@type': 'ListItem',
                position: 3,
                name: `Chapter ${chapter.number}: ${chapter.shortTitle}`,
                item: `${ORIGIN}/docs/${chapter.slug}/${chapter.lessons[0]?.slug || lesson.slug}`,
              },
              {
                '@type': 'ListItem',
                position: 4,
                name: lesson.title,
                item: `${ORIGIN}${lessonPath}`,
              },
            ],
          },
        ],
      });
    }
  }

  // ==========================================
  // GUIDED PROJECT ROUTES
  // ==========================================

  for (const project of guidedProjects) {
    publicRoutes.push({
      path: `/projects/${project.slug}`,
      priority: '0.8',
      changefreq: 'weekly',
      title: `${project.title} | Guided Docker Projects | DockerLearn`,
      description: project.summary,
      ogType: 'article',
    });
  }

  // ==========================================
  // FIELD GUIDE ROUTES
  // ==========================================

  for (const guide of fieldGuides) {
    publicRoutes.push({
      path: `/guides/${guide.id}`,
      priority: '0.8',
      changefreq: 'monthly',
      title: `${guide.title} | DockerLearn Guides`,
      description: guide.summary,
      ogType: 'article',
    });
  }

  // ==========================================
  // GENERATE STATIC HTML
  // ==========================================

  for (const route of publicRoutes) {
    const html = injectRouteHead(baseHtml, route);

    if (route.path === '/') {
      fs.writeFileSync(INDEX_HTML_PATH, html, 'utf8');
    } else {
      const targetDir = path.join(
        DIST_DIR,
        route.path.replace(/^\/+/, '')
      );

      fs.mkdirSync(targetDir, {
        recursive: true,
      });

      fs.writeFileSync(
        path.join(targetDir, 'index.html'),
        html,
        'utf8'
      );
    }
  }

  // ==========================================
  // GENERATE SITEMAP.XML
  // ==========================================

  const today = new Date().toISOString().slice(0, 10);

  const urlEntries = publicRoutes
    .map(
      (route) =>
        `  <url>\n    <loc>${escapeXml(
          `${ORIGIN}${route.path}`
        )}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${route.priority}</priority>\n  </url>`
    )
    .join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`;

  fs.writeFileSync(
    path.join(DIST_DIR, 'sitemap.xml'),
    sitemapXml,
    'utf8'
  );

  // ==========================================
  // GENERATE ROBOTS.TXT
  // ==========================================

  const robotsTxt = `User-agent: *\nAllow: /\nDisallow: /login\nDisallow: /register\nDisallow: /forgot-password\nDisallow: /reset-password\nDisallow: /profile\nDisallow: /progress\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;

  fs.writeFileSync(
    path.join(DIST_DIR, 'robots.txt'),
    robotsTxt,
    'utf8'
  );

  console.log(
    `[postbuild-seo] Generated sitemap.xml (${publicRoutes.length} routes), robots.txt, and static HTML metadata for ${chapters.length} chapters / ${totalLessons} lessons.`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});