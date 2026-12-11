import { describe, expect, it } from "vitest";
import {
  area,
  CalculatorInputError,
  combinations,
  convertUnits,
  decimalToFraction,
  describeData,
  fractionCalculator,
  fractionToDecimal,
  improperToMixed,
  lineThroughPoints,
  mixedToImproper,
  percentChange,
  percentOf,
  perimeter,
  permutations,
  pythagorean,
  rational,
  simpleProbability,
  simplifyFraction,
  simplifyRatio,
  solveLinear,
  solveProportion,
  solveQuadratic,
  solveRightTriangle,
  solveSystem,
  standardDeviation,
  trigValue,
  volume,
  whatPercent,
} from "../src/index.js";

const { rat, add, sub, mul, div, parseRational, formatMixed, formatDecimal, formatFraction } =
  rational;

describe("rational arithmetic", () => {
  it("normalises sign and lowest terms", () => {
    expect(rat(6, -8)).toEqual({ n: -3, d: 4 });
    expect(rat(0, -5)).toEqual({ n: 0, d: 1 });
  });
  it("adds, subtracts, multiplies and divides exactly", () => {
    expect(formatFraction(add(rat(1, 3), rat(1, 6)))).toBe("1/2");
    expect(formatFraction(sub(rat(1, 4), rat(2, 3)))).toBe("-5/12");
    expect(formatFraction(mul(rat(-2, 3), rat(9, 4)))).toBe("-3/2");
    expect(formatFraction(div(rat(3, 4), rat(1, 8)))).toBe("6");
  });
  it("matches floating point on many random cases", () => {
    for (let i = 1; i < 300; i++) {
      const a = rat(((i * 7) % 23) - 11, (i % 9) + 1);
      const b = rat(((i * 13) % 17) - 8 || 1, (i % 7) + 2);
      expect(rational.toNumber(add(a, b))).toBeCloseTo(
        rational.toNumber(a) + rational.toNumber(b),
        12,
      );
      expect(rational.toNumber(mul(a, b))).toBeCloseTo(
        rational.toNumber(a) * rational.toNumber(b),
        12,
      );
    }
  });
  it("parses fractions, mixed numbers and decimals", () => {
    expect(parseRational("1 1/2")).toEqual(rat(3, 2));
    expect(parseRational("-2 3/4")).toEqual(rat(-11, 4));
    expect(parseRational("0.375")).toEqual(rat(3, 8));
    expect(parseRational("-.5")).toEqual(rat(-1, 2));
    expect(parseRational("1,250")).toEqual(rat(1250));
    expect(parseRational("−7")).toEqual(rat(-7));
    expect(parseRational("3/0")).toBeNull();
    expect(parseRational("abc")).toBeNull();
  });
  it("formats mixed numbers and decimals", () => {
    expect(formatMixed(rat(9, 4))).toBe("2 1/4");
    expect(formatMixed(rat(-3, 2))).toBe("-1 1/2");
    expect(formatDecimal(rat(3, 8))).toBe("0.375");
    expect(formatDecimal(rat(1, 3), 4)).toBe("0.3333");
    expect(formatDecimal(rat(-5, 4))).toBe("-1.25");
  });
  it("refuses unsafe integers instead of losing precision", () => {
    expect(() => rat(Number.MAX_SAFE_INTEGER + 2, 1)).toThrow(RangeError);
    expect(() => rat(1, 0)).toThrow(RangeError);
  });
});

describe("fraction calculators", () => {
  it("adds unlike fractions with steps", () => {
    const r = fractionCalculator("3/4", "+", "1/6");
    expect(r.result).toBe("11/12");
    expect(r.steps.some((s) => s.text.includes("least common multiple of 4 and 6 is 12"))).toBe(
      true,
    );
  });
  it("handles mixed numbers and decimals", () => {
    expect(fractionCalculator("1 1/2", "×", "2/3").result).toBe("1");
    expect(fractionCalculator("0.5", "-", "3/4").result).toBe("-1/4");
    expect(fractionCalculator("2 1/4", "÷", "3/8").result).toBe("6");
  });
  it("rejects bad input and division by zero", () => {
    expect(() => fractionCalculator("x", "+", "1/2")).toThrow(CalculatorInputError);
    expect(() => fractionCalculator("1/2", "÷", "0")).toThrow(CalculatorInputError);
  });
  it("simplifies and converts", () => {
    expect(simplifyFraction("18/24").result).toBe("3/4");
    expect(simplifyFraction("7/9").steps[0]?.text).toContain("already in simplest form");
    expect(mixedToImproper("2 3/4").result).toBe("11/4");
    expect(improperToMixed("11/4").result).toBe("2 3/4");
    expect(fractionToDecimal("3/8").result).toBe("0.375");
    expect(fractionToDecimal("2/3").result).toBe("0.666667");
    expect(decimalToFraction("0.125").result).toBe("1/8");
  });
});

