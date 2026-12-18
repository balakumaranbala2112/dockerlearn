import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import type { AchievementBadge } from '@/data/quizzes/badges';
import { cn } from '@/lib/utils';

interface AchievementBadgeGridProps {
  badges: AchievementBadge[];
  requireVerification?: boolean;
}

function renderEmblemGlyph(badgeId: string, color: string) {
  switch (badgeId) {
    case 'first-steps':
      return (
        <path
          d="M24 14v20M16 24l8-8 8 8"
          stroke={color}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'image-explorer':
      return (
        <g stroke={color} strokeWidth={2} strokeLinejoin="round" fill="none">
          <path d="M24 13l10 5-10 5-10-5 10-5z" />
          <path d="M14 24l10 5 10-5" />
          <path d="M14 29.5l10 5 10-5" />
        </g>
      );
    case 'container-master':
      return (
        <g stroke={color} strokeWidth={2} strokeLinejoin="round" fill="none">
          <path d="M24 13l10 5.5v11L24 35l-10-5.5v-11L24 13z" />
          <path d="M14 18.5L24 24l10-5.5M24 24v11" />
        </g>
      );
    case 'network-navigator':
      return (
        <g stroke={color} strokeWidth={2} fill="none">
          <circle cx="17" cy="20" r="3" />
          <circle cx="31" cy="20" r="3" />
          <circle cx="24" cy="31" r="3" />
          <path d="M19.5 21.8L22.2 28.5M28.5 21.8L25.8 28.5M20 20h8" strokeLinecap="round" />
        </g>
      );
    case 'storage-specialist':
      return (
        <g stroke={color} strokeWidth={2} fill="none">
          <ellipse cx="24" cy="17.5" rx="9" ry="3.5" />
          <path d="M15 17.5v13c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5v-13" />
          <path d="M15 24c0 1.9 4 3.5 9 3.5s9-1.6 9-3.5" />
        </g>
      );
    case 'compose-builder':
      return (
        <g stroke={color} strokeWidth={2} strokeLinejoin="round" fill="none">
          <rect x="14" y="15" width="8" height="8" rx="1.5" />
          <rect x="26" y="15" width="8" height="8" rx="1.5" />
          <rect x="20" y="26" width="8" height="8" rx="1.5" />
          <path d="M22 19h4M18 23l3 3M30 23l-3 3" strokeLinecap="round" />
        </g>
      );
    case 'troubleshooter':
      return (
        <path
          d="M29.5 16.5a5 5 0 00-6.8 6.8l-6.4 6.4 2.8 2.8 6.4-6.4a5 5 0 006.8-6.8l-2.8 2.8-2.8-2.8 2.8-2.8z"
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'project-builder':
      return (
        <g stroke={color} strokeWidth={2} strokeLinejoin="round" fill="none">
          <rect x="15" y="15" width="18" height="18" rx="3" />
          <path d="M20 22l4 4 6-6" strokeLinecap="round" />
        </g>
      );
    case 'docker-graduate':
      return (
        <g stroke={color} strokeWidth={2} strokeLinejoin="round" fill="none">
          <path d="M14 20l10-5 10 5-10 5-10-5z" />
          <path d="M18 23v6c0 2 2.7 3.5 6 3.5s6-1.5 6-3.5v-6" />
        </g>
      );
    case 'milestone-xp-500':
      return (
        <path
          d="M24 13.5l3.1 6.3 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3 1.2-6.9-5-4.9 6.9-1z"
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
          fill="none"
        />
      );
    default:
      return (
        <g stroke={color} strokeWidth={2} strokeLinejoin="round" fill="none">
          <path d="M24 14l9 4v7c0 5-4 8.2-9 9.5-5-1.3-9-4.5-9-9.5v-7l9-4z" />
          <path d="M20.5 24l2.5 2.5 4.5-5" strokeLinecap="round" />
        </g>
      );
  }
}

function BadgeHexEmblem({ badge, unlocked }: { badge: AchievementBadge; unlocked: boolean }) {
  const isGold = unlocked && badge.tier === 'gold';
  const ringStroke = !unlocked
    ? 'var(--border)'
    : isGold
      ? '#d97706'
      : 'var(--brand)';
  const plateFill = !unlocked
    ? 'var(--surface)'
    : isGold
      ? 'rgba(217, 119, 6, 0.14)'
      : 'rgba(210, 91, 49, 0.12)';
  const glyphColor = !unlocked
    ? 'var(--muted-foreground)'
    : isGold
      ? '#b45309'
      : 'var(--brand)';

  return (
    <svg
      viewBox="0 0 48 48"
      className={cn('h-14 w-14 shrink-0', !unlocked && 'opacity-55 grayscale')}
      aria-hidden="true"
    >
      <polygon
        points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
        fill={plateFill}
        stroke={ringStroke}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {badge.chapterNumber ? (
        <text
          x="24"
          y="29"
          textAnchor="middle"
          fill={glyphColor}
          fontFamily="var(--font-mono)"
          fontSize="14"
          fontWeight="800"
        >
          {badge.chapterNumber}
        </text>
      ) : (
        renderEmblemGlyph(badge.id, glyphColor)
      )}
    </svg>
  );
}

export function AchievementBadgeGrid({
  badges,
  requireVerification = false,
}: AchievementBadgeGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {badges.map((badge) => {
        const unlocked = requireVerification
          ? Boolean(badge.accountVerified)
          : badge.tier !== 'locked';
        const isGold = unlocked && badge.tier === 'gold';

        return (
          <div
            key={badge.id}
            className={cn(
              'flex items-start gap-4 rounded-2xl p-4 sm:p-5 transition-colors',
              unlocked
                ? isGold
                  ? 'bg-amber-500/10 ring-1 ring-amber-500/35'
                  : 'bg-surface-elevated ring-1 ring-brand/30'
                : 'bg-surface/45 opacity-75',
            )}
          >
            <BadgeHexEmblem badge={badge} unlocked={unlocked} />

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-bold text-foreground leading-snug">
                  {badge.title}
                </h3>
                {isGold ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[12.5px] font-semibold text-amber-800 dark:text-amber-300">
                    Gold
                  </span>
                ) : unlocked ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
              </div>

              <p className="text-sm leading-relaxed text-prose">{badge.description}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 font-mono text-[12.5px]">
                <span className="text-muted-foreground">{badge.hint}</span>
                {badge.accountVerified && badge.awardedAt ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-success">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {new Date(badge.awardedAt).toLocaleDateString()}
                  </span>
                ) : unlocked ? (
                  <span className="font-semibold text-brand">Earned</span>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
