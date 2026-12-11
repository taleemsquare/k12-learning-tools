/**
 * Learning plan and homeschool schedule generator. Plans are built locally from
 * the topic map; nothing is uploaded. This is a planning aid, not an accredited
 * programme of study.
 */
import { SYSTEMS, type SystemId } from "./systems.js";
import { getCurriculumTopic, orderTopics, type Subject, topicsForGradeLevel } from "./topics.js";

export interface PlanOptions {
  system: SystemId;
  /** Grade code in that system, e.g. "G4", "Y5", "F", "MYP2". */
  grade: string;
  subjects: readonly Subject[];
  /** Number of weeks, 1 to 52. */
  weeks: number;
  /** Learning days per week, 1 to 7. */
  daysPerWeek: number;
  /** Minutes per subject per day, 10 to 120. */
  minutesPerSession: number;
  /** ISO date (YYYY-MM-DD) of the first Monday. Optional. */
  startDate?: string;
  /** Put a review week every N weeks (0 = never). Default 6. */
  reviewEvery?: number;
  /** Start with the previous grade's topics for revision. Default true. */
  includeReview?: boolean;
}

export interface PlanSession {
  day: number;
  date?: string;
  subject: Subject;
  topicId: string;
  topicTitle: string;
  minutes: number;
  activity: "learn" | "practise" | "review" | "check";
}

export interface PlanWeek {
  week: number;
  startDate?: string;
  focus: string;
  sessions: PlanSession[];
}

export interface LearningPlan {
  title: string;
  system: SystemId;
  grade: string;
  gradeLabel: string;
  weeks: PlanWeek[];
  disclaimer: string;
}

export class PlanOptionsError extends Error {
  override name = "PlanOptionsError";
}

