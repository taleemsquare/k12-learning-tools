import { checkAnswer, createRandom } from "@taleemsquare/math-engine";
import { describe, expect, it } from "vitest";
import {
  ENGLISH_ACTIVITIES,
  GRAMMAR_ITEMS,
  generateEnglishQuestion,
  generateEnglishSet,
  isAcceptedSpelling,
  localizeSpelling,
  misspell,
  PASSAGES,
  passageQuestions,
  passagesForGrade,
  passageText,
  SPELLING_WORDS,
  wordCount,
} from "../src/index.js";

describe("passages", () => {
  it("are well formed with four questions and valid answers", () => {
    const ids = new Set<string>();
    for (const p of PASSAGES) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      expect(p.questions).toHaveLength(4);
      for (const q of p.questions) {
        expect(new Set(q.choices).size, `${p.id}: ${q.prompt}`).toBe(4);
        expect(q.explanation.length).toBeGreaterThan(10);
      }
    }
  });
  it("get longer as grades go up", () => {
    const avg = (lo: number) => {
      const ps = PASSAGES.filter((p) => p.grades[0] === lo);
      return ps.reduce((s, p) => s + wordCount(p.text), 0) / ps.length;
    };
    expect(avg(0)).toBeLessThan(avg(2));
    expect(avg(2)).toBeLessThan(avg(4));
    expect(avg(4)).toBeLessThan(avg(6));
  });
  it("cover every band from K to Grade 8", () => {
    for (let g = 0; g <= 8; g++)
      expect(passagesForGrade(g).length, `grade ${g}`).toBeGreaterThanOrEqual(2);
  });
  it("produce checkable questions in both spellings", () => {
    for (const p of PASSAGES) {
      for (const variant of ["en-US", "en-GB"] as const) {
        for (const q of passageQuestions(p, variant)) {
          expect(checkAnswer(q, q.answer).correct).toBe(true);
          expect(q.choices).toContain(q.answer);
        }
      }
    }
    expect(passageText(PASSAGES.find((p) => p.id === "where-rain-comes-from")!, "en-US")).toContain(
      "water vapor",
    );
  });
});

describe("activities", () => {
  it("generate valid questions for every difficulty, seed and variant", () => {
    for (const a of ENGLISH_ACTIVITIES) {
      for (const d of [1, 2, 3] as const) {
        for (const variant of ["en-US", "en-GB"] as const) {
          for (let seed = 1; seed < 250; seed++) {
            const q = generateEnglishQuestion(a.id, { seed: seed * 101, difficulty: d, variant });
            expect(q.prompt, q.id).not.toMatch(/undefined|NaN/);
            expect(checkAnswer(q, q.answer).correct, `${q.id} ${q.prompt} -> ${q.answer}`).toBe(
              true,
            );
            if (q.kind === "choice") {
              expect(q.choices!.length, q.id).toBeGreaterThanOrEqual(2);
              expect(new Set(q.choices).size, `${q.id} duplicate choices ${q.choices}`).toBe(
                q.choices!.length,
              );
              const wrong = q.choices!.find((c) => c !== q.answer)!;
              expect(checkAnswer(q, wrong).correct, q.id).toBe(false);
            }
          }
        }
      }
    }
  });
  it("is deterministic", () => {
    const a = generateEnglishSet({ activities: ["synonyms", "spelling"], count: 10, seed: "x" });
    const b = generateEnglishSet({ activities: ["synonyms", "spelling"], count: 10, seed: "x" });
    expect(a).toEqual(b);
  });
  it("grammar items have their answer among the choices", () => {
    for (const g of GRAMMAR_ITEMS) expect(g.choices).toContain(g.answer);
  });
  it("misspellings never equal the real word", () => {
    const rng = createRandom(3);
    for (const band of SPELLING_WORDS)
      for (const w of band.words) for (const m of misspell(w, rng)) expect(m).not.toBe(w);
  });
});

describe("American and British spelling", () => {
  it("converts both ways and keeps case", () => {
    expect(localizeSpelling("My favorite Color is gray.", "en-GB")).toBe(
      "My favourite Colour is grey.",
    );
    expect(localizeSpelling("We organised the theatre trip and travelled.", "en-US")).toBe(
      "We organized the theater trip and traveled.",
    );
    expect(localizeSpelling("COLORS", "en-GB")).toBe("COLOURS");
    expect(localizeSpelling("realization", "en-GB")).toBe("realisation");
  });
  it("leaves meaning-dependent words alone", () => {
    expect(localizeSpelling("football practice", "en-GB")).toBe("football practice");
    expect(localizeSpelling("a computer program", "en-GB")).toBe("a computer program");
  });
  it("knows which spelling belongs to which variant", () => {
    expect(isAcceptedSpelling("colour", "en-GB")).toBe(true);
    expect(isAcceptedSpelling("colour", "en-US")).toBe(false);
    expect(isAcceptedSpelling("dog", "en-US")).toBe(true);
  });
});
