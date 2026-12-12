/**
 * @taleemsquare/assessment
 *
 * Local, transparent skills checks for K-12 Math and Reading/English, with
 * adaptive difficulty, published scoring rules and parent-friendly results,
 * plus balanced parent decision tools (support checker, cost calculator,
 * budget planner, format comparison). Nothing is sent anywhere.
 *
 * These are practice checks, not standardised or clinically validated tests,
 * and they do not diagnose learning differences.
 */
export {
  algebraReadiness,
  type Blueprint,
  BlueprintError,
  customBlueprint,
  gradeCheck,
  gradeDiagnostic,
  readingSkillsCheck,
  type SkillSource,
  type SkillSpec,
} from "./blueprints.js";
export {
  bookingPath,
  buildNextSteps,
  type Concern,
  type Country,
  isVerifiedPath,
  leadUrl,
  type NextStepsOptions,
  type NextStepsSection,
  PRACTICE_BASE_URL,
  type PracticeSuggestion,
  TUTORING_DISCLOSURE,
  TUTORING_LINK_LABEL,
  type TutoringHelpOptions,
  type TutoringLink,
  tutoringLinkFor,
  tutoringPath,
  VERIFIED_PATHS,
  type VerifiedPath,
} from "./next-steps.js";
export {
  type CostInput,
  type CostResult,
  type FormatInfo,
  PARENT_CHECKLIST,
  SUPPORT_FORMATS,
  SUPPORT_QUESTIONS,
  type SupportLevel,
  type SupportOption,
  type SupportQuestion,
  type SupportResult,
  supportChecker,
  tutoringBudget,
  tutoringCost,
} from "./parent-tools.js";
export {
  type AssessmentResult,
  AssessmentSession,
  type Band,
  DISCLAIMER,
  type ResponseRecord,
  SCORING,
  type SkillResult,
} from "./session.js";
