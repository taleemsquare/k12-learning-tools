import * as math from "@taleemsquare/math-engine";

type Inputs = Record<string, unknown>;
type Run = (i: Inputs) => math.CalcResult<unknown>;

export class InputError extends Error {
  override name = "InputError";
}

const num = (i: Inputs, key: string): number => {
  const v = i[key];
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n))
    throw new InputError(`"${key}" must be a number`);
  return n;
};
const numOrNull = (i: Inputs, key: string): number | null =>
  i[key] === null || i[key] === undefined || i[key] === "" ? null : num(i, key);
const text = (i: Inputs, key: string): string => {
  const v = i[key];
  if (typeof v === "number") return String(v);
  if (typeof v !== "string" || v.trim() === "") throw new InputError(`"${key}" must be text`);
  return v;
};
const list = (i: Inputs, key: string): number[] => {
  const v = i[key];
  if (!Array.isArray(v) || v.length === 0)
    throw new InputError(`"${key}" must be a list of numbers`);
  return v.map((x) => {
    const n = typeof x === "string" ? Number(x) : x;
    if (typeof n !== "number" || !Number.isFinite(n))
      throw new InputError(`"${key}" must only contain numbers`);
    return n;
  });
};
const oneOf = <T extends string>(i: Inputs, key: string, allowed: readonly T[]): T => {
  const v = text(i, key);
  if (!allowed.includes(v as T))
    throw new InputError(`"${key}" must be one of: ${allowed.join(", ")}`);
  return v as T;
};

const OPS: Record<string, math.FractionOp> = {
  "+": "+",
  "-": "-",
  "−": "-",
  "×": "×",
  x: "×",
  "*": "×",
  "÷": "÷",
  "/": "÷",
};

/** A shape or solid: `kind` plus the numeric fields it needs (the math engine validates them). */
const shaped = (i: Inputs): Record<string, unknown> => {
  const out: Record<string, unknown> = { kind: text(i, "kind") };
  for (const k of Object.keys(i)) if (k !== "kind") out[k] = num(i, k);
  return out;
};

export interface CalculatorSpec {
  summary: string;
  /** Plain description of the inputs, shown to the AI assistant. */
  inputs: string;
  run: Run;
}

