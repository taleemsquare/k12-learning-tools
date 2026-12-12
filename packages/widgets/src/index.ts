/**
 * @taleemsquare/widgets
 *
 * Embeddable, accessible learning widgets as standard Web Components. They
 * work in plain HTML, WordPress, React, Vue or any framework, and in an
 * iframe. Importing this module registers every element; import a single
 * module (e.g. "@taleemsquare/widgets/calculators") to register fewer.
 */
import { defineCalculators } from "./calculators.js";
import { defineGames } from "./games.js";
import { defineMultiplication } from "./multiplication.js";
import { definePractice } from "./practice.js";
import { defineTools } from "./tools.js";

export { attributionUrl, escapeHtml, TsElement } from "./base.js";
export { FractionCalculator, PercentageCalculator } from "./calculators.js";
export { MatchGame } from "./games.js";
export { explainFact, MultiplicationPractice, MultiplicationTable } from "./multiplication.js";
export {
  AlgebraPractice,
  DailyChallenge,
  EnglishPractice,
  GrammarQuiz,
  MathPractice,
  QuizElement,
  ReadingQuiz,
  VocabularyPractice,
} from "./practice.js";
export {
  GradeCheck,
  ReadinessChecker,
  StudyPlanner,
  SupportChecker,
  TutoringCost,
  WorksheetGenerator,
} from "./tools.js";

/** Every element this package provides, with a one-line description (used by the docs and demos). */
export const WIDGETS = [
  {
    tag: "ts-fraction-calculator",
    name: "Fraction calculator",
    description: "Add, subtract, multiply, divide and simplify fractions with steps.",
  },
  {
    tag: "ts-percentage-calculator",
    name: "Percentage calculator",
    description: "Percent of a number, what percent, and percent change, with working.",
  },
  {
    tag: "ts-multiplication-table",
    name: "Multiplication table",
    description: "Interactive, accessible times-table grid.",
  },
  {
    tag: "ts-multiplication-practice",
    name: "Times tables practice",
    description: "Practice chosen tables with strategy hints; progress stays on the device.",
  },
  {
    tag: "ts-math-practice",
    name: "Math practice",
    description: "Practice any of 70+ K-12 topics with worked solutions.",
  },
  {
    tag: "ts-algebra-practice",
    name: "Algebra practice",
    description: "Equations, inequalities, expanding and factoring.",
  },
  {
    tag: "ts-daily-challenge",
    name: "Daily math challenge",
    description: "One new question a day for a chosen grade.",
  },
  {
    tag: "ts-reading-quiz",
    name: "Reading comprehension",
    description: "Original passages with comprehension questions and explanations.",
  },
  {
    tag: "ts-grammar-quiz",
    name: "Grammar quiz",
    description: "Grammar, punctuation and parts of speech.",
  },
  {
    tag: "ts-vocabulary-practice",
    name: "Vocabulary practice",
    description: "Synonyms and antonyms by grade band.",
  },
  {
    tag: "ts-english-practice",
    name: "English practice",
    description: "Phonics, spelling, grammar or vocabulary, American or British spelling.",
  },
  {
    tag: "ts-worksheet-generator",
    name: "Worksheet generator",
    description: "Printable math worksheets and PDFs with answer keys.",
  },
  {
    tag: "ts-readiness-checker",
    name: "Grade readiness check",
    description: "Short skills check with a parent-friendly summary.",
  },
  {
    tag: "ts-grade-check",
    name: "Grade-level check",
    description: "10-question grade-level skills check with a parent report.",
  },
  {
    tag: "ts-study-planner",
    name: "Study and homeschool planner",
    description: "Week-by-week plan with CSV and calendar export.",
  },
  {
    tag: "ts-match-game",
    name: "Matching game",
    description: "Match fractions, times-table facts, synonyms or opposites.",
  },
  {
    tag: "ts-support-checker",
    name: "Support checker for parents",
    description: "Balanced guidance on whether extra help is needed.",
  },
  {
    tag: "ts-tutoring-cost",
    name: "Tutoring cost calculator",
    description: "Cost and budget planner using your own quoted prices.",
  },
] as const;

/** Registers every element. Called automatically when this module is imported in a browser. */
export function defineAll(): void {
  defineCalculators();
  defineMultiplication();
  definePractice();
  defineTools();
  defineGames();
}

if (typeof window !== "undefined" && typeof customElements !== "undefined") defineAll();
