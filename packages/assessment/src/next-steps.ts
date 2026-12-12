/**
 * Optional "next steps" for parents, built from an assessment result.
 *
 * What it gives a parent: what the gaps mean in plain words, free practice
 * suggestions (topic links into the open demo practice), and, ONLY when the
 * integrator turns it on, one clearly labelled link to book a free 45-minute
 * assessment with a TaleemSquare teacher.
 *
 * Rules this module enforces:
 * - The tutoring link is OFF by default. Nothing is added unless
 *   `tutoringHelp: { enabled: true }` is passed.
 * - Links only ever go to pages in VERIFIED_PATHS (checked against the live
 *   taleemsquare.com sitemap on 11 Dec 2026). A path that is not on the list
 *   falls back to the home page.
 * - Nothing about the child is put in a URL: no name, answers, scores or
 *   skills. The only things that vary are the page path (subject, grade and
 *   country, which the integrator already knows) and the campaign tags.
 * - Nothing is sent anywhere. This module builds strings; the parent decides
 *   whether to click.
 */
import { getEnglishActivity, getPassage } from "@taleemsquare/english-tools";
import { hasTopic } from "@taleemsquare/math-engine";
import type { AssessmentResult, SkillResult } from "./session.js";

export const SITE = "https://taleemsquare.com";

/** Where the free practice links point (the open demo site, no sign-in, no tracking). */
export const PRACTICE_BASE_URL = "https://taleemsquare.github.io/k12-learning-tools/embed.html";

/** Live taleemsquare.com pages this package may link to. Never link to a path that is not in this list. */
export const VERIFIED_PATHS = [
  "/",
  "/pricing",
  "/free-math-assessment",
  "/contact",
  "/tutors",
  "/child-safety",
  "/faq",
  "/about",
  "/privacy-policy",
  "/refund-policy",
  "/online-math-tutoring",
  "/elementary-math-tutoring",
  "/middle-school-math-tutoring",
  "/high-school-math-tutoring",
  "/algebra-tutoring",
  "/pre-algebra-tutoring",
  "/algebra-2-tutoring",
  "/geometry-tutoring",
  "/precalculus-tutoring",
  "/calculus-tutoring",
  "/fractions-tutoring",
  "/multiplication-tutoring",
  "/homeschool-math-tutoring",
  "/integrated-math-tutoring",
  "/math-catch-up-tutoring",
  "/kindergarten-math-tutoring",
  "/1st-grade-math-tutoring",
  "/2nd-grade-math-tutoring",
  "/3rd-grade-math-tutoring",
  "/4th-grade-math-tutoring",
  "/5th-grade-math-tutoring",
  "/6th-grade-math-tutoring",
  "/7th-grade-math-tutoring",
  "/8th-grade-math-tutoring",
  "/9th-grade-math-tutoring",
  "/10th-grade-math-tutoring",
  "/11th-grade-math-tutoring",
  "/12th-grade-math-tutoring",
  "/online-reading-tutoring",
  "/reading-comprehension-tutoring",
  "/phonics-tutoring",
  "/grammar-tutoring",
  "/vocabulary-tutoring",
  "/essay-writing-tutoring",
  "/high-school-english-tutoring",
  "/kindergarten-reading-tutoring",
  "/1st-grade-reading-tutoring",
  "/2nd-grade-reading-tutoring",
  "/3rd-grade-reading-tutoring",
  "/4th-grade-reading-tutoring",
  "/5th-grade-reading-tutoring",
  "/6th-grade-reading-tutoring",
  "/7th-grade-reading-tutoring",
  "/8th-grade-reading-tutoring",
  "/9th-grade-reading-tutoring",
  "/10th-grade-reading-tutoring",
  "/us",
  "/uk",
  "/ca",
  "/au",
  "/ae",
  "/gcse-maths-tutoring",
  "/a-level-maths-tutoring",
  "/ks2-maths-tutoring",
  "/ks3-maths-tutoring",
  "/naplan-numeracy-tutoring",
  "/year-2-maths-tutoring-uk",
  "/year-3-maths-tutoring-uk",
  "/year-4-maths-tutoring-uk",
  "/year-5-maths-tutoring-uk",
  "/year-6-maths-tutoring-uk",
  "/year-7-maths-tutoring-uk",
  "/year-8-maths-tutoring-uk",
  "/year-9-maths-tutoring-uk",
  "/year-10-maths-tutoring-uk",
  "/year-1-maths-tutoring-australia",
  "/year-2-maths-tutoring-australia",
  "/year-3-maths-tutoring-australia",
  "/year-4-maths-tutoring-australia",
  "/year-5-maths-tutoring-australia",
  "/year-6-maths-tutoring-australia",
  "/year-7-maths-tutoring-australia",
  "/year-8-maths-tutoring-australia",
  "/year-9-maths-tutoring-australia",
  "/math-worksheets",
  "/english-worksheets",
  "/math-skill-checks",
  "/english-skill-checks",
] as const;

