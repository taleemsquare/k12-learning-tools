# @taleemsquare/math-engine

Exact fractions, 31 step-by-step calculators and a deterministic K-12 question generator with answer checking.
Zero dependencies. Runs in Node.js and the browser with no network access.

```bash
npm install @taleemsquare/math-engine
```

## Generate and check questions

```ts
import { checkAnswer, generateQuestion, generateQuestionSet } from "@taleemsquare/math-engine";

const q = generateQuestion("two-step-equations", { seed: 42, difficulty: 2 });
q.prompt; // "Solve: 4x + 1 = 13"
q.answer; // "3"
q.solution; // [{ text: "Subtract 1 from both sides.", math: "4x = 12" }, ...]

checkAnswer(q, "x = 3"); // { correct: true, feedback: "Correct!" }

// 20 questions over two topics, easy to hard, the same every time for this seed
const set = generateQuestionSet({
  topics: ["ratios", "unit-rate"],
  count: 20,
  seed: "week-12",
  difficulty: "mixed",
});
```

Answers are checked by value: `0.75`, `3/4` and `75%` match where they should, `4 > x` matches `x < 4`,
`16:15` matches `4:15 PM`, and algebraic expressions are compared at several points. When a value is right but the
form is not (for example `6/8` when simplest form is asked for), the result has `almost: true` and a hint.

## Calculators with steps

```ts
import {
  fractionCalculator,
  solveLinear,
  describeData,
  convertUnits,
} from "@taleemsquare/math-engine";

fractionCalculator("1 1/2", "÷", "3/4").result; // "2"
solveLinear(2, -3, 1, 4).result; // "x = 7"  (2x − 3 = x + 4)
describeData([4, 8, 6, 5, 3, 8]).value.median; // 5.5
convertUnits(5, "mi", "km").result; // "8.04672 km"
```

Every calculator returns `{ result, value, steps }` and throws `CalculatorInputError` with a plain message on bad input.

## Topics

