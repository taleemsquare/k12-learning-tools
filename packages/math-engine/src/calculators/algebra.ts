import { formatNumber, signed, term } from "../format.js";
import {
  abs,
  add,
  div,
  formatFraction,
  isInteger,
  mul,
  parseRational,
  type Rational,
  rat,
  sub,
  toNumber,
} from "../rational.js";
import { type CalcResult, CalculatorInputError, type Step } from "./types.js";

function r(value: number | string): Rational {
  const parsed = typeof value === "number" ? parseRational(String(value)) : parseRational(value);
  if (!parsed) throw new CalculatorInputError(`${value} is not a number this calculator accepts`);
  return parsed;
}

const fmt = (x: Rational) => formatFraction(x);

/** "3x + 1/2", "−x − 4", "2/3x", "5" (no variable term when the coefficient is 0). */
export function linearExpr(coef: Rational, constant: Rational, variable = "x"): string {
  const parts: string[] = [];
  if (coef.n !== 0) {
    const c = fmt(abs(coef));
    const body = c === "1" ? variable : `${c}${variable}`;
    parts.push(coef.n < 0 ? `−${body}` : body);
  }
  if (constant.n !== 0 || parts.length === 0) {
    const k = fmt(abs(constant));
    if (parts.length === 0) parts.push(constant.n < 0 ? `−${k}` : k);
    else parts.push(constant.n < 0 ? `− ${k}` : `+ ${k}`);
  }
  return parts.join(" ");
}

/**
 * Solves a·x + b = c·x + d exactly (coefficients may be fractions or decimals).
 * Pass c = 0 for the simpler a·x + b = d.
 */
export function solveLinear(
  a: number | string,
  b: number | string,
  c: number | string,
  d: number | string,
  variable = "x",
): CalcResult<Rational | "all" | "none"> {
  const A = r(a);
  const B = r(b);
  const C = r(c);
  const D = r(d);
  const lhs = linearExpr(A, B, variable);
  const rhs = linearExpr(C, D, variable);
  const steps: Step[] = [{ text: "Start with the equation.", math: `${lhs} = ${rhs}` }];
  const coef = sub(A, C);
  const constant = sub(D, B);
  if (C.n !== 0) {
    steps.push({
      text: `Collect the ${variable} terms on the left by subtracting ${fmt(C)}${variable} from both sides.`,
      math: `${linearExpr(coef, B, variable)} = ${fmt(D)}`,
    });
  }
  if (B.n !== 0) {
    steps.push({
      text: `${B.n > 0 ? "Subtract" : "Add"} ${fmt(abs(B))} ${B.n > 0 ? "from" : "to"} both sides.`,
      math: `${linearExpr(coef, rat(0), variable)} = ${fmt(constant)}`,
    });
  }
  if (coef.n === 0) {
    const value = constant.n === 0 ? "all" : "none";
    steps.push({
      text:
        value === "all"
          ? `Both sides are always equal, so every value of ${variable} works.`
          : "The left side is always 0 but the right side is not, so there is no solution.",
    });
    return { result: value === "all" ? "Infinitely many solutions" : "No solution", value, steps };
  }
  const value = div(constant, coef);
  if (!(coef.n === 1 && coef.d === 1)) {
    steps.push({
      text: `Divide both sides by ${fmt(coef)}.`,
      math: `${variable} = ${fmt(constant)} ÷ ${fmt(coef)} = ${fmt(value)}`,
    });
  }
  const left = add(mul(A, value), B);
  const right = add(mul(C, value), D);
  steps.push({
    text: "Check by substituting back in: both sides are equal.",
    math: `${fmt(left)} = ${fmt(right)}`,
  });
  return {
    result: `${variable} = ${fmt(value)}${isInteger(value) ? "" : ` (≈ ${formatNumber(toNumber(value), 4)})`}`,
    value,
    steps,
  };
}

