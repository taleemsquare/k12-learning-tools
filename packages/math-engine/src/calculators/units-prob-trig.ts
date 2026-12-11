import { formatNumber, roundTo } from "../format.js";
import { formatFraction, rat } from "../rational.js";
import { type CalcResult, CalculatorInputError, requireFinite, type Step } from "./types.js";

const f = (n: number, places = 4) => formatNumber(n, places);

/** Each unit's size in the base unit of its dimension (metre, gram, litre, second). */
export const UNITS = {
  length: {
    mm: 0.001,
    cm: 0.01,
    m: 1,
    km: 1000,
    in: 0.0254,
    ft: 0.3048,
    yd: 0.9144,
    mi: 1609.344,
  },
  mass: {
    mg: 0.001,
    g: 1,
    kg: 1000,
    oz: 28.349523125,
    lb: 453.59237,
  },
  volume: {
    ml: 0.001,
    l: 1,
    "fl oz (US)": 0.0295735295625,
    "cup (US)": 0.2365882365,
    "pint (US)": 0.473176473,
    "quart (US)": 0.946352946,
    "gallon (US)": 3.785411784,
    "gallon (UK)": 4.54609,
  },
  time: {
    s: 1,
    min: 60,
    h: 3600,
    day: 86400,
    week: 604800,
  },
} as const;

export type Dimension = keyof typeof UNITS;

function dimensionOf(unit: string): Dimension | null {
  for (const dim of Object.keys(UNITS) as Dimension[]) {
    if (unit in UNITS[dim]) return dim;
  }
  return null;
}

/** Converts between units of length, mass, volume or time. */
export function convertUnits(value: number, from: string, to: string): CalcResult<number> {
  requireFinite(value, "Value");
  const dim = dimensionOf(from);
  if (!dim || dimensionOf(to) !== dim) {
    throw new CalculatorInputError(
      `Cannot convert ${from} to ${to}; both units must measure the same thing`,
    );
  }
  const table = UNITS[dim] as Record<string, number>;
  const factor = (table[from] as number) / (table[to] as number);
  const result = roundTo(value * factor, 8);
  return {
    result: `${f(result, 6)} ${to}`,
    value: result,
    steps: [
      { text: `1 ${from} = ${f(factor, 8)} ${to}.` },
      {
        text: "Multiply by the conversion factor.",
        math: `${f(value, 6)} × ${f(factor, 8)} = ${f(result, 6)} ${to}`,
      },
    ],
  };
}

export function celsiusToFahrenheit(c: number): CalcResult<number> {
  requireFinite(c, "Temperature");
  const value = roundTo((c * 9) / 5 + 32, 6);
  return {
    result: `${f(value, 2)} °F`,
    value,
    steps: [{ text: "°F = °C × 9/5 + 32.", math: `${f(c)} × 9/5 + 32 = ${f(value, 2)}` }],
  };
}

export function fahrenheitToCelsius(fahrenheit: number): CalcResult<number> {
  requireFinite(fahrenheit, "Temperature");
  const value = roundTo(((fahrenheit - 32) * 5) / 9, 6);
  return {
    result: `${f(value, 2)} °C`,
    value,
    steps: [
      { text: "°C = (°F − 32) × 5/9.", math: `(${f(fahrenheit)} − 32) × 5/9 = ${f(value, 2)}` },
    ],
  };
}

/** Probability of `favourable` outcomes out of `total` equally likely outcomes. */
export function simpleProbability(
  favourable: number,
  total: number,
): CalcResult<{ fraction: string; decimal: number; percent: number }> {
  if (
    !Number.isInteger(favourable) ||
    !Number.isInteger(total) ||
    total <= 0 ||
    favourable < 0 ||
    favourable > total
  ) {
    throw new CalculatorInputError(
      "Use whole numbers with 0 ≤ favourable outcomes ≤ total outcomes, and total > 0",
    );
  }
  const fraction = formatFraction(rat(favourable, total));
  const decimal = roundTo(favourable / total, 6);
  const percent = roundTo((favourable / total) * 100, 4);
  return {
    result: `${fraction} = ${f(decimal)} = ${f(percent, 2)}%`,
    value: { fraction, decimal, percent },
    steps: [
      {
        text: "Probability = favourable outcomes ÷ total equally likely outcomes.",
        math: `${favourable}/${total} = ${fraction}`,
      },
      { text: "As a decimal and a percent.", math: `${f(decimal)} = ${f(percent, 2)}%` },
      {
        text: "The probability that it does not happen is 1 minus this.",
        math: formatFraction(rat(total - favourable, total)),
      },
    ],
  };
}

function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

/** nCr: ways to choose r items from n when order does not matter. */
export function combinations(n: number, r: number): CalcResult<number> {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n || n > 60) {
    throw new CalculatorInputError("Use whole numbers with 0 ≤ r ≤ n ≤ 60");
  }
  let value = 1;
  const k = Math.min(r, n - r);
  for (let i = 1; i <= k; i++) value = (value * (n - k + i)) / i;
  value = Math.round(value);
  return {
    result: f(value, 0),
    value,
    steps: [
      {
        text: "nCr = n! ÷ (r! × (n − r)!).",
        math: `${n}C${r} = ${n}! ÷ (${r}! × ${n - r}!) = ${f(value, 0)}`,
      },
    ],
  };
}

