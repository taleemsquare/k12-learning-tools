/**
 * Parent decision tools. They give balanced, general information and never
 * assume that paid tutoring is the answer: free options (the class teacher,
 * school support, home practice, libraries) always come first. No prices are
 * built in; families enter the prices they have been quoted.
 */

export interface SupportQuestion {
  id: string;
  question: string;
  options: Array<{ label: string; points: 0 | 1 | 2 | 3 }>;
}

/** Questions for "Does my child need extra math (or reading) support?" */
export const SUPPORT_QUESTIONS: readonly SupportQuestion[] = [
  {
    id: "homework",
    question: "How often does homework in this subject end in frustration or tears?",
    options: [
      { label: "Rarely or never", points: 0 },
      { label: "Sometimes", points: 1 },
      { label: "Most weeks", points: 2 },
      { label: "Almost every time", points: 3 },
    ],
  },
  {
    id: "grades",
    question: "How have recent school reports or test results looked in this subject?",
    options: [
      { label: "At or above the expected level", points: 0 },
      { label: "Slightly below in a few areas", points: 1 },
      { label: "Below in several areas", points: 2 },
      { label: "Well below, and falling further", points: 3 },
    ],
  },
  {
    id: "basics",
    question:
      "Does your child struggle with skills from earlier years (for example times tables, or reading common words)?",
    options: [
      { label: "No", points: 0 },
      { label: "A little", points: 1 },
      { label: "Quite a lot", points: 2 },
      { label: "Yes, many earlier skills", points: 3 },
    ],
  },
  {
    id: "confidence",
    question: "How does your child talk about the subject?",
    options: [
      { label: "Positively or neutrally", points: 0 },
      { label: "Some worry before tests", points: 1 },
      { label: "Often says “I'm bad at this”", points: 2 },
      { label: "Avoids it or gets very anxious", points: 3 },
    ],
  },
  {
    id: "teacher",
    question: "Has a teacher raised concerns about progress?",
    options: [
      { label: "No", points: 0 },
      { label: "Mentioned it once", points: 1 },
      { label: "Yes, more than once", points: 2 },
      { label: "Yes, and suggested extra help", points: 3 },
    ],
  },
  {
    id: "duration",
    question: "How long have you noticed the difficulty?",
    options: [
      { label: "Not a concern", points: 0 },
      { label: "A few weeks", points: 1 },
      { label: "A term or semester", points: 2 },
      { label: "A year or more", points: 3 },
    ],
  },
];

export type SupportLevel = "on-track" | "light-practice" | "talk-to-school" | "structured-support";

export interface SupportOption {
  title: string;
  cost: "free" | "low" | "varies";
  description: string;
}

export interface SupportResult {
  level: SupportLevel;
  score: number;
  maxScore: number;
  headline: string;
  summary: string;
  options: SupportOption[];
  note: string;
}

const FREE_OPTIONS: Record<string, SupportOption> = {
  teacher: {
    title: "Talk to the class teacher",
    cost: "free",
    description:
      "Ask which skills to focus on and whether the school offers catch-up groups, homework clubs or learning support.",
  },
  home: {
    title: "Short home practice",
    cost: "free",
    description:
      "10–15 minutes, three or four times a week, on one skill at a time. Free printable worksheets and practice checks are enough to start.",
  },
  library: {
    title: "Library and community programmes",
    cost: "free",
    description:
      "Many public libraries and community centres run free homework help or reading programmes.",
  },
  peer: {
    title: "Study with a friend or sibling",
    cost: "free",
    description: "Explaining a topic to someone else is one of the best ways to learn it.",
  },
};

const PAID_OPTIONS: SupportOption[] = [
  {
    title: "Small-group classes",
    cost: "varies",
    description:
      "Structured lessons with a few other students; lower cost per hour than one-to-one.",
  },
  {
    title: "One-to-one tutoring (online or in person)",
    cost: "varies",
    description:
      "Lessons built around your child's gaps. Ask about qualifications, safety and safeguarding, progress reports and a trial or refund policy before committing.",
  },
];

/**
 * Scores the support questionnaire. Answers map question ID to the chosen
 * option index. Unanswered questions are ignored.
 */
