import { useState } from 'react';
import { Award, Check, Copy, Download, Share2 } from 'lucide-react';
import {
  exportShareCardPng,
  type ShareCardLayout,
  type ShareCardSettings,
  type ShareCardTheme,
} from '@/lib/shareCardCanvas';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

interface ShareCardEditorProps {
  userId?: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string | null;
  completedLessons: number;
  totalLessons: number;
  completedGuides: number;
  completedProjects: number;
  earnedBadgeTitles: string[];
  publicUrl: string;
  isPublic: boolean;
  initialSettings?: ShareCardSettings;
}

const DEFAULT_SETTINGS: ShareCardSettings = {
  theme: 'warm-paper',
  layout: 'portfolio',
  showAvatar: true,
  showBadges: true,
  showStats: true,
  showProjects: true,
};

const THEME_CLASSES: Record<ShareCardTheme, { card: string; inner: string; accent: string; sub: string }> = {
  'warm-paper': {
    card: 'bg-[#FBF9F5] text-[#1C1917] ring-1 ring-[#E2DBD0]',
    inner: 'bg-[#FFFDF8] ring-1 ring-[#E2DBD0]',
    accent: 'text-[#9A3412]',
    sub: 'text-[#57534E]',
  },
  obsidian: {
    card: 'bg-[#11100E] text-[#F5F3EE] ring-1 ring-[#322E2A]',
    inner: 'bg-[#1C1917] ring-1 ring-[#322E2A]',
    accent: 'text-[#F97316]',
    sub: 'text-[#A8A29E]',
  },
  slate: {
    card: 'bg-[#0F172A] text-[#F8FAFC] ring-1 ring-[#334155]',
    inner: 'bg-[#1E293B] ring-1 ring-[#334155]',
    accent: 'text-[#38BDF8]',
    sub: 'text-[#94A3B8]',
  },
};