/** All 31 calculators from @taleemsquare/math-engine, by function name. */
export const CALCULATORS = {
  fractionCalculator: {
    summary: "Add, subtract, multiply or divide two fractions or mixed numbers.",
    inputs: 'a (text, e.g. "3/4"), op ("+", "-", "×" or "÷"), b (text, e.g. "1/6")',
    run: (i) => {
      const op = OPS[text(i, "op")];
      if (!op) throw new InputError('"op" must be one of: +, -, ×, ÷');
      return math.fractionCalculator(text(i, "a"), op, text(i, "b"));
    },
  },
  simplifyFraction: {
    summary: "Simplify a fraction to lowest terms.",
    inputs: 'value (text, e.g. "18/24")',
    run: (i) => math.simplifyFraction(text(i, "value")),
  },
  mixedToImproper: {
    summary: "Convert a mixed number to an improper fraction.",
    inputs: 'value (text, e.g. "2 3/4")',
    run: (i) => math.mixedToImproper(text(i, "value")),
  },
  improperToMixed: {
    summary: "Convert an improper fraction to a mixed number.",
    inputs: 'value (text, e.g. "11/4")',
    run: (i) => math.improperToMixed(text(i, "value")),
  },
  fractionToDecimal: {
    summary: "Convert a fraction to a decimal.",
    inputs: 'value (text, e.g. "3/8")',
    run: (i) => math.fractionToDecimal(text(i, "value")),
  },
  decimalToFraction: {
    summary: "Convert a decimal to a fraction.",
    inputs: 'value (text, e.g. "0.375")',
    run: (i) => math.decimalToFraction(text(i, "value")),
  },
  percentOf: {
    summary: "Find a percent of a number.",
    inputs: "percent (number), whole (number)",
    run: (i) => math.percentOf(num(i, "percent"), num(i, "whole")),
  },
  whatPercent: {
    summary: "Find what percent one number is of another.",
    inputs: "part (number), whole (number)",
    run: (i) => math.whatPercent(num(i, "part"), num(i, "whole")),
  },
  percentChange: {
    summary: "Percent increase or decrease from one value to another.",
    inputs: "from (number), to (number)",
    run: (i) => math.percentChange(num(i, "from"), num(i, "to")),
  },
  simplifyRatio: {
    summary: "Simplify a ratio of two or more whole numbers.",
    inputs: "parts (list of numbers, e.g. [12, 18])",
    run: (i) => math.simplifyRatio(...list(i, "parts")),
  },
  solveProportion: {
    summary: "Solve a/b = c/d for the one missing value.",
    inputs: "a, b, c, d (numbers); leave exactly one out or set it to null",
    run: (i) =>
      math.solveProportion(
        numOrNull(i, "a"),
        numOrNull(i, "b"),
        numOrNull(i, "c"),
        numOrNull(i, "d"),
      ),
  },
  unitRate: {
    summary: "Unit rate: amount per one unit.",
    inputs: 'amount (number), units (number), unitLabel (optional text, e.g. "hour")',
    run: (i) =>
      math.unitRate(
        num(i, "amount"),
        num(i, "units"),
        typeof i.unitLabel === "string" && i.unitLabel ? i.unitLabel : "unit",
      ),
  },
  ratioToFraction: {
    summary: "Write a part-to-whole ratio as a fraction in lowest terms.",
    inputs: "part (number), whole (number)",
    run: (i) => math.ratioToFraction(num(i, "part"), num(i, "whole")),
  },
  solveLinear: {
    summary: "Solve a·x + b = c·x + d exactly (use c = 0 for a·x + b = d).",
    inputs:
      'a, b, c, d (numbers or fractions as text, e.g. "1/2"), variable (optional letter, default "x")',
    run: (i) => {
      const co = (k: string): number | string => {
        const v = i[k];
        if (typeof v === "string" && /^\s*-?\d+\s*\/\s*\d+\s*$/.test(v)) return v;
        return num(i, k);
      };
      const variable = typeof i.variable === "string" && i.variable ? i.variable : "x";
      return math.solveLinear(co("a"), co("b"), co("c"), co("d"), variable);
    },
  },
  solveSystem: {
    summary: "Solve two linear equations a1·x + b1·y = c1 and a2·x + b2·y = c2.",
    inputs: "a1, b1, c1, a2, b2, c2 (whole numbers)",
    run: (i) =>
      math.solveSystem(
        num(i, "a1"),
        num(i, "b1"),
        num(i, "c1"),
        num(i, "a2"),
        num(i, "b2"),
        num(i, "c2"),
      ),
  },
  lineThroughPoints: {
    summary: "Slope, intercept and equation of the line through two points.",
    inputs: "x1, y1, x2, y2 (whole numbers)",
    run: (i) => math.lineThroughPoints(num(i, "x1"), num(i, "y1"), num(i, "x2"), num(i, "y2")),
  },
  solveQuadratic: {
    summary: "Solve a·x² + b·x + c = 0 and show the discriminant.",
    inputs: "a, b, c (numbers)",
    run: (i) => math.solveQuadratic(num(i, "a"), num(i, "b"), num(i, "c")),
  },
  area: {
    summary: "Area of a 2D shape.",
    inputs:
      'kind ("rectangle": length, width | "square": side | "triangle": base, height | "circle": radius | "trapezoid": a, b, height | "parallelogram": base, height)',
    run: (i) => math.area(shaped(i) as unknown as math.Shape),
  },
  perimeter: {
    summary: "Perimeter (or circumference) of a shape.",
    inputs:
      'kind ("rectangle": length, width | "square": side | "triangle": a, b, c | "circle": radius)',
    run: (i) => math.perimeter(shaped(i) as unknown as Parameters<typeof math.perimeter>[0]),
  },
  volume: {
    summary: "Volume of a solid.",
    inputs:
      'kind ("rectangular-prism": length, width, height | "cube": side | "cylinder": radius, height | "cone": radius, height | "sphere": radius)',
    run: (i) => math.volume(shaped(i) as unknown as Parameters<typeof math.volume>[0]),
  },
  pythagorean: {
    summary: "Find the missing side of a right triangle (c is the hypotenuse).",
    inputs: "a, b, c (numbers); give exactly two and leave the third out or set it to null",
    run: (i) => math.pythagorean(numOrNull(i, "a"), numOrNull(i, "b"), numOrNull(i, "c")),
  },
  describeData: {
    summary: "Mean, median, mode and range of a data set.",
    inputs: "values (list of numbers)",
    run: (i) => math.describeData(list(i, "values")),
  },
  standardDeviation: {
    summary: "Standard deviation of a data set.",
    inputs: "values (list of numbers), sample (optional true for the sample version)",
    run: (i) => math.standardDeviation(list(i, "values"), i.sample === true),
  },
  convertUnits: {
    summary: "Convert between units of length, mass, volume or time.",
    inputs:
      'value (number), from (text), to (text). Units: mm cm m km in ft yd mi | mg g kg oz lb | ml l "fl oz (US)" "cup (US)" "pint (US)" "quart (US)" "gallon (US)" "gallon (UK)" | s min h day week',
    run: (i) => math.convertUnits(num(i, "value"), text(i, "from"), text(i, "to")),
  },
  celsiusToFahrenheit: {
    summary: "Convert degrees Celsius to Fahrenheit.",
    inputs: "value (number)",
    run: (i) => math.celsiusToFahrenheit(num(i, "value")),
  },
  fahrenheitToCelsius: {
    summary: "Convert degrees Fahrenheit to Celsius.",
    inputs: "value (number)",
    run: (i) => math.fahrenheitToCelsius(num(i, "value")),
  },
  simpleProbability: {
    summary: "Probability of equally likely outcomes, as a fraction, decimal and percent.",
    inputs: "favourable (whole number), total (whole number)",
    run: (i) => math.simpleProbability(num(i, "favourable"), num(i, "total")),
  },
  combinations: {
    summary: "Number of ways to choose r items from n when order does not matter (nCr).",
    inputs: "n (whole number), r (whole number)",
    run: (i) => math.combinations(num(i, "n"), num(i, "r")),
  },
  permutations: {
    summary: "Number of ways to arrange r items from n when order matters (nPr).",
    inputs: "n (whole number), r (whole number)",
    run: (i) => math.permutations(num(i, "n"), num(i, "r")),
  },
  trigValue: {
    summary: "sin, cos or tan of an angle.",
    inputs:
      'ratio ("sin", "cos" or "tan"), angle (number), unit (optional "deg" or "rad", default "deg")',
    run: (i) =>
      math.trigValue(
        oneOf(i, "ratio", ["sin", "cos", "tan"] as const),
        num(i, "angle"),
        i.unit === undefined ? "deg" : oneOf(i, "unit", ["deg", "rad"] as const),
      ),
  },
  solveRightTriangle: {
    summary: "Find the other two sides of a right triangle from an acute angle and one side.",
    inputs:
      'angle (degrees, between 0 and 90), side ("opposite", "adjacent" or "hypotenuse"), length (number)',
    run: (i) =>
      math.solveRightTriangle(num(i, "angle"), {
        side: oneOf(i, "side", ["opposite", "adjacent", "hypotenuse"] as const),
        length: num(i, "length"),
      }),
  },
} satisfies Record<string, CalculatorSpec>;

export type CalculatorName = keyof typeof CALCULATORS;
export const CALCULATOR_NAMES = Object.keys(CALCULATORS) as [CalculatorName, ...CalculatorName[]];

export interface SolveOutput {
  calculator: string;
  result: string;
  steps: Array<{ text: string; math?: string }>;
}

export function solveStepByStep(calculator: CalculatorName, inputs: Inputs): SolveOutput {
  const spec: CalculatorSpec = CALCULATORS[calculator];
  try {
    const r = spec.run(inputs);
    return { calculator, result: r.result, steps: r.steps };
  } catch (error) {
    if (error instanceof math.CalculatorInputError || error instanceof InputError) {
      throw new InputError(`${error.message}. Inputs for ${calculator}: ${spec.inputs}`);
    }
    throw error;
  }
}