/** nPr: ways to arrange r items chosen from n when order matters. */
export function permutations(n: number, r: number): CalcResult<number> {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n || n > 20) {
    throw new CalculatorInputError("Use whole numbers with 0 ≤ r ≤ n ≤ 20");
  }
  const value = factorial(n) / factorial(n - r);
  return {
    result: f(value, 0),
    value,
    steps: [
      { text: "nPr = n! ÷ (n − r)!.", math: `${n}P${r} = ${n}! ÷ ${n - r}! = ${f(value, 0)}` },
    ],
  };
}

export const toRadians = (deg: number) => (deg * Math.PI) / 180;
export const toDegrees = (rad: number) => (rad * 180) / Math.PI;

export type TrigRatio = "sin" | "cos" | "tan";

/** sin, cos or tan of an angle in degrees (or radians). */
export function trigValue(
  ratio: TrigRatio,
  angle: number,
  unit: "deg" | "rad" = "deg",
): CalcResult<number> {
  requireFinite(angle, "Angle");
  const rad = unit === "deg" ? toRadians(angle) : angle;
  if (ratio === "tan" && Math.abs(Math.cos(rad)) < 1e-12) {
    throw new CalculatorInputError("tan is undefined at this angle");
  }
  const raw = ratio === "sin" ? Math.sin(rad) : ratio === "cos" ? Math.cos(rad) : Math.tan(rad);
  const value = roundTo(raw, 10);
  return {
    result: f(value, 4),
    value,
    steps: [
      ...(unit === "deg"
        ? [
            {
              text: "Convert degrees to radians if your calculator needs it.",
              math: `${f(angle)}° = ${f(rad, 6)} rad`,
            },
          ]
        : []),
      {
        text: `Evaluate ${ratio}.`,
        math: `${ratio}(${f(angle)}${unit === "deg" ? "°" : ""}) ≈ ${f(value, 4)}`,
      },
    ],
  };
}

/**
 * Right-triangle solver. Give an acute angle (degrees) and one side; returns
 * the other two sides using SOH-CAH-TOA.
 */
export function solveRightTriangle(
  angleDeg: number,
  known: { side: "opposite" | "adjacent" | "hypotenuse"; length: number },
): CalcResult<{ opposite: number; adjacent: number; hypotenuse: number }> {
  if (!(angleDeg > 0 && angleDeg < 90))
    throw new CalculatorInputError("The angle must be between 0° and 90°");
  if (!(known.length > 0))
    throw new CalculatorInputError("The side length must be greater than zero");
  const a = toRadians(angleDeg);
  let opposite: number;
  let adjacent: number;
  let hypotenuse: number;
  const steps: Step[] = [];
  if (known.side === "hypotenuse") {
    hypotenuse = known.length;
    opposite = hypotenuse * Math.sin(a);
    adjacent = hypotenuse * Math.cos(a);
    steps.push({
      text: "sin = opposite ÷ hypotenuse, so opposite = hypotenuse × sin.",
      math: `${f(hypotenuse)} × sin ${f(angleDeg)}° ≈ ${f(opposite)}`,
    });
    steps.push({
      text: "cos = adjacent ÷ hypotenuse, so adjacent = hypotenuse × cos.",
      math: `${f(hypotenuse)} × cos ${f(angleDeg)}° ≈ ${f(adjacent)}`,
    });
  } else if (known.side === "opposite") {
    opposite = known.length;
    hypotenuse = opposite / Math.sin(a);
    adjacent = opposite / Math.tan(a);
    steps.push({
      text: "hypotenuse = opposite ÷ sin.",
      math: `${f(opposite)} ÷ sin ${f(angleDeg)}° ≈ ${f(hypotenuse)}`,
    });
    steps.push({
      text: "adjacent = opposite ÷ tan.",
      math: `${f(opposite)} ÷ tan ${f(angleDeg)}° ≈ ${f(adjacent)}`,
    });
  } else {
    adjacent = known.length;
    hypotenuse = adjacent / Math.cos(a);
    opposite = adjacent * Math.tan(a);
    steps.push({
      text: "hypotenuse = adjacent ÷ cos.",
      math: `${f(adjacent)} ÷ cos ${f(angleDeg)}° ≈ ${f(hypotenuse)}`,
    });
    steps.push({
      text: "opposite = adjacent × tan.",
      math: `${f(adjacent)} × tan ${f(angleDeg)}° ≈ ${f(opposite)}`,
    });
  }
  const value = {
    opposite: roundTo(opposite, 8),
    adjacent: roundTo(adjacent, 8),
    hypotenuse: roundTo(hypotenuse, 8),
  };
  return {
    result: `opposite ≈ ${f(value.opposite, 2)}, adjacent ≈ ${f(value.adjacent, 2)}, hypotenuse ≈ ${f(value.hypotenuse, 2)}`,
    value,
    steps,
  };
}
