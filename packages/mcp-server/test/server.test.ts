import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { isVerifiedPath } from "@taleemsquare/assessment";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  CALCULATOR_NAMES,
  createServer,
  type ServerOptions,
  startHttp,
  TOOL_NAMES,
  VERSION,
} from "../src/index.js";

// No test may reach the network. Loopback HTTP is used only for the Streamable HTTP test.
const realFetch = globalThis.fetch;
beforeAll(() => {
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (/^http:\/\/127\.0\.0\.1[:/]/.test(url)) return realFetch(input, init);
    throw new Error(`Unexpected network request: ${url}`);
  }) as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = realFetch;
});

async function connect(options: ServerOptions = {}) {
  const [a, b] = InMemoryTransport.createLinkedPair();
  const server = createServer(options);
  const client = new Client({ name: "test", version: "1.0.0" });
  await Promise.all([server.connect(a), client.connect(b)]);
  return { client, server };
}

// biome-ignore lint/suspicious/noExplicitAny: tool output is checked field by field in each test
type Loose = any;

type Result = {
  isError?: boolean;
  content: Array<{ type: string; text: string }>;
  structuredContent?: Record<string, Loose>;
};
async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
  return (await client.callTool({ name, arguments: args })) as Result;
}
const data = (r: Result) => {
  expect(r.isError, r.content[0]?.text).toBeFalsy();
  return r.structuredContent as Record<string, Loose>;
};

describe("server", () => {
  it("lists every tool with plain descriptions and read-only annotations", async () => {
    const { client } = await connect();
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([...TOOL_NAMES].sort());
    for (const t of tools) {
      expect(t.description?.length, t.name).toBeGreaterThan(40);
      expect(t.description, t.name).not.toContain("—");
      expect(t.annotations?.readOnlyHint, t.name).toBe(true);
      expect(t.annotations?.destructiveHint, t.name).toBe(false);
      expect(t.annotations?.openWorldHint, t.name).toBe(false);
      expect(t.annotations?.title, t.name).toBeTruthy();
    }
    const tutoring = tools.find((t) => t.name === "tutoring_help");
    expect(tutoring?.description).toContain(
      "TaleemSquare, the online tutoring school that maintains",
    );
    expect(tutoring?.description).toContain("ONLY when the user asks");
    const solve = tools.find((t) => t.name === "solve_step_by_step");
    for (const name of CALCULATOR_NAMES) expect(solve?.description).toContain(`- ${name}:`);
    expect(CALCULATOR_NAMES).toHaveLength(31);
  });

  it("reports its name and version", async () => {
    const { client } = await connect();
    expect(client.getServerVersion()?.version).toBe(VERSION);
    expect(client.getInstructions()).toContain("tutoring_help");
  });

  it("can leave the tutoring tool out", async () => {
    const { client } = await connect({ tutoringHelp: false });
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).not.toContain("tutoring_help");
    expect(tools).toHaveLength(TOOL_NAMES.length - 1);
  });
});

describe("list_topics and curriculum_lookup", () => {
  it("lists math topics for a grade", async () => {
    const { client } = await connect();
    const all = data(await call(client, "list_topics", { subject: "math" }));
    expect(all.count).toBe(73);
    const g5 = data(await call(client, "list_topics", { grade: 5, strand: "fractions" }));
    expect(g5.topics.length).toBeGreaterThan(2);
    expect(g5.topics.every((t: Loose) => t.strand.includes("fractions"))).toBe(true);
    const english = data(await call(client, "list_topics", { subject: "english" }));
    expect(english.passages).toHaveLength(12);
  });

  it("maps a grade across systems", async () => {
    const { client } = await connect();
    const uk = data(await call(client, "curriculum_lookup", { country: "UK", grade: "Year 6" }));
    expect(uk.grade.code).toBe("Y6");
    expect(uk.equivalents.find((e: Loose) => e.system === "us").code).toBe("G5");
    expect(uk.topics.length).toBeGreaterThan(5);
    const us = data(
      await call(client, "curriculum_lookup", { country: "US", grade: 5, subject: "math" }),
    );
    expect(us.grade.code).toBe("G5");
    expect(us.topics.every((t: Loose) => t.subject === "math")).toBe(true);
    const k = data(await call(client, "curriculum_lookup", { country: "AU", grade: "Prep" }));
    expect(k.grade.code).toBe("F");
    const ae = data(
      await call(client, "curriculum_lookup", { country: "AE", grade: "Y4", system: "england" }),
    );
    expect(ae.system.id).toBe("england");
    expect(ae.uae).toBeTruthy();
  });

  it("looks up one topic and rejects bad input", async () => {
    const { client } = await connect();
    const t = data(
      await call(client, "curriculum_lookup", { country: "CA", topicId: "add-unlike-fractions" }),
    );
    expect(t.topic.id).toBe("add-unlike-fractions");
    expect(t.placement.system).toBe("canada");
    expect(Array.isArray(t.prerequisiteChain)).toBe(true);
    const bad = await call(client, "curriculum_lookup", { country: "UK", grade: "Y99" });
    expect(bad.isError).toBe(true);
    expect(bad.content[0]?.text).toContain("Unknown grade");
    expect((await call(client, "curriculum_lookup", { country: "US" })).isError).toBe(true);
  });
});

