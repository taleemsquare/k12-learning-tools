import type { Question } from "@taleemsquare/math-engine";
import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import { defaultColumns, type RenderOptions } from "./render-html.js";
import type { Worksheet } from "./worksheet.js";

const SIZES = { letter: [612, 792], a4: [595.28, 841.89] } as const;
const NAVY = rgb(0.075, 0.165, 0.275);
const GREY = rgb(0.39, 0.45, 0.55);
const RULE = rgb(0.58, 0.64, 0.72);

const REPLACEMENTS: Record<string, string> = {
  "−": "-",
  "–": "-",
  "—": "-",
  "‘": "'",
  "’": "'",
  "“": '"',
  "”": '"',
  "≤": "<=",
  "≥": ">=",
  "≠": "!=",
  "≈": "~",
  "√": "sqrt",
  "∛": "cbrt",
  π: "pi",
  θ: "theta",
  Δ: "change in ",
  "′": "'",
  "…": "...",
  "⅓": "1/3",
  "⁻¹": "^-1",
  "⁰": "^0",
  "⁴": "^4",
  "⁵": "^5",
  "⁶": "^6",
  "⁷": "^7",
  "⁸": "^8",
  "⁹": "^9",
  ⁿ: "^n",
  "⁻": "^-",
  ₙ: "n",
  "₁": "1",
  "₂": "2",
  "✓": "(ok)",
};

/**
 * The 14 standard PDF fonts only cover Windows-1252 (WinAnsi). This maps the
 * maths symbols the generators use onto safe equivalents (π -> pi, √ -> sqrt,
 * − -> -) and drops anything else that cannot be encoded, so PDF output never fails.
 */
export function toWinAnsi(text: string): string {
  let out = text;
  for (const [k, v] of Object.entries(REPLACEMENTS)) out = out.split(k).join(v);
  // Keep printable ASCII and the Latin-1 supplement (×, ÷, ², ³, ½, °, ·, £ ...).
  return out.replace(/[^\x20-\x7e -ÿ\n]/g, "?");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = toWinAnsi(text).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= width || !line) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface Ctx {
  doc: PDFDocument;
  regular: PDFFont;
  bold: PDFFont;
  size: readonly [number, number];
  margin: number;
  page: PDFPage;
  y: number;
  footer: string;
  pages: PDFPage[];
}

function newPage(ctx: Ctx, title: string, ws: Worksheet): void {
  const page = ctx.doc.addPage([...ctx.size] as [number, number]);
  ctx.pages.push(page);
  ctx.page = page;
  const [w, h] = ctx.size;
  let y = h - ctx.margin;
  // Shrink a long title to fit one line; if it still does not fit, use two lines and move the rest down.
  const titleWidth = w - ctx.margin * 2 - 200;
  let size = 17;
  while (size > 13 && ctx.bold.widthOfTextAtSize(toWinAnsi(title), size) > titleWidth) size -= 0.5;
  const titleLines = wrap(title, ctx.bold, size, titleWidth).slice(0, 2);
  titleLines.forEach((line, i) =>
    page.drawText(line, {
      x: ctx.margin,
      y: y - 16 - i * (size + 3),
      size,
      font: ctx.bold,
      color: NAVY,
    }),
  );
  const extra = (titleLines.length - 1) * (size + 3);
  page.drawText(toWinAnsi(ws.subtitle), {
    x: ctx.margin,
    y: y - 32 - extra,
    size: 9.5,
    font: ctx.regular,
    color: GREY,
  });
  // Right-align the ID and shrink it to fit, so long multi-topic IDs are never cut off.
  const id = toWinAnsi(ws.id);
  const idSize = Math.max(5, Math.min(8, (8 * 190) / ctx.bold.widthOfTextAtSize(id, 8)));
  const idWidth = ctx.bold.widthOfTextAtSize(id, idSize);
  const labelWidth = ctx.regular.widthOfTextAtSize("Worksheet ID", 8);
  page.drawText("Worksheet ID", {
    x: w - ctx.margin - labelWidth,
    y: y - 14,
    size: 8,
    font: ctx.regular,
    color: GREY,
  });
  page.drawText(id, {
    x: w - ctx.margin - idWidth,
    y: y - 26,
    size: idSize,
    font: ctx.bold,
    color: NAVY,
  });
  y -= 40 + extra;
  page.drawLine({
    start: { x: ctx.margin, y },
    end: { x: w - ctx.margin, y },
    thickness: 1.5,
    color: NAVY,
  });
  ctx.y = y - 18;
}

function ensureSpace(ctx: Ctx, needed: number, title: string, ws: Worksheet): void {
  if (ctx.y - needed < ctx.margin + 24) newPage(ctx, title, ws);
}

function drawFooters(ctx: Ctx): void {
  const [w] = ctx.size;
  ctx.pages.forEach((page, i) => {
    const label = `${ctx.footer ? `${ctx.footer}   ` : ""}Page ${i + 1} of ${ctx.pages.length}`;
    const text = toWinAnsi(label);
    const width = ctx.regular.widthOfTextAtSize(text, 8);
    page.drawText(text, {
      x: (w - width) / 2,
      y: ctx.margin - 14,
      size: 8,
      font: ctx.regular,
      color: GREY,
    });
  });
}

function questionHeight(q: Question, ctx: Ctx, colWidth: number): number {
  const lines = wrap(q.prompt, ctx.regular, 11, colWidth - 22).length;
  return lines * 14 + (q.kind === "choice" ? 20 : 26) + 10;
}

