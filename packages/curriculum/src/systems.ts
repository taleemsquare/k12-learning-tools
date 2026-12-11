/**
 * School systems and grade-level equivalence by typical age.
 *
 * Status: ORIGINAL MAPPING by TaleemSquare contributors (CC BY 4.0). It is a
 * practical guide, not an official document. Age cut-off dates, school entry
 * ages and the names of the first school year differ between states, provinces
 * and schools. Always check the official sources in SOURCES.
 */
export type SystemId = "us" | "england" | "canada" | "australia" | "ib";

export interface GradeLevel {
  system: SystemId;
  /** Short code, e.g. "K", "G3", "Y4", "F", "MYP2". */
  code: string;
  label: string;
  /** Typical age at the start of the school year. */
  typicalAgeStart: number;
  /** The US grade that covers the same typical age band (K = 0, pre-K = -1). */
  usGradeByAge: number;
  stage: string;
}

export interface SchoolSystem {
  id: SystemId;
  name: string;
  countries: string[];
  notes: string;
  grades: GradeLevel[];
  sources: string[];
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

const usStage = (g: number) =>
  g <= 5 ? "Elementary school" : g <= 8 ? "Middle school" : "High school";
const englandStage = (y: number) =>
  y === 0
    ? "Early Years Foundation Stage (Reception)"
    : y <= 2
      ? "Key Stage 1"
      : y <= 6
        ? "Key Stage 2"
        : y <= 9
          ? "Key Stage 3"
          : y <= 11
            ? "Key Stage 4 (GCSE)"
            : "Sixth form / Key Stage 5 (A level)";
const auStage = (y: number) =>
  y <= 6 ? "Primary" : y <= 10 ? "Secondary (Years 7–10)" : "Senior secondary (Years 11–12)";

export const SYSTEMS: Record<SystemId, SchoolSystem> = {
  us: {
    id: "us",
    name: "United States (K–12)",
    countries: ["United States", "American-curriculum schools worldwide (including the UAE)"],
    notes:
      "Kindergarten then Grades 1–12. Many states use standards based on the Common Core State Standards; others use their own. School structure (elementary, middle, high) varies by district.",
    grades: range(0, 12).map((g) => ({
      system: "us",
      code: g === 0 ? "K" : `G${g}`,
      label: g === 0 ? "Kindergarten" : `Grade ${g}`,
      typicalAgeStart: g + 5,
      usGradeByAge: g,
      stage: usStage(g),
    })),
    sources: ["ccss-math", "ccss-ela"],
  },
  england: {
    id: "england",
    name: "England (National Curriculum)",
    countries: ["England", "British-curriculum schools worldwide (including the UAE)"],
    notes:
      "Reception then Years 1–13. Key Stage 1 = Years 1–2, Key Stage 2 = Years 3–6, Key Stage 3 = Years 7–9, Key Stage 4 = Years 10–11 (GCSE), sixth form = Years 12–13 (A level). Children in Year N are about the same age as US Grade N−1. Scotland, Wales and Northern Ireland have their own systems.",
    grades: range(0, 13).map((y) => ({
      system: "england",
      code: y === 0 ? "R" : `Y${y}`,
      label: y === 0 ? "Reception" : `Year ${y}`,
      typicalAgeStart: y + 4,
      usGradeByAge: y - 1,
      stage: englandStage(y),
    })),
    sources: ["england-maths", "england-english", "gcse-maths"],
  },
  canada: {
    id: "canada",
    name: "Canada (provincial curricula)",
    countries: ["Canada"],
    notes:
      "Education is run by each province and territory, so curricula differ. Most use Kindergarten and Grades 1–12 (Ontario also has Junior Kindergarten). Quebec's structure differs (secondary 1–5, then CEGEP). Grade N is about the same age as US Grade N.",
    grades: range(0, 12).map((g) => ({
      system: "canada",
      code: g === 0 ? "K" : `G${g}`,
      label: g === 0 ? "Kindergarten" : `Grade ${g}`,
      typicalAgeStart: g + 5,
      usGradeByAge: g,
      stage: g <= 6 ? "Elementary" : g <= 8 ? "Intermediate / middle" : "Secondary",
    })),
    sources: ["ontario-math", "bc-math"],
  },
  australia: {
    id: "australia",
    name: "Australia (Australian Curriculum)",
    countries: ["Australia"],
    notes:
      "Foundation then Years 1–12. The Foundation year has different names by state: Kindergarten (NSW, ACT), Prep (QLD, VIC, TAS), Pre-primary (WA), Reception (SA) and Transition (NT). The Australian Curriculum covers Foundation to Year 10; senior secondary certificates are set by each state. NAPLAN tests literacy and numeracy in Years 3, 5, 7 and 9. Year N is about the same age as US Grade N, though the school year starts in late January or February.",
    grades: range(0, 12).map((y) => ({
      system: "australia",
      code: y === 0 ? "F" : `Y${y}`,
      label: y === 0 ? "Foundation" : `Year ${y}`,
      typicalAgeStart: y + 5,
      usGradeByAge: y,
      stage: auStage(y),
    })),
    sources: ["australian-curriculum", "naplan"],
  },
  ib: {
    id: "ib",
    name: "International Baccalaureate (PYP, MYP, DP)",
    countries: ["IB World Schools worldwide (including the UAE)"],
    notes:
      "Primary Years Programme (ages 3–12), Middle Years Programme (ages 11–16, MYP years 1–5) and Diploma Programme (ages 16–19, two years). Schools map IB years onto local grades in their own way.",
    grades: [
      ...range(0, 5).map((g) => ({
        system: "ib" as const,
        code: `PYP-${g === 0 ? "K" : g}`,
        label: `PYP (${g === 0 ? "Kindergarten age" : `Grade ${g} age`})`,
        typicalAgeStart: g + 5,
        usGradeByAge: g,
        stage: "Primary Years Programme",
      })),
      ...range(1, 5).map((m) => ({
        system: "ib" as const,
        code: `MYP${m}`,
        label: `MYP year ${m}`,
        typicalAgeStart: m + 10,
        usGradeByAge: m + 5,
        stage: "Middle Years Programme",
      })),
      {
        system: "ib",
        code: "DP1",
        label: "Diploma Programme year 1",
        typicalAgeStart: 16,
        usGradeByAge: 11,
        stage: "Diploma Programme",
      },
      {
        system: "ib",
        code: "DP2",
        label: "Diploma Programme year 2",
        typicalAgeStart: 17,
        usGradeByAge: 12,
        stage: "Diploma Programme",
      },
    ],
    sources: ["ib-programmes"],
  },
};

/** The UAE has no single curriculum: schools follow one of several systems. */
export const UAE = {
  country: "United Arab Emirates",
  notes:
    "UAE schools follow the Ministry of Education curriculum or a private curriculum, commonly American (US), British (England), IB or Indian. Use the system your child's school follows. Dubai's private schools and their curricula are listed by the KHDA.",
  commonSystems: ["us", "england", "ib"] as SystemId[],
  sources: ["khda", "uae-moe"],
};

/** Finds the grade level in `to` that matches a grade code in `from`, by typical age. */
export function convertGrade(from: SystemId, code: string, to: SystemId): GradeLevel | null {
  const source = SYSTEMS[from].grades.find((g) => g.code.toLowerCase() === code.toLowerCase());
  if (!source) return null;
  return SYSTEMS[to].grades.find((g) => g.usGradeByAge === source.usGradeByAge) ?? null;
}

/** The grade level in a system for a US grade (K = 0) by typical age. */
export function gradeForUsGrade(system: SystemId, usGrade: number): GradeLevel | null {
  return SYSTEMS[system].grades.find((g) => g.usGradeByAge === usGrade) ?? null;
}
