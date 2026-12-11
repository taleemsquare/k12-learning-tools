import {
  type Difficulty,
  generateQuestionSet,
  getTopic,
  type Question,
  seedFromString,
} from "@taleemsquare/math-engine";

export interface WorksheetOptions {
  /** Topic IDs from @taleemsquare/math-engine (see TOPICS). */
  topics: readonly string[];
  /** Number of questions, 1 to 60. */
  count: number;
  /** Any number or text. The same seed always gives the same worksheet. Random if omitted. */
  seed?: number | string;
  difficulty?: Difficulty | "mixed";
  title?: string;
  subtitle?: string;
}

export interface Worksheet {
  /** Short code that recreates this exact worksheet (see parseWorksheetId). */
  id: string;
  title: string;
  subtitle: string;
  topics: string[];
  difficulty: Difficulty | "mixed";
  seed: number;
  questions: Question[];
}

const DIFF_CODE: Record<string, string> = { "1": "e", "2": "m", "3": "h", mixed: "x" };
const CODE_DIFF: Record<string, Difficulty | "mixed"> = { e: 1, m: 2, h: 3, x: "mixed" };
const DIFF_LABEL: Record<string, string> = {
  "1": "Easy",
  "2": "Medium",
  "3": "Hard",
  mixed: "Mixed (easy to hard)",
};

export class WorksheetOptionsError extends Error {
  override name = "WorksheetOptionsError";
}

function randomSeed(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] as number;
}

/** Builds a worksheet. Pure and deterministic when a seed is given. */
export function createWorksheet(options: WorksheetOptions): Worksheet {
  const topics = [...new Set(options.topics)];
  if (topics.length === 0) throw new WorksheetOptionsError("Choose at least one topic");
  if (topics.length > 12) throw new WorksheetOptionsError("Choose at most 12 topics");
  if (!Number.isInteger(options.count) || options.count < 1 || options.count > 60) {
    throw new WorksheetOptionsError("A worksheet can have 1 to 60 questions");
  }
  const topicObjects = topics.map((t) => getTopic(t));
  const seed =
    options.seed === undefined
      ? randomSeed()
      : typeof options.seed === "string"
        ? seedFromString(options.seed)
        : options.seed >>> 0;
  const difficulty = options.difficulty ?? 2;
  const questions = generateQuestionSet({ topics, count: options.count, seed, difficulty });
  const title =
    options.title?.trim() ||
    (topicObjects.length === 1
      ? (topicObjects[0]?.title ?? "Math practice")
      : "Mixed math practice");
  const subtitle =
    options.subtitle?.trim() || `${options.count} questions · ${DIFF_LABEL[String(difficulty)]}`;
  return {
    id: encodeWorksheetId(topics, difficulty, options.count, seed),
    title,
    subtitle,
    topics,
    difficulty,
    seed,
    questions,
  };
}

export function encodeWorksheetId(
  topics: readonly string[],
  difficulty: Difficulty | "mixed",
  count: number,
  seed: number,
): string {
  return `${topics.join(".")}_${DIFF_CODE[String(difficulty)]}${count}_${(seed >>> 0).toString(36)}`;
}

/** Turns a worksheet ID back into options, or null if the ID is not valid. */
export function parseWorksheetId(id: string): WorksheetOptions | null {
  const m = /^([a-z0-9-]+(?:\.[a-z0-9-]+)*)_([emhx])(\d{1,2})_([0-9a-z]{1,7})$/.exec(id.trim());
  if (!m) return null;
  const seed = Number.parseInt(m[4] as string, 36);
  if (!Number.isSafeInteger(seed) || seed > 0xffffffff) return null;
  return {
    topics: (m[1] as string).split("."),
    difficulty: CODE_DIFF[m[2] as string] as Difficulty | "mixed",
    count: Number(m[3]),
    seed,
  };
}

/** Recreates a worksheet from its ID (for "find this sheet again" links). */
export function worksheetFromId(
  id: string,
  overrides: Pick<WorksheetOptions, "title" | "subtitle"> = {},
): Worksheet {
  const options = parseWorksheetId(id);
  if (!options) throw new WorksheetOptionsError(`"${id}" is not a valid worksheet ID`);
  return createWorksheet({ ...options, ...overrides });
}
