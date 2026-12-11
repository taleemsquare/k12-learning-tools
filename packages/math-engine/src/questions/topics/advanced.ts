import { formatNumber, roundTo } from "../../format.js";
import { choice, numeric, step } from "../helpers.js";
import type { Topic } from "../types.js";

/** "6x^2 - 4x + 5" from coefficients (highest power first). */
function polyText(coefs: number[]): string {
  const deg = coefs.length - 1;
  const parts: string[] = [];
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const p = deg - i;
    const abs = Math.abs(c);
    const body = p === 0 ? `${abs}` : `${abs === 1 ? "" : abs}x${p > 1 ? `^${p}` : ""}`;
    parts.push(parts.length === 0 ? (c < 0 ? `-${body}` : body) : `${c < 0 ? "-" : "+"} ${body}`);
  });
  return parts.length ? parts.join(" ") : "0";
}
const pretty = (s: string) =>
  s
    .replace(/\^2/g, "²")
    .replace(/\^3/g, "³")
    .replace(/\^4/g, "⁴")
    .replace(/(^|\s)-/g, "$1−");

export const advancedTopics: Topic[] = [
  {
    id: "right-triangle-trig",
    title: "Right-triangle trigonometry",
    strand: "trigonometry",
    grades: [9, 11],
    description: "Use sine, cosine and tangent to find sides and angles of right triangles.",
    generate(rng, d) {
      const angle = rng.pick([20, 25, 30, 35, 40, 50, 55, 60, 65, 70]);
      const rad = (angle * Math.PI) / 180;
      const len = rng.int(4, 20);
      if (d === 1) {
        const opp = roundTo(len * Math.sin(rad), 1);
        return numeric(
          `In a right triangle, the hypotenuse is ${len} cm and one acute angle is ${angle}°. Find the side opposite that angle, to 1 decimal place.`,
          opp,
          [
            step(
              "sin θ = opposite ÷ hypotenuse, so opposite = hypotenuse × sin θ.",
              `${len} × sin ${angle}° ≈ ${formatNumber(opp, 1)}`,
            ),
          ],
          { tolerance: 0.05 },
        );
      }
      if (d === 2) {
        const opp = roundTo(len * Math.tan(rad), 1);
        return numeric(
          `In a right triangle, the side adjacent to a ${angle}° angle is ${len} m. Find the opposite side, to 1 decimal place.`,
          opp,
          [
            step(
              "tan θ = opposite ÷ adjacent, so opposite = adjacent × tan θ.",
              `${len} × tan ${angle}° ≈ ${formatNumber(opp, 1)}`,
            ),
          ],
          { tolerance: 0.05 },
        );
      }
      const adj = rng.int(3, 15);
      const opp = rng.int(3, 15);
      const theta = roundTo((Math.atan(opp / adj) * 180) / Math.PI, 1);
      return numeric(
        `A right triangle has legs ${opp} cm (opposite angle θ) and ${adj} cm (adjacent to θ). Find θ in degrees, to 1 decimal place.`,
        theta,
        [
          step("tan θ = opposite ÷ adjacent.", `tan θ = ${opp}/${adj}`),
          step("Use the inverse tangent.", `θ = tan⁻¹(${opp}/${adj}) ≈ ${formatNumber(theta, 1)}°`),
        ],
        { tolerance: 0.05 },
      );
    },
  },
  {
    id: "logarithms",
    title: "Logarithms",
    strand: "functions-and-sequences",
    grades: [10, 12],
    description: "Evaluate logarithms and solve simple exponential equations.",
    generate(rng, d) {
      const base = rng.pick([2, 3, 5, 10]);
      const k = rng.int(base === 2 ? 2 : 1, base === 2 ? 8 : base === 10 ? 6 : 4);
      if (d === 1)
        return numeric(`Evaluate log base ${base} of ${formatNumber(base ** k, 0)}.`, k, [
          step(
            `Ask: ${base} to what power gives ${formatNumber(base ** k, 0)}?`,
            `${base}^${k} = ${formatNumber(base ** k, 0)}`,
          ),
        ]);
      if (d === 2)
        return numeric(
          `Solve for x: ${base}^x = ${formatNumber(base ** k, 0)}`,
          k,
          [
            step(
              "Write both sides as powers of the same base and compare exponents.",
              `${base}^x = ${base}^${k}, so x = ${k}`,
            ),
          ],
          { variable: "x" },
        );
      const p = rng.int(2, 6);
      const q = rng.int(2, 6);
      return numeric(`Simplify: log₂(${2 ** p}) + log₂(${2 ** q})`, p + q, [
        step("log a + log b = log(ab), or evaluate each term.", `${p} + ${q} = ${p + q}`),
      ]);
    },
  },
  {
    id: "derivatives-power-rule",
    title: "Derivatives with the power rule",
    strand: "calculus",
    grades: [11, 12],
    description: "Differentiate polynomials using the power rule.",
    generate(rng, d) {
      const deg = d === 1 ? 2 : d === 2 ? 3 : 4;
      const coefs = Array.from({ length: deg + 1 }, (_, i) =>
        i === 0 ? rng.nonZero(-6, 6) : rng.int(-9, 9),
      );
      const deriv = coefs.slice(0, -1).map((c, i) => c * (deg - i));
      const f = polyText(coefs);
      const fp = polyText(deriv);
      return {
        prompt: `Find f′(x) if f(x) = ${pretty(f)}`,
        answer: fp,
        kind: "expression",
        solution: [
          step("Power rule: the derivative of axⁿ is n·a·xⁿ⁻¹, and constants have derivative 0."),
          step("Differentiate each term.", `f′(x) = ${pretty(fp)}`),
        ],
        hint: "Use ^ for powers, e.g. 6x^2 - 4x + 1.",
      };
    },
  },
  {
    id: "counting-principles",
    title: "Permutations and combinations",
    strand: "statistics-and-probability",
    grades: [10, 12],
    description:
      "Count arrangements and selections with the multiplication principle, nPr and nCr.",
    generate(rng, d) {
      if (d === 1) {
        const shirts = rng.int(2, 6);
        const trousers = rng.int(2, 5);
        return numeric(
          `You have ${shirts} shirts and ${trousers} pairs of trousers. How many different outfits of one shirt and one pair of trousers can you make?`,
          shirts * trousers,
          [
            step(
              "Multiply the number of choices for each part.",
              `${shirts} × ${trousers} = ${shirts * trousers}`,
            ),
          ],
        );
      }
      const total = rng.int(5, 10);
      const r = rng.int(2, 4);
      let perm = 1;
      for (let i = 0; i < r; i++) perm *= total - i;
      let fact = 1;
      for (let i = 2; i <= r; i++) fact *= i;
      if (d === 2)
        return numeric(
          `${total} runners are in a race. In how many different ways can the top ${r} places (1st to ${["", "", "2nd", "3rd", "4th"][r]}) be filled?`,
          perm,
          [
            step(
              "Order matters, so use permutations.",
              `${total}P${r} = ${Array.from({ length: r }, (_, i) => total - i).join(" × ")} = ${perm}`,
            ),
          ],
        );
      return numeric(
        `How many different groups of ${r} students can be chosen from ${total} students?`,
        perm / fact,
        [
          step(
            "Order does not matter, so use combinations.",
            `${total}C${r} = ${total}P${r} ÷ ${r}! = ${perm} ÷ ${fact} = ${perm / fact}`,
          ),
        ],
      );
    },
  },
  {
    id: "exponential-growth",
    title: "Exponential growth and decay",
    strand: "functions-and-sequences",
    grades: [9, 12],
    description: "Model repeated percentage change with y = a(1 ± r)ᵗ.",
    generate(rng, d) {
      const a = rng.pick([100, 200, 500, 1000, 2000]);
      const r = rng.pick([5, 10, 20, 25, 50]);
      const t = rng.int(2, d === 1 ? 3 : 5);
      const growth = d !== 2 || rng.chance(0.5);
      const factor = growth ? 1 + r / 100 : 1 - r / 100;
      const value = roundTo(a * factor ** t, 2);
      if (d === 3) {
        const opts = ["Growth", "Decay"];
        return choice(
          `Does y = ${a}(${formatNumber(factor, 2)})^t show exponential growth or decay?`,
          growth ? "Growth" : "Decay",
          opts,
          [
            step(
              growth
                ? "The growth factor is greater than 1, so the quantity grows."
                : "The factor is between 0 and 1, so the quantity decays.",
            ),
          ],
        );
      }
      return numeric(
        `A population of ${a} ${growth ? "grows" : "shrinks"} by ${r}% each year. What is it after ${t} years? (Round to 2 decimal places.)`,
        value,
        [
          step(
            `Each year multiply by ${formatNumber(factor, 2)}.`,
            `${a} × ${formatNumber(factor, 2)}^${t}`,
          ),
          step("Evaluate.", formatNumber(value, 2)),
        ],
        { tolerance: 0.01 },
      );
    },
  },
];