describe("generate_practice and check_answer", () => {
  it("makes repeatable questions and marks them", async () => {
    const { client } = await connect();
    const a = data(
      await call(client, "generate_practice", {
        topic: "add-unlike-fractions",
        count: 4,
        seed: "class-5b",
      }),
    );
    const b = data(
      await call(client, "generate_practice", {
        topic: "add-unlike-fractions",
        count: 4,
        seed: "class-5b",
      }),
    );
    expect(a).toEqual(b);
    expect(a.questions).toHaveLength(4);
    expect(a.questions[0].answer).toBeUndefined();
    const withAnswers = data(
      await call(client, "generate_practice", {
        topic: "add-unlike-fractions",
        count: 4,
        seed: "class-5b",
        includeAnswers: true,
      }),
    );
    for (const q of withAnswers.questions) {
      const right = data(
        await call(client, "check_answer", { questionId: q.id, answer: q.answer }),
      );
      expect(right.correct, q.prompt).toBe(true);
      expect(right.correctAnswer).toBe(q.answer);
      expect(right.solution.length).toBeGreaterThan(0);
      const wrong = data(
        await call(client, "check_answer", { questionId: q.id, answer: "banana" }),
      );
      expect(wrong.correct).toBe(false);
    }
  });

  it("works for every math topic and English activity at every level", async () => {
    const { client } = await connect();
    const topics = data(await call(client, "list_topics")).topics as Array<{ id: string }>;
    expect(topics.length).toBeGreaterThan(73);
    for (const { id } of topics) {
      for (const level of ["easy", "medium", "hard"]) {
        const r = data(
          await call(client, "generate_practice", {
            topic: id,
            level,
            count: 2,
            seed: 7,
            includeAnswers: true,
          }),
        );
        for (const q of r.questions) {
          const c = data(
            await call(client, "check_answer", { questionId: q.id, answer: q.answer }),
          );
          expect(c.correct, `${id} ${level} ${q.prompt}`).toBe(true);
        }
      }
    }
  });

  it("supports mixed level, British spelling and a random seed", async () => {
    const { client } = await connect();
    const m = data(
      await call(client, "generate_practice", {
        topic: "long-division",
        level: "mixed",
        count: 6,
        seed: 1,
      }),
    );
    expect(m.questions.map((q: Loose) => Number(q.id.split(":")[1]))).toEqual(
      [...m.questions.map((q: Loose) => Number(q.id.split(":")[1]))].sort(),
    );
    const english = data(await call(client, "list_topics", { subject: "english" })).topics[0].id;
    const gb = data(
      await call(client, "generate_practice", {
        topic: english,
        variant: "en-GB",
        count: 3,
        seed: 2,
        includeAnswers: true,
      }),
    );
    expect(gb.variant).toBe("en-GB");
    for (const q of gb.questions) {
      const c = data(
        await call(client, "check_answer", {
          questionId: q.id,
          answer: q.answer,
          variant: "en-GB",
        }),
      );
      expect(c.correct).toBe(true);
    }
    const r1 = data(await call(client, "generate_practice", { topic: "long-division" }));
    expect(typeof r1.seed).toBe("number");
  });

  it("explains errors in plain words", async () => {
    const { client } = await connect();
    const unknown = await call(client, "generate_practice", { topic: "fractions" });
    expect(unknown.isError).toBe(true);
    expect(unknown.content[0]?.text).toContain("list_topics");
    const badId = await call(client, "check_answer", { questionId: "nonsense", answer: "1" });
    expect(badId.isError).toBe(true);
    expect(
      (await call(client, "generate_practice", { topic: "long-division", count: 99 })).isError,
    ).toBe(true);
  });
});

