import { getChapterTheme } from '@/lib/chapterThemes';
import { cn } from '@/lib/utils';

interface ChapterMotifProps {
  chapterNumber: string;
  className?: string;
}

export function ChapterMotif({ chapterNumber, className }: ChapterMotifProps) {
  const theme = getChapterTheme(chapterNumber);

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={cn('h-16 w-16 shrink-0', className)}
      style={{ color: theme.accentVar }}
    >
      <rect
        x="4"
        y="4"
        width="72"
        height="72"
        rx="14"
        fill={theme.subtleVar}
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="1.5"
      />
      {theme.motif === 'shipping-box' && (
        <>
          <path d="M40 18L60 29V51L40 62L20 51V29L40 18Z" stroke="currentColor" strokeWidth="2" />
          <path d="M20 29L40 40L60 29" stroke="currentColor" strokeWidth="2" />
          <path d="M40 40V62" stroke="currentColor" strokeWidth="2" />
        </>
      )}
      {theme.motif === 'engine' && (
        <>
          <circle cx="40" cy="40" r="14" stroke="currentColor" strokeWidth="2" />
          <circle cx="40" cy="40" r="5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="2" />
          <path d="M40 18V26M40 54V62M18 40H26M54 40H62" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {theme.motif === 'layers' && (
        <>
          <path d="M40 20L62 30L40 40L18 30L40 20Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" />
          <path d="M18 40L40 50L62 40" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 50L40 60L62 50" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {theme.motif === 'isolation' && (
        <>
          <rect x="20" y="20" width="40" height="40" rx="6" stroke="currentColor" strokeDasharray="4 3" strokeWidth="2" />
          <rect x="29" y="29" width="22" height="22" rx="4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
        </>
      )}
      {theme.motif === 'network' && (
        <>
          <circle cx="24" cy="26" r="5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
          <circle cx="56" cy="26" r="5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
          <circle cx="40" cy="54" r="5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
          <path d="M29 26H51M27 30L37 50M53 30L43 50" stroke="currentColor" strokeWidth="2" />
        </>
      )}
      {theme.motif === 'storage' && (
        <>
          <ellipse cx="40" cy="26" rx="18" ry="6" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
          <path d="M22 26V52C22 55.3 30 58 40 58C50 58 58 55.3 58 52V26" stroke="currentColor" strokeWidth="2" />
          <path d="M22 39C22 42.3 30 45 40 45C50 45 58 42.3 58 39" stroke="currentColor" strokeWidth="2" />
        </>
      )}
      {theme.motif === 'compose' && (
        <>
          <rect x="19" y="20" width="18" height="16" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
          <rect x="43" y="20" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="2" />
          <rect x="31" y="44" width="18" height="16" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
          <path d="M28 36V40H52V36M40 40V44" stroke="currentColor" strokeWidth="2" />
        </>
      )}
      {theme.motif === 'security' && (
        <>
          <path d="M40 18L58 25V39C58 50.5 50.2 58.8 40 62C29.8 58.8 22 50.5 22 39V25L40 18Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="2" />
          <path d="M33 40L38 45L48 35" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {theme.motif === 'production' && (
        <>
          <rect x="19" y="22" width="42" height="12" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="2" />
          <rect x="19" y="42" width="42" height="12" rx="3" stroke="currentColor" strokeWidth="2" />
          <circle cx="26" cy="28" r="2" fill="currentColor" />
          <circle cx="26" cy="48" r="2" fill="currentColor" />
          <path d="M34 28H53M34 48H53" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
