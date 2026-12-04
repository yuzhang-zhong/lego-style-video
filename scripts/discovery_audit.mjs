#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const QUERY_FILE = path.join(ROOT, "tests", "discovery_queries.json");

function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) throw new Error("skills/lego-style-video/SKILL.md is missing YAML frontmatter");
  const nameMatch = match[1].match(/^name:\s*(\S+)\s*$/m);
  if (!nameMatch) throw new Error("SKILL.md frontmatter is missing name");
  return { name: nameMatch[1], text: match[1] };
}

function normalize(value) {
  return value.normalize("NFKC").toLocaleLowerCase("en");
}

export function auditLocalDiscovery(root = ROOT) {
  const config = JSON.parse(fs.readFileSync(path.join(root, "tests", "discovery_queries.json"), "utf8"));
  const skillMarkdown = fs.readFileSync(path.join(root, "skills", "lego-style-video", "SKILL.md"), "utf8");
  const frontmatter = parseFrontmatter(skillMarkdown);
  const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const searchableSurface = normalize(
    [
      frontmatter.text,
      fs.readFileSync(path.join(root, "README.md"), "utf8"),
      fs.readFileSync(path.join(root, "README.zh-CN.md"), "utf8"),
      fs.readFileSync(path.join(root, "llms.txt"), "utf8"),
      fs.readFileSync(path.join(root, "CITATION.cff"), "utf8"),
      fs.readFileSync(path.join(root, "plugin.json"), "utf8"),
      skillMarkdown,
      packageJson.description,
      packageJson.keywords.join(" "),
      fs.readFileSync(path.join(root, ".claude-plugin", "plugin.json"), "utf8"),
      fs.readFileSync(path.join(root, ".cursor-plugin", "plugin.json"), "utf8"),
      fs.readFileSync(path.join(root, "agents", "openai.yaml"), "utf8")
    ].join("\n")
  );

  const checks = [
    {
      id: "canonical-skill-name",
      passed: frontmatter.name === config.expectedSkill,
      detail: frontmatter.name === config.expectedSkill ? config.expectedSkill : `expected ${config.expectedSkill}, found ${frontmatter.name}`
    }
  ];

  for (const relativePath of config.requiredPaths) {
    const passed = fs.existsSync(path.join(root, relativePath));
    checks.push({ id: `path:${relativePath}`, passed, detail: passed ? "present" : "missing" });
  }

  for (const command of config.requiredInstallCommands) {
    const passed = searchableSurface.includes(normalize(command));
    checks.push({ id: `install:${command.split(" ").slice(0, 2).join(" ")}`, passed, detail: passed ? "documented" : "missing" });
  }

  for (const query of config.queries) {
    const missingTerms = query.requiredTerms.filter((term) => !searchableSurface.includes(normalize(term)));
    checks.push({
      id: `query:${query.id}`,
      passed: missingTerms.length === 0,
      detail: missingTerms.length === 0 ? query.query : `missing: ${missingTerms.join(", ")}`
    });
  }

  return {
    mode: "local",
    repository: config.repository,
    expectedSkill: config.expectedSkill,
    passed: checks.every((c) => c.passed),
    checks
  };
}

function auditRemoteDiscovery(localReport) {
  const config = JSON.parse(fs.readFileSync(QUERY_FILE, "utf8"));
  const checks = [];
  for (const query of config.queries) {
    const result = spawnSync("gh", ["skill", "search", query.query, "--limit", "30", "--json", "skillName,repo,path,stars"], {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 4 * 1024 * 1024
    });
    if (result.status !== 0) {
      checks.push({ id: `remote-query:${query.id}`, passed: false, detail: (result.stderr || result.stdout || `gh exited ${result.status}`).trim() });
      continue;
    }
    let matches;
    try {
      matches = JSON.parse(result.stdout);
    } catch (err) {
      checks.push({ id: `remote-query:${query.id}`, passed: false, detail: `JSON parse failed: ${err.message}` });
      continue;
    }
    const match = matches.find((item) => item.skillName === localReport.expectedSkill && item.repo === localReport.repository);
    checks.push({ id: `remote-query:${query.id}`, passed: Boolean(match), detail: match ? match.path : "not in first 30 results" });
  }
  const preview = spawnSync("gh", ["skill", "preview", config.repository, config.expectedSkill], { cwd: ROOT, encoding: "utf8" });
  checks.push({ id: "remote-preview", passed: preview.status === 0, detail: preview.status === 0 ? "preview ok" : (preview.stderr || "failed").trim() });
  return { mode: "remote", repository: config.repository, expectedSkill: config.expectedSkill, passed: checks.every((c) => c.passed), checks };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const isRemote = process.argv.includes("--remote");
  const outIdx = process.argv.indexOf("--out");
  const outPath = outIdx !== -1 && process.argv[outIdx + 1] ? process.argv[outIdx + 1] : "";
  const localReport = auditLocalDiscovery(ROOT);
  const report = isRemote ? auditRemoteDiscovery(localReport) : localReport;
  if (outPath) fs.writeFileSync(path.resolve(outPath), JSON.stringify(report, null, 2), "utf8");
  for (const c of report.checks) {
    console.log(`${c.passed ? "PASS" : "FAIL"}  ${c.id}  ${c.detail}`);
  }
  if (!report.passed) process.exit(1);
}