export type VerifiedPath = (typeof VERIFIED_PATHS)[number];
const VERIFIED = new Set<string>(VERIFIED_PATHS);
export const isVerifiedPath = (path: string): path is VerifiedPath => VERIFIED.has(path);

export type Country = "US" | "UK" | "CA" | "AU" | "AE";

/** What the parent wants help with. Chosen by the parent or integrator, never read from a child's answers. */
export type Concern =
  | "math-general"
  | "fractions"
  | "multiplication"
  | "algebra"
  | "geometry"
  | "high-school-math"
  | "integrated-math"
  | "exam-prep"
  | "catch-up"
  | "reading-general"
  | "reading-comprehension"
  | "phonics"
  | "grammar"
  | "vocabulary"
  | "writing"
  | "homeschool";

const ORD = (g: number) =>
  `${g}${g % 100 >= 11 && g % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][g % 10] ?? "th")}`;

function pick(...candidates: Array<string | undefined>): VerifiedPath {
  for (const c of candidates) if (c && VERIFIED.has(c)) return c as VerifiedPath;
  return "/";
}

/**
 * The most relevant existing tutoring page for what the parent chose.
 * Topic pages first, then the grade or year page for the family's country,
 * then the country page, then the general page. `grade` is the US grade (K = 0).
 */
export function tutoringPath(concern: Concern, grade: number, country: Country): VerifiedPath {
  const ukYear = grade + 1;
  const mathGrade =
    country === "UK"
      ? pick(
          `/year-${ukYear}-maths-tutoring-uk`,
          ukYear >= 10 && ukYear <= 11 ? "/gcse-maths-tutoring" : undefined,
          ukYear >= 12 ? "/a-level-maths-tutoring" : undefined,
          "/uk",
        )
      : country === "AU"
        ? pick(grade >= 1 ? `/year-${grade}-maths-tutoring-australia` : undefined, "/au")
        : country === "CA"
          ? "/ca"
          : country === "AE"
            ? "/ae"
            : pick(
                grade === 0 ? "/kindergarten-math-tutoring" : `/${ORD(grade)}-grade-math-tutoring`,
                "/online-math-tutoring",
              );
  const readingGrade =
    country === "US"
      ? pick(
          grade === 0 ? "/kindergarten-reading-tutoring" : `/${ORD(grade)}-grade-reading-tutoring`,
          grade >= 11 ? "/high-school-english-tutoring" : undefined,
          "/online-reading-tutoring",
        )
      : "/online-reading-tutoring";

  switch (concern) {
    case "fractions":
      return grade <= 6 ? "/fractions-tutoring" : mathGrade;
    case "multiplication":
      return grade <= 5 ? "/multiplication-tutoring" : mathGrade;
    case "algebra":
      return grade >= 11
        ? "/algebra-2-tutoring"
        : grade >= 8
          ? "/algebra-tutoring"
          : grade >= 6
            ? "/pre-algebra-tutoring"
            : mathGrade;
    case "geometry":
      return grade >= 8 ? "/geometry-tutoring" : mathGrade;
    case "high-school-math":
      return country === "UK" ? mathGrade : "/high-school-math-tutoring";
    case "integrated-math":
      return "/integrated-math-tutoring";
    case "exam-prep":
      if (country === "UK")
        return ukYear >= 10
          ? "/gcse-maths-tutoring"
          : ukYear >= 7
            ? "/ks3-maths-tutoring"
            : "/ks2-maths-tutoring";
      if (country === "AU") return "/naplan-numeracy-tutoring";
      return mathGrade;
    case "catch-up":
      return "/math-catch-up-tutoring";
    case "homeschool":
      return "/homeschool-math-tutoring";
    case "math-general":
      return mathGrade;
    case "reading-comprehension":
      return "/reading-comprehension-tutoring";
    case "phonics":
      return "/phonics-tutoring";
    case "grammar":
      return "/grammar-tutoring";
    case "vocabulary":
      return "/vocabulary-tutoring";
    case "writing":
      return "/essay-writing-tutoring";
    case "reading-general":
      return readingGrade;
  }
}