export function supportChecker(
  answers: Readonly<Record<string, number>>,
  subject = "math",
): SupportResult {
  let score = 0;
  let max = 0;
  for (const q of SUPPORT_QUESTIONS) {
    const idx = answers[q.id];
    if (idx === undefined) continue;
    const opt = q.options[idx];
    if (!opt) throw new RangeError(`Invalid answer ${idx} for "${q.id}"`);
    score += opt.points;
    max += 3;
  }
  if (max === 0) throw new RangeError("Answer at least one question");
  const ratio = score / max;
  // Strong single signals count even when the total is low.
  const teacherFlag = answers.teacher === 3;
  const anxietyFlag = answers.confidence === 3;
  let level: SupportLevel =
    ratio < 0.2
      ? "on-track"
      : ratio < 0.45
        ? "light-practice"
        : ratio < 0.7
          ? "talk-to-school"
          : "structured-support";
  if ((teacherFlag || anxietyFlag) && level === "on-track") level = "light-practice";
  if (teacherFlag && level === "light-practice") level = "talk-to-school";

  const content: Record<SupportLevel, Pick<SupportResult, "headline" | "summary" | "options">> = {
    "on-track": {
      headline: "Your child seems to be on track",
      summary: `Nothing here suggests your child needs extra ${subject} support right now. Keep encouraging curiosity and regular practice.`,
      options: [FREE_OPTIONS.home as SupportOption, FREE_OPTIONS.peer as SupportOption],
    },
    "light-practice": {
      headline: "A little extra practice at home may help",
      summary: `There are some signs of difficulty. Short, regular practice on the specific skills that feel hard usually helps. A free skills check can show where to start.`,
      options: [
        FREE_OPTIONS.home as SupportOption,
        FREE_OPTIONS.teacher as SupportOption,
        FREE_OPTIONS.library as SupportOption,
      ],
    },
    "talk-to-school": {
      headline: "Talk to your child's teacher first",
      summary: `Several answers point to gaps that are worth discussing with the school. The teacher can tell you what support is already available and what to focus on at home.`,
      options: [
        FREE_OPTIONS.teacher as SupportOption,
        FREE_OPTIONS.home as SupportOption,
        FREE_OPTIONS.library as SupportOption,
        PAID_OPTIONS[0] as SupportOption,
      ],
    },
    "structured-support": {
      headline: "Structured support could make a real difference",
      summary: `Your answers suggest ongoing difficulty. Start with the school, and consider regular, structured help such as a school intervention group, a small group class or a tutor, alongside short home practice.`,
      options: [
        FREE_OPTIONS.teacher as SupportOption,
        ...PAID_OPTIONS,
        FREE_OPTIONS.home as SupportOption,
      ],
    },
  };
  return {
    level,
    score,
    maxScore: max,
    ...content[level],
    note: "This questionnaire gives general guidance only. It is not a test or a diagnosis. If you are worried about a possible learning difference, speak to the school or a qualified professional.",
  };
}

export interface CostInput {
  pricePerSession: number;
  sessionsPerWeek: number;
  /** Minutes per session, used for the hourly rate. */
  minutesPerSession: number;
  /** Weeks of lessons per year (school-year tutoring is often 36–40). */
  weeksPerYear: number;
  /** One-off fees (registration, materials) per year. */
  oneOffFees?: number;
}

export interface CostResult {
  perWeek: number;
  perMonth: number;
  perYear: number;
  perHour: number;
  sessionsPerYear: number;
  notes: string[];
}

const money = (n: number) => Math.round(n * 100) / 100;

/** Tutoring cost calculator. Uses only the prices the family enters. */
export function tutoringCost(input: CostInput): CostResult {
  const { pricePerSession, sessionsPerWeek, minutesPerSession, weeksPerYear } = input;
  if (
    !(pricePerSession >= 0) ||
    !(sessionsPerWeek > 0) ||
    !(minutesPerSession > 0) ||
    !(weeksPerYear > 0 && weeksPerYear <= 52)
  ) {
    throw new RangeError(
      "Enter a price of 0 or more, at least one session a week, a session length, and 1 to 52 weeks a year",
    );
  }
  const perWeek = pricePerSession * sessionsPerWeek;
  const fees = input.oneOffFees ?? 0;
  const perYear = perWeek * weeksPerYear + fees;
  return {
    perWeek: money(perWeek),
    perMonth: money(perYear / 12),
    perYear: money(perYear),
    perHour: money(pricePerSession / (minutesPerSession / 60)),
    sessionsPerYear: sessionsPerWeek * weeksPerYear,
    notes: [
      "Monthly cost is the yearly total spread over 12 months; providers that bill by calendar month may charge differently in months with five weeks.",
      "Compare hourly rates, not session prices, when session lengths differ.",
      "Ask what is included: progress reports, homework support, rescheduling and refunds.",
    ],
  };
}

