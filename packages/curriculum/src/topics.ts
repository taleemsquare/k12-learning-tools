/**
 * Topic map: which skills come first, roughly when they are taught, and how they
 * line up with each system's strand names.
 *
 * Status: ORIGINAL MAPPING (CC BY 4.0) based on teaching judgement.
 * - `usGrades` and `ccss` (Common Core domain codes) reflect typical US placement.
 * - Placements for England, Canada, Australia and IB are AGE-EQUIVALENT ESTIMATES
 *   derived from the US band (see systems.ts), not quotations of those curricula.
 *   Individual schools, states and provinces often teach a topic a year earlier or later.
 * - Every entry is open to teacher review (see docs/teacher-review.md).
 */
import { SYSTEMS, type SystemId } from "./systems.js";

export type Subject = "math" | "english";

export interface CurriculumTopic {
  id: string;
  subject: Subject;
  title: string;
  strand: string;
  usGrades: readonly [number, number];
  /** Common Core domain codes, e.g. "3.NF" or "A-REI". Empty when the skill is beyond Common Core. */
  ccss: readonly string[];
  /** Topic IDs a learner should usually be secure in first. */
  prerequisites: readonly string[];
  /** The practice engine that generates questions for this topic. */
  practice: { package: "@taleemsquare/math-engine" | "@taleemsquare/english-tools"; id: string };
  review: "original-mapping";
}

const M = (
  id: string,
  title: string,
  strand: string,
  usGrades: [number, number],
  ccss: string[],
  prerequisites: string[] = [],
): CurriculumTopic => ({
  id,
  subject: "math",
  title,
  strand,
  usGrades,
  ccss,
  prerequisites,
  practice: { package: "@taleemsquare/math-engine", id },
  review: "original-mapping",
});

const E = (
  id: string,
  title: string,
  strand: string,
  usGrades: [number, number],
  ccss: string[],
  prerequisites: string[] = [],
): CurriculumTopic => ({
  id,
  subject: "english",
  title,
  strand,
  usGrades,
  ccss,
  prerequisites,
  practice: { package: "@taleemsquare/english-tools", id },
  review: "original-mapping",
});

