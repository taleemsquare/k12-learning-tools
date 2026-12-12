/**
 * The logic behind each tool, as plain functions. server.ts wraps them for MCP.
 * Nothing here makes network requests, and nothing is stored between calls.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  AssessmentSession,
  type Country,
  DISCLAIMER,
  gradeCheck,
  SCORING,
} from "@taleemsquare/assessment";
import {
  type CurriculumTopic,
  convertGrade,
  type GradeLevel,
  getCurriculumTopic,
  gradeForUsGrade,
  nextTopics,
  placeTopic,
  prerequisiteChain,
  SYSTEMS,
  type SystemId,
  topicsForGradeLevel,
  UAE,
} from "@taleemsquare/curriculum";
import {
  ENGLISH_ACTIVITIES,
  type EnglishVariant,
  generateEnglishQuestion,
  getEnglishActivity,
  getPassage,
  PASSAGES,
  passageQuestions,
  passagesForGrade,
  passageText,
  wordCount,
} from "@taleemsquare/english-tools";
import {
  checkAnswer,
  type Difficulty,
  deriveSeed,
  generateQuestionSet,
  gradeLabel,
  hasTopic,
  type Question,
  questionFromId,
  seedFromString,
  TOPICS,
} from "@taleemsquare/math-engine";
import {
  createWorksheet,
  renderWorksheetHtml,
  renderWorksheetPdf,
} from "@taleemsquare/worksheet-generator";

/** A problem the caller can fix (unknown topic, bad grade). Shown to the assistant as a tool error. */
export class ToolInputError extends Error {
  override name = "ToolInputError";
}

export type Level = "easy" | "medium" | "hard" | "mixed";
const LEVEL_NUMBER: Record<Exclude<Level, "mixed">, Difficulty> = { easy: 1, medium: 2, hard: 3 };

const gradeText = (g: readonly [number, number]) =>
  g[0] === g[1] ? gradeLabel(g[0]) : `${gradeLabel(g[0])} to ${gradeLabel(g[1])}`;

function randomSeed(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] as number;
}

const toSeedNumber = (seed: string | number | undefined): number =>
  seed === undefined ? randomSeed() : typeof seed === "string" ? seedFromString(seed) : seed >>> 0;

function unknownTopic(id: string): ToolInputError {
  const needle = id.toLowerCase();
  const names = [...TOPICS.map((t) => t.id), ...ENGLISH_ACTIVITIES.map((a) => a.id)];
  const close = names.filter((n) => n.includes(needle) || needle.includes(n)).slice(0, 5);
  return new ToolInputError(
    `Unknown topic "${id}".${close.length ? ` Did you mean: ${close.join(", ")}?` : ""} Call list_topics to see every topic ID.`,
  );
}

// ---------------------------------------------------------------- list_topics

export interface TopicEntry {
  id: string;
  title: string;
  subject: "math" | "english";
  grades: string;
  strand: string;
  description: string;
}

export function listTopics(options: {
  subject?: "math" | "english" | "all";
  grade?: number;
  strand?: string;
}) {
  const subject = options.subject ?? "all";
  const inGrade = (g: readonly [number, number]) =>
    options.grade === undefined || (options.grade >= g[0] && options.grade <= g[1]);
  const strand = options.strand?.toLowerCase();
  const topics: TopicEntry[] = [];
  if (subject !== "english") {
    for (const t of TOPICS) {
      if (inGrade(t.grades) && (!strand || t.strand.includes(strand)))
        topics.push({
          id: t.id,
          title: t.title,
          subject: "math",
          grades: gradeText(t.grades),
          strand: t.strand,
          description: t.description,
        });
    }
  }
  if (subject !== "math") {
    for (const a of ENGLISH_ACTIVITIES) {
      if (inGrade(a.grades) && (!strand || a.skill.includes(strand)))
        topics.push({
          id: a.id,
          title: a.title,
          subject: "english",
          grades: gradeText(a.grades),
          strand: a.skill,
          description: a.description,
        });
    }
  }
  const passages =
    subject === "math"
      ? []
      : PASSAGES.filter((p) => inGrade(p.grades)).map((p) => ({
          id: p.id,
          title: p.title,
          genre: p.genre,
          grades: gradeText(p.grades),
        }));
  return { count: topics.length, topics, passages };
}