const DAY_MS = 86_400_000;

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return new Date(d.getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

function validate(o: PlanOptions): void {
  if (!SYSTEMS[o.system]) throw new PlanOptionsError(`Unknown system "${o.system}"`);
  if (!Number.isInteger(o.weeks) || o.weeks < 1 || o.weeks > 52)
    throw new PlanOptionsError("weeks must be 1 to 52");
  if (!Number.isInteger(o.daysPerWeek) || o.daysPerWeek < 1 || o.daysPerWeek > 7)
    throw new PlanOptionsError("daysPerWeek must be 1 to 7");
  if (
    !Number.isInteger(o.minutesPerSession) ||
    o.minutesPerSession < 10 ||
    o.minutesPerSession > 120
  )
    throw new PlanOptionsError("minutesPerSession must be 10 to 120");
  if (o.subjects.length === 0) throw new PlanOptionsError("Choose at least one subject");
  if (o.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(o.startDate))
    throw new PlanOptionsError("startDate must be YYYY-MM-DD");
}

/**
 * Builds a week-by-week plan. Each topic gets a "learn" day followed by
 * "practise" days, topics follow prerequisite order, and review weeks revisit
 * earlier topics. The last session of each topic is a short "check".
 */
export function createLearningPlan(options: PlanOptions): LearningPlan {
  validate(options);
  const level = SYSTEMS[options.system].grades.find(
    (g) => g.code.toLowerCase() === options.grade.toLowerCase(),
  );
  if (!level)
    throw new PlanOptionsError(
      `Unknown grade "${options.grade}" for ${SYSTEMS[options.system].name}`,
    );
  const reviewEvery = options.reviewEvery ?? 6;
  const weeks: PlanWeek[] = Array.from({ length: options.weeks }, (_, i) => ({
    week: i + 1,
    ...(options.startDate ? { startDate: addDays(options.startDate, i * 7) } : {}),
    focus: "",
    sessions: [],
  }));

  for (const subject of options.subjects) {
    const current = topicsForGradeLevel(options.system, level.code, subject).map((t) => t.id);
    const prevLevel = SYSTEMS[options.system].grades.find(
      (g) => g.usGradeByAge === level.usGradeByAge - 1,
    );
    const previous =
      options.includeReview !== false && prevLevel
        ? topicsForGradeLevel(options.system, prevLevel.code, subject)
            .map((t) => t.id)
            .filter((id) => !current.includes(id))
            .slice(0, 3)
        : [];
    const ordered = [...orderTopics(previous), ...orderTopics(current)];
    if (ordered.length === 0) continue;

    // Spread sessions so every topic gets at least 3 days when time allows.
    const teachingWeeks = weeks.filter((w) => !(reviewEvery > 0 && w.week % reviewEvery === 0));
    const totalDays = teachingWeeks.length * options.daysPerWeek;
    const perTopic = Math.max(1, Math.floor(totalDays / ordered.length));
    const done: string[] = [];
    let topicIndex = 0;
    let dayOnTopic = 0;

    for (const w of weeks) {
      const isReview = reviewEvery > 0 && w.week % reviewEvery === 0;
      for (let day = 1; day <= options.daysPerWeek; day++) {
        let topicId: string;
        let activity: PlanSession["activity"];
        if (isReview) {
          if (done.length === 0) continue;
          topicId = done[(w.week + day) % done.length] as string;
          activity = "review";
        } else {
          topicId = ordered[topicIndex % ordered.length] as string;
          activity =
            dayOnTopic === 0 ? "learn" : dayOnTopic === perTopic - 1 ? "check" : "practise";
          dayOnTopic++;
          if (dayOnTopic >= perTopic) {
            if (!done.includes(topicId)) done.push(topicId);
            dayOnTopic = 0;
            topicIndex++;
          }
        }
        w.sessions.push({
          day,
          ...(w.startDate ? { date: addDays(w.startDate, day - 1) } : {}),
          subject,
          topicId,
          topicTitle: getCurriculumTopic(topicId).title,
          minutes: options.minutesPerSession,
          activity,
        });
      }
    }
  }

  for (const w of weeks) {
    const titles = [
      ...new Set(w.sessions.filter((s) => s.activity !== "review").map((s) => s.topicTitle)),
    ];
    w.focus =
      w.sessions.length && w.sessions.every((s) => s.activity === "review")
        ? "Review week"
        : titles.slice(0, 3).join(" · ");
    w.sessions.sort((a, b) => a.day - b.day || a.subject.localeCompare(b.subject));
  }

  return {
    title: `${level.label} ${options.subjects.map((s) => (s === "math" ? "Math" : "English")).join(" & ")} plan (${options.weeks} weeks)`,
    system: options.system,
    grade: level.code,
    gradeLabel: level.label,
    weeks,
    disclaimer:
      "This plan is generated from an open topic map and is a starting point only. It is not an accredited curriculum. Adjust the pace to your child, and check your local or school requirements.",
  };
}

const csvCell = (v: string | number) => {
  const text = String(v);
  // Neutralise spreadsheet formulas and quote when needed.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** CSV for spreadsheets (Excel, Google Sheets, Numbers). */
export function planToCsv(plan: LearningPlan): string {
  const rows = [["Week", "Day", "Date", "Subject", "Topic", "Activity", "Minutes"]];
  for (const w of plan.weeks) {
    for (const s of w.sessions)
      rows.push([
        String(w.week),
        String(s.day),
        s.date ?? "",
        s.subject,
        s.topicTitle,
        s.activity,
        String(s.minutes),
      ]);
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

/** iCalendar (.ics) so the plan can be imported into a calendar app. Needs a startDate. */
export function planToIcs(
  plan: LearningPlan,
  options: { startTime?: string; uidDomain?: string } = {},
): string {
  const time = (options.startTime ?? "16:00").replace(":", "");
  const domain = options.uidDomain ?? "k12-learning-tools.local";
  const esc = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TaleemSquare//k12-learning-tools//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const w of plan.weeks) {
    for (const s of w.sessions) {
      if (!s.date) throw new PlanOptionsError("Add a startDate to the plan to export a calendar");
      const day = s.date.replace(/-/g, "");
      lines.push(
        "BEGIN:VEVENT",
        `UID:${plan.grade}-${w.week}-${s.day}-${s.subject}@${domain}`,
        `DTSTAMP:${day}T000000Z`,
        `DTSTART:${day}T${time}00`,
        `DURATION:PT${s.minutes}M`,
        `SUMMARY:${esc(`${s.subject === "math" ? "Math" : "English"}: ${s.topicTitle} (${s.activity})`)}`,
        "END:VEVENT",
      );
    }
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
