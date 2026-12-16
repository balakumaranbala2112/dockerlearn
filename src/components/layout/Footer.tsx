import { Link } from 'react-router-dom';
import { CHAPTERS, TOTAL_LESSONS, getLessonUrl } from '@/data/curriculum/chapters';

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface/60 print:hidden">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-base font-bold tracking-tight text-foreground">
                DockerLearn
              </span>
              <span className="rounded border border-border bg-background px-2 py-0.5 font-mono text-xs text-muted-foreground">
                {CHAPTERS.length} Chapters · {TOTAL_LESSONS} Topics
              </span>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-prose">
              Understand Docker Visually. Master It Practically. A structured engineering curriculum
              explaining container internals, networking, storage, security, and production systems.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/docs" className="hover:text-foreground transition-colors">
                  Documentation
                </Link>
              </li>
              <li>
                <Link to="/architecture" className="hover:text-foreground transition-colors">
                  Visual Architecture Lab
                </Link>
              </li>
              <li>
                <Link to="/tools" className="hover:text-foreground transition-colors">
                  Interactive Tools
                </Link>
              </li>
              <li>
                <Link to="/challenges" className="hover:text-foreground transition-colors">
                  Fix-It Challenges
                </Link>
              </li>
              <li>
                <Link to="/glossary" className="hover:text-foreground transition-colors">
                  Glossary
                </Link>
              </li>
              <li>
                <Link to="/cheatsheet" className="hover:text-foreground transition-colors">
                  Printable Cheat Sheet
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
                <Link to="/progress" className="hover:text-foreground transition-colors">
                  Learning Progress
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Core Tracks
            </h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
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
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>DockerLearn Educational Documentation Platform · Local-first progress storage</p>
          <p className="font-mono">Built with React, TypeScript, Tailwind &amp; React Flow</p>
        </div>
      </div>
    </footer>
  );
}
