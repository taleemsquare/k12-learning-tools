import { formatNumber, roundTo } from "../format.js";
import { type CalcResult, CalculatorInputError, requirePositive, type Step } from "./types.js";

const f = (n: number, places = 4) => formatNumber(n, places);

export type Shape =
  | { kind: "rectangle"; length: number; width: number }
  | { kind: "square"; side: number }
  | { kind: "triangle"; base: number; height: number }
  | { kind: "circle"; radius: number }
  | { kind: "trapezoid"; a: number; b: number; height: number }
  | { kind: "parallelogram"; base: number; height: number };

/** Area of a 2D shape, with the formula used. */
export function area(shape: Shape): CalcResult<number> {
  let value: number;
  let steps: Step[];
  switch (shape.kind) {
    case "rectangle":
      requirePositive(shape.length, "Length");
      requirePositive(shape.width, "Width");
      value = shape.length * shape.width;
      steps = [
        {
          text: "Area of a rectangle = length × width.",
          math: `${f(shape.length)} × ${f(shape.width)} = ${f(value)}`,
        },
      ];
      break;
    case "square":
      requirePositive(shape.side, "Side");
      value = shape.side * shape.side;
      steps = [
        {
          text: "Area of a square = side × side.",
          math: `${f(shape.side)} × ${f(shape.side)} = ${f(value)}`,
        },
      ];
      break;
    case "triangle":
      requirePositive(shape.base, "Base");
      requirePositive(shape.height, "Height");
      value = (shape.base * shape.height) / 2;
      steps = [
        {
          text: "Area of a triangle = ½ × base × height.",
          math: `½ × ${f(shape.base)} × ${f(shape.height)} = ${f(value)}`,
        },
      ];
      break;
    case "circle":
      requirePositive(shape.radius, "Radius");
      value = Math.PI * shape.radius * shape.radius;
      steps = [
        { text: "Area of a circle = π × r².", math: `π × ${f(shape.radius)}² ≈ ${f(value, 2)}` },
      ];
      break;
    case "trapezoid":
      requirePositive(shape.a, "Base a");
      requirePositive(shape.b, "Base b");
      requirePositive(shape.height, "Height");
      value = ((shape.a + shape.b) / 2) * shape.height;
      steps = [
        {
          text: "Area of a trapezoid = ½ × (a + b) × height.",
          math: `½ × (${f(shape.a)} + ${f(shape.b)}) × ${f(shape.height)} = ${f(value)}`,
        },
      ];
      break;
    case "parallelogram":
      requirePositive(shape.base, "Base");
      requirePositive(shape.height, "Height");
      value = shape.base * shape.height;
      steps = [
        {
          text: "Area of a parallelogram = base × height.",
          math: `${f(shape.base)} × ${f(shape.height)} = ${f(value)}`,
        },
      ];
      break;
  }
  value = roundTo(value, 10);
  return { result: f(value, shape.kind === "circle" ? 2 : 4), value, steps };
}

/** Perimeter (or circumference) of a shape. Triangles need all three sides. */
export function perimeter(
  shape:
    | { kind: "rectangle"; length: number; width: number }
    | { kind: "square"; side: number }
    | { kind: "triangle"; a: number; b: number; c: number }
    | { kind: "circle"; radius: number },
): CalcResult<number> {
  let value: number;
  let step: Step;
  switch (shape.kind) {
    case "rectangle":
      requirePositive(shape.length, "Length");
      requirePositive(shape.width, "Width");
      value = 2 * (shape.length + shape.width);
      step = {
        text: "Perimeter of a rectangle = 2 × (length + width).",
        math: `2 × (${f(shape.length)} + ${f(shape.width)}) = ${f(value)}`,
      };
      break;
    case "square":
      requirePositive(shape.side, "Side");
      value = 4 * shape.side;
      step = {
        text: "Perimeter of a square = 4 × side.",
        math: `4 × ${f(shape.side)} = ${f(value)}`,
      };
      break;
    case "triangle": {
      const { a, b, c } = shape;
      [a, b, c].forEach((s) => requirePositive(s, "Each side"));
      if (a + b <= c || a + c <= b || b + c <= a) {
        throw new CalculatorInputError(
          "These sides cannot make a triangle (each side must be shorter than the other two added together)",
        );
      }
      value = a + b + c;
      step = { text: "Add the three sides.", math: `${f(a)} + ${f(b)} + ${f(c)} = ${f(value)}` };
      break;
    }
    case "circle":
      requirePositive(shape.radius, "Radius");
      value = 2 * Math.PI * shape.radius;
      step = {
        text: "Circumference = 2 × π × r.",
        math: `2 × π × ${f(shape.radius)} ≈ ${f(value, 2)}`,
      };
      break;
  }
  value = roundTo(value, 10);
  return { result: f(value, shape.kind === "circle" ? 2 : 4), value, steps: [step] };
}

