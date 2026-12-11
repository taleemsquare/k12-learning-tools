import type { Step } from "../calculators/types.js";
import { formatInt } from "../format.js";
import { formatFraction, formatMixed, type Rational } from "../rational.js";
import type { QuestionBody } from "./types.js";

/** Number for a prompt: thousands separators and a true minus sign (−). */
export function n(value: number): string {
  if (Number.isInteger(value)) {
    const text = formatInt(value);
    return text.startsWith("-") ? `−${text.slice(1)}` : text;
  }
  const text = String(value);
  return text.startsWith("-") ? `−${text.slice(1)}` : text;
}

/** Number for an answer: plain ASCII so it matches what students type. */
export function a(value: number): string {
  return Number.isInteger(value) ? formatInt(value) : String(value);
}

/** Fraction for a prompt, e.g. "3/4" or "−5/2". */
export function fr(value: Rational): string {
  return formatFraction(value).replace(/^-/, "−");
}

/** Number for a prompt, wrapped in brackets when negative: (−3). */
export function pn(value: number): string {
  return value < 0 ? `(${n(value)})` : n(value);
}

export function mx(value: Rational): string {
  return formatMixed(value).replace(/^-/, "−");
}

export function step(text: string, math?: string): Step {
  return math === undefined ? { text } : { text, math };
}

export function numeric(
  prompt: string,
  answer: number,
  solution: Step[],
  extra: Partial<QuestionBody> = {},
): QuestionBody {
  return {
    prompt,
    answer: a(answer),
    kind: Number.isInteger(answer) ? "integer" : "number",
    solution,
    ...extra,
  };
}

export function choice(
  prompt: string,
  answer: string,
  choices: string[],
  solution: Step[],
  extra: Partial<QuestionBody> = {},
): QuestionBody {
  if (!choices.includes(answer))
    throw new Error(`choice answer ${answer} missing from ${choices.join(",")}`);
  if (new Set(choices).size !== choices.length)
    throw new Error(`duplicate choices ${choices.join(",")}`);
  return { prompt, answer, kind: "choice", choices, solution, ...extra };
}

export function compareSymbol(x: number, y: number): "<" | ">" | "=" {
  return x < y ? "<" : x > y ? ">" : "=";
}

/** Distinct wrong options near the answer, for multiple choice. */
export function distractors(
  answer: number,
  rng: { int(a: number, b: number): number },
  count = 3,
  spread = 10,
): number[] {
  const out = new Set<number>();
  let guard = 0;
  while (out.size < count && guard++ < 200) {
    const delta = rng.int(-spread, spread);
    const v = answer + delta;
    if (delta !== 0 && v >= 0) out.add(v);
  }
  let k = 1;
  while (out.size < count) out.add(answer + spread + k++);
  return [...out];
}