// ----------------------------------------------------------- curriculum_lookup

const COUNTRY_SYSTEM: Record<Country, SystemId> = {
  US: "us",
  UK: "england",
  CA: "canada",
  AU: "australia",
  AE: "us",
};

function resolveLevel(system: SystemId, grade: string | number): GradeLevel {
  const raw = String(grade).trim().toLowerCase();
  const levels = SYSTEMS[system].grades;
  const byCode = levels.find((g) => g.code.toLowerCase() === raw);
  if (byCode) return byCode;
  let n: number | undefined;
  if (["k", "kindergarten", "prep", "foundation", "reception", "r", "f"].includes(raw)) n = 0;
  else {
    const m = /^(?:grade|year|yr|y|g)?\s*(\d{1,2})(?:st|nd|rd|th)?$/.exec(raw);
    if (m) n = Number(m[1]);
  }
  if (n !== undefined) {
    // England numbers school years (Year 5 is about US Grade 4); the other systems match by age.
    const level =
      system === "england"
        ? levels.find((g) => g.usGradeByAge === n - 1)
        : levels.find((g) => g.usGradeByAge === n);
    if (level) return level;
  }
  throw new ToolInputError(
    `Unknown grade "${grade}" in ${SYSTEMS[system].name}. Use one of: ${levels.map((g) => g.code).join(", ")}.`,
  );
}

const topicSummary = (t: CurriculumTopic) => ({
  id: t.id,
  title: t.title,
  subject: t.subject,
  strand: t.strand,
  usGrades: gradeText(t.usGrades),
  ccss: [...t.ccss],
  prerequisites: t.prerequisites.map((p) => getCurriculumTopic(p).title),
});

export function curriculumLookup(options: {
  country: Country;
  grade?: string | number;
  system?: SystemId;
  subject?: "math" | "english";
  topicId?: string;
}) {
  const system =
    options.country === "AE" && options.system ? options.system : COUNTRY_SYSTEM[options.country];
  const sys = SYSTEMS[system];
  const note =
    "A guide built from typical age and US placement. It is not an official curriculum document; check your school's own scope and sequence.";
  const base = {
    system: { id: sys.id, name: sys.name, notes: sys.notes },
    ...(options.country === "AE" ? { uae: UAE.notes } : {}),
    note,
  };
  if (options.topicId) {
    let topic: CurriculumTopic;
    try {
      topic = getCurriculumTopic(options.topicId);
    } catch {
      throw unknownTopic(options.topicId);
    }
    return {
      ...base,
      topic: topicSummary(topic),
      placement: placeTopic(topic.id, system),
      prerequisiteChain: prerequisiteChain(topic.id).map((id) => getCurriculumTopic(id).title),
      nextTopics: nextTopics(topic.id).map((t) => ({ id: t.id, title: t.title })),
    };
  }
  if (options.grade === undefined)
    throw new ToolInputError("Give a grade (for example 5, Y6 or K), or a topicId.");
  const level = resolveLevel(system, options.grade);
  const equivalents = (Object.keys(SYSTEMS) as SystemId[])
    .filter((id) => id !== system && id !== "ib")
    .map((id) => {
      const g = convertGrade(system, level.code, id);
      return g ? { system: id, code: g.code, label: g.label } : null;
    })
    .filter((x): x is { system: SystemId; code: string; label: string } => x !== null);
  const topics = topicsForGradeLevel(system, level.code, options.subject).map(topicSummary);
  return {
    ...base,
    grade: {
      code: level.code,
      label: level.label,
      stage: level.stage,
      typicalAgeStart: level.typicalAgeStart,
      usGrade: gradeForUsGrade("us", Math.max(0, level.usGradeByAge))?.label ?? null,
    },
    equivalents,
    count: topics.length,
    topics,
  };
}

