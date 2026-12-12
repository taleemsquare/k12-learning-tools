/**
 * @taleemsquare/report-generator
 *
 * Turns an assessment result into a parent-friendly report, as self-contained
 * HTML or as a PDF. Reports are built entirely on the device: nothing is
 * uploaded, stored or tracked, and no name is needed (the default label is
 * "Your child").
 */
import {
  type AssessmentResult,
  type Band,
  buildNextSteps,
  type NextStepsOptions,
  type NextStepsSection,
} from "@taleemsquare/assessment";

export interface ReportResource {
  title: string;
  /** https links only; anything else is dropped. */
  url: string;
  description?: string;
}

export interface ReportOptions {
  /** How to refer to the learner. Avoid full names; the default is "Your child". */
  learnerLabel?: string;
  /** Date shown on the report (ISO YYYY-MM-DD). Default: today. */
  date?: string;
  /** Optional adult-facing links, e.g. practice pages or support services. */
  resources?: readonly ReportResource[];
  /** Heading for the resources section. */
  resourcesHeading?: string;
  /** Small footer line, e.g. "Prepared with free tools from …". */
  footerText?: string;
  paper?: "letter" | "a4";
  /**
   * Adds the optional, clearly labelled "Next steps for parents" section: what the gaps mean,
   * free practice links and, only if `tutoringHelp.enabled` is true, one tutoring link.
   * Pass `true` for the free-practice version with no tutoring link. Default: no section.
   */
  parentNextSteps?: boolean | NextStepsOptions;
}

export const BAND_LABEL: Record<Band, string> = {
  secure: "Secure",
  developing: "Developing",
  "needs-practice": "Needs practice",
  "not-enough-evidence": "Not enough answers yet",
};

export const BAND_COLOR: Record<Band, string> = {
  secure: "#15803d",
  developing: "#b45309",
  "needs-practice": "#b91c1c",
  "not-enough-evidence": "#64748b",
};

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ESC[c] as string);
const pct = (x: number) => `${Math.round(x * 100)}%`;