/** Where "Book a free assessment" goes: the math booking page, or the reading page (its form handles English). */
export function bookingPath(subject: "math" | "english"): VerifiedPath {
  return subject === "math" ? "/free-math-assessment" : "/online-reading-tutoring";
}

export interface TutoringHelpOptions {
  /** Must be true to show any tutoring link. Default: false. */
  enabled?: boolean;
  /** Who is showing the link, e.g. "npm", "widget", "github", "my_school_site". Lowercased, letters, digits and underscores only. Default "npm". */
  utmSource?: string;
  /** Default "referral". */
  utmMedium?: string;
  /** Default "opensource_widgets". */
  utmCampaign?: string;
  /** Which screen or tool, e.g. "demo_readiness_checker". Default "next_steps". */
  utmContent?: string;
  /** The family's school system, used to pick the closest page. Default "US". */
  country?: Country;
  /** Optional topic the parent chose (for example from a menu). Never taken from the child's answers. */
  concern?: Concern;
}

export interface NextStepsOptions {
  tutoringHelp?: TutoringHelpOptions;
  /** Base URL of the free practice page. Default: the open demo site. */
  practiceBaseUrl?: string;
  /** Maximum number of practice suggestions. Default 3. */
  maxPractice?: number;
}

export interface PracticeSuggestion {
  /** Skill label, e.g. "Add fractions with unlike denominators". */
  label: string;
  /** "Needs practice" or "Developing". */
  band: "needs-practice" | "developing";
  /** Link to the free practice. Contains only a topic or passage ID, never anything about the child. */
  url: string;
}

export interface TutoringLink {
  label: string;
  url: string;
  path: VerifiedPath;
  /** Always "nofollow noopener" so the link passes no ranking signal and gives the page no access to yours. */
  rel: "nofollow noopener";
  /** Plain statement shown next to the link so the parent knows who is behind it. */
  disclosure: string;
}

export interface NextStepsSection {
  heading: string;
  /** What the gaps mean, in plain words. */
  meaning: string[];
  practiceHeading: string;
  practice: PracticeSuggestion[];
  /** Null unless the integrator set tutoringHelp.enabled to true. */
  tutoringLink: TutoringLink | null;
}

export const TUTORING_LINK_LABEL = "Book a free 45-minute assessment with a TaleemSquare teacher";
export const TUTORING_DISCLOSURE =
  "This link is optional. It goes to TaleemSquare, the company that publishes these free tools. The practice above stays free whatever you choose.";