export const TOPIC_MAP: readonly CurriculumTopic[] = [
  // Number and operations
  M("count-on", "Counting on and back", "counting-and-place-value", [0, 1], ["K.CC"]),
  M(
    "compare-numbers",
    "Comparing numbers",
    "counting-and-place-value",
    [0, 2],
    ["K.CC", "1.NBT", "2.NBT"],
    ["count-on"],
  ),
  M(
    "add-within-10",
    "Adding within 10",
    "addition-and-subtraction",
    [0, 1],
    ["K.OA"],
    ["count-on"],
  ),
  M(
    "add-within-20",
    "Adding within 20",
    "addition-and-subtraction",
    [1, 2],
    ["1.OA", "2.OA"],
    ["add-within-10"],
  ),
  M(
    "subtract-within-20",
    "Subtracting within 20",
    "addition-and-subtraction",
    [1, 2],
    ["1.OA", "2.OA"],
    ["add-within-20"],
  ),
  M(
    "shapes-properties",
    "Properties of 2D shapes",
    "geometry",
    [1, 3],
    ["K.G", "1.G", "2.G"],
    ["count-on"],
  ),
  M(
    "place-value",
    "Place value",
    "counting-and-place-value",
    [1, 4],
    ["1.NBT", "2.NBT", "4.NBT"],
    ["compare-numbers"],
  ),
  M(
    "number-patterns",
    "Number patterns",
    "functions-and-sequences",
    [1, 4],
    ["3.OA", "4.OA"],
    ["add-within-20"],
  ),
  M(
    "add-two-digit",
    "Adding two-digit numbers",
    "addition-and-subtraction",
    [2, 3],
    ["2.NBT"],
    ["add-within-20", "place-value"],
  ),
  M(
    "subtract-two-digit",
    "Subtracting two-digit numbers",
    "addition-and-subtraction",
    [2, 3],
    ["2.NBT"],
    ["subtract-within-20", "place-value"],
  ),
  M(
    "elapsed-time",
    "Telling time and elapsed time",
    "measurement",
    [2, 4],
    ["2.MD", "3.MD"],
    ["add-within-20"],
  ),
  M("money", "Money and change", "measurement", [2, 4], ["2.MD"], ["add-within-20", "place-value"]),
  M(
    "add-subtract-three-digit",
    "Adding and subtracting within 1,000",
    "addition-and-subtraction",
    [3, 4],
    ["2.NBT", "3.NBT"],
    ["add-two-digit", "subtract-two-digit"],
  ),
  M(
    "rounding",
    "Rounding whole numbers",
    "counting-and-place-value",
    [3, 4],
    ["3.NBT", "4.NBT"],
    ["place-value"],
  ),
  M(
    "multiplication-facts",
    "Multiplication facts",
    "multiplication-and-division",
    [3, 4],
    ["3.OA"],
    ["number-patterns", "add-two-digit"],
  ),
  M(
    "division-facts",
    "Division facts",
    "multiplication-and-division",
    [3, 4],
    ["3.OA"],
    ["multiplication-facts"],
  ),
  M("perimeter", "Perimeter", "geometry", [3, 4], ["3.MD"], ["add-two-digit"]),
  M(
    "area-rectangles",
    "Area of rectangles and composite shapes",
    "geometry",
    [3, 5],
    ["3.MD", "4.MD"],
    ["multiplication-facts"],
  ),
  M(
    "equivalent-fractions",
    "Equivalent fractions",
    "fractions",
    [3, 4],
    ["3.NF", "4.NF"],
    ["multiplication-facts"],
  ),
  M(
    "compare-fractions",
    "Comparing fractions",
    "fractions",
    [3, 5],
    ["3.NF", "4.NF"],
    ["equivalent-fractions"],
  ),
  M(
    "fraction-of-amount",
    "Fractions of an amount",
    "fractions",
    [3, 5],
    ["4.NF", "5.NF"],
    ["division-facts"],
  ),
  M(
    "add-subtract-like-fractions",
    "Adding and subtracting like fractions",
    "fractions",
    [4, 4],
    ["4.NF"],
    ["equivalent-fractions"],
  ),
  M(
    "multiply-multi-digit",
    "Multi-digit multiplication",
    "multiplication-and-division",
    [4, 5],
    ["4.NBT", "5.NBT"],
    ["multiplication-facts", "place-value"],
  ),
  M(
    "mixed-improper",
    "Mixed numbers and improper fractions",
    "fractions",
    [4, 5],
    ["4.NF"],
    ["division-facts", "equivalent-fractions"],
  ),
  M(
    "decimal-place-value",
    "Decimal place value",
    "decimals-and-percentages",
    [4, 5],
    ["4.NF", "5.NBT"],
    ["place-value", "equivalent-fractions"],
  ),
  M(
    "long-division",
    "Long division",
    "multiplication-and-division",
    [4, 6],
    ["4.NBT", "5.NBT", "6.NS"],
    ["division-facts", "multiply-multi-digit"],
  ),
  M(
    "factors-multiples",
    "Factors and multiples",
    "number-theory",
    [4, 6],
    ["4.OA", "6.NS"],
    ["multiplication-facts", "division-facts"],
  ),
  M(
    "prime-numbers",
    "Prime and composite numbers",
    "number-theory",
    [4, 6],
    ["4.OA"],
    ["factors-multiples"],
  ),
  M(
    "simplify-fractions",
    "Simplifying fractions",
    "fractions",
    [4, 6],
    ["4.NF", "5.NF"],
    ["factors-multiples", "equivalent-fractions"],
  ),
  M(
    "unit-conversion",
    "Converting units of measure",
    "measurement",
    [4, 6],
    ["4.MD", "5.MD"],
    ["multiply-multi-digit", "decimal-place-value"],
  ),
  M("angles", "Angles", "geometry", [4, 8], ["4.MD", "7.G", "8.G"], ["add-subtract-three-digit"]),
  M(
    "add-unlike-fractions",
    "Adding fractions with unlike denominators",
    "fractions",
    [5, 6],
    ["5.NF"],
    ["add-subtract-like-fractions", "factors-multiples", "mixed-improper"],
  ),
  M(
    "subtract-unlike-fractions",
    "Subtracting fractions with unlike denominators",
    "fractions",
    [5, 6],
    ["5.NF"],
    ["add-unlike-fractions"],
  ),
  M(
    "multiply-fractions",
    "Multiplying fractions",
    "fractions",
    [5, 6],
    ["5.NF"],
    ["simplify-fractions", "fraction-of-amount"],
  ),
  M(
    "divide-fractions",
    "Dividing fractions",
    "fractions",
    [5, 7],
    ["5.NF", "6.NS"],
    ["multiply-fractions"],
  ),
  M(
    "decimal-add-subtract",
    "Adding and subtracting decimals",
    "decimals-and-percentages",
    [5, 6],
    ["5.NBT", "6.NS"],
    ["decimal-place-value"],
  ),
  M(
    "decimal-multiply-divide",
    "Multiplying and dividing decimals",
    "decimals-and-percentages",
    [5, 6],
    ["5.NBT", "6.NS"],
    ["decimal-add-subtract", "multiply-multi-digit"],
  ),
  M(
    "order-of-operations",
    "Order of operations",
    "algebra",
    [5, 7],
    ["5.OA", "6.EE"],
    ["multiply-multi-digit"],
  ),
  M(
    "volume",
    "Volume of prisms and cylinders",
    "geometry",
    [5, 8],
    ["5.MD", "8.G"],
    ["area-rectangles", "multiply-multi-digit"],
  ),
  M(
    "integers",
    "Operations with negative numbers",
    "number-theory",
    [6, 7],
    ["6.NS", "7.NS"],
    ["add-subtract-three-digit"],
  ),
  M(
    "fraction-decimal-percent",
    "Fractions, decimals and percentages",
    "decimals-and-percentages",
    [6, 7],
    ["6.RP", "7.NS"],
    ["decimal-place-value", "simplify-fractions"],
  ),
  M(
    "percent-of-number",
    "Percentage of a number",
    "decimals-and-percentages",
    [6, 7],
    ["6.RP"],
    ["fraction-decimal-percent"],
  ),
  M(
    "ratios",
    "Simplifying ratios",
    "ratio-and-proportion",
    [6, 7],
    ["6.RP"],
    ["simplify-fractions"],
  ),
  M(
    "unit-rate",
    "Unit rates",
    "ratio-and-proportion",
    [6, 7],
    ["6.RP"],
    ["long-division", "ratios"],
  ),
  M(
    "area-triangles-parallelograms",
    "Area of triangles, parallelograms and trapezoids",
    "geometry",
    [6, 7],
    ["6.G"],
    ["area-rectangles", "multiply-fractions"],
  ),
  M(
    "mean-median-mode-range",
    "Mean, median, mode and range",
    "statistics-and-probability",
    [6, 7],
    ["6.SP"],
    ["long-division"],
  ),
  M(
    "evaluate-expressions",
    "Evaluating expressions",
    "algebra",
    [6, 7],
    ["6.EE"],
    ["order-of-operations", "integers"],
  ),
  M(
    "one-step-equations",
    "One-step equations",
    "algebra",
    [6, 7],
    ["6.EE"],
    ["evaluate-expressions"],
  ),
  M(
    "exponents",
    "Exponents and powers",
    "number-theory",
    [6, 8],
    ["6.EE", "8.EE"],
    ["multiplication-facts", "order-of-operations"],
  ),
  M("square-roots", "Square and cube roots", "number-theory", [7, 8], ["8.EE"], ["exponents"]),
  M(
    "percent-change",
    "Percentage increase and decrease",
    "decimals-and-percentages",
    [7, 8],
    ["7.RP"],
    ["percent-of-number"],
  ),
  M(
    "proportions",
    "Solving proportions",
    "ratio-and-proportion",
    [7, 8],
    ["7.RP"],
    ["ratios", "one-step-equations"],
  ),
  M(
    "simple-interest",
    "Simple interest",
    "ratio-and-proportion",
    [7, 8],
    ["7.RP"],
    ["percent-of-number"],
  ),
  M(
    "circles",
    "Circumference and area of circles",
    "geometry",
    [7, 8],
    ["7.G"],
    ["decimal-multiply-divide", "area-rectangles"],
  ),
  M(
    "probability",
    "Probability",
    "statistics-and-probability",
    [7, 8],
    ["7.SP"],
    ["simplify-fractions", "multiply-fractions"],
  ),
  M(
    "two-step-equations",
    "Two-step equations",
    "algebra",
    [7, 8],
    ["7.EE"],
    ["one-step-equations", "integers"],
  ),
  M(
    "inequalities",
    "Solving inequalities",
    "algebra",
    [7, 9],
    ["7.EE", "A-REI"],
    ["two-step-equations"],
  ),
  M(
    "scientific-notation",
    "Scientific notation",
    "number-theory",
    [8, 9],
    ["8.EE"],
    ["exponents", "decimal-multiply-divide"],
  ),
  M(
    "pythagorean-theorem",
    "Pythagorean theorem",
    "geometry",
    [8, 9],
    ["8.G"],
    ["square-roots", "exponents"],
  ),
  M(
    "multi-step-equations",
    "Multi-step equations",
    "algebra",
    [8, 9],
    ["8.EE", "A-REI"],
    ["two-step-equations"],
  ),
  M(
    "linear-functions",
    "Linear functions",
    "functions-and-sequences",
    [8, 9],
    ["8.F", "F-IF"],
    ["two-step-equations", "evaluate-expressions"],
  ),
  M(
    "slope",
    "Slope of a line",
    "functions-and-sequences",
    [8, 9],
    ["8.EE", "8.F"],
    ["integers", "simplify-fractions"],
  ),
  M(
    "distance-midpoint",
    "Distance and midpoint",
    "geometry",
    [8, 10],
    ["8.G", "G-GPE"],
    ["pythagorean-theorem", "integers"],
  ),
  M(
    "systems-of-equations",
    "Systems of linear equations",
    "algebra",
    [8, 10],
    ["8.EE", "A-REI"],
    ["multi-step-equations", "linear-functions"],
  ),
  M(
    "sequences",
    "Arithmetic and geometric sequences",
    "functions-and-sequences",
    [8, 11],
    ["F-BF", "F-LE"],
    ["number-patterns", "linear-functions"],
  ),
  M(
    "expand-binomials",
    "Expanding brackets",
    "algebra",
    [9, 10],
    ["A-SSE", "A-APR"],
    ["multi-step-equations", "exponents"],
  ),
  M(
    "factor-quadratics",
    "Factoring quadratics",
    "algebra",
    [9, 10],
    ["A-SSE"],
    ["expand-binomials"],
  ),
  M(
    "quadratic-equations",
    "Solving quadratic equations",
    "algebra",
    [9, 11],
    ["A-REI", "A-SSE"],
    ["factor-quadratics"],
  ),
  M(
    "right-triangle-trig",
    "Right-triangle trigonometry",
    "trigonometry",
    [9, 11],
    ["G-SRT"],
    ["pythagorean-theorem", "proportions"],
  ),
  M(
    "exponential-growth",
    "Exponential growth and decay",
    "functions-and-sequences",
    [9, 12],
    ["F-LE", "A-SSE"],
    ["percent-change", "exponents"],
  ),
  M(
    "logarithms",
    "Logarithms",
    "functions-and-sequences",
    [10, 12],
    ["F-LE", "F-BF"],
    ["exponents", "exponential-growth"],
  ),
  M(
    "counting-principles",
    "Permutations and combinations",
    "statistics-and-probability",
    [10, 12],
    ["S-CP"],
    ["probability", "multiplication-facts"],
  ),
  M(
    "derivatives-power-rule",
    "Derivatives with the power rule",
    "calculus",
    [11, 12],
    [],
    ["exponents", "linear-functions", "slope"],
  ),

  // English and reading
  E("short-vowels", "Short vowel sounds", "phonics", [0, 1], ["RF.K", "RF.1"]),
  E(
    "digraphs-and-blends",
    "Digraphs and blends",
    "phonics",
    [1, 2],
    ["RF.1", "RF.2"],
    ["short-vowels"],
  ),
  E("magic-e", "Silent e (magic e)", "phonics", [1, 2], ["RF.1", "RF.2"], ["short-vowels"]),
  E("antonyms", "Antonyms", "vocabulary", [0, 10], ["L.K", "L.4"]),
  E("synonyms", "Synonyms", "vocabulary", [1, 10], ["L.1", "L.5"], ["antonyms"]),
  E("parts-of-speech", "Parts of speech", "grammar", [1, 8], ["L.1", "L.3", "L.5"]),
  E(
    "grammar-usage",
    "Grammar and punctuation",
    "grammar",
    [1, 10],
    ["L.1", "L.2", "L.4", "L.7"],
    ["parts-of-speech"],
  ),
  E(
    "spelling",
    "Spelling",
    "spelling",
    [1, 9],
    ["L.2", "RF.2", "RF.3"],
    ["digraphs-and-blends", "magic-e"],
  ),
  E("us-uk-spelling", "American and British spelling", "spelling", [3, 8], ["L.2"], ["spelling"]),
];

