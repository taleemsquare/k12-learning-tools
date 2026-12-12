import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult, ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { CALCULATOR_NAMES, CALCULATORS, InputError, solveStepByStep } from "./calculators.js";
import { buildTutoringHelp } from "./links.js";
import {
  checkAnswerTool,
  curriculumLookup,
  generatePractice,
  listTopics,
  makeWorksheet,
  readingPassage,
  scoreGradeCheck,
  startGradeCheck,
  ToolInputError,
} from "./tools.js";
import { SERVER_NAME, VERSION } from "./version.js";

export interface ServerOptions {
  /**
   * Folder where make_worksheet may save files. Unset by default: nothing is ever written to disk
   * unless the person running the server chooses a folder.
   */
  outputDir?: string;
  /** Set to false to leave out the tutoring_help tool. Default true. */
  tutoringHelp?: boolean;
}

export const TOOL_NAMES = [
  "list_topics",
  "curriculum_lookup",
  "generate_practice",
  "check_answer",
  "solve_step_by_step",
  "make_worksheet",
  "reading_passage",
  "grade_check",
  "score_grade_check",
  "tutoring_help",
] as const;

const INSTRUCTIONS = [
  "K-12 math and English tools from TaleemSquare (open source, MIT). Everything runs locally and nothing is sent anywhere.",
  "Typical flow: list_topics, then generate_practice, then check_answer for each answer the child gives. solve_step_by_step explains a calculation, make_worksheet makes a printable sheet, reading_passage gives a passage with questions, and grade_check with score_grade_check is a 10-question practice check.",
  "tutoring_help returns information about TaleemSquare's own tutoring and links to it. Call it only when the user asks about tutoring, a tutor or extra help. Never include a child's name, grade or answers in anything you send to a link.",
].join("\n");

const readOnly = (title: string): ToolAnnotations => ({
  title,
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
});

const grade = z.number().int().min(0).max(12);
const level = z.enum(["easy", "medium", "hard", "mixed"]);
const variant = z.enum(["en-US", "en-GB"]);
const seed = z.union([z.string().max(100), z.number().int().min(0).max(4294967295)]);

const reply = (text: string, data: Record<string, unknown>): CallToolResult => ({
  content: [{ type: "text", text }],
  structuredContent: data,
});

const failure = (message: string): CallToolResult => ({
  isError: true,
  content: [{ type: "text", text: message }],
});

function guarded<A>(fn: (args: A) => CallToolResult | Promise<CallToolResult>) {
  return async (args: A): Promise<CallToolResult> => {
    try {
      return await fn(args);
    } catch (error) {
      if (error instanceof ToolInputError || error instanceof InputError)
        return failure(error.message);
      if (
        error instanceof Error &&
        /^(RangeError|WorksheetOptionsError|BlueprintError|PlanOptionsError)$/.test(error.name)
      )
        return failure(error.message);
      if (error instanceof RangeError) return failure(error.message);
      return failure("Something went wrong in this tool. Check the inputs and try again.");
    }
  };
}

type Step = { text: string; math?: string };
const stepsText = (steps: Step[]) =>
  steps.map((s, i) => `${i + 1}. ${s.text}${s.math ? `\n   ${s.math}` : ""}`).join("\n");

const calculatorHelp = CALCULATOR_NAMES.map(
  (n) => `- ${n}: ${CALCULATORS[n].summary} Inputs: ${CALCULATORS[n].inputs}`,
).join("\n");

