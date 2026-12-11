/**
 * @taleemsquare/math-engine
 *
 * Exact fraction arithmetic, step-by-step calculators and a deterministic
 * K-12 question generator with answer checking. No dependencies, no network,
 * no tracking: everything runs locally in the browser or in Node.js.
 */
export * from "./calculators/index.js";
export {
  compileExpression,
  evaluateArithmetic,
  expressionsEqual,
  normalizeExpression,
} from "./expression.js";
export { formatInt, formatNumber, roundTo } from "./format.js";
export { type CheckResult, checkAnswer, normalizeText, parseClock } from "./questions/check.js";
export {
  generateQuestion,
  generateQuestionSet,
  getTopic,
  hasTopic,
  type QuestionSetOptions,
  questionFromId,
  TOPICS,
  topicsForGrade,
  UnknownTopicError,
} from "./questions/registry.js";
export type {
  AnswerForm,
  AnswerKind,
  Difficulty,
  Question,
  QuestionBody,
  Strand,
  Topic,
} from "./questions/types.js";
export { createRandom, deriveSeed, type Random, seedFromString } from "./random.js";
export * as rational from "./rational.js";
export {
  formatDecimal,
  formatFraction,
  formatMixed,
  parseRational,
  type Rational,
  rat,
} from "./rational.js";

/** Grade labels used across the packages (US system, K = 0). */
export function gradeLabel(grade: number): string {
  if (grade === 0) return "Kindergarten";
  return `Grade ${grade}`;
}
