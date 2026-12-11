import { formatNumber, roundTo } from "../../format.js";
import { formatDecimal, formatFraction, gcd, rat } from "../../rational.js";
import { numeric, step } from "../helpers.js";
import type { Topic } from "../types.js";

/** Builds a decimal with `places` decimal places from an integer number of hundredths etc. */
const dec = (units: number, places: number) => roundTo(units / 10 ** places, places);
const show = (x: number) => formatNumber(x, 6);

export const decimalRatioTopics: Topic[] = [
  {
    id: "decimal-place-value",
    title: "Decimal place value",
    strand: "decimals-and-percentages",
    grades: [4, 5],
    description: "Name the digit in the tenths, hundredths or thousandths place.",
    generate(rng, d) {
      const places = d === 1 ? 1 : d === 2 ? 2 : 3;
      const names = ["tenths", "hundredths", "thousandths"];
      const whole = rng.int(0, 99);
      const digits = Array.from({ length: places }, () => rng.int(1, 9));
      const text = `${whole}.${digits.join("")}`;
      const pos = rng.int(0, places - 1);
      return numeric(
        `What digit is in the ${names[pos]} place of ${text}?`,
        digits[pos] as number,
        [
          step(
            `Count places after the decimal point: tenths, hundredths, thousandths.`,
            `The ${names[pos]} digit of ${text} is ${digits[pos]}.`,
          ),
        ],
      );
    },
  },
  {
    id: "decimal-add-subtract",
    title: "Adding and subtracting decimals",
    strand: "decimals-and-percentages",
    grades: [5, 6],
    description: "Add and subtract decimals by lining up the decimal points.",
    generate(rng, d) {
      const places = d === 1 ? 1 : 2;
      let x = dec(rng.int(10, 999), places);
      let y = dec(rng.int(10, 999), d === 3 ? 1 : places);
      const subtract = d >= 2 && rng.chance(0.5);
      if (subtract && y > x) [x, y] = [y, x];
      const ans = roundTo(subtract ? x - y : x + y, 3);
      return numeric(`${show(x)} ${subtract ? "−" : "+"} ${show(y)} = ?`, ans, [
        step(
          "Line up the decimal points (add zeros to make the same number of places if it helps).",
          `${x.toFixed(2)} ${subtract ? "−" : "+"} ${y.toFixed(2)}`,
        ),
        step(
          subtract ? "Subtract as with whole numbers." : "Add as with whole numbers.",
          show(ans),
        ),
      ]);
    },
  },
  {
    id: "decimal-multiply-divide",
    title: "Multiplying and dividing decimals",
    strand: "decimals-and-percentages",
    grades: [5, 6],
    description: "Multiply and divide decimals by whole numbers, powers of ten and decimals.",
    generate(rng, d) {
      if (d === 1) {
        const x = dec(rng.int(11, 999), 2);
        const p = rng.pick([10, 100, 1000]);
        const ans = roundTo(x * p, 4);
        return numeric(`${show(x)} × ${p.toLocaleString("en-US")} = ?`, ans, [
          step(
            `Multiplying by ${p} moves each digit ${String(p).length - 1} place${p > 10 ? "s" : ""} to the left (the decimal point moves right).`,
            show(ans),
          ),
        ]);
      }
      if (d === 2) {
        const x = dec(rng.int(11, 99), 1);
        const y = rng.int(2, 9);
        const ans = roundTo(x * y, 4);
        return numeric(`${show(x)} × ${y} = ?`, ans, [
          step(
            `Multiply ${Math.round(x * 10)} × ${y} = ${Math.round(x * 10) * y}, then put back 1 decimal place.`,
            show(ans),
          ),
        ]);
      }
      const divisor = dec(rng.int(2, 9), 1);
      const q = rng.int(2, 40);
      const dividend = roundTo(divisor * q, 4);
      return numeric(`${show(dividend)} ÷ ${show(divisor)} = ?`, q, [
        step(
          "Multiply both numbers by 10 so the divisor is a whole number.",
          `${show(roundTo(dividend * 10, 4))} ÷ ${Math.round(divisor * 10)}`,
        ),
        step("Divide.", String(q)),
      ]);
    },
  },
  {
    id: "fraction-decimal-percent",
    title: "Fractions, decimals and percentages",
    strand: "decimals-and-percentages",
    grades: [6, 7],
    description: "Convert between fractions, decimals and percentages.",
    generate(rng, d) {
      const dens = [2, 4, 5, 8, 10, 20, 25, 50];
      const den = rng.pick(dens);
      const num = rng.int(1, den - 1);
      const value = rat(num, den);
      const decimal = formatDecimal(value);
      const percent = roundTo((num / den) * 100, 4);
      if (d === 1) {
        return numeric(`Write ${num}/${den} as a decimal.`, Number(decimal), [
          step(
            `Divide ${num} by ${den}, or make the denominator a power of 10.`,
            `${num}/${den} = ${decimal}`,
          ),
        ]);
      }
      if (d === 2) {
        return {
          prompt: `Write ${decimal} as a percentage.`,
          answer: `${formatNumber(percent, 4)}%`,
          accept: [formatNumber(percent, 4)],
          kind: "number",
          solution: [
            step(
              "Multiply by 100 (move the decimal point two places right).",
              `${decimal} × 100 = ${formatNumber(percent, 4)}%`,
            ),
          ],
        };
      }
      return {
        prompt: `Write ${formatNumber(percent, 4)}% as a fraction in simplest form.`,
        answer: formatFraction(value),
        kind: "fraction",
        form: "simplest",
        solution: [
          step("Write the percent over 100.", `${formatNumber(percent, 4)}/100`),
          step("Simplify.", formatFraction(value)),
        ],
      };
    },
  },
  {
    id: "percent-of-number",
    title: "Percentage of a number",
    strand: "decimals-and-percentages",
    grades: [6, 7],
    description: "Find a percentage of an amount, including discounts.",
    generate(rng, d) {
      const pct =
        d === 1
          ? rng.pick([10, 20, 25, 50, 75])
          : d === 2
            ? rng.pick([5, 15, 30, 35, 40, 60, 80])
            : rng.pick([12, 15, 18, 35, 45, 65]);
      const base = d === 3 ? rng.int(4, 40) * 10 : rng.int(2, 20) * 20;
      const part = roundTo((pct / 100) * base, 4);
      if (d === 3) {
        const sale = roundTo(base - part, 4);
        return numeric(
          `A jacket costs $${base}. It is ${pct}% off. What is the sale price in dollars?`,
          sale,
          [
            step("Find the discount.", `${pct}% of ${base} = ${show(part)}`),
            step("Subtract it from the price.", `${base} − ${show(part)} = ${show(sale)}`),
          ],
          { accept: [`$${show(sale)}`] },
        );
      }
      return numeric(`What is ${pct}% of ${base}?`, part, [
        step(
          "Change the percent to a decimal and multiply.",
          `${pct / 100} × ${base} = ${show(part)}`,
        ),
      ]);
    },
  },
  {
    id: "percent-change",
    title: "Percentage increase and decrease",
    strand: "decimals-and-percentages",
    grades: [7, 8],
    description: "Find the percentage change between two values.",
    generate(rng, d) {
      const from = rng.pick([20, 25, 40, 50, 80, 120, 200, 250]);
      const pct = rng.pick(d === 1 ? [10, 20, 25, 50] : [5, 15, 30, 35, 40, 60, 75]);
      const up = d === 1 || rng.chance(0.5);
      const to = roundTo(from * (1 + (up ? pct : -pct) / 100), 4);
      return {
        prompt: `A value changes from ${from} to ${show(to)}. What is the percentage ${up ? "increase" : "decrease"}?`,
        answer: `${pct}%`,
        accept: [String(pct)],
        kind: "number",
        solution: [
          step("Find the change.", `${show(to)} − ${from} = ${show(roundTo(to - from, 4))}`),
          step(
            "Divide by the original value and multiply by 100.",
            `${show(Math.abs(roundTo(to - from, 4)))} ÷ ${from} × 100 = ${pct}%`,
          ),
        ],
      };
    },
  },
  {
    id: "ratios",
    title: "Simplifying ratios",
    strand: "ratio-and-proportion",
    grades: [6, 7],
    description: "Write ratios in simplest form and share amounts in a ratio.",
    generate(rng, d) {
      let p = rng.int(1, 9);
      let q = rng.int(1, 9);
      while (gcd(p, q) !== 1 || p === q) {
        p = rng.int(1, 9);
        q = rng.int(1, 9);
      }
      if (d === 3) {
        const total = (p + q) * rng.int(2, 12);
        const share = (total / (p + q)) * p;
        return numeric(
          `Share ${total} in the ratio ${p}:${q}. How much is the first share?`,
          share,
          [
            step(`There are ${p} + ${q} = ${p + q} parts.`),
            step(
              "Find one part, then multiply.",
              `${total} ÷ ${p + q} = ${total / (p + q)},  × ${p} = ${share}`,
            ),
          ],
        );
      }
      const k = rng.int(2, d === 1 ? 6 : 15);
      return {
        prompt: `Write the ratio ${p * k}:${q * k} in simplest form.`,
        answer: `${p}:${q}`,
        accept: [`${p} : ${q}`, `${p} to ${q}`],
        kind: "text",
        solution: [
          step(
            `Divide both parts by their greatest common factor, ${k}.`,
            `${p * k} ÷ ${k} = ${p},  ${q * k} ÷ ${k} = ${q}`,
          ),
        ],
      };
    },
  },
  {
    id: "unit-rate",
    title: "Unit rates",
    strand: "ratio-and-proportion",
    grades: [6, 7],
    description: "Find the rate for one unit (speed, price per item).",
    generate(rng, d) {
      const scenarios = [
        { what: "A car travels {a} km in {b} hours.", ask: "How many km does it travel per hour?" },
        {
          what: "{b} notebooks cost {a} dollars.",
          ask: "What is the cost of one notebook in dollars?",
        },
        {
          what: "A printer prints {a} pages in {b} minutes.",
          ask: "How many pages does it print per minute?",
        },
        {
          what: "A cyclist rides {a} miles in {b} hours.",
          ask: "What is the speed in miles per hour?",
        },
      ] as const;
      const s = rng.pick(scenarios);
      const units = rng.int(2, d === 1 ? 5 : 12);
      const rate = d === 3 ? roundTo(rng.int(15, 95) / 2, 1) : rng.int(3, 60);
      const amount = roundTo(rate * units, 2);
      return numeric(
        `${s.what.replace("{a}", show(amount)).replace("{b}", String(units))} ${s.ask}`,
        rate,
        [
          step(
            "Divide the amount by the number of units.",
            `${show(amount)} ÷ ${units} = ${show(rate)}`,
          ),
        ],
      );
    },
  },
  {
    id: "proportions",
    title: "Solving proportions",
    strand: "ratio-and-proportion",
    grades: [7, 8],
    description: "Solve a/b = c/x with cross-multiplication and scale-factor reasoning.",
    generate(rng, d) {
      const p = rng.int(1, 9);
      const q = rng.int(p + 1, 12);
      const k = rng.int(2, d === 1 ? 5 : 12);
      if (d === 3) {
        return numeric(
          `A recipe uses ${p} cups of flour for ${q} muffins. How many cups are needed for ${q * k} muffins?`,
          p * k,
          [
            step("Set up a proportion.", `${p}/${q} = x/${q * k}`),
            step("Cross-multiply and solve.", `x = ${p} × ${q * k} ÷ ${q} = ${p * k}`),
          ],
        );
      }
      const missingTop = rng.chance(0.5);
      return missingTop
        ? numeric(`Solve for x:  ${p}/${q} = x/${q * k}`, p * k, [
            step(`The denominator is multiplied by ${k}.`),
            step("So multiply the numerator by the same factor.", `x = ${p} × ${k} = ${p * k}`),
          ])
        : numeric(`Solve for x:  ${p}/${q} = ${p * k}/x`, q * k, [
            step("Cross-multiply.", `${p}x = ${q} × ${p * k}`),
            step("Divide.", `x = ${q * p * k} ÷ ${p} = ${q * k}`),
          ]);
    },
  },
  {
    id: "simple-interest",
    title: "Simple interest",
    strand: "ratio-and-proportion",
    grades: [7, 8],
    description: "Use I = P × r × t to find simple interest.",
    generate(rng, d) {
      const principal = rng.int(2, 50) * 100;
      const rate = rng.pick(d === 1 ? [2, 4, 5, 10] : [1.5, 2.5, 3, 3.5, 4.5, 6]);
      const years = rng.int(1, d === 3 ? 10 : 5);
      const interest = roundTo((principal * rate * years) / 100, 2);
      if (d === 3) {
        const total = roundTo(principal + interest, 2);
        return numeric(
          `$${principal} is invested at ${rate}% simple interest per year for ${years} years. What is the total amount at the end, in dollars?`,
          total,
          [
            step(
              "Interest = P × r × t.",
              `${principal} × ${rate / 100} × ${years} = ${show(interest)}`,
            ),
            step("Add it to the principal.", `${principal} + ${show(interest)} = ${show(total)}`),
          ],
        );
      }
      return numeric(
        `Find the simple interest on $${principal} at ${rate}% per year for ${years} year${years > 1 ? "s" : ""}, in dollars.`,
        interest,
        [
          step(
            "Interest = P × r × t (r as a decimal).",
            `${principal} × ${rate / 100} × ${years} = ${show(interest)}`,
          ),
        ],
      );
    },
  },
];
