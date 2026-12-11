import { createRandom, deriveSeed, seedFromString } from "../random.js";
import { advancedTopics } from "./topics/advanced.js";
import { algebraTopics } from "./topics/algebra.js";
import { decimalRatioTopics } from "./topics/decimals-ratio.js";
import { fractionTopics } from "./topics/fractions.js";
import { geometryDataTopics } from "./topics/geometry-data.js";
import { wholeNumberTopics } from "./topics/whole-numbers.js";
import type { Difficulty, Question, Strand, Topic } from "./types.js";

/** Every topic, ordered roughly from Kindergarten to Grade 12. */
export const TOPICS: readonly Topic[] = [
  ...wholeNumberTopics,
  ...fractionTopics,
  ...decimalRatioTopics,
  ...geometryDataTopics,
  ...algebraTopics,
  ...advancedTopics,
].sort((x, y) => x.grades[0] - y.grades[0] || x.grades[1] - y.grades[1]);

const BY_ID = new Map(TOPICS.map((t) => [t.id, t]));

export class UnknownTopicError extends Error {
  override name = "UnknownTopicError";
}

export function getTopic(id: string): Topic {
  const topic = BY_ID.get(id);
  if (!topic) throw new UnknownTopicError(`Unknown topic "${id}". See TOPICS for the list.`);
  return topic;
}

export function hasTopic(id: string): boolean {
  return BY_ID.has(id);
}

/** Topics taught in a US grade (K = 0), optionally including a review band of earlier grades. */
export function topicsForGrade(
  grade: number,
  options: { includeReview?: boolean; strand?: Strand } = {},
): Topic[] {
  return TOPICS.filter((t) => {
    const inBand = grade >= t.grades[0] && grade <= t.grades[1];
    const review = options.includeReview && t.grades[1] === grade - 1;
    return (inBand || review) && (!options.strand || t.strand === options.strand);
  });
}

/** Generates one question. The same topic, difficulty and seed always give the same question. */
export function generateQuestion(
  topicId: string,
  options: { seed: number; difficulty?: Difficulty },
): Question {
  const topic = getTopic(topicId);
  const difficulty = options.difficulty ?? 2;
  const seed = options.seed >>> 0;
  const body = topic.generate(createRandom(seed), difficulty);
  return { ...body, id: `${topic.id}:${difficulty}:${seed}`, topic: topic.id, difficulty, seed };
}

/** Recreates a question from its ID ("topic:difficulty:seed"). */
export function questionFromId(id: string): Question {
  const m = /^([a-z0-9-]+):([123]):(\d+)$/.exec(id);
  if (!m) throw new UnknownTopicError(`Invalid question id "${id}"`);
  return generateQuestion(m[1] as string, {
    seed: Number(m[3]),
    difficulty: Number(m[2]) as Difficulty,
  });
}

export interface QuestionSetOptions {
  topics: readonly string[];
  count: number;
  seed: number | string;
  difficulty?: Difficulty | "mixed";
}

/**
 * Generates `count` questions spread evenly over the topics, avoiding repeated
 * prompts where the topic allows it. Deterministic for a given seed.
 */
export function generateQuestionSet(options: QuestionSetOptions): Question[] {
  const { topics, count } = options;
  if (topics.length === 0) throw new UnknownTopicError("Choose at least one topic");
  if (!Number.isInteger(count) || count < 1 || count > 200)
    throw new RangeError("count must be between 1 and 200");
  topics.forEach(getTopic);
  const base = typeof options.seed === "string" ? seedFromString(options.seed) : options.seed >>> 0;
  const seen = new Set<string>();
  const out: Question[] = [];
  for (let i = 0; i < count; i++) {
    const topic = topics[i % topics.length] as string;
    const difficulty: Difficulty =
      options.difficulty === "mixed" || options.difficulty === undefined
        ? options.difficulty === "mixed"
          ? ((1 + Math.floor((i * 3) / count)) as Difficulty)
          : 2
        : options.difficulty;
    let q = generateQuestion(topic, { seed: deriveSeed(base, i), difficulty });
    for (let attempt = 1; seen.has(q.prompt) && attempt < 25; attempt++) {
      q = generateQuestion(topic, { seed: deriveSeed(base, i + attempt * 1000), difficulty });
    }
    seen.add(q.prompt);
    out.push(q);
  }
  return out;
}
