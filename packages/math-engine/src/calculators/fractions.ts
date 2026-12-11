import {
  add,
  div,
  formatDecimal,
  formatFraction,
  formatMixed,
  gcd,
  isTerminating,
  lcm,
  mul,
  parseRational,
  type Rational,
  rat,
  sub,
} from "../rational.js";
import { type CalcResult, CalculatorInputError, type Step } from "./types.js";

export type FractionOp = "+" | "-" | "×" | "÷";

function parseOrThrow(text: string, label: string): Rational {
  const value = parseRational(text);
  if (!value) {
    throw new CalculatorInputError(
      `${label} is not a fraction, mixed number or decimal (try 3/4, 1 1/2 or 0.5)`,
    );
  }
  return value;
}

function show(a: Rational): string {
  return formatFraction(a);
}

/** Simplifies a fraction and explains the greatest common factor. */
export function simplifyFraction(input: string): CalcResult<Rational> {
  const m = /^\s*(-?\d+)\s*\/\s*(-?\d+)\s*$/.exec(input);
  if (!m) throw new CalculatorInputError("Enter a fraction such as 18/24");
  const n = Number(m[1]);
  const d = Number(m[2]);
  if (d === 0) throw new CalculatorInputError("The denominator cannot be zero");
  const value = rat(n, d);
  const g = gcd(n, d);
  const steps: Step[] = [];
  if (g <= 1) {
    steps.push({
      text: `${n} and ${d} share no factor greater than 1, so ${n}/${d} is already in simplest form.`,
    });
  } else {
    steps.push({
      text: `Find the greatest common factor of ${n} and ${d}.`,
      math: `GCF(${Math.abs(n)}, ${Math.abs(d)}) = ${g}`,
    });
    steps.push({
      text: "Divide the numerator and the denominator by it.",
      math: `${n} ÷ ${g} = ${n / g},  ${d} ÷ ${g} = ${d / g}`,
    });
  }
  if (value.d !== 1 && Math.abs(value.n) > value.d) {
    steps.push({ text: "As a mixed number:", math: formatMixed(value) });
  }
  return { result: formatFraction(value), value, steps };
}

/** Adds, subtracts, multiplies or divides two fractions, mixed numbers or decimals. */
export function fractionCalculator(a: string, op: FractionOp, b: string): CalcResult<Rational> {
  const x = parseOrThrow(a, "The first number");
  const y = parseOrThrow(b, "The second number");
  const steps: Step[] = [];
  if (a.trim().includes(" ") || b.trim().includes(" ") || a.includes(".") || b.includes(".")) {
    steps.push({ text: "Write both numbers as fractions.", math: `${show(x)} ${op} ${show(y)}` });
  }
  let value: Rational;
  if (op === "+" || op === "-") {
    const common = lcm(x.d, y.d);
    const xn = x.n * (common / x.d);
    const yn = y.n * (common / y.d);
    if (x.d !== y.d) {
      steps.push({
        text: `Use a common denominator. The least common multiple of ${x.d} and ${y.d} is ${common}.`,
        math: `${show(x)} = ${xn}/${common},  ${show(y)} = ${yn}/${common}`,
      });
    }
    const top = op === "+" ? xn + yn : xn - yn;
    steps.push({
      text: `${op === "+" ? "Add" : "Subtract"} the numerators and keep the denominator.`,
      math: `${xn}/${common} ${op} ${yn}/${common} = ${top}/${common}`,
    });
    value = op === "+" ? add(x, y) : sub(x, y);
  } else if (op === "×") {
    steps.push({
      text: "Multiply the numerators together and the denominators together.",
      math: `(${x.n} × ${y.n}) / (${x.d} × ${y.d}) = ${x.n * y.n}/${x.d * y.d}`,
    });
    value = mul(x, y);
  } else {
    if (y.n === 0) throw new CalculatorInputError("You cannot divide by zero");
    steps.push({
      text: "Dividing by a fraction is the same as multiplying by its reciprocal (flip it).",
      math: `${show(x)} ÷ ${show(y)} = ${show(x)} × ${y.d}/${y.n}`,
    });
    steps.push({
      text: "Multiply across.",
      math: `(${x.n} × ${y.d}) / (${x.d} × ${y.n}) = ${x.n * y.d}/${x.d * y.n}`,
    });
    value = div(x, y);
  }
  steps.push({ text: "Simplify.", math: formatFraction(value) });
  if (value.d !== 1 && Math.abs(value.n) > value.d) {
    steps.push({ text: "As a mixed number:", math: formatMixed(value) });
  }
  if (isTerminating(value) && value.d !== 1) {
    steps.push({ text: "As a decimal:", math: formatDecimal(value) });
  }
  return { result: formatFraction(value), value, steps };
}