/** How many sessions a monthly budget covers. */
export function tutoringBudget(input: { monthlyBudget: number; pricePerSession: number }): {
  sessionsPerMonth: number;
  sessionsPerWeek: number;
  leftover: number;
  suggestion: string;
} {
  const { monthlyBudget, pricePerSession } = input;
  if (!(monthlyBudget >= 0) || !(pricePerSession > 0))
    throw new RangeError("Enter a budget of 0 or more and a price per session above 0");
  const sessionsPerMonth = Math.floor(monthlyBudget / pricePerSession);
  const sessionsPerWeek = Math.floor((sessionsPerMonth * 12) / 52);
  const leftover = money(monthlyBudget - sessionsPerMonth * pricePerSession);
  const suggestion =
    sessionsPerWeek >= 2
      ? "Two sessions a week is a common rhythm for steady progress."
      : sessionsPerWeek === 1
        ? "One session a week works well when paired with short practice at home between sessions."
        : "This budget covers fewer than one session a week. Free options (school support, home practice, library programmes) or small-group classes may stretch it further.";
  return { sessionsPerMonth, sessionsPerWeek, leftover, suggestion };
}

export interface FormatInfo {
  format: string;
  goodFor: string[];
  watchOutFor: string[];
}

/** Balanced comparison of support formats. General information, no prices. */
export const SUPPORT_FORMATS: readonly FormatInfo[] = [
  {
    format: "Class teacher and school support",
    goodFor: [
      "Free",
      "Knows exactly what is taught in class",
      "Can arrange in-school interventions",
    ],
    watchOutFor: ["Limited time per child", "Availability varies by school"],
  },
  {
    format: "Home practice with free resources",
    goodFor: ["Free or low cost", "Flexible timing", "Builds habits"],
    watchOutFor: ["Needs a parent's time and confidence", "Hard to spot the root cause of a gap"],
  },
  {
    format: "Learning apps",
    goodFor: ["Engaging practice", "Instant feedback"],
    watchOutFor: [
      "Quality varies",
      "Can become screen time without real learning",
      "Rarely explains misconceptions in depth",
    ],
  },
  {
    format: "Small-group classes",
    goodFor: ["Lower cost per hour than one-to-one", "Learning alongside peers"],
    watchOutFor: ["Less personalised", "Pace is set for the group"],
  },
  {
    format: "Learning centres",
    goodFor: ["Structured programme", "Regular routine"],
    watchOutFor: [
      "Travel time",
      "Often fixed curriculum rather than your child's gaps",
      "Contracts or registration fees",
    ],
  },
  {
    format: "One-to-one online tutoring",
    goodFor: ["Fully personalised", "No travel", "Flexible scheduling across time zones"],
    watchOutFor: [
      "Needs a reliable internet connection",
      "Check tutor vetting, safeguarding and recordings policy",
      "Costs more per hour than group options",
    ],
  },
  {
    format: "One-to-one in-person tutoring",
    goodFor: ["Fully personalised", "Face-to-face rapport"],
    watchOutFor: [
      "Travel and scheduling",
      "Fewer tutors to choose from locally",
      "Check background checks",
    ],
  },
];

/** A practical checklist for supporting learning at home. */
export const PARENT_CHECKLIST: readonly string[] = [
  "Ask the teacher which two or three skills matter most this term.",
  "Set a regular, short practice time (10–15 minutes) rather than long sessions.",
  "Practise one skill at a time and mix in a few review questions.",
  "Ask your child to explain their thinking out loud.",
  "Praise effort and strategies, not just right answers.",
  "Read together or separately every day, including non-fiction.",
  "Keep a simple record of what was practised and what felt hard.",
  "Check progress every few weeks and adjust the plan.",
  "Keep personal information (name, school, photos) out of free online tools unless you trust how it is stored.",
];
