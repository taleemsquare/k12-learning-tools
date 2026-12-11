import type { Question } from "@taleemsquare/math-engine";
import type { Worksheet } from "./worksheet.js";

export type Paper = "letter" | "a4";

export interface RenderOptions {
  paper?: Paper;
  /** 1 or 2 question columns. Default 2 for short questions, 1 otherwise. */
  columns?: 1 | 2;
  showNameLine?: boolean;
  includeAnswerKey?: boolean;
  includeSolutions?: boolean;
  /** Small text at the bottom of each page, e.g. your school or website. Plain text only. */
  footerText?: string;
  /** Optional link printed under the footer text (https only). */
  footerUrl?: string;
  /** Page language for screen readers. Default "en". */
  lang?: string;
}

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESC[c] as string);
}

function safeUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function defaultColumns(questions: readonly Question[]): 1 | 2 {
  const longest = Math.max(...questions.map((q) => q.prompt.length));
  return longest <= 48 ? 2 : 1;
}

function choiceLine(q: Question): string {
  if (q.kind !== "choice" || !q.choices) return "";
  return `<div class="choices">${q.choices
    .map(
      (c, i) =>
        `<span class="choice"><span class="letter">${String.fromCharCode(65 + i)}</span> ${escapeHtml(c)}</span>`,
    )
    .join("")}</div>`;
}

const CSS = (paper: Paper) => `
  @page { size: ${paper === "a4" ? "A4" : "letter"}; margin: 14mm 14mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: "Helvetica Neue", Arial, sans-serif; color: #132a46; margin: 0; font-size: 12pt; line-height: 1.45; }
  .sheet { max-width: 190mm; margin: 0 auto; padding: 8mm 0; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #132a46; padding-bottom: 6px; margin-bottom: 14px; gap: 12px; }
  h1 { font-size: 18pt; margin: 0; }
  h2 { font-size: 14pt; margin: 0 0 10px; }
  .sub { color: #475569; font-size: 10pt; margin: 2px 0 0; }
  .meta { text-align: right; font-size: 9pt; color: #475569; }
  .name { display: flex; gap: 18px; font-size: 11pt; margin: 0 0 16px; }
  .name span { flex: 1; border-bottom: 1px solid #94a3b8; padding-bottom: 2px; }
  ol.questions { margin: 0; padding: 0; list-style: none; counter-reset: q; display: grid; gap: 14px 28px; }
  ol.questions.cols-2 { grid-template-columns: 1fr 1fr; }
  ol.questions > li { counter-increment: q; break-inside: avoid; display: grid; grid-template-columns: 2.2em 1fr; }
  ol.questions > li::before { content: counter(q) "."; font-weight: 700; }
  .answer-line { display: block; border-bottom: 1px solid #94a3b8; height: 1.6em; margin-top: 4px; width: 75%; }
  .choices { display: flex; flex-wrap: wrap; gap: 6px 18px; margin-top: 4px; }
  .letter { display: inline-block; min-width: 1.4em; height: 1.4em; border: 1px solid #94a3b8; border-radius: 50%; text-align: center; font-size: 9pt; line-height: 1.35em; }
  .page-break { break-before: page; }
  ol.key { columns: 3; column-gap: 24px; padding-left: 1.6em; }
  ol.key li { break-inside: avoid; margin-bottom: 4px; }
  .solution { break-inside: avoid; margin-bottom: 12px; }
  .solution p { margin: 2px 0; }
  .solution .math { font-family: "Courier New", monospace; background: #f8fafc; padding: 1px 6px; border-radius: 3px; display: inline-block; }
  footer { margin-top: 24px; font-size: 8.5pt; color: #64748b; text-align: center; }
  footer a { color: inherit; }
  @media screen { body { background: #e2e8f0; } .sheet { background: #fff; padding: 14mm; margin: 16px auto; box-shadow: 0 1px 4px rgba(0,0,0,.15); } }
`;

/** Renders a complete, self-contained, printable HTML document (no scripts, no external requests). */
export function renderWorksheetHtml(ws: Worksheet, options: RenderOptions = {}): string {
  const paper = options.paper ?? "letter";
  const columns = options.columns ?? defaultColumns(ws.questions);
  const url = safeUrl(options.footerUrl);
  const footer =
    options.footerText || url
      ? `<footer>${options.footerText ? escapeHtml(options.footerText) : ""}${url ? ` · <a href="${escapeHtml(url)}">${escapeHtml(new URL(url).host + new URL(url).pathname.replace(/\/$/, ""))}</a>` : ""}</footer>`
      : "";
  const header = (title: string) => `
    <header>
      <div><h1>${escapeHtml(title)}</h1><p class="sub">${escapeHtml(ws.subtitle)}</p></div>
      <div class="meta">Worksheet ID<br><strong>${escapeHtml(ws.id)}</strong></div>
    </header>`;
  const questions = ws.questions
    .map(
      (q) =>
        `<li><div>${escapeHtml(q.prompt)}${choiceLine(q)}${q.kind === "choice" ? "" : '<span class="answer-line" aria-hidden="true"></span>'}</div></li>`,
    )
    .join("\n");
  let body = `<section class="sheet">${header(ws.title)}
    ${options.showNameLine === false ? "" : '<div class="name"><span>Name:</span><span>Date:</span></div>'}
    <ol class="questions cols-${columns}">${questions}</ol>${footer}</section>`;
  if (options.includeAnswerKey !== false) {
    body += `<section class="sheet page-break">${header(`${ws.title}: answer key`)}
      <ol class="key">${ws.questions.map((q) => `<li>${escapeHtml(q.answer)}</li>`).join("")}</ol>${footer}</section>`;
  }
  if (options.includeSolutions) {
    body += `<section class="sheet page-break">${header(`${ws.title}: worked solutions`)}
      ${ws.questions
        .map(
          (q, i) =>
            `<div class="solution"><h2>${i + 1}. ${escapeHtml(q.prompt)}</h2>${q.solution
              .map(
                (s) =>
                  `<p>${escapeHtml(s.text)}${s.math ? ` <span class="math">${escapeHtml(s.math)}</span>` : ""}</p>`,
              )
              .join("")}<p><strong>Answer: ${escapeHtml(q.answer)}</strong></p></div>`,
        )
        .join("")}${footer}</section>`;
  }
  return `<!DOCTYPE html>
<html lang="${escapeHtml(options.lang ?? "en")}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(ws.title)} (${escapeHtml(ws.id)})</title>
<style>${CSS(paper)}</style>
</head>
<body>
${body}
</body>
</html>`;
}
