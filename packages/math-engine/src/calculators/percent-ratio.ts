import { formatNumber, roundTo } from "../format.js";
import { formatFraction, gcd, rat } from "../rational.js";
import { type CalcResult, CalculatorInputError, requireFinite, requirePositive } from "./types.js";

/** What is `percent`% of `whole`? */
export function percentOf(percent: number, whole: number): CalcResult<number> {
  requireFinite(percent, "Percent");
  requireFinite(whole, "Number");
  const value = roundTo((percent / 100) * whole, 10);
  return {
    result: formatNumber(value, 4),
    value,
    steps: [
      {
        text: "Percent means 'out of 100', so write the percent as a decimal.",
        math: `${formatNumber(percent, 6)}% = ${formatNumber(percent / 100, 8)}`,
      },
      {
        text: "Multiply by the number.",
        math: `${formatNumber(percent / 100, 8)} × ${formatNumber(whole, 6)} = ${formatNumber(value, 4)}`,
      },
    ],
  };
}

/** `part` is what percent of `whole`? */
export function whatPercent(part: number, whole: number): CalcResult<number> {
  requireFinite(part, "Part");
  requirePositive(Math.abs(whole), "Whole");
  const value = roundTo((part / whole) * 100, 10);
  return {
    result: `${formatNumber(value, 2)}%`,
    value,
    steps: [
      {
        text: "Divide the part by the whole.",
        math: `${formatNumber(part, 6)} ÷ ${formatNumber(whole, 6)} = ${formatNumber(part / whole, 6)}`,
      },
      {
        text: "Multiply by 100 to turn the decimal into a percent.",
        math: `${formatNumber(part / whole, 6)} × 100 = ${formatNumber(value, 2)}%`,
      },
    ],
  };
}

/** Percent increase or decrease from `from` to `to`. */
export function percentChange(from: number, to: number): CalcResult<number> {
  requireFinite(to, "New value");
  requirePositive(Math.abs(from), "Original value");
  const change = to - from;
  const value = roundTo((change / Math.abs(from)) * 100, 10);
  const word = change >= 0 ? "increase" : "decrease";
  return {
    result: `${formatNumber(Math.abs(value), 2)}% ${word}`,
    value,
    steps: [
      {
        text: "Find the change.",
        math: `${formatNumber(to, 6)} − ${formatNumber(from, 6)} = ${formatNumber(change, 6)}`,
      },
      {
        text: "Divide the change by the original value.",
        math: `${formatNumber(change, 6)} ÷ ${formatNumber(from, 6)} = ${formatNumber(change / from, 6)}`,
      },
      {
        text: `Multiply by 100. A ${change >= 0 ? "positive" : "negative"} result is a percent ${word}.`,
        math: `${formatNumber(value, 2)}%`,
      },
    ],
  };
}

/** Simplifies a ratio of whole numbers, e.g. 12:18 -> 2:3. */
export function simplifyRatio(...parts: number[]): CalcResult<number[]> {
  if (parts.length < 2) throw new CalculatorInputError("A ratio needs at least two parts");
  for (const p of parts) {
    if (!Number.isInteger(p) || p <= 0) {
      throw new CalculatorInputError(
        "Each part of the ratio must be a whole number greater than zero",
      );
    }
  }
  const g = parts.reduce((acc, p) => gcd(acc, p));
  const value = parts.map((p) => p / g);
  return {
    result: value.join(":"),
    value,
    steps: [
      { text: "Find the greatest common factor of all the parts.", math: `GCF = ${g}` },
      { text: "Divide every part by it.", math: `${parts.join(":")} = ${value.join(":")}` },
    ],
  };
}

/** Solves a/b = c/x (or any one missing value written as null). */
export function solveProportion(
  a: number | null,
  b: number | null,
  c: number | null,
  d: number | null,
): CalcResult<number> {
  const values = [a, b, c, d];
  const missing = values.filter((v) => v === null).length;
  if (missing !== 1) throw new CalculatorInputError("Leave exactly one of the four values empty");
  for (const v of values) if (v !== null) requireFinite(v, "Each value");
  const show = (v: number | null) => (v === null ? "x" : formatNumber(v, 6));
  const eq = `${show(a)}/${show(b)} = ${show(c)}/${show(d)}`;
  let value: number;
  let math: string;
  if (a === null) {
    value = ((b as number) * (c as number)) / (d as number);
    math = `x = ${show(b)} × ${show(c)} ÷ ${show(d)}`;
  } else if (b === null) {
    value = (a * (d as number)) / (c as number);
    math = `x = ${show(a)} × ${show(d)} ÷ ${show(c)}`;
  } else if (c === null) {
    value = (a * (d as number)) / b;
    math = `x = ${show(a)} × ${show(d)} ÷ ${show(b)}`;
  } else {
    value = (b * c) / a;
    math = `x = ${show(b)} × ${show(c)} ÷ ${show(a)}`;
  }
  if (!Number.isFinite(value))
    throw new CalculatorInputError("This proportion has no solution (division by zero)");
  value = roundTo(value, 10);
  return {
    result: `x = ${formatNumber(value, 4)}`,
    value,
    steps: [
      { text: "Cross-multiply: the product of the diagonals is equal.", math: eq },
      { text: "Solve for x.", math: `${math} = ${formatNumber(value, 4)}` },
    ],
  };
}

/** Unit rate: `amount` per one of `units`, e.g. 150 miles in 3 hours -> 50 per hour. */
export function unitRate(amount: number, units: number, unitLabel = "unit"): CalcResult<number> {
  requireFinite(amount, "Amount");
  requirePositive(units, "Number of units");
  const value = roundTo(amount / units, 10);
  return {
    result: `${formatNumber(value, 4)} per ${unitLabel}`,
    value,
    steps: [
      {
        text: "Divide the amount by the number of units.",
        math: `${formatNumber(amount, 6)} ÷ ${formatNumber(units, 6)} = ${formatNumber(value, 4)}`,
      },
    ],
  };
}

/** Writes a ratio of whole numbers as a fraction in lowest terms (part to whole). */
export function ratioToFraction(part: number, whole: number): CalcResult<string> {
  if (!Number.isInteger(part) || !Number.isInteger(whole) || whole <= 0) {
    throw new CalculatorInputError("Use whole numbers, with a whole greater than zero");
  }
  const value = formatFraction(rat(part, whole));
  return {
    result: value,
    value,
    steps: [
      { text: "Write the part over the whole and simplify.", math: `${part}/${whole} = ${value}` },
    ],
  };
}
