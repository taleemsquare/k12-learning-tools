# MCP directories: exact submission text and steps

Do these only AFTER `v0.2.0` is tagged and `@taleemsquare/mcp-server@0.2.0` is live on npm. Nothing here has been submitted.
Checked against the directories' public pages on 12 Dec 2026. Forms change, so where a step says "check", look at the page first.

## Listing text to reuse

| Field            | Text                                                                                                                         |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Name             | TaleemSquare K-12 Learning Tools                                                                                             |
| Registry name    | `io.github.taleemsquare/k12-learning-tools`                                                                                  |
| npm package      | `@taleemsquare/mcp-server`                                                                                                   |
| Repository       | https://github.com/taleemsquare/k12-learning-tools (server in `packages/mcp-server`)                                         |
| Homepage         | https://github.com/taleemsquare/k12-learning-tools/tree/main/packages/mcp-server#readme                                      |
| Licence          | MIT (code), CC BY 4.0 (content)                                                                                              |
| Maintainer       | TaleemSquare, https://taleemsquare.com                                                                                       |
| Category / tags  | Education; math, English, K-12, tutoring, worksheets, homeschool, practice questions, curriculum                              |
| Install (stdio)  | `npx -y @taleemsquare/mcp-server`                                                                                            |
| Transports       | stdio (default), Streamable HTTP (`--http --port 3333`, stateless, local only by default)                                    |

**Short description (91 characters, also in `server.json`):**
K-12 math and English tools: practice, answer checking, step-by-step solutions, worksheets.

**One-line description (for lists):**
K-12 math and English tools for AI assistants: practice questions with answer checking, step-by-step solutions for 31 calculators, printable worksheets, reading passages, 10-question grade checks and a US/UK/Canada/Australia curriculum lookup. Runs locally, no tracking.

**Long description (for forms with a text box):**

> TaleemSquare K-12 Learning Tools is an open-source MCP server (MIT) that gives AI assistants tested K-12 math and English tools. Ten read-only tools: `list_topics`, `curriculum_lookup`, `generate_practice` (73 math topics plus English activities, three levels, seeded and repeatable), `check_answer` (accepts equal fractions, decimals, expressions and choice letters), `solve_step_by_step` (31 calculators: fractions, percent, ratio, algebra, geometry, statistics, probability, units, trigonometry), `make_worksheet` (self-contained HTML; saves HTML or PDF only to a folder the user configures), `reading_passage` (original passages with questions, US or UK spelling), `grade_check` and `score_grade_check` (a 10-question practice check for Kindergarten to Grade 12), and `tutoring_help`.
>
> Everything runs on your computer. There is no tracking, no account and no network request, and nothing is stored between calls. Questions and answers come from the same tested code as the rest of the repository (1,200 generated questions per topic are checked against an independent answer checker). Works with Claude Desktop, Claude Code, Cursor, VS Code, Windsurf and any MCP client over stdio, or over stateless Streamable HTTP.
>
> Disclosure: the server is maintained by TaleemSquare, an online tutoring school. Only the `tutoring_help` tool returns information and links about it, its description says so plainly, and the assistant is told to call it only when the user asks about tutoring. It can be removed with `--no-tutoring-help`. No other tool returns a link.

**Config snippet (stdio):**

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

Start with the official registry (section 1): several directories pick servers up from it.

---

## 1. Official MCP Registry (registry.modelcontextprotocol.io)

Prerequisite: `@taleemsquare/mcp-server@0.2.0` is on npm (the registry reads `mcpName` from the published package and checks it equals `name` in `server.json`; both are `io.github.taleemsquare/k12-learning-tools`).

**Automatic (preferred).** The tag workflow already has an `mcp-registry` job (`.github/workflows/release.yml`) that runs after the npm publish,
signs in with `mcp-publisher login github-oidc`, sets the version in `server.json` from the tag and runs `mcp-publisher publish`. Nothing to do except
tag. GitHub OIDC is the route that works for the organisation namespace `io.github.taleemsquare/*`.

