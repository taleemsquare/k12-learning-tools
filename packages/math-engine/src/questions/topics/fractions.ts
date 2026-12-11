import type { Random } from "../../random.js";
import {
  add,
  compare,
  div,
  formatFraction,
  formatMixed,
  gcd,
  lcm,
  mul,
  type Rational,
  rat,
  sub,
} from "../../rational.js";
import { choice, fr, mx, numeric, step } from "../helpers.js";
import type { QuestionBody, Topic } from "../types.js";

/** A proper fraction already in lowest terms, so its denominator is exactly the one drawn. */
function properFraction(rng: Random, maxDen: number, minDen = 2): Rational {
  const d = rng.int(minDen, maxDen);
  let top = rng.int(1, d - 1);
  for (let guard = 0; gcd(top, d) !== 1 && guard < 50; guard++) top = rng.int(1, d - 1);
  if (gcd(top, d) !== 1) top = 1;
  return rat(top, d);
}

function fractionAnswer(
  prompt: string,
  value: Rational,
  solution: QuestionBody["solution"],
  form: QuestionBody["form"] = "simplest",
): QuestionBody {
  return {
    prompt,
    answer: form === "improper" ? formatFraction(value) : formatMixed(value),
    kind: "fraction",
    form,
    solution,
    hint: "You can type a fraction like 3/4 or a mixed number like 1 1/2.",
  };
}

function mixedOf(rng: Random, maxDen: number): Rational {
  const whole = rng.int(1, 4);
  const f = properFraction(rng, maxDen);
  return add(rat(whole), f);
}

const op = (sym: string, x: Rational, y: Rational, mixed = false) =>
  `${mixed ? mx(x) : fr(x)} ${sym} ${mixed ? mx(y) : fr(y)}`;

