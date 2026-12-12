#!/usr/bin/env node
import { parseArgs } from "node:util";
import { startHttp, startStdio } from "./transports.js";
import { VERSION } from "./version.js";

const HELP = `TaleemSquare K-12 Learning Tools: an MCP server

Usage:
  npx -y @taleemsquare/mcp-server [options]

Options:
  --http                Serve Streamable HTTP instead of stdio
  --port <number>       Port for --http (default 3333)
  --host <address>      Address for --http (default 127.0.0.1, this computer only)
  --output-dir <path>   Folder where make_worksheet may save HTML or PDF files.
                        Also read from TALEEMSQUARE_MCP_OUTPUT_DIR. Off by default.
  --no-tutoring-help    Leave out the tutoring_help tool
  --version             Print the version
  --help                Print this help

Stdio is the default and is what Claude Desktop, Cursor, VS Code and Windsurf use.
Nothing is tracked and no network requests are made.
`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      http: { type: "boolean", default: false },
      port: { type: "string" },
      host: { type: "string" },
      "output-dir": { type: "string" },
      "no-tutoring-help": { type: "boolean", default: false },
      version: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
    strict: true,
  });
  if (values.help) return void process.stdout.write(HELP);
  if (values.version) return void process.stdout.write(`${VERSION}\n`);
  const outputDir = values["output-dir"] ?? (process.env.TALEEMSQUARE_MCP_OUTPUT_DIR || undefined);
  const options = { outputDir, tutoringHelp: !values["no-tutoring-help"] };
  if (!values.http) return startStdio(options);
  const port = values.port === undefined ? 3333 : Number(values.port);
  if (!Number.isInteger(port) || port < 0 || port > 65535)
    throw new Error("--port must be a number from 0 to 65535");
  const running = await startHttp({ ...options, port, host: values.host });
  process.stderr.write(`TaleemSquare MCP server listening on ${running.url}\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