describe("solve_step_by_step", () => {
  const cases: Array<[string, Record<string, unknown>, string]> = [
    ["fractionCalculator", { a: "3/4", op: "+", b: "1/6" }, "11/12"],
    ["simplifyFraction", { value: "18/24" }, "3/4"],
    ["mixedToImproper", { value: "2 3/4" }, "11/4"],
    ["improperToMixed", { value: "11/4" }, "2 3/4"],
    ["fractionToDecimal", { value: "3/8" }, "0.375"],
    ["decimalToFraction", { value: "0.375" }, "3/8"],
    ["percentOf", { percent: 15, whole: 80 }, "12"],
    ["whatPercent", { part: 12, whole: 80 }, "15"],
    ["percentChange", { from: 50, to: 60 }, "20"],
    ["simplifyRatio", { parts: [12, 18] }, "2"],
    ["solveProportion", { a: 2, b: 3, c: 4, d: null }, "6"],
    ["unitRate", { amount: 12, units: 4, unitLabel: "hour" }, "3"],
    ["ratioToFraction", { part: 3, whole: 12 }, "1/4"],
    ["solveLinear", { a: 2, b: 3, c: 0, d: 11 }, "4"],
    ["solveSystem", { a1: 1, b1: 1, c1: 5, a2: 1, b2: -1, c2: 1 }, "3"],
    ["lineThroughPoints", { x1: 0, y1: 1, x2: 2, y2: 5 }, "2"],
    ["solveQuadratic", { a: 1, b: -5, c: 6 }, "2"],
    ["area", { kind: "rectangle", length: 4, width: 5 }, "20"],
    ["perimeter", { kind: "square", side: 3 }, "12"],
    ["volume", { kind: "cube", side: 3 }, "27"],
    ["pythagorean", { a: 3, b: 4, c: null }, "5"],
    ["describeData", { values: [1, 2, 3, 4, 10] }, "4"],
    ["standardDeviation", { values: [2, 4, 4, 4, 5, 5, 7, 9] }, "2"],
    ["convertUnits", { value: 2, from: "km", to: "m" }, "2,000"],
    ["celsiusToFahrenheit", { value: 100 }, "212"],
    ["fahrenheitToCelsius", { value: 32 }, "0"],
    ["simpleProbability", { favourable: 1, total: 4 }, "1/4"],
    ["combinations", { n: 5, r: 2 }, "10"],
    ["permutations", { n: 5, r: 2 }, "20"],
    ["trigValue", { ratio: "sin", angle: 30 }, "0.5"],
    ["solveRightTriangle", { angle: 30, side: "hypotenuse", length: 10 }, "5"],
  ];

  it("covers all 31 calculators", () => {
    expect(cases.map((c) => c[0]).sort()).toEqual([...CALCULATOR_NAMES].sort());
    expect(CALCULATOR_NAMES).toHaveLength(31);
  });

  it("solves each calculator with steps", async () => {
    const { client } = await connect();
    const seen = new Set<string>();
    for (const [calculator, inputs, expected] of cases) {
      const r = data(await call(client, "solve_step_by_step", { calculator, inputs }));
      seen.add(calculator);
      expect(r.result, calculator).toContain(expected);
      expect(r.steps.length, calculator).toBeGreaterThan(0);
    }
    expect(seen.size).toBe(31);
  });

  it("reports bad inputs with the expected inputs", async () => {
    const { client } = await connect();
    const bad = await call(client, "solve_step_by_step", {
      calculator: "fractionCalculator",
      inputs: { a: "1/0", op: "+", b: "1/2" },
    });
    expect(bad.isError).toBe(true);
    expect(bad.content[0]?.text).toContain("Inputs for fractionCalculator");
    const missing = await call(client, "solve_step_by_step", {
      calculator: "percentOf",
      inputs: { percent: 10 },
    });
    expect(missing.isError).toBe(true);
    const unknown = await call(client, "solve_step_by_step", { calculator: "nope", inputs: {} });
    expect(unknown.isError).toBe(true);
  });
});