const BY_ID = new Map(TOPIC_MAP.map((t) => [t.id, t]));

export function getCurriculumTopic(id: string): CurriculumTopic {
  const t = BY_ID.get(id);
  if (!t) throw new Error(`Unknown curriculum topic "${id}"`);
  return t;
}

/** Strand names used by each system, for labelling our strands (estimates, see file header). */
export const STRAND_LABELS: Record<SystemId, Record<string, string>> = {
  us: {
    "counting-and-place-value": "Number & Operations in Base Ten",
    "addition-and-subtraction": "Operations & Algebraic Thinking",
    "multiplication-and-division": "Operations & Algebraic Thinking",
    fractions: "Number & Operations—Fractions",
    "decimals-and-percentages": "Number System / Ratios & Proportional Relationships",
    "ratio-and-proportion": "Ratios & Proportional Relationships",
    "number-theory": "The Number System / Expressions & Equations",
    algebra: "Expressions & Equations / Algebra",
    "functions-and-sequences": "Functions",
    geometry: "Geometry",
    measurement: "Measurement & Data",
    "statistics-and-probability": "Statistics & Probability",
    trigonometry: "Geometry (Similarity, Right Triangles & Trigonometry)",
    calculus: "Calculus (beyond the Common Core)",
    phonics: "Reading: Foundational Skills",
    vocabulary: "Language: Vocabulary",
    grammar: "Language: Conventions",
    spelling: "Language: Conventions (spelling)",
  },
  england: {
    "counting-and-place-value": "Number – number and place value",
    "addition-and-subtraction": "Number – addition and subtraction",
    "multiplication-and-division": "Number – multiplication and division",
    fractions: "Number – fractions",
    "decimals-and-percentages": "Number – fractions (including decimals and percentages)",
    "ratio-and-proportion": "Ratio and proportion",
    "number-theory": "Number",
    algebra: "Algebra",
    "functions-and-sequences": "Algebra",
    geometry: "Geometry and measures",
    measurement: "Measurement",
    "statistics-and-probability": "Statistics / Probability",
    trigonometry: "Geometry and measures",
    calculus: "A level mathematics (differentiation)",
    phonics: "Reading – word reading",
    vocabulary: "Vocabulary, grammar and punctuation",
    grammar: "Vocabulary, grammar and punctuation",
    spelling: "Writing – transcription (spelling)",
  },
  canada: {
    "counting-and-place-value": "Number",
    "addition-and-subtraction": "Number",
    "multiplication-and-division": "Number",
    fractions: "Number",
    "decimals-and-percentages": "Number",
    "ratio-and-proportion": "Number / Financial literacy",
    "number-theory": "Number",
    algebra: "Algebra",
    "functions-and-sequences": "Algebra (patterns and relations)",
    geometry: "Spatial sense / Geometry",
    measurement: "Measurement",
    "statistics-and-probability": "Data",
    trigonometry: "Trigonometry",
    calculus: "Calculus",
    phonics: "Reading (foundations)",
    vocabulary: "Language",
    grammar: "Language (conventions)",
    spelling: "Writing (spelling)",
  },
  australia: {
    "counting-and-place-value": "Number",
    "addition-and-subtraction": "Number",
    "multiplication-and-division": "Number",
    fractions: "Number",
    "decimals-and-percentages": "Number",
    "ratio-and-proportion": "Number / Algebra",
    "number-theory": "Number",
    algebra: "Algebra",
    "functions-and-sequences": "Algebra",
    geometry: "Space / Measurement",
    measurement: "Measurement",
    "statistics-and-probability": "Statistics / Probability",
    trigonometry: "Measurement (Year 9–10 trigonometry)",
    calculus: "Senior secondary mathematics",
    phonics: "Literacy (phonic and word knowledge)",
    vocabulary: "Language",
    grammar: "Language",
    spelling: "Literacy (spelling)",
  },
  ib: {
    "counting-and-place-value": "Number",
    "addition-and-subtraction": "Number",
    "multiplication-and-division": "Number",
    fractions: "Number",
    "decimals-and-percentages": "Number",
    "ratio-and-proportion": "Number / Algebra",
    "number-theory": "Number",
    algebra: "Algebra",
    "functions-and-sequences": "Algebra / Functions",
    geometry: "Geometry and trigonometry",
    measurement: "Measurement",
    "statistics-and-probability": "Statistics and probability",
    trigonometry: "Geometry and trigonometry",
    calculus: "Calculus (DP)",
    phonics: "Language",
    vocabulary: "Language",
    grammar: "Language",
    spelling: "Language",
  },
};