// ----------------------------------------------------------- generate_practice

export interface PracticeQuestion {
  number: number;
  id: string;
  prompt: string;
  kind: string;
  choices?: string[];
  hint?: string;
  answer?: string;
  solution?: Array<{ text: string; math?: string }>;
}

const present = (q: Question, number: number, withAnswers: boolean): PracticeQuestion => ({
  number,
  id: q.id,
  prompt: q.prompt,
  kind: q.kind,
  ...(q.choices ? { choices: q.choices } : {}),
  ...(q.hint ? { hint: q.hint } : {}),
  ...(withAnswers ? { answer: q.answer, solution: q.solution } : {}),
});

export function generatePractice(options: {
  topic: string;
  level?: Level;
  count?: number;
  seed?: string | number;
  variant?: EnglishVariant;
  includeAnswers?: boolean;
}) {
  const level = options.level ?? "medium";
  const count = options.count ?? 5;
  const seed = toSeedNumber(options.seed);
  const withAnswers = options.includeAnswers === true;
  const variant = options.variant ?? "en-US";
  let questions: Question[];
  let title: string;
  let subject: "math" | "english";
  if (hasTopic(options.topic)) {
    subject = "math";
    title = TOPICS.find((t) => t.id === options.topic)?.title ?? options.topic;
    questions = generateQuestionSet({
      topics: [options.topic],
      count,
      seed,
      difficulty: level === "mixed" ? "mixed" : LEVEL_NUMBER[level],
    });
  } else {
    let activity: ReturnType<typeof getEnglishActivity>;
    try {
      activity = getEnglishActivity(options.topic);
    } catch {
      throw unknownTopic(options.topic);
    }
    subject = "english";
    title = activity.title;
    questions = Array.from({ length: count }, (_, i) =>
      generateEnglishQuestion(activity.id, {
        seed: deriveSeed(seed, i),
        difficulty:
          level === "mixed"
            ? ((1 + Math.floor((i * 3) / count)) as Difficulty)
            : LEVEL_NUMBER[level],
        variant,
      }),
    );
  }
  return {
    topic: options.topic,
    title,
    subject,
    level,
    seed,
    ...(subject === "english" ? { variant } : {}),
    note: "Use check_answer with a question id to mark an answer. The same seed always gives the same questions.",
    questions: questions.map((q, i) => present(q, i + 1, withAnswers)),
  };
}

// ---------------------------------------------------------------- check_answer

/** Rebuilds a question from its id: `topic:level:seed` (math or English activity) or `passage:<id>:<n>`. */
export function resolveQuestion(id: string, variant: EnglishVariant = "en-US"): Question {
  const passage = /^passage:([a-z0-9-]+):(\d+)$/.exec(id);
  if (passage) {
    let questions: Question[];
    try {
      questions = passageQuestions(getPassage(passage[1] as string), variant);
    } catch {
      throw new ToolInputError(`Unknown passage in question id "${id}".`);
    }
    const q = questions[Number(passage[2])];
    if (!q) throw new ToolInputError(`Question id "${id}" does not exist.`);
    return q;
  }
  const m = /^([a-z0-9-]+):([123]):(\d+)$/.exec(id);
  if (!m) {
    throw new ToolInputError(
      `"${id}" is not a question id. Ids look like add-unlike-fractions:2:12345 or passage:how-bees-help-plants:0 and come from generate_practice, grade_check or reading_passage.`,
    );
  }
  const topic = m[1] as string;
  if (hasTopic(topic)) return questionFromId(id);
  try {
    return generateEnglishQuestion(topic, {
      seed: Number(m[3]),
      difficulty: Number(m[2]) as Difficulty,
      variant,
    });
  } catch {
    throw unknownTopic(topic);
  }
}

