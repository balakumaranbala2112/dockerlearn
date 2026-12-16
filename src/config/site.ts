export const SITE_CONFIG = {
  name: 'DockerLearn',
  tagline: 'Understand Docker Visually. Master It Practically.',
  /** Replace <OWNER> with your GitHub username or organization (e.g. 'balakumaranbala2112') */
  githubOwner: 'balakumaranbala2112',
  /** Replace <REPO> with your GitHub repository name (e.g. 'dockerlearn') */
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

export function getGitHubEditLessonUrl(chapterFolder: string, fileName: string): string {
  return `${getGitHubRepoUrl()}/edit/${SITE_CONFIG.defaultBranch}/src/content/${chapterFolder}/${fileName}`;
}

export function getGitHubRequestChangesUrl(lessonTitle: string, lessonUrl: string): string {
  const params = new URLSearchParams({
    title: `Docs feedback: ${lessonTitle}`,
    labels: 'content',
    body: `**Lesson:** ${lessonTitle}\n**URL:** ${lessonUrl}\n\n**What needs clarification or correction?**\n`,
  });
  return `${getGitHubRepoUrl()}/issues/new?${params.toString()}`;
}
