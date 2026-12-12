"use client";

/**
 * @taleemsquare/react
 *
 * Typed React components for the 18 widgets in @taleemsquare/widgets. Safe for server rendering:
 * the components render plain custom-element tags, and the elements are registered in the browser
 * only. Needs React 18 or later. No tracking, no network requests.
 */
import type { AssessmentResult, Country } from "@taleemsquare/assessment";
import {
  COMPLETE_EVENT,
  type CompleteEventProps,
  createWidget,
  registerWidgets,
  type WidgetBaseProps,
  type WidgetDefinition,
} from "./create-widget.js";

export { COMPLETE_EVENT, type CompleteEventProps, registerWidgets, type WidgetBaseProps };

/** Detail of the `onComplete` event of quizzes and practice widgets. */
export interface QuizResult {
  correct: number;
  total: number;
}

/** Detail of the `onComplete` event of the skills checks. */
export interface CheckResult {
  result: AssessmentResult;
}

export type Difficulty = 1 | 2 | 3;
export type EnglishVariant = "en-US" | "en-GB";
export type Subject = "math" | "english";
export type SchoolSystem = "us" | "england" | "canada" | "australia" | "ib";

/** Shared by the quizzes. `seed` gives everyone the same questions. */
export interface QuizProps extends WidgetBaseProps, CompleteEventProps<QuizResult> {
  /** Number of questions, 1 to 50. Default 10. */
  count?: number;
  /** 1 easy, 2 medium, 3 hard. Default 2. */
  difficulty?: Difficulty;
  seed?: string | number;
  /** "game" shows a streak counter. */
  mode?: "practice" | "game";
  /** Replaces the heading. */
  heading?: string;
}

/** Shown by the three checks. All of it is off unless `tutoringHelp` is true. */
export interface TutoringHelpProps {
  /**
   * Shows one labelled, nofollow link under the results: "Book a free 45-minute assessment with a
   * TaleemSquare teacher". Default false. The link never carries anything about the child.
   */
  tutoringHelp?: boolean;
  /** Campaign tag for your own site, for example "my_school_site". Default "widget". */
  utmSource?: string;
  utmCampaign?: string;
  utmContent?: string;
  /** The family's school system, used to pick the closest page. Default "US". */
  country?: Country;
}

export interface FractionCalculatorProps extends WidgetBaseProps {
  /** Starting values, for example "3/4". */
  a?: string;
  op?: "+" | "-" | "×" | "÷" | "simplify";
  b?: string;
}
export interface PercentageCalculatorProps extends WidgetBaseProps {
  mode?: "of" | "what" | "change";
}
export interface MultiplicationTableProps extends WidgetBaseProps {
  /** Grid size, 5 to 20. Default 12. */
  size?: number;
}
export interface MultiplicationPracticeProps extends WidgetBaseProps {
  /** Tables to practise, for example [6, 7, 8]. Default 2 to 12. */
  tables?: number[] | string;
  /** Number of questions, 5 to 100. Default 20. */
  count?: number;
}
export interface MathPracticeProps extends QuizProps {
  /** A topic ID from @taleemsquare/math-engine. */
  topic?: string;
  /** Several topic IDs. */
  topics?: string | string[];
  /** US grade, 0 for Kindergarten. Used when no topic is set. */
  grade?: number;
}
export interface DailyChallengeProps extends QuizProps {
  grade?: number;
}
export interface ReadingQuizProps extends QuizProps {
  /** A passage ID from @taleemsquare/english-tools. */
  passage?: string;
  grade?: number;
  variant?: EnglishVariant;
}
export interface EnglishPracticeProps extends QuizProps {
  /** An activity ID such as "spelling", or several. */
  activity?: string | string[];
  variant?: EnglishVariant;
}
export interface WorksheetGeneratorProps extends WidgetBaseProps {
  /** The topic shown first. */
  topic?: string;
}
export interface ReadinessCheckerProps
  extends WidgetBaseProps,
    TutoringHelpProps,
    CompleteEventProps<CheckResult> {
  grade?: number;
  subject?: Subject;
}
export interface GradeCheckProps
  extends WidgetBaseProps,
    TutoringHelpProps,
    CompleteEventProps<CheckResult> {
  /** US grade, 0 for Kindergarten. UK Year is grade + 1. Default 5. */
  grade?: number;
  subject?: Subject;
}
export interface StudyPlannerProps extends WidgetBaseProps {
  system?: SchoolSystem;
  grade?: number;
}
export interface MatchGameProps extends WidgetBaseProps {
  set?: "fractions" | "multiplication" | "synonyms" | "antonyms";
  /** Pairs to match, 3 to 10. Default 6. */
  pairs?: number;
}
export interface SupportCheckerProps extends WidgetBaseProps, TutoringHelpProps {
  subject?: Subject;
  grade?: number;
}
export interface TutoringCostProps extends WidgetBaseProps {
  /** Currency symbol, for example "£". Default "$". */
  currency?: string;
}

const base = {
  accent: "accent",
  theme: "theme",
  attribution: "attribution",
};
const tutoring = {
  tutoringHelp: "tutoring-help",
  utmSource: "utm-source",
  utmCampaign: "utm-campaign",
  utmContent: "utm-content",
  country: "country",
};
const quiz = {
  ...base,
  count: "count",
  difficulty: "difficulty",
  seed: "seed",
  mode: "mode",
  heading: "heading",
};
// The element reads `heading` only when it is created.
const quizRemount = ["heading"] as const;