export function checkAnswerTool(options: {
  questionId: string;
  answer: string;
  variant?: EnglishVariant;
}) {
  const q = resolveQuestion(options.questionId, options.variant);
  const result = checkAnswer(q, options.answer);
  return {
    questionId: q.id,
    prompt: q.prompt,
    correct: result.correct,
    ...(result.almost ? { almost: true } : {}),
    feedback: result.feedback,
    correctAnswer: q.answer,
    solution: q.solution,
  };
}

// --------------------------------------------------------------- make_worksheet

export interface WorksheetConfig {
  /** Directory the user chose when starting the server. Files are only ever written here. */
  outputDir?: string;
}

const safeName = (s: string) => s.replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 80);

export async function makeWorksheet(
  options: {
    topics: string[];
    count?: number;
    level?: Level;
    seed?: string | number;
    title?: string;
    paper?: "letter" | "a4";
    includeAnswerKey?: boolean;
    includeSolutions?: boolean;
    save?: "none" | "html" | "pdf" | "both";
  },
  config: WorksheetConfig = {},
) {
  for (const t of options.topics) if (!hasTopic(t)) throw unknownTopic(t);
  const level = options.level ?? "medium";
  const ws = createWorksheet({
    topics: options.topics,
    count: options.count ?? 12,
    seed: options.seed,
    difficulty: level === "mixed" ? "mixed" : LEVEL_NUMBER[level],
    ...(options.title ? { title: options.title } : {}),
  });
  const render = {
    paper: options.paper ?? "letter",
    includeAnswerKey: options.includeAnswerKey ?? true,
    includeSolutions: options.includeSolutions ?? false,
    showNameLine: true,
  } as const;
  const html = renderWorksheetHtml(ws, render);
  const save = options.save ?? "none";
  const saved: string[] = [];
  let note: string | undefined;
  if (save !== "none") {
    if (!config.outputDir) {
      note =
        "Nothing was saved: the person running this server has not set an output folder (start it with --output-dir or TALEEMSQUARE_MCP_OUTPUT_DIR). The HTML is returned here and can be saved or printed from a browser.";
    } else {
      const dir = resolve(config.outputDir);
      await mkdir(dir, { recursive: true });
      const base = join(dir, `worksheet-${safeName(ws.id)}`);
      if (save === "html" || save === "both") {
        await writeFile(`${base}.html`, html, "utf8");
        saved.push(`${base}.html`);
      }
      if (save === "pdf" || save === "both") {
        await writeFile(`${base}.pdf`, await renderWorksheetPdf(ws, render));
        saved.push(`${base}.pdf`);
      }
    }
  }
  return {
    summary: {
      id: ws.id,
      title: ws.title,
      subtitle: ws.subtitle,
      topics: ws.topics,
      questionCount: ws.questions.length,
      seed: ws.seed,
      paper: render.paper,
      savedFiles: saved,
      ...(note ? { note } : {}),
    },
    html,
  };
}

// ------------------------------------------------------------ reading_passage

export function readingPassage(options: {
  passageId?: string;
  grade?: number;
  index?: number;
  variant?: EnglishVariant;
  includeQuestions?: boolean;
  includeAnswers?: boolean;
}) {
  const variant = options.variant ?? "en-US";
  if (options.passageId === undefined && options.grade === undefined) {
    return {
      choose: "Give a passageId or a grade.",
      passages: PASSAGES.map((p) => ({
        id: p.id,
        title: p.title,
        genre: p.genre,
        grades: gradeText(p.grades),
      })),
    };
  }
  let passage: (typeof PASSAGES)[number];
  if (options.passageId !== undefined) {
    try {
      passage = getPassage(options.passageId);
    } catch {
      throw new ToolInputError(
        `Unknown passage "${options.passageId}". Call reading_passage with no arguments to list them.`,
      );
    }
  } else {
    const list = passagesForGrade(options.grade as number);
    const found = list[(options.index ?? 0) % Math.max(list.length, 1)];
    if (!found)
      throw new ToolInputError(
        `No passage for ${gradeLabel(options.grade as number)}. Passages cover Kindergarten to Grade 8.`,
      );
    passage = found;
  }
  const withQuestions = options.includeQuestions !== false;
  return {
    id: passage.id,
    title: passage.title,
    genre: passage.genre,
    grades: gradeText(passage.grades),
    words: wordCount(passage.text),
    variant,
    text: passageText(passage, variant),
    ...(withQuestions
      ? {
          questions: passageQuestions(passage, variant).map((q, i) =>
            present(q, i + 1, options.includeAnswers === true),
          ),
        }
      : {}),
  };
}

