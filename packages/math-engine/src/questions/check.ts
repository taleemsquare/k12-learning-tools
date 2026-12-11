import { compileExpression, expressionsEqual, normalizeExpression } from "../expression.js";
import { equals, gcd, parseRational, type Rational, toNumber } from "../rational.js";
import type { QuestionBody } from "./types.js";

export interface CheckResult {
  correct: boolean;
  /** The value is right but not in the form asked for (e.g. not simplified). Counts as not correct. */
  almost?: boolean;
  feedback: string;
}

const CORRECT: CheckResult = { correct: true, feedback: "Correct!" };

function wrong(feedback = "Not quite. Check your working and try again."): CheckResult {
  return { correct: false, feedback };
}

/** Lowercase, unify minus signs and dashes, collapse spaces. */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[−–—]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:"]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const compact = (s: string) => normalizeText(s).replace(/\s+/g, "");

/** Removes a leading "x =" (or any single letter) and trailing units such as "%" or "cm". */
function stripLabel(input: string, variable?: string): string {
  let text = input.trim().replace(/[−–]/g, "-");
  const v = variable ?? "[a-z]";
  text = text.replace(new RegExp(`^\\s*${v}\\s*=\\s*`, "i"), "");
  text = text
    .replace(/^\$/, "")
    .replace(/\s*(%|°|degrees?|[a-z]{1,3}²?|[a-z]{1,3}³?|units?)\s*$/i, "");
  return text.trim();
}

function parseNumber(input: string, variable?: string): Rational | null {
  return parseRational(stripLabel(input, variable));
}

function inForm(value: string, form: QuestionBody["form"]): { ok: boolean; message?: string } {
  const text = value.trim();
  if (!form || form === "any" || form === "factored") return { ok: true };
  const mixed = /^-?\d+\s+\d+\s*\/\s*\d+$/.test(text);
  const fraction = /^-?\d+\s*\/\s*\d+$/.exec(text);
  if (form === "mixed") {
    if (/^-?\d+$/.test(text)) return { ok: true };
    if (!mixed)
      return {
        ok: false,
        message: "Right value, but write it as a mixed number (for example 2 3/4).",
      };
    const m = /(\d+)\s*\/\s*(\d+)$/.exec(text);
    if (m && (Number(m[1]) >= Number(m[2]) || gcd(Number(m[1]), Number(m[2])) !== 1)) {
      return {
        ok: false,
        message: "Right value, but the fraction part should be proper and simplified.",
      };
    }
    return { ok: true };
  }
  if (form === "improper") {
    if (mixed)
      return {
        ok: false,
        message: "Right value, but write it as an improper fraction (for example 11/4).",
      };
    return { ok: true };
  }
  // simplest
  if (fraction && gcd(Number(fraction[0].split("/")[0]), Number(fraction[0].split("/")[1])) !== 1) {
    return { ok: false, message: "Right value, but simplify the fraction fully." };
  }
  if (fraction && /\/\s*1$/.test(text))
    return { ok: false, message: "Right value, but write it as a whole number." };
  const m = mixed ? /(\d+)\s*\/\s*(\d+)$/.exec(text) : null;
  if (m && gcd(Number(m[1]), Number(m[2])) !== 1)
    return { ok: false, message: "Right value, but simplify the fraction fully." };
  return { ok: true };
}

function checkNumeric(q: QuestionBody, input: string): CheckResult {
  const expected = parseNumber(q.answer, q.variable);
  const given = parseNumber(input, q.variable);
  if (!given) return wrong("Enter a number, for example 12, 3/4 or 0.5.");
  if (!expected) return wrong();
  if (q.tolerance !== undefined) {
    return Math.abs(toNumber(given) - toNumber(expected)) <= q.tolerance + 1e-12
      ? CORRECT
      : wrong();
  }
  if (!equals(given, expected)) return wrong();
  const form = inForm(stripLabel(input, q.variable), q.form);
  if (!form.ok)
    return { correct: false, almost: true, feedback: form.message ?? "Right value, wrong form." };
  return CORRECT;
}

function parseNumberList(input: string): number[] | null {
  const parts = input
    .replace(/[−–]/g, "-")
    .replace(/[(){}[\]]/g, " ")
    .split(/\s*(?:,|;|\bor\b|\band\b)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);
  const values: number[] = [];
  for (const p of parts) {
    const r = parseRational(p.replace(/^[a-z]\s*=\s*/i, ""));
    if (!r) return null;
    values.push(toNumber(r));
  }
  return values;
}

function sameNumbers(a: number[], b: number[], ordered: boolean, tol = 1e-9): boolean {
  if (a.length !== b.length) return false;
  const x = ordered ? a : [...a].sort((p, q) => p - q);
  const y = ordered ? b : [...b].sort((p, q) => p - q);
  return x.every((v, i) => Math.abs(v - (y[i] as number)) <= tol);
}

function parsePair(input: string): [number, number] | null {
  const text = input.replace(/[−–]/g, "-");
  const named = /x\s*=\s*([^,;]+)[,;\s]+(?:and\s+)?y\s*=\s*(.+)/i.exec(text);
  const parts = named ? [named[1], named[2]] : text.replace(/[()]/g, "").split(/\s*[,;]\s*/);
  if (parts.length !== 2) return null;
  const x = parseRational(String(parts[0]).trim());
  const y = parseRational(String(parts[1]).trim());
  return x && y ? [toNumber(x), toNumber(y)] : null;
}