const def = (
  tag: string,
  attributes: Record<string, string>,
  remountOn?: readonly string[],
): WidgetDefinition => ({ tag, attributes: { ...base, ...attributes }, remountOn });

/** Add, subtract, multiply, divide and simplify fractions with steps. */
export const FractionCalculator = createWidget<FractionCalculatorProps>(
  def("ts-fraction-calculator", { a: "a", op: "op", b: "b" }, ["a", "op", "b"]),
);
/** Percent of a number, what percent, percent change. */
export const PercentageCalculator = createWidget<PercentageCalculatorProps>(
  def("ts-percentage-calculator", { mode: "mode" }, ["mode"]),
);
/** Accessible times-table grid. */
export const MultiplicationTable = createWidget<MultiplicationTableProps>(
  def("ts-multiplication-table", { size: "size" }),
);
/** Times-tables practice with strategy hints. */
export const MultiplicationPractice = createWidget<MultiplicationPracticeProps>(
  def("ts-multiplication-practice", { tables: "tables", count: "count" }),
);
/** Practice any topic or a whole grade. */
export const MathPractice = createWidget<MathPracticeProps>({
  tag: "ts-math-practice",
  attributes: { ...quiz, topic: "topic", topics: "topics", grade: "grade" },
  remountOn: quizRemount,
});
/** Equations, inequalities, expanding and factoring. */
export const AlgebraPractice = createWidget<MathPracticeProps>({
  tag: "ts-algebra-practice",
  attributes: { ...quiz, topic: "topic", topics: "topics", grade: "grade" },
  remountOn: quizRemount,
});
/** One question a day for a grade. */
export const DailyChallenge = createWidget<DailyChallengeProps>({
  tag: "ts-daily-challenge",
  attributes: { ...quiz, grade: "grade" },
  remountOn: quizRemount,
});
/** A passage with comprehension questions. */
export const ReadingQuiz = createWidget<ReadingQuizProps>({
  tag: "ts-reading-quiz",
  attributes: { ...quiz, passage: "passage", grade: "grade", variant: "variant" },
  remountOn: quizRemount,
});
/** Grammar, punctuation and parts of speech. */
export const GrammarQuiz = createWidget<EnglishPracticeProps>({
  tag: "ts-grammar-quiz",
  attributes: { ...quiz, activity: "activity", variant: "variant" },
  remountOn: quizRemount,
});
/** Synonyms and antonyms. */
export const VocabularyPractice = createWidget<EnglishPracticeProps>({
  tag: "ts-vocabulary-practice",
  attributes: { ...quiz, activity: "activity", variant: "variant" },
  remountOn: quizRemount,
});
/** Phonics, spelling, grammar or vocabulary. */
export const EnglishPractice = createWidget<EnglishPracticeProps>({
  tag: "ts-english-practice",
  attributes: { ...quiz, activity: "activity", variant: "variant" },
  remountOn: quizRemount,
});
/** Print worksheets or download PDFs. */
export const WorksheetGenerator = createWidget<WorksheetGeneratorProps>(
  def("ts-worksheet-generator", { topic: "topic" }, ["topic"]),
);
/** Short skills check with a parent report. */
export const ReadinessChecker = createWidget<ReadinessCheckerProps>(
  def("ts-readiness-checker", { ...tutoring, grade: "grade", subject: "subject" }),
);
/** 10-question grade-level check with a parent report. */
export const GradeCheck = createWidget<GradeCheckProps>(
  def("ts-grade-check", { ...tutoring, grade: "grade", subject: "subject" }),
);
/** Week-by-week learning plan with CSV and calendar export. */
export const StudyPlanner = createWidget<StudyPlannerProps>(
  def("ts-study-planner", { system: "system", grade: "grade" }, ["system", "grade"]),
);
/** Match fractions, times-table facts, synonyms or opposites. */
export const MatchGame = createWidget<MatchGameProps>(
  def("ts-match-game", { set: "set", pairs: "pairs" }),
);
/** "Does my child need extra support?" with balanced guidance. */
export const SupportChecker = createWidget<SupportCheckerProps>(
  def("ts-support-checker", { ...tutoring, subject: "subject", grade: "grade" }, [
    "subject",
    "grade",
  ]),
);
/** Cost and budget calculator using your own quoted prices. */
export const TutoringCost = createWidget<TutoringCostProps>(
  def("ts-tutoring-cost", { currency: "currency" }, ["currency"]),
);

/** Every component by the tag of the element it renders. */
export const COMPONENTS = {
  "ts-fraction-calculator": FractionCalculator,
  "ts-percentage-calculator": PercentageCalculator,
  "ts-multiplication-table": MultiplicationTable,
  "ts-multiplication-practice": MultiplicationPractice,
  "ts-math-practice": MathPractice,
  "ts-algebra-practice": AlgebraPractice,
  "ts-daily-challenge": DailyChallenge,
  "ts-reading-quiz": ReadingQuiz,
  "ts-grammar-quiz": GrammarQuiz,
  "ts-vocabulary-practice": VocabularyPractice,
  "ts-english-practice": EnglishPractice,
  "ts-worksheet-generator": WorksheetGenerator,
  "ts-readiness-checker": ReadinessChecker,
  "ts-grade-check": GradeCheck,
  "ts-study-planner": StudyPlanner,
  "ts-match-game": MatchGame,
  "ts-support-checker": SupportChecker,
  "ts-tutoring-cost": TutoringCost,
} as const;
