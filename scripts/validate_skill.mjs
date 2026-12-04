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
  "references/brickfilm-archetypes-catalog.md",
  "templates/character_card_template.md",
  "templates/storyboard_template.md",
  "templates/shot_prompt_template.md",
  "templates/custom_story_spec.json",
  "scripts/minifig_spec.mjs",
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
  "examples/monday-brick-alarm/README.md",
  "examples/monday-brick-alarm/character_card.md",
  "examples/monday-brick-alarm/storyboard.md",
  "examples/monday-brick-alarm/prompts.json",
  "examples/monday-brick-alarm/drift_report.md",
  "examples/monday-brick-alarm/assets/alarm_storyboard_sheet.en.png",
  "examples/monday-brick-alarm/assets/alarm_storyboard_sheet.zh.png",
  "examples/monday-brick-alarm/assets/monday_brick_alarm.gif",
  "examples/monday-brick-alarm/assets/monday_brick_alarm.mp4",
  "examples/space-crater-mission/README.md",
  "examples/space-crater-mission/character_card.md",
  "examples/space-crater-mission/storyboard.md",
  "examples/space-crater-mission/prompts.json",
  "examples/space-crater-mission/assets/space_storyboard_sheet.en.png",
  "examples/space-crater-mission/assets/space_storyboard_sheet.zh.png",
  "examples/space-crater-mission/assets/space_crater_mission.gif",
  "examples/space-crater-mission/assets/space_crater_mission.mp4",
  "examples/city-police-chase/README.md",
  "examples/city-police-chase/character_card.md",
  "examples/city-police-chase/storyboard.md",
  "examples/city-police-chase/prompts.json",
  "examples/city-police-chase/assets/chase_storyboard_sheet.en.png",
  "examples/city-police-chase/assets/chase_storyboard_sheet.zh.png",
  "examples/city-police-chase/assets/city_police_chase.gif",
  "examples/city-police-chase/assets/city_police_chase.mp4",
  "examples/cozy-brick-bakery/README.md",
  "examples/cozy-brick-bakery/character_card.md",
  "examples/cozy-brick-bakery/storyboard.md",
  "examples/cozy-brick-bakery/prompts.json",
  "examples/cozy-brick-bakery/assets/bakery_storyboard_sheet.en.png",
  "examples/cozy-brick-bakery/assets/bakery_storyboard_sheet.zh.png",
  "examples/cozy-brick-bakery/assets/cozy_brick_bakery.gif",
  "examples/cozy-brick-bakery/assets/cozy_brick_bakery.mp4",
  "examples/master-builder-tower/README.md",
  "examples/master-builder-tower/character_card.md",
  "examples/master-builder-tower/storyboard.md",
  "examples/master-builder-tower/prompts.json",
  "examples/master-builder-tower/assets/tower_storyboard_sheet.en.png",
  "examples/master-builder-tower/assets/tower_storyboard_sheet.zh.png",
  "examples/master-builder-tower/assets/master_builder_tower.gif",
  "examples/master-builder-tower/assets/master_builder_tower.mp4",
  "examples/castle-dragon-duel/README.md",
  "examples/castle-dragon-duel/character_card.md",
  "examples/castle-dragon-duel/storyboard.md",
  "examples/castle-dragon-duel/prompts.json",
  "examples/castle-dragon-duel/assets/castle_storyboard_sheet.en.png",
  "examples/castle-dragon-duel/assets/castle_storyboard_sheet.zh.png",
  "examples/castle-dragon-duel/assets/castle_dragon_duel.gif",
  "examples/castle-dragon-duel/assets/castle_dragon_duel.mp4",
  "examples/subway-acting-versus-baseline/README.md",
  "examples/subway-acting-versus-baseline/baseline_spec.json",
  "examples/subway-acting-versus-baseline/acting_rich_spec.json",
  "examples/subway-acting-versus-baseline/drift_baseline.md",
  "examples/subway-acting-versus-baseline/drift_acting_rich.md",
  "examples/subway-acting-versus-baseline/assets/baseline_vs_acting_comparison.en.png",
  "examples/subway-acting-versus-baseline/assets/baseline_vs_acting_comparison.zh.png",
  "examples/subway-acting-versus-baseline/assets/acting_rich/cast_acting_sheet.en.png",
  "examples/subway-acting-versus-baseline/assets/acting_rich/avatars/mo_avatar.png",
  "examples/subway-acting-versus-baseline/assets/acting_rich/brick_subway_scramble.mp4"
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

const skillWords = skillText.split(/\s+/).filter(Boolean).length;
if (skillWords > 5500) fail(`Keep SKILL.md at 5,500 words or fewer; found ${skillWords}`);

console.log(`lego-style-video v${skillVersion} package is valid (${requiredFiles.length} files checked, ${skillWords} words in SKILL.md)`);
