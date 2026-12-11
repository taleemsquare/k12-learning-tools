import { ENGLISH_ACTIVITIES } from "@taleemsquare/english-tools";
import { hasTopic, TOPICS } from "@taleemsquare/math-engine";
import { describe, expect, it } from "vitest";
import {
  convertGrade,
  createLearningPlan,
  nextTopics,
  orderTopics,
  PlanOptionsError,
  placeTopic,
  planToCsv,
  planToIcs,
  prerequisiteChain,
  SOURCES,
  SYSTEMS,
  TOPIC_MAP,
  topicsForGradeLevel,
} from "../src/index.js";

describe("topic map integrity", () => {
  it("every topic has a working practice engine and every engine topic is mapped", () => {
    const english = new Set(ENGLISH_ACTIVITIES.map((a) => a.id));
    for (const t of TOPIC_MAP) {
      if (t.subject === "math") expect(hasTopic(t.practice.id), t.id).toBe(true);
      else expect(english.has(t.practice.id), t.id).toBe(true);
    }
    const mapped = new Set(TOPIC_MAP.map((t) => t.id));
    for (const t of TOPICS) expect(mapped.has(t.id), `math topic ${t.id} not mapped`).toBe(true);
    for (const a of ENGLISH_ACTIVITIES)
      expect(mapped.has(a.id), `english activity ${a.id} not mapped`).toBe(true);
  });
  it("grade bands match the practice engine", () => {
    for (const t of TOPICS) {
      const m = TOPIC_MAP.find((x) => x.id === t.id)!;
      expect(m.usGrades, t.id).toEqual(t.grades);
    }
  });
  it("prerequisites exist, are not taught later, and have no cycles", () => {
    const ids = new Set(TOPIC_MAP.map((t) => t.id));
    for (const t of TOPIC_MAP) {
      for (const p of t.prerequisites) {
        expect(ids.has(p), `${t.id} -> ${p}`).toBe(true);
        const pre = TOPIC_MAP.find((x) => x.id === p)!;
        expect(pre.subject, `${t.id} -> ${p}`).toBe(t.subject);
        expect(pre.usGrades[0], `${t.id} needs ${p} which starts later`).toBeLessThanOrEqual(
          t.usGrades[0],
        );
      }
    }
    expect(() => orderTopics(TOPIC_MAP.map((t) => t.id))).not.toThrow();
  });
  it("orders prerequisites first", () => {
    const order = orderTopics(["quadratic-equations", "expand-binomials", "factor-quadratics"]);
    expect(order).toEqual(["expand-binomials", "factor-quadratics", "quadratic-equations"]);
    expect(prerequisiteChain("add-unlike-fractions")).toContain("equivalent-fractions");
    expect(nextTopics("multiplication-facts").map((t) => t.id)).toContain("division-facts");
  });
  it("cites only sources that are listed", () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    for (const sys of Object.values(SYSTEMS))
      for (const s of sys.sources) expect(ids.has(s), s).toBe(true);
    for (const s of SOURCES) expect(s.url.startsWith("https://")).toBe(true);
  });
});

describe("grade equivalence", () => {
  it("converts by typical age", () => {
    expect(convertGrade("us", "G3", "england")?.label).toBe("Year 4");
    expect(convertGrade("england", "R", "us")).toBeNull(); // Reception is pre-K age
    expect(convertGrade("england", "Y1", "us")?.label).toBe("Kindergarten");
    expect(convertGrade("us", "K", "australia")?.label).toBe("Foundation");
    expect(convertGrade("us", "G7", "ib")?.label).toBe("MYP year 2");
    expect(convertGrade("australia", "Y9", "canada")?.label).toBe("Grade 9");
  });
  it("labels England key stages correctly", () => {
    const y = (code: string) => SYSTEMS.england.grades.find((g) => g.code === code)!.stage;
    expect(y("Y2")).toBe("Key Stage 1");
    expect(y("Y6")).toBe("Key Stage 2");
    expect(y("Y9")).toBe("Key Stage 3");
    expect(y("Y11")).toBe("Key Stage 4 (GCSE)");
  });
  it("places topics in every system and marks estimates", () => {
    const p = placeTopic("add-unlike-fractions", "england");
    expect(p).toMatchObject({ from: "Year 6", to: "Year 7", method: "age-equivalent-estimate" });
    expect(placeTopic("add-unlike-fractions", "us").method).toBe("typical-us-placement");
    expect(topicsForGradeLevel("australia", "Y5", "math").length).toBeGreaterThan(5);
    expect(topicsForGradeLevel("england", "Y3", "english").length).toBeGreaterThan(2);
  });
});

describe("learning plans", () => {
  const base = {
    system: "us",
    grade: "G4",
    subjects: ["math", "english"],
    weeks: 12,
    daysPerWeek: 4,
    minutesPerSession: 30,
    startDate: "2027-01-04",
  } as const;
  it("builds a full schedule in prerequisite order with review weeks", () => {
    const plan = createLearningPlan(base);
    expect(plan.weeks).toHaveLength(12);
    expect(plan.weeks[5]!.focus).toBe("Review week");
    const math = plan.weeks
      .flatMap((w) => w.sessions)
      .filter((s) => s.subject === "math" && s.activity === "learn")
      .map((s) => s.topicId);
    const firstEquivalent = math.indexOf("equivalent-fractions");
    const firstLike = math.indexOf("add-subtract-like-fractions");
    if (firstEquivalent >= 0 && firstLike >= 0) expect(firstEquivalent).toBeLessThan(firstLike);
    expect(plan.weeks[0]!.sessions[0]!.date).toBe("2027-01-04");
    expect(plan.disclaimer).toContain("not an accredited curriculum");
  });
  it("exports safe CSV and a valid calendar", () => {
    const plan = createLearningPlan(base);
    const csv = planToCsv(plan);
    expect(csv.split("\r\n")[0]).toBe("Week,Day,Date,Subject,Topic,Activity,Minutes");
    const ics = planToIcs(plan);
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(
      plan.weeks.reduce((s, w) => s + w.sessions.length, 0),
    );
  });
  it("works for every system and grade", () => {
    for (const sys of Object.values(SYSTEMS)) {
      for (const g of sys.grades) {
        if (g.usGradeByAge < 0) continue;
        const plan = createLearningPlan({
          ...base,
          system: sys.id,
          grade: g.code,
          weeks: 6,
          startDate: undefined,
        });
        expect(
          plan.weeks.some((w) => w.sessions.length > 0),
          `${sys.id} ${g.code}`,
        ).toBe(true);
      }
    }
  });
  it("validates options", () => {
    expect(() => createLearningPlan({ ...base, weeks: 0 })).toThrow(PlanOptionsError);
    expect(() => createLearningPlan({ ...base, grade: "G99" })).toThrow(PlanOptionsError);
    expect(() => createLearningPlan({ ...base, subjects: [] })).toThrow(PlanOptionsError);
    expect(() => planToIcs(createLearningPlan({ ...base, startDate: undefined }))).toThrow(
      PlanOptionsError,
    );
  });
});
