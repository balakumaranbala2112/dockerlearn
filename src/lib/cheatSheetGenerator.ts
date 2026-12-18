import type { jsPDF as JsPDFClass } from 'jspdf';
import {
  COMMAND_CATEGORIES,
  DOCKER_COMMANDS,
  type CommandCategory,
  type CommandEntry,
} from '@/data/commands';
import { SITE_CONFIG, getPublicSiteUrl } from '@/config/site';

export type CheatSheetCategory = Exclude<CommandCategory, 'All'>;
export type CheatSheetFormat = 'pdf' | 'markdown';

export interface CheatSheetExportOptions {
  categories: CheatSheetCategory[];
  includeFlags: boolean;
  includeExamples: boolean;
}

export const ALL_CHEAT_SHEET_CATEGORIES: CheatSheetCategory[] = COMMAND_CATEGORIES.filter(
  (c): c is CheatSheetCategory => c !== 'All',
);

export function formatIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildCheatSheetMarkdown(
  options: CheatSheetExportOptions,
  commands: CommandEntry[] = DOCKER_COMMANDS,
  generatedAt = new Date(),
): string {
  const dateStr = formatIsoDate(generatedAt);
  const selectedSet = new Set(options.categories);
  const siteUrl = getPublicSiteUrl();
  const lines: string[] = [
    `# ${SITE_CONFIG.name} CLI Cheat Sheet`,
    '',
    `Generated on ${dateStr} · ${siteUrl}`,
    '',
  ];

  for (const category of options.categories) {
    if (!selectedSet.has(category)) continue;
    const entries = commands.filter((cmd) => cmd.category === category);
    if (entries.length === 0) continue;

    lines.push(`## ${category} (${entries.length})`);
    lines.push('');

    for (const entry of entries) {
      lines.push(`### \`${entry.command}\``);
      lines.push('');
      lines.push(entry.explanation);
      lines.push('');
      lines.push(`- Syntax: \`${entry.syntax}\``);

      if (options.includeFlags && entry.flags.length > 0) {
        for (const flag of entry.flags) {
          const sig = flag.takesValue ? `${flag.flag} ${flag.takesValue}` : flag.flag;
          lines.push(`- \`${sig}\`: ${flag.explanation}`);
        }
      }

      if (options.includeExamples) {
        lines.push('');
        lines.push('```bash');
        lines.push(entry.example);
        lines.push('```');
      }

      lines.push('');
    }
  }

  return lines.join('\n').trim() + '\n';
}

interface MeasuredCardLayout {
  entry: CommandEntry;
  titleLines: string[];
  syntaxLines: string[];
  descLines: string[];
  flagLines: string[];
  exampleLines: string[];
  exampleBoxHeight: number;
  totalHeight: number;
}

const PDF_LAYOUT = {
  pageWidth: 210,
  pageHeight: 297,
  marginX: 12,
  colGap: 8,
  topStartY: 22,
  bottomLimitY: 280,
  cardPadX: 3.5,
  cardPadTop: 4.5,
  cardPadBottom: 3.5,
  cardGapY: 3.5,
  titleLineH: 4.2,
  syntaxLineH: 3.7,
  descLineH: 3.9,
  flagLineH: 3.6,
  exampleLineH: 3.6,
  sectionHeaderH: 8.5,
} as const;

