import type { jsPDF as JsPDFClass } from 'jspdf';
import {
  COMMAND_CATEGORIES,
  DOCKER_COMMANDS,
  type CommandCategory,
  type CommandEntry,
} from '@/data/commands';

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
  const lines: string[] = [
    '# DockerLearn CLI Cheat Sheet',
    '',
    `Generated on ${dateStr}`,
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
  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const colGap = 10;
  const colWidth = (pageWidth - marginX * 2 - colGap) / 2; // 86mm
  const topStartY = 22;
  const maxY = pageHeight - 18; // 279mm

  let col = 0;
  let y = topStartY;

  const drawPageHeader = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text('DockerLearn CLI Cheat Sheet', marginX, 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 95, 90);
    doc.text(dateStr, pageWidth - marginX, 13, { align: 'right' });
  };

  drawPageHeader();

  const advanceColumnOrPage = (neededHeight: number) => {
    if (y + neededHeight <= maxY) return;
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

  const getColX = () => (col === 0 ? marginX : marginX + colWidth + colGap);

  for (const category of options.categories) {
    const entries = commands.filter((cmd) => cmd.category === category);
    if (entries.length === 0) continue;

    // Ensure section heading stays with at least the first entry
    advanceColumnOrPage(22);
    const headerX = getColX();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(154, 52, 18); // Terracotta brand accent
    doc.text(category.toUpperCase(), headerX, y);
    y += 5.5;

    for (const entry of entries) {
      const descLines = doc.splitTextToSize(entry.explanation, colWidth) as string[];
      const syntaxLines = doc.splitTextToSize(entry.syntax, colWidth) as string[];
      const flagLines: string[] = [];
      if (options.includeFlags) {
        for (const f of entry.flags) {
          const sig = f.takesValue ? `${f.flag} ${f.takesValue}` : f.flag;
          const wrapped = doc.splitTextToSize(`${sig}: ${f.explanation}`, colWidth - 2) as string[];
          flagLines.push(...wrapped);
        }
      }
      const exampleLines = options.includeExamples
        ? (doc.splitTextToSize(`$ ${entry.example}`, colWidth - 2) as string[])
        : [];

      const estHeight =
        5 +
        syntaxLines.length * 4 +
        descLines.length * 4.2 +
        flagLines.length * 3.9 +
        (exampleLines.length > 0 ? exampleLines.length * 4 + 2 : 0) +
        4.5;

      advanceColumnOrPage(Math.min(estHeight, 56));
      const x = getColX();

      doc.setFont('courier', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(28, 25, 23);
      doc.text(entry.command, x, y);
      y += 4.3;

      doc.setFont('courier', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(87, 83, 78);
      for (const sLine of syntaxLines) {
        advanceColumnOrPage(4.5);
        doc.text(sLine, getColX(), y);
        y += 3.9;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(41, 37, 36);
      for (const dLine of descLines) {
        advanceColumnOrPage(4.6);
        doc.text(dLine, getColX(), y);
        y += 4.2;
      }

      if (flagLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(87, 83, 78);
        for (const fLine of flagLines) {
          advanceColumnOrPage(4.3);
          doc.text(fLine, getColX() + 1.5, y);
          y += 3.9;
        }
      }

      if (exampleLines.length > 0) {
        y += 0.8;
        doc.setFont('courier', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(154, 52, 18);
        for (const exLine of exampleLines) {
          advanceColumnOrPage(4.5);
          doc.text(exLine, getColX() + 1.5, y);
          y += 4.0;
        }
      }

      y += 3.8;
    }

    y += 3;
  }

  // Stamp page numbers across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(120, 113, 108);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth / 2, pageHeight - 9, { align: 'center' });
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