const cleanTag = (value: string | undefined, fallback: string): string => {
  const v = (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return v || fallback;
};

/** Builds a verified taleemsquare.com URL with campaign tags only. Throws for a path that is not verified. */
export function leadUrl(
  path: string,
  tags: Pick<TutoringHelpOptions, "utmSource" | "utmMedium" | "utmCampaign" | "utmContent"> = {},
): string {
  if (!VERIFIED.has(path)) throw new Error(`Unverified path ${path}`);
  const q = new URLSearchParams({
    utm_source: cleanTag(tags.utmSource, "npm"),
    utm_medium: cleanTag(tags.utmMedium, "referral"),
    utm_campaign: cleanTag(tags.utmCampaign, "opensource_widgets"),
    utm_content: cleanTag(tags.utmContent, "next_steps"),
  });
  return `${SITE}${path}?${q.toString()}`;
}

/** The tutoring link, or null when the integrator has not turned it on. */
export function tutoringLinkFor(
  result: Pick<AssessmentResult, "subject" | "grade">,
  help: TutoringHelpOptions | undefined,
): TutoringLink | null {
  if (!help || help.enabled !== true) return null;
  const path = help.concern
    ? tutoringPath(help.concern, result.grade, help.country ?? "US")
    : bookingPath(result.subject);
  return {
    label: TUTORING_LINK_LABEL,
    url: leadUrl(path, help),
    path,
    rel: "nofollow noopener",
    disclosure: TUTORING_DISCLOSURE,
  };
}

function practiceUrl(skill: SkillResult, base: string): string | null {
  const u = new URL(base);
  if (skill.source === "math") {
    if (!hasTopic(skill.skill)) return null;
    u.searchParams.set("w", "ts-math-practice");
    u.searchParams.set("topic", skill.skill);
  } else if (skill.source === "passage") {
    try {
      getPassage(skill.skill);
    } catch {
      return null;
    }
    u.searchParams.set("w", "ts-reading-quiz");
    u.searchParams.set("passage", skill.skill);
  } else {
    try {
      getEnglishActivity(skill.skill);
    } catch {
      return null;
    }
    u.searchParams.set("w", "ts-english-practice");
    u.searchParams.set("activity", skill.skill);
  }
  return u.toString();
}

/**
 * The parent "next steps" section for a finished check. Pure data: render it
 * yourself or let @taleemsquare/report-generator and the widgets do it.
 */
export function buildNextSteps(
  result: AssessmentResult,
  options: NextStepsOptions = {},
): NextStepsSection {
  const base = options.practiceBaseUrl ?? PRACTICE_BASE_URL;
  const max = Math.max(0, Math.min(options.maxPractice ?? 3, 6));
  const order = { "needs-practice": 0, developing: 1 } as const;
  const gaps = result.skills
    .filter(
      (s): s is SkillResult & { band: "needs-practice" | "developing" } =>
        s.band === "needs-practice" || s.band === "developing",
    )
    .sort((a, b) => order[a.band] - order[b.band]);
  const practice: PracticeSuggestion[] = [];
  for (const g of gaps) {
    if (practice.length >= max) break;
    const url = practiceUrl(g, base);
    if (url) practice.push({ label: g.label, band: g.band, url });
  }
  const meaning: string[] = [];
  if (result.totalAttempted === 0) {
    meaning.push(
      "No questions were answered, so there is nothing to read into yet. Try the check again when your child is ready.",
    );
  } else if (gaps.length === 0) {
    meaning.push(
      "No skill came out as a gap on these questions. Keep practising a little and often, and try some topics from the next grade.",
    );
  } else {
    meaning.push(
      'A skill marked "Needs practice" means most answers on it were not right yet today. "Developing" means some were right and some were not. These are places to practise, not a judgement of your child\'s ability.',
    );
    meaning.push(
      "A short check can be thrown off by tiredness, nerves or one tricky question. If a gap shows up again after a few weeks of practice, talk to your child's teacher.",
    );
  }
  return {
    heading: "Next steps for parents",
    meaning,
    practiceHeading: "Free practice to try",
    practice,
    tutoringLink: tutoringLinkFor(result, options.tutoringHelp),
  };
}