<!-- TOPICS:START -->
| ID | Topic | US grades | Strand |
| --- | --- | --- | --- |
| `count-on` | Counting on and back | K–1 | counting-and-place-value |
| `add-within-10` | Adding within 10 | K–1 | addition-and-subtraction |
| `compare-numbers` | Comparing numbers | K–2 | counting-and-place-value |
| `add-within-20` | Adding within 20 | 1–2 | addition-and-subtraction |
| `subtract-within-20` | Subtracting within 20 | 1–2 | addition-and-subtraction |
| `shapes-properties` | Properties of 2D shapes | 1–3 | geometry |
| `place-value` | Place value | 1–4 | counting-and-place-value |
| `number-patterns` | Number patterns | 1–4 | functions-and-sequences |
| `add-two-digit` | Adding two-digit numbers | 2–3 | addition-and-subtraction |
| `subtract-two-digit` | Subtracting two-digit numbers | 2–3 | addition-and-subtraction |
| `elapsed-time` | Telling time and elapsed time | 2–4 | measurement |
| `money` | Money and change | 2–4 | measurement |
| `add-subtract-three-digit` | Adding and subtracting within 1,000 | 3–4 | addition-and-subtraction |
| `rounding` | Rounding whole numbers | 3–4 | counting-and-place-value |
| `multiplication-facts` | Multiplication facts | 3–4 | multiplication-and-division |
| `division-facts` | Division facts | 3–4 | multiplication-and-division |
| `equivalent-fractions` | Equivalent fractions | 3–4 | fractions |
| `perimeter` | Perimeter | 3–4 | geometry |
| `fraction-of-amount` | Fractions of an amount | 3–5 | fractions |
| `compare-fractions` | Comparing fractions | 3–5 | fractions |
| `area-rectangles` | Area of rectangles and composite shapes | 3–5 | geometry |
| `add-subtract-like-fractions` | Adding and subtracting fractions with like denominators | 4 | fractions |
| `multiply-multi-digit` | Multi-digit multiplication | 4–5 | multiplication-and-division |
| `mixed-improper` | Mixed numbers and improper fractions | 4–5 | fractions |
| `decimal-place-value` | Decimal place value | 4–5 | decimals-and-percentages |
| `long-division` | Long division | 4–6 | multiplication-and-division |
| `factors-multiples` | Factors and multiples | 4–6 | number-theory |
| `prime-numbers` | Prime and composite numbers | 4–6 | number-theory |
| `simplify-fractions` | Simplifying fractions | 4–6 | fractions |
| `unit-conversion` | Converting units of measure | 4–6 | measurement |
| `angles` | Angles | 4–8 | geometry |
| `add-unlike-fractions` | Adding fractions with unlike denominators | 5–6 | fractions |
| `subtract-unlike-fractions` | Subtracting fractions with unlike denominators | 5–6 | fractions |
| `multiply-fractions` | Multiplying fractions | 5–6 | fractions |
| `decimal-add-subtract` | Adding and subtracting decimals | 5–6 | decimals-and-percentages |
| `decimal-multiply-divide` | Multiplying and dividing decimals | 5–6 | decimals-and-percentages |
| `order-of-operations` | Order of operations | 5–7 | algebra |
| `divide-fractions` | Dividing fractions | 5–7 | fractions |
| `volume` | Volume of prisms and cylinders | 5–8 | geometry |
| `integers` | Operations with negative numbers | 6–7 | number-theory |
| `fraction-decimal-percent` | Fractions, decimals and percentages | 6–7 | decimals-and-percentages |
| `percent-of-number` | Percentage of a number | 6–7 | decimals-and-percentages |
| `ratios` | Simplifying ratios | 6–7 | ratio-and-proportion |
| `unit-rate` | Unit rates | 6–7 | ratio-and-proportion |
| `area-triangles-parallelograms` | Area of triangles, parallelograms and trapezoids | 6–7 | geometry |
| `mean-median-mode-range` | Mean, median, mode and range | 6–7 | statistics-and-probability |
| `evaluate-expressions` | Evaluating expressions | 6–7 | algebra |
| `one-step-equations` | One-step equations | 6–7 | algebra |
| `exponents` | Exponents and powers | 6–8 | number-theory |
| `square-roots` | Square and cube roots | 7–8 | number-theory |
| `percent-change` | Percentage increase and decrease | 7–8 | decimals-and-percentages |
| `proportions` | Solving proportions | 7–8 | ratio-and-proportion |
| `simple-interest` | Simple interest | 7–8 | ratio-and-proportion |
| `circles` | Circumference and area of circles | 7–8 | geometry |
| `probability` | Probability | 7–8 | statistics-and-probability |
| `two-step-equations` | Two-step equations | 7–8 | algebra |
| `inequalities` | Solving inequalities | 7–9 | algebra |
| `scientific-notation` | Scientific notation | 8–9 | number-theory |
| `pythagorean-theorem` | Pythagorean theorem | 8–9 | geometry |
| `multi-step-equations` | Multi-step equations | 8–9 | algebra |
| `linear-functions` | Linear functions | 8–9 | functions-and-sequences |
| `slope` | Slope of a line | 8–9 | functions-and-sequences |
| `distance-midpoint` | Distance and midpoint | 8–10 | geometry |
| `systems-of-equations` | Systems of linear equations | 8–10 | algebra |
| `sequences` | Arithmetic and geometric sequences | 8–11 | functions-and-sequences |
| `expand-binomials` | Expanding brackets | 9–10 | algebra |
| `factor-quadratics` | Factoring quadratics | 9–10 | algebra |
| `quadratic-equations` | Solving quadratic equations | 9–11 | algebra |
| `right-triangle-trig` | Right-triangle trigonometry | 9–11 | trigonometry |
| `exponential-growth` | Exponential growth and decay | 9–12 | functions-and-sequences |
| `logarithms` | Logarithms | 10–12 | functions-and-sequences |
| `counting-principles` | Permutations and combinations | 10–12 | statistics-and-probability |
| `derivatives-power-rule` | Derivatives with the power rule | 11–12 | calculus |
<!-- TOPICS:END -->

US grades are typical placements (K = 0). For other school systems see `@taleemsquare/curriculum`.

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
