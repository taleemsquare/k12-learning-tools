import type { AssessmentResult } from "@taleemsquare/assessment";
import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import { BAND_COLOR, buildReport, type ReportOptions } from "./index.js";

const SIZES = { letter: [612, 792], a4: [595.28, 841.89] } as const;
const NAVY = rgb(0.075, 0.165, 0.275);
const GREY = rgb(0.39, 0.45, 0.55);

function hexRgb(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Keeps text inside the WinAnsi range of the standard PDF fonts. */
export function pdfSafe(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—−]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x20-\x7e -ÿ]/g, "?");
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = pdfSafe(text).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (!line || font.widthOfTextAtSize(next, size) <= width) line = next;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** The same report as a PDF (vector text, standard fonts, no images). */
export async function renderReportPdf(
  result: AssessmentResult,
  options: ReportOptions = {},
): Promise<Uint8Array> {
  const m = buildReport(result, options);
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`${m.title} - report`));
  doc.setProducer("@taleemsquare/report-generator");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [W, H] = SIZES[options.paper ?? "letter"];
  const margin = 44;
  const width = W - margin * 2;
  let page: PDFPage = doc.addPage([W, H]);
  let y = H - margin;
  const ensure = (h: number) => {
    if (y - h < margin + 20) {
      page = doc.addPage([W, H]);
      y = H - margin;
    }
  };
  const text = (
    t: string,
    opts: {
      size?: number;
      font?: PDFFont;
      color?: ReturnType<typeof rgb>;
      indent?: number;
      gap?: number;
    } = {},
  ) => {
    const size = opts.size ?? 10.5;
    const font = opts.font ?? regular;
    for (const line of wrap(t, font, size, width - (opts.indent ?? 0))) {
      ensure(size + 4);
      page.drawText(line, {
        x: margin + (opts.indent ?? 0),
        y,
        size,
        font,
        color: opts.color ?? NAVY,
      });
      y -= size + 4;
    }
    y -= opts.gap ?? 4;
  };

  text(m.title, { size: 18, font: bold, gap: 2 });
  text(`${m.learner} · ${m.date}`.replace("·", "-"), { size: 10, color: GREY, gap: 10 });
  text(m.summary, { size: 11, gap: 14 });
  text("Skill by skill", { size: 13, font: bold, gap: 6 });
  for (const s of m.skills) {
    ensure(46);
    page.drawText(pdfSafe(s.label), {
      x: margin,
      y,
      size: 11,
      font: bold,
      color: NAVY,
      maxWidth: width - 170,
    });
    const badge = pdfSafe(`${s.bandLabel}  (${s.score})`);
    const bw = bold.widthOfTextAtSize(badge, 9) + 12;
    page.drawRectangle({
      x: W - margin - bw,
      y: y - 3,
      width: bw,
      height: 14,
      color: hexRgb(BAND_COLOR[s.band]),
    });
    page.drawText(badge, {
      x: W - margin - bw + 6,
      y: y + 1,
      size: 9,
      font: bold,
      color: rgb(1, 1, 1),
    });
    y -= 16;
    text(s.recommendation, { size: 10, indent: 10, gap: 8 });
  }
  y -= 6;
  text("Next steps", { size: 13, font: bold, gap: 6 });
  for (const n of m.nextSteps) text(`- ${n}`, { size: 10.5, indent: 6 });
  if (m.parentNextSteps) {
    const p = m.parentNextSteps;
    y -= 8;
    text(`${p.heading} (optional guide)`, { size: 13, font: bold, gap: 6 });
    for (const t of p.meaning) text(t, { size: 10.5, gap: 6 });
    if (p.practice.length) {
      text(p.practiceHeading, { size: 11, font: bold, gap: 4 });
      for (const x of p.practice) text(`- ${x.label}: ${x.url}`, { size: 9.5, indent: 6, gap: 2 });
    }
    if (p.tutoringLink) {
      y -= 4;
      text(`${p.tutoringLink.label}: ${p.tutoringLink.url}`, { size: 10, font: bold, gap: 2 });
      text(p.tutoringLink.disclosure, { size: 9, color: GREY });
    }
  }
  if (m.resources.length) {
    y -= 8;
    text(m.resourcesHeading, { size: 13, font: bold, gap: 6 });
    for (const r of m.resources)
      text(`- ${r.title}: ${r.url}${r.description ? ` (${r.description})` : ""}`, {
        size: 10,
        indent: 6,
      });
  }
  y -= 8;
  text("How this was scored", { size: 12, font: bold, gap: 4 });
  for (const h of m.howScored) text(`- ${h}`, { size: 9, color: GREY, indent: 6, gap: 2 });
  y -= 4;
  text(`Please note: ${m.disclaimer}`, { size: 9, color: GREY });
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const label = pdfSafe(`${m.footer ? `${m.footer}   ` : ""}Page ${i + 1} of ${pages.length}`);
    p.drawText(label, {
      x: (W - regular.widthOfTextAtSize(label, 8)) / 2,
      y: margin - 18,
      size: 8,
      font: regular,
      color: GREY,
    });
  });
  return doc.save();
}