export const fractionTopics: Topic[] = [
  {
    id: "fraction-of-amount",
    title: "Fractions of an amount",
    strand: "fractions",
    grades: [3, 5],
    description: "Find a unit or non-unit fraction of a whole number.",
    generate(rng, d) {
      const den = rng.int(2, d === 1 ? 5 : 10);
      const num = d === 1 ? 1 : rng.int(1, den - 1);
      const whole = den * rng.int(2, d === 3 ? 15 : 9);
      const ans = (whole / den) * num;
      return numeric(`What is ${num}/${den} of ${whole}?`, ans, [
        step(`Find 1/${den} by dividing by ${den}.`, `${whole} ÷ ${den} = ${whole / den}`),
        ...(num > 1 ? [step(`Multiply by ${num}.`, `${whole / den} × ${num} = ${ans}`)] : []),
      ]);
    },
  },
  {
    id: "equivalent-fractions",
    title: "Equivalent fractions",
    strand: "fractions",
    grades: [3, 4],
    description: "Find a missing numerator or denominator to make equivalent fractions.",
    generate(rng, d) {
      const base = properFraction(rng, d === 1 ? 6 : 10);
      const k = rng.int(2, d === 3 ? 9 : 5);
      const missingTop = d < 3 || rng.chance(0.5);
      if (missingTop) {
        return numeric(`${base.n}/${base.d} = __/${base.d * k}`, base.n * k, [
          step(`The denominator was multiplied by ${k} (${base.d} × ${k} = ${base.d * k}).`),
          step("Multiply the numerator by the same number.", `${base.n} × ${k} = ${base.n * k}`),
        ]);
      }
      return numeric(`${base.n}/${base.d} = ${base.n * k}/__`, base.d * k, [
        step(`The numerator was multiplied by ${k}.`),
        step("Multiply the denominator by the same number.", `${base.d} × ${k} = ${base.d * k}`),
      ]);
    },
  },
  {
    id: "compare-fractions",
    title: "Comparing fractions",
    strand: "fractions",
    grades: [3, 5],
    description:
      "Compare fractions with like denominators, like numerators or unlike denominators.",
    generate(rng, d) {
      let x: [number, number];
      let y: [number, number];
      if (d === 1) {
        const den = rng.int(3, 12);
        x = [rng.int(1, den - 1), den];
        y = [rng.int(1, den - 1), den];
      } else if (d === 2) {
        const num = rng.int(1, 5);
        x = [num, rng.int(num + 1, 12)];
        y = [num, rng.int(num + 1, 12)];
      } else {
        const p = properFraction(rng, 12);
        let q = properFraction(rng, 12);
        let guard = 0;
        while (q.d === p.d && guard++ < 20) q = properFraction(rng, 12);
        x = [p.n, p.d];
        y = [q.n, q.d];
      }
      const c = compare(rat(x[0], x[1]), rat(y[0], y[1]));
      const sym = c < 0 ? "<" : c > 0 ? ">" : "=";
      const common = lcm(x[1], y[1]);
      return choice(
        `Which sign makes this true?  ${x[0]}/${x[1]} __ ${y[0]}/${y[1]}`,
        sym,
        ["<", ">", "="],
        [
          d === 2 && x[1] !== y[1]
            ? step(
                "The numerators are the same, so the fraction with the smaller denominator (bigger pieces) is greater.",
              )
            : step(
                `Write both with denominator ${common}.`,
                `${x[0] * (common / x[1])}/${common} and ${y[0] * (common / y[1])}/${common}`,
              ),
          step("Compare.", `${x[0]}/${x[1]} ${sym} ${y[0]}/${y[1]}`),
        ],
      );
    },
  },
  {
    id: "simplify-fractions",
    title: "Simplifying fractions",
    strand: "fractions",
    grades: [4, 6],
    description: "Write fractions in simplest form using the greatest common factor.",
    generate(rng, d) {
      const base = properFraction(rng, d === 1 ? 6 : 12);
      const k = rng.int(2, d === 3 ? 12 : 6);
      const top = base.n * k;
      const bottom = base.d * k;
      const g = gcd(top, bottom);
      return fractionAnswer(`Write ${top}/${bottom} in simplest form.`, base, [
        step(`The greatest common factor of ${top} and ${bottom} is ${g}.`),
        step("Divide both by it.", `${top} ÷ ${g} = ${top / g},  ${bottom} ÷ ${g} = ${bottom / g}`),
      ]);
    },
  },
  {
    id: "mixed-improper",
    title: "Mixed numbers and improper fractions",
    strand: "fractions",
    grades: [4, 5],
    description: "Convert between mixed numbers and improper fractions.",
    generate(rng, d) {
      const value = mixedOf(rng, d === 1 ? 5 : 12);
      const whole = Math.floor(value.n / value.d);
      const rest = value.n % value.d;
      if (d === 1 || (d === 3 && rng.chance(0.5))) {
        return fractionAnswer(
          `Write ${value.n}/${value.d} as a mixed number.`,
          value,
          [
            step(`${value.n} ÷ ${value.d} = ${whole} remainder ${rest}.`),
            step("The remainder goes over the denominator.", formatMixed(value)),
          ],
          "mixed",
        );
      }
      return fractionAnswer(
        `Write ${formatMixed(value)} as an improper fraction.`,
        value,
        [
          step(
            "Multiply the whole number by the denominator and add the numerator.",
            `${whole} × ${value.d} + ${rest} = ${value.n}`,
          ),
          step("Keep the denominator.", `${value.n}/${value.d}`),
        ],
        "improper",
      );
    },
  },
  {
    id: "add-subtract-like-fractions",
    title: "Adding and subtracting fractions with like denominators",
    strand: "fractions",
    grades: [4, 4],
    description: "Add and subtract fractions that share a denominator.",
    generate(rng, d) {
      const den = rng.int(3, d === 1 ? 8 : 12);
      const p = rng.int(1, den - 1);
      const q = rng.int(1, d === 3 ? den - 1 : den - p > 1 ? den - p - 1 : 1);
      const subtract = d >= 2 && rng.chance(0.5) && p !== q;
      const [x, y] = subtract ? [Math.max(p, q), Math.min(p, q)] : [p, q];
      const top = subtract ? x - y : x + y;
      const value = rat(top, den);
      return fractionAnswer(
        `${x}/${den} ${subtract ? "−" : "+"} ${y}/${den} = ?`,
        value,
        [
          step(
            `The denominators are the same, so ${subtract ? "subtract" : "add"} the numerators.`,
            `${x} ${subtract ? "−" : "+"} ${y} = ${top}, so ${top}/${den}`,
          ),
          ...(gcd(top, den) > 1 || top >= den ? [step("Simplify.", formatMixed(value))] : []),
        ],
        "any",
      );
    },
  },
  {
    id: "add-unlike-fractions",
    title: "Adding fractions with unlike denominators",
    strand: "fractions",
    grades: [5, 6],
    description: "Add fractions and mixed numbers by finding a common denominator.",
    generate(rng, d) {
      let x: Rational;
      let y: Rational;
      if (d === 1) {
        const den = rng.int(2, 6);
        const k = rng.int(2, 3);
        x = properFraction(rng, den, den);
        y = properFraction(rng, den * k, den * k);
      } else if (d === 2) {
        x = properFraction(rng, 9);
        y = properFraction(rng, 9);
        let guard = 0;
        while (x.d === y.d && guard++ < 20) y = properFraction(rng, 9);
      } else {
        x = mixedOf(rng, 8);
        y = mixedOf(rng, 8);
      }
      const value = add(x, y);
      const common = lcm(x.d, y.d);
      return fractionAnswer(`${op("+", x, y, d === 3)} = ?`, value, [
        step(
          `Use the common denominator ${common}.`,
          `${x.n * (common / x.d)}/${common} + ${y.n * (common / y.d)}/${common}`,
        ),
        step(
          "Add the numerators and simplify.",
          `${formatFraction(value)}${value.n > value.d && value.d !== 1 ? ` = ${formatMixed(value)}` : ""}`,
        ),
      ]);
    },
  },
  {
    id: "subtract-unlike-fractions",
    title: "Subtracting fractions with unlike denominators",
    strand: "fractions",
    grades: [5, 6],
    description: "Subtract fractions and mixed numbers, regrouping when needed.",
    generate(rng, d) {
      let x: Rational;
      let y: Rational;
      let guard = 0;
      do {
        if (d === 3) {
          x = mixedOf(rng, 8);
          y = mixedOf(rng, 8);
        } else {
          x = properFraction(rng, d === 1 ? 6 : 10);
          y = properFraction(rng, d === 1 ? 6 : 10);
        }
      } while ((compare(x, y) <= 0 || x.d === y.d) && guard++ < 50);
      if (compare(x, y) <= 0) [x, y] = [add(y, rat(1)), x];
      const value = sub(x, y);
      const common = lcm(x.d, y.d);
      return fractionAnswer(`${op("−", x, y, d === 3)} = ?`, value, [
        step(
          `Use the common denominator ${common}.`,
          `${x.n * (common / x.d)}/${common} − ${y.n * (common / y.d)}/${common}`,
        ),
        step("Subtract the numerators and simplify.", formatFraction(value)),
      ]);
    },
  },
  {
    id: "multiply-fractions",
    title: "Multiplying fractions",
    strand: "fractions",
    grades: [5, 6],
    description: "Multiply fractions by whole numbers, fractions and mixed numbers.",
    generate(rng, d) {
      const x = d === 1 ? rat(rng.int(2, 12)) : d === 2 ? properFraction(rng, 9) : mixedOf(rng, 5);
      const y = d === 3 ? mixedOf(rng, 5) : properFraction(rng, 9);
      const value = mul(x, y);
      return fractionAnswer(`${op("×", x, y, d === 3)} = ?`, value, [
        ...(d === 3
          ? [step("Change the mixed numbers to improper fractions.", `${fr(x)} × ${fr(y)}`)]
          : []),
        step(
          "Multiply numerators and denominators.",
          `(${x.n} × ${y.n}) / (${x.d} × ${y.d}) = ${x.n * y.n}/${x.d * y.d}`,
        ),
        step("Simplify.", formatFraction(value)),
      ]);
    },
  },
  {
    id: "divide-fractions",
    title: "Dividing fractions",
    strand: "fractions",
    grades: [5, 7],
    description: "Divide with unit fractions, fractions and mixed numbers.",
    generate(rng, d) {
      let x: Rational;
      let y: Rational;
      if (d === 1) {
        if (rng.chance(0.5)) {
          x = rat(rng.int(2, 9));
          y = rat(1, rng.int(2, 8));
        } else {
          x = rat(1, rng.int(2, 8));
          y = rat(rng.int(2, 6));
        }
      } else if (d === 2) {
        x = properFraction(rng, 9);
        y = properFraction(rng, 9);
      } else {
        x = mixedOf(rng, 6);
        y = mixedOf(rng, 6);
      }
      const value = div(x, y);
      return fractionAnswer(`${op("÷", x, y, d === 3)} = ?`, value, [
        step("Multiply by the reciprocal of the divisor.", `${fr(x)} × ${y.d}/${y.n}`),
        step("Multiply across and simplify.", formatFraction(value)),
      ]);
    },
  },
];
