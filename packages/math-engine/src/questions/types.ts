import type { Step } from "../calculators/types.js";
import type { Random } from "../random.js";

/** 1 = easy, 2 = medium, 3 = hard (relative to the topic's own grade band). */
export type Difficulty = 1 | 2 | 3;

export type Strand =
  | "counting-and-place-value"
  | "addition-and-subtraction"
  | "multiplication-and-division"
  | "fractions"
  | "decimals-and-percentages"
  | "ratio-and-proportion"
  | "number-theory"
  | "algebra"
  | "functions-and-sequences"
  | "geometry"
  | "measurement"
  | "statistics-and-probability"
  | "trigonometry"
  | "calculus";

/**
 * How an answer is checked:
 * - integer / number: numeric value (fractions and decimals that are equal are accepted;
 *   `tolerance` allows rounding)
 * - fraction: exact value, with an optional required `form`
 * - choice: one of `choices` (or its letter A, B, C...)
 * - text: normalised text match against `answer` and `accept`
 * - expression: an expression in one variable, compared by value at several points
 * - inequality: e.g. "x < 4" (also accepts "4 > x")
 * - pair: an ordered pair such as "x = 2, y = -1" or "(2, -1)"
 * - set: an unordered list of numbers such as "x = -3 or x = 2"
 * - time: a clock time such as "4:15 PM" (24-hour input is accepted)
 */
export type AnswerKind =
  | "integer"
  | "number"
  | "fraction"
  | "choice"
  | "text"
  | "expression"
  | "inequality"
  | "pair"
  | "set"
  | "time";

export type AnswerForm = "any" | "simplest" | "mixed" | "improper" | "factored";

export interface QuestionBody {
  prompt: string;
  answer: string;
  kind: AnswerKind;
  solution: Step[];
  choices?: string[];
  accept?: string[];
  tolerance?: number;
  form?: AnswerForm;
  /** Variable used by expression and inequality answers (default "x"). */
  variable?: string;
  hint?: string;
}

export interface Question extends QuestionBody {
  /** Stable ID: topic:difficulty:seed. The same ID always regenerates the same question. */
  id: string;
  topic: string;
  difficulty: Difficulty;
  seed: number;
}

export interface Topic {
  id: string;
  title: string;
  strand: Strand;
  /** Typical US grade band where the skill is taught (K = 0). Other systems: see @taleemsquare/curriculum. */
  grades: readonly [number, number];
  description: string;
  generate(rng: Random, difficulty: Difficulty): QuestionBody;
}
