import { Link } from 'react-router-dom';
import { ExternalLink, Star } from 'lucide-react';
import { CHAPTERS, TOTAL_LESSONS, getLessonUrl } from '@/data/curriculum/chapters';
import { SITE_CONFIG, getGitHubRepoUrl, isGitHubConfigured } from '@/config/site';

export function Footer() {
  const repoUrl = getGitHubRepoUrl();
  const githubConfigured = isGitHubConfigured();
  const feedbackUrl = `${repoUrl}/issues/new/choose`;

  return (
    <footer className="mt-24 lg:mt-32 print:hidden">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-lg font-bold tracking-tight text-foreground">
                {SITE_CONFIG.name}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                {CHAPTERS.length} Chapters, {TOTAL_LESSONS} Lessons
              </span>
            </div>

            <p className="max-w-md text-sm leading-relaxed text-prose">
              {SITE_CONFIG.tagline} A visual curriculum explaining how containers, layered images,
              bridge DNS, storage mounts, Compose, and production hosts really work.
            </p>

            <p className="text-xs text-muted-foreground">
              Free and open without an account. Progress stays saved in your browser.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-sm font-medium">
              <a
                href={githubConfigured ? repoUrl : '#github-config'}
                target={githubConfigured ? '_blank' : undefined}
                rel={githubConfigured ? 'noreferrer' : undefined}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-brand hover:underline"
              >
                <Star className="h-4 w-4" />
                <span>Star on GitHub</span>
              </a>
              <a
                href={githubConfigured ? feedbackUrl : '#github-config'}
                target={githubConfigured ? '_blank' : undefined}
                rel={githubConfigured ? 'noreferrer' : undefined}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-foreground hover:text-brand hover:underline"
              >
                <span>Suggest an improvement</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="space-y-4 md:col-span-3 md:col-start-7">
            <h4 className="font-display text-sm font-semibold text-foreground">
              Curriculum
            </h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link
                  to={getLessonUrl(CHAPTERS[0].slug, CHAPTERS[0].lessons[0].slug)}
                  className="hover:text-foreground transition-colors"
                >
                  01. Why Docker Exists
                </Link>
              </li>
              <li>
                <Link
                  to={getLessonUrl(CHAPTERS[1].slug, CHAPTERS[1].lessons[0].slug)}
                  className="hover:text-foreground transition-colors"
                >
                  02. Docker Fundamentals
                </Link>
              </li>
              <li>
                <Link
                  to={getLessonUrl(CHAPTERS[2].slug, CHAPTERS[2].lessons[0].slug)}
                  className="hover:text-foreground transition-colors"
                >
                  03. Docker Images
                </Link>
              </li>
              <li>
                <Link
                  to={getLessonUrl(CHAPTERS[4].slug, CHAPTERS[4].lessons[0].slug)}
                  className="hover:text-foreground transition-colors"
                >
                  05. Docker Networking
                </Link>
              </li>
              <li>
                <Link
                  to={getLessonUrl(CHAPTERS[8].slug, CHAPTERS[8].lessons[0].slug)}
                  className="hover:text-foreground transition-colors"
                >
                  09. Production Docker
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4 md:col-span-3">
            <h4 className="font-display text-sm font-semibold text-foreground">
              Workspace &amp; Tools
            </h4>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link to="/architecture" className="hover:text-foreground transition-colors">
                  Visual Architecture Lab
                </Link>
              </li>
              <li>
                <Link to="/tools" className="hover:text-foreground transition-colors">
                  Playground
                </Link>
              </li>
              <li>
                <Link to="/commands" className="hover:text-foreground transition-colors">
                  Command Reference
                </Link>
              </li>
              <li>
                <Link to="/projects" className="hover:text-foreground transition-colors">
                  Practical Projects
                </Link>
              </li>
              <li>
                <Link to="/challenges" className="hover:text-foreground transition-colors">
                  Fix-It Challenges
                </Link>
              </li>
              <li>
                <Link to="/guides" className="hover:text-foreground transition-colors">
                  Field Guides
                </Link>
              </li>
              <li>
                <Link to="/glossary" className="hover:text-foreground transition-colors">
                  Glossary &amp; Cheat Sheet
                </Link>
              </li>
              <li>
                <Link to="/progress" className="hover:text-foreground transition-colors">
                  My progress
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-foreground transition-colors">
                  Profile &amp; Badges
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-3 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>DockerLearn: open technical documentation built for visual learners.</p>
          <p className="font-mono">
            {githubConfigured
              ? `${SITE_CONFIG.githubOwner}/${SITE_CONFIG.githubRepo}`
              : 'Configure repository in src/config/site.ts'}
          </p>
        </div>
      </div>
    </footer>
  );
}