export interface Placement {
  system: SystemId;
  from: string;
  to: string;
  strand: string;
  method: "typical-us-placement" | "age-equivalent-estimate";
}

/** Where a topic typically falls in a given system. Non-US placements are age-equivalent estimates. */
export function placeTopic(topicId: string, system: SystemId): Placement {
  const t = getCurriculumTopic(topicId);
  const grades = SYSTEMS[system].grades;
  const byUs = (g: number) =>
    grades.find((x) => x.usGradeByAge === g) ??
    (g > 12 ? grades[grades.length - 1] : (grades.find((x) => x.usGradeByAge >= 0) ?? grades[0]));
  return {
    system,
    from: byUs(t.usGrades[0])?.label ?? "",
    to: byUs(t.usGrades[1])?.label ?? "",
    strand: STRAND_LABELS[system][t.strand] ?? t.strand,
    method: system === "us" ? "typical-us-placement" : "age-equivalent-estimate",
  };
}

/** Topics for a grade level in any system (matched by typical age). */
export function topicsForGradeLevel(
  system: SystemId,
  code: string,
  subject?: Subject,
): CurriculumTopic[] {
  const level = SYSTEMS[system].grades.find((g) => g.code.toLowerCase() === code.toLowerCase());
  if (!level) throw new Error(`Unknown grade "${code}" in ${system}`);
  const g = Math.max(0, Math.min(12, level.usGradeByAge));
  return TOPIC_MAP.filter(
    (t) => g >= t.usGrades[0] && g <= t.usGrades[1] && (!subject || t.subject === subject),
  );
}

