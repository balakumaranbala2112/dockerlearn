export type ShareCardTheme = 'warm-paper' | 'obsidian' | 'slate';
export type ShareCardLayout = 'portfolio' | 'compact' | 'badges-focus';

export interface ShareCardSettings {
  theme: ShareCardTheme;
  layout: ShareCardLayout;
  showAvatar: boolean;
  showBadges: boolean;
  showStats: boolean;
  showProjects: boolean;
}

export interface ShareCardRenderPayload {
  displayName: string;
  username: string;
  bio: string;
  completedLessons: number;
  totalLessons: number;
  completedGuides: number;
  completedProjects: number;
  earnedBadges: string[];
  publicUrl: string;
  settings: ShareCardSettings;
}

const THEME_PALETTES: Record<
  ShareCardTheme,
  { bg: string; cardBg: string; border: string; fg: string; muted: string; accent: string; pillBg: string }
> = {
  'warm-paper': {
    bg: '#FBF9F5',
    cardBg: '#FFFDF8',
    border: '#E2DBD0',
    fg: '#1C1917',
    muted: '#57534E',
    accent: '#9A3412',
    pillBg: '#F5E6DC',
  },
  obsidian: {
    bg: '#11100E',
    cardBg: '#1C1917',
    border: '#322E2A',
    fg: '#F5F3EE',
    muted: '#A8A29E',
    accent: '#F97316',
    pillBg: '#2C1A11',
  },
  slate: {
    bg: '#0F172A',
    cardBg: '#1E293B',
    border: '#334155',
    fg: '#F8FAFC',
    muted: '#94A3B8',
    accent: '#38BDF8',
    pillBg: '#1E3A5F',
  },
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function exportShareCardPng(payload: ShareCardRenderPayload): Promise<void> {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const p = THEME_PALETTES[payload.settings.theme] ?? THEME_PALETTES['warm-paper'];

  // Outer canvas background
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, width, height);

  // Inner editorial frame
  roundRect(ctx, 44, 44, width - 88, height - 88, 24);
  ctx.fillStyle = p.cardBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.border;
  ctx.stroke();

  // Left accent bar
  roundRect(ctx, 44, 44, 10, height - 88, 5);
  ctx.fillStyle = p.accent;
  ctx.fill();

  // Brand Header
  ctx.fillStyle = p.accent;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('DOCKERLEARN · VERIFIED LEARNING RECORD', 92, 98);

  // Avatar circle + Identity
  let textStartX = 92;
  if (payload.settings.showAvatar) {
    ctx.beginPath();
    ctx.arc(132, 166, 38, 0, Math.PI * 2);
    ctx.fillStyle = p.pillBg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.accent;
    ctx.stroke();

    const initial = (payload.displayName || 'D').charAt(0).toUpperCase();
    ctx.fillStyle = p.accent;
    ctx.font = '700 32px "IBM Plex Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(initial, 132, 178);
    ctx.textAlign = 'left';
    textStartX = 192;
  }

  ctx.fillStyle = p.fg;
  ctx.font = '700 38px "Bricolage Grotesque", "IBM Plex Sans", sans-serif';
  ctx.fillText(payload.displayName || 'Docker Learner', textStartX, 160);

  ctx.fillStyle = p.muted;
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(`@${payload.username || 'learner'}`, textStartX, 194);

  if (payload.bio) {
    ctx.fillStyle = p.muted;
    ctx.font = '400 20px "IBM Plex Sans", sans-serif';
    ctx.fillText(payload.bio.slice(0, 74), 92, 246);
  }

  // Stats Row
  let cursorY = 290;
  if (payload.settings.showStats) {
    const pct = Math.round((payload.completedLessons / Math.max(1, payload.totalLessons)) * 100);
    const statItems = [
      { label: 'LESSONS', value: `${payload.completedLessons}/${payload.totalLessons} (${pct}%)` },
      { label: 'GUIDES', value: `${payload.completedGuides}` },
      ...(payload.settings.showProjects
        ? [{ label: 'PROJECTS', value: `${payload.completedProjects}/8` }]
        : []),
      { label: 'BADGES', value: `${payload.earnedBadges.length}` },
    ];

    const colW = (width - 184 - (statItems.length - 1) * 18) / statItems.length;
    statItems.forEach((st, idx) => {
      const bx = 92 + idx * (colW + 18);
      roundRect(ctx, bx, cursorY, colW, 88, 14);
      ctx.fillStyle = p.bg;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.muted;
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(st.label, bx + 18, cursorY + 30);

      ctx.fillStyle = p.fg;
      ctx.font = '700 24px "IBM Plex Sans", sans-serif';
      ctx.fillText(st.value, bx + 18, cursorY + 66);
    });
    cursorY += 116;
  }

  // Badges Strip
  if (payload.settings.showBadges && payload.earnedBadges.length > 0) {
    ctx.fillStyle = p.muted;
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText('EARNED BADGES', 92, cursorY + 14);

    let bx = 92;
    const by = cursorY + 30;
    for (const badgeTitle of payload.earnedBadges.slice(0, 5)) {
      ctx.font = '600 16px "IBM Plex Sans", sans-serif';
      const tw = ctx.measureText(badgeTitle).width + 28;
      if (bx + tw > width - 92) break;
      roundRect(ctx, bx, by, tw, 36, 18);
      ctx.fillStyle = p.pillBg;
      ctx.fill();
      ctx.fillStyle = p.accent;
      ctx.fillText(badgeTitle, bx + 14, by + 23);
      bx += tw + 12;
    }
  }

  // Footer
  ctx.fillStyle = p.muted;
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(payload.publicUrl.replace(/^https?:\/\//, ''), 92, height - 74);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dockerlearn-${payload.username || 'achievement'}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
