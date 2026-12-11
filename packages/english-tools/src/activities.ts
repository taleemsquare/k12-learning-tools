import {
  createRandom,
  type Difficulty,
  deriveSeed,
  type Question,
  type QuestionBody,
  type Random,
  seedFromString,
} from "@taleemsquare/math-engine";
import { type EnglishVariant, localizeSpelling } from "./localize.js";
import { PASSAGES, type Passage } from "./passages.js";
import {
  ANTONYMS,
  BLEND_WORDS,
  CVC_WORDS,
  DIGRAPH_WORDS,
  GRAMMAR_ITEMS,
  MAGIC_E_PAIRS,
  PARTS_OF_SPEECH,
  SPELLING_WORDS,
  SYNONYMS,
  US_UK_SPELLINGS,
  type WordPair,
} from "./word-data.js";

export type EnglishSkill =
  | "phonics"
  | "vocabulary"
  | "grammar"
  | "spelling"
  | "reading-comprehension";

export interface EnglishActivity {
  id: string;
  title: string;
  skill: EnglishSkill;
  grades: readonly [number, number];
  description: string;
  generate(rng: Random, difficulty: Difficulty, variant: EnglishVariant): QuestionBody;
}

function mc(
  prompt: string,
  answer: string,
  wrong: readonly string[],
  rng: Random,
  explanation: string,
): QuestionBody {
  const choices = rng.shuffle([answer, ...wrong.filter((w) => w !== answer)]);
  return { prompt, answer, kind: "choice", choices, solution: [{ text: explanation }] };
}

function pickDistinct<T>(
  rng: Random,
  items: readonly T[],
  count: number,
  exclude: (x: T) => boolean = () => false,
): T[] {
  return rng.shuffle(items.filter((x) => !exclude(x))).slice(0, count);
}

const bandFilter = <T extends { grades: readonly [number, number] }>(
  items: readonly T[],
  d: Difficulty,
): T[] => {
  // Easy = lowest third of the grade range of the list, hard = highest third.
  const sorted = [...items].sort((a, b) => a.grades[0] - b.grades[0]);
  const third = Math.ceil(sorted.length / 3);
  return d === 1
    ? sorted.slice(0, third + 1)
    : d === 2
      ? sorted.slice(third - 1, third * 2 + 1)
      : sorted.slice(third * 2 - 1);
};

/** Mild misspellings: drop a double letter, swap ie/ei, swap a vowel, double a single consonant. */
export function misspell(word: string, rng: Random): string[] {
  const out = new Set<string>();
  const doubled = /([a-z])\1/.exec(word);
  if (doubled) out.add(word.replace(doubled[0], doubled[1] as string));
  if (word.includes("ie")) out.add(word.replace("ie", "ei"));
  if (word.includes("ei")) out.add(word.replace("ei", "ie"));
  const vowels = [...word].map((c, i) => ("aeiou".includes(c) ? i : -1)).filter((i) => i > 0);
  for (const i of rng.shuffle(vowels).slice(0, 2)) {
    const c = word[i] as string;
    const swap = rng.pick([..."aeiou"].filter((v) => v !== c));
    out.add(word.slice(0, i) + swap + word.slice(i + 1));
  }
  const singles = [...word]
    .map((c, i) => (/[bcdfglmnprst]/.test(c) && word[i + 1] !== c && word[i - 1] !== c ? i : -1))
    .filter((i) => i > 0);
  if (singles.length) {
    const i = rng.pick(singles);
    out.add(word.slice(0, i + 1) + word[i] + word.slice(i + 1));
  }
  out.delete(word);
  return [...out];
}

