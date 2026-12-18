import { Link } from 'react-router-dom';
import { ArrowUp, Compass, ExternalLink, Star } from 'lucide-react';
import { CHAPTERS, TOTAL_LESSONS } from '@/data/curriculum/chapters';
import { ScrollReveal } from '@/components/motion/MotionPrimitives';
import { triggerWebsiteTour } from '@/components/onboarding/WelcomePopup';
import {
  SITE_CONFIG,
  getGitHubIssueUrl,
  getGitHubRepoUrl,
  getPublicSiteUrl,
  isGitHubConfigured,
} from '@/config/site';

export function Footer() {
  const repoUrl = getGitHubRepoUrl();
  const githubConfigured = isGitHubConfigured();
  const publicUrl = getPublicSiteUrl();
  const currentYear = new Date().getFullYear();

  const reportBugUrl = getGitHubIssueUrl({
    title: 'Bug report: ',
    labels: 'bug',
    body: '**Page URL:**\n\n**What happened:**\n\n**Expected behavior:**\n',
  });
  const suggestImprovementUrl = `${repoUrl}/issues/new/choose`;
  const contributeUrl = `${repoUrl}/blob/${SITE_CONFIG.defaultBranch}/CONTRIBUTING.md`;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-24 bg-surface/45 lg:mt-32 print:hidden">
      <ScrollReveal className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* 1. Brand Section */}
          <div className="space-y-4 md:col-span-5">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              <svg
                viewBox="0 0 28 24"
                fill="none"
                aria-hidden="true"
                className="h-6 w-7 shrink-0 text-brand"
              >
                <rect x="2" y="13" width="11" height="8" rx="1.5" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.6" />
                <rect x="15" y="13" width="11" height="8" rx="1.5" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.6" />
                <rect x="8.5" y="3" width="11" height="8" rx="1.5" fill="currentColor" opacity="0.88" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <span className="font-display text-lg font-bold tracking-tight">
                {SITE_CONFIG.name}
              </span>
            </Link>

            <p className="max-w-md text-sm leading-relaxed text-prose">
              {SITE_CONFIG.tagline} Visual lessons, interactive 2D architecture diagrams,
              multi-stage projects, and CLI tools for learning Docker from first principles.
            </p>

            <p className="font-mono text-xs text-muted-foreground">
              Open-source MIT curriculum · {CHAPTERS.length} chapters · {TOTAL_LESSONS} lessons · No account required
            </p>
          </div>

          {/* 2. Learning Section */}
          <div className="space-y-3.5 md:col-span-3 md:col-start-7">
            <h4 className="font-display text-sm font-semibold text-foreground">
              Learning
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/docs" className="hover:text-foreground transition-colors">
                  Chapters &amp; Lessons
                </Link>
              </li>
              <li>
                <Link to="/guides" className="hover:text-foreground transition-colors">
                  Guides
                </Link>
              </li>
              <li>
                <Link to="/projects" className="hover:text-foreground transition-colors">
                  Projects
                </Link>
              </li>
              <li>
                <Link to="/commands" className="hover:text-foreground transition-colors">
                  Commands
                </Link>
              </li>
              <li>
                <Link to="/challenges" className="hover:text-foreground transition-colors">
                  Challenges
                </Link>
              </li>
              <li>
                <Link to="/tools" className="hover:text-foreground transition-colors">
                  Playground
                </Link>
              </li>
              <li>
                <Link to="/architecture" className="hover:text-foreground transition-colors">
                  Architecture Lab
                </Link>
              </li>
            </ul>
          </div>

          {/* 3. Community Section */}
          <div className="space-y-3.5 md:col-span-3">
            <h4 className="font-display text-sm font-semibold text-foreground">
              Community
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a
                  href={githubConfigured ? repoUrl : '#github-config'}
                  target={githubConfigured ? '_blank' : undefined}
                  rel={githubConfigured ? 'noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 text-brand font-medium hover:underline"
                >
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>GitHub repository</span>
                </a>
              </li>
              <li>
                <a
                  href={githubConfigured ? reportBugUrl : '#github-config'}
                  target={githubConfigured ? '_blank' : undefined}
                  rel={githubConfigured ? 'noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                >
                  <span>Report an issue</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={githubConfigured ? suggestImprovementUrl : '#github-config'}
                  target={githubConfigured ? '_blank' : undefined}
                  rel={githubConfigured ? 'noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                >
                  <span>Suggest an improvement</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={githubConfigured ? contributeUrl : '#github-config'}
                  target={githubConfigured ? '_blank' : undefined}
                  rel={githubConfigured ? 'noreferrer' : undefined}
                  className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                >
                  <span>Contribute</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link to="/cheatsheet" data-tour-id="tour-cheatsheet" className="hover:text-foreground transition-colors">
                  Cheat Sheets
                </Link>
              </li>
              <li>
                <Link to="/glossary" className="hover:text-foreground transition-colors">
                  Glossary
                </Link>
              </li>
              <li>
                <Link to="/profile" data-tour-id="tour-profile" className="hover:text-foreground transition-colors">
                  Profile &amp; Sync
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={triggerWebsiteTour}
                  className="inline-flex items-center gap-1.5 text-brand hover:underline cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay website tour</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* 4. Bottom Legal, URL & Back-to-top */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>MIT License · &copy; {currentYear} {SITE_CONFIG.name}</span>
            <a
              href={publicUrl}
              className="font-mono hover:text-foreground transition-colors"
            >
              {publicUrl.replace(/^https?:\/\//, '')}
            </a>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-background px-4 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to top</span>
          </button>
        </div>
      </ScrollReveal>
    </footer>
  );
}
