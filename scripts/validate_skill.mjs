#!/usr/bin/env node
/**
 * validate_skill.mjs
 * Zero-dependency package validator for lego-style-video.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getBundleFiles, normalizeRelativePath } from "./sync_skill_bundle.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function fail(message) {
  console.error(`VALIDATION FAILED: ${message}`);
  process.exit(1);
}

function readUtf8(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) fail(`Missing required file: ${relPath}`);
  return fs.readFileSync(full, "utf8");
}

function checkExists(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) fail(`Missing required file: ${relPath}`);
}

const requiredFiles = [
  "skills/lego-style-video/SKILL.md",
  "README.md",
  "README.zh-CN.md",
  "LICENSE",
  "CHANGELOG.md",
  "CITATION.cff",
  "llms.txt",
  "llms-full.txt",
  "package.json",
  "plugin.json",
  "agents/openai.yaml",
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  ".cursor-plugin/plugin.json",
  "assets/icon.svg",
  "docs/pipeline.svg",
  "docs/pipeline.en.svg",
  "docs/pipeline.zh.svg",
  "docs/discovery-evaluation.md",
  "references/minifigure-geometry-and-materials.md",
  "references/classic-brick-catalog.md",
  "references/model-prompt-playbook.md",
  "references/rescue-and-anti-drift.md",
  "references/short-video-beats-and-audio.md",
  "references/cinematic-brickfilm-craft.md",
  "references/brickfilm-archetypes-catalog.md",
  "templates/character_card_template.md",
  "templates/storyboard_template.md",
  "templates/shot_prompt_template.md",
  "templates/custom_story_spec.json",
  "scripts/minifig_spec.mjs",
  "scripts/engines.mjs",
  "scripts/shot_compiler.mjs",
  "scripts/drift_check.mjs",
  "scripts/render_preview.mjs",
  "scripts/compose_boards.ps1",
  "scripts/sync_skill_bundle.mjs",
  "scripts/discovery_audit.mjs",
  "tests/discovery_queries.json",
  "tests/run_tests.mjs",
  ".github/workflows/skill-validation.yml",
  "assets/library/catalog.json",
  "assets/showcase/minifig_turnaround_sheet.en.png",
  "assets/showcase/minifig_turnaround_sheet.zh.png",
  "assets/showcase/drift_rescue_comparison.en.png",
  "assets/showcase/drift_rescue_comparison.zh.png",
  "assets/showcase/classic_minifigs_lineup.en.png",
  "assets/showcase/classic_minifigs_lineup.zh.png",
  "assets/showcase/classic_faces_atlas.en.png",
  "assets/showcase/classic_faces_atlas.zh.png",
  "examples/dont-push-cat/README.md",
  "examples/dont-push-cat/character_card.md",
  "examples/dont-push-cat/storyboard.md",
  "examples/dont-push-cat/prompts.json",
  "examples/dont-push-cat/drift_report.md",
  "examples/dont-push-cat/assets/dontpush_storyboard_sheet.en.png",
  "examples/dont-push-cat/assets/dontpush_storyboard_sheet.zh.png",
  "examples/dont-push-cat/assets/dont_push_cat.gif",
  "examples/dont-push-cat/assets/dont_push_cat.mp4",
  "examples/rainy-night-umbrella/README.md",
  "examples/rainy-night-umbrella/character_card.md",
  "examples/rainy-night-umbrella/storyboard.md",
  "examples/rainy-night-umbrella/prompts.json",
  "examples/rainy-night-umbrella/drift_report.md",
  "examples/rainy-night-umbrella/assets/rainy_storyboard_sheet.en.png",
  "examples/rainy-night-umbrella/assets/rainy_storyboard_sheet.zh.png",
  "examples/rainy-night-umbrella/assets/rainy_night_umbrella.gif",
  "examples/rainy-night-umbrella/assets/rainy_night_umbrella.mp4",
  "examples/moon-flower-astronaut/README.md",
  "examples/moon-flower-astronaut/character_card.md",
  "examples/moon-flower-astronaut/storyboard.md",
  "examples/moon-flower-astronaut/prompts.json",
  "examples/moon-flower-astronaut/drift_report.md",
  "examples/moon-flower-astronaut/assets/moon_storyboard_sheet.en.png",
  "examples/moon-flower-astronaut/assets/moon_storyboard_sheet.zh.png",
  "examples/moon-flower-astronaut/assets/moon_flower_astronaut.gif",
  "examples/moon-flower-astronaut/assets/moon_flower_astronaut.mp4",
  "examples/stepping-on-a-brick/README.md",
  "examples/stepping-on-a-brick/character_card.md",
  "examples/stepping-on-a-brick/storyboard.md",
  "examples/stepping-on-a-brick/prompts.json",
  "examples/stepping-on-a-brick/drift_report.md",
  "examples/stepping-on-a-brick/assets/step_storyboard_sheet.en.png",
  "examples/stepping-on-a-brick/assets/step_storyboard_sheet.zh.png",
  "examples/stepping-on-a-brick/assets/stepping_on_a_brick.gif",
  "examples/stepping-on-a-brick/assets/stepping_on_a_brick.mp4",
  "examples/brick-separator-rescue/README.md",
  "examples/brick-separator-rescue/character_card.md",
  "examples/brick-separator-rescue/storyboard.md",
  "examples/brick-separator-rescue/prompts.json",
  "examples/brick-separator-rescue/drift_report.md",
  "examples/brick-separator-rescue/assets/sep_storyboard_sheet.en.png",
  "examples/brick-separator-rescue/assets/sep_storyboard_sheet.zh.png",
  "examples/brick-separator-rescue/assets/brick_separator_rescue.gif",
  "examples/brick-separator-rescue/assets/brick_separator_rescue.mp4",
  "examples/brick-ramen-cooking/README.md",
  "examples/brick-ramen-cooking/character_card.md",
  "examples/brick-ramen-cooking/storyboard.md",
  "examples/brick-ramen-cooking/prompts.json",
  "examples/brick-ramen-cooking/drift_report.md",
  "examples/brick-ramen-cooking/assets/ramen_storyboard_sheet.en.png",
  "examples/brick-ramen-cooking/assets/ramen_storyboard_sheet.zh.png",
  "examples/brick-ramen-cooking/assets/brick_ramen_cooking.gif",
  "examples/brick-ramen-cooking/assets/brick_ramen_cooking.mp4",
  "examples/missing-last-piece-ab/README.md",
  "examples/missing-last-piece-ab/baseline_spec.json",
  "examples/missing-last-piece-ab/acting_rich_spec.json",
  "examples/missing-last-piece-ab/drift_baseline.md",
  "examples/missing-last-piece-ab/drift_acting_rich.md",
  "examples/missing-last-piece-ab/assets/baseline_vs_acting_comparison.en.png",
  "examples/missing-last-piece-ab/assets/baseline_vs_acting_comparison.zh.png",
  "examples/missing-last-piece-ab/assets/acting_rich/cast_acting_sheet.en.png",
  "examples/missing-last-piece-ab/assets/acting_rich/avatars/builder_avatar.png",
  "examples/missing-last-piece-ab/assets/acting_rich/missing_last_piece.mp4"
];

for (const rel of requiredFiles) checkExists(rel);

const skillText = readUtf8("skills/lego-style-video/SKILL.md");
const fmMatch = skillText.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
if (!fmMatch) fail("SKILL.md must begin with YAML frontmatter");
const fm = fmMatch[1];
if (!/^name:\s*lego-style-video\s*$/m.test(fm)) fail("SKILL.md frontmatter must declare name: lego-style-video");

const verMatch = fm.match(/^\s+version:\s*["']?([0-9]+\.[0-9]+\.[0-9]+)["']?\s*$/m);
if (!verMatch) fail("SKILL.md metadata.version must be a three-part semver string");
const skillVersion = verMatch[1];

const pkg = JSON.parse(readUtf8("package.json"));
const rootPlugin = JSON.parse(readUtf8("plugin.json"));
const claudePlugin = JSON.parse(readUtf8(".claude-plugin/plugin.json"));
const cursorPlugin = JSON.parse(readUtf8(".cursor-plugin/plugin.json"));
const marketplace = JSON.parse(readUtf8(".claude-plugin/marketplace.json"));
const changelog = readUtf8("CHANGELOG.md");
const changelogMatch = changelog.match(/^## ([0-9]+\.[0-9]+\.[0-9]+)\s*$/m);
if (!changelogMatch) fail("CHANGELOG.md must include a ## x.y.z version heading");

const versions = new Set([skillVersion, pkg.version, rootPlugin.version, claudePlugin.version, cursorPlugin.version, changelogMatch[1]]);
if (versions.size !== 1) fail(`Version mismatch across files: ${Array.from(versions).join(", ")}`);

const firstSentence =
  "LEGO-style brickfilm and minifigure video generation: create 9:16 stop-motion shorts, storyboards, offline MP4/GIF animatics, I2V/T2V prompts, and anti-drift checks.";
for (const [label, desc] of [
  ["package.json", pkg.description],
  ["plugin.json", rootPlugin.description],
  [".claude-plugin/plugin.json", claudePlugin.description],
  [".cursor-plugin/plugin.json", cursorPlugin.description],
  [".claude-plugin/marketplace.json", marketplace.plugins?.[0]?.description]
]) {
  if (desc !== firstSentence) fail(`Description mismatch in ${label}: ${desc}`);
}
if (!fm.includes(firstSentence)) fail("SKILL.md description must start with the canonical package description");

if (JSON.parse(readUtf8("assets/library/catalog.json")).version !== skillVersion) {
  fail("assets/library/catalog.json version must match the Skill version");
}

for (const rf of ["README.md", "README.zh-CN.md"]) {
  const txt = readUtf8(rf);
  if (/\?\?\?|\uFFFD/.test(txt)) fail(`Encoding corruption detected in ${rf}`);
}

function collectBundleFiles(directory, relativeRoot = "") {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relativePath = normalizeRelativePath(path.join(relativeRoot, entry.name));
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...collectBundleFiles(absolutePath, relativePath));
    else if (entry.isFile()) files.push(relativePath);
  }
  return files;
}

const bundleRoot = path.join(ROOT, "skills", "lego-style-video");
const bundleFiles = getBundleFiles();
const expectedSet = new Set(bundleFiles);
for (const rel of collectBundleFiles(bundleRoot)) {
  if (!expectedSet.has(rel)) fail(`Unexpected file in skills/lego-style-video: ${rel}`);
}
for (const rel of bundleFiles) {
  const src = path.join(ROOT, rel);
  const dst = path.join(bundleRoot, rel);
  if (!fs.existsSync(dst)) fail(`Missing bundled file: skills/lego-style-video/${rel}`);
  if (rel !== "SKILL.md" && !fs.readFileSync(src).equals(fs.readFileSync(dst))) {
    fail(`Installable Skill bundle is stale: run npm run sync:skill (${rel})`);
  }
}


// README.md is the English page; every other language has its own file behind
// the language switcher. Prose in README.md must not carry Chinese, Japanese or
// Korean text. Code (fenced or inline) and link text such as the switcher's
// "简体中文" are allowed, since they are examples or names, not prose.
{
  const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff\uff01-\uff60]/;
  const problems = [];
  let fenced = false;
  readUtf8("README.md")
    .split(/\r?\n/)
    .forEach((line, i) => {
      if (/^\s*(```|~~~)/.test(line)) {
        fenced = !fenced;
        return;
      }
      if (fenced) return;
      const prose = line
        .replace(/`[^`]*`/g, "")
        .replace(/!?\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/<a\b[^>]*>[^<]*<\/a>/gi, "")
        .replace(/<[^>]+>/g, "");
      if (CJK.test(prose)) problems.push(`README.md:${i + 1}: ${prose.trim().slice(0, 60)}`);
    });
  if (problems.length) {
    fail(`README.md is the English page; move other-language text to its own README file:\n  ${problems.join("\n  ")}`);
  }
}

// Model list drift: every model the docs name has to match scripts/engines.mjs.
// Any text doc (Markdown, text, SVG, HTML) that names a retired model, under any
// of its names, must mark that model legacy, and package keywords must not
// advertise one. The matching lives in engines.mjs so tests cover it.
{
  const { unmarkedLegacyMentions, legacyKeywords } = await import("./engines.mjs");
  const SKIP_DIRS = new Set([".git", "node_modules", "tests"]);
  const walk = (dir) =>
    fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((d) => {
      const rel = dir ? path.join(dir, d.name) : d.name;
      if (d.isDirectory()) return SKIP_DIRS.has(d.name) ? [] : walk(rel);
      return /\.(md|txt|svg|html?)$/i.test(d.name) && d.name !== "CHANGELOG.md" ? [rel] : [];
    });
  const problems = [];
  for (const rel of walk("")) {
    readUtf8(rel)
      .split(/\r?\n/)
      .forEach((line, i) => {
        for (const name of unmarkedLegacyMentions(line)) {
          problems.push(`${rel}:${i + 1} names ${name} without marking it legacy`);
        }
      });
  }
  for (const [rel, json] of [
    ["package.json", pkg],
    [".claude-plugin/plugin.json", claudePlugin],
    [".cursor-plugin/plugin.json", cursorPlugin],
    ["plugin.json", rootPlugin]
  ]) {
    for (const k of legacyKeywords(json.keywords || [])) {
      problems.push(`${rel} keywords still advertise the retired model "${k}"`);
    }
  }
  if (problems.length) {
    fail(`Model list is out of date with scripts/engines.mjs:\n  ${problems.join("\n  ")}`);
  }
}

const skillWords = skillText.split(/\s+/).filter(Boolean).length;
if (skillWords > 5500) fail(`Keep SKILL.md at 5,500 words or fewer; found ${skillWords}`);

console.log(`lego-style-video v${skillVersion} package is valid (${requiredFiles.length} files checked, ${skillWords} words in SKILL.md)`);
