import { TOPICS } from "@taleemsquare/math-engine";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  createWorksheet,
  parseWorksheetId,
  renderWorksheetHtml,
  renderWorksheetPdf,
  toWinAnsi,
  WorksheetOptionsError,
  worksheetFromId,
} from "../src/index.js";

describe("createWorksheet", () => {
  it("is deterministic and its ID recreates it", () => {
    const a = createWorksheet({ topics: ["add-unlike-fractions"], count: 12, seed: "room 7" });
    const b = createWorksheet({ topics: ["add-unlike-fractions"], count: 12, seed: "room 7" });
    expect(a).toEqual(b);
    expect(a.questions).toHaveLength(12);
    expect(worksheetFromId(a.id).questions).toEqual(a.questions);
    expect(parseWorksheetId(a.id)).toMatchObject({
      topics: ["add-unlike-fractions"],
      count: 12,
      difficulty: 2,
    });
  });
  it("supports several topics and mixed difficulty", () => {
    const ws = createWorksheet({
      topics: ["multiplication-facts", "division-facts"],
      count: 20,
      seed: 4,
      difficulty: "mixed",
    });
    expect(ws.title).toBe("Mixed math practice");
    expect(ws.id).toMatch(/^multiplication-facts\.division-facts_x20_/);
    expect(worksheetFromId(ws.id).questions.map((q) => q.prompt)).toEqual(
      ws.questions.map((q) => q.prompt),
    );
  });
  it("uses a random seed when none is given", () => {
    const ws = createWorksheet({ topics: ["rounding"], count: 5 });
    expect(ws.seed).toBeGreaterThanOrEqual(0);
  });
  it("validates options and IDs", () => {
    expect(() => createWorksheet({ topics: [], count: 5 })).toThrow(WorksheetOptionsError);
    expect(() => createWorksheet({ topics: ["rounding"], count: 0 })).toThrow(
      WorksheetOptionsError,
    );
    expect(() => createWorksheet({ topics: ["rounding"], count: 61 })).toThrow(
      WorksheetOptionsError,
    );
    expect(() => createWorksheet({ topics: ["no-such-topic"], count: 5 })).toThrow();
    expect(parseWorksheetId("not an id")).toBeNull();
    expect(parseWorksheetId("rounding_q10_abc")).toBeNull();
    expect(() => worksheetFromId("bad")).toThrow(WorksheetOptionsError);
  });
});

describe("HTML rendering", () => {
  it("renders a complete, escaped, script-free document", () => {
    const ws = createWorksheet({
      topics: ["compare-numbers"],
      count: 6,
      seed: 1,
      title: "<b>Quiz</b> & more",
    });
    const html = renderWorksheetHtml(ws, {
      includeSolutions: true,
      footerText: "Room 7",
      footerUrl: "https://example.org/maths",
    });
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("&lt;b&gt;Quiz&lt;/b&gt; &amp; more");
    expect(html).not.toContain("<script");
    expect(html).toContain("answer key");
    expect(html).toContain("worked solutions");
    expect(html).toContain("&lt;"); // the < choice is escaped
    expect(html).toContain('href="https://example.org/maths"');
  });
  it("drops unsafe footer links", () => {
    const ws = createWorksheet({ topics: ["rounding"], count: 2, seed: 1 });
    const html = renderWorksheetHtml(ws, { footerUrl: "javascript:alert(1)" });
    expect(html).not.toContain("javascript:");
  });
  it("can leave out the answer key", () => {
    const ws = createWorksheet({ topics: ["rounding"], count: 2, seed: 1 });
    expect(renderWorksheetHtml(ws, { includeAnswerKey: false })).not.toContain("answer key");
  });
});

describe("PDF rendering", () => {
  it("renders every topic at every difficulty, with key and solutions", async () => {
    for (const topic of TOPICS) {
      for (const difficulty of [1, 2, 3] as const) {
        const ws = createWorksheet({ topics: [topic.id], count: 12, seed: topic.id, difficulty });
        const bytes = await renderWorksheetPdf(ws, {
          includeSolutions: true,
          paper: difficulty === 2 ? "a4" : "letter",
        });
        expect(bytes.byteLength, topic.id).toBeGreaterThan(1500);
        const doc = await PDFDocument.load(bytes);
        expect(doc.getPageCount(), topic.id).toBeGreaterThanOrEqual(3);
      }
    }
  }, 60_000);
  it("handles a long 60-question sheet across pages", async () => {
    const ws = createWorksheet({
      topics: ["systems-of-equations", "derivatives-power-rule"],
      count: 60,
      seed: 9,
    });
    const doc = await PDFDocument.load(
      await renderWorksheetPdf(ws, { includeSolutions: true, footerText: "Free practice" }),
    );
    expect(doc.getPageCount()).toBeGreaterThan(4);
  });
});

describe("toWinAnsi", () => {
  it("maps maths symbols to safe text", () => {
    expect(toWinAnsi("√16 − 3 ≤ π")).toBe("sqrt16 - 3 <= pi");
    expect(toWinAnsi("3² × 4 ÷ 2")).toBe("3² × 4 ÷ 2");
  });
  it("loses no characters from any generated question", () => {
    for (const topic of TOPICS) {
      for (const difficulty of [1, 2, 3] as const) {
        const ws = createWorksheet({ topics: [topic.id], count: 20, seed: 77, difficulty });
        for (const q of ws.questions) {
          for (const text of [
            q.prompt,
            q.answer,
            ...q.solution.flatMap((s) => [s.text, s.math ?? ""]),
            ...(q.choices ?? []),
          ]) {
            const before = (text.match(/\?/g) ?? []).length;
            const after = (toWinAnsi(text).match(/\?/g) ?? []).length;
            expect(after, `${q.id}: ${text}`).toBe(before);
          }
        }
      }
    }
  });
});
