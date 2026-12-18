const rawEnvUrl =
  (typeof import.meta !== 'undefined'
    ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_PUBLIC_SITE_URL
    : undefined) ?? '';

export const SITE_CONFIG = {
  name: 'DockerLearn',
  tagline: 'Understand Docker Visually. Master It Practically.',
  publicUrl: rawEnvUrl.trim().replace(/\/+$/, ''),
  githubOwner: 'balakumaranbala2112',
  githubRepo: 'dockerlearn',
  defaultBranch: 'main',
} as const;

export function isGitHubConfigured(): boolean {
  return (
    SITE_CONFIG.githubOwner.trim().length > 0 &&
    SITE_CONFIG.githubRepo.trim().length > 0 &&
    !SITE_CONFIG.githubOwner.includes('<') &&
    !SITE_CONFIG.githubRepo.includes('<')
  );
}

export function getGitHubRepoUrl(): string {
  return `https://github.com/${SITE_CONFIG.githubOwner}/${SITE_CONFIG.githubRepo}`;
}

/**
 * Returns the configured public site URL from VITE_PUBLIC_SITE_URL,
 * falling back cleanly to the current browser origin or GitHub repository URL.
 */
export function getPublicSiteUrl(): string {
  if (SITE_CONFIG.publicUrl) {
    return SITE_CONFIG.publicUrl;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return getGitHubRepoUrl();
}

export function getGitHubIssueUrl(params: {
  title: string;
  labels?: string;
  body?: string;
}): string {
  const qs = new URLSearchParams({
    title: params.title,
    ...(params.labels ? { labels: params.labels } : {}),
    ...(params.body ? { body: params.body } : {}),
  });
  return `${getGitHubRepoUrl()}/issues/new?${qs.toString()}`;
}

export function getGitHubRequestChangesUrl(lessonTitle: string, lessonUrl: string): string {
  return getGitHubIssueUrl({
    title: `Docs feedback: ${lessonTitle}`,
    labels: 'content',
    body: `**Lesson:** ${lessonTitle}\n**URL:** ${lessonUrl}\n\n**What needs clarification or correction?**\n`,
  });
}

/** @deprecated Kept as alias only; prefer structured issue feedback links in UI. */
export function getGitHubEditLessonUrl(chapterFolder: string, fileName: string): string {
  return `${getGitHubRepoUrl()}/blob/${SITE_CONFIG.defaultBranch}/src/content/${chapterFolder}/${fileName}`;
}
