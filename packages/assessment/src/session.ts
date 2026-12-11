import { getCurriculumTopic, nextTopics } from "@taleemsquare/curriculum";
import { generateEnglishQuestion, getPassage, passageQuestions } from "@taleemsquare/english-tools";
import {
  type CheckResult,
  checkAnswer,
  type Difficulty,
  deriveSeed,
  generateQuestion,
  type Question,
  seedFromString,
} from "@taleemsquare/math-engine";
import type { Blueprint, SkillSpec } from "./blueprints.js";

export type Band = "secure" | "developing" | "needs-practice" | "not-enough-evidence";

/**
 * How results are scored. Published so families and teachers can see exactly
 * how a band is decided. These are practice thresholds chosen by the authors,
 * not standardised or clinically validated cut-offs.
 */
export const SCORING = {
  secure:
    "At least 80% correct on 3 or more questions, with at least one correct at medium or hard difficulty.",
  developing: "At least 50% correct on 2 or more questions, but not yet secure.",
  needsPractice: "Fewer than 50% correct on 2 or more questions.",
  notEnoughEvidence:
    "Fewer than 2 questions answered for the skill (skipped questions do not count).",
  adaptive:
    "Each skill starts at medium difficulty. A correct answer moves the next question up one level (to hard at most); an incorrect answer moves it down one level (to easy at least).",
} as const;

export const DISCLAIMER =
  "This is a short practice check, not a standardised test, a school grade or a diagnosis of any learning difference. Results show how a child did on these questions today. Talk to your child's teacher about any concerns.";

export interface ResponseRecord {
  questionId: string;
  skill: string;
  difficulty: Difficulty;
  prompt: string;
  answer: string;
  given: string;
  correct: boolean;
  skipped: boolean;
}

export interface SkillResult {
  skill: string;
  label: string;
  source: SkillSpec["source"];
  attempted: number;
  correct: number;
  accuracy: number;
  highestCorrectDifficulty: Difficulty | 0;
  band: Band;
  recommendation: string;
}

export interface AssessmentResult {
  blueprintId: string;
  title: string;
  subject: Blueprint["subject"];
  grade: number;
  totalAttempted: number;
  totalCorrect: number;
  overallAccuracy: number;
  skills: SkillResult[];
  strengths: string[];
  needsPractice: string[];
  nextSteps: string[];
  scoring: typeof SCORING;
  disclaimer: string;
}

interface Slot {
  skill: SkillSpec;
  /** Index of the item within its skill. */
  index: number;
  /** Fixed question for passages; generated on demand for adaptive items. */
  fixed?: Question;
}

function bandFor(attempted: number, correct: number, highest: number): Band {
  if (attempted < 2) return "not-enough-evidence";
  const acc = correct / attempted;
  if (acc >= 0.8 && attempted >= 3 && highest >= 2) return "secure";
  if (acc >= 0.5) return "developing";
  return "needs-practice";
}

function recommendationFor(spec: SkillSpec, band: Band): string {
  if (spec.source === "passage") {
    return band === "secure"
      ? "Keep reading every day and talk about the main idea and the author's choices."
      : band === "needs-practice"
        ? "Read short texts together, stop to retell each paragraph, and find the sentence that supports each answer."
        : "Practise finding evidence in the text for each answer, and ask “how do you know?”.";
  }
  const topic = getCurriculumTopic(spec.id);
  if (band === "secure") {
    const next = nextTopics(spec.id)[0];
    return next
      ? `Ready to move on. A good next skill is “${next.title}”.`
      : "Secure. Keep it fresh with a few mixed questions each week.";
  }
  if (band === "needs-practice") {
    const pre = topic.prerequisites[0];
    return pre
      ? `Revisit “${getCurriculumTopic(pre).title}” first, then practise “${topic.title}” with worked examples, about 10 minutes three times a week.`
      : `Practise “${topic.title}” with worked examples and objects or drawings, about 10 minutes three times a week.`;
  }
  if (band === "developing")
    return `Mostly there. A few short practice sessions on “${topic.title}” should make it secure.`;
  return `Answer a few more questions on “${topic.title}” to get a clearer picture.`;
}

/**
 * An assessment in progress. Everything stays in memory; call toJSON() if you
 * want to save progress locally (for example in localStorage) and fromJSON()
 * to resume. No personal information is collected or needed.
 */
export class AssessmentSession {
  readonly blueprint: Blueprint;
  readonly seed: number;
  private readonly slots: Slot[];
  private position = 0;
  private readonly records: ResponseRecord[] = [];
  private readonly level = new Map<string, Difficulty>();
  private currentQuestion: Question | null = null;

  constructor(blueprint: Blueprint, seed: number | string = Date.now()) {
    this.blueprint = blueprint;
    this.seed = typeof seed === "string" ? seedFromString(seed) : seed >>> 0;
    this.slots = [];
    for (const spec of blueprint.skills) {
      if (spec.source === "passage") {
        passageQuestions(getPassage(spec.id)).forEach((q, i) =>
          this.slots.push({ skill: spec, index: i, fixed: q }),
        );
      } else {
        for (let i = 0; i < blueprint.itemsPerSkill; i++)
          this.slots.push({ skill: spec, index: i });
      }
    }
  }

  get total(): number {
    return this.slots.length;
  }

  get answered(): number {
    return this.records.length;
  }

  get isComplete(): boolean {
    return this.position >= this.slots.length;
  }