function safeResources(list: readonly ReportResource[] | undefined): ReportResource[] {
  return (list ?? []).filter((r) => {
    try {
      return new URL(r.url).protocol === "https:";
    } catch {
      return false;
    }
  });
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface ReportModel {
  title: string;
  learner: string;
  date: string;
  summary: string;
  skills: Array<{
    label: string;
    score: string;
    band: Band;
    bandLabel: string;
    recommendation: string;
  }>;
  strengths: string[];
  needsPractice: string[];
  nextSteps: string[];
  /** Null unless `parentNextSteps` was set. */
  parentNextSteps: NextStepsSection | null;
  resources: ReportResource[];
  resourcesHeading: string;
  howScored: string[];
  disclaimer: string;
  footer: string;
}

/** The report content as plain data, for custom rendering (React, email, print). */
export function buildReport(result: AssessmentResult, options: ReportOptions = {}): ReportModel {
  const learner = (options.learnerLabel ?? "Your child").trim().slice(0, 40) || "Your child";
  const answered = result.totalAttempted;
  const summary =
    answered === 0
      ? `${learner} has not answered any questions yet.`
      : `${learner} answered ${result.totalCorrect} of ${answered} questions correctly (${pct(result.overallAccuracy)}). ` +
        (result.strengths.length
          ? `Strongest areas: ${result.strengths.slice(0, 3).join(", ")}. `
          : "") +
        (result.needsPractice.length
          ? `Areas to practise: ${result.needsPractice.slice(0, 3).join(", ")}.`
          : "No skill was in the “needs practice” band.");
  return {
    title: result.title,
    learner,
    date: options.date ?? today(),
    summary,
    skills: result.skills.map((s) => ({
      label: s.label,
      score: s.attempted ? `${s.correct}/${s.attempted}` : "–",
      band: s.band,
      bandLabel: BAND_LABEL[s.band],
      recommendation: s.recommendation,
    })),
    strengths: result.strengths,
    needsPractice: result.needsPractice,
    nextSteps: result.nextSteps,
    parentNextSteps: options.parentNextSteps
      ? buildNextSteps(result, options.parentNextSteps === true ? {} : options.parentNextSteps)
      : null,
    resources: safeResources(options.resources),
    resourcesHeading: options.resourcesHeading ?? "Helpful resources for parents",
    howScored: [
      result.scoring.secure,
      result.scoring.developing,
      result.scoring.needsPractice,
      result.scoring.adaptive,
    ],
    disclaimer: result.disclaimer,
    footer: options.footerText ?? "",
  };
}

/** A self-contained, printable HTML report (no scripts, no external requests). */
export function renderReportHtml(result: AssessmentResult, options: ReportOptions = {}): string {
  const m = buildReport(result, options);
  const rows = m.skills
    .map(
      (s) =>
        `<tr><td>${esc(s.label)}</td><td class="num">${esc(s.score)}</td><td><span class="band" style="--c:${BAND_COLOR[s.band]}">${esc(s.bandLabel)}</span></td><td>${esc(s.recommendation)}</td></tr>`,
    )
    .join("");
  const list = (items: string[]) =>
    items.length
      ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`
      : "<p>None yet.</p>";
  const resources = m.resources.length
    ? `<section><h2>${esc(m.resourcesHeading)}</h2><ul>${m.resources
        .map(
          (r) =>
            `<li><a href="${esc(r.url)}">${esc(r.title)}</a>${r.description ? ` – ${esc(r.description)}` : ""}</li>`,
        )
        .join("")}</ul></section>`
    : "";
  const p = m.parentNextSteps;
  const parentSection = p
    ? `<section class="parent"><h2>${esc(p.heading)} (optional guide)</h2>${p.meaning.map((t) => `<p>${esc(t)}</p>`).join("")}${
        p.practice.length
          ? `<h3>${esc(p.practiceHeading)}</h3><ul>${p.practice
              .map(
                (x) =>
                  `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}</a> (${x.band === "needs-practice" ? "needs practice" : "developing"})</li>`,
              )
              .join("")}</ul>`
          : ""
      }${
        p.tutoringLink
          ? `<p class="tutoring"><a href="${esc(p.tutoringLink.url)}" target="_blank" rel="${p.tutoringLink.rel}">${esc(p.tutoringLink.label)}</a><br><span class="small">${esc(p.tutoringLink.disclosure)}</span></p>`
          : ""
      }</section>`
    : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(m.title)} – report</title>
<style>
  @page { size: ${options.paper === "a4" ? "A4" : "letter"}; margin: 14mm; }
  body { font-family: "Helvetica Neue", Arial, sans-serif; color: #132a46; line-height: 1.5; max-width: 820px; margin: 0 auto; padding: 24px; }
  h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 16px; margin: 24px 0 8px; }
  .meta { color: #475569; font-size: 13px; }
  .summary { background: #eff6ff; border-left: 4px solid #2563eb; padding: 12px 16px; border-radius: 6px; margin: 16px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th, td { text-align: left; padding: 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  th { background: #f8fafc; } .num { white-space: nowrap; }
  .band { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 700; color: #fff; background: var(--c); white-space: nowrap; }
  .small { font-size: 12px; color: #475569; } footer { margin-top: 28px; font-size: 12px; color: #64748b; }
  a { color: #1d4ed8; } h3 { font-size: 14px; margin: 14px 0 6px; }
  .parent { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 4px 16px 12px; margin-top: 20px; }
</style>
</head>
<body>
<h1>${esc(m.title)}</h1>
<p class="meta">${esc(m.learner)} · ${esc(m.date)}</p>
<p class="summary">${esc(m.summary)}</p>
<section><h2>Skill by skill</h2>
<table><thead><tr><th scope="col">Skill</th><th scope="col">Correct</th><th scope="col">Result</th><th scope="col">What to do next</th></tr></thead><tbody>${rows}</tbody></table></section>
<section><h2>Strengths</h2>${list(m.strengths)}</section>
<section><h2>Next steps</h2>${list(m.nextSteps)}</section>
${parentSection}
${resources}
<section><h2>How this was scored</h2><ul class="small">${m.howScored.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
<p class="small"><strong>Please note:</strong> ${esc(m.disclaimer)}</p></section>
${m.footer ? `<footer>${esc(m.footer)}</footer>` : ""}
</body>
</html>`;
}

export { pdfSafe, renderReportPdf } from "./pdf.js";