function measureCommandCardLayout(
  doc: JsPDFClass,
  entry: CommandEntry,
  colWidth: number,
  options: CheatSheetExportOptions,
): MeasuredCardLayout {
  const innerWidth = colWidth - PDF_LAYOUT.cardPadX * 2;

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  const titleLines = doc.splitTextToSize(entry.command, innerWidth) as string[];

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.2);
  const syntaxLines = doc.splitTextToSize(entry.syntax, innerWidth) as string[];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.7);
  const descLines = doc.splitTextToSize(entry.explanation.replace(/`/g, ''), innerWidth) as string[];

  const flagLines: string[] = [];
  if (options.includeFlags && entry.flags.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    for (const f of entry.flags) {
      const sig = f.takesValue ? `${f.flag} ${f.takesValue}` : f.flag;
      const cleanFlagDesc = f.explanation.replace(/`/g, '');
      const wrapped = doc.splitTextToSize(`• ${sig}: ${cleanFlagDesc}`, innerWidth - 1.5) as string[];
      flagLines.push(...wrapped);
    }
  }

  let exampleLines: string[] = [];
  if (options.includeExamples && entry.example.trim()) {
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    exampleLines = doc.splitTextToSize(`$ ${entry.example}`, innerWidth - 4) as string[];
  }

  const exampleBoxHeight =
    exampleLines.length > 0 ? exampleLines.length * PDF_LAYOUT.exampleLineH + 4 : 0;

  const flagsHeaderH = flagLines.length > 0 ? 4.2 : 0;
  const exampleLabelH = exampleLines.length > 0 ? 4.2 : 0;

  const totalHeight =
    PDF_LAYOUT.cardPadTop +
    titleLines.length * PDF_LAYOUT.titleLineH +
    1.2 +
    syntaxLines.length * PDF_LAYOUT.syntaxLineH +
    1.8 +
    descLines.length * PDF_LAYOUT.descLineH +
    (flagLines.length > 0 ? 2.2 + flagsHeaderH + flagLines.length * PDF_LAYOUT.flagLineH : 0) +
    (exampleLines.length > 0 ? 2.2 + exampleLabelH + exampleBoxHeight : 0) +
    PDF_LAYOUT.cardPadBottom;

  return {
    entry,
    titleLines,
    syntaxLines,
    descLines,
    flagLines,
    exampleLines,
    exampleBoxHeight,
    totalHeight,
  };
}

function drawCommandCard(
  doc: JsPDFClass,
  card: MeasuredCardLayout,
  x: number,
  y: number,
  colWidth: number,
): void {
  const { cardPadX, cardPadTop } = PDF_LAYOUT;
  const innerX = x + cardPadX;

  // Card container surface with subtle border and left terracotta accent
  doc.setFillColor(251, 249, 245);
  doc.setDrawColor(226, 219, 208);
  doc.setLineWidth(0.25);
  doc.roundedRect(x, y, colWidth, card.totalHeight, 1.8, 1.8, 'FD');

  doc.setFillColor(154, 52, 18);
  doc.rect(x, y + 1.8, 0.9, Math.max(2, card.totalHeight - 3.6), 'F');

  let cursorY = y + cardPadTop;

  // 1. Command Title
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(28, 25, 23);
  for (const line of card.titleLines) {
    doc.text(line, innerX, cursorY);
    cursorY += PDF_LAYOUT.titleLineH;
  }

  cursorY += 0.8;

  // 2. Syntax
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(87, 83, 78);
  for (const line of card.syntaxLines) {
    doc.text(line, innerX, cursorY);
    cursorY += PDF_LAYOUT.syntaxLineH;
  }

  cursorY += 1.6;

  // 3. Explanation
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.7);
  doc.setTextColor(41, 37, 36);
  for (const line of card.descLines) {
    doc.text(line, innerX, cursorY);
    cursorY += PDF_LAYOUT.descLineH;
  }

  // 4. Flags
  if (card.flagLines.length > 0) {
    cursorY += 2.0;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(120, 113, 108);
    doc.text('FLAGS', innerX, cursorY);
    cursorY += 3.8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(68, 64, 60);
    for (const line of card.flagLines) {
      doc.text(line, innerX + 1, cursorY);
      cursorY += PDF_LAYOUT.flagLineH;
    }
  }

  // 5. Practical Example Box
  if (card.exampleLines.length > 0) {
    cursorY += 2.0;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(120, 113, 108);
    doc.text('EXAMPLE', innerX, cursorY);
    cursorY += 2.4;

    const boxWidth = colWidth - cardPadX * 2;
    doc.setFillColor(243, 239, 230);
    doc.setDrawColor(226, 219, 208);
    doc.roundedRect(innerX, cursorY, boxWidth, card.exampleBoxHeight, 1.2, 1.2, 'FD');

    let exY = cursorY + 3.6;
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(154, 52, 18);
    for (const line of card.exampleLines) {
      doc.text(line, innerX + 2, exY);
      exY += PDF_LAYOUT.exampleLineH;
    }
  }
}