export const ENGLISH_ACTIVITIES: readonly EnglishActivity[] = [
  {
    id: "short-vowels",
    title: "Short vowel sounds",
    skill: "phonics",
    grades: [0, 1],
    description: "Hear and spot the short vowel in simple consonant-vowel-consonant words.",
    generate(rng, d) {
      const vowels = Object.keys(CVC_WORDS) as Array<keyof typeof CVC_WORDS>;
      const v = rng.pick(vowels);
      const word = rng.pick(CVC_WORDS[v]);
      if (d === 1) {
        return mc(
          `Which vowel is in the word “${word}”?`,
          v,
          vowels.filter((x) => x !== v).slice(0, 3),
          rng,
          `Say it slowly: ${word.split("").join("-")}. The middle sound is short “${v}”.`,
        );
      }
      if (d === 2) {
        const others = vowels.filter((x) => x !== v).map((x) => rng.pick(CVC_WORDS[x]));
        return mc(
          `Which word has the same middle sound as “${word}”?`,
          rng.pick(CVC_WORDS[v].filter((w) => w !== word)),
          rng.shuffle(others).slice(0, 3),
          rng,
          `“${word}” has a short “${v}” sound in the middle.`,
        );
      }
      // Odd one out: three words share the vowel sound, one does not.
      const same = pickDistinct(rng, CVC_WORDS[v], 3);
      const otherVowel = rng.pick(vowels.filter((x) => x !== v));
      const odd = rng.pick(CVC_WORDS[otherVowel]);
      return mc(
        `Which word does NOT have the short “${v}” sound?`,
        odd,
        same,
        rng,
        `“${odd}” has a short “${otherVowel}” sound. The others (${same.join(", ")}) have a short “${v}”.`,
      );
    },
  },
  {
    id: "digraphs-and-blends",
    title: "Digraphs and blends",
    skill: "phonics",
    grades: [1, 2],
    description: "Recognise sh, ch, th, wh and common consonant blends at the start of words.",
    generate(rng, d) {
      if (d <= 2) {
        const keys = Object.keys(DIGRAPH_WORDS) as Array<keyof typeof DIGRAPH_WORDS>;
        const k = rng.pick(keys);
        const word = rng.pick(DIGRAPH_WORDS[k]);
        if (d === 1)
          return mc(
            `Which sound does “${word}” start with?`,
            k,
            keys.filter((x) => x !== k),
            rng,
            `“${word}” begins with the letters ${k}, which make one sound together.`,
          );
        const answer = rng.pick(DIGRAPH_WORDS[k].filter((w) => w !== word));
        const wrong = keys.filter((x) => x !== k).map((x) => rng.pick(DIGRAPH_WORDS[x]));
        return mc(
          `Which word starts with the same sound as “${word}”?`,
          answer,
          wrong,
          rng,
          `Both start with “${k}”.`,
        );
      }
      const keys = Object.keys(BLEND_WORDS);
      const k = rng.pick(keys);
      const word = rng.pick(BLEND_WORDS[k] as readonly string[]);
      return mc(
        `Which blend begins the word “${word}”?`,
        k,
        pickDistinct(rng, keys, 3, (x) => x === k),
        rng,
        `In “${word}” you can hear both sounds: ${k.split("").join(" + ")}.`,
      );
    },
  },
  {
    id: "magic-e",
    title: "Silent e (magic e)",
    skill: "phonics",
    grades: [1, 2],
    description: "See how a final silent e changes a short vowel to a long vowel.",
    generate(rng, d) {
      const [short, long] = rng.pick(MAGIC_E_PAIRS);
      if (d === 1)
        return {
          prompt: `Add a silent e to “${short}”. What new word do you get?`,
          answer: long,
          kind: "text",
          solution: [{ text: `${short} + e = ${long}. The e makes the vowel say its name.` }],
        };
      const others = pickDistinct(rng, MAGIC_E_PAIRS, 3, (p) => p[0] === short).map((p) => p[0]);
      return mc(
        `Which word has a long vowel sound?`,
        long,
        [short, ...others.slice(0, 2)],
        rng,
        `“${long}” ends in a silent e, which makes the vowel long.`,
      );
    },
  },
  {
    id: "synonyms",
    title: "Synonyms",
    skill: "vocabulary",
    grades: [1, 10],
    description: "Choose the word with the same or nearly the same meaning.",
    generate(rng, d) {
      const pool = bandFilter(SYNONYMS, d);
      const item = rng.pick(pool);
      const wrong = pickDistinct(
        rng,
        SYNONYMS,
        3,
        (x: WordPair) => x.word === item.word || x.match === item.match,
      ).map((x) => x.match);
      return mc(
        `Which word or phrase means almost the same as “${item.word}”?`,
        item.match,
        wrong,
        rng,
        `“${item.word}” and “${item.match}” have similar meanings.`,
      );
    },
  },
  {
    id: "antonyms",
    title: "Antonyms",
    skill: "vocabulary",
    grades: [0, 10],
    description: "Choose the word with the opposite meaning.",
    generate(rng, d) {
      const pool = bandFilter(ANTONYMS, d);
      const item = rng.pick(pool);
      const wrong = pickDistinct(
        rng,
        ANTONYMS,
        3,
        (x: WordPair) => x.word === item.word || x.match === item.match || x.word === item.match,
      ).map((x) => x.word);
      return mc(
        `Which word means the opposite of “${item.word}”?`,
        item.match,
        wrong,
        rng,
        `“${item.word}” and “${item.match}” are opposites.`,
      );
    },
  },
  {
    id: "parts-of-speech",
    title: "Parts of speech",
    skill: "grammar",
    grades: [1, 8],
    description: "Identify nouns, verbs, adjectives and adverbs in a sentence.",
    generate(rng, d, variant) {
      const item = rng.pick(bandFilter(PARTS_OF_SPEECH, d));
      const all = ["noun", "verb", "adjective", "adverb"];
      const sentence = localizeSpelling(item.sentence, variant);
      const word = localizeSpelling(item.word.toLowerCase(), variant);
      const why: Record<string, string> = {
        noun: "names a person, place, thing or idea",
        verb: "shows an action or state",
        adjective: "describes a noun",
        adverb: "describes how, when or where an action happens",
      };
      return mc(
        `In the sentence “${sentence}”, what part of speech is the word in capitals?`,
        item.pos,
        all.filter((p) => p !== item.pos),
        rng,
        `“${word}” ${why[item.pos]}, so it is ${item.pos === "adjective" || item.pos === "adverb" ? "an" : "a"} ${item.pos}.`,
      );
    },
  },
  {
    id: "grammar-usage",
    title: "Grammar and punctuation",
    skill: "grammar",
    grades: [1, 10],
    description:
      "Subject-verb agreement, punctuation, capital letters, tense, pronouns and commonly confused words.",
    generate(rng, d, variant) {
      const item = rng.pick(bandFilter(GRAMMAR_ITEMS, d));
      const loc = (s: string) => localizeSpelling(s, variant);
      return {
        prompt: loc(item.prompt),
        answer: loc(item.answer),
        kind: "choice",
        choices: rng.shuffle(item.choices.map(loc)),
        solution: [{ text: loc(item.explanation) }],
      };
    },
  },
  {
    id: "spelling",
    title: "Spelling",
    skill: "spelling",
    grades: [1, 9],
    description:
      "Pick the correctly spelled word from close misspellings (American or British spelling).",
    generate(rng, d, variant) {
      const bands =
        d === 1
          ? SPELLING_WORDS.slice(0, 2)
          : d === 2
            ? SPELLING_WORDS.slice(1, 3)
            : SPELLING_WORDS.slice(2);
      const band = rng.pick(bands);
      const word = localizeSpelling(rng.pick(band.words), variant);
      const wrong = misspell(word, rng)
        .filter((w) => !US_UK_SPELLINGS.some((p) => p.includes(w)))
        .slice(0, 3);
      return mc(
        "Which word is spelled correctly?",
        word,
        wrong,
        rng,
        `The correct spelling is “${word}”.`,
      );
    },
  },
  {
    id: "us-uk-spelling",
    title: "American and British spelling",
    skill: "spelling",
    grades: [3, 8],
    description: "Choose the American (en-US) or British (en-GB) spelling of a word.",
    generate(rng, _d, variant) {
      const pair = rng.pick(
        US_UK_SPELLINGS.filter((p) => !["practice", "program", "mom", "math"].includes(p[0])),
      );
      const [us, uk] = pair;
      const want = variant === "en-GB" ? uk : us;
      const other = variant === "en-GB" ? us : uk;
      return mc(
        `Which is the ${variant === "en-GB" ? "British" : "American"} spelling?`,
        want,
        [other],
        rng,
        `${variant === "en-GB" ? "British" : "American"} English spells it “${want}”; ${variant === "en-GB" ? "American" : "British"} English uses “${other}”. Both are correct in their own variety.`,
      );
    },
  },
];

