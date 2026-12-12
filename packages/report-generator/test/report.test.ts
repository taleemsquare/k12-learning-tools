import { AssessmentSession, gradeDiagnostic, readingSkillsCheck } from "@taleemsquare/assessment";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildReport, renderReportHtml, renderReportPdf } from "../src/index.js";

function finished(mixed = true) {
  const s = new AssessmentSession(gradeDiagnostic("math", 5), "r");
  let i = 0;
  while (!s.isComplete) {
    const q = s.current()!;
    s.answer(mixed && i++ % 3 === 0 ? "wrong" : q.answer);
  }
  return s.result();
}

describe("report", () => {
  it("builds a model with a default anonymous label", () => {
    const m = buildReport(finished(), { date: "2027-01-10" });
    expect(m.learner).toBe("Your child");
    expect(m.summary).toMatch(/answered \d+ of \d+ questions correctly/);
    expect(m.skills.length).toBeGreaterThan(0);
  });
  it("escapes everything and drops unsafe links", () => {
    const html = renderReportHtml(finished(), {
      learnerLabel: "<img src=x onerror=alert(1)>",
      resources: [
        { title: "Good", url: "https://example.org/practice" },
        { title: "Bad", url: "javascript:alert(1)" },
        { title: "Plain http", url: "http://example.org" },
      ],
    });
    expect(html).not.toContain("<img");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("http://example.org");
    expect(html).toContain("https://example.org/practice");
    expect(html).not.toContain("<script");
  });
  it("renders a valid PDF, including reading results", async () => {
    const doc = await PDFDocument.load(
      await renderReportPdf(finished(), {
        footerText: "Prepared with free tools",
        resources: [{ title: "Practice", url: "https://example.org" }],
      }),
    );
    expect(doc.getPageCount()).toBeGreaterThanOrEqual(1);
    const s = new AssessmentSession(readingSkillsCheck(6), 1);
    while (!s.isComplete) s.answer(s.current()!.answer);
    const bytes = await renderReportPdf(s.result(), { paper: "a4" });
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });
});

describe("parent next steps", () => {
  const taleem = /taleemsquare\.com/;
  it("is absent by default", async () => {
    const r = finished();
    expect(buildReport(r).parentNextSteps).toBeNull();
    const html = renderReportHtml(r);
    expect(html).not.toContain("Next steps for parents");
    expect(html).not.toMatch(taleem);
  });
  it("adds labelled free practice links but no tutoring link when only switched on", () => {
    const html = renderReportHtml(finished(), { parentNextSteps: true });
    expect(html).toContain("Next steps for parents (optional guide)");
    expect(html).toContain("taleemsquare.github.io");
    expect(html).not.toMatch(taleem);
    expect(html).not.toContain("Book a free 45-minute assessment");
  });
  it("adds the nofollow tutoring link with campaign tags only when enabled", () => {
    const html = renderReportHtml(finished(), {
      learnerLabel: "Sam Private",
      parentNextSteps: { tutoringHelp: { enabled: true, utmSource: "my_site" } },
    });
    const m = html.match(
      /<a href="(https:\/\/taleemsquare\.com[^"]+)"[^>]*rel="nofollow noopener"[^>]*>Book a free 45-minute assessment with a TaleemSquare teacher<\/a>/,
    );
    expect(m).not.toBeNull();
    const u = new URL((m?.[1] ?? "").replaceAll("&amp;", "&"));
    expect(u.pathname).toBe("/free-math-assessment");
    expect(u.searchParams.get("utm_source")).toBe("my_site");
    expect(u.search).not.toMatch(/sam|private/i);
    expect(html).toContain("This link is optional");
  });
  it("puts the same section in the PDF and keeps it valid", async () => {
    const off = await PDFDocument.load(await renderReportPdf(finished()));
    const on = await PDFDocument.load(
      await renderReportPdf(finished(), { parentNextSteps: { tutoringHelp: { enabled: true } } }),
    );
    expect(on.getPageCount()).toBeGreaterThanOrEqual(off.getPageCount());
    const model = buildReport(finished(), { parentNextSteps: { tutoringHelp: { enabled: true } } });
    expect(model.parentNextSteps?.tutoringLink?.url).toMatch(
      /^https:\/\/taleemsquare\.com\/free-math-assessment\?utm_source=npm/,
    );
  });
});
