import { describe, expect, it } from "vitest";
import {
  type AssessmentResult,
  AssessmentSession,
  bookingPath,
  buildNextSteps,
  type Concern,
  type Country,
  gradeCheck,
  gradeDiagnostic,
  isVerifiedPath,
  leadUrl,
  TUTORING_LINK_LABEL,
  tutoringPath,
  VERIFIED_PATHS,
} from "../src/index.js";
import * as sub from "../src/next-steps.js";

function run(subject: "math" | "english", grade: number, right: boolean): AssessmentResult {
  const s = new AssessmentSession(gradeDiagnostic(subject, grade, "short"), "n");
  while (!s.isComplete) {
    const q = s.current();
    if (!q) break;
    s.answer(right ? q.answer : "definitely wrong");
  }
  return s.result();
}

const CONCERNS: Concern[] = [
  "math-general",
  "fractions",
  "multiplication",
  "algebra",
  "geometry",
  "high-school-math",
  "integrated-math",
  "exam-prep",
  "catch-up",
  "reading-general",
  "reading-comprehension",
  "phonics",
  "grammar",
  "vocabulary",
  "writing",
  "homeschool",
];
const COUNTRIES: Country[] = ["US", "UK", "CA", "AU", "AE"];

describe("verified paths", () => {
  it("has no duplicates and every path starts with a slash and has no query", () => {
    expect(new Set(VERIFIED_PATHS).size).toBe(VERIFIED_PATHS.length);
    for (const p of VERIFIED_PATHS) expect(p).toMatch(/^\/[a-z0-9-]*$/);
  });
  it("routes every concern, grade and country to a verified path", () => {
    for (const c of CONCERNS)
      for (const country of COUNTRIES)
        for (let g = 0; g <= 12; g++)
          expect(isVerifiedPath(tutoringPath(c, g, country)), `${c} ${country} ${g}`).toBe(true);
    expect(bookingPath("math")).toBe("/free-math-assessment");
    expect(bookingPath("english")).toBe("/online-reading-tutoring");
  });
  it("picks grade pages where they exist", () => {
    expect(tutoringPath("math-general", 5, "US")).toBe("/5th-grade-math-tutoring");
    expect(tutoringPath("math-general", 5, "UK")).toBe("/year-6-maths-tutoring-uk");
    expect(tutoringPath("math-general", 5, "AU")).toBe("/year-5-maths-tutoring-australia");
    expect(tutoringPath("math-general", 5, "CA")).toBe("/ca");
  });
  it("refuses to build a URL for a path that is not verified", () => {
    expect(() => leadUrl("/made-up-page")).toThrow(/Unverified/);
    expect(() => leadUrl("https://evil.example/")).toThrow();
  });
});

describe("lead URL tags", () => {
  it("follows the UTM scheme, lowercased with underscores and at most 40 characters", () => {
    const u = new URL(
      leadUrl("/free-math-assessment", {
        utmSource: "My School-Site!",
        utmContent: "Demo Readiness".repeat(5),
      }),
    );
    expect(u.origin + u.pathname).toBe("https://taleemsquare.com/free-math-assessment");
    expect(u.searchParams.get("utm_source")).toBe("my_school_site");
    expect(u.searchParams.get("utm_medium")).toBe("referral");
    expect(u.searchParams.get("utm_campaign")).toBe("opensource_widgets");
    expect((u.searchParams.get("utm_content") ?? "").length).toBeLessThanOrEqual(40);
    expect([...u.searchParams.keys()].sort()).toEqual([
      "utm_campaign",
      "utm_content",
      "utm_medium",
      "utm_source",
    ]);
  });
  it("falls back to defaults for empty tags", () => {
    const u = new URL(leadUrl("/", { utmSource: "!!!" }));
    expect(u.searchParams.get("utm_source")).toBe("npm");
  });
});