const BY_ID = new Map(ENGLISH_ACTIVITIES.map((a) => [a.id, a]));

export function getEnglishActivity(id: string): EnglishActivity {
  const a = BY_ID.get(id);
  if (!a) throw new Error(`Unknown English activity "${id}"`);
  return a;
}

export interface EnglishQuestionOptions {
  seed: number;
  difficulty?: Difficulty;
  variant?: EnglishVariant;
}

export function generateEnglishQuestion(
  activityId: string,
  options: EnglishQuestionOptions,
): Question {
  const activity = getEnglishActivity(activityId);
  const difficulty = options.difficulty ?? 2;
  const seed = options.seed >>> 0;
  const body = activity.generate(createRandom(seed), difficulty, options.variant ?? "en-US");
  return {
    ...body,
    id: `${activity.id}:${difficulty}:${seed}`,
    topic: activity.id,
    difficulty,
    seed,
  };
}

export function generateEnglishSet(options: {
  activities: readonly string[];
  count: number;
  seed: number | string;
  difficulty?: Difficulty;
  variant?: EnglishVariant;
}): Question[] {
  const base = typeof options.seed === "string" ? seedFromString(options.seed) : options.seed >>> 0;
  const seen = new Set<string>();
  const out: Question[] = [];
  for (let i = 0; i < options.count; i++) {
    const id = options.activities[i % options.activities.length] as string;
    let q = generateEnglishQuestion(id, {
      seed: deriveSeed(base, i),
      difficulty: options.difficulty,
      variant: options.variant,
    });
    for (let k = 1; seen.has(q.prompt) && k < 30; k++) {
      q = generateEnglishQuestion(id, {
        seed: deriveSeed(base, i + k * 1000),
        difficulty: options.difficulty,
        variant: options.variant,
      });
    }
    seen.add(q.prompt);
    out.push(q);
  }
  return out;
}

/** Turns a passage into checkable multiple-choice questions (choices in their original order). */
export function passageQuestions(passage: Passage, variant: EnglishVariant = "en-US"): Question[] {
  const loc = (s: string) => localizeSpelling(s, variant);
  return passage.questions.map((pq, i) => ({
    id: `passage:${passage.id}:${i}`,
    topic: `reading:${pq.skill}`,
    difficulty: 2,
    seed: i,
    prompt: loc(pq.prompt),
    answer: loc(pq.choices[pq.answer]),
    kind: "choice",
    choices: pq.choices.map(loc),
    solution: [{ text: loc(pq.explanation) }],
  }));
}

/** The passage text in American or British spelling. */
export function passageText(passage: Passage, variant: EnglishVariant = "en-US"): string {
  return localizeSpelling(passage.text, variant);
}

export { PASSAGES };