// ------------------------------------------------- grade_check / score_grade_check

/** The MCP grade check is not adaptive, so a score can be computed later from the answers alone. */
function gradeCheckSession(subject: "math" | "english", grade: number, seed: number) {
  const blueprint = { ...gradeCheck(subject, grade), adaptive: false };
  return new AssessmentSession(blueprint, seed);
}

export function startGradeCheck(options: {
  subject: "math" | "english";
  grade: number;
  seed?: string | number;
}) {
  const seed = toSeedNumber(options.seed);
  const session = gradeCheckSession(options.subject, options.grade, seed);
  const title = session.blueprint.title;
  const questions: Array<PracticeQuestion & { skill: string }> = [];
  let passage: { id: string; title: string; text: string } | undefined;
  const skillById = new Map(session.blueprint.skills.map((s) => [s.id, s.label]));
  while (!session.isComplete) {
    const q = session.current() as Question;
    const passageId = session.currentPassageId;
    if (passageId && !passage) {
      const p = getPassage(passageId);
      passage = { id: p.id, title: p.title, text: passageText(p) };
    }
    const skillId = passageId ?? q.topic;
    questions.push({
      ...present(q, questions.length + 1, false),
      skill: skillById.get(skillId) ?? skillById.get(q.topic) ?? q.topic,
    });
    session.skip();
  }
  return {
    title,
    subject: options.subject,
    grade: options.grade,
    seed,
    total: questions.length,
    ...(passage ? { passage } : {}),
    howToScore:
      "Ask the child each question in order, then call score_grade_check with the same subject, grade and seed and the answers in order (use an empty string to skip a question).",
    disclaimer: DISCLAIMER,
    questions,
  };
}

export function scoreGradeCheck(options: {
  subject: "math" | "english";
  grade: number;
  seed: number;
  answers: string[];
}) {
  const session = gradeCheckSession(options.subject, options.grade, options.seed);
  if (options.answers.length > session.total)
    throw new ToolInputError(
      `This check has ${session.total} questions; got ${options.answers.length} answers.`,
    );
  for (const a of options.answers) {
    if (a.trim() === "") session.skip();
    else session.answer(a);
  }
  const result = session.result();
  const practice = result.skills
    .filter((s) => s.band === "needs-practice" || s.band === "developing")
    .map((s) => ({
      skill: s.label,
      band: s.band,
      tool: s.source === "passage" ? "reading_passage" : "generate_practice",
      id: s.skill,
    }));
  return {
    title: result.title,
    subject: result.subject,
    grade: result.grade,
    answered: result.totalAttempted,
    correct: result.totalCorrect,
    total: session.total,
    overallAccuracy: Math.round(result.overallAccuracy * 100),
    skills: result.skills.map((s) => ({
      skill: s.label,
      attempted: s.attempted,
      correct: s.correct,
      band: s.band,
      recommendation: s.recommendation,
    })),
    strengths: result.strengths,
    needsPractice: result.needsPractice,
    nextSteps: result.nextSteps,
    practiceWith: practice,
    review: session.responses.map((r, i) => ({
      number: i + 1,
      prompt: r.prompt,
      given: r.given,
      correct: r.correct,
      skipped: r.skipped,
      answer: r.answer,
    })),
    scoring: {
      secure: SCORING.secure,
      developing: SCORING.developing,
      needsPractice: SCORING.needsPractice,
      notEnoughEvidence: SCORING.notEnoughEvidence,
    },
    disclaimer: result.disclaimer,
  };
}
