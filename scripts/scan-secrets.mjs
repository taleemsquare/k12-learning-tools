// Scans every file that would be committed for secrets and personal data before anything is published.
// Exits 1 and prints only the file, line and rule (never the matched value).
import { execSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const RULES = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/],
  ["AWS access key", /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ["GitHub token", /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{60,}\b/],
  ["npm token", /\bnpm_[A-Za-z0-9]{36}\b/],
  ["Stripe key", /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/],
  ["Google API key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["Slack token", /\bxox[abpors]-[A-Za-z0-9-]{10,}\b/],
  ["OpenAI or Anthropic key", /\b(?:sk-[A-Za-z0-9]{32,}|sk-ant-[A-Za-z0-9_-]{20,})\b/],
  ["JWT", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
  [
    "password assignment",
    /\b(?:password|passwd|pwd|secret|api[_-]?key|token)\s*[:=]\s*["'][^"'\s]{8,}["']/i,
  ],
  [
    "connection string",
    /\b(?:postgres|postgresql|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s"'<>]+:[^\s"'<>]+@/i,
  ],
  [
    "email address",
    /\b[A-Za-z0-9._%+-]+@(?!example\.(?:com|org)\b|users\.noreply\.github\.com\b|anthropic\.com\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
  ],
  ["phone number", /(?:\+\d{1,3}[\s-]?)?\(?\d{3}\)?[\s-]\d{3}[\s-]\d{4}\b/],
];
const FORBIDDEN_FILES = [
  /(^|\/)\.env(\.|$)/,
  /\.(pem|key|p12|pfx|jks|keystore)$/i,
  /(^|\/)\.npmrc$/,
  /(^|\/)id_(rsa|ed25519)/,
];

const files = execSync("git ls-files --cached --others --exclude-standard", { encoding: "utf8" })
  .split("\n")
  .filter(Boolean);
let problems = 0;
for (const f of files) {
  if (FORBIDDEN_FILES.some((r) => r.test(f))) {
    console.error(`${f}: file type must never be committed`);
    problems++;
    continue;
  }
  if (statSync(f).size > 2_000_000 || /\.(png|jpe?g|gif|webp|woff2?|ico|pdf)$/i.test(f)) continue;
  const lines = readFileSync(f, "utf8").split("\n");
  lines.forEach((line, i) => {
    for (const [name, re] of RULES) {
      if (re.test(line)) {
        console.error(`${f}:${i + 1}: possible ${name}`);
        problems++;
      }
    }
  });
}
console.log(`${files.length} files scanned, ${problems} finding(s)`);
process.exit(problems ? 1 : 0);