function parseInequality(
  input: string,
  variable: string,
): { op: "<" | ">" | "<=" | ">="; value: number } | null {
  const text = input
    .replace(/[−–]/g, "-")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/\s+/g, "");
  const v = variable.toLowerCase();
  const flip = { "<": ">", ">": "<", "<=": ">=", ">=": "<=" } as const;
  let m = new RegExp(`^${v}(<=|>=|<|>)(.+)$`, "i").exec(text);
  if (m) {
    const r = parseRational(m[2] as string);
    return r ? { op: m[1] as "<", value: toNumber(r) } : null;
  }
  m = new RegExp(`^(.+?)(<=|>=|<|>)${v}$`, "i").exec(text);
  if (m) {
    const r = parseRational(m[1] as string);
    return r ? { op: flip[m[2] as "<"], value: toNumber(r) } : null;
  }
  return null;
}

/** Minutes after midnight for "4:15 PM", "4:15pm", "16:15" or "4:15 p.m.". */
export function parseClock(input: string): number | null {
  const text = input.toLowerCase().replace(/\./g, "").replace(/\s+/g, "");
  const m = /^(\d{1,2}):(\d{2})(am|pm)?$/.exec(text);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  if (min > 59 || h > 23) return null;
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    if (m[3] === "am") h = h === 12 ? 0 : h;
    else h = h === 12 ? 12 : h + 12;
  }
  return h * 60 + min;
}

function isFactoredForm(input: string): boolean {
  const text = normalizeExpression(input);
  // A product of bracketed factors, optionally with a constant or variable in front.
  return (
    /^-?[0-9]*[a-z]?(\([^()]+\))+(\^\d)?$/i.test(text) &&
    (text.match(/\(/g) ?? []).length >= 1 &&
    !/\)[+-]/.test(text)
  );
}

/** Checks a typed answer against a question. Never throws. */
export function checkAnswer(q: QuestionBody, input: string): CheckResult {
  if (!input?.trim()) return wrong("Type an answer first.");
  try {
    switch (q.kind) {
      case "integer":
      case "number":
      case "fraction":
        return checkNumeric(q, input);
      case "choice": {
        // Keep punctuation here: some choices differ only by it ("Where is it?" vs "Where is it.").
        const normCase = (x: string) =>
          x
            .normalize("NFKC")
            .replace(/[\u2212\u2013\u2014]/g, "-")
            .replace(/[’‘]/g, "'")
            .replace(/[“”]/g, '"')
            .replace(/\s+/g, " ")
            .trim();
        const norm = (x: string) => normCase(x).toLowerCase();
        const text = norm(input);
        const choices = q.choices ?? [];
        // Exact match (case-sensitive) first, because some choices differ only by capital letters;
        // then a case-insensitive match if it is unambiguous; then a letter (A, B, C…) by position.
        const exact = choices.find((c) => normCase(c) === normCase(input));
        const loose = choices.filter((c) => norm(c) === text);
        const picked =
          exact ??
          (loose.length === 1
            ? loose[0]
            : /^[a-z]$/.test(text) && loose.length === 0
              ? choices[text.charCodeAt(0) - 97]
              : undefined);
        return picked !== undefined && normCase(picked) === normCase(q.answer) ? CORRECT : wrong();
      }
      case "text": {
        const given = compact(input);
        return [q.answer, ...(q.accept ?? [])].some((a) => compact(a) === given)
          ? CORRECT
          : wrong();
      }
      case "expression": {
        const variable = q.variable ?? "x";
        const given = input.replace(/^\s*[a-z]\s*'?\s*(\([a-z]\))?\s*=\s*/i, "");
        if (!compileExpression(given, variable))
          return wrong("That expression could not be read. Use ^ for powers, e.g. x^2 + 3x.");
        if (!expressionsEqual(given, q.answer, variable)) return wrong();
        if (q.form === "factored" && !isFactoredForm(given)) {
          return {
            correct: false,
            almost: true,
            feedback: "Equivalent, but write it in factored form, e.g. (x + 2)(x − 3).",
          };
        }
        return CORRECT;
      }
      case "inequality": {
        const variable = q.variable ?? "x";
        const a = parseInequality(q.answer, variable);
        const b = parseInequality(input, variable);
        if (!b) return wrong(`Write the answer like ${variable} < 4 or ${variable} ≥ -2.`);
        return a && a.op === b.op && Math.abs(a.value - b.value) < 1e-9 ? CORRECT : wrong();
      }
      case "pair": {
        const a = parsePair(q.answer);
        const b = parsePair(input);
        if (!b) return wrong("Write the answer like x = 2, y = -1 or (2, -1).");
        return a && sameNumbers(a, b, true) ? CORRECT : wrong();
      }
      case "set": {
        const a = parseNumberList(q.answer);
        const b = parseNumberList(input);
        if (!b) return wrong("List the values separated by commas or 'or'.");
        const uniq = (xs: number[]) => [...new Set(xs.map((v) => Math.round(v * 1e9) / 1e9))];
        return a && sameNumbers(uniq(a), uniq(b), false, q.tolerance ?? 1e-9) ? CORRECT : wrong();
      }
      case "time": {
        const a = parseClock(q.answer);
        const b = parseClock(input);
        if (b === null) return wrong("Write a time like 4:15 PM.");
        return a === b ? CORRECT : wrong();
      }
    }
  } catch {
    return wrong();
  }
  return wrong();
}
