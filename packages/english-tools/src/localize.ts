import { US_UK_SPELLINGS } from "./word-data.js";

export type EnglishVariant = "en-US" | "en-GB";

const US_TO_UK = new Map(US_UK_SPELLINGS.map(([us, uk]) => [us, uk]));
const UK_TO_US = new Map(US_UK_SPELLINGS.map(([us, uk]) => [uk, us]));

// "practice"/"practise" and "program"/"programme" depend on meaning, so they are
// listed for teaching but never changed automatically.
const CONTEXT_DEPENDENT = new Set(["practice", "practise", "program", "programme"]);

function matchCase(source: string, target: string): string {
  if (source === source.toUpperCase()) return target.toUpperCase();
  if (source[0] === source[0]?.toUpperCase()) return target[0]?.toUpperCase() + target.slice(1);
  return target;
}

/**
 * Converts common spellings between American and British English, keeping
 * capitalisation. Plurals and -s/-ed/-ing endings of listed words are handled.
 */
export function localizeSpelling(text: string, variant: EnglishVariant): string {
  const table = variant === "en-GB" ? US_TO_UK : UK_TO_US;
  return text.replace(/\b([A-Za-z]+)\b/g, (word) => {
    const lower = word.toLowerCase();
    if (CONTEXT_DEPENDENT.has(lower)) return word;
    const direct = table.get(lower);
    if (direct) return matchCase(word, direct);
    for (const suffix of ["s", "es", "ing", "d", "ed", "ation", "ations", "er", "ers"]) {
      if (lower.endsWith(suffix)) {
        const stem = lower.slice(0, -suffix.length);
        const hit = table.get(stem) ?? table.get(`${stem}e`);
        if (hit && !CONTEXT_DEPENDENT.has(stem)) {
          const base = table.has(stem) ? hit : hit.replace(/e$/, "");
          return matchCase(word, base + suffix);
        }
      }
    }
    return word;
  });
}

/** True when both spellings are accepted in the given variant (e.g. "math" in en-US). */
export function isAcceptedSpelling(word: string, variant: EnglishVariant): boolean {
  const lower = word.toLowerCase();
  const pair = US_UK_SPELLINGS.find(([us, uk]) => us === lower || uk === lower);
  if (!pair) return true;
  return variant === "en-US" ? pair[0] === lower : pair[1] === lower;
}