/** Renders the worksheet (and optionally answer key and solutions) to PDF bytes. */
export async function renderWorksheetPdf(
  ws: Worksheet,
  options: RenderOptions = {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(toWinAnsi(`${ws.title} (${ws.id})`));
  doc.setSubject("Math worksheet");
  doc.setProducer("@taleemsquare/worksheet-generator");
  doc.setCreator("@taleemsquare/worksheet-generator");
  const ctx: Ctx = {
    doc,
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    size: SIZES[options.paper ?? "letter"],
    margin: 42,
    page: undefined as unknown as PDFPage,
    y: 0,
    footer: [options.footerText, options.footerUrl?.replace(/^https:\/\//, "")]
      .filter(Boolean)
      .join(" · "),
    pages: [],
  };
  const [w] = ctx.size;
  const usable = w - ctx.margin * 2;
  const columns = options.columns ?? defaultColumns(ws.questions);
  const gap = 24;
  const colWidth = columns === 2 ? (usable - gap) / 2 : usable;

  newPage(ctx, ws.title, ws);
  if (options.showNameLine !== false) {
    const half = (usable - 20) / 2;
    ctx.page.drawText("Name:", {
      x: ctx.margin,
      y: ctx.y,
      size: 10.5,
      font: ctx.regular,
      color: NAVY,
    });
    ctx.page.drawLine({
      start: { x: ctx.margin + 36, y: ctx.y - 2 },
      end: { x: ctx.margin + half, y: ctx.y - 2 },
      thickness: 0.6,
      color: RULE,
    });
    ctx.page.drawText("Date:", {
      x: ctx.margin + half + 20,
      y: ctx.y,
      size: 10.5,
      font: ctx.regular,
      color: NAVY,
    });
    ctx.page.drawLine({
      start: { x: ctx.margin + half + 52, y: ctx.y - 2 },
      end: { x: w - ctx.margin, y: ctx.y - 2 },
      thickness: 0.6,
      color: RULE,
    });
    ctx.y -= 28;
  }

  // Lay questions out row by row so two-column rows stay aligned.
  for (let i = 0; i < ws.questions.length; i += columns) {
    const row = ws.questions.slice(i, i + columns);
    const rowHeight = Math.max(...row.map((q) => questionHeight(q, ctx, colWidth)));
    ensureSpace(ctx, rowHeight, ws.title, ws);
    row.forEach((q, c) => {
      const x = ctx.margin + c * (colWidth + gap);
      let y = ctx.y;
      ctx.page.drawText(`${i + c + 1}.`, { x, y, size: 11, font: ctx.bold, color: NAVY });
      for (const line of wrap(q.prompt, ctx.regular, 11, colWidth - 22)) {
        ctx.page.drawText(line, { x: x + 22, y, size: 11, font: ctx.regular, color: NAVY });
        y -= 14;
      }
      if (q.kind === "choice" && q.choices) {
        const text = q.choices
          .map((ch, k) => `(${String.fromCharCode(65 + k)}) ${ch}`)
          .join("     ");
        ctx.page.drawText(toWinAnsi(text), {
          x: x + 22,
          y: y - 4,
          size: 10.5,
          font: ctx.regular,
          color: NAVY,
          maxWidth: colWidth - 22,
        });
      } else {
        ctx.page.drawLine({
          start: { x: x + 22, y: y - 12 },
          end: { x: x + Math.min(colWidth, 260), y: y - 12 },
          thickness: 0.6,
          color: RULE,
        });
      }
    });
    ctx.y -= rowHeight;
  }

  if (options.includeAnswerKey !== false) {
    const title = `${ws.title}: answer key`;
    newPage(ctx, title, ws);
    const keyCols = 3;
    const keyWidth = (usable - gap * (keyCols - 1)) / keyCols;
    const perCol = Math.ceil(ws.questions.length / keyCols);
    const top = ctx.y;
    let lowest = top;
    ws.questions.forEach((q, i) => {
      const col = Math.floor(i / perCol);
      const rowIndex = i % perCol;
      const x = ctx.margin + col * (keyWidth + gap);
      const y = top - rowIndex * 18;
      ctx.page.drawText(toWinAnsi(`${i + 1}.  ${q.answer}`), {
        x,
        y,
        size: 10.5,
        font: ctx.regular,
        color: NAVY,
        maxWidth: keyWidth,
      });
      lowest = Math.min(lowest, y);
    });
    ctx.y = lowest - 24;
  }

  if (options.includeSolutions) {
    const title = `${ws.title}: worked solutions`;
    newPage(ctx, title, ws);
    ws.questions.forEach((q, i) => {
      const lines: Array<{ text: string; font: PDFFont; size: number; indent: number }> = [];
      wrap(`${i + 1}. ${q.prompt}`, ctx.bold, 10.5, usable).forEach((t) =>
        lines.push({ text: t, font: ctx.bold, size: 10.5, indent: 0 }),
      );
      for (const s of q.solution) {
        wrap(s.text, ctx.regular, 10, usable - 14).forEach((t) =>
          lines.push({ text: t, font: ctx.regular, size: 10, indent: 14 }),
        );
        if (s.math) {
          for (const part of s.math.split("\n")) {
            wrap(part, ctx.regular, 10, usable - 28).forEach((t) =>
              lines.push({ text: t, font: ctx.regular, size: 10, indent: 28 }),
            );
          }
        }
      }
      wrap(`Answer: ${q.answer}`, ctx.bold, 10, usable - 14).forEach((t) =>
        lines.push({ text: t, font: ctx.bold, size: 10, indent: 14 }),
      );
      ensureSpace(ctx, lines.length * 13 + 10, title, ws);
      for (const l of lines) {
        ctx.page.drawText(l.text, {
          x: ctx.margin + l.indent,
          y: ctx.y,
          size: l.size,
          font: l.font,
          color: NAVY,
        });
        ctx.y -= 13;
      }
      ctx.y -= 10;
    });
  }

  drawFooters(ctx);
  return doc.save();
}
