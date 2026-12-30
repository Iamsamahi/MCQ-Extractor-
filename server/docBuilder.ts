import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertMillimetersToTwip,
} from 'docx';
import type { McqOptions, PaperSettings, QuestionBlock } from '../src/types.ts';
import {
  buildAnswerKey,
  countTotalQuestions,
  formatSourceRef,
  formatStimulusHeader,
  getRomanLabel,
  toBengaliNumber,
} from '../src/utils/bengali.ts';

const BENGALI_FONT = 'Noto Sans Bengali';

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function bnRun(
  text: string,
  options: { bold?: boolean; italics?: boolean; size?: number; color?: string } = {}
): TextRun {
  return new TextRun({
    text,
    bold: options.bold ?? false,
    italics: options.italics ?? false,
    size: options.size ?? 20, // 10pt in half-points
    color: options.color ?? '17202B',
    font: {
      ascii: BENGALI_FONT,
      hAnsi: BENGALI_FONT,
      cs: BENGALI_FONT,
      eastAsia: BENGALI_FONT,
    },
  });
}

function buildOptionsTable(options: McqOptions, fontSize: number): Table {
  const cell = (label: string, value: string): TableCell =>
    new TableCell({
      width: { size: 50, type: WidthType.PERCENTAGE },
      borders: NO_BORDER,
      margins: { top: 20, bottom: 20, left: 40, right: 60 },
      children: [
        new Paragraph({
          spacing: { before: 10, after: 10 },
          children: [
            bnRun(`${label}. `, { bold: true, size: fontSize }),
            bnRun(value, { size: fontSize }),
          ],
        }),
      ],
    });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDER,
    rows: [
      new TableRow({
        children: [cell('ক', options.ক), cell('খ', options.খ)],
      }),
      new TableRow({
        children: [cell('গ', options.গ), cell('ঘ', options.ঘ)],
      }),
    ],
  });
}