**Manual, if the job fails or you want to publish by hand:**

1. Install the CLI (macOS/Linux): `brew install mcp-publisher`, or
   `curl -L "https://github.com/modelcontextprotocol/registry/releases/latest/download/mcp-publisher_$(uname -s | tr '[:upper:]' '[:lower:]')_$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/').tar.gz" | tar xz mcp-publisher && sudo mv mcp-publisher /usr/local/bin/`
2. `cd packages/mcp-server`
3. `mcp-publisher validate` (checks `server.json` without publishing).
4. Log in with GitHub. Important: the registry only grants an **organisation** namespace (`io.github.taleemsquare/`) to an **Owner** of that GitHub organisation,
   and the interactive `mcp-publisher login github` device flow currently cannot prove that (registry issue #1468). Use a token instead:
   create a GitHub personal access token as an Owner of `taleemsquare` (classic: scope `read:org`; fine-grained: Organization permissions, Members, read-only; no repository scopes), then
   `mcp-publisher login github --token <TOKEN>`. If you only want a personal namespace you would have to rename the server to `io.github.<your-username>/...`
   in both `package.json` (`mcpName`) and `server.json`, and republish npm.
5. `mcp-publisher publish`. Expected output ends with `Successfully published`.
6. Verify: `curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.taleemsquare/k12-learning-tools"`.

For each later release: bump `version` and `packages[0].version` in `server.json` together with the npm version (the workflow does this from the tag), publish npm first, then the registry.
The registry limits `description` to 100 characters; the one in `server.json` is 91 characters (a test checks it stays at 100 or fewer).

## 2. Smithery (smithery.ai)

Smithery lists servers in two ways. Check https://smithery.ai/docs/build/publish before starting, because its flow has changed more than once.

- **Remote (URL) server:** needs a public HTTPS Streamable HTTP endpoint. Our `--http` mode is stateless and has no authentication of its own, so only do this on a host you control, behind HTTPS
  (and a gateway if you want access limits). Then go to https://smithery.ai/new, enter the endpoint URL (ending in `/mcp`) and finish the flow, or
  `smithery mcp publish "https://YOUR-HOST/mcp" -n taleemsquare/k12-learning-tools`.
- **Local (stdio) server:** Smithery asks for a pre-built MCPB bundle (`.mcpb`), not an npm package. This needs an MCPB `manifest.json` for the server that is **not in this repository yet**; building the bundle is a separate small task (`npx @anthropic-ai/mcpb init`, then `mcpb pack`, then `smithery mcp publish ./server.mcpb -n taleemsquare/k12-learning-tools`; check the MCPB docs for the current manifest fields).
- Fields to paste: display name, description (one-line description above), homepage, and the tools list from the long description. Do not add a logo that is not ours.

Recommendation: do the local bundle only if you want Smithery installs; it is optional.

## 3. Glama (glama.ai/mcp/servers)

Glama crawls GitHub on its own, so the repository may already be listed. Check https://glama.ai/mcp/servers for `taleemsquare/k12-learning-tools` first.

1. If it is not listed, click **Add Server** on https://glama.ai/mcp/servers and give the repository URL `https://github.com/taleemsquare/k12-learning-tools`.
2. Claim it. Organisation repositories must claim with a `glama.json` file in the repository root (personal repositories can claim by signing in with GitHub). Add, via a normal PR:

   ```json
   {
     "$schema": "https://glama.ai/mcp/schemas/server.json",
     "maintainers": ["<github-username-of-a-maintainer>"]
   }
   ```

   Then run the Claim flow again on the listing. (Replace the placeholder with a real GitHub username; it has not been added to the repo.)
3. Because this is a monorepo, Glama may need a Dockerfile or a build command to inspect the server. In the claimed listing, point it at `packages/mcp-server`; the build is `pnpm install && pnpm build` and the start command is `node packages/mcp-server/dist/cli.js`.
4. Once listed, copy the score badge (used for the awesome-mcp-servers line below):
   `[![taleemsquare/k12-learning-tools MCP server](https://glama.ai/mcp/servers/taleemsquare/k12-learning-tools/badges/score.svg)](https://glama.ai/mcp/servers/taleemsquare/k12-learning-tools)`
   (confirm the exact URL on the listing page; the owner part can differ).

## 4. mcp.so

1. Go to https://mcp.so/submit and sign in (the header has a Sign In link).
2. Type: **MCP Server**. Repository URL: `https://github.com/taleemsquare/k12-learning-tools`. Name: `TaleemSquare K-12 Learning Tools`.
3. The page offers a free option that is reviewed, and a paid option (about $69 one time, published without review). Choose the free review.
4. After approval, open the listing and check the install config shows `npx -y @taleemsquare/mcp-server`; if it asks for a description, use the one-line description above.

## 5. PulseMCP (pulsemcp.com)

PulseMCP indexes servers from the official MCP Registry and from GitHub, so after step 1 it may appear on its own within a few days (I could not load PulseMCP's pages from this environment to confirm; check).
If it does not appear, use the submit form at https://www.pulsemcp.com/submit with:

- URL: `https://github.com/taleemsquare/k12-learning-tools/tree/main/packages/mcp-server`
- npm package: `@taleemsquare/mcp-server`
- Short description: the one-line description above.

If your server is listed and you want to correct or claim the entry, PulseMCP has a contact form on its site; mention the registry name `io.github.taleemsquare/k12-learning-tools`.

## 6. awesome-mcp-servers (github.com/punkpeye/awesome-mcp-servers)

Rules from its CONTRIBUTING.md: public GitHub repository; PRs must include a backlink to the server's Glama listing (do step 3 first); keep alphabetical order within the category; one server per line; short, plain description.

1. Fork `punkpeye/awesome-mcp-servers`, create a branch `add-taleemsquare-k12-learning-tools`.
2. In `README.md`, find the category `### 🎓 Education`. Insert this line in alphabetical order by the part after `[`: after `Smartoire/paxaver-mcp` and before `TantiE100/pktctl`:

   ```markdown
   - [taleemsquare/k12-learning-tools](https://github.com/taleemsquare/k12-learning-tools) [![taleemsquare/k12-learning-tools MCP server](https://glama.ai/mcp/servers/taleemsquare/k12-learning-tools/badges/score.svg)](https://glama.ai/mcp/servers/taleemsquare/k12-learning-tools) 📇 🏠 🍎 🪟 🐧 - K-12 math and English tools for AI assistants: practice questions with answer checking, step-by-step solutions for 31 calculators, worksheets, reading passages and grade checks. Runs locally; no tracking.
   ```

   Legend used: 📇 TypeScript codebase, 🏠 local service, 🍎 🪟 🐧 macOS, Windows and Linux. (Replace the badge URL with the one from your Glama listing if it differs.)
3. Commit: `git commit -m "Add taleemsquare/k12-learning-tools"`.
4. PR title: `Add taleemsquare/k12-learning-tools`. PR body:

   ```text
   Adds TaleemSquare K-12 Learning Tools (MIT), an MCP server with ten read-only K-12 math and English tools: practice questions, answer checking, step-by-step solutions, worksheets, reading passages and grade checks.

   - Repository: https://github.com/taleemsquare/k12-learning-tools (server in packages/mcp-server)
   - npm: @taleemsquare/mcp-server (npx -y @taleemsquare/mcp-server)
   - Glama listing: https://glama.ai/mcp/servers/taleemsquare/k12-learning-tools
   - Disclosure: I maintain this project for TaleemSquare, an online tutoring school. Only the tutoring_help tool returns links to it, its description says so, and it can be turned off with --no-tutoring-help.
   ```

## Order and timing

1. Tag and publish (npm), let the `mcp-registry` job finish, check the registry search URL.
2. Glama claim (needs a `glama.json` PR merged first), then awesome-mcp-servers PR.
3. mcp.so, then PulseMCP (only if it has not appeared), then Smithery if you want it.

Keep the claims in every listing to what the README says. Do not add review counts, ratings, student numbers or results.
