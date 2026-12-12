import { getCurriculumTopic, TOPIC_MAP } from "@taleemsquare/curriculum";
import { passagesForGrade } from "@taleemsquare/english-tools";

export type SkillSource = "math" | "english" | "passage";

export interface SkillSpec {
  /** Topic or activity ID (math-engine, english-tools) or a passage ID. */
  id: string;
  label: string;
  source: SkillSource;
}

export interface Blueprint {
  id: string;
  title: string;
  subject: "math" | "english";
  description: string;
  skills: SkillSpec[];
  /** Items per skill (passages always use their own 4 questions). */
  itemsPerSkill: number;
  /** Adjust difficulty after each answer within a skill. */
  adaptive: boolean;
  /** US grade (K = 0) the blueprint targets, for reports. */
  grade: number;
}

export class BlueprintError extends Error {
  override name = "BlueprintError";
}

function gradeName(g: number): string {
  return g === 0 ? "Kindergarten" : `Grade ${g}`;
}

const skill = (id: string): SkillSpec => {
  const t = getCurriculumTopic(id);
  return { id, label: t.title, source: t.subject === "math" ? "math" : "english" };
};

/**
 * A diagnostic for one grade: the grade's own topics plus a few foundations
 * from the year before. "short" is about 12 questions, "standard" about 30.
 */
export function gradeDiagnostic(
  subject: "math" | "english",
  grade: number,
  length: "short" | "standard" = "standard",
): Blueprint {
  if (!Number.isInteger(grade) || grade < 0 || grade > 12)
    throw new BlueprintError("grade must be 0 (K) to 12");
  const maxSkills = length === "short" ? 6 : 10;
  const inGrade = TOPIC_MAP.filter(
    (t) => t.subject === subject && grade >= t.usGrades[0] && grade <= t.usGrades[1],
  );
  // Foundations: skills that finished last year, newest first (the ones most likely to be shaky).
  const foundations = TOPIC_MAP.filter(
    (t) => t.subject === subject && t.usGrades[1] === grade - 1,
  ).sort((a, b) => b.usGrades[0] - a.usGrades[0]);
  // Prefer topics that start in this grade (new learning), then continuing ones, then foundations.
  const ordered = [
    ...inGrade.filter((t) => t.usGrades[0] === grade),
    ...inGrade.filter((t) => t.usGrades[0] !== grade),
    ...foundations,
  ];
  const picked: SkillSpec[] = [];
  const foundationCount = Math.min(2, foundations.length);
  for (const t of foundations.slice(0, foundationCount)) picked.push(skill(t.id));
  for (const t of ordered) {
    if (picked.length >= maxSkills) break;
    if (!picked.some((p) => p.id === t.id)) picked.push(skill(t.id));
  }
  if (subject === "english" && grade <= 8) {
    const passage = passagesForGrade(Math.max(grade, 0))[0];
    if (passage)
      picked.push({ id: passage.id, label: `Reading: ${passage.title}`, source: "passage" });
  }
  if (picked.length === 0) throw new BlueprintError(`No ${subject} topics for ${gradeName(grade)}`);
  return {
    id: `${subject}-grade-${grade}-${length}`,
    title: `${gradeName(grade)} ${subject === "math" ? "Math" : "English and Reading"} skills check`,
    subject,
    description: `Checks ${picked.length} skills usually taught around ${gradeName(grade)}, including foundations from the year before.`,
    skills: picked,
    itemsPerSkill: length === "short" ? 2 : 3,
    adaptive: true,
    grade,
  };
}

/**
 * A 10-question grade-level skills check (used by <ts-grade-check>): five skills with two
 * questions each, or, for English in Grades K to 8, one reading passage (4 questions) plus
 * three skills with two questions each.
 */
