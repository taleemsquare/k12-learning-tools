import { describe, expect, it } from "vitest";
import {
  AssessmentSession,
  algebraReadiness,
  BlueprintError,
  gradeDiagnostic,
  readingSkillsCheck,
  SUPPORT_QUESTIONS,
  supportChecker,
  tutoringBudget,
  tutoringCost,
} from "../src/index.js";

function run(session: AssessmentSession, strategy: (i: number, answer: string) => string) {
  let i = 0;
  while (!session.isComplete) {
    const q = session.current()!;
    session.answer(strategy(i++, q.answer));
  }
  return session.result();
}

describe("blueprints", () => {
  it("builds a check for every grade and subject", () => {
    for (let g = 0; g <= 12; g++) {
      for (const subject of ["math", "english"] as const) {
        for (const length of ["short", "standard"] as const) {
          if (subject === "english" && g > 10) continue;
          const b = gradeDiagnostic(subject, g, length);
          expect(b.skills.length, `${subject} ${g}`).toBeGreaterThan(0);
          expect(new Set(b.skills.map((s) => s.id)).size).toBe(b.skills.length);
        }
      }
    }
    expect(() => gradeDiagnostic("math", 13)).toThrow(BlueprintError);
  });
  it("includes foundations from the previous grade", () => {
    const b = gradeDiagnostic("math", 5);
    expect(b.skills.some((s) => s.id === "add-subtract-like-fractions")).toBe(true);
  });
});

describe("sessions", () => {
  it("scores all-correct as secure and all-wrong as needs practice", () => {
    const good = run(new AssessmentSession(gradeDiagnostic("math", 4), "a"), (_i, ans) => ans);
    expect(good.overallAccuracy).toBe(1);
    expect(good.skills.every((s) => s.band === "secure")).toBe(true);
    expect(good.needsPractice).toHaveLength(0);
    const bad = run(new AssessmentSession(gradeDiagnostic("math", 4), "a"), () => "zzz");
    expect(bad.overallAccuracy).toBe(0);
    expect(bad.skills.every((s) => s.band === "needs-practice")).toBe(true);
    expect(bad.nextSteps[0]).toContain("Start with");
  });
  it("adapts difficulty up after correct and down after incorrect answers", () => {
    const s = new AssessmentSession(algebraReadiness(), 7);
    expect(s.current()!.difficulty).toBe(2);
    s.answer(s.current()!.answer);
    expect(s.current()!.difficulty).toBe(3);
    s.answer("wrong");
    expect(s.current()!.difficulty).toBe(2);
  });
  it("is deterministic and can be saved and resumed", () => {
    const a = new AssessmentSession(gradeDiagnostic("math", 6), "seed");
    a.answer(a.current()!.answer);
    a.answer("nope");
    a.skip();
    const restored = AssessmentSession.fromJSON(JSON.parse(JSON.stringify(a.toJSON())));
    expect(restored.answered).toBe(3);
    expect(restored.current()).toEqual(a.current());
    expect(restored.result()).toEqual(a.result());
  });
  it("does not count skipped questions", () => {
    const s = new AssessmentSession(gradeDiagnostic("math", 3, "short"), 1);
    while (!s.isComplete) s.skip();
    const r = s.result();
    expect(r.totalAttempted).toBe(0);
    expect(r.skills.every((k) => k.band === "not-enough-evidence")).toBe(true);
  });
  it("runs reading checks with passages", () => {
    const s = new AssessmentSession(readingSkillsCheck(4), 2);
    expect(s.currentPassageId).not.toBeNull();
    const r = run(s, (_i, ans) => ans);
    expect(r.overallAccuracy).toBe(1);
    expect(r.disclaimer).toContain("not a standardised test");
  });
});

describe("parent tools", () => {
  it("never recommends tutoring when everything is fine", () => {
    const allZero = Object.fromEntries(SUPPORT_QUESTIONS.map((q) => [q.id, 0]));
    const r = supportChecker(allZero);
    expect(r.level).toBe("on-track");
    expect(r.options.every((o) => o.cost === "free")).toBe(true);
    expect(r.options.some((o) => /tutor/i.test(o.title))).toBe(false);
  });
  it("puts free options first even when support is needed", () => {
    const allHigh = Object.fromEntries(SUPPORT_QUESTIONS.map((q) => [q.id, 3]));
    const r = supportChecker(allHigh);
    expect(r.level).toBe("structured-support");
    expect(r.options[0]!.cost).toBe("free");
    expect(r.note).toContain("not a test or a diagnosis");
  });
  it("only mentions paid options at the higher levels", () => {
    for (let mask = 0; mask < 4 ** 3; mask++) {
      const answers = {
        homework: mask % 4,
        grades: Math.floor(mask / 4) % 4,
        basics: Math.floor(mask / 16) % 4,
      };
      const r = supportChecker(answers);
      const paid = r.options.some((o) => o.cost !== "free");
      if (r.level === "on-track" || r.level === "light-practice") expect(paid).toBe(false);
    }
  });
  it("teacher concern lifts the level", () => {
    expect(supportChecker({ homework: 0, teacher: 3 }).level).toBe("talk-to-school");
  });
  it("calculates costs and budgets", () => {
    const c = tutoringCost({
      pricePerSession: 20,
      sessionsPerWeek: 2,
      minutesPerSession: 45,
      weeksPerYear: 40,
      oneOffFees: 0,
    });
    expect(c).toMatchObject({ perWeek: 40, perYear: 1600, perHour: 26.67, sessionsPerYear: 80 });
    expect(c.perMonth).toBe(133.33);
    expect(() =>
      tutoringCost({
        pricePerSession: -1,
        sessionsPerWeek: 1,
        minutesPerSession: 30,
        weeksPerYear: 10,
      }),
    ).toThrow();
    const b = tutoringBudget({ monthlyBudget: 100, pricePerSession: 12 });
    expect(b.sessionsPerMonth).toBe(8);
    expect(b.sessionsPerWeek).toBe(1);
    expect(b.leftover).toBe(4);
  });
});
