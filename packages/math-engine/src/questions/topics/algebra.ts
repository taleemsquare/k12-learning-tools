import { formatFraction, rat } from "../../rational.js";
import { choice, n, numeric, pn, step } from "../helpers.js";
import type { Topic } from "../types.js";

/** "3x + 5", "x − 4", "−2x + 1" for prompts. */
function lin(coef: number, constant: number, v = "x"): string {
  const c = coef === 1 ? v : coef === -1 ? `−${v}` : `${n(coef)}${v}`;
  if (constant === 0) return c;
  return `${c} ${constant < 0 ? "−" : "+"} ${Math.abs(constant)}`;
}

/** "x^2 + 5x + 6" style answer text (ASCII). */
function quadText(b: number, c: number): string {
  let s = "x^2";
  if (b !== 0) s += ` ${b < 0 ? "-" : "+"} ${Math.abs(b) === 1 ? "" : Math.abs(b)}x`;
  if (c !== 0) s += ` ${c < 0 ? "-" : "+"} ${Math.abs(c)}`;
  return s;
}
const quadPrompt = (b: number, c: number) =>
  quadText(b, c).replace("x^2", "x²").replace(/ - /g, " − ");

const factorText = (r: number) => (r === 0 ? "x" : `(x ${r < 0 ? "+" : "-"} ${Math.abs(r)})`);