export function gradeCheck(subject: "math" | "english", grade: number): Blueprint {
  if (!Number.isInteger(grade) || grade < 0 || grade > 12)
    throw new BlueprintError("grade must be 0 (K) to 12");
  const passage = subject === "english" && grade <= 8 ? passagesForGrade(grade)[0] : undefined;
  const wanted = passage ? 3 : 5;
  const distance = (t: { usGrades: readonly [number, number] }) =>
    grade < t.usGrades[0]
      ? t.usGrades[0] - grade
      : grade > t.usGrades[1]
        ? grade - t.usGrades[1]
        : 0;
  // Topics that start this grade first, then the rest of this grade, then the nearest other grades
  // (newest foundations first), so every grade from K to 12 gets a full check.
  const pool = TOPIC_MAP.filter((t) => t.subject === subject).sort(
    (a, b) =>
      distance(a) - distance(b) ||
      Number(b.usGrades[0] === grade) - Number(a.usGrades[0] === grade) ||
      b.usGrades[0] - a.usGrades[0],
  );
  const picked = pool.slice(0, wanted).map((t) => skill(t.id));
  if (picked.length < wanted)
    throw new BlueprintError(`Not enough ${subject} skills for ${gradeName(grade)}`);
  const skills: SkillSpec[] = passage
    ? [{ id: passage.id, label: `Reading: ${passage.title}`, source: "passage" }, ...picked]
    : picked;
  return {
    id: `${subject}-grade-${grade}-check10`,
    title: `${gradeName(grade)} ${subject === "math" ? "Math" : "English and Reading"} grade check`,
    subject,
    description: `Ten questions on skills usually taught around ${gradeName(grade)}, with foundations from the year before.`,
    skills,
    itemsPerSkill: 2,
    adaptive: true,
    grade,
  };
}

/** Readiness check for Algebra I (typically taken in Grade 8 or 9). */
export function algebraReadiness(): Blueprint {
  const ids = [
    "integers",
    "order-of-operations",
    "fraction-decimal-percent",
    "multiply-fractions",
    "ratios",
    "exponents",
    "evaluate-expressions",
    "one-step-equations",
    "two-step-equations",
    "slope",
  ];
  return {
    id: "algebra-readiness",
    title: "Algebra readiness check",
    subject: "math",
    description:
      "Checks the number and pre-algebra skills that Algebra I builds on: negative numbers, fractions, ratios, exponents, expressions and equations.",
    skills: ids.map(skill),
    itemsPerSkill: 3,
    adaptive: true,
    grade: 8,
  };
}

/** Reading skills check for a grade: one passage plus phonics, vocabulary and grammar where they fit. */
export function readingSkillsCheck(grade: number): Blueprint {
  const g = Math.max(0, Math.min(8, grade));
  const passages = passagesForGrade(g);
  if (passages.length === 0) throw new BlueprintError(`No reading passages for grade ${grade}`);
  const extras = TOPIC_MAP.filter(
    (t) => t.subject === "english" && g >= t.usGrades[0] && g <= t.usGrades[1],
  ).slice(0, 4);
  return {
    id: `reading-grade-${g}`,
    title: `${gradeName(g)} reading skills check`,
    subject: "english",
    description:
      "Comprehension questions on original passages, plus short word-level practice. A practice check, not a screening or diagnosis.",
    skills: [
      ...passages
        .slice(0, 2)
        .map((p) => ({ id: p.id, label: `Reading: ${p.title}`, source: "passage" as const })),
      ...extras.map((t) => skill(t.id)),
    ],
    itemsPerSkill: 2,
    adaptive: true,
    grade: g,
  };
}

/** A custom check from any topic or activity IDs in the curriculum map. */
export function customBlueprint(options: {
  title: string;
  subject: "math" | "english";
  skills: readonly string[];
  itemsPerSkill?: number;
  grade: number;
}): Blueprint {
  if (options.skills.length === 0) throw new BlueprintError("Choose at least one skill");
  return {
    id: `custom-${options.skills.join("-").slice(0, 60)}`,
    title: options.title,
    subject: options.subject,
    description: "A custom practice check.",
    skills: options.skills.map(skill),
    itemsPerSkill: options.itemsPerSkill ?? 3,
    adaptive: true,
    grade: options.grade,
  };
}
