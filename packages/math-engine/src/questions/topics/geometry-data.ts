import { formatNumber, roundTo } from "../../format.js";
import { formatFraction, rat } from "../../rational.js";
import { n, numeric, pn, step } from "../helpers.js";
import type { Topic } from "../types.js";

const show = (x: number, p = 2) => formatNumber(x, p);
const TRIPLES = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [6, 8, 10],
  [9, 12, 15],
  [20, 21, 29],
  [9, 40, 41],
] as const;

function clock(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const min = m % 60;
  const suffix = h24 < 12 ? "AM" : "PM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(min).padStart(2, "0")} ${suffix}`;
}

export const geometryDataTopics: Topic[] = [
  {
    id: "elapsed-time",
    title: "Telling time and elapsed time",
    strand: "measurement",
    grades: [2, 4],
    description: "Find end times and durations on a 12-hour clock.",
    generate(rng, d) {
      const startH = rng.int(7, 17);
      const startM = rng.pick(d === 1 ? [0, 30] : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
      const start = startH * 60 + startM;
      const dur = d === 1 ? rng.pick([30, 60, 90, 120]) : rng.int(2, d === 2 ? 18 : 40) * 5;
      if (d === 3 && rng.chance(0.5)) {
        return numeric(
          `A film starts at ${clock(start)} and ends at ${clock(start + dur)}. How many minutes long is it?`,
          dur,
          [
            step(
              "Count on to the next hour, then whole hours, then the minutes left.",
              `${Math.floor(dur / 60)} h ${dur % 60} min = ${dur} minutes`,
            ),
          ],
        );
      }
      const hours = Math.floor(dur / 60);
      const mins = dur % 60;
      const durText = `${hours ? `${hours} hour${hours > 1 ? "s" : ""}` : ""}${hours && mins ? " " : ""}${mins ? `${mins} minutes` : ""}`;
      return {
        prompt: `A lesson starts at ${clock(start)} and lasts ${durText}. What time does it end?`,
        answer: clock(start + dur),
        kind: "time",
        solution: [
          step(
            `Count on ${durText} from the start time.`,
            `${clock(start)} + ${durText} = ${clock(start + dur)}`,
          ),
        ],
        hint: "Write the time like 4:15 PM.",
      };
    },
  },
  {
    id: "unit-conversion",
    title: "Converting units of measure",
    strand: "measurement",
    grades: [4, 6],
    description: "Convert metric and US customary units of length, mass, capacity and time.",
    generate(rng, d) {
      const metric = [
        { from: "m", to: "cm", f: 100 },
        { from: "km", to: "m", f: 1000 },
        { from: "kg", to: "g", f: 1000 },
        { from: "L", to: "mL", f: 1000 },
        { from: "cm", to: "mm", f: 10 },
      ];
      const customary = [
        { from: "ft", to: "in", f: 12 },
        { from: "yd", to: "ft", f: 3 },
        { from: "lb", to: "oz", f: 16 },
        { from: "gal", to: "qt", f: 4 },
        { from: "hours", to: "minutes", f: 60 },
      ];
      const u = rng.pick(d === 2 ? customary : metric);
      if (d === 3) {
        const big = roundTo(rng.int(11, 99) / 10, 1);
        return numeric(`${formatNumber(big, 2)} ${u.from} = __ ${u.to}`, roundTo(big * u.f, 4), [
          step(
            `1 ${u.from} = ${u.f} ${u.to}, so multiply by ${u.f}.`,
            `${formatNumber(big, 2)} × ${u.f} = ${formatNumber(big * u.f, 4)}`,
          ),
        ]);
      }
      const k = rng.int(2, 12);
      if (rng.chance(0.5))
        return numeric(`${k} ${u.from} = __ ${u.to}`, k * u.f, [
          step(`1 ${u.from} = ${u.f} ${u.to}. Multiply.`, `${k} × ${u.f} = ${k * u.f}`),
        ]);
      return numeric(`${k * u.f} ${u.to} = __ ${u.from}`, k, [
        step(`${u.f} ${u.to} = 1 ${u.from}. Divide.`, `${k * u.f} ÷ ${u.f} = ${k}`),
      ]);
    },
  },
  {
    id: "perimeter",
    title: "Perimeter",
    strand: "geometry",
    grades: [3, 4],
    description: "Find the perimeter of rectangles, squares and polygons, and missing sides.",
    generate(rng, d) {
      const l = rng.int(3, 20);
      const w = rng.int(2, l);
      if (d === 1)
        return numeric(
          `A rectangle is ${l} cm long and ${w} cm wide. What is its perimeter in cm?`,
          2 * (l + w),
          [step("Add all four sides.", `${l} + ${w} + ${l} + ${w} = ${2 * (l + w)}`)],
        );
      if (d === 2) {
        const sides = Array.from({ length: rng.int(5, 6) }, () => rng.int(2, 15));
        const total = sides.reduce((s, x) => s + x, 0);
        return numeric(
          `A ${sides.length === 5 ? "pentagon" : "hexagon"} has sides ${sides.join(" m, ")} m. What is its perimeter in m?`,
          total,
          [step("Add the lengths of all the sides.", `${sides.join(" + ")} = ${total}`)],
        );
      }
      return numeric(
        `A rectangle has a perimeter of ${2 * (l + w)} cm and a length of ${l} cm. What is its width in cm?`,
        w,
        [
          step("Half the perimeter is length + width.", `${2 * (l + w)} ÷ 2 = ${l + w}`),
          step("Subtract the length.", `${l + w} − ${l} = ${w}`),
        ],
      );
    },
  },
  {
    id: "area-rectangles",
    title: "Area of rectangles and composite shapes",
    strand: "geometry",
    grades: [3, 5],
    description: "Area of rectangles and squares, missing sides and L-shapes.",
    generate(rng, d) {
      const l = rng.int(3, 15);
      const w = rng.int(2, 12);
      if (d === 1)
        return numeric(
          `What is the area of a rectangle ${l} m by ${w} m, in square metres?`,
          l * w,
          [step("Area = length × width.", `${l} × ${w} = ${l * w} m²`)],
        );
      if (d === 2)
        return numeric(
          `A rectangle has an area of ${l * w} cm² and a width of ${w} cm. What is its length in cm?`,
          l,
          [step("Divide the area by the width.", `${l * w} ÷ ${w} = ${l}`)],
        );
      const cutL = rng.int(1, l - 1);
      const cutW = rng.int(1, w - 1);
      const area = l * w - cutL * cutW;
      return numeric(
        `An L-shaped room is a ${l} m by ${w} m rectangle with a ${cutL} m by ${cutW} m rectangle cut out of one corner. What is its area in m²?`,
        area,
        [
          step("Find the big rectangle's area.", `${l} × ${w} = ${l * w}`),
          step("Subtract the cut-out.", `${l * w} − ${cutL} × ${cutW} = ${area}`),
        ],
      );
    },
  },
  {
    id: "area-triangles-parallelograms",
    title: "Area of triangles, parallelograms and trapezoids",
    strand: "geometry",
    grades: [6, 7],
    description: "Use base and perpendicular height to find areas.",
    generate(rng, d) {
      const b = rng.int(2, 20);
      const h = rng.int(2, 16);
      if (d === 1)
        return numeric(
          `A parallelogram has base ${b} cm and height ${h} cm. What is its area in cm²?`,
          b * h,
          [step("Area = base × height.", `${b} × ${h} = ${b * h}`)],
        );
      if (d === 2)
        return numeric(
          `A triangle has base ${b} cm and height ${h} cm. What is its area in cm²?`,
          (b * h) / 2,
          [step("Area = ½ × base × height.", `½ × ${b} × ${h} = ${show((b * h) / 2)}`)],
        );
      const top = rng.int(2, 14);
      const area = ((b + top) * h) / 2;
      return numeric(
        `A trapezoid has parallel sides ${top} cm and ${b} cm and height ${h} cm. What is its area in cm²?`,
        area,
        [step("Area = ½ × (a + b) × h.", `½ × (${top} + ${b}) × ${h} = ${show(area)}`)],
      );
    },
  },
  {
    id: "circles",
    title: "Circumference and area of circles",
    strand: "geometry",
    grades: [7, 8],
    description: "Use π ≈ 3.14 to find circumference and area.",
    generate(rng, d) {
      const r = rng.int(1, 15);
      const pi = 3.14;
      if (d === 1) {
        const c = roundTo(2 * pi * r, 4);
        return numeric(
          `Use π ≈ 3.14. What is the circumference of a circle with radius ${r} cm?`,
          c,
          [step("Circumference = 2πr.", `2 × 3.14 × ${r} = ${show(c)}`)],
          { tolerance: 0.01 },
        );
      }
      if (d === 2) {
        const area = roundTo(pi * r * r, 4);
        return numeric(
          `Use π ≈ 3.14. What is the area of a circle with radius ${r} cm?`,
          area,
          [step("Area = πr².", `3.14 × ${r}² = ${show(area)}`)],
          { tolerance: 0.01 },
        );
      }
      const dia = 2 * r;
      const area = roundTo(pi * r * r, 4);
      return numeric(
        `Use π ≈ 3.14. A circular rug has a diameter of ${dia} ft. What is its area in ft²?`,
        area,
        [
          step("Halve the diameter to get the radius.", `r = ${dia} ÷ 2 = ${r}`),
          step("Area = πr².", `3.14 × ${r}² = ${show(area)}`),
        ],
        { tolerance: 0.01 },
      );
    },
  },
  {
    id: "volume",
    title: "Volume of prisms and cylinders",
    strand: "geometry",
    grades: [5, 8],
    description: "Volume of rectangular prisms, cubes and cylinders.",
    generate(rng, d) {
      if (d === 1) {
        const l = rng.int(2, 10);
        const w = rng.int(2, 10);
        const h = rng.int(2, 10);
        return numeric(
          `A box is ${l} cm long, ${w} cm wide and ${h} cm high. What is its volume in cm³?`,
          l * w * h,
          [step("Volume = length × width × height.", `${l} × ${w} × ${h} = ${l * w * h}`)],
        );
      }
      if (d === 2) {
        const l = rng.int(2, 10);
        const w = rng.int(2, 10);
        const h = rng.int(2, 10);
        return numeric(
          `A box has a volume of ${l * w * h} cm³. It is ${l} cm long and ${w} cm wide. How high is it in cm?`,
          h,
          [
            step(
              "Divide the volume by the area of the base.",
              `${l * w * h} ÷ (${l} × ${w}) = ${h}`,
            ),
          ],
        );
      }
      const r = rng.int(1, 10);
      const h = rng.int(2, 20);
      const v = roundTo(3.14 * r * r * h, 4);
      return numeric(
        `Use π ≈ 3.14. What is the volume of a cylinder with radius ${r} cm and height ${h} cm, in cm³?`,
        v,
        [step("Volume = πr²h.", `3.14 × ${r}² × ${h} = ${show(v)}`)],
        { tolerance: 0.01 },
      );
    },
  },
  {
    id: "pythagorean-theorem",
    title: "Pythagorean theorem",
    strand: "geometry",
    grades: [8, 9],
    description: "Find a missing side of a right triangle.",
    generate(rng, d) {
      if (d === 3) {
        const p = rng.int(2, 12);
        const q = rng.int(2, 12);
        const c = roundTo(Math.sqrt(p * p + q * q), 1);
        return numeric(
          `A right triangle has legs ${p} m and ${q} m. Find the hypotenuse to 1 decimal place.`,
          c,
          [
            step("c² = a² + b².", `${p}² + ${q}² = ${p * p + q * q}`),
            step("Take the square root and round.", `√${p * p + q * q} ≈ ${show(c, 1)}`),
          ],
          { tolerance: 0.05 },
        );
      }
      const [x, y, z] = rng.pick(TRIPLES);
      const k = rng.int(1, 2);
      const [a, b, c] = [x * k, y * k, z * k];
      if (d === 1)
        return numeric(
          `A right triangle has legs ${a} cm and ${b} cm. How long is the hypotenuse in cm?`,
          c,
          [
            step("c² = a² + b².", `${a}² + ${b}² = ${a * a + b * b}`),
            step("Take the square root.", `√${a * a + b * b} = ${c}`),
          ],
        );
      return numeric(
        `A right triangle has hypotenuse ${c} cm and one leg ${a} cm. How long is the other leg in cm?`,
        b,
        [
          step("b² = c² − a².", `${c}² − ${a}² = ${c * c - a * a}`),
          step("Take the square root.", `√${c * c - a * a} = ${b}`),
        ],
      );
    },
  },
  {
    id: "angles",
    title: "Angles",
    strand: "geometry",
    grades: [4, 8],
    description: "Complementary, supplementary and vertical angles, and angles in a triangle.",
    generate(rng, d) {
      if (d === 1) {
        const comp = rng.chance(0.5);
        const x = rng.int(10, comp ? 80 : 170);
        const total = comp ? 90 : 180;
        return numeric(
          `Two angles are ${comp ? "complementary" : "supplementary"}. One is ${x}°. What is the other, in degrees?`,
          total - x,
          [
            step(
              `${comp ? "Complementary" : "Supplementary"} angles add to ${total}°.`,
              `${total} − ${x} = ${total - x}`,
            ),
          ],
        );
      }
      if (d === 2) {
        const p = rng.int(20, 100);
        const q = rng.int(20, 160 - p);
        return numeric(
          `Two angles of a triangle are ${p}° and ${q}°. What is the third angle, in degrees?`,
          180 - p - q,
          [step("The angles in a triangle add to 180°.", `180 − ${p} − ${q} = ${180 - p - q}`)],
        );
      }
      const x = rng.int(5, 25);
      const k = rng.int(2, 4);
      const c = rng.int(1, 20);
      const ang = k * x + c;
      return numeric(`Two vertical angles measure (${k}x + ${c})° and ${ang}°. What is x?`, x, [
        step("Vertical angles are equal.", `${k}x + ${c} = ${ang}`),
        step("Solve.", `x = (${ang} − ${c}) ÷ ${k} = ${x}`),
      ]);
    },
  },
  {
    id: "distance-midpoint",
    title: "Distance and midpoint",
    strand: "geometry",
    grades: [8, 10],
    description: "Distance between two points and the midpoint of a segment.",
    generate(rng, d) {
      const x1 = rng.int(-8, 8);
      const y1 = rng.int(-8, 8);
      if (d === 1) {
        const x2 = x1 + 2 * rng.int(-5, 5);
        const y2 = y1 + 2 * rng.int(-5, 5);
        return {
          prompt: `What is the midpoint of (${x1}, ${y1}) and (${x2}, ${y2})?`.replace(/-/g, "−"),
          answer: `(${(x1 + x2) / 2}, ${(y1 + y2) / 2})`,
          kind: "pair",
          solution: [
            step(
              "Average the x-coordinates and the y-coordinates.",
              `((${n(x1)} + ${pn(x2)}) ÷ 2, (${n(y1)} + ${pn(y2)}) ÷ 2) = (${n((x1 + x2) / 2)}, ${n((y1 + y2) / 2)})`,
            ),
          ],
          hint: "Type the point like (3, -2).",
        };
      }
      const [a, b, c] = rng.pick(TRIPLES);
      const sx = rng.chance(0.5) ? 1 : -1;
      const sy = rng.chance(0.5) ? 1 : -1;
      const x2 = x1 + sx * a;
      const y2 = y1 + sy * b;
      return numeric(
        `What is the distance between (${x1}, ${y1}) and (${x2}, ${y2})?`.replace(/-/g, "−"),
        c,
        [
          step("Find the horizontal and vertical changes.", `Δx = ${a}, Δy = ${b}`),
          step("Use d = √(Δx² + Δy²).", `√(${a * a} + ${b * b}) = ${c}`),
        ],
      );
    },
  },
  {
    id: "mean-median-mode-range",
    title: "Mean, median, mode and range",
    strand: "statistics-and-probability",
    grades: [6, 7],
    description: "Find measures of centre and spread for a small data set.",
    generate(rng, d) {
      const size = d === 1 ? 5 : d === 2 ? 6 : 7;
      let data = Array.from({ length: size }, () => rng.int(1, 30));
      if (d >= 2) data[rng.int(0, size - 1)] = data[0] as number;
      const which = rng.pick(
        d === 1
          ? (["median", "range", "mean"] as const)
          : (["mean", "median", "mode", "range"] as const),
      );
      if (which === "mode") {
        // Distinct values plus one value repeated, so there is exactly one mode.
        const pool = rng.shuffle(Array.from({ length: 30 }, (_, k) => k + 1)).slice(0, size - 2);
        const mode = pool[0] as number;
        data = rng.shuffle([...pool, mode, mode]);
      }
      if (which === "mean") {
        // Build data around a whole-number mean so the answer is exact.
        const target = rng.int(8, 25);
        for (let attempt = 0; attempt < 50; attempt++) {
          const head = Array.from({ length: size - 1 }, () =>
            rng.int(Math.max(1, target - 8), target + 8),
          );
          const last = target * size - head.reduce((s, x) => s + x, 0);
          if (last >= 1 && last <= 40) {
            data = rng.shuffle([...head, last]);
            break;
          }
        }
      }
      const sorted = [...data].sort((p, q) => p - q);
      const sum = data.reduce((s, x) => s + x, 0);
      const list = data.join(", ");
      if (which === "mean")
        return numeric(`Find the mean of: ${list}`, sum / data.length, [
          step("Add the values.", `${data.join(" + ")} = ${sum}`),
          step(
            `Divide by ${data.length}.`,
            `${sum} ÷ ${data.length} = ${show(sum / data.length, 4)}`,
          ),
        ]);
      if (which === "range")
        return numeric(
          `Find the range of: ${list}`,
          (sorted.at(-1) as number) - (sorted[0] as number),
          [
            step(
              "Range = largest − smallest.",
              `${sorted.at(-1)} − ${sorted[0]} = ${(sorted.at(-1) as number) - (sorted[0] as number)}`,
            ),
          ],
        );
      if (which === "median") {
        const mid = Math.floor(sorted.length / 2);
        const med =
          sorted.length % 2
            ? (sorted[mid] as number)
            : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
        return numeric(`Find the median of: ${list}`, med, [
          step("Order the values.", sorted.join(", ")),
          step(
            sorted.length % 2 ? "Take the middle value." : "Average the two middle values.",
            show(med, 4),
          ),
        ]);
      }
      const counts = new Map<number, number>();
      data.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
      const [mode, times] = [...counts.entries()].sort((p, q) => q[1] - p[1])[0] as [
        number,
        number,
      ];
      return numeric(`Find the mode of: ${list}`, mode, [
        step("The mode is the value that appears most often.", `${mode} appears ${times} times.`),
      ]);
    },
  },
  {
    id: "probability",
    title: "Probability",
    strand: "statistics-and-probability",
    grades: [7, 8],
    description: "Probability of single events and of independent events, as fractions.",
    generate(rng, d) {
      const colours = ["red", "blue", "green", "yellow"];
      const counts = colours.slice(0, d === 1 ? 2 : 3).map(() => rng.int(1, 9));
      const total = counts.reduce((s, x) => s + x, 0);
      const i = rng.int(0, counts.length - 1);
      const desc = counts.map((c, k) => `${c} ${colours[k]}`).join(", ");
      if (d <= 2) {
        const p = rat(counts[i] as number, total);
        return {
          prompt: `A bag has ${desc} marbles. One marble is picked at random. What is the probability it is ${colours[i]}? (Give a fraction in simplest form.)`,
          answer: formatFraction(p),
          kind: "fraction",
          form: "simplest",
          solution: [
            step("Probability = favourable outcomes ÷ total outcomes.", `${counts[i]}/${total}`),
            step("Simplify.", formatFraction(p)),
          ],
        };
      }
      const p = rat((counts[i] as number) ** 2, total * total);
      return {
        prompt: `A bag has ${desc} marbles. A marble is picked, put back, and a second marble is picked. What is the probability both are ${colours[i]}? (Simplest form.)`,
        answer: formatFraction(p),
        kind: "fraction",
        form: "simplest",
        solution: [
          step(
            "The picks are independent, so multiply the probabilities.",
            `${counts[i]}/${total} × ${counts[i]}/${total} = ${(counts[i] as number) ** 2}/${total * total}`,
          ),
          step("Simplify.", formatFraction(p)),
        ],
      };
    },
  },
  {
    id: "shapes-properties",
    title: "Properties of 2D shapes",
    strand: "geometry",
    grades: [1, 3],
    description: "Count sides and corners of common 2D shapes.",
    generate(rng, d) {
      const shapes = [
        ["triangle", 3],
        ["square", 4],
        ["rectangle", 4],
        ["pentagon", 5],
        ["hexagon", 6],
        ["octagon", 8],
      ] as const;
      const pool = d === 1 ? shapes.slice(0, 3) : shapes;
      const [name, sides] = rng.pick(pool);
      if (d === 3) {
        const [n2, s2] = rng.pick(shapes);
        return numeric(`How many sides do a ${name} and a ${n2} have altogether?`, sides + s2, [
          step(
            `A ${name} has ${sides} sides and a ${n2} has ${s2}.`,
            `${sides} + ${s2} = ${sides + s2}`,
          ),
        ]);
      }
      const askCorners = rng.chance(0.5);
      return numeric(
        `How many ${askCorners ? "corners (vertices)" : "sides"} does a ${name} have?`,
        sides,
        [step(`A ${name} has ${sides} straight sides and ${sides} corners.`)],
      );
    },
  },
  {
    id: "money",
    title: "Money and change",
    strand: "measurement",
    grades: [2, 4],
    description: "Add prices and work out change (any dollar or pound currency).",
    generate(rng, d) {
      if (d === 1) {
        const p = rng.int(1, 9);
        const q = rng.int(1, 9);
        return numeric(
          `A pencil costs ${p} dollars and a ruler costs ${q} dollars. How many dollars do they cost together?`,
          p + q,
          [step("Add the prices.", `${p} + ${q} = ${p + q}`)],
        );
      }
      const cents = d === 2 ? rng.int(1, 19) * 5 : rng.int(101, 999);
      const paid = d === 2 ? 100 : Math.ceil(cents / 500) * 500;
      const change = paid - cents;
      const fmt = (c: number) => `$${(c / 100).toFixed(2)}`;
      return numeric(
        `Something costs ${fmt(cents)}. You pay with ${fmt(paid)}. How much change do you get, in dollars?`,
        roundTo(change / 100, 2),
        [
          step(
            "Subtract the cost from the amount paid.",
            `${fmt(paid)} − ${fmt(cents)} = ${fmt(change)}`,
          ),
        ],
        { accept: [fmt(change)] },
      );
    },
  },
];
