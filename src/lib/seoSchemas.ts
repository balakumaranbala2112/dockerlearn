import { getPublicSiteUrl, SITE_CONFIG } from '@/config/site';

export function buildOrganizationAndWebsiteJsonLd(origin = getPublicSiteUrl()) {
  const base = origin.replace(/\/+$/, '');
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      url: base,
      sameAs: [`https://github.com/${SITE_CONFIG.githubOwner}/${SITE_CONFIG.githubRepo}`],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_CONFIG.name,
      url: base,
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
        name: SITE_CONFIG.name,
        sameAs: base,
      },
      isAccessibleForFree: true,
    },
  ];
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  origin = getPublicSiteUrl(),
) {
  const base = origin.replace(/\/+$/, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${base}${item.path.startsWith('/') ? item.path : `/${item.path}`}`,
    })),
  };
}

export function buildLessonJsonLd(params: {
  title: string;
  description: string;
  path: string;
  chapterTitle: string;
  chapterPath: string;
  difficulty?: string;
  origin?: string;
}) {
  const base = (params.origin ?? getPublicSiteUrl()).replace(/\/+$/, '');
  const canonical = `${base}${params.path.startsWith('/') ? params.path : `/${params.path}`}`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: params.title,
      description: params.description,
      url: canonical,
      learningResourceType: 'Interactive Documentation Lesson',
      educationalLevel: params.difficulty ?? 'Beginner',
      isAccessibleForFree: true,
      isPartOf: {
        '@type': 'Course',
        name: 'DockerLearn Visual Docker Curriculum',
        url: base,
      },
      provider: {
        '@type': 'Organization',
        name: SITE_CONFIG.name,
        url: base,
      },
    },
    buildBreadcrumbJsonLd(
      [
        { name: 'Home', path: '/' },
        { name: 'Docs', path: '/docs' },
        { name: params.chapterTitle, path: params.chapterPath },
        { name: params.title, path: params.path },
      ],
      base,
    ),
  ];
}

export function buildPageResourceJsonLd(params: {
  name: string;
  description: string;
  path: string;
  resourceType?: string;
  origin?: string;
}) {
  const base = (params.origin ?? getPublicSiteUrl()).replace(/\/+$/, '');
  const canonical = `${base}${params.path.startsWith('/') ? params.path : `/${params.path}`}`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: params.name,
      description: params.description,
      url: canonical,
      learningResourceType: params.resourceType ?? 'Interactive Reference',
      isAccessibleForFree: true,
      provider: {
        '@type': 'Organization',
        name: SITE_CONFIG.name,
        url: base,
      },
    },
    buildBreadcrumbJsonLd(
      [
        { name: 'Home', path: '/' },
        { name: params.name, path: params.path },
      ],
      base,
    ),
  ];
}
