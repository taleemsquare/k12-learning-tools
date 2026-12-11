import { describe, expect, it } from "vitest";
import {
  checkAnswer,
  type Difficulty,
  evaluateArithmetic,
  expressionsEqual,
  generateQuestion,
  generateQuestionSet,
  parseClock,
  questionFromId,
  TOPICS,
  topicsForGrade,
} from "../src/index.js";

const SEEDS = Array.from({ length: 400 }, (_, i) => i * 7919 + 13);
const DIFFS: Difficulty[] = [1, 2, 3];

describe("topic registry", () => {
  it("has unique ids and sensible grade bands", () => {
    const ids = TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of TOPICS) {
      expect(t.grades[0]).toBeGreaterThanOrEqual(0);
      expect(t.grades[1]).toBeLessThanOrEqual(12);
      expect(t.grades[0]).toBeLessThanOrEqual(t.grades[1]);
      expect(t.description.length).toBeGreaterThan(10);
    }
    expect(TOPICS.length).toBeGreaterThanOrEqual(50);
  });
  it("covers every grade from Kindergarten to Grade 12", () => {
    for (let g = 0; g <= 12; g++) expect(topicsForGrade(g).length, `grade ${g}`).toBeGreaterThan(0);
  });
});

describe("every generator, every difficulty, 400 seeds", () => {
  for (const topic of TOPICS) {
    it(`${topic.id}: answers are well-formed and accepted by the checker`, () => {
      for (const d of DIFFS) {
        for (const seed of SEEDS) {
          const q = generateQuestion(topic.id, { seed, difficulty: d });
          expect(q.prompt.length, q.id).toBeGreaterThan(3);
          expect(q.answer.length, q.id).toBeGreaterThan(0);
          expect(q.solution.length, q.id).toBeGreaterThan(0);
          expect(q.prompt, q.id).not.toMatch(/undefined|NaN|Infinity|\[object/);
          expect(q.answer, q.id).not.toMatch(/undefined|NaN|Infinity/);
          for (const s of q.solution)
            expect(`${s.text} ${s.math ?? ""}`, q.id).not.toMatch(/undefined|NaN|Infinity/);
          const result = checkAnswer(q, q.answer);
          expect(result.correct, `${q.id} answer "${q.answer}" rejected: ${result.feedback}`).toBe(
            true,
          );
          if (q.kind === "choice") {
            expect(q.choices).toContain(q.answer);
            const wrong = q.choices?.find((c) => c !== q.answer);
            if (wrong) expect(checkAnswer(q, wrong).correct, q.id).toBe(false);
          }
        }
      }
    });
  }

  it("is deterministic: the same id regenerates the same question", () => {
    for (const topic of TOPICS) {
      const q = generateQuestion(topic.id, { seed: 12345, difficulty: 2 });
      expect(questionFromId(q.id)).toEqual(q);
    }
  });

  it("gives variety: most topics produce many different prompts", () => {
    for (const topic of TOPICS) {
      const prompts = new Set(
        SEEDS.slice(0, 60).map(
          (seed) => generateQuestion(topic.id, { seed, difficulty: 2 }).prompt,
        ),
      );
      expect(prompts.size, topic.id).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("independent verification of arithmetic prompts", () => {
  // These prompts are a bare arithmetic expression followed by "= ?". Re-evaluating the
  // expression with a separate parser catches any slip in a generator's answer.
  const arithmetic = [
    "add-within-20",
    "subtract-within-20",
    "add-two-digit",
    "subtract-two-digit",
    "add-subtract-three-digit",
    "multiplication-facts",
    "division-facts",
    "multiply-multi-digit",
    "order-of-operations",
    "integers",
    "decimal-add-subtract",
    "decimal-multiply-divide",
  ];
  it("matches the evaluated expression", () => {
    let checked = 0;
    for (const id of arithmetic) {
      for (const d of DIFFS) {
        for (const seed of SEEDS) {
          const q = generateQuestion(id, { seed, difficulty: d });
          const m = /^(.*) = \?$/.exec(q.prompt);
          if (!m || q.kind === "text") continue;
          const expr = (m[1] as string).replace(/,(?=\d{3})/g, "").replace(/²/g, "^2");
          const value = evaluateArithmetic(expr);
          expect(value, `${q.id}: could not evaluate ${expr}`).not.toBeNull();
          expect(value as number, `${q.id}: ${q.prompt} -> ${q.answer}`).toBeCloseTo(
            Number(q.answer.replace(/,/g, "")),
            9,
          );
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(5000);
  });

  it("long division with remainders is correct", () => {
    for (const seed of SEEDS) {
      const q = generateQuestion("long-division", { seed, difficulty: 2 });
      const [dividend, divisor] = (/^(\d+) ÷ (\d+)/.exec(q.prompt) ?? []).slice(1).map(Number);
      const [quo, rem] = q.answer.split(" R ").map(Number);
      expect((quo as number) * (divisor as number) + (rem as number)).toBe(dividend);
      expect(rem as number).toBeLessThan(divisor as number);
    }
  });

  it("expanded binomials equal the original product", () => {
    for (const seed of SEEDS) {
      const q = generateQuestion("expand-binomials", { seed, difficulty: 2 });
      const product = q.prompt.replace("Expand: ", "").replace(/−/g, "-");
      expect(expressionsEqual(product, q.answer), q.id).toBe(true);
    }
  });

  it("factored quadratics expand back to the prompt", () => {
    for (const seed of SEEDS) {
      const q = generateQuestion("factor-quadratics", { seed, difficulty: 3 });
      const original = q.prompt
        .replace("Factor completely: ", "")
        .replace(/−/g, "-")
        .replace("²", "^2");
      expect(expressionsEqual(original, q.answer), `${q.id}: ${original} vs ${q.answer}`).toBe(
        true,
      );
    }
  });

  it("two-step equation solutions satisfy the equation", () => {
    for (const seed of SEEDS) {
      const q = generateQuestion("two-step-equations", { seed, difficulty: 3 });
      const [lhs, rhs] = q.prompt.replace("Solve: ", "").replace(/−/g, "-").split(" = ");
      const x = Number(q.answer);
      const f = (s: string) =>
        evaluateArithmetic(s.replace(/(\d)x/g, `$1*(${x})`).replace(/x/g, `(${x})`));
      expect(f(lhs as string)).toBeCloseTo(f(rhs as string) as number, 9);
    }
  });
});

describe("answer checker", () => {
  const q = (over: object) =>
    ({ prompt: "p", solution: [{ text: "s" }], ...over }) as Parameters<typeof checkAnswer>[0];
  it("accepts equivalent numbers", () => {
    expect(checkAnswer(q({ answer: "0.75", kind: "number" }), "3/4").correct).toBe(true);
    expect(checkAnswer(q({ answer: "12", kind: "integer" }), " x = 12 ").correct).toBe(true);
    expect(checkAnswer(q({ answer: "25%", kind: "number" }), "25").correct).toBe(true);
    expect(checkAnswer(q({ answer: "1,200", kind: "integer" }), "1200").correct).toBe(true);
    expect(checkAnswer(q({ answer: "-4", kind: "integer" }), "−4").correct).toBe(true);
    expect(checkAnswer(q({ answer: "5", kind: "integer" }), "6").correct).toBe(false);
  });
  it("respects tolerance for rounded answers", () => {
    expect(
      checkAnswer(q({ answer: "78.5", kind: "number", tolerance: 0.01 }), "78.50").correct,
    ).toBe(true);
    expect(
      checkAnswer(q({ answer: "78.5", kind: "number", tolerance: 0.01 }), "78.6").correct,
    ).toBe(false);
  });
  it("enforces fraction forms with helpful feedback", () => {
    const simplest = q({ answer: "3/4", kind: "fraction", form: "simplest" });
    expect(checkAnswer(simplest, "3/4").correct).toBe(true);
    const r = checkAnswer(simplest, "6/8");
    expect(r.correct).toBe(false);
    expect(r.almost).toBe(true);
    expect(
      checkAnswer(q({ answer: "11/4", kind: "fraction", form: "mixed" }), "2 3/4").correct,
    ).toBe(true);
    expect(checkAnswer(q({ answer: "11/4", kind: "fraction", form: "mixed" }), "11/4").almost).toBe(
      true,
    );
    expect(
      checkAnswer(q({ answer: "11/4", kind: "fraction", form: "improper" }), "2 3/4").almost,
    ).toBe(true);
  });
  it("checks expressions by value and factored form", () => {
    const e = q({ answer: "x^2 + 5x + 6", kind: "expression" });
    expect(checkAnswer(e, "x² + 5x + 6").correct).toBe(true);
    expect(checkAnswer(e, "6 + 5x + x^2").correct).toBe(true);
    expect(checkAnswer(e, "(x+2)(x+3)").correct).toBe(true);
    expect(checkAnswer(e, "x^2 + 5x + 7").correct).toBe(false);
    const f = q({ answer: "(x + 2)(x + 3)", kind: "expression", form: "factored" });
    expect(checkAnswer(f, "(x+3)(x+2)").correct).toBe(true);
    expect(checkAnswer(f, "x^2+5x+6").almost).toBe(true);
  });
  it("checks inequalities, pairs, sets, times, text and choices", () => {
    expect(checkAnswer(q({ answer: "x < 4", kind: "inequality" }), "4 > x").correct).toBe(true);
    expect(checkAnswer(q({ answer: "x >= -2", kind: "inequality" }), "x ≥ −2").correct).toBe(true);
    expect(checkAnswer(q({ answer: "x < 4", kind: "inequality" }), "x > 4").correct).toBe(false);
    expect(checkAnswer(q({ answer: "x = 2, y = -1", kind: "pair" }), "(2, -1)").correct).toBe(true);
    expect(checkAnswer(q({ answer: "x = 2, y = -1", kind: "pair" }), "(-1, 2)").correct).toBe(
      false,
    );
    expect(checkAnswer(q({ answer: "x = -3 or x = 2", kind: "set" }), "2, -3").correct).toBe(true);
    expect(checkAnswer(q({ answer: "4:15 PM", kind: "time" }), "16:15").correct).toBe(true);
    expect(checkAnswer(q({ answer: "4:15 PM", kind: "time" }), "4:15 am").correct).toBe(false);
    expect(parseClock("12:05 AM")).toBe(5);
    expect(
      checkAnswer(q({ answer: "52 R 3", kind: "text", accept: ["52r3"] }), "52 r 3").correct,
    ).toBe(true);
    const c = q({ answer: "Prime", kind: "choice", choices: ["Prime", "Composite"] });
    expect(checkAnswer(c, "a").correct).toBe(true);
    expect(checkAnswer(c, "composite").correct).toBe(false);
  });
  it("never throws on junk input", () => {
    for (const kind of [
      "integer",
      "fraction",
      "expression",
      "inequality",
      "pair",
      "set",
      "time",
      "choice",
      "text",
    ]) {
      for (const input of ["", "   ", "((((", "x^^", "1/0", "🙂", "<script>"]) {
        expect(() =>
          checkAnswer(q({ answer: "1", kind, choices: ["1", "2"] }), input),
        ).not.toThrow();
      }
    }
  });
});

describe("question sets", () => {
  it("spreads questions over topics and avoids repeats", () => {
    const set = generateQuestionSet({
      topics: ["multiplication-facts", "division-facts"],
      count: 20,
      seed: "class-4b",
    });
    expect(set).toHaveLength(20);
    expect(new Set(set.map((x) => x.prompt)).size).toBe(20);
    expect(set.filter((x) => x.topic === "division-facts")).toHaveLength(10);
  });
  it("mixed difficulty ramps from easy to hard", () => {
    const set = generateQuestionSet({
      topics: ["two-step-equations"],
      count: 9,
      seed: 1,
      difficulty: "mixed",
    });
    expect(set.map((x) => x.difficulty)).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3]);
  });
  it("validates input", () => {
    expect(() => generateQuestionSet({ topics: [], count: 5, seed: 1 })).toThrow();
    expect(() => generateQuestionSet({ topics: ["nope"], count: 5, seed: 1 })).toThrow();
    expect(() => generateQuestionSet({ topics: ["count-on"], count: 0, seed: 1 })).toThrow();
  });
});
