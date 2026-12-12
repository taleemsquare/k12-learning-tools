import { formatInt } from "../../format.js";
import { gcd, lcm } from "../../rational.js";
import { choice, compareSymbol, n, numeric, step } from "../helpers.js";
import type { Topic } from "../types.js";

const PLACE_NAMES = ["ones", "tens", "hundreds", "thousands", "ten thousands", "hundred thousands"];

export const wholeNumberTopics: Topic[] = [
  {
    id: "count-on",
    title: "Counting on and back",
    strand: "counting-and-place-value",
    grades: [0, 1],
    description: "Say the number that comes just after or just before, and count on in ones.",
    generate(rng, d) {
      if (d === 1) {
        const x = rng.int(1, 19);
        return numeric(`What number comes just after ${x}?`, x + 1, [
          step(`Count on one from ${x}.`, `${x}, ${x + 1}`),
        ]);
      }
      if (d === 2) {
        const x = rng.int(2, 30);
        return numeric(`What number comes just before ${x}?`, x - 1, [
          step(`Count back one from ${x}.`, `${x}, ${x - 1}`),
        ]);
      }
      const x = rng.int(10, 90);
      const k = rng.int(2, 5);
      const seq = Array.from({ length: k }, (_, i) => x + i + 1);
      return numeric(`Start at ${x} and count on ${k}. Where do you stop?`, x + k, [
        step(`Count on ${k} from ${x}.`, seq.join(", ")),
      ]);
    },
  },
  {
    id: "compare-numbers",
    title: "Comparing numbers",
    strand: "counting-and-place-value",
    grades: [0, 2],
    description: "Compare two whole numbers using <, > or =.",
    generate(rng, d) {
      const max = d === 1 ? 10 : d === 2 ? 100 : 1000;
      const x = rng.int(0, max);
      let y = rng.chance(0.15) ? x : rng.int(0, max);
      if (d >= 2 && x >= 10 && rng.chance(0.4)) {
        // Same digits swapped (e.g. 47 and 74) to test place value.
        const swapped = Number(String(x).split("").reverse().join(""));
        if (swapped <= max) y = swapped;
      }
      const sym = compareSymbol(x, y);
      return choice(
        `Which sign makes this true?  ${x} __ ${y}`,
        sym,
        ["<", ">", "="],
        [
          step(
            x === y
              ? "Both numbers are the same."
              : `Compare the digits from the left. ${Math.max(x, y)} is greater than ${Math.min(x, y)}.`,
            `${x} ${sym} ${y}`,
          ),
        ],
        { hint: "The open side of < or > faces the bigger number." },
      );
    },
  },
  {
    id: "add-within-10",
    title: "Adding within 10",
    strand: "addition-and-subtraction",
    grades: [0, 1],
    description: "Add two numbers with a total of 10 or less, including missing addends.",
    generate(rng, d) {
      if (d === 3) {
        const total = rng.int(4, 10);
        const x = rng.int(0, total);
        return numeric(`${x} + __ = ${total}`, total - x, [
          step(`Count on from ${x} to ${total}.`, `${total} − ${x} = ${total - x}`),
        ]);
      }
      const total = rng.int(d === 1 ? 2 : 6, d === 1 ? 5 : 10);
      const x = rng.int(0, total);
      return numeric(`${x} + ${total - x} = ?`, total, [
        step(`Start at ${x} and count on ${total - x}.`, `${x} + ${total - x} = ${total}`),
      ]);
    },
  },
  {
    id: "add-within-20",
    title: "Adding within 20",
    strand: "addition-and-subtraction",
    grades: [1, 2],
    description: "Addition facts to 20, using make-ten and missing addends.",
    generate(rng, d) {
      if (d === 1) {
        const x = rng.int(10, 15);
        const y = rng.int(1, 19 - x);
        return numeric(`${x} + ${y} = ?`, x + y, [
          step("Add the ones; the ten stays the same.", `${x} + ${y} = ${x + y}`),
        ]);
      }
      if (d === 2) {
        const x = rng.int(5, 9);
        const y = rng.int(11 - x, 9);
        const toTen = 10 - x;
        return numeric(`${x} + ${y} = ?`, x + y, [
          step(`Make a ten: split ${y} into ${toTen} and ${y - toTen}.`, `${x} + ${toTen} = 10`),
          step("Add what is left.", `10 + ${y - toTen} = ${x + y}`),
        ]);
      }
      const total = rng.int(11, 18);
      const x = rng.int(total - 9, 9);
      return numeric(`__ + ${x} = ${total}`, total - x, [
        step(
          "Think: what plus the known number makes the total?",
          `${total} − ${x} = ${total - x}`,
        ),
      ]);
    },
  },
  {
    id: "subtract-within-20",
    title: "Subtracting within 20",
    strand: "addition-and-subtraction",
    grades: [1, 2],
    description: "Subtraction facts to 20, counting back and using known facts.",
    generate(rng, d) {
      if (d === 1) {
        const x = rng.int(3, 10);
        const y = rng.int(0, x);
        return numeric(`${x} − ${y} = ?`, x - y, [
          step(`Count back ${y} from ${x}.`, `${x} − ${y} = ${x - y}`),
        ]);
      }
      if (d === 2) {
        const x = rng.int(11, 18);
        const y = rng.int(x - 9, 9);
        return numeric(`${x} − ${y} = ?`, x - y, [
          step(`Subtract back to 10 first: ${x} − ${x - 10} = 10.`),
          step(
            `Then take away the rest: 10 − ${y - (x - 10)} = ${x - y}.`,
            `${x} − ${y} = ${x - y}`,
          ),
        ]);
      }
      const x = rng.int(11, 20);
      const ans = rng.int(2, 9);
      return numeric(`${x} − __ = ${x - ans}`, ans, [
        step("Find the difference between the two numbers.", `${x} − ${x - ans} = ${ans}`),
      ]);
    },
  },
  {
    id: "add-two-digit",
    title: "Adding two-digit numbers",
    strand: "addition-and-subtraction",
    grades: [2, 3],
    description: "Add two-digit numbers with and without regrouping.",
    generate(rng, d) {
      let x: number;
      let y: number;
      if (d === 1) {
        const t1 = rng.int(1, 7);
        const t2 = rng.int(1, 8 - t1);
        const o1 = rng.int(0, 8);
        const o2 = rng.int(0, 9 - o1);
        x = t1 * 10 + o1;
        y = t2 * 10 + o2;
      } else if (d === 2) {
        const o1 = rng.int(2, 9);
        const o2 = rng.int(10 - o1, 9);
        const t1 = rng.int(1, 6);
        const t2 = rng.int(1, 8 - t1);
        x = t1 * 10 + o1;
        y = t2 * 10 + o2;
      } else {
        x = rng.int(45, 99);
        y = rng.int(101 - x, 99);
      }
      const ones = (x % 10) + (y % 10);
      return numeric(`${x} + ${y} = ?`, x + y, [
        step(
          "Add the ones.",
          `${x % 10} + ${y % 10} = ${ones}${ones >= 10 ? " (regroup 10 ones as 1 ten)" : ""}`,
        ),
        step(
          "Add the tens.",
          `${Math.floor(x / 10) * 10} + ${Math.floor(y / 10) * 10}${ones >= 10 ? " + 10" : ""} = ${x + y - (ones % 10)}`,
        ),
        step("Put them together.", `${x} + ${y} = ${x + y}`),
      ]);
    },
  },
  {
    id: "subtract-two-digit",
    title: "Subtracting two-digit numbers",
    strand: "addition-and-subtraction",
    grades: [2, 3],
    description: "Subtract two-digit numbers with and without regrouping.",
    generate(rng, d) {
      let x: number;
      let y: number;
      if (d === 1) {
        const t1 = rng.int(3, 9);
        const t2 = rng.int(1, t1 - 1);
        const o1 = rng.int(3, 9);
        const o2 = rng.int(0, o1);
        x = t1 * 10 + o1;
        y = t2 * 10 + o2;
      } else if (d === 2) {
        const t1 = rng.int(3, 9);
        const t2 = rng.int(1, t1 - 1);
        const o1 = rng.int(0, 7);
        const o2 = rng.int(o1 + 1, 9);
        x = t1 * 10 + o1;
        y = t2 * 10 + o2;
      } else {
        x = rng.pick([100, 100, 90, 80, 70]);
        y = rng.int(11, x - 11);
      }
      const regroup = x % 10 < y % 10;
      return numeric(`${x} − ${y} = ?`, x - y, [
        regroup
          ? step(
              `You cannot take ${y % 10} ones from ${x % 10} ones, so regroup 1 ten as 10 ones.`,
              `${x} = ${Math.floor(x / 10) - 1} tens and ${(x % 10) + 10} ones`,
            )
          : step("Subtract the ones, then the tens."),
        step("Subtract.", `${x} − ${y} = ${x - y}`),
        step("Check by adding back.", `${x - y} + ${y} = ${x}`),
      ]);
    },
  },
  {
    id: "add-subtract-three-digit",
    title: "Adding and subtracting within 1,000",
    strand: "addition-and-subtraction",
    grades: [3, 4],
    description:
      "Column addition and subtraction of three-digit numbers, including regrouping across zero.",
    generate(rng, d) {
      if (d === 1) {
        const x = rng.int(100, 599);
        const y = rng.int(100, 999 - x);
        return numeric(`${x} + ${y} = ?`, x + y, [
          step(
            "Line up the digits by place value and add ones, tens, then hundreds, regrouping when a column makes 10 or more.",
            `${x} + ${y} = ${x + y}`,
          ),
        ]);
      }
      if (d === 2) {
        const x = rng.int(300, 999);
        const y = rng.int(101, x - 50);
        return numeric(`${x} − ${y} = ?`, x - y, [
          step(
            "Line up the digits and subtract ones, tens, then hundreds, regrouping when needed.",
            `${x} − ${y} = ${x - y}`,
          ),
          step("Check by adding.", `${x - y} + ${y} = ${x}`),
        ]);
      }
      const x = rng.int(2, 9) * 100 + rng.int(0, 9);
      const y = rng.int(101, x - 1);
      return numeric(`${x} − ${y} = ?`, x - y, [
        y % 100 > x % 100
          ? step(
              `The tens digit of ${x} is 0, so regroup from the hundreds first (1 hundred = 10 tens), then from the tens if needed.`,
            )
          : step("Line up the digits by place value and subtract each column."),
        step("Subtract column by column.", `${x} − ${y} = ${x - y}`),
        step("Check by adding.", `${x - y} + ${y} = ${x}`),
      ]);
    },
  },
  {
    id: "place-value",
    title: "Place value",
    strand: "counting-and-place-value",
    grades: [1, 4],
    description: "Name the value of a digit in numbers up to the hundred thousands.",
    generate(rng, d) {
      if (d === 1) {
        const x = rng.int(11, 99);
        const askTens = rng.chance(0.5);
        return numeric(
          `How many ${askTens ? "tens" : "ones"} are in the number ${x}? (Count only the digit in that place.)`,
          askTens ? Math.floor(x / 10) : x % 10,
          [step(`${x} = ${Math.floor(x / 10)} tens and ${x % 10} ones.`)],
        );
      }
      const digits = d === 2 ? rng.int(3, 4) : rng.int(5, 6);
      let x = rng.int(10 ** (digits - 1), 10 ** digits - 1);
      const place = rng.int(1, digits - 1);
      let digit = Math.floor(x / 10 ** place) % 10;
      if (digit === 0) {
        digit = rng.int(1, 9);
        x += digit * 10 ** place;
      }
      const value = digit * 10 ** place;
      return numeric(
        String(x).split(String(digit)).length > 2
          ? `What is the value of the digit ${digit} in the ${PLACE_NAMES[place]} place of ${formatInt(x)}?`
          : `What is the value of the digit ${digit} in ${formatInt(x)}?`,
        value,
        [
          step(`The ${digit} is in the ${PLACE_NAMES[place]} place.`),
          step(`Its value is ${digit} × ${formatInt(10 ** place)}.`, formatInt(value)),
        ],
        { hint: "Find which place the digit is in: ones, tens, hundreds…" },
      );
    },
  },
  {
    id: "rounding",
    title: "Rounding whole numbers",
    strand: "counting-and-place-value",
    grades: [3, 4],
    description: "Round to the nearest 10, 100 or 1,000.",
    generate(rng, d) {
      const to = d === 1 ? 10 : d === 2 ? 100 : 1000;
      const x = rng.int(to + 1, to * 100 - 1);
      const r = Math.floor(x / to + 0.5) * to;
      const rest = x % to;
      return numeric(`Round ${formatInt(x)} to the nearest ${formatInt(to)}.`, r, [
        step(`Look at the digit after the ${formatInt(to)}s place: the remainder is ${rest}.`),
        step(
          rest >= to / 2
            ? `${rest} is ${to / 2} or more, so round up.`
            : `${rest} is less than ${to / 2}, so round down.`,
          formatInt(r),
        ),
      ]);
    },
  },
  {
    id: "number-patterns",
    title: "Number patterns",
    strand: "functions-and-sequences",
    grades: [1, 4],
    description: "Find the next number in counting, skip-counting and growing patterns.",
    generate(rng, d) {
      if (d === 3) {
        const start = rng.int(1, 4);
        const ratio = rng.pick([2, 3]);
        const seq = [start, start * ratio, start * ratio ** 2, start * ratio ** 3];
        return numeric(`What comes next?  ${seq.join(", ")}, __`, start * ratio ** 4, [
          step(
            `Each number is ${ratio} times the one before.`,
            `${seq[3]} × ${ratio} = ${start * ratio ** 4}`,
          ),
        ]);
      }
      const stepSize = d === 1 ? rng.pick([2, 5, 10]) : rng.pick([3, 4, 6, 7, 9, 11, 25]);
      const down = d === 2 && rng.chance(0.5);
      const start = down ? rng.int(stepSize * 5, stepSize * 5 + 60) : rng.int(0, 40);
      const seq = Array.from({ length: 4 }, (_, i) =>
        down ? start - i * stepSize : start + i * stepSize,
      );
      const next = down ? start - 4 * stepSize : start + 4 * stepSize;
      return numeric(`What comes next?  ${seq.join(", ")}, __`, next, [
        step(
          `The pattern ${down ? "subtracts" : "adds"} ${stepSize} each time.`,
          `${seq[3]} ${down ? "−" : "+"} ${stepSize} = ${next}`,
        ),
      ]);
    },
  },
  {
    id: "multiplication-facts",
    title: "Multiplication facts",
    strand: "multiplication-and-division",
    grades: [3, 4],
    description: "Times tables to 12 × 12, including missing factors.",
    generate(rng, d) {
      const max = d === 1 ? 5 : d === 2 ? 10 : 12;
      const x = rng.int(d === 1 ? 0 : 2, max);
      const y = rng.int(d === 1 ? 1 : 2, d === 1 ? 10 : max);
      if (d === 3 && rng.chance(0.5)) {
        return numeric(`__ × ${y} = ${x * y}`, x, [
          step(`Think of the ${y} times table, or divide.`, `${x * y} ÷ ${y} = ${x}`),
        ]);
      }
      return numeric(`${x} × ${y} = ?`, x * y, [
        step(`${x} groups of ${y}.`, `${x} × ${y} = ${x * y}`),
      ]);
    },
  },
  {
    id: "division-facts",
    title: "Division facts",
    strand: "multiplication-and-division",
    grades: [3, 4],
    description: "Division facts related to the times tables to 12.",
    generate(rng, d) {
      const max = d === 1 ? 5 : d === 2 ? 10 : 12;
      const divisor = rng.int(2, max);
      const quotient = rng.int(d === 1 ? 1 : 2, max);
      const dividend = divisor * quotient;
      return numeric(`${dividend} ÷ ${divisor} = ?`, quotient, [
        step(
          `Ask: ${divisor} times what makes ${dividend}?`,
          `${divisor} × ${quotient} = ${dividend}, so ${dividend} ÷ ${divisor} = ${quotient}`,
        ),
      ]);
    },
  },
  {
    id: "multiply-multi-digit",
    title: "Multi-digit multiplication",
    strand: "multiplication-and-division",
    grades: [4, 5],
    description: "Multiply up to three-digit by two-digit numbers using place value.",
    generate(rng, d) {
      const x = d === 1 ? rng.int(12, 99) : d === 2 ? rng.int(102, 999) : rng.int(102, 999);
      const y = d === 3 ? rng.int(12, 99) : rng.int(2, 9);
      if (y < 10) {
        const parts = String(x)
          .split("")
          .map((c, i, arr) => Number(c) * 10 ** (arr.length - 1 - i))
          .filter((p) => p > 0);
        return numeric(`${formatInt(x)} × ${y} = ?`, x * y, [
          step(
            "Split the bigger number by place value and multiply each part.",
            parts.map((p) => `${p} × ${y} = ${p * y}`).join(",  "),
          ),
          step("Add the parts.", `${parts.map((p) => p * y).join(" + ")} = ${formatInt(x * y)}`),
        ]);
      }
      const tens = Math.floor(y / 10) * 10;
      const ones = y % 10;
      return numeric(`${formatInt(x)} × ${y} = ?`, x * y, [
        step(`Split ${y} into ${tens} and ${ones}.`),
        step(
          "Multiply by each part.",
          `${x} × ${tens} = ${formatInt(x * tens)},  ${x} × ${ones} = ${formatInt(x * ones)}`,
        ),
        step("Add.", `${formatInt(x * tens)} + ${formatInt(x * ones)} = ${formatInt(x * y)}`),
      ]);
    },
  },
  {
    id: "long-division",
    title: "Long division",
    strand: "multiplication-and-division",
    grades: [4, 6],
    description: "Divide up to four-digit numbers, with remainders written as R.",
    generate(rng, d) {
      if (d === 1) {
        const divisor = rng.int(2, 9);
        const q = rng.int(11, 99 / divisor > 11 ? Math.floor(99 / divisor) : 12);
        return numeric(`${divisor * q} ÷ ${divisor} = ?`, q, [
          step("Divide the tens, then the ones.", `${divisor} × ${q} = ${divisor * q}`),
        ]);
      }
      if (d === 2) {
        const divisor = rng.int(3, 9);
        const q = rng.int(21, 199);
        const r = rng.int(1, divisor - 1);
        const dividend = divisor * q + r;
        return {
          prompt: `${dividend} ÷ ${divisor} = ?  (Write the remainder as R, e.g. 12 R 3.)`,
          answer: `${q} R ${r}`,
          kind: "text",
          accept: [`${q}r${r}`, `${q} remainder ${r}`, `${q} rem ${r}`, `${q} r. ${r}`],
          solution: [
            step(
              `How many times does ${divisor} go into ${dividend}?`,
              `${divisor} × ${q} = ${divisor * q}`,
            ),
            step("The amount left over is the remainder.", `${dividend} − ${divisor * q} = ${r}`),
            step("Answer.", `${q} R ${r}`),
          ],
        };
      }
      const divisor = rng.int(12, 48);
      const q = rng.int(21, 199);
      return numeric(`${formatInt(divisor * q)} ÷ ${divisor} = ?`, q, [
        step(
          "Estimate how many times the divisor fits into the first digits, multiply, subtract, then bring down the next digit.",
        ),
        step("Check by multiplying.", `${divisor} × ${q} = ${formatInt(divisor * q)}`),
      ]);
    },
  },
  {
    id: "order-of-operations",
    title: "Order of operations",
    strand: "algebra",
    grades: [5, 7],
    description: "Brackets, exponents, multiplication and division, then addition and subtraction.",
    generate(rng, d) {
      if (d === 1) {
        const x = rng.int(2, 20);
        const y = rng.int(2, 9);
        const z = rng.int(2, 9);
        return numeric(`${x} + ${y} × ${z} = ?`, x + y * z, [
          step("Multiply before adding.", `${y} × ${z} = ${y * z}`),
          step("Then add.", `${x} + ${y * z} = ${x + y * z}`),
        ]);
      }
      if (d === 2) {
        const x = rng.int(2, 12);
        const y = rng.int(2, 12);
        const z = rng.int(2, 6);
        const w = rng.int(1, (x + y) * z - 1);
        const ans = (x + y) * z - w;
        return numeric(`(${x} + ${y}) × ${z} − ${w} = ?`, ans, [
          step("Brackets first.", `${x} + ${y} = ${x + y}`),
          step("Then multiply.", `${x + y} × ${z} = ${(x + y) * z}`),
          step("Then subtract.", `${(x + y) * z} − ${w} = ${ans}`),
        ]);
      }
      const p = rng.int(2, 6);
      const q = rng.int(1, p - 1);
      const k = rng.int(2, 5);
      const x = rng.int(1, 30);
      const ans = x + k * (p - q) ** 2;
      return numeric(`${x} + ${k} × (${p} − ${q})² = ?`, ans, [
        step("Brackets first.", `${p} − ${q} = ${p - q}`),
        step("Then the exponent.", `${p - q}² = ${(p - q) ** 2}`),
        step("Then multiply.", `${k} × ${(p - q) ** 2} = ${k * (p - q) ** 2}`),
        step("Then add.", `${x} + ${k * (p - q) ** 2} = ${ans}`),
      ]);
    },
  },
  {
    id: "factors-multiples",
    title: "Factors and multiples",
    strand: "number-theory",
    grades: [4, 6],
    description: "Multiples, greatest common factor and least common multiple.",
    generate(rng, d) {
      if (d === 1) {
        const k = rng.int(3, 9);
        const x = rng.chance(0.5) ? k * rng.int(3, 12) : k * rng.int(3, 12) + rng.int(1, k - 1);
        const yes = x % k === 0;
        return choice(
          `Is ${x} a multiple of ${k}?`,
          yes ? "Yes" : "No",
          ["Yes", "No"],
          [
            step(
              yes
                ? `${k} × ${x / k} = ${x}, so yes.`
                : `${x} ÷ ${k} leaves a remainder of ${x % k}, so no.`,
            ),
          ],
        );
      }
      const g = rng.int(2, 9);
      let p = rng.int(2, 9);
      let q = rng.int(2, 9);
      while (gcd(p, q) !== 1 || p === q) {
        p = rng.int(2, 9);
        q = rng.int(2, 9);
      }
      const x = g * p;
      const y = g * q;
      if (d === 2) {
        return numeric(`What is the greatest common factor (GCF) of ${x} and ${y}?`, g, [
          step(`List factors or use primes: ${x} = ${g} × ${p}, ${y} = ${g} × ${q}.`),
          step(`${p} and ${q} share no factor, so the GCF is ${g}.`),
        ]);
      }
      const l = lcm(x, y);
      return numeric(`What is the least common multiple (LCM) of ${x} and ${y}?`, l, [
        step(`GCF(${x}, ${y}) = ${g}.`),
        step("LCM = product ÷ GCF.", `${x} × ${y} ÷ ${g} = ${l}`),
      ]);
    },
  },
  {
    id: "prime-numbers",
    title: "Prime and composite numbers",
    strand: "number-theory",
    grades: [4, 6],
    description: "Recognise primes and find prime factors.",
    generate(rng, d) {
      const isPrime = (x: number) => {
        if (x < 2) return false;
        for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
        return true;
      };
      if (d <= 2) {
        const x = rng.int(d === 1 ? 2 : 30, d === 1 ? 30 : 100);
        const prime = isPrime(x);
        let witness = 0;
        for (let i = 2; i * i <= x; i++)
          if (x % i === 0) {
            witness = i;
            break;
          }
        return choice(
          `Is ${x} prime or composite?`,
          prime ? "Prime" : "Composite",
          ["Prime", "Composite"],
          [
            step(
              prime
                ? `${x} has exactly two factors, 1 and itself, so it is prime.`
                : `${x} = ${witness} × ${x / witness}, so it has more than two factors: composite.`,
            ),
          ],
        );
      }
      const primes = [2, 3, 5, 7, 11, 13];
      let x = 1;
      const used: number[] = [];
      const count = rng.int(3, 4);
      for (let i = 0; i < count; i++) {
        const p = rng.pick(primes);
        used.push(p);
        x *= p;
      }
      const largest = Math.max(...used);
      return numeric(`What is the largest prime factor of ${formatInt(x)}?`, largest, [
        step(
          "Divide by primes until only primes are left.",
          `${formatInt(x)} = ${used.sort((p, q) => p - q).join(" × ")}`,
        ),
        step(`The largest is ${largest}.`),
      ]);
    },
  },
  {
    id: "integers",
    title: "Operations with negative numbers",
    strand: "number-theory",
    grades: [6, 7],
    description: "Add, subtract, multiply and divide positive and negative integers.",
    generate(rng, d) {
      const x = rng.nonZero(-20, 20);
      const y = rng.nonZero(-20, 20);
      if (d === 1) {
        return numeric(`${n(x)} + ${y < 0 ? `(${n(y)})` : n(y)} = ?`, x + y, [
          step(
            x * y < 0
              ? "The signs are different: subtract the sizes and keep the sign of the larger one."
              : "The signs are the same: add the sizes and keep the sign.",
            `${n(x + y)}`,
          ),
        ]);
      }
      if (d === 2) {
        return numeric(`${n(x)} − ${y < 0 ? `(${n(y)})` : n(y)} = ?`, x - y, [
          step(
            "Subtracting a number is the same as adding its opposite.",
            `${n(x)} + ${-y < 0 ? `(${n(-y)})` : n(-y)} = ${n(x - y)}`,
          ),
        ]);
      }
      const p = rng.nonZero(-12, 12);
      const q = rng.nonZero(-12, 12);
      if (rng.chance(0.5)) {
        return numeric(`${n(p)} × ${q < 0 ? `(${n(q)})` : n(q)} = ?`, p * q, [
          step(
            p * q > 0
              ? "Same signs give a positive product."
              : "Different signs give a negative product.",
            n(p * q),
          ),
        ]);
      }
      return numeric(`${n(p * q)} ÷ ${q < 0 ? `(${n(q)})` : n(q)} = ?`, p, [
        step(
          p > 0
            ? "Same signs give a positive quotient."
            : "Different signs give a negative quotient.",
          n(p),
        ),
      ]);
    },
  },
  {
    id: "exponents",
    title: "Exponents and powers",
    strand: "number-theory",
    grades: [6, 8],
    description: "Evaluate powers and use the laws of exponents.",
    generate(rng, d) {
      if (d === 1) {
        const b = rng.int(2, 12);
        const e = b <= 5 ? rng.int(2, 3) : 2;
        return numeric(`Evaluate ${b}${e === 2 ? "²" : "³"}.`, b ** e, [
          step(
            `Multiply ${b} by itself ${e} times.`,
            `${Array(e).fill(b).join(" × ")} = ${b ** e}`,
          ),
        ]);
      }
      if (d === 2) {
        const b = rng.pick([2, 3, 10]);
        const e = b === 10 ? rng.int(3, 6) : b === 2 ? rng.int(4, 8) : rng.int(3, 5);
        return numeric(`Evaluate ${b}^${e}.`, b ** e, [
          step(`Multiply ${e} copies of ${b}.`, `${b}^${e} = ${formatInt(b ** e)}`),
        ]);
      }
      const p = rng.int(2, 9);
      const q = rng.int(2, 9);
      const kind = rng.int(0, 2);
      if (kind === 0)
        return numeric(`x^${p} × x^${q} = x^n. What is n?`, p + q, [
          step(
            "When multiplying powers with the same base, add the exponents.",
            `${p} + ${q} = ${p + q}`,
          ),
        ]);
      if (kind === 1) {
        const big = p + q;
        return numeric(`x^${big} ÷ x^${q} = x^n. What is n?`, p, [
          step(
            "When dividing powers with the same base, subtract the exponents.",
            `${big} − ${q} = ${p}`,
          ),
        ]);
      }
      return numeric(`(x^${p})^${q} = x^n. What is n?`, p * q, [
        step("A power of a power: multiply the exponents.", `${p} × ${q} = ${p * q}`),
      ]);
    },
  },
  {
    id: "square-roots",
    title: "Square and cube roots",
    strand: "number-theory",
    grades: [7, 8],
    description: "Roots of perfect squares and cubes, and estimating roots.",
    generate(rng, d) {
      if (d === 1) {
        const r = rng.int(2, 15);
        return numeric(`√${r * r} = ?`, r, [
          step(`Which number times itself makes ${r * r}?`, `${r} × ${r} = ${r * r}`),
        ]);
      }
      if (d === 2) {
        const r = rng.int(2, 10);
        return numeric(`∛${r ** 3} = ?`, r, [
          step(
            `Which number used three times as a factor makes ${r ** 3}?`,
            `${r} × ${r} × ${r} = ${r ** 3}`,
          ),
        ]);
      }
      const low = rng.int(3, 11);
      const x = rng.int(low * low + 1, (low + 1) * (low + 1) - 1);
      const options = [
        `${low - 1} and ${low}`,
        `${low} and ${low + 1}`,
        `${low + 1} and ${low + 2}`,
      ];
      return choice(`√${x} is between which two whole numbers?`, `${low} and ${low + 1}`, options, [
        step(
          "Find the perfect squares on either side.",
          `${low}² = ${low * low} < ${x} < ${(low + 1) ** 2} = ${low + 1}²`,
        ),
      ]);
    },
  },
  {
    id: "scientific-notation",
    title: "Scientific notation",
    strand: "number-theory",
    grades: [8, 9],
    description: "Write very large and very small numbers as a × 10ⁿ and calculate with them.",
    generate(rng, d) {
      if (d === 1) {
        const lead = rng.int(11, 99);
        const zeros = rng.int(2, 6);
        const value = lead * 10 ** zeros;
        const exp = zeros + 1;
        return numeric(
          `Write ${formatInt(value)} in scientific notation as ${lead / 10} × 10^n. What is n?`,
          exp,
          [
            step(
              `Move the decimal point ${exp} places to the left to get a number between 1 and 10.`,
              `${formatInt(value)} = ${lead / 10} × 10^${exp}`,
            ),
          ],
        );
      }
      if (d === 2) {
        const lead = rng.int(11, 99);
        const places = rng.int(2, 5);
        const text = `0.${"0".repeat(places - 1)}${lead}`;
        const exp = -places;
        return numeric(
          `Write ${text} in scientific notation as ${lead / 10} × 10^n. What is n?`,
          exp,
          [
            step(
              `Move the decimal point ${places} places to the right, so the exponent is negative.`,
              `${text} = ${lead / 10} × 10^${exp}`,
            ),
          ],
        );
      }
      const p = rng.int(1, 4);
      const q = rng.int(1, 2);
      const e1 = rng.int(2, 8);
      const e2 = rng.int(2, 8);
      return numeric(
        `(${p} × 10^${e1}) × (${q} × 10^${e2}) = ${p * q} × 10^n. What is n?`,
        e1 + e2,
        [
          step(
            "Multiply the numbers and add the exponents.",
            `${p} × ${q} = ${p * q},  10^${e1} × 10^${e2} = 10^${e1 + e2}`,
          ),
        ],
      );
    },
  },
];