/** Volume of common solids. */
export function volume(
  solid:
    | { kind: "rectangular-prism"; length: number; width: number; height: number }
    | { kind: "cube"; side: number }
    | { kind: "cylinder"; radius: number; height: number }
    | { kind: "cone"; radius: number; height: number }
    | { kind: "sphere"; radius: number },
): CalcResult<number> {
  let value: number;
  let step: Step;
  switch (solid.kind) {
    case "rectangular-prism":
      [solid.length, solid.width, solid.height].forEach((v) => requirePositive(v, "Each edge"));
      value = solid.length * solid.width * solid.height;
      step = {
        text: "Volume = length × width × height.",
        math: `${f(solid.length)} × ${f(solid.width)} × ${f(solid.height)} = ${f(value)}`,
      };
      break;
    case "cube":
      requirePositive(solid.side, "Side");
      value = solid.side ** 3;
      step = { text: "Volume of a cube = side³.", math: `${f(solid.side)}³ = ${f(value)}` };
      break;
    case "cylinder":
      requirePositive(solid.radius, "Radius");
      requirePositive(solid.height, "Height");
      value = Math.PI * solid.radius ** 2 * solid.height;
      step = {
        text: "Volume of a cylinder = π × r² × h.",
        math: `π × ${f(solid.radius)}² × ${f(solid.height)} ≈ ${f(value, 2)}`,
      };
      break;
    case "cone":
      requirePositive(solid.radius, "Radius");
      requirePositive(solid.height, "Height");
      value = (Math.PI * solid.radius ** 2 * solid.height) / 3;
      step = {
        text: "Volume of a cone = ⅓ × π × r² × h.",
        math: `⅓ × π × ${f(solid.radius)}² × ${f(solid.height)} ≈ ${f(value, 2)}`,
      };
      break;
    case "sphere":
      requirePositive(solid.radius, "Radius");
      value = (4 / 3) * Math.PI * solid.radius ** 3;
      step = {
        text: "Volume of a sphere = 4/3 × π × r³.",
        math: `4/3 × π × ${f(solid.radius)}³ ≈ ${f(value, 2)}`,
      };
      break;
  }
  value = roundTo(value, 10);
  const curved = solid.kind === "cylinder" || solid.kind === "cone" || solid.kind === "sphere";
  return { result: f(value, curved ? 2 : 4), value, steps: [step] };
}

/** Pythagorean theorem: pass two sides and null for the unknown one (c is the hypotenuse). */
export function pythagorean(
  a: number | null,
  b: number | null,
  c: number | null,
): CalcResult<number> {
  const known = [a, b, c].filter((v) => v !== null).length;
  if (known !== 2) throw new CalculatorInputError("Give exactly two of the three sides");
  let value: number;
  let math: string;
  if (c === null) {
    requirePositive(a as number, "Side a");
    requirePositive(b as number, "Side b");
    value = Math.sqrt((a as number) ** 2 + (b as number) ** 2);
    math = `c = √(${f(a as number)}² + ${f(b as number)}²) = √${f((a as number) ** 2 + (b as number) ** 2)}`;
  } else {
    const leg = (a ?? b) as number;
    requirePositive(leg, "The known leg");
    requirePositive(c, "Hypotenuse");
    if (leg >= c) throw new CalculatorInputError("The hypotenuse must be the longest side");
    value = Math.sqrt(c ** 2 - leg ** 2);
    math = `missing leg = √(${f(c)}² − ${f(leg)}²) = √${f(c ** 2 - leg ** 2)}`;
  }
  value = roundTo(value, 10);
  return {
    result: f(value, 4),
    value,
    steps: [
      {
        text: "In a right triangle, a² + b² = c², where c is the hypotenuse (the side opposite the right angle).",
        math,
      },
      {
        text: Number.isInteger(value) ? "Take the square root." : "Take the square root and round.",
        math: `≈ ${f(value, 4)}`,
      },
    ],
  };
}