function buildHeaderChildren(
  settings: PaperSettings,
  totalQuestions: number
): (Paragraph | Table)[] {
  const items: (Paragraph | Table)[] = [];

  if (settings.institution.trim()) {
    items.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [
          bnRun(settings.institution.trim(), {
            bold: true,
            size: 28,
            color: '17202B',
          }),
        ],
      })
    );
  }

  items.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        bnRun(settings.title.trim() || 'বহুনির্বাচনি অভীক্ষা', {
          bold: true,
          size: 26,
          color: '0F5C4D',
        }),
      ],
    })
  );

  const subParts: string[] = [];
  if (settings.classLevel.trim()) subParts.push(`শ্রেণি: ${settings.classLevel.trim()}`);
  if (settings.subject.trim()) subParts.push(`বিষয়: ${settings.subject.trim()}`);
  if (subParts.length > 0) {
    items.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [
          bnRun(subParts.join('  |  '), {
            bold: true,
            size: 20,
            color: '334155',
          }),
        ],
      })
    );
  }

  const fullMarksText =
    settings.fullMarks.trim() || toBengaliNumber(totalQuestions);

  items.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 6, color: '17202B' },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: '17202B' },
        left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
        insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 34, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              margins: { top: 60, bottom: 60, left: 0, right: 60 },
              children: [
                new Paragraph({
                  children: [
                    bnRun(`সময়: ${settings.duration.trim() || '৩০ মিনিট'}`, {
                      bold: true,
                      size: 19,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 32, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              margins: { top: 60, bottom: 60, left: 40, right: 40 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    bnRun(`মোট প্রশ্ন: ${toBengaliNumber(totalQuestions)}`, {
                      size: 19,
                      color: '4C5B6D',
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 34, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              margins: { top: 60, bottom: 60, left: 60, right: 0 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    bnRun(`পূর্ণমান: ${fullMarksText}`, {
                      bold: true,
                      size: 19,
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  if (settings.showInstructions && settings.instructionText.trim()) {
    items.push(
      new Paragraph({
        spacing: { before: 80, after: 120 },
        children: [
          bnRun(settings.instructionText.trim(), {
            italics: true,
            size: 18,
            color: '4C5B6D',
          }),
        ],
      })
    );
  } else {
    items.push(new Paragraph({ spacing: { before: 80, after: 40 }, children: [] }));
  }

  return items;
}

function buildQuestionChildren(
  blocks: QuestionBlock[],
  settings: PaperSettings
): (Paragraph | Table)[] {
  const children: (Paragraph | Table)[] = [];
  const fontSize = settings.columns === 2 ? 19 : 21;
  let qNumber = 1;

  for (const block of blocks) {
    if (block.type === 'simple') {
      const currentNum = qNumber++;
      const refText = settings.includeSourcePage
        ? formatSourceRef(block.sourcePage, block.sourceQuestionNo)
        : '';
      const metaSuffix = refText ? `  [${refText}]` : '';
      children.push(
        new Paragraph({
          spacing: { before: 110, after: 30 },
          keepNext: true,
          children: [
            bnRun(`${toBengaliNumber(currentNum)}। `, { bold: true, size: fontSize }),
            bnRun(block.stem, { bold: true, size: fontSize }),
            ...(metaSuffix
              ? [bnRun(metaSuffix, { size: fontSize - 3, color: '5C6B7C' })]
              : []),
          ],
        })
      );
      children.push(buildOptionsTable(block.options, fontSize));
    } else if (block.type === 'multiple') {
      const currentNum = qNumber++;
      const refText = settings.includeSourcePage
        ? formatSourceRef(block.sourcePage, block.sourceQuestionNo)
        : '';
      const metaSuffix = refText ? `  [${refText}]` : '';
      children.push(
        new Paragraph({
          spacing: { before: 110, after: 25 },
          keepNext: true,
          children: [
            bnRun(`${toBengaliNumber(currentNum)}। `, { bold: true, size: fontSize }),
            bnRun(block.stem, { bold: true, size: fontSize }),
            ...(metaSuffix
              ? [bnRun(metaSuffix, { size: fontSize - 3, color: '5C6B7C' })]
              : []),
          ],
        })
      );

      block.statements.forEach((stmt, idx) => {
        children.push(
          new Paragraph({
            indent: { left: convertMillimetersToTwip(5) },
            spacing: { before: 15, after: 15 },
            keepNext: true,
            children: [
              bnRun(`${getRomanLabel(idx)}. `, { bold: true, size: fontSize }),
              bnRun(stmt, { size: fontSize }),
            ],
          })
        );
      });

      children.push(
        new Paragraph({
          spacing: { before: 25, after: 25 },
          keepNext: true,
          children: [
            bnRun(block.closingPrompt || 'নিচের কোনটি সঠিক?', {
              bold: true,
              size: fontSize,
            }),
          ],
        })
      );
      children.push(buildOptionsTable(block.options, fontSize));
    } else {
      const startNum = qNumber;
      const headerLine = formatStimulusHeader(startNum, block.questions.length);

      children.push(
        new Paragraph({
          spacing: { before: 140, after: 40 },
          keepNext: true,
          children: [
            bnRun(headerLine, {
              bold: true,
              italics: true,
              size: fontSize,
              color: '0F5C4D',
            }),
          ],
        })
      );

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
          },
          rows: [
            new TableRow({
              cantSplit: true,
              children: [
                new TableCell({
                  width: { size: 100, type: WidthType.PERCENTAGE },
                  shading: {
                    type: ShadingType.CLEAR,
                    fill: 'F5F7FA',
                    color: 'auto',
                  },
                  margins: { top: 80, bottom: 80, left: 110, right: 110 },
                  children: [
                    new Paragraph({
                      spacing: { before: 10, after: 10 },
                      children: [bnRun(block.stimulus, { size: fontSize })],
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );

      for (const sub of block.questions) {
        const subNum = qNumber++;
        const subRef = settings.includeSourcePage
          ? formatSourceRef(
              sub.sourcePage ?? block.sourcePage,
              sub.sourceQuestionNo ?? block.sourceQuestionNo
            )
          : '';
        children.push(
          new Paragraph({
            spacing: { before: 80, after: 25 },
            keepNext: true,
            children: [
              bnRun(`${toBengaliNumber(subNum)}। `, { bold: true, size: fontSize }),
              bnRun(sub.stem, { bold: true, size: fontSize }),
              ...(subRef
                ? [bnRun(`  [${subRef}]`, { size: fontSize - 3, color: '5C6B7C' })]
                : []),
            ],
          })
        );
        if (sub.statements && sub.statements.length > 0) {
          sub.statements.forEach((stmt, idx) => {
            children.push(
              new Paragraph({
                indent: { left: convertMillimetersToTwip(5) },
                spacing: { before: 12, after: 12 },
                keepNext: true,
                children: [
                  bnRun(`${getRomanLabel(idx)}. `, { bold: true, size: fontSize }),
                  bnRun(stmt, { size: fontSize }),
                ],
              })
            );
          });
          if (sub.closingPrompt) {
            children.push(
              new Paragraph({
                spacing: { before: 20, after: 20 },
                keepNext: true,
                children: [
                  bnRun(sub.closingPrompt, { bold: true, size: fontSize }),
                ],
              })
            );
          }
        }
        children.push(buildOptionsTable(sub.options, fontSize));
      }
    }
  }

  return children;
}

function buildAnswerKeyChildren(
  blocks: QuestionBlock[],
  settings: PaperSettings
): (Paragraph | Table)[] {
  const entries = buildAnswerKey(blocks);
  const children: (Paragraph | Table)[] = [
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        bnRun('উত্তরমালা', { bold: true, size: 26, color: '0F5C4D' }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      children: [
        bnRun(`${settings.title.trim() || 'বহুনির্বাচনি অভীক্ষা'} — মোট ${toBengaliNumber(entries.length)}টি প্রশ্ন`, {
          size: 19,
          color: '4C5B6D',
        }),
      ],
    }),
  ];

  const colsPerRow = 5;
  const rows: TableRow[] = [];
  for (let i = 0; i < entries.length; i += colsPerRow) {
    const slice = entries.slice(i, i + colsPerRow);
    const cells: TableCell[] = slice.map(
      (e) =>
        new TableCell({
          width: { size: 20, type: WidthType.PERCENTAGE },
          shading: {
            type: ShadingType.CLEAR,
            fill: 'F8FAFC',
            color: 'auto',
          },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: 'DCE1E7' },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: 'DCE1E7' },
            left: { style: BorderStyle.SINGLE, size: 4, color: 'DCE1E7' },
            right: { style: BorderStyle.SINGLE, size: 4, color: 'DCE1E7' },
          },
          margins: { top: 60, bottom: 60, left: 70, right: 70 },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                bnRun(`${toBengaliNumber(e.number)}. `, { bold: true, size: 20 }),
                bnRun(e.correct, { bold: true, size: 20, color: '0F5C4D' }),
              ],
            }),
          ],
        })
    );
    while (cells.length < colsPerRow) {
      cells.push(
        new TableCell({
          width: { size: 20, type: WidthType.PERCENTAGE },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: 'DCE1E7' },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: 'DCE1E7' },
            left: { style: BorderStyle.SINGLE, size: 4, color: 'DCE1E7' },
            right: { style: BorderStyle.SINGLE, size: 4, color: 'DCE1E7' },
          },
          children: [new Paragraph({ children: [] })],
        })
      );
    }
    rows.push(new TableRow({ children: cells }));
  }

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows,
    })
  );

  if (settings.includeExplanations || settings.includeSourcePage) {
    const withNotes = entries.filter(
      (e) =>
        (settings.includeExplanations && e.explanation) ||
        (settings.includeSourcePage && (e.sourcePage || e.sourceQuestionNo))
    );
    if (withNotes.length > 0) {
      children.push(
        new Paragraph({
          spacing: { before: 220, after: 80 },
          children: [
            bnRun('সংক্ষিপ্ত ব্যাখ্যা ও উৎস (পৃষ্ঠা/প্রশ্ন)', {
              bold: true,
              size: 22,
              color: '17202B',
            }),
          ],
        })
      );
      for (const e of withNotes) {
        const parts: string[] = [];
        if (settings.includeExplanations && e.explanation) parts.push(e.explanation);
        const refText = settings.includeSourcePage
          ? formatSourceRef(e.sourcePage, e.sourceQuestionNo)
          : '';
        if (refText) parts.push(`[${refText}]`);
        children.push(
          new Paragraph({
            spacing: { before: 30, after: 30 },
            children: [
              bnRun(`${toBengaliNumber(e.number)}. [${e.correct}] `, {
                bold: true,
                size: 18,
                color: '0F5C4D',
              }),
              bnRun(parts.join(' '), { size: 18, color: '334155' }),
            ],
          })
        );
      }
    }
  }

  return children;
}

export async function buildDocxBuffer(
  blocks: QuestionBlock[],
  settings: PaperSettings
): Promise<Buffer> {
  const totalQuestions = countTotalQuestions(blocks);
  const margin = convertMillimetersToTwip(14);

  const sections = [
    {
      properties: {
        page: {
          size: {
            width: convertMillimetersToTwip(210),
            height: convertMillimetersToTwip(297),
          },
          margin: { top: margin, right: margin, bottom: margin, left: margin },
        },
        ...(settings.columns === 2
          ? {
              column: {
                count: 2,
                space: convertMillimetersToTwip(7),
                separate: true,
              },
            }
          : {}),
      },
      children: [
        ...buildHeaderChildren(settings, totalQuestions),
        ...buildQuestionChildren(blocks, settings),
      ],
    },
  ];

  // Wait: put header in its own single-column section when 2-column mode is chosen!
  const finalSections =
    settings.columns === 2
      ? [
          {
            properties: {
              page: {
                size: {
                  width: convertMillimetersToTwip(210),
                  height: convertMillimetersToTwip(297),
                },
                margin: { top: margin, right: margin, bottom: convertMillimetersToTwip(4), left: margin },
              },
            },
            children: buildHeaderChildren(settings, totalQuestions),
          },
          {
            properties: {
              type: 'continuous' as const,
              page: {
                size: {
                  width: convertMillimetersToTwip(210),
                  height: convertMillimetersToTwip(297),
                },
                margin: { top: margin, right: margin, bottom: margin, left: margin },
              },
              column: {
                count: 2,
                space: convertMillimetersToTwip(7),
                separate: true,
              },
            },
            children: buildQuestionChildren(blocks, settings),
          },
        ]
      : sections;

  if (settings.includeAnswerKey) {
    finalSections.push({
      properties: {
        page: {
          size: {
            width: convertMillimetersToTwip(210),
            height: convertMillimetersToTwip(297),
          },
          margin: { top: margin, right: margin, bottom: margin, left: margin },
        },
      },
      children: buildAnswerKeyChildren(blocks, settings),
    });
  }

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: BENGALI_FONT,
            size: 20,
            color: '17202B',
          },
        },
      },
    },
    sections: finalSections,
  });

  return Buffer.from(await Packer.toBuffer(doc));
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildLegacyDocBuffer(
  blocks: QuestionBlock[],
  settings: PaperSettings
): Buffer {
  const totalQuestions = countTotalQuestions(blocks);
  const fullMarksText = settings.fullMarks.trim() || toBengaliNumber(totalQuestions);
  const entries = buildAnswerKey(blocks);

  let qNumber = 1;
  const questionHtmlParts: string[] = [];

  for (const block of blocks) {
    const renderOptions = (opts: McqOptions) => `
      <table class="opts">
        <tr>
          <td><strong>ক.</strong> ${escapeHtml(opts.ক)}</td>
          <td><strong>খ.</strong> ${escapeHtml(opts.খ)}</td>
        </tr>
        <tr>
          <td><strong>গ.</strong> ${escapeHtml(opts.গ)}</td>
          <td><strong>ঘ.</strong> ${escapeHtml(opts.ঘ)}</td>
        </tr>
      </table>`;

    if (block.type === 'simple') {
      const n = qNumber++;
      const refText = settings.includeSourcePage
        ? formatSourceRef(block.sourcePage, block.sourceQuestionNo)
        : '';
      const meta = refText ? ` <span class="meta">[${escapeHtml(refText)}]</span>` : '';
      questionHtmlParts.push(`
        <div class="q-block">
          <p class="stem"><strong>${toBengaliNumber(n)}।</strong> ${escapeHtml(block.stem)}${meta}</p>
          ${renderOptions(block.options)}
        </div>`);
    } else if (block.type === 'multiple') {
      const n = qNumber++;
      const refText = settings.includeSourcePage
        ? formatSourceRef(block.sourcePage, block.sourceQuestionNo)
        : '';
      const meta = refText ? ` <span class="meta">[${escapeHtml(refText)}]</span>` : '';
      const stmts = block.statements
        .map(
          (s, idx) =>
            `<p class="stmt"><strong>${getRomanLabel(idx)}.</strong> ${escapeHtml(s)}</p>`
        )
        .join('');
      questionHtmlParts.push(`
        <div class="q-block">
          <p class="stem"><strong>${toBengaliNumber(n)}।</strong> ${escapeHtml(block.stem)}${meta}</p>
          ${stmts}
          <p class="closing">${escapeHtml(block.closingPrompt || 'নিচের কোনটি সঠিক?')}</p>
          ${renderOptions(block.options)}
        </div>`);
    } else {
      const start = qNumber;
      const header = formatStimulusHeader(start, block.questions.length);
      const subParts = block.questions
        .map((sub) => {
          const n = qNumber++;
          const subRef = settings.includeSourcePage
            ? formatSourceRef(
                sub.sourcePage ?? block.sourcePage,
                sub.sourceQuestionNo ?? block.sourceQuestionNo
              )
            : '';
          const subMeta = subRef
            ? ` <span class="meta">[${escapeHtml(subRef)}]</span>`
            : '';
          const stmts = sub.statements?.length
            ? sub.statements
                .map(
                  (s, idx) =>
                    `<p class="stmt"><strong>${getRomanLabel(idx)}.</strong> ${escapeHtml(s)}</p>`
                )
                .join('') +
              (sub.closingPrompt
                ? `<p class="closing">${escapeHtml(sub.closingPrompt)}</p>`
                : '')
            : '';
          return `
            <div class="sub-q">
              <p class="stem"><strong>${toBengaliNumber(n)}।</strong> ${escapeHtml(sub.stem)}${subMeta}</p>
              ${stmts}
              ${renderOptions(sub.options)}
            </div>`;
        })
        .join('');
      questionHtmlParts.push(`
        <div class="q-block">
          <p class="stim-lead">${escapeHtml(header)}</p>
          <div class="stim-box">${escapeHtml(block.stimulus)}</div>
          ${subParts}
        </div>`);
    }
  }

  let answerHtml = '';
  if (settings.includeAnswerKey) {
    const rows: string[] = [];
    for (let i = 0; i < entries.length; i += 5) {
      const cells = entries
        .slice(i, i + 5)
        .map(
          (e) =>
            `<td><strong>${toBengaliNumber(e.number)}.</strong> <span class="ans">${e.correct}</span></td>`
        );
      while (cells.length < 5) cells.push('<td></td>');
      rows.push(`<tr>${cells.join('')}</tr>`);
    }

    const notesHtml =
      (settings.includeExplanations || settings.includeSourcePage) &&
      entries.some(
        (e) =>
          (settings.includeExplanations && e.explanation) ||
          (settings.includeSourcePage && (e.sourcePage || e.sourceQuestionNo))
      )
        ? `<h3>সংক্ষিপ্ত ব্যাখ্যা ও উৎস (পৃষ্ঠা/প্রশ্ন)</h3>` +
          entries
            .filter(
              (e) =>
                (settings.includeExplanations && e.explanation) ||
                (settings.includeSourcePage && (e.sourcePage || e.sourceQuestionNo))
            )
            .map((e) => {
              const bits: string[] = [];
              if (settings.includeExplanations && e.explanation)
                bits.push(escapeHtml(e.explanation));
              const refText = settings.includeSourcePage
                ? formatSourceRef(e.sourcePage, e.sourceQuestionNo)
                : '';
              if (refText) bits.push(`[${escapeHtml(refText)}]`);
              return `<p class="note"><strong>${toBengaliNumber(e.number)}. [${e.correct}]</strong> ${bits.join(' ')}</p>`;
            })
            .join('')
        : '';

    answerHtml = `
      <br clear="all" style="page-break-before:always" />
      <div class="answer-key">
        <h2>উত্তরমালা</h2>
        <p class="center muted">${escapeHtml(settings.title || 'বহুনির্বাচনি অভীক্ষা')} — মোট ${toBengaliNumber(entries.length)}টি প্রশ্ন</p>
        <table class="ans-grid">${rows.join('')}</table>
        ${notesHtml}
      </div>`;
  }

  const subHeader = [
    settings.classLevel.trim() ? `শ্রেণি: ${escapeHtml(settings.classLevel.trim())}` : '',
    settings.subject.trim() ? `বিষয়: ${escapeHtml(settings.subject.trim())}` : '',
  ]
    .filter(Boolean)
    .join(' | ');

  const html = `\ufeff<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(settings.title || 'বহুনির্বাচনি অভীক্ষা')}</title>
<style>
  @page { size: 210mm 297mm; margin: 14mm; }
  body { font-family: "Noto Sans Bengali", "Kalpurush", "Nirmala UI", sans-serif; color: #17202b; font-size: 10.5pt; line-height: 1.45; }
  .center { text-align: center; }
  .muted { color: #4c5b6d; font-size: 9.5pt; }
  h1 { font-size: 15pt; margin: 0 0 4pt; text-align: center; color: #0f5c4d; }
  h2 { font-size: 14pt; margin: 0 0 4pt; text-align: center; color: #0f5c4d; }
  h3 { font-size: 11pt; margin: 14pt 0 6pt; }
  .inst { font-size: 14pt; font-weight: bold; text-align: center; margin: 0 0 2pt; }
  .meta-bar { width: 100%; border-top: 1pt solid #17202b; border-bottom: 1pt solid #17202b; margin: 6pt 0 8pt; border-collapse: collapse; }
  .meta-bar td { padding: 4pt 0; font-size: 10pt; font-weight: bold; }
  .instruction { font-size: 9pt; color: #4c5b6d; font-style: italic; margin: 0 0 10pt; }
  .q-block { margin-bottom: 9pt; page-break-inside: avoid; }
  .stem { margin: 0 0 2pt; font-weight: bold; }
  .meta { color: #6c7a89; font-weight: normal; font-size: 8.5pt; }
  .stmt { margin: 1pt 0 1pt 14pt; }
  .closing { margin: 2pt 0 2pt; font-weight: bold; }
  .opts { width: 100%; border-collapse: collapse; margin-top: 1pt; }
  .opts td { width: 50%; padding: 1pt 6pt 1pt 2pt; vertical-align: top; }
  .stim-lead { font-weight: bold; font-style: italic; color: #0f5c4d; margin: 6pt 0 3pt; }
  .stim-box { background: #f5f7fa; border: 0.75pt solid #cbd5e1; padding: 6pt 8pt; margin-bottom: 5pt; }
  .sub-q { margin-top: 5pt; }
  .ans-grid { width: 100%; border-collapse: collapse; margin-top: 10pt; }
  .ans-grid td { border: 0.75pt solid #dce1e7; padding: 5pt 6pt; text-align: center; width: 20%; background: #f8fafc; }
  .ans { color: #0f5c4d; font-weight: bold; }
  .note { margin: 3pt 0; font-size: 9.5pt; color: #334155; }
</style>
</head>
<body>
  ${settings.institution.trim() ? `<p class="inst">${escapeHtml(settings.institution.trim())}</p>` : ''}
  <h1>${escapeHtml(settings.title || 'বহুনির্বাচনি অভীক্ষা')}</h1>
  ${subHeader ? `<p class="center"><strong>${subHeader}</strong></p>` : ''}
  <table class="meta-bar">
    <tr>
      <td style="text-align:left;">সময়: ${escapeHtml(settings.duration || '৩০ মিনিট')}</td>
      <td style="text-align:center;">মোট প্রশ্ন: ${toBengaliNumber(totalQuestions)}</td>
      <td style="text-align:right;">পূর্ণমান: ${escapeHtml(fullMarksText)}</td>
    </tr>
  </table>
  ${settings.showInstructions && settings.instructionText.trim() ? `<p class="instruction">${escapeHtml(settings.instructionText.trim())}</p>` : ''}
  ${questionHtmlParts.join('\n')}
  ${answerHtml}
</body>
</html>`;

  return Buffer.from(html, 'utf-8');
}