export const algebraTopics: Topic[] = [
  {
    id: "evaluate-expressions",
    title: "Evaluating expressions",
    strand: "algebra",
    grades: [6, 7],
    description: "Substitute values into algebraic expressions.",
    generate(rng, d) {
      const x = d === 3 ? rng.nonZero(-6, 6) : rng.int(1, 10);
      const coef = rng.int(2, 9);
      const k = rng.int(1, 20);
      if (d === 3) {
        const p = rng.int(1, 3);
        const ans = p * x * x - coef * x + k;
        return numeric(
          `Find the value of ${p === 1 ? "" : p}x² − ${coef}x + ${k} when x = ${n(x)}.`,
          ans,
          [
            step(
              "Substitute and follow the order of operations.",
              `${p === 1 ? "" : `${p} × `}(${n(x)})² − ${coef} × (${n(x)}) + ${k}`,
            ),
            step("Evaluate.", `${n(p * x * x)} − ${n(coef * x)} + ${k} = ${n(ans)}`),
          ],
        );
      }
      const ans = coef * x + (d === 2 ? -k : k);
      return numeric(`Find the value of ${lin(coef, d === 2 ? -k : k)} when x = ${x}.`, ans, [
        step("Replace x with its value.", `${coef} × ${x} ${d === 2 ? "−" : "+"} ${k}`),
        step(
          "Multiply first, then add or subtract.",
          `${coef * x} ${d === 2 ? "−" : "+"} ${k} = ${ans}`,
        ),
      ]);
    },
  },
  {
    id: "one-step-equations",
    title: "One-step equations",
    strand: "algebra",
    grades: [6, 7],
    description: "Solve x + a = b, ax = b and x ÷ a = b.",
    generate(rng, d) {
      const x = d === 3 ? rng.nonZero(-15, 15) : rng.int(1, 20);
      const k = rng.int(2, 12);
      const kind = d === 1 ? rng.int(0, 1) : rng.int(0, 2);
      if (kind === 0) {
        const b = x + k;
        return numeric(
          `Solve: x + ${k} = ${n(b)}`,
          x,
          [step(`Subtract ${k} from both sides.`, `x = ${n(b)} − ${k} = ${n(x)}`)],
          { variable: "x" },
        );
      }
      if (kind === 1) {
        return numeric(
          `Solve: ${k}x = ${n(k * x)}`,
          x,
          [step(`Divide both sides by ${k}.`, `x = ${n(k * x)} ÷ ${k} = ${n(x)}`)],
          { variable: "x" },
        );
      }
      return numeric(
        `Solve: x ÷ ${k} = ${n(x)}`,
        x * k,
        [step(`Multiply both sides by ${k}.`, `x = ${n(x)} × ${k} = ${n(x * k)}`)],
        { variable: "x" },
      );
    },
  },
  {
    id: "two-step-equations",
    title: "Two-step equations",
    strand: "algebra",
    grades: [7, 8],
    description: "Solve equations such as 3x + 5 = 20.",
    generate(rng, d) {
      const x = d === 1 ? rng.int(1, 12) : rng.nonZero(-12, 12);
      const a =
        d === 3
          ? rng.pick([-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9])
          : rng.int(2, 9);
      const b = rng.nonZero(-20, 20);
      const c = a * x + b;
      return numeric(
        `Solve: ${lin(a, b)} = ${n(c)}`,
        x,
        [
          step(
            `${b > 0 ? "Subtract" : "Add"} ${Math.abs(b)} ${b > 0 ? "from" : "to"} both sides.`,
            `${lin(a, 0)} = ${n(c - b)}`,
          ),
          step(`Divide both sides by ${n(a)}.`, `x = ${n(c - b)} ÷ ${n(a)} = ${n(x)}`),
          step("Check.", `${n(a)} × ${pn(x)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${n(c)}`),
        ],
        { variable: "x" },
      );
    },
  },
  {
    id: "multi-step-equations",
    title: "Multi-step equations",
    strand: "algebra",
    grades: [8, 9],
    description: "Solve equations with brackets and variables on both sides.",
    generate(rng, d) {
      const x = rng.nonZero(-10, 10);
      if (d === 1) {
        const a = rng.int(2, 6);
        const b = rng.nonZero(-9, 9);
        const c = a * (x + b);
        return numeric(
          `Solve: ${a}(x ${b < 0 ? "−" : "+"} ${Math.abs(b)}) = ${n(c)}`,
          x,
          [
            step(
              `Divide both sides by ${a}.`,
              `x ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${n(c / a)}`,
            ),
            step(`${b > 0 ? "Subtract" : "Add"} ${Math.abs(b)}.`, `x = ${n(x)}`),
          ],
          { variable: "x" },
        );
      }
      let a = rng.int(2, 9);
      let c = rng.int(1, 8);
      while (c === a) c = rng.int(1, 8);
      if (d === 3 && rng.chance(0.5)) [a, c] = [-a, c];
      const b = rng.nonZero(-15, 15);
      const dd = (a - c) * x + b;
      return numeric(
        `Solve: ${lin(a, b)} = ${lin(c, dd)}`,
        x,
        [
          step(`Subtract ${c}x from both sides.`, `${lin(a - c, b)} = ${n(dd)}`),
          step(
            `${b > 0 ? "Subtract" : "Add"} ${Math.abs(b)} on both sides.`,
            `${lin(a - c, 0)} = ${n(dd - b)}`,
          ),
          step(`Divide by ${n(a - c)}.`, `x = ${n(x)}`),
        ],
        { variable: "x" },
      );
    },
  },
  {
    id: "inequalities",
    title: "Solving inequalities",
    strand: "algebra",
    grades: [7, 9],
    description: "Solve linear inequalities, flipping the sign when dividing by a negative.",
    generate(rng, d) {
      const x = rng.int(-8, 12);
      const a = d === 3 ? -rng.int(2, 6) : d === 1 ? 1 : rng.int(2, 6);
      const b = rng.nonZero(-10, 10);
      const ops = ["<", ">", "≤", "≥"] as const;
      const opSym = rng.pick(ops);
      const c = a * x + b;
      const flip: Record<string, string> = { "<": ">", ">": "<", "≤": "≥", "≥": "≤" };
      const finalOp = a < 0 ? (flip[opSym] as string) : opSym;
      const ascii = finalOp.replace("≤", "<=").replace("≥", ">=");
      return {
        prompt: `Solve: ${lin(a, b)} ${opSym} ${n(c)}`,
        answer: `x ${ascii} ${x}`,
        kind: "inequality",
        variable: "x",
        solution: [
          step(
            `${b > 0 ? "Subtract" : "Add"} ${Math.abs(b)} on both sides.`,
            `${lin(a, 0)} ${opSym} ${n(c - b)}`,
          ),
          ...(a !== 1
            ? [
                step(
                  a < 0
                    ? `Divide by ${n(a)}. Dividing by a negative number reverses the inequality sign.`
                    : `Divide by ${a}.`,
                  `x ${finalOp} ${n(x)}`,
                ),
              ]
            : []),
        ],
        hint: "Type the answer like x < 4 or x >= -2.",
      };
    },
  },
  {
    id: "linear-functions",
    title: "Linear functions",
    strand: "functions-and-sequences",
    grades: [8, 9],
    description: "Evaluate f(x) = mx + b and find the input that gives an output.",
    generate(rng, d) {
      const m = rng.nonZero(-6, 6);
      const b = rng.int(-10, 10);
      const x = rng.int(-5, 8);
      const y = m * x + b;
      if (d === 1)
        return numeric(`f(x) = ${lin(m, b)}. Find f(${n(x)}).`, y, [
          step(
            "Substitute the input.",
            `f(${n(x)}) = ${n(m)} × ${pn(x)} ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${n(y)}`,
          ),
        ]);
      if (d === 2)
        return numeric(
          `f(x) = ${lin(m, b)}. For which x is f(x) = ${n(y)}?`,
          x,
          [
            step("Set the function equal to the output and solve.", `${lin(m, b)} = ${n(y)}`),
            step("Solve for x.", `x = ${n(x)}`),
          ],
          { variable: "x" },
        );
      const x2 = x + rng.int(1, 5);
      const y2 = m * x2 + b;
      return numeric(
        `A line passes through (${n(x)}, ${n(y)}) and (${n(x2)}, ${n(y2)}). What is its y-intercept?`,
        b,
        [
          step("Find the slope.", `m = (${n(y2)} − ${pn(y)}) / (${n(x2)} − ${pn(x)}) = ${n(m)}`),
          step(
            "Substitute a point into y = mx + b.",
            `${n(y)} = ${n(m)} × ${pn(x)} + b, so b = ${n(b)}`,
          ),
        ],
      );
    },
  },
  {
    id: "slope",
    title: "Slope of a line",
    strand: "functions-and-sequences",
    grades: [8, 9],
    description: "Find the slope between two points as a fraction in simplest form.",
    generate(rng, d) {
      const x1 = rng.int(-6, 6);
      const y1 = rng.int(-6, 6);
      let dx = d === 1 ? 1 : rng.nonZero(-6, 6);
      const dy = rng.int(-8, 8);
      if (d === 1) dx = rng.int(1, 4) === 1 ? 1 : rng.pick([1, 2]);
      const x2 = x1 + dx;
      const y2 = y1 + dy;
      const m = rat(dy, dx);
      return {
        prompt: `What is the slope of the line through (${n(x1)}, ${n(y1)}) and (${n(x2)}, ${n(y2)})?`,
        answer: formatFraction(m),
        kind: "fraction",
        form: "simplest",
        solution: [
          step(
            "Slope = change in y ÷ change in x.",
            `(${n(y2)} − ${pn(y1)}) / (${n(x2)} − ${pn(x1)}) = ${n(dy)}/${n(dx)}`,
          ),
          step("Simplify.", formatFraction(m)),
        ],
      };
    },
  },
  {
    id: "systems-of-equations",
    title: "Systems of linear equations",
    strand: "algebra",
    grades: [8, 10],
    description: "Solve two linear equations in two unknowns by substitution or elimination.",
    generate(rng, d) {
      const x = rng.int(-6, 8);
      const y = rng.int(-6, 8);
      let a1 = 1;
      let b1 = 1;
      let a2 = 1;
      let b2 = -1;
      if (d >= 2) {
        do {
          a1 = rng.nonZero(-5, 5);
          b1 = rng.nonZero(-5, 5);
          a2 = rng.nonZero(-5, 5);
          b2 = rng.nonZero(-5, 5);
        } while (a1 * b2 - a2 * b1 === 0 || (d === 2 && Math.abs(b1) !== 1));
      }
      const c1 = a1 * x + b1 * y;
      const c2 = a2 * x + b2 * y;
      const eq = (p: number, q: number, r: number) =>
        `${lin(p, 0)} ${q < 0 ? "−" : "+"} ${Math.abs(q) === 1 ? "" : Math.abs(q)}y = ${n(r)}`;
      return {
        prompt: `Solve the system:  ${eq(a1, b1, c1)}  and  ${eq(a2, b2, c2)}`,
        answer: `x = ${x}, y = ${y}`,
        kind: "pair",
        solution: [
          step(
            "Eliminate one variable by adding or subtracting multiples of the equations (or substitute).",
          ),
          step(
            "Solve for the remaining variable, then substitute back.",
            `x = ${n(x)}, y = ${n(y)}`,
          ),
          step("Check in both equations.", `${eq(a1, b1, c1)} ✓  ${eq(a2, b2, c2)} ✓`),
        ],
        hint: "Type the answer like x = 2, y = -1.",
      };
    },
  },
  {
    id: "expand-binomials",
    title: "Expanding brackets",
    strand: "algebra",
    grades: [9, 10],
    description: "Multiply out a(x + b) and (x + p)(x + q).",
    generate(rng, d) {
      if (d === 1) {
        const a = rng.int(2, 9);
        const b = rng.nonZero(-9, 9);
        return {
          prompt: `Expand: ${a}(x ${b < 0 ? "−" : "+"} ${Math.abs(b)})`,
          answer: `${a}x ${b < 0 ? "-" : "+"} ${Math.abs(a * b)}`,
          kind: "expression",
          solution: [
            step(
              "Multiply each term inside the bracket by the number outside.",
              `${a} × x + ${a} × ${pn(b)} = ${a}x ${b < 0 ? "−" : "+"} ${Math.abs(a * b)}`,
            ),
          ],
        };
      }
      const p = rng.nonZero(-9, 9);
      const q = d === 3 ? -p : rng.nonZero(-9, 9);
      const b = p + q;
      const c = p * q;
      const fp = (k: number) => `(x ${k < 0 ? "−" : "+"} ${Math.abs(k)})`;
      return {
        prompt: `Expand: ${fp(p)}${fp(q)}`,
        answer: quadText(b, c),
        kind: "expression",
        solution: [
          step(
            "Multiply each term in the first bracket by each term in the second (FOIL).",
            `x² ${q < 0 ? "−" : "+"} ${Math.abs(q)}x ${p < 0 ? "−" : "+"} ${Math.abs(p)}x ${c < 0 ? "−" : "+"} ${Math.abs(c)}`,
          ),
          step("Collect like terms.", quadPrompt(b, c)),
        ],
        hint: "Use ^ for powers, e.g. x^2 + 5x + 6.",
      };
    },
  },
  {
    id: "factor-quadratics",
    title: "Factoring quadratics",
    strand: "algebra",
    grades: [9, 10],
    description: "Factor x² + bx + c into two binomials.",
    generate(rng, d) {
      const r1 = rng.nonZero(-9, 9);
      const r2 = d === 1 ? rng.int(1, 9) * Math.sign(r1) : rng.nonZero(-9, 9);
      const b = -(r1 + r2);
      const c = r1 * r2;
      return {
        prompt: `Factor completely: ${quadPrompt(b, c)}`,
        answer: `${factorText(r1)}${factorText(r2)}`,
        kind: "expression",
        form: "factored",
        solution: [
          step(
            `Find two numbers that multiply to ${n(c)} and add to ${n(b)}.`,
            `${n(-r1)} × ${pn(-r2)} = ${n(c)},  ${n(-r1)} + ${pn(-r2)} = ${n(b)}`,
          ),
          step("Write the factors.", `${factorText(r1)}${factorText(r2)}`.replace(/-/g, "−")),
        ],
        hint: "Write it like (x + 2)(x - 3).",
      };
    },
  },
  {
    id: "quadratic-equations",
    title: "Solving quadratic equations",
    strand: "algebra",
    grades: [9, 11],
    description: "Solve quadratics with integer roots by factoring, and count real solutions.",
    generate(rng, d) {
      if (d === 3) {
        const b = rng.int(-10, 10);
        const c = rng.int(-15, 15);
        const disc = b * b - 4 * c;
        const count = disc > 0 ? "2" : disc === 0 ? "1" : "0";
        return choice(
          `How many real solutions does ${quadPrompt(b, c)} = 0 have?`,
          count,
          ["0", "1", "2"],
          [
            step(
              "Use the discriminant b² − 4ac.",
              `${b < 0 ? `(${n(b)})` : n(b)}² − 4 × 1 × ${c < 0 ? `(${n(c)})` : n(c)} = ${n(disc)}`,
            ),
            step(
              disc > 0
                ? "Positive discriminant: two real solutions."
                : disc === 0
                  ? "Zero discriminant: one repeated solution."
                  : "Negative discriminant: no real solutions.",
            ),
          ],
        );
      }
      const r1 = rng.int(-9, 9);
      let r2 = rng.int(-9, 9);
      if (d === 1) r2 = 0;
      const b = -(r1 + r2);
      const c = r1 * r2;
      const roots = [...new Set([r1, r2])].sort((p, q) => p - q);
      return {
        prompt: `Solve: ${quadPrompt(b, c)} = 0`,
        answer: roots.map((r) => `x = ${r}`).join(" or "),
        kind: "set",
        solution: [
          step(
            "Factor the left side.",
            `${factorText(r1)}${factorText(r2)} = 0`.replace(/-/g, "−"),
          ),
          step("Set each factor equal to zero.", roots.map((r) => `x = ${n(r)}`).join(" or ")),
        ],
        hint: "List the solutions, e.g. x = -3 or x = 2.",
      };
    },
  },
  {
    id: "sequences",
    title: "Arithmetic and geometric sequences",
    strand: "functions-and-sequences",
    grades: [8, 11],
    description: "Find the nth term of arithmetic and geometric sequences.",
    generate(rng, d) {
      if (d <= 2) {
        const a1 = rng.int(-10, 20);
        const diff = rng.nonZero(-7, 9);
        const k = d === 1 ? rng.int(5, 8) : rng.int(15, 60);
        const terms = [0, 1, 2, 3].map((i) => a1 + i * diff);
        const ans = a1 + (k - 1) * diff;
        return numeric(
          `What is term number ${k} of the sequence ${terms.map(n).join(", ")}, …?`,
          ans,
          [
            step(`The common difference is ${n(diff)}.`),
            step("Use aₙ = a₁ + (n − 1)d.", `${n(a1)} + (${k} − 1) × ${pn(diff)} = ${n(ans)}`),
          ],
        );
      }
      const a1 = rng.int(1, 5);
      const r = rng.pick([2, 3, -2]);
      const k = rng.int(5, 8);
      const terms = [0, 1, 2, 3].map((i) => a1 * r ** i);
      const ans = a1 * r ** (k - 1);
      return numeric(
        `What is term number ${k} of the geometric sequence ${terms.map(n).join(", ")}, …?`,
        ans,
        [
          step(`The common ratio is ${n(r)}.`),
          step("Use aₙ = a₁ × r^(n − 1).", `${a1} × (${n(r)})^${k - 1} = ${n(ans)}`),
        ],
      );
    },
  },
];
