import { useCallback, useId, useRef, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import type { AchievementBadge } from '@/data/quizzes/badges';
import { cn } from '@/lib/utils';
import { FloatingPortal } from '@/components/ui/FloatingPortal';

interface AchievementBadgeGridProps {
  badges: AchievementBadge[];
  requireVerification?: boolean;
}

function renderEmblemGlyph(badgeId: string, color: string) {
  switch (badgeId) {
    case 'first-steps':
      return (
        <path
          d="M28 16v24M19 27l9-10 9 10"
          stroke={color}
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'image-explorer':
      return (
        <g stroke={color} strokeWidth={2.2} strokeLinejoin="round" fill="none">
          <path d="M28 14l12 6-12 6-12-6 12-6z" />
          <path d="M16 28l12 6 12-6" />
          <path d="M16 34.5l12 6 12-6" />
        </g>
      );
    case 'container-master':
      return (
        <g stroke={color} strokeWidth={2.2} strokeLinejoin="round" fill="none">
          <path d="M28 14l12 6.5v13L28 40l-12-6.5v-13L28 14z" />
          <path d="M16 20.5L28 27l12-6.5M28 27v13" />
        </g>
      );
    case 'network-navigator':
      return (
        <g stroke={color} strokeWidth={2.2} fill="none">
          <circle cx="19.5" cy="22.5" r="3.4" />
          <circle cx="36.5" cy="22.5" r="3.4" />
          <circle cx="28" cy="36.5" r="3.4" />
          <path d="M22.5 24.5L26 33.5M33.5 24.5L30 33.5M23 22.5h10" strokeLinecap="round" />
        </g>
      );
    case 'storage-specialist':
      return (
        <g stroke={color} strokeWidth={2.2} fill="none">
          <ellipse cx="28" cy="19.5" rx="10.5" ry="4" />
          <path d="M17.5 19.5v16c0 2.2 4.7 4 10.5 4s10.5-1.8 10.5-4v-16" />
          <path d="M17.5 27.5c0 2.2 4.7 4 10.5 4s10.5-1.8 10.5-4" />
        </g>
      );
    case 'compose-builder':
      return (
        <g stroke={color} strokeWidth={2.2} strokeLinejoin="round" fill="none">
          <rect x="16" y="16" width="9.5" height="9.5" rx="2" />
          <rect x="30.5" y="16" width="9.5" height="9.5" rx="2" />
          <rect x="23.25" y="30" width="9.5" height="9.5" rx="2" />
          <path d="M25.5 20.75h5M21 25.5l4 4.5M35 25.5l-4 4.5" strokeLinecap="round" />
        </g>
      );
    case 'troubleshooter':
      return (
        <path
          d="M34.5 18.5a6 6 0 00-8.1 8.1l-7.6 7.6 3.3 3.3 7.6-7.6a6 6 0 008.1-8.1l-3.3 3.3-3.3-3.3 3.3-3.3z"
          stroke={color}
          strokeWidth={2.2}
          strokeLinejoin="round"
          fill="none"
        />
      );
    case 'project-builder':
      return (
        <g stroke={color} strokeWidth={2.2} strokeLinejoin="round" fill="none">
          <rect x="17" y="17" width="22" height="22" rx="4" />
          <path d="M23 27.5l4.2 4.2 7-7.2" strokeLinecap="round" />
        </g>
      );
    case 'docker-graduate':
      return (
        <g stroke={color} strokeWidth={2.2} strokeLinejoin="round" fill="none">
          <path d="M16 23.5L28 17l12 6.5L28 30 16 23.5z" />
          <path d="M21 27v7c0 2.5 3.1 4.2 7 4.2s7-1.7 7-4.2v-7" />
        </g>
      );
    case 'milestone-xp-500':
      return (
        <path
          d="M28 15l3.7 7.6 8.3 1.2-6 5.9 1.4 8.3-7.4-3.9-7.4 3.9 1.4-8.3-6-5.9 8.3-1.2z"
          stroke={color}
          strokeWidth={2.2}
          strokeLinejoin="round"
          fill="none"
        />
      );
    default:
      return (
        <g stroke={color} strokeWidth={2.2} strokeLinejoin="round" fill="none">
          <path d="M28 15.5l10.5 4.8v8.4c0 6-4.7 9.8-10.5 11.4-5.8-1.6-10.5-5.4-10.5-11.4v-8.4L28 15.5z" />
          <path d="M23.5 28l3.2 3.2 5.6-6" strokeLinecap="round" />
        </g>
      );
  }
}

function HexBadgeEmblem({
  badge,
  unlocked,
  active,
}: {
  badge: AchievementBadge;
  unlocked: boolean;
  active: boolean;
}) {
  const isGold = unlocked && badge.tier === 'gold';
  const outerStroke = !unlocked
    ? 'var(--border)'
    : isGold
      ? '#d97706'
      : 'var(--brand)';
  const plateFill = !unlocked
    ? 'var(--surface)'
    : isGold
      ? 'rgba(217, 119, 6, 0.16)'
      : 'rgba(210, 91, 49, 0.13)';
  const glyphColor = !unlocked
    ? 'var(--muted-foreground)'
    : isGold
      ? '#b45309'
      : 'var(--brand)';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg
        viewBox="0 0 56 56"
        className={cn(
          'h-[76px] w-[76px] transition-transform duration-200',
          active && 'scale-105',
          !unlocked && 'opacity-50 grayscale',
        )}
        aria-hidden="true"
      >
        {/* Outer hexagonal badge medallion */}
        <polygon
          points="28,3 50,15.5 50,40.5 28,53 6,40.5 6,15.5"
          fill={plateFill}
          stroke={outerStroke}
          strokeWidth={isGold ? 2.6 : 2}
          strokeLinejoin="round"
        />
        {/* Inner highlight rim when unlocked or gold */}
        {unlocked && (
          <polygon
            points="28,7.5 46,17.8 46,38.2 28,48.5 10,38.2 10,17.8"
            fill="none"
            stroke={isGold ? 'rgba(217, 119, 6, 0.45)' : 'rgba(210, 91, 49, 0.35)'}
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
        )}

        {badge.chapterNumber ? (
          <text
            x="28"
            y="34"
            textAnchor="middle"
            fill={glyphColor}
            fontFamily="var(--font-mono)"
            fontSize="16"
            fontWeight="800"
          >
            {badge.chapterNumber}
          </text>
        ) : (
          renderEmblemGlyph(badge.id, glyphColor)
        )}
      </svg>

      {/* Corner lock / gold / unlocked status indicator */}
      {!unlocked ? (
        <span
          className="absolute -bottom-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-background ring-1 ring-border text-muted-foreground"
          aria-hidden="true"
        >
          <Lock className="h-3 w-3" />
        </span>
      ) : isGold ? (
        <span
          className="absolute -bottom-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-white"
          aria-hidden="true"
        >
          <Sparkles className="h-3 w-3" />
        </span>
      ) : null}
    </div>
  );
}

export function AchievementBadgeGrid({
  badges,
  requireVerification = false,
}: AchievementBadgeGridProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [anchorMap, setAnchorMap] = useState<Record<string, HTMLButtonElement | null>>({});
  const closeTimerRef = useRef<number | null>(null);
  const baseTooltipId = useId();

  const activeBadgeId = pinnedId ?? hoveredId;
  const activeBadge = activeBadgeId ? badges.find((b) => b.id === activeBadgeId) ?? null : null;

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleHoverClose = useCallback(
    (badgeId: string) => {
      clearCloseTimer();
      closeTimerRef.current = window.setTimeout(() => {
        setHoveredId((prev) => (prev === badgeId ? null : prev));
        closeTimerRef.current = null;
      }, 150);
    },
    [clearCloseTimer]
  );

  const closeAll = useCallback(() => {
    clearCloseTimer();
    setHoveredId(null);
    setPinnedId(null);
  }, [clearCloseTimer]);

  const activeUnlocked = activeBadge
    ? requireVerification
      ? Boolean(activeBadge.accountVerified)
      : activeBadge.tier !== 'locked'
    : false;
  const activeIsGold = Boolean(activeBadge && activeUnlocked && activeBadge.tier === 'gold');

  return (
    <>
      <div
        className="flex flex-wrap items-start gap-x-6 gap-y-7 sm:gap-x-8"
        role="list"
        aria-label="DockerLearn achievement emblems"
      >
        {badges.map((badge) => {
          const unlocked = requireVerification
            ? Boolean(badge.accountVerified)
            : badge.tier !== 'locked';
          const isGold = unlocked && badge.tier === 'gold';
          const isOpen = activeBadgeId === badge.id;
          const tooltipId = `${baseTooltipId}-${badge.id}`;

          return (
            <div
              key={badge.id}
              role="listitem"
              className="flex w-24 flex-col items-center text-center"
              onMouseEnter={() => {
                clearCloseTimer();
                setHoveredId(badge.id);
              }}
              onMouseLeave={() => scheduleHoverClose(badge.id)}
            >
              <button
                ref={(el) => {
                  if (anchorMap[badge.id] !== el) {
                    setAnchorMap((prev) => (prev[badge.id] === el ? prev : { ...prev, [badge.id]: el }));
                  }
                }}
                type="button"
                aria-expanded={isOpen}
                aria-describedby={isOpen ? tooltipId : undefined}
                aria-label={`${badge.title} achievement badge (${unlocked ? (isGold ? 'Gold unlocked' : 'Unlocked') : 'Locked'}). ${badge.hint}`}
                onFocus={() => {
                  clearCloseTimer();
                  setHoveredId(badge.id);
                }}
                onBlur={() => setHoveredId((prev) => (prev === badge.id ? null : prev))}
                onClick={() => {
                  clearCloseTimer();
                  setPinnedId((prev) => (prev === badge.id ? null : badge.id));
                }}
                className="group flex flex-col items-center gap-2 rounded-2xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                <HexBadgeEmblem badge={badge} unlocked={unlocked} active={isOpen} />
                <span
                  className={cn(
                    'font-display text-[13px] font-semibold leading-tight line-clamp-2',
                    unlocked ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {badge.title}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <FloatingPortal
        open={Boolean(activeBadge)}
        anchorEl={activeBadge ? anchorMap[activeBadge.id] ?? null : null}
        id={activeBadge ? `${baseTooltipId}-${activeBadge.id}` : undefined}
        role="tooltip"
        onClose={closeAll}
        onMouseEnter={clearCloseTimer}
        onMouseLeave={() => activeBadge && scheduleHoverClose(activeBadge.id)}
        className="w-64 p-4 bg-surface-elevated ring-border/80"
      >
        {activeBadge && (
          <>
            <div className="flex items-start justify-between gap-2">
              <div className="font-display text-sm font-bold text-foreground">
                {activeBadge.title}
              </div>
              <span
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[12.5px] font-semibold',
                  !activeUnlocked
                    ? 'bg-surface text-muted-foreground'
                    : activeIsGold
                      ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                      : 'bg-brand-subtle text-brand',
                )}
              >
                {activeUnlocked ? (
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Lock className="h-3 w-3" aria-hidden="true" />
                )}
                {!activeUnlocked ? 'Locked' : activeIsGold ? 'Gold' : 'Unlocked'}
              </span>
            </div>

            <p className="mt-1.5 text-[13px] leading-relaxed text-prose">
              {activeBadge.description}
            </p>

            <div className="mt-2.5 space-y-1 font-mono text-[12.5px] text-muted-foreground">
              <div>Requirement: {activeBadge.hint}</div>
              {activeBadge.accountVerified && activeBadge.awardedAt ? (
                <div className="inline-flex items-center gap-1 font-semibold text-success">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Earned {new Date(activeBadge.awardedAt).toLocaleDateString()}
                </div>
              ) : activeUnlocked ? (
                <div className="font-semibold text-brand">Earned in this browser</div>
              ) : null}
            </div>
          </>
        )}
      </FloatingPortal>
    </>
  );
}