describe("percent and ratio", () => {
  it("computes percentages", () => {
    expect(percentOf(15, 80).value).toBe(12);
    expect(whatPercent(18, 24).value).toBe(75);
    expect(percentChange(40, 50).result).toBe("25% increase");
    expect(percentChange(80, 60).result).toBe("25% decrease");
  });
  it("simplifies ratios and solves proportions", () => {
    expect(simplifyRatio(12, 18).result).toBe("2:3");
    expect(simplifyRatio(6, 9, 15).result).toBe("2:3:5");
    expect(solveProportion(3, 5, null, 40).value).toBe(24);
    expect(solveProportion(2, null, 6, 15).value).toBe(5);
    expect(() => solveProportion(null, null, 1, 2)).toThrow(CalculatorInputError);
  });
});

describe("algebra", () => {
  it("solves linear equations exactly", () => {
    expect(solveLinear(3, 5, 0, 20).result).toBe("x = 5");
    expect(solveLinear(2, -3, 1, 4).result).toBe("x = 7");
    expect(solveLinear(4, 1, 0, 2).result).toBe("x = 1/4 (≈ 0.25)");
    expect(solveLinear(2, 1, 2, 1).value).toBe("all");
    expect(solveLinear(2, 1, 2, 3).value).toBe("none");
  });
  it("solves systems and lines", () => {
    const s = solveSystem(1, 1, 10, 1, -1, 2);
    expect(s.result).toBe("x = 6, y = 4");
    expect(solveSystem(1, 2, 3, 2, 4, 6).value).toBe("infinite");
    expect(solveSystem(1, 2, 3, 2, 4, 7).value).toBe("none");
    expect(lineThroughPoints(1, 2, 3, 8).result).toBe("y = 3x − 1");
    expect(lineThroughPoints(2, 1, 2, 5).result).toContain("vertical");
  });
  it("solves quadratics", () => {
    expect(solveQuadratic(1, -5, 6).value).toEqual([2, 3]);
    expect(solveQuadratic(1, 2, 1).value).toEqual([-1]);
    expect(solveQuadratic(1, 0, 1).value).toEqual([]);
  });
});

describe("geometry, statistics, units, probability, trig", () => {
  it("areas, perimeters and volumes", () => {
    expect(area({ kind: "triangle", base: 10, height: 6 }).value).toBe(30);
    expect(area({ kind: "trapezoid", a: 3, b: 5, height: 4 }).value).toBe(16);
    expect(area({ kind: "circle", radius: 2 }).result).toBe("12.57");
    expect(perimeter({ kind: "rectangle", length: 5, width: 3 }).value).toBe(16);
    expect(() => perimeter({ kind: "triangle", a: 1, b: 2, c: 5 })).toThrow(CalculatorInputError);
    expect(volume({ kind: "cube", side: 3 }).value).toBe(27);
    expect(volume({ kind: "sphere", radius: 3 }).result).toBe("113.1");
  });
  it("pythagorean theorem", () => {
    expect(pythagorean(3, 4, null).value).toBe(5);
    expect(pythagorean(5, null, 13).value).toBe(12);
    expect(() => pythagorean(13, null, 5)).toThrow(CalculatorInputError);
  });
  it("describes data", () => {
    const r = describeData([4, 8, 6, 5, 3, 8]);
    expect(r.value.mean).toBeCloseTo(34 / 6, 9);
    expect(r.value.median).toBe(5.5);
    expect(r.value.modes).toEqual([8]);
    expect(r.value.range).toBe(5);
    expect(describeData([1, 2, 3]).value.modes).toEqual([]);
    expect(standardDeviation([2, 4, 4, 4, 5, 5, 7, 9]).value).toBe(2);
  });
  it("converts units", () => {
    expect(convertUnits(1, "mi", "km").value).toBeCloseTo(1.609344, 6);
    expect(convertUnits(12, "in", "ft").value).toBe(1);
    expect(convertUnits(2, "kg", "lb").value).toBeCloseTo(4.40924524, 6);
    expect(() => convertUnits(1, "kg", "m")).toThrow(CalculatorInputError);
  });
  it("probability and counting", () => {
    expect(simpleProbability(3, 12).value.fraction).toBe("1/4");
    expect(combinations(10, 3).value).toBe(120);
    expect(combinations(52, 5).value).toBe(2598960);
    expect(permutations(5, 3).value).toBe(60);
  });
  it("trigonometry", () => {
    expect(trigValue("sin", 30).value).toBeCloseTo(0.5, 9);
    expect(trigValue("cos", 60).value).toBeCloseTo(0.5, 9);
    expect(() => trigValue("tan", 90)).toThrow(CalculatorInputError);
    const t = solveRightTriangle(30, { side: "hypotenuse", length: 10 });
    expect(t.value.opposite).toBeCloseTo(5, 6);
    expect(t.value.adjacent).toBeCloseTo(8.660254, 5);
  });
});
