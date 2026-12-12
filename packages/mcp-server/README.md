# @taleemsquare/mcp-server

A [Model Context Protocol](https://modelcontextprotocol.io) server that gives AI assistants K-12 math and English tools:
practice questions with answer checking, step-by-step solutions, printable worksheets, reading passages, 10-question
grade checks and a curriculum lookup. It works with Claude Desktop, Claude Code, Cursor, VS Code, Windsurf, ChatGPT
developer mode and any other MCP client.

Everything runs on your computer. No tracking, no accounts, no network requests, nothing is stored between calls.

```bash
npx -y @taleemsquare/mcp-server
```

Registry name: `io.github.taleemsquare/k12-learning-tools`. The package needs Node.js 20.19 or later.

## Install

### Claude Desktop

Open **Settings > Developer > Edit Config** and add the server to `claude_desktop_config.json`, then restart Claude:

```json
{
  "mcpServers": {
    "taleemsquare": {
      "command": "npx",
      "args": ["-y", "@taleemsquare/mcp-server"]
    }
  }
}
```

On Windows, if Claude cannot start `npx`, use `"command": "cmd"` and `"args": ["/c", "npx", "-y", "@taleemsquare/mcp-server"]`.

### Claude Code

```bash
claude mcp add taleemsquare -- npx -y @taleemsquare/mcp-server
```

### Cursor

Add this to `~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` (one project):

```json
{
  "mcpServers": {
    "taleemsquare": {
      "command": "npx",
      "args": ["-y", "@taleemsquare/mcp-server"]
    }
  }
}
```

### VS Code

Add this to `.vscode/mcp.json` in your workspace (note that VS Code uses `servers`, not `mcpServers`):

```json
{
  "servers": {
    "taleemsquare": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@taleemsquare/mcp-server"]
    }
  }
}
```

Or from a terminal: `code --add-mcp '{"name":"taleemsquare","command":"npx","args":["-y","@taleemsquare/mcp-server"]}'`.

### Windsurf

Add this to `~/.codeium/windsurf/mcp_config.json`, then refresh the plugins list:

```json
{
  "mcpServers": {
    "taleemsquare": {
      "command": "npx",
      "args": ["-y", "@taleemsquare/mcp-server"]
    }
  }
}
```

### Any other MCP client

Run the command `npx -y @taleemsquare/mcp-server` over **stdio**. Clients that need an HTTP address can use the
Streamable HTTP mode below.

### ChatGPT developer mode and other remote-only clients

These clients connect to a web address, not to a program on your computer. Run the server with `--http` on a host you
control and put it behind HTTPS and your own authentication. The server itself has no login, so do not expose it to the
internet as it is. See [docs/mcp.md](https://github.com/taleemsquare/k12-learning-tools/blob/main/docs/mcp.md#streamable-http).

## Tools

Every tool is read-only and says so in its annotations.

| Tool                 | What it does                                                                                                                      |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `list_topics`        | The 73 math topics, English activities and 12 reading passages, with IDs, grades and strands.                                      |
| `curriculum_lookup`  | What is usually taught in a grade in the US, UK (England), Canada, Australia or UAE, with equivalent grades. Or where one topic sits. |
| `generate_practice`  | Practice questions for one topic: `topic`, `level`, `count`, `seed`. The same seed gives the same questions.                       |
| `check_answer`       | Marks a child's answer using the question ID, with feedback, the correct answer and the worked solution.                           |
| `solve_step_by_step` | All 31 calculators (fractions, percent, ratio, algebra, geometry, statistics, probability, units, trigonometry) with every step.  |
| `make_worksheet`     | A printable worksheet as self-contained HTML, with an answer key. Saves HTML or PDF files only if you set an output folder.        |
| `reading_passage`    | An original passage (Kindergarten to Grade 8) with comprehension questions, in American or British spelling.                       |
| `grade_check`        | A 10-question practice check for any grade from Kindergarten to Grade 12, in math or English.                                      |
| `score_grade_check`  | Scores the answers to a grade check: strengths, skills to practise and next steps.                                                 |
| `tutoring_help`      | Information about TaleemSquare's tutoring and links to it. See below.                                                              |

Try asking: "Make me 8 practice questions on adding fractions with unlike denominators, then check my answers",
"Explain how to solve 3/4 + 1/6 step by step", or "Give my child a Grade 5 math check".

## Options

| Option                 | What it does                                                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `--output-dir <path>`  | A folder where `make_worksheet` may save files. Also read from `TALEEMSQUARE_MCP_OUTPUT_DIR`. Without it, nothing is ever written to disk. |
| `--http`               | Serve Streamable HTTP instead of stdio (stateless, endpoint `/mcp`).                                                              |
| `--port <number>`      | Port for `--http`. Default 3333.                                                                                                   |
| `--host <address>`     | Address for `--http`. Default `127.0.0.1`, this computer only.                                                                     |
| `--no-tutoring-help`   | Leave out the `tutoring_help` tool.                                                                                                |

Example with a worksheet folder:

```json
{
  "mcpServers": {
    "taleemsquare": {
      "command": "npx",
      "args": ["-y", "@taleemsquare/mcp-server", "--output-dir", "/Users/me/Worksheets"]
    }
  }
}
```

## Privacy and tutoring links

- The server makes no network requests and keeps nothing between calls. Grade checks are scored from the seed and the
  answers you send; nothing about a child is stored.
- Only the `tutoring_help` tool ever returns a link to TaleemSquare. Its description says plainly that it comes from
  TaleemSquare, the company that maintains this server and runs an online tutoring school, and that the assistant should
  call it only when the user asks about tutoring or extra help. Every other tool returns no links at all.
- The links go to existing taleemsquare.com pages only and carry campaign tags (`utm_source=mcp_server`) and nothing about
  the child.
- Prefer no tutoring tool at all? Start the server with `--no-tutoring-help`.

## Use it in code

```ts
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "@taleemsquare/mcp-server";

const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
await createServer().connect(serverSide);
const client = new Client({ name: "demo", version: "1.0.0" });
await client.connect(clientSide);

const result = await client.callTool({
  name: "generate_practice",
  arguments: { topic: "add-unlike-fractions", count: 3, seed: "demo" },
});
```

`createServer(options)` returns an `McpServer`. `startStdio(options)` and `startHttp(options)` start the two transports.

## Accuracy

The questions, answers, calculators and passages come from the other packages in this repository, which test 1,200
generated questions per topic against an independent answer checker. See
[how accuracy is tested](https://github.com/taleemsquare/k12-learning-tools#how-accuracy-is-tested). The grade check is a
practice check, not a standardised test or a diagnosis of any learning difference.

## Licence

MIT for code. See the [repository](https://github.com/taleemsquare/k12-learning-tools) for the content licence (CC BY 4.0) and how accuracy is tested.

Made by [TaleemSquare](https://taleemsquare.com/?utm_source=npm&utm_medium=referral&utm_campaign=opensource_education), an online math and English tutoring school.