/** Prerequisites first (topological order), then by grade. Throws on a cycle. */
export function orderTopics(ids: readonly string[]): string[] {
  const wanted = new Set(ids);
  const out: string[] = [];
  const state = new Map<string, "visiting" | "done">();
  const visit = (id: string) => {
    if (state.get(id) === "done") return;
    if (state.get(id) === "visiting") throw new Error(`Prerequisite cycle at "${id}"`);
    state.set(id, "visiting");
    for (const p of getCurriculumTopic(id).prerequisites) if (wanted.has(p)) visit(p);
    state.set(id, "done");
    out.push(id);
  };
  [...ids]
    .sort((a, b) => getCurriculumTopic(a).usGrades[0] - getCurriculumTopic(b).usGrades[0])
    .forEach(visit);
  return out;
}

/** Every topic that must come before `id`, nearest first. */
export function prerequisiteChain(id: string): string[] {
  const seen = new Set<string>();
  const queue = [...getCurriculumTopic(id).prerequisites];
  while (queue.length) {
    const next = queue.shift() as string;
    if (seen.has(next)) continue;
    seen.add(next);
    queue.push(...getCurriculumTopic(next).prerequisites);
  }
  return [...seen];
}

/** Topics that list `id` as a prerequisite (what to learn next). */
export function nextTopics(id: string): CurriculumTopic[] {
  return TOPIC_MAP.filter((t) => t.prerequisites.includes(id));
}
