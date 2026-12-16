export interface ChapterThemeMeta {
  number: string;
  name: string;
  accentVar: string;
  subtleVar: string;
  motif: 'shipping-box' | 'engine' | 'layers' | 'isolation' | 'network' | 'storage' | 'compose' | 'security' | 'production';
}

const CHAPTER_THEMES: Record<string, ChapterThemeMeta> = {
  '01': {
    number: '01',
    name: 'Sky',
    accentVar: 'var(--ch-01)',
    subtleVar: 'var(--ch-01-subtle)',
    motif: 'shipping-box',
  },
  '02': {
    number: '02',
    name: 'Indigo',
    accentVar: 'var(--ch-02)',
    subtleVar: 'var(--ch-02-subtle)',
    motif: 'engine',
  },
  '03': {
    number: '03',
    name: 'Violet',
    accentVar: 'var(--ch-03)',
    subtleVar: 'var(--ch-03-subtle)',
    motif: 'layers',
  },
  '04': {
    number: '04',
    name: 'Teal',
    accentVar: 'var(--ch-04)',
    subtleVar: 'var(--ch-04-subtle)',
    motif: 'isolation',
  },
  '05': {
    number: '05',
    name: 'Emerald',
    accentVar: 'var(--ch-05)',
    subtleVar: 'var(--ch-05-subtle)',
    motif: 'network',
  },
  '06': {
    number: '06',
    name: 'Amber',
    accentVar: 'var(--ch-06)',
    subtleVar: 'var(--ch-06-subtle)',
    motif: 'storage',
  },
  '07': {
    number: '07',
    name: 'Orange',
    accentVar: 'var(--ch-07)',
    subtleVar: 'var(--ch-07-subtle)',
    motif: 'compose',
  },
  '08': {
    number: '08',
    name: 'Rose',
    accentVar: 'var(--ch-08)',
    subtleVar: 'var(--ch-08-subtle)',
    motif: 'security',
  },
  '09': {
    number: '09',
    name: 'Cyan',
    accentVar: 'var(--ch-09)',
    subtleVar: 'var(--ch-09-subtle)',
    motif: 'production',
  },
};

export function getChapterTheme(chapterNumber: string): ChapterThemeMeta {
  return CHAPTER_THEMES[chapterNumber] ?? CHAPTER_THEMES['01'];
}