export function buildCheatSheetPdfDocument(
  JsPdfConstructor: typeof JsPDFClass,
  options: CheatSheetExportOptions,
  commands: CommandEntry[] = DOCKER_COMMANDS,
  generatedAt = new Date(),
): JsPDFClass {
  const doc = new JsPdfConstructor({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const dateStr = formatIsoDate(generatedAt);
  const siteUrl = getPublicSiteUrl();
  const { pageWidth, pageHeight, marginX, colGap, topStartY, bottomLimitY } = PDF_LAYOUT;
  const colWidth = (pageWidth - marginX * 2 - colGap) / 2; // 89mm
  const colMaxHeight = bottomLimitY - topStartY;

  let col = 0;
  let y = topStartY;

  const drawPageHeader = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(154, 52, 18);
    doc.text(SITE_CONFIG.name, marginX, 12.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(28, 25, 23);
    doc.text('Docker CLI Cheat Sheet', pageWidth / 2, 12.5, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 95, 90);
    doc.text(dateStr, pageWidth - marginX, 12.5, { align: 'right' });

    doc.setDrawColor(226, 219, 208);
    doc.setLineWidth(0.25);
    doc.line(marginX, 15.5, pageWidth - marginX, 15.5);
  };

  const getColX = () => (col === 0 ? marginX : marginX + colWidth + colGap);

  const moveToNextSlot = () => {
    if (col === 0) {
      col = 1;
      y = topStartY;
    } else {
      doc.addPage();
      drawPageHeader();
      col = 0;
      y = topStartY;
    }
  };

  const ensureSlotFits = (neededHeight: number) => {
    const capped = Math.min(neededHeight, colMaxHeight);
    if (y + capped > bottomLimitY) {
      moveToNextSlot();
    }
  };

  drawPageHeader();

  for (const category of options.categories) {
    const entries = commands.filter((cmd) => cmd.category === category);
    if (entries.length === 0) continue;

    const measuredCards = entries.map((entry) =>
      measureCommandCardLayout(doc, entry, colWidth, options),
    );

    // Keep section heading with at least its very first card
    const firstCardH = measuredCards[0]?.totalHeight ?? 24;
    ensureSlotFits(PDF_LAYOUT.sectionHeaderH + firstCardH);

    const headerX = getColX();
    doc.setFillColor(245, 230, 220);
    doc.roundedRect(headerX, y - 4, colWidth, 6.5, 1.2, 1.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(154, 52, 18);
    doc.text(`${category.toUpperCase()} (${entries.length})`, headerX + 2.5, y + 0.5);
    y += PDF_LAYOUT.sectionHeaderH;

    for (const card of measuredCards) {
      ensureSlotFits(card.totalHeight);
      const cardX = getColX();
      drawCommandCard(doc, card, cardX, y, colWidth);
      y += card.totalHeight + PDF_LAYOUT.cardGapY;
    }

    y += 2.5;
  }

  // Stamp footer (URL, page numbers, small branding) across all pages
  const totalPages = doc.getNumberOfPages();
  const displayUrl = siteUrl.replace(/^https?:\/\//, '');
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(226, 219, 208);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(154, 52, 18);
    const footerY = pageHeight - 8;
    if (/^https?:\/\//.test(siteUrl) && typeof doc.textWithLink === 'function') {
      doc.textWithLink(displayUrl, marginX, footerY, { url: siteUrl });
    } else {
      doc.text(displayUrl, marginX, footerY);
    }

    doc.setTextColor(87, 83, 78);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth / 2, footerY, { align: 'center' });

    doc.setTextColor(120, 113, 108);
    doc.text(`${SITE_CONFIG.name} · Visual Reference`, pageWidth - marginX, footerY, {
      align: 'right',
    });
  }

  return doc;
}

export async function generateCheatSheetPdfBytes(
  options: CheatSheetExportOptions,
  commands: CommandEntry[] = DOCKER_COMMANDS,
  generatedAt = new Date(),
): Promise<Uint8Array> {
  const { jsPDF } = await import('jspdf');
  const doc = buildCheatSheetPdfDocument(jsPDF, options, commands, generatedAt);
  return new Uint8Array(doc.output('arraybuffer'));
}

export function triggerFileDownload(filename: string, data: BlobPart, mimeType: string): void {
  const blob = new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