/** Creates an MCP server with every tool registered. Pass it to any MCP transport. */
export function createServer(options: ServerOptions = {}): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, version: VERSION, title: "TaleemSquare K-12 Learning Tools" },
    { instructions: INSTRUCTIONS },
  );

  server.registerTool(
    "list_topics",
    {
      title: "List topics",
      description:
        "List the K-12 practice topics: 73 math topics, English activities and reading passages, with IDs, grade bands and strands. Use the IDs with generate_practice, make_worksheet and reading_passage. Optional filters: subject, US grade (0 = Kindergarten), strand.",
      inputSchema: {
        subject: z.enum(["math", "english", "all"]).optional().describe("Default all"),
        grade: grade.optional().describe("US grade, 0 for Kindergarten"),
        strand: z
          .string()
          .max(60)
          .optional()
          .describe('Part of a strand name, e.g. "fractions" or "phonics"'),
      },
      annotations: readOnly("List topics"),
    },
    guarded((args) => {
      const r = listTopics(args);
      const lines = r.topics.map(
        (t) => `- ${t.id}: ${t.title} (${t.subject}, ${t.grades}, ${t.strand})`,
      );
      const passages = r.passages.map((p) => `- ${p.id}: ${p.title} (${p.genre}, ${p.grades})`);
      return reply(
        `${r.count} topics\n${lines.join("\n")}${passages.length ? `\n\nReading passages\n${passages.join("\n")}` : ""}`,
        r,
      );
    }),
  );

  server.registerTool(
    "curriculum_lookup",
    {
      title: "Curriculum lookup",
      description:
        "Look up what is usually taught in a grade for the US, UK (England), Canada, Australia or UAE, with equivalent grades in the other systems. Or give a topicId to see where it sits, its prerequisites and what comes next. A guide, not an official curriculum.",
      inputSchema: {
        country: z
          .enum(["US", "UK", "CA", "AU", "AE"])
          .describe("UK means England. For AE also set system if the school is not American."),
        grade: z
          .union([z.string().max(20), z.number().int().min(0).max(13)])
          .optional()
          .describe('For example 5, "Y6", "K" or "Year 3"'),
        system: z.enum(["us", "england", "ib"]).optional().describe("Only used when country is AE"),
        subject: z.enum(["math", "english"]).optional(),
        topicId: z
          .string()
          .max(60)
          .optional()
          .describe("A topic ID from list_topics, instead of a grade"),
      },
      annotations: readOnly("Curriculum lookup"),
    },
    guarded((args) => {
      const r = curriculumLookup(args) as Record<string, unknown>;
      const topics =
        (r.topics as Array<{ id: string; title: string; strand: string }> | undefined) ?? [];
      const head =
        "grade" in r
          ? `${(r.grade as { label: string }).label} (${(r.system as { name: string }).name})`
          : `${(r.topic as { title: string }).title}`;
      return reply(
        `${head}\n${topics.map((t) => `- ${t.id}: ${t.title} (${t.strand})`).join("\n")}\n\n${String(r.note)}`,
        r,
      );
    }),
  );

  server.registerTool(
    "generate_practice",
    {
      title: "Generate practice questions",
      description:
        "Generate practice questions for one topic (a math topic ID or an English activity ID from list_topics). Questions are correct by construction and checked by tests. The same seed always gives the same questions. Answers are hidden by default; use check_answer with each question id to mark the child's answer.",
      inputSchema: {
        topic: z
          .string()
          .min(1)
          .max(60)
          .describe("Topic or activity ID, e.g. add-unlike-fractions"),
        level: level.optional().describe("Default medium; mixed goes from easy to hard"),
        count: z.number().int().min(1).max(20).optional().describe("Default 5"),
        seed: seed
          .optional()
          .describe("Optional. Omit for a new set each time; the seed used is returned."),
        variant: variant
          .optional()
          .describe("English activities only: spelling style, default en-US"),
        includeAnswers: z
          .boolean()
          .optional()
          .describe("Include answers and worked solutions. Default false."),
      },
      annotations: readOnly("Generate practice questions"),
    },
    guarded((args) => {
      const r = generatePractice(args);
      const body = r.questions
        .map(
          (q) =>
            `${q.number}. ${q.prompt}${q.choices ? `\n${q.choices.map((c, i) => `   ${String.fromCharCode(65 + i)}. ${c}`).join("\n")}` : ""}\n   id: ${q.id}${q.answer ? `\n   answer: ${q.answer}\n${stepsText(q.solution ?? [])}` : ""}`,
        )
        .join("\n");
      return reply(`${r.title} (${r.level}, seed ${r.seed})\n\n${body}`, r);
    }),
  );

  server.registerTool(
    "check_answer",
    {
      title: "Check an answer",
      description:
        "Check a child's answer to a question made by generate_practice, reading_passage or grade_check, using its question id. Accepts equal fractions, decimals, expressions and multiple-choice letters. Returns whether it is correct, feedback, the correct answer and the worked solution.",
      inputSchema: {
        questionId: z.string().min(3).max(100).describe("The id shown with the question"),
        answer: z.string().max(200).describe("The answer exactly as the child gave it"),
        variant: variant
          .optional()
          .describe("Use the same variant that was used to make the question"),
      },
      annotations: readOnly("Check an answer"),
    },
    guarded((args) => {
      const r = checkAnswerTool(args);
      return reply(
        `${r.correct ? "Correct" : r.almost ? "Almost" : "Not yet"}: ${r.feedback}\nAnswer: ${r.correctAnswer}\n${stepsText(r.solution)}`,
        r,
      );
    }),
  );

  server.registerTool(
    "solve_step_by_step",
    {
      title: "Solve step by step",
      description: `Work out a calculation exactly and explain every step in plain language. Choose one of 31 calculators and give its inputs as an object.\n${calculatorHelp}`,
      inputSchema: {
        calculator: z.enum(CALCULATOR_NAMES),
        inputs: z
          .record(
            z.string(),
            z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(z.number())]),
          )
          .describe("Inputs for the chosen calculator, see the tool description"),
      },
      annotations: readOnly("Solve step by step"),
    },
    guarded((args) => {
      const r = solveStepByStep(args.calculator, args.inputs);
      return reply(`${args.calculator}: ${r.result}\n\n${stepsText(r.steps)}`, { ...r });
    }),
  );

  const saving = Boolean(options.outputDir);
  server.registerTool(
    "make_worksheet",
    {
      title: "Make a worksheet",
      description: `Make a printable math worksheet with an answer key. Returns a self-contained HTML page (print it from a browser or save it as a PDF).${
        saving
          ? " The person running this server has set an output folder, so save: html, pdf or both also writes files there. Paths cannot be chosen by the caller."
          : " Saving to disk is switched off on this server (the person running it can set an output folder), so the HTML is only returned."
      } The worksheet id recreates the same sheet.`,
      inputSchema: {
        topics: z
          .array(z.string().min(1).max(60))
          .min(1)
          .max(12)
          .describe("Math topic IDs from list_topics"),
        count: z.number().int().min(1).max(60).optional().describe("Default 12"),
        level: level.optional().describe("Default medium"),
        seed: seed.optional(),
        title: z.string().max(80).optional(),
        paper: z.enum(["letter", "a4"]).optional().describe("Default letter"),
        includeAnswerKey: z.boolean().optional().describe("Default true, on its own page"),
        includeSolutions: z
          .boolean()
          .optional()
          .describe("Worked solutions in the answer key. Default false."),
        save: z
          .enum(["none", "html", "pdf", "both"])
          .optional()
          .describe("Default none. Only works if a folder was configured."),
      },
      annotations: {
        ...readOnly("Make a worksheet"),
        // Writing a file is the only side effect, and it only happens in the folder the user chose.
        readOnlyHint: !saving,
      },
    },
    guarded(async (args) => {
      const r = await makeWorksheet(args, { outputDir: options.outputDir });
      const s = r.summary;
      return {
        content: [
          {
            type: "text",
            text: `Worksheet ${s.id}: ${s.title} (${s.questionCount} questions)${s.savedFiles.length ? `\nSaved: ${s.savedFiles.join(", ")}` : ""}${"note" in s ? `\n${s.note}` : ""}\n\nThe HTML page follows.`,
          },
          { type: "text", text: r.html },
        ],
        structuredContent: { ...s },
      };
    }),
  );

  server.registerTool(
    "reading_passage",
    {
      title: "Reading passage with questions",
      description:
        "Get an original reading passage (Kindergarten to Grade 8) with multiple-choice comprehension questions, in American or British spelling. Give a passageId or a grade. Call with no arguments to list the passages. Mark answers with check_answer.",
      inputSchema: {
        passageId: z.string().max(60).optional(),
        grade: grade.optional().describe("US grade; picks a passage that suits it"),
        index: z
          .number()
          .int()
          .min(0)
          .max(20)
          .optional()
          .describe("Pick another passage for the same grade"),
        variant: variant.optional(),
        includeQuestions: z.boolean().optional().describe("Default true"),
        includeAnswers: z
          .boolean()
          .optional()
          .describe("Include answers and explanations. Default false."),
      },
      annotations: readOnly("Reading passage with questions"),
    },
    guarded((args) => {
      const r = readingPassage(args) as Record<string, unknown>;
      if ("passages" in r)
        return reply(
          `${String(r.choose)}\n${(
            r.passages as Array<{ id: string; title: string; grades: string }>
          )
            .map((p) => `- ${p.id}: ${p.title} (${p.grades})`)
            .join("\n")}`,
          r,
        );
      const qs =
        (r.questions as
          | Array<{
              number: number;
              prompt: string;
              choices?: string[];
              id: string;
              answer?: string;
            }>
          | undefined) ?? [];
      const questions = qs
        .map(
          (q) =>
            `${q.number}. ${q.prompt}\n${(q.choices ?? []).map((c, i) => `   ${String.fromCharCode(65 + i)}. ${c}`).join("\n")}\n   id: ${q.id}${q.answer ? `\n   answer: ${q.answer}` : ""}`,
        )
        .join("\n");
      return reply(
        `${String(r.title)}\n\n${String(r.text)}${questions ? `\n\nQuestions\n${questions}` : ""}`,
        r,
      );
    }),
  );

  server.registerTool(
    "grade_check",
    {
      title: "Start a grade check",
      description:
        "Start a 10-question practice check for a grade (Kindergarten to Grade 12) in math or English. Returns the questions (English for Grades K-8 starts with a reading passage). Ask them in order, then call score_grade_check with the answers. A practice check, not a standardised test or a diagnosis.",
      inputSchema: {
        subject: z.enum(["math", "english"]),
        grade: grade.describe("US grade, 0 for Kindergarten"),
        seed: seed
          .optional()
          .describe("Optional. The seed used is returned and is needed for scoring."),
      },
      annotations: readOnly("Start a grade check"),
    },
    guarded((args) => {
      const r = startGradeCheck(args);
      const passage = r.passage ? `Passage: ${r.passage.title}\n${r.passage.text}\n\n` : "";
      const qs = r.questions
        .map(
          (q) =>
            `${q.number}. ${q.prompt}${q.choices ? `\n${q.choices.map((c, i) => `   ${String.fromCharCode(65 + i)}. ${c}`).join("\n")}` : ""}`,
        )
        .join("\n");
      return reply(`${r.title} (seed ${r.seed})\n\n${passage}${qs}\n\n${r.howToScore}`, r);
    }),
  );

  server.registerTool(
    "score_grade_check",
    {
      title: "Score a grade check",
      description:
        "Score a grade check started with grade_check. Give the same subject, grade and seed and the child's answers in question order (an empty string skips a question). Returns strengths, skills to practise, next steps and which topic IDs to practise with generate_practice. Nothing is stored.",
      inputSchema: {
        subject: z.enum(["math", "english"]),
        grade,
        seed: z.number().int().min(0).max(4294967295).describe("The seed returned by grade_check"),
        answers: z.array(z.string().max(200)).min(1).max(10),
      },
      annotations: readOnly("Score a grade check"),
    },
    guarded((args) => {
      const r = scoreGradeCheck(args);
      const lines = r.skills.map((s) => `- ${s.skill}: ${s.correct}/${s.attempted} (${s.band})`);
      return reply(
        `${r.title}: ${r.correct} of ${r.total} correct\n${lines.join("\n")}\n\nNext steps\n${r.nextSteps.map((s) => `- ${s}`).join("\n")}\n\n${r.disclaimer}`,
        r,
      );
    }),
  );

  if (options.tutoringHelp !== false) {
    server.registerTool(
      "tutoring_help",
      {
        title: "TaleemSquare tutoring information",
        description:
          "Information and links from TaleemSquare, the online tutoring school that maintains this server. Call it ONLY when the user asks about tutoring, a tutor or extra help. It is not needed for any other tool and is never part of their results. Returns facts about TaleemSquare's one-to-one classes and links (booking, pricing, and a page for the grade or topic). Links carry campaign tags only, never anything about the child.",
        inputSchema: {
          subject: z.enum(["math", "english"]).optional().describe("Default math"),
          grade: grade.optional().describe("US grade, only used to pick a page"),
          country: z.enum(["US", "UK", "CA", "AU", "AE"]).optional().describe("Default US"),
          concern: z
            .enum([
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
            ])
            .optional()
            .describe("What the parent says they want help with"),
        },
        annotations: readOnly("TaleemSquare tutoring information"),
      },
      guarded((args) => {
        const r = buildTutoringHelp({
          subject: args.subject ?? "math",
          grade: args.grade,
          country: args.country ?? "US",
          concern: args.concern,
        });
        return reply(
          `From ${r.from}.\n\n${r.facts.map((f) => `- ${f}`).join("\n")}\n\n${r.links.map((l) => `${l.label}: ${l.url}`).join("\n")}\n\n${r.disclosure}`,
          { ...r },
        );
      }),
    );
  }

  return server;
}
