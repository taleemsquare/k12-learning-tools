/**
 * @taleemsquare/curriculum
 *
 * An open K-12 topic map for Math and English with prerequisites, Common Core
 * domain codes, grade equivalence between the US, England, Canada, Australia
 * and IB systems (by typical age), links to official sources, and a learning
 * plan / homeschool schedule generator with CSV and calendar export.
 *
 * Original mapping, licensed CC BY 4.0 (data) and MIT (code). It is a guide,
 * not an official curriculum document.
 */
export const DATASET_VERSION = "0.1.0";

export {
  createLearningPlan,
  type LearningPlan,
  type PlanOptions,
  PlanOptionsError,
  type PlanSession,
  type PlanWeek,
  planToCsv,
  planToIcs,
} from "./planner.js";
export { getSource, SOURCES, type Source } from "./sources.js";
export {
  convertGrade,
  type GradeLevel,
  gradeForUsGrade,
  type SchoolSystem,
  SYSTEMS,
  type SystemId,
  UAE,
} from "./systems.js";
export {
  type CurriculumTopic,
  getCurriculumTopic,
  nextTopics,
  orderTopics,
  type Placement,
  placeTopic,
  prerequisiteChain,
  STRAND_LABELS,
  type Subject,
  TOPIC_MAP,
  topicsForGradeLevel,
} from "./topics.js";