export function ShareCardEditor({
  userId,
  displayName,
  username,
  bio,
  avatarUrl,
  completedLessons,
  totalLessons,
  completedGuides,
  completedProjects,
  earnedBadgeTitles,
  publicUrl,
  isPublic,
  initialSettings,
}: ShareCardEditorProps) {
  const [settings, setSettings] = useState<ShareCardSettings>(initialSettings ?? DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const palette = THEME_CLASSES[settings.theme];
  const pct = Math.round((completedLessons / Math.max(1, totalLessons)) * 100);

  const persistSettings = async (next: ShareCardSettings) => {
    setSettings(next);
    if (!userId || !supabase) return;
    setSaving(true);
    setSavedNote(null);
    const { error } = await supabase.from('share_cards').upsert(
      {
        user_id: userId,
        theme: next.theme,
        layout: next.layout,
        visibility_settings: {
          showAvatar: next.showAvatar,
          showBadges: next.showBadges,
          showStats: next.showStats,
          showProjects: next.showProjects,
        },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
    setSaving(false);
    setSavedNote(error ? error.message : 'Card preferences saved');
  };

  const handleDownloadPng = () => {
    void exportShareCardPng({
      displayName,
      username,
      bio,
      completedLessons,
      totalLessons,
      completedGuides,
      completedProjects,
      earnedBadges: earnedBadgeTitles,
      publicUrl,
      settings,
    });
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // clipboard blocked
    }
  };

  const handleWebShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${displayName} on DockerLearn`,
          text: `Completed ${completedLessons}/${totalLessons} DockerLearn lessons and ${earnedBadgeTitles.length} badges.`,
          url: publicUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await handleCopyUrl();
  };

  return (
    <section className="space-y-6 rounded-3xl bg-surface/65 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">
            Shareable Achievement Card
          </h2>
          <p className="text-sm text-muted-foreground">
            Customize your engineering card, export as a 1200x630 PNG, or share your public link.
          </p>
        </div>
        {savedNote && (
          <span className="font-mono text-[12.5px] text-brand">
            {saving ? 'Saving...' : savedNote}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-5 lg:col-span-4">
          <div className="space-y-2">
            <span className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              Theme
            </span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'warm-paper', label: 'Warm Paper' },
                  { id: 'obsidian', label: 'Obsidian' },
                  { id: 'slate', label: 'Slate' },
                ] as { id: ShareCardTheme; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => void persistSettings({ ...settings, theme: t.id })}
                  className={cn(
                    'min-h-[36px] rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer',
                    settings.theme === t.id
                      ? 'bg-brand text-brand-foreground'
                      : 'bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              Layout
            </span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'portfolio', label: 'Portfolio' },
                  { id: 'compact', label: 'Compact' },
                  { id: 'badges-focus', label: 'Badges' },
                ] as { id: ShareCardLayout; label: string }[]
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => void persistSettings({ ...settings, layout: l.id })}
                  className={cn(
                    'min-h-[36px] rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors cursor-pointer',
                    settings.layout === l.id
                      ? 'bg-foreground text-background'
                      : 'bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="font-mono text-[12.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              Visible Sections
            </span>
            <div className="space-y-2">
              {(
                [
                  { key: 'showAvatar', label: 'Show profile avatar' },
                  { key: 'showStats', label: 'Show lesson & guide stats' },
                  { key: 'showProjects', label: 'Show completed projects' },
                  { key: 'showBadges', label: 'Show earned badges' },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.key}
                  className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground"
                >
                  <input
                    type="checkbox"
                    checked={settings[opt.key]}
                    onChange={(e) =>
                      void persistSettings({ ...settings, [opt.key]: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:opacity-90 cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download PNG</span>
            </button>

            <button
              type="button"
              onClick={handleCopyUrl}
              disabled={!isPublic}
              title={isPublic ? 'Copy public profile link' : 'Enable Public Profile above to share URL'}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-background px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {copiedUrl ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              <span>{copiedUrl ? 'Copied URL' : 'Copy Profile URL'}</span>
            </button>

            <button
              type="button"
              onClick={handleWebShare}
              disabled={!isPublic}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-background px-3.5 py-2 text-sm font-semibold text-foreground hover:bg-accent disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share</span>
            </button>
          </div>
          {!isPublic && (
            <p className="text-[12.5px] text-muted-foreground">
              Public profile sharing is disabled while your profile is set to Private. You can still
              export your PNG card anytime.
            </p>
          )}
        </div>

        {/* Live Card Preview */}
        <div className="lg:col-span-8">
          <div className={cn('rounded-2xl p-6 sm:p-8 space-y-6', palette.card)}>
            <div className="flex items-center justify-between gap-4">
              <span className={cn('font-mono text-[12.5px] font-bold tracking-wider uppercase', palette.accent)}>
                DockerLearn · Verified Progress Record
              </span>
              <span className={cn('font-mono text-[12.5px]', palette.sub)}>
                @{username || 'learner'}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {settings.showAvatar && (
                avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={`${displayName} avatar`}
                    className="h-14 w-14 rounded-full object-cover ring-2 ring-current/20"
                  />
                ) : (
                  <div className={cn('flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-display text-2xl font-bold', palette.inner, palette.accent)}>
                    {(displayName || 'D').charAt(0).toUpperCase()}
                  </div>
                )
              )}
              <div className="min-w-0">
                <div className="font-display text-2xl font-bold truncate">
                  {displayName || 'Docker Learner'}
                </div>
                {bio && settings.layout !== 'compact' && (
                  <p className={cn('mt-0.5 text-sm line-clamp-2', palette.sub)}>{bio}</p>
                )}
              </div>
            </div>

            {settings.showStats && settings.layout !== 'badges-focus' && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className={cn('rounded-xl p-3.5', palette.inner)}>
                  <div className={cn('font-mono text-[12.5px]', palette.sub)}>LESSONS</div>
                  <div className="mt-1 font-display text-xl font-bold">
                    {completedLessons}/{totalLessons}
                  </div>
                </div>
                <div className={cn('rounded-xl p-3.5', palette.inner)}>
                  <div className={cn('font-mono text-[12.5px]', palette.sub)}>CURRICULUM</div>
                  <div className="mt-1 font-display text-xl font-bold">{pct}%</div>
                </div>
                <div className={cn('rounded-xl p-3.5', palette.inner)}>
                  <div className={cn('font-mono text-[12.5px]', palette.sub)}>GUIDES</div>
                  <div className="mt-1 font-display text-xl font-bold">{completedGuides}</div>
                </div>
                {settings.showProjects && (
                  <div className={cn('rounded-xl p-3.5', palette.inner)}>
                    <div className={cn('font-mono text-[12.5px]', palette.sub)}>PROJECTS</div>
                    <div className="mt-1 font-display text-xl font-bold">
                      {completedProjects}/8
                    </div>
                  </div>
                )}
              </div>
            )}

            {settings.showBadges && (
              <div className="space-y-2">
                <div className={cn('font-mono text-[12.5px] font-semibold uppercase tracking-wider', palette.sub)}>
                  Earned Badges ({earnedBadgeTitles.length})
                </div>
                {earnedBadgeTitles.length === 0 ? (
                  <p className={cn('text-sm', palette.sub)}>
                    Complete lessons and projects to unlock verified DockerLearn badges.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {earnedBadgeTitles.slice(0, 6).map((title) => (
                      <span
                        key={title}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold',
                          palette.inner,
                          palette.accent
                        )}
                      >
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{title}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