/** Solves a 2×2 system a1·x + b1·y = c1, a2·x + b2·y = c2 by elimination (Cramer's rule check). */
export function solveSystem(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number,
): CalcResult<{ x: Rational; y: Rational } | "none" | "infinite"> {
  for (const v of [a1, b1, c1, a2, b2, c2]) {
    if (!Number.isInteger(v)) throw new CalculatorInputError("Use whole-number coefficients");
  }
  const det = a1 * b2 - a2 * b1;
  const steps: Step[] = [
    {
      text: "Write the two equations.",
      math: `${term(a1, "x")} ${signed(b1)}y = ${c1}\n${term(a2, "x")} ${signed(b2)}y = ${c2}`,
    },
    { text: "Find the determinant a1·b2 − a2·b1.", math: `${a1}·${b2} − ${a2}·${b1} = ${det}` },
  ];
  if (det === 0) {
    const consistent = a1 * c2 - a2 * c1 === 0 && b1 * c2 - b2 * c1 === 0;
    steps.push({
      text: consistent
        ? "The equations describe the same line, so there are infinitely many solutions."
        : "The lines are parallel and never meet, so there is no solution.",
    });
    return {
      result: consistent ? "Infinitely many solutions" : "No solution",
      value: consistent ? "infinite" : "none",
      steps,
    };
  }
  const x = rat(c1 * b2 - c2 * b1, det);
  const y = rat(a1 * c2 - a2 * c1, det);
  steps.push({
    text: "Eliminate y to find x.",
    math: `x = (${c1}·${b2} − ${c2}·${b1}) / ${det} = ${fmt(x)}`,
  });
  steps.push({
    text: "Eliminate x to find y.",
    math: `y = (${a1}·${c2} − ${a2}·${c1}) / ${det} = ${fmt(y)}`,
  });
  return { result: `x = ${fmt(x)}, y = ${fmt(y)}`, value: { x, y }, steps };
}

/** Slope, y-intercept and equation of the line through two points. */
export function lineThroughPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): CalcResult<{ slope: Rational | "undefined"; intercept: Rational | null }> {
  for (const v of [x1, y1, x2, y2]) {
    if (!Number.isInteger(v)) throw new CalculatorInputError("Use whole-number coordinates");
  }
  if (x1 === x2 && y1 === y2) throw new CalculatorInputError("The two points must be different");
  if (x1 === x2) {
    return {
      result: `x = ${x1} (vertical line, slope undefined)`,
      value: { slope: "undefined", intercept: null },
      steps: [
        {
          text: "Both points have the same x-coordinate, so the line is vertical and its slope is undefined.",
        },
      ],
    };
  }
  const m = rat(y2 - y1, x2 - x1);
  const b = sub(rat(y1), mul(m, rat(x1)));
  const bText = b.n === 0 ? "" : ` ${b.n < 0 ? "−" : "+"} ${fmt(b).replace("-", "")}`;
  return {
    result: `y = ${fmt(m)}x${bText}`,
    value: { slope: m, intercept: b },
    steps: [
      {
        text: "Slope is the change in y divided by the change in x.",
        math: `m = (${y2} − ${y1}) / (${x2} − ${x1}) = ${fmt(m)}`,
      },
      {
        text: "Substitute one point into y = mx + b to find b.",
        math: `${y1} = ${fmt(m)}·${x1} + b  →  b = ${fmt(b)}`,
      },
    ],
  };
}

/** Real roots of ax² + bx + c = 0 with the discriminant explained. */
export function solveQuadratic(a: number, b: number, c: number): CalcResult<number[]> {
  if (a === 0) throw new CalculatorInputError("a cannot be 0 in a quadratic equation");
  for (const v of [a, b, c])
    if (!Number.isFinite(v)) throw new CalculatorInputError("Coefficients must be numbers");
  const disc = b * b - 4 * a * c;
  const steps: Step[] = [
    { text: "Find the discriminant b² − 4ac.", math: `${b}² − 4·${a}·${c} = ${disc}` },
  ];
  if (disc < 0) {
    steps.push({ text: "The discriminant is negative, so there are no real solutions." });
    return { result: "No real solutions", value: [], steps };
  }
  const sq = Math.sqrt(disc);
  const roots =
    disc === 0 ? [-b / (2 * a)] : [(-b - sq) / (2 * a), (-b + sq) / (2 * a)].sort((p, q) => p - q);
  steps.push({
    text: "Use the quadratic formula x = (−b ± √(b² − 4ac)) / 2a.",
    math: `x = (${-b} ± √${disc}) / ${2 * a}`,
  });
  steps.push({
    text:
      disc === 0
        ? "The discriminant is zero, so there is one repeated root."
        : "Work out both signs.",
    math: roots.map((x) => `x = ${formatNumber(x, 4)}`).join(",  "),
  });
  return {
    result: roots.map((x) => `x = ${formatNumber(x, 4)}`).join(" or "),
    value: roots,
    steps,
  };
}
