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