describe("buildNextSteps", () => {
  it("has NO tutoring link by default, with an empty or false setting, or when enabled is not exactly true", () => {
    const r = run("math", 5, false);
    expect(buildNextSteps(r).tutoringLink).toBeNull();
    expect(buildNextSteps(r, { tutoringHelp: {} }).tutoringLink).toBeNull();
    expect(
      buildNextSteps(r, { tutoringHelp: { enabled: false, utmSource: "x" } }).tutoringLink,
    ).toBeNull();
    expect(
      buildNextSteps(r, { tutoringHelp: { enabled: "yes" as unknown as boolean } }).tutoringLink,
    ).toBeNull();
    expect(JSON.stringify(buildNextSteps(r))).not.toContain("taleemsquare.com");
  });
  it("adds the labelled, verified link only when enabled", () => {
    const m = buildNextSteps(run("math", 5, false), {
      tutoringHelp: { enabled: true, utmSource: "github", utmContent: "demo_grade_check" },
    });
    expect(m.tutoringLink?.label).toBe(
      "Book a free 45-minute assessment with a TaleemSquare teacher",
    );
    expect(m.tutoringLink?.label).toBe(TUTORING_LINK_LABEL);
    expect(m.tutoringLink?.rel).toBe("nofollow noopener");
    expect(m.tutoringLink?.disclosure).toMatch(/optional/);
    const u = new URL(m.tutoringLink?.url ?? "");
    expect(u.pathname).toBe("/free-math-assessment");
    expect(isVerifiedPath(u.pathname)).toBe(true);
    expect(u.searchParams.get("utm_source")).toBe("github");
    expect(u.searchParams.get("utm_content")).toBe("demo_grade_check");
    const e = buildNextSteps(run("english", 3, false), { tutoringHelp: { enabled: true } });
    expect(new URL(e.tutoringLink?.url ?? "").pathname).toBe("/online-reading-tutoring");
  });
  it("can use the grade page when the parent picked a concern", () => {
    const r = run("math", 5, false);
    const m = buildNextSteps(r, {
      tutoringHelp: { enabled: true, concern: "math-general", country: "UK" },
    });
    expect(new URL(m.tutoringLink?.url ?? "").pathname).toBe("/year-6-maths-tutoring-uk");
  });
  it("never puts anything about the child in a URL (names, answers, scores, skills, grade)", () => {
    for (const subject of ["math", "english"] as const) {
      for (const right of [true, false]) {
        const r = run(subject, 6, right);
        const m = buildNextSteps(r, { tutoringHelp: { enabled: true, utmSource: "npm" } });
        const urls = [m.tutoringLink?.url, ...m.practice.map((p) => p.url)].filter(
          Boolean,
        ) as string[];
        for (const url of urls) {
          const u = new URL(url);
          if (u.hostname === "taleemsquare.com") {
            expect([...u.searchParams.keys()].every((k) => k.startsWith("utm_"))).toBe(true);
            expect(u.search).not.toMatch(/score|answer|grade|name|email|correct|accuracy/i);
          } else {
            // practice links: a topic, passage or activity ID only
            expect(
              [...u.searchParams.keys()].every((k) =>
                ["w", "topic", "passage", "activity"].includes(k),
              ),
            ).toBe(true);
            expect(u.search).not.toMatch(/score|answer|accuracy|%|correct/i);
          }
        }
      }
    }
  });
  it("suggests free practice for gaps only, worst first, every link to a real topic", () => {
    const bad = run("math", 5, false);
    const m = buildNextSteps(bad);
    expect(m.practice.length).toBeGreaterThan(0);
    expect(m.practice.length).toBeLessThanOrEqual(3);
    for (const p of m.practice) {
      const u = new URL(p.url);
      expect(u.hostname).toBe("taleemsquare.github.io");
      expect(u.searchParams.get("w")).toBe("ts-math-practice");
      expect(u.searchParams.get("topic")).toBeTruthy();
    }
    expect(m.meaning.join(" ")).toMatch(/not a judgement/);
    // a standard check (3 questions a skill) can reach "Secure"; then there are no gaps to practise
    const full = new AssessmentSession(gradeDiagnostic("math", 5, "standard"), "n");
    while (!full.isComplete) full.answer((full.current() as { answer: string }).answer);
    const good = buildNextSteps(full.result());
    expect(good.practice).toEqual([]);
    expect(good.meaning[0]).toMatch(/No skill came out as a gap/);
    expect(buildNextSteps(bad, { maxPractice: 1 }).practice.length).toBe(1);
  });
  it("links English practice and reading passages to the right demo widget", () => {
    const seen = new Set<string>();
    for (let g = 0; g <= 8; g++)
      for (const p of buildNextSteps(run("english", g, false), { maxPractice: 6 }).practice)
        seen.add(new URL(p.url).searchParams.get("w") ?? "");
    expect(
      [...seen].every((w) =>
        ["ts-english-practice", "ts-reading-quiz", "ts-math-practice"].includes(w),
      ),
    ).toBe(true);
    expect(seen.size).toBeGreaterThan(0);
  });
  it("handles a check with no answers", () => {
    const s = new AssessmentSession(gradeDiagnostic("math", 3, "short"), 1);
    while (!s.isComplete) s.skip();
    const m = buildNextSteps(s.result(), { tutoringHelp: { enabled: true } });
    expect(m.practice).toEqual([]);
    expect(m.meaning[0]).toMatch(/No questions were answered/);
  });
  it("is also exported from the next-steps entry point", () => {
    expect(sub.buildNextSteps).toBe(buildNextSteps);
  });
});

describe("gradeCheck", () => {
  it("has exactly 10 questions for every subject and grade, K to 12", () => {
    for (const subject of ["math", "english"] as const)
      for (let g = 0; g <= 12; g++) {
        const b = gradeCheck(subject, g);
        expect(new AssessmentSession(b, 1).total, `${subject} ${g}`).toBe(10);
        expect(b.grade).toBe(g);
      }
  });
  it("scores perfectly when every answer is right and rejects bad grades", () => {
    const s = new AssessmentSession(gradeCheck("math", 5), 3);
    while (!s.isComplete) s.answer((s.current() as { answer: string }).answer);
    expect(s.result().overallAccuracy).toBe(1);
    expect(() => gradeCheck("math", 13)).toThrow();
    expect(() => gradeCheck("math", 2.5)).toThrow();
  });
});