function cleanData(values: readonly number[]): number[] {
  if (values.length === 0) throw new CalculatorInputError("Enter at least one number");
  values.forEach((v) => {
    if (!Number.isFinite(v)) throw new CalculatorInputError("Every value must be a number");
  });
  return [...values];
}

export interface Summary {
  count: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  range: number;
  min: number;
  max: number;
}

/** Mean, median, mode and range with the working shown. */
export function describeData(values: readonly number[]): CalcResult<Summary> {
  const data = cleanData(values);
  const sorted = [...data].sort((p, q) => p - q);
  const count = data.length;
  const sum = roundTo(
    data.reduce((acc, v) => acc + v, 0),
    10,
  );
  const mean = roundTo(sum / count, 10);
  const mid = Math.floor(count / 2);
  const median =
    count % 2 === 1
      ? (sorted[mid] as number)
      : roundTo(((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2, 10);
  const freq = new Map<number, number>();
  sorted.forEach((v) => freq.set(v, (freq.get(v) ?? 0) + 1));
  const top = Math.max(...freq.values());
  const modes = top === 1 ? [] : [...freq.entries()].filter(([, n]) => n === top).map(([v]) => v);
  const min = sorted[0] as number;
  const max = sorted[count - 1] as number;
  const range = roundTo(max - min, 10);
  const value = { count, sum, mean, median, modes, range, min, max };
  return {
    result: `mean ${f(mean)}, median ${f(median)}, mode ${modes.length ? modes.map((m) => f(m)).join(", ") : "none"}, range ${f(range)}`,
    value,
    steps: [
      { text: "Put the values in order.", math: sorted.map((v) => f(v)).join(", ") },
      {
        text: "Mean: add the values and divide by how many there are.",
        math: `${f(sum)} ÷ ${count} = ${f(mean)}`,
      },
      {
        text:
          count % 2 === 1
            ? "Median: the middle value."
            : "Median: the average of the two middle values.",
        math: f(median),
      },
      {
        text: "Mode: the value that appears most often.",
        math: modes.length
          ? modes.map((m) => f(m)).join(", ")
          : "No value repeats, so there is no mode.",
      },
      {
        text: "Range: largest value minus smallest value.",
        math: `${f(max)} − ${f(min)} = ${f(range)}`,
      },
    ],
  };
}

/** Population or sample standard deviation. */
export function standardDeviation(values: readonly number[], sample = false): CalcResult<number> {
  const data = cleanData(values);
  if (sample && data.length < 2)
    throw new CalculatorInputError("A sample needs at least two values");
  const mean = data.reduce((a, v) => a + v, 0) / data.length;
  const squares = data.reduce((a, v) => a + (v - mean) ** 2, 0);
  const variance = squares / (sample ? data.length - 1 : data.length);
  const value = roundTo(Math.sqrt(variance), 10);
  return {
    result: f(value, 4),
    value,
    steps: [
      { text: "Find the mean.", math: f(mean) },
      { text: "Add up the squared distances from the mean.", math: f(squares) },
      {
        text: `Divide by ${sample ? "n − 1 (sample)" : "n (population)"} to get the variance.`,
        math: f(variance),
      },
      { text: "Take the square root.", math: f(value) },
    ],
  };
}