  /** The passage text to show with the current question, if it is a reading question. */
  get currentPassageId(): string | null {
    const slot = this.slots[this.position];
    return slot?.skill.source === "passage" ? slot.skill.id : null;
  }

  /** The question to show now, or null when the check is complete. */
  current(): Question | null {
    if (this.isComplete) return null;
    if (this.currentQuestion) return this.currentQuestion;
    const slot = this.slots[this.position] as Slot;
    if (slot.fixed) {
      this.currentQuestion = slot.fixed;
      return slot.fixed;
    }
    const difficulty = this.blueprint.adaptive ? (this.level.get(slot.skill.id) ?? 2) : 2;
    const seed = deriveSeed(this.seed, this.position);
    this.currentQuestion =
      slot.skill.source === "math"
        ? generateQuestion(slot.skill.id, { seed, difficulty })
        : generateEnglishQuestion(slot.skill.id, { seed, difficulty });
    return this.currentQuestion;
  }

  /** Records an answer and moves on. Returns the feedback to show. */
  answer(input: string): CheckResult {
    const q = this.current();
    if (!q) throw new Error("The check is already complete");
    const result = checkAnswer(q, input);
    this.record(q, input, result.correct, false);
    return result;
  }

  /** Skips the current question (it does not count towards the score). */
  skip(): void {
    const q = this.current();
    if (!q) return;
    this.record(q, "", false, true);
  }

  private record(q: Question, given: string, correct: boolean, skipped: boolean): void {
    const slot = this.slots[this.position] as Slot;
    this.records.push({
      questionId: q.id,
      skill: slot.skill.id,
      difficulty: q.difficulty,
      prompt: q.prompt,
      answer: q.answer,
      given,
      correct,
      skipped,
    });
    if (this.blueprint.adaptive && !skipped && slot.skill.source !== "passage") {
      const lvl = this.level.get(slot.skill.id) ?? 2;
      this.level.set(
        slot.skill.id,
        (correct ? Math.min(3, lvl + 1) : Math.max(1, lvl - 1)) as Difficulty,
      );
    }
    this.position++;
    this.currentQuestion = null;
  }

  get responses(): readonly ResponseRecord[] {
    return this.records;
  }

  /** Scores the responses so far. Can be called before the check is complete. */
  result(): AssessmentResult {
    const skills: SkillResult[] = this.blueprint.skills.map((spec) => {
      const rs = this.records.filter((r) => r.skill === spec.id && !r.skipped);
      const correct = rs.filter((r) => r.correct).length;
      const highest = rs
        .filter((r) => r.correct)
        .reduce<number>((m, r) => Math.max(m, r.difficulty), 0) as Difficulty | 0;
      // Passage questions are fixed at medium difficulty, so a correct one counts as medium.
      const band = bandFor(rs.length, correct, highest);
      return {
        skill: spec.id,
        label: spec.label,
        source: spec.source,
        attempted: rs.length,
        correct,
        accuracy: rs.length ? correct / rs.length : 0,
        highestCorrectDifficulty: highest,
        band,
        recommendation: recommendationFor(spec, band),
      };
    });
    const attempted = skills.reduce((s, k) => s + k.attempted, 0);
    const correct = skills.reduce((s, k) => s + k.correct, 0);
    const strengths = skills.filter((s) => s.band === "secure").map((s) => s.label);
    const needs = skills.filter((s) => s.band === "needs-practice").map((s) => s.label);
    const developing = skills.filter((s) => s.band === "developing").map((s) => s.label);
    const nextSteps: string[] = [];
    if (needs.length)
      nextSteps.push(
        `Start with ${needs.slice(0, 2).join(" and ")}: short, regular practice works better than long sessions.`,
      );
    if (developing.length) nextSteps.push(`Then firm up ${developing.slice(0, 3).join(", ")}.`);
    if (strengths.length)
      nextSteps.push(`Celebrate the strengths: ${strengths.slice(0, 3).join(", ")}.`);
    if (!needs.length && !developing.length && strengths.length)
      nextSteps.push("Try the next grade's topics for a healthy challenge.");
    nextSteps.push(
      "Share the results with your child's teacher if you have questions about progress at school.",
    );
    return {
      blueprintId: this.blueprint.id,
      title: this.blueprint.title,
      subject: this.blueprint.subject,
      grade: this.blueprint.grade,
      totalAttempted: attempted,
      totalCorrect: correct,
      overallAccuracy: attempted ? correct / attempted : 0,
      skills,
      strengths,
      needsPractice: needs,
      nextSteps,
      scoring: SCORING,
      disclaimer: DISCLAIMER,
    };
  }

  /** Serialisable progress (no personal data). */
  toJSON(): {
    blueprint: Blueprint;
    seed: number;
    given: Array<{ input: string; skipped: boolean }>;
  } {
    return {
      blueprint: this.blueprint,
      seed: this.seed,
      given: this.records.map((r) => ({ input: r.given, skipped: r.skipped })),
    };
  }

  /** Restores a session by replaying the saved answers (deterministic). */
  static fromJSON(data: ReturnType<AssessmentSession["toJSON"]>): AssessmentSession {
    const s = new AssessmentSession(data.blueprint, data.seed);
    for (const g of data.given) {
      if (s.isComplete) break;
      if (g.skipped) s.skip();
      else s.answer(g.input);
    }
    return s;
  }
}
