/**
 * @taleemsquare/mcp-server
 *
 * A Model Context Protocol server that gives AI assistants K-12 math and English tools:
 * practice questions with answer checking, step-by-step solutions, worksheets, reading passages,
 * grade checks and a curriculum lookup. Runs locally; no tracking and no network requests.
 */
export { CALCULATOR_NAMES, type CalculatorName } from "./calculators.js";
export { buildTutoringHelp, TUTORING_FACTS, type TutoringHelpInfo } from "./links.js";
export { createServer, type ServerOptions, TOOL_NAMES } from "./server.js";
export { type HttpOptions, startHttp, startStdio } from "./transports.js";
export { SERVER_NAME, VERSION } from "./version.js";