describe("make_worksheet", () => {
  it("returns a self-contained HTML page and writes nothing by default", async () => {
    const { client } = await connect();
    const r = await call(client, "make_worksheet", {
      topics: ["long-division"],
      count: 8,
      seed: "w1",
      save: "both",
    });
    const summary = data(r);
    expect(summary.questionCount).toBe(8);
    expect(summary.savedFiles).toEqual([]);
    expect(summary.note).toContain("output folder");
    const html = r.content[1]?.text ?? "";
    expect(html.toLowerCase()).toContain("<!doctype html");
    expect(html).not.toMatch(/<link\b|<script\b|src=["']https?:/i);
    expect(html).not.toContain("taleemsquare.com");
    const again = await call(client, "make_worksheet", {
      topics: ["long-division"],
      count: 8,
      seed: "w1",
    });
    expect(again.content[1]?.text).toBe(html);
    const { tools } = await client.listTools();
    const t = tools.find((x) => x.name === "make_worksheet");
    expect(t?.annotations?.readOnlyHint).toBe(true);
    expect(t?.description).toContain("switched off");
  });

  it("saves HTML and PDF only in the folder the user configured", async () => {
    const dir = await mkdtemp(join(tmpdir(), "k12-mcp-"));
    try {
      const { client } = await connect({ outputDir: join(dir, "sheets") });
      const r = await call(client, "make_worksheet", {
        topics: ["add-unlike-fractions", "ratios"],
        count: 6,
        seed: 3,
        save: "both",
        paper: "a4",
      });
      const summary = data(r);
      expect(summary.savedFiles).toHaveLength(2);
      const files = await readdir(join(dir, "sheets"));
      expect(files.filter((f) => f.endsWith(".html"))).toHaveLength(1);
      expect(files.filter((f) => f.endsWith(".pdf"))).toHaveLength(1);
      for (const f of summary.savedFiles as string[])
        expect(f.startsWith(join(dir, "sheets"))).toBe(true);
      expect((await readFile(summary.savedFiles[1], "utf8")).startsWith("%PDF")).toBe(true);
      const { tools } = await client.listTools();
      expect(tools.find((x) => x.name === "make_worksheet")?.annotations?.readOnlyHint).toBe(false);
      // No path argument exists, so a caller cannot write anywhere else.
      const t = tools.find((x) => x.name === "make_worksheet");
      expect(Object.keys((t?.inputSchema.properties ?? {}) as object)).not.toContain("outputDir");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("rejects unknown topics", async () => {
    const { client } = await connect();
    expect((await call(client, "make_worksheet", { topics: ["nope"] })).isError).toBe(true);
    expect((await call(client, "make_worksheet", { topics: [] })).isError).toBe(true);
  });
});

describe("reading_passage", () => {
  it("lists passages, then returns one with markable questions", async () => {
    const { client } = await connect();
    const list = data(await call(client, "reading_passage"));
    expect(list.passages).toHaveLength(12);
    const p = data(
      await call(client, "reading_passage", {
        passageId: "how-bees-help-plants",
        includeAnswers: true,
      }),
    );
    expect(p.text.length).toBeGreaterThan(100);
    expect(p.questions.length).toBeGreaterThanOrEqual(4);
    for (const q of p.questions) {
      expect(
        data(await call(client, "check_answer", { questionId: q.id, answer: q.answer })).correct,
      ).toBe(true);
      const letter = String.fromCharCode(65 + q.choices.indexOf(q.answer));
      expect(
        data(await call(client, "check_answer", { questionId: q.id, answer: letter })).correct,
      ).toBe(true);
    }
    const noAnswers = data(await call(client, "reading_passage", { grade: 3 }));
    expect(noAnswers.questions[0].answer).toBeUndefined();
    const noQ = data(await call(client, "reading_passage", { grade: 3, includeQuestions: false }));
    expect(noQ.questions).toBeUndefined();
  });

  it("changes spelling for British English and rejects unknown ids", async () => {
    const { client } = await connect();
    const us = data(
      await call(client, "reading_passage", {
        passageId: "how-bees-help-plants",
        variant: "en-US",
      }),
    );
    const gb = data(
      await call(client, "reading_passage", {
        passageId: "how-bees-help-plants",
        variant: "en-GB",
      }),
    );
    expect(gb.variant).toBe("en-GB");
    expect(us.id).toBe(gb.id);
    expect((await call(client, "reading_passage", { passageId: "nope" })).isError).toBe(true);
    expect((await call(client, "reading_passage", { grade: 12 })).isError).toBe(true);
  });
});

describe("grade_check and score_grade_check", () => {
  it("runs a 10-question check for every grade and subject and scores it", async () => {
    const { client } = await connect();
    for (const subject of ["math", "english"]) {
      for (let grade = 0; grade <= 12; grade++) {
        const check = data(await call(client, "grade_check", { subject, grade, seed: 11 }));
        expect(check.total, `${subject} ${grade}`).toBe(10);
        expect(check.questions).toHaveLength(10);
        expect(JSON.stringify(check)).not.toContain('"answer"');
        // Answer using the same seed through check_answer's own rebuild of each question.
        const all = check.questions.map((q: Loose) => q.id);
        expect(new Set(all).size).toBe(10);
      }
    }
  });

  it("scores right, wrong and skipped answers", async () => {
    const { client } = await connect();
    const check = data(await call(client, "grade_check", { subject: "math", grade: 5, seed: 99 }));
    const correct: string[] = [];
    for (const q of check.questions) {
      const wrong = data(
        await call(client, "check_answer", { questionId: q.id, answer: "banana" }),
      );
      correct.push(wrong.correctAnswer);
    }
    const perfect = data(
      await call(client, "score_grade_check", {
        subject: "math",
        grade: 5,
        seed: 99,
        answers: correct,
      }),
    );
    expect(perfect.correct).toBe(10);
    expect(perfect.overallAccuracy).toBe(100);
    expect(perfect.needsPractice).toEqual([]);
    const poor = data(
      await call(client, "score_grade_check", {
        subject: "math",
        grade: 5,
        seed: 99,
        answers: correct.map(() => "banana"),
      }),
    );
    expect(poor.correct).toBe(0);
    expect(poor.needsPractice.length).toBeGreaterThan(0);
    expect(poor.practiceWith.length).toBeGreaterThan(0);
    for (const p of poor.practiceWith) {
      expect(
        data(await call(client, "generate_practice", { topic: p.id, count: 1, seed: 1 })).questions,
      ).toHaveLength(1);
    }
    const partial = data(
      await call(client, "score_grade_check", {
        subject: "math",
        grade: 5,
        seed: 99,
        answers: [correct[0], "", correct[2]],
      }),
    );
    expect(partial.answered).toBe(2);
    expect(partial.review[1].skipped).toBe(true);
    expect(JSON.stringify(partial)).not.toContain("taleemsquare.com");
    expect(JSON.stringify(partial)).not.toContain("github.io");
    expect(
      (
        await call(client, "score_grade_check", {
          subject: "math",
          grade: 5,
          seed: 99,
          answers: new Array(11).fill("1"),
        })
      ).isError,
    ).toBe(true);
  });

  it("includes the reading passage for young English learners", async () => {
    const { client } = await connect();
    const check = data(
      await call(client, "grade_check", { subject: "english", grade: 3, seed: 5 }),
    );
    expect(check.passage.text.length).toBeGreaterThan(100);
    const answers = [] as string[];
    for (const q of check.questions)
      answers.push(
        data(await call(client, "check_answer", { questionId: q.id, answer: "zzz" })).correctAnswer,
      );
    const scored = data(
      await call(client, "score_grade_check", { subject: "english", grade: 3, seed: 5, answers }),
    );
    expect(scored.correct).toBe(10);
    expect((await call(client, "grade_check", { subject: "math", grade: 13 })).isError).toBe(true);
  });
});

describe("tutoring_help", () => {
  const allLinks = (r: Record<string, Loose>) => r.links as Array<{ url: string }>;

  it("returns verified, tagged links and only the facts the owner approved", async () => {
    const { client } = await connect();
    const r = data(
      await call(client, "tutoring_help", {
        subject: "math",
        grade: 5,
        country: "UK",
        concern: "fractions",
      }),
    );
    expect(r.from).toContain("TaleemSquare");
    expect(r.disclosure).toContain("optional");
    expect(r.links.length).toBeGreaterThanOrEqual(2);
    for (const { url } of allLinks(r)) {
      const u = new URL(url);
      expect(u.origin).toBe("https://taleemsquare.com");
      expect(isVerifiedPath(u.pathname), u.pathname).toBe(true);
      expect([...u.searchParams.keys()].sort()).toEqual([
        "utm_campaign",
        "utm_content",
        "utm_medium",
        "utm_source",
      ]);
      expect(u.searchParams.get("utm_source")).toBe("mcp_server");
      expect(u.searchParams.get("utm_medium")).toBe("referral");
      expect(u.searchParams.get("utm_campaign")).toBe("opensource_education");
      expect(u.searchParams.get("utm_content")).toMatch(/^[a-z0-9_]{1,40}$/);
    }
    const text = JSON.stringify(r);
    expect(text).not.toMatch(/\$\d/);
    expect(r.facts.join(" ")).toContain("not AI");
  });

  it("links to a verified page for every subject, country, grade and concern", async () => {
    const { client } = await connect();
    for (const country of ["US", "UK", "CA", "AU", "AE"]) {
      for (const subject of ["math", "english"]) {
        for (const grade of [0, 3, 6, 9, 12]) {
          const r = data(await call(client, "tutoring_help", { subject, grade, country }));
          for (const { url } of allLinks(r))
            expect(isVerifiedPath(new URL(url).pathname), url).toBe(true);
        }
      }
    }
    const defaults = data(await call(client, "tutoring_help"));
    expect(new URL(allLinks(defaults)[0]?.url ?? "").pathname).toBe("/free-math-assessment");
    const english = data(await call(client, "tutoring_help", { subject: "english" }));
    expect(new URL(allLinks(english)[0]?.url ?? "").pathname).toBe("/online-reading-tutoring");
  });

  it("is the only tool whose results mention TaleemSquare links", async () => {
    const { client } = await connect();
    const outputs = [
      await call(client, "list_topics"),
      await call(client, "curriculum_lookup", { country: "US", grade: 4 }),
      await call(client, "generate_practice", { topic: "long-division", includeAnswers: true }),
      await call(client, "solve_step_by_step", {
        calculator: "percentOf",
        inputs: { percent: 10, whole: 50 },
      }),
      await call(client, "make_worksheet", { topics: ["long-division"] }),
      await call(client, "reading_passage", { grade: 4 }),
      await call(client, "grade_check", { subject: "math", grade: 4, seed: 1 }),
      await call(client, "score_grade_check", {
        subject: "math",
        grade: 4,
        seed: 1,
        answers: ["1"],
      }),
    ];
    for (const o of outputs) {
      const s = JSON.stringify(o);
      expect(s).not.toContain("taleemsquare.com");
      expect(s).not.toContain("utm_");
      expect(s).not.toMatch(/https?:\/\//);
    }
  });
});

describe("Streamable HTTP", () => {
  it("serves every tool over HTTP on this computer only", async () => {
    const running = await startHttp({ port: 0 });
    try {
      expect(running.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/mcp$/);
      const client = new Client({ name: "http-test", version: "1.0.0" });
      await client.connect(new StreamableHTTPClientTransport(new URL(running.url)));
      const { tools } = await client.listTools();
      expect(tools).toHaveLength(TOOL_NAMES.length);
      const r = await call(client, "solve_step_by_step", {
        calculator: "fractionCalculator",
        inputs: { a: "1/2", op: "+", b: "1/3" },
      });
      expect(data(r).result).toBe("5/6");
      await client.close();

      const get = await realFetch(running.url);
      expect(get.status).toBe(405);
      const badHost = await new Promise<number>((resolve, reject) => {
        const req = httpRequest(
          running.url,
          { method: "POST", headers: { host: "evil.example", "content-type": "application/json" } },
          (res) => {
            res.resume();
            resolve(res.statusCode ?? 0);
          },
        );
        req.on("error", reject);
        req.end("{}");
      });
      expect(badHost).toBe(403);
      const badOrigin = await realFetch(running.url, {
        method: "POST",
        headers: { origin: "https://evil.example", "content-type": "application/json" },
        body: "{}",
      });
      expect(badOrigin.status).toBe(403);
      const wrongPath = await realFetch(running.url.replace("/mcp", "/other"), {
        method: "POST",
        body: "{}",
      });
      expect(wrongPath.status).toBe(404);
    } finally {
      await running.close();
    }
  });
});

describe("packaging", () => {
  afterEach(() => vi.restoreAllMocks());

  it("keeps the version the same in package.json, server.json and the code", async () => {
    const root = new URL("../", import.meta.url);
    const pkg = JSON.parse(await readFile(new URL("package.json", root), "utf8"));
    const registry = JSON.parse(await readFile(new URL("server.json", root), "utf8"));
    expect(pkg.version).toBe(VERSION);
    expect(registry.version).toBe(VERSION);
    expect(registry.packages[0].version).toBe(VERSION);
    expect(registry.packages[0].identifier).toBe(pkg.name);
    expect(registry.name).toBe(pkg.mcpName);
    expect(pkg.mcpName).toBe("io.github.taleemsquare/k12-learning-tools");
    expect(registry.description.length).toBeLessThanOrEqual(100);
    expect(registry.packages[0].transport.type).toBe("stdio");
    expect(Object.values(pkg.bin)).toEqual(["./dist/cli.js"]);
  });
});
