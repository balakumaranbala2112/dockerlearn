import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Cloud,
  CloudOff,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Input } from '@/components/ui/input';
import { ShareCardEditor } from '@/components/profile/ShareCardEditor';
import { ALL_LESSONS, CHAPTERS, TOTAL_LESSONS } from '@/data/curriculum/chapters';
import { GUIDED_PROJECTS } from '@/data/projects';
import { FIELD_GUIDES } from '@/data/guides/fieldGuides';
import { computeEarnedBadges } from '@/data/quizzes/badges';
import { getPublicSiteUrl } from '@/config/site';
import { supabase } from '@/lib/supabase';
import type { ShareCardSettings } from '@/lib/shareCardCanvas';
import { useAuthStore, type UserProfile } from '@/stores/useAuthStore';
import { useLearningStore } from '@/stores/useLearningStore';
import { useProgressSync } from '@/hooks/useProgressSync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/utils';

export function ProfilePage() {
  const { username: routeUsername } = useParams<{ username?: string }>();
  const isPublicLookup = Boolean(routeUsername);

  const { user, profile, configured, signOut, updateProfile } = useAuthStore();
  const {
    completedLessonIds,
    completedGuideIds,
    completedLabIds,
    completedChallengeIds,
    chapterTestProgress,
    xp,
    streakDays,
  } = useLearningStore();

  const { status: syncStatus, badgeAwards, syncError, runSync } = useProgressSync();

  // Editable form state for signed-in own profile
  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [usernameInput, setUsernameInput] = useState(profile?.username ?? '');
  const [bioInput, setBioInput] = useState(profile?.bio ?? '');
  const [avatarInput, setAvatarInput] = useState(profile?.avatar_url ?? '');
  const [isPublic, setIsPublic] = useState(Boolean(profile?.is_public));
  const [saveMessage, setSaveMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Public lookup state (/u/:username)
  const [publicLoading, setPublicLoading] = useState(isPublicLookup);
  const [publicData, setPublicData] = useState<{
    profile: UserProfile;
    lessonsCount: number;
    guidesCount: number;
    projectsCount: number;
    badgeIds: Record<string, string>;
    cardSettings?: ShareCardSettings;
  } | null>(null);

  useDocumentTitle(
    isPublicLookup
      ? `${publicData?.profile.display_name ?? routeUsername} | DockerLearn Profile`
      : 'Learner Profile & Badges | DockerLearn',
    undefined,
    isPublicLookup
      ? { canonicalPath: `/u/${routeUsername ?? ''}` }
      : { noIndex: true },
  );

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name ?? '');
      setUsernameInput(profile.username ?? '');
      setBioInput(profile.bio ?? '');
      setAvatarInput(profile.avatar_url ?? '');
      setIsPublic(Boolean(profile.is_public));
    }
  }, [profile]);

  useEffect(() => {
    if (!isPublicLookup || !routeUsername) {
      setPublicLoading(false);
      return;
    }
    if (!supabase) {
      setPublicLoading(false);
      setPublicData(null);
      return;
    }

    let active = true;
    setPublicLoading(true);
    (async () => {
      const { data: prof } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, bio, is_public, created_at')
        .eq('username', routeUsername.toLowerCase())
        .eq('is_public', true)
        .maybeSingle();

      if (!active) return;
      if (!prof) {
        setPublicData(null);
        setPublicLoading(false);
        return;
      }

      const [lessRes, guideRes, projRes, badgeRes, cardRes] = await Promise.all([
        supabase.from('lesson_progress').select('lesson_id').eq('user_id', prof.id).eq('completed', true),
        supabase.from('guide_progress').select('guide_id').eq('user_id', prof.id).eq('completed', true),
        supabase.from('project_progress').select('project_id').eq('user_id', prof.id).eq('completed', true),
        supabase.from('badge_awards').select('badge_id, awarded_at').eq('user_id', prof.id),
        supabase.from('share_cards').select('theme, layout, visibility_settings').eq('user_id', prof.id).maybeSingle(),
      ]);

      if (!active) return;
      const badgeMap: Record<string, string> = {};
      for (const b of badgeRes.data ?? []) {
        badgeMap[b.badge_id as string] = b.awarded_at as string;
      }

      const vis = (cardRes.data?.visibility_settings as Record<string, boolean> | null) ?? {};
      setPublicData({
        profile: prof as UserProfile,
        lessonsCount: lessRes.data?.length ?? 0,
        guidesCount: guideRes.data?.length ?? 0,
        projectsCount: projRes.data?.length ?? 0,
        badgeIds: badgeMap,
        cardSettings: cardRes.data
          ? {
              theme: (cardRes.data.theme as ShareCardSettings['theme']) ?? 'warm-paper',
              layout: (cardRes.data.layout as ShareCardSettings['layout']) ?? 'portfolio',
              showAvatar: vis.showAvatar ?? true,
              showBadges: vis.showBadges ?? true,
              showStats: vis.showStats ?? true,
              showProjects: vis.showProjects ?? true,
            }
          : undefined,
      });
      setPublicLoading(false);
    })();

    return () => {
      active = false;
    };
  }, [isPublicLookup, routeUsername]);

  const serverAwardMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const award of badgeAwards) {
      map[award.badge_id] = award.awarded_at;
    }
    return map;
  }, [badgeAwards]);

  const badges = useMemo(
    () =>
      computeEarnedBadges({
        completedLessonIds,
        chapterTestProgress,
        xp,
        streakDays,
        completedLabIds,
        completedChallengeIds,
        completedGuideIds,
        serverAwardMap,
      }),
    [
      completedLessonIds,
      chapterTestProgress,
      xp,
      streakDays,
      completedLabIds,
      completedChallengeIds,
      completedGuideIds,
      serverAwardMap,
    ]
  );

  // 1. Public profile route (/u/:username)
  if (isPublicLookup) {
    if (publicLoading) {
      return (
        <PageContainer className="py-16">
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-xl bg-surface" />
            <div className="h-44 animate-pulse rounded-2xl bg-surface" />
          </div>
        </PageContainer>
      );
    }

    if (!publicData) {
      return (
        <PageContainer className="py-20">
          <div className="mx-auto max-w-lg space-y-4 rounded-3xl bg-surface p-8 text-center">
            <Lock className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-foreground">
              Profile unavailable or private
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              No public DockerLearn profile exists at <code className="font-mono">@{routeUsername}</code>.
              Learners keep their profiles private by default until explicitly published.
            </p>
            <Link
              to="/"
              className="inline-flex min-h-[42px] items-center rounded-full bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground"
            >
              Return Home
            </Link>
          </div>
        </PageContainer>
      );
    }

    const pub = publicData.profile;
    const pubEarned = Object.keys(publicData.badgeIds);
    return (
      <PageContainer className="py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-10">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface/65 p-6 sm:p-8">
            <div className="flex items-center gap-4">
              {pub.avatar_url ? (
                <img
                  src={pub.avatar_url}
                  alt={pub.display_name}
                  className="h-16 w-16 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-subtle font-display text-2xl font-bold text-brand">
                  {pub.display_name.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                  {pub.display_name}
                </h1>
                <p className="font-mono text-sm text-muted-foreground">@{pub.username}</p>
                {pub.bio && <p className="mt-1.5 text-sm text-prose">{pub.bio}</p>}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 font-mono text-sm">
              <div className="rounded-xl bg-background px-4 py-2.5">
                <strong>{publicData.lessonsCount}</strong>/{TOTAL_LESSONS} lessons
              </div>
              <div className="rounded-xl bg-background px-4 py-2.5">
                <strong>{publicData.guidesCount}</strong> guides
              </div>
              <div className="rounded-xl bg-background px-4 py-2.5">
                <strong>{publicData.projectsCount}</strong>/{GUIDED_PROJECTS.length} projects
              </div>
            </div>
          </div>

          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">
              Account-Verified Badges ({pubEarned.length})
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pubEarned.map((badgeId) => (
                <div key={badgeId} className="flex items-center gap-3 rounded-2xl bg-surface p-4">
                  <Award className="h-5 w-5 text-brand shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-display text-sm font-bold text-foreground">{badgeId}</div>
                    <div className="font-mono text-[12.5px] text-muted-foreground">
                      Verified on {new Date(publicData.badgeIds[badgeId]).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </PageContainer>
    );
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setSaveMessage(null);
    const cleanUsername = usernameInput.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (cleanUsername.length < 3) {
      setSavingProfile(false);
      setSaveMessage({ ok: false, text: 'Username must be at least 3 characters (a-z, 0-9, -, _).' });
      return;
    }
    const res = await updateProfile({
      display_name: displayName.trim() || 'Docker Learner',
      username: cleanUsername,
      bio: bioInput.trim(),
      avatar_url: avatarInput.trim() || null,
      is_public: isPublic,
    });
    setSavingProfile(false);
    setSaveMessage(
      res.ok
        ? { ok: true, text: 'Profile updated successfully.' }
        : { ok: false, text: res.error ?? 'Could not update profile.' }
    );
  };

  const earnedBadges = badges.filter((b) =>
    user ? Boolean(b.accountVerified) : b.tier !== 'locked'
  );
  const completedChaptersCount = CHAPTERS.filter((ch) =>
    ch.lessons.every((l) => completedLessonIds.includes(l.id))
  ).length;
  const activeUsername = profile?.username || 'learner';
  const activeDisplayName =
    profile?.display_name || (user?.user_metadata?.full_name as string | undefined) || 'Docker Learner';
  const publicProfileUrl = `${getPublicSiteUrl()}/u/${activeUsername}`;

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="space-y-12">
        {/* Header / Account Summary */}
        <header className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[13px] font-semibold uppercase tracking-wider text-brand">
                Learner Profile &amp; Achievements
              </span>
              {user ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 font-mono text-[12.5px] text-foreground">
                  {syncStatus === 'synced' ? (
                    <Cloud className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <CloudOff className="h-3.5 w-3.5 text-muted-foreground" />
                  )}
                  <span>
                    {syncStatus === 'syncing'
                      ? 'Syncing...'
                      : syncStatus === 'synced'
                        ? 'Cloud synced'
                        : syncStatus === 'offline'
                          ? 'Offline (local cache)'
                          : 'Sync attention needed'}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 font-mono text-[12.5px] text-muted-foreground">
                  Browser LocalStorage Mode
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {user ? activeDisplayName : 'Anonymous Docker Learner'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {user
                ? 'Signed-in account: progress and server-verified badges sync safely across devices.'
                : 'Sign in with Google, GitHub, or email to sync progress across devices and claim account-verified badges.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => void runSync()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent cursor-pointer"
                >
                  <RefreshCw className={cn('h-4 w-4', syncStatus === 'syncing' && 'animate-spin')} />
                  <span>Sync now</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground hover:opacity-90"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </header>

        {syncError && (
          <p className="rounded-xl bg-danger-subtle p-3.5 text-sm text-danger">{syncError}</p>
        )}

        {/* Stats Strip */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-2xl bg-surface/75 p-5">
            <div className="font-mono text-[12.5px] text-muted-foreground">COMPLETED LESSONS</div>
            <div className="mt-1 font-display text-2xl font-bold text-foreground">
              {completedLessonIds.length} / {ALL_LESSONS.length}
            </div>
          </div>
          <div className="rounded-2xl bg-surface/75 p-5">
            <div className="font-mono text-[12.5px] text-muted-foreground">CHAPTERS FINISHED</div>
            <div className="mt-1 font-display text-2xl font-bold text-foreground">
              {completedChaptersCount} / {CHAPTERS.length}
            </div>
          </div>
          <div className="rounded-2xl bg-surface/75 p-5">
            <div className="font-mono text-[12.5px] text-muted-foreground">GUIDES COMPLETED</div>
            <div className="mt-1 font-display text-2xl font-bold text-foreground">
              {completedGuideIds.length} / {FIELD_GUIDES.length}
            </div>
          </div>
          <div className="rounded-2xl bg-surface/75 p-5">
            <div className="font-mono text-[12.5px] text-muted-foreground">GUIDED PROJECTS</div>
            <div className="mt-1 font-display text-2xl font-bold text-foreground">
              {completedLabIds.length} / {GUIDED_PROJECTS.length}
            </div>
          </div>
        </section>

        {/* Editable Profile Form (authenticated only) */}
        {user && (
          <section className="rounded-3xl bg-surface/65 p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">
                  Profile &amp; Privacy Settings
                </h2>
                <p className="text-sm text-muted-foreground">
                  Your email address stays private and is never exposed on public profile pages.
                </p>
              </div>
              {isPublic && profile?.username && (
                <Link
                  to={`/u/${profile.username}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
                >
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  <span>View public profile</span>
                </Link>
              )}
            </div>

            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="prof-display" className="text-sm font-medium text-foreground">
                  Display name
                </label>
                <Input
                  id="prof-display"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prof-username" className="text-sm font-medium text-foreground">
                  Public username
                </label>
                <Input
                  id="prof-username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="your-handle"
                  required
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="prof-bio" className="text-sm font-medium text-foreground">
                  Short bio
                </label>
                <Input
                  id="prof-bio"
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Backend engineer mastering containers and Compose"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="prof-avatar" className="text-sm font-medium text-foreground">
                  Avatar URL (optional)
                </label>
                <Input
                  id="prof-avatar"
                  type="url"
                  value={avatarInput}
                  onChange={(e) => setAvatarInput(e.target.value)}
                  placeholder="https://avatars.githubusercontent.com/..."
                />
              </div>

              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-background p-4">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      Make my learning profile public at /u/{usernameInput || 'username'}
                    </div>
                    <div className="text-[13px] text-muted-foreground">
                      Shows display name, bio, badge awards, and completion counts. Never shows email.
                    </div>
                  </div>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <button
                  type="submit"
                  disabled={!configured || savingProfile}
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save profile'}
                </button>
                {saveMessage && (
                  <span className={cn('text-sm font-medium', saveMessage.ok ? 'text-success' : 'text-danger')}>
                    {saveMessage.text}
                  </span>
                )}
              </div>
            </form>
          </section>
        )}

        {/* Badges Showcase */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">
                Achievement Badges
              </h2>
              <p className="text-sm text-muted-foreground">
                {user
                  ? 'Badges are verified server-side by PostgreSQL triggers from your synced completions.'
                  : 'Sign in to bind earned badges permanently to your DockerLearn account.'}
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-brand">
              {earnedBadges.length} / {badges.length} unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((badge) => {
              const unlocked = user ? Boolean(badge.accountVerified) : badge.tier !== 'locked';
              return (
                <div
                  key={badge.id}
                  className={cn(
                    'flex flex-col justify-between gap-3 rounded-2xl p-5 transition-colors',
                    unlocked ? 'bg-surface-elevated ring-1 ring-brand/30' : 'bg-surface/45 opacity-75'
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {unlocked ? (
                          <CheckCircle2 className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
                        ) : (
                          <Lock className="h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
                        )}
                        <h3 className="font-display text-base font-bold text-foreground">
                          {badge.title}
                        </h3>
                      </div>
                      <p className="text-sm leading-relaxed text-prose">{badge.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 font-mono text-[12.5px]">
                    <span className="text-muted-foreground">{badge.hint}</span>
                    {badge.accountVerified && (
                      <span className="inline-flex items-center gap-1 text-success font-semibold">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Verified
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Shareable Card Customizer */}
        <ShareCardEditor
          userId={user?.id}
          displayName={activeDisplayName}
          username={activeUsername}
          bio={profile?.bio ?? 'Mastering containers, networking, and production Docker workflows.'}
          avatarUrl={profile?.avatar_url ?? null}
          completedLessons={completedLessonIds.length}
          totalLessons={TOTAL_LESSONS}
          completedGuides={completedGuideIds.length}
          completedProjects={completedLabIds.length}
          earnedBadgeTitles={earnedBadges.map((b) => b.title)}
          publicUrl={publicProfileUrl}
          isPublic={Boolean(user && profile?.is_public)}
        />
      </div>
    </PageContainer>
  );
}