/** Converts between a mixed number and an improper fraction. */
export function mixedToImproper(input: string): CalcResult<Rational> {
  const m = /^\s*(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)\s*$/.exec(input);
  if (!m) throw new CalculatorInputError("Enter a mixed number such as 2 3/4");
  const sign = m[1] ? -1 : 1;
  const whole = Number(m[2]);
  const n = Number(m[3]);
  const d = Number(m[4]);
  if (d === 0) throw new CalculatorInputError("The denominator cannot be zero");
  const top = whole * d + n;
  const value = rat(sign * top, d);
  return {
    result: formatFraction(value),
    value,
    steps: [
      {
        text: "Multiply the whole number by the denominator, then add the numerator.",
        math: `${whole} × ${d} + ${n} = ${top}`,
      },
      { text: "Put that over the same denominator.", math: `${sign < 0 ? "-" : ""}${top}/${d}` },
      ...(gcd(top, d) > 1 ? [{ text: "Simplify.", math: formatFraction(value) }] : []),
    ],
  };
}

export function improperToMixed(input: string): CalcResult<Rational> {
  const m = /^\s*(-?\d+)\s*\/\s*(\d+)\s*$/.exec(input);
  if (!m) throw new CalculatorInputError("Enter a fraction such as 11/4");
  const n = Number(m[1]);
  const d = Number(m[2]);
  if (d === 0) throw new CalculatorInputError("The denominator cannot be zero");
  const value = rat(n, d);
  const whole = Math.trunc(Math.abs(n) / d);
  const rest = Math.abs(n) % d;
  return {
    result: formatMixed(value),
    value,
    steps: [
      {
        text: `Divide ${Math.abs(n)} by ${d}.`,
        math: `${Math.abs(n)} ÷ ${d} = ${whole} remainder ${rest}`,
      },
      {
        text: "The quotient is the whole number and the remainder goes over the denominator.",
        math: formatMixed(value),
      },
    ],
  };
}

/** Converts a fraction or mixed number to a decimal, explaining repeating decimals. */
export function fractionToDecimal(input: string): CalcResult<number> {
  const value = parseOrThrow(input, "The number");
  const decimal = formatDecimal(value, 6);
  const steps: Step[] = [
    {
      text: `Divide the numerator by the denominator: ${value.n} ÷ ${value.d}.`,
      math: `${formatFraction(value)} = ${decimal}${isTerminating(value) ? "" : "…"}`,
    },
  ];
  if (!isTerminating(value)) {
    steps.push({
      text: "The denominator has a prime factor other than 2 or 5, so the decimal repeats forever. It is shown rounded to 6 places.",
    });
  }
  return { result: decimal, value: value.n / value.d, steps };
}

/** Converts a decimal such as 0.375 to a fraction in simplest form. */
export function decimalToFraction(input: string): CalcResult<Rational> {
  const m = /^\s*(-?)(\d*)\.(\d+)\s*$/.exec(input);
  if (!m) throw new CalculatorInputError("Enter a decimal such as 0.375");
  const places = (m[3] ?? "").length;
  const scale = 10 ** places;
  const raw = Number(`${m[2] || "0"}${m[3]}`) * (m[1] ? -1 : 1);
  const value = rat(raw, scale);
  return {
    result: formatFraction(value),
    value,
    steps: [
      {
        text: `There ${places === 1 ? "is 1 digit" : `are ${places} digits`} after the decimal point, so write it over ${scale}.`,
        math: `${input.trim()} = ${raw}/${scale}`,
      },
      { text: "Simplify.", math: formatFraction(value) },
    ],
  };
}
