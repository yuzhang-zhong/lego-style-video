import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildMinifigSpec, buildCastSpec, formatMinifigSpecMarkdown, normalizeLang } from "../scripts/minifig_spec.mjs";
import { compileStoryboard, formatStoryboardMarkdown } from "../scripts/shot_compiler.mjs";
import { inspectPrompt, inspectPackageFile, formatDriftCheckMarkdown } from "../scripts/drift_check.mjs";
import { computeEpisodeTimingPlan, buildEpisodeWavBuffer } from "../scripts/render_preview.mjs";
import { auditLocalDiscovery } from "../scripts/discovery_audit.mjs";
import { normalizeRelativePath } from "../scripts/sync_skill_bundle.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

test("minifig_spec locks trapezoid torso, open hollow top stud, C-claws, and T-hip legs while blocking Roblox/human drift", () => {
  const spec = buildMinifigSpec({ archetype: "classic-smiley", name: "Smiley" });
  assert.equal(spec.name, "Smiley");
  assert.equal(spec.rig, "classic-minifig");
  assert.match(spec.turnaroundPromptEn, /trapezoidal torso/);
  assert.match(spec.turnaroundPromptEn, /C-shaped claw hands/);
  assert.match(spec.turnaroundPromptEn, /open hollow top stud/);
  assert.match(spec.turnaroundPromptEn, /studded brick baseplate/);
  assert.match(spec.negativePromptEn, /Roblox R6 flat box torso/);
  assert.match(spec.negativePromptEn, /official LEGO wordmark/);
  assert.match(spec.negativePromptEn, /Minecraft sharp voxel/);
});

test("shot_compiler compiles 4 shots for 15s, 8 unique shots for 30s, and acting-first prompts for custom specs", () => {
  const klingPlan = compileStoryboard({ template: "monday-brick-alarm", duration: 15, engine: "kling" });
  assert.equal(klingPlan.shotCount, 4);
  assert.match(klingPlan.shots[0].i2vPromptZh, /可灵I2V/);

  const hailuoPlan = compileStoryboard({ template: "space-crater-mission", duration: 30, engine: "hailuo" });
  assert.equal(hailuoPlan.shotCount, 8);
  assert.equal(new Set(hailuoPlan.shots.map((s) => s.actionEn)).size, 8);
  assert.match(hailuoPlan.shots[0].i2vPromptEn, /^\[Push in\]/);

  const customPlan = compileStoryboard({ spec: path.join(ROOT, "templates", "custom_story_spec.json"), engine: "kling" });
  assert.equal(customPlan.shotCount, 4);
  assert.equal(customPlan.cast.length, 2);
  const p0 = customPlan.shots[0].i2vPromptEn;
  assert.ok(p0.indexOf("Beat intent:") >= 0);
  assert.ok(p0.indexOf('pupils tracking "empty_seat"') > p0.indexOf("Beat intent:"));
  assert.ok(p0.indexOf("C-claw prop interaction:") > p0.indexOf('pupils tracking "empty_seat"'));
  assert.ok(p0.indexOf("Canonical LEGO-style brickfilm geometry:") > p0.indexOf("Single action:"));
});

test("drift_check catches human fingers, Roblox R6 box-body fusion, brand wordmarks, organic dragons, and Chinese overload", () => {
  const zhBad = inspectPrompt({
    prompt: "乐高小人用五根手指抓住杯子跑向座位，然后跳起，接着坐下，再挥手。",
    engine: "kling",
    mode: "i2v"
  });
  assert.equal(zhBad.overallStatus, "FAIL");
  assert.equal(zhBad.checks[0].status, "FAIL");
  assert.equal(zhBad.checks[3].status, "FAIL");

  const robloxFusion = inspectPrompt({
    prompt: "A blocky figure with a 2x2x1 rectangular torso, fingerless solid 1x2x1 rectangular block hands, and studless floor waves on camera.",
    engine: "kling",
    mode: "i2v"
  });
  assert.equal(robloxFusion.overallStatus, "FAIL");
  assert.equal(robloxFusion.checks[0].status, "FAIL");
  assert.equal(robloxFusion.checks[2].status, "FAIL");

  const tmOrganic = inspectPrompt({
    prompt: "Glossy ABS minifigure with cylindrical head, open top stud, 2D pad-printed face, trapezoidal torso, C-shaped claw hands, studded baseplate, rigid 12fps stop-motion, embossed LEGO text on studs beside a scaly dragon with sharp claws.",
    engine: "sora",
    mode: "i2v"
  });
  assert.equal(tmOrganic.overallStatus, "FAIL");
  assert.equal(tmOrganic.checks[5].status, "FAIL");
  assert.equal(tmOrganic.checks[6].status, "FAIL");

  const clean = inspectPrompt({
    prompt:
      "Beat intent: Celebrate finding the brick crystal. Pupils tracking crystal, asymmetrical brows. Glossy ABS minifigure with cylindrical head, unbranded hollow top stud, flat 2D pad-printed face, tapered trapezoidal torso, curved arms with C-shaped claw hands (zero human fingers, zero Roblox flat box hands), T-hip legs, standing on a raised circular studded baseplate, 12fps stop-motion rigid hinge waves cleanly.",
    engine: "local3d",
    mode: "local3d"
  });
  assert.equal(clean.geometryStatus, "PASS");
  assert.equal(clean.actingStatus, "PASS");
  assert.equal(clean.overallStatus, "PASS");
});

test("two-layer Minifigure DNA, Cast Acting Sheets, A/B acting study, and WAV/timing plan", () => {
  const cast = buildCastSpec("city-commuter:Mo:classic-minifig:sleepy,classic-smiley:Smiley:classic-minifig:deadpan");
  assert.equal(cast.castCount, 2);
  assert.match(cast.actingSheetPromptEn, /Cast Acting Reference Sheet/);

  const baselineAudit = inspectPackageFile(path.join(ROOT, "examples", "subway-acting-versus-baseline", "baseline_spec.json"), { engine: "local3d" });
  assert.equal(baselineAudit.geometryStatus, "PASS");
  assert.equal(baselineAudit.actingStatus, "WARN");

  const actingAssets = path.join(ROOT, "examples", "subway-acting-versus-baseline", "assets", "acting_rich");
  const actingAudit = inspectPackageFile(path.join(ROOT, "examples", "subway-acting-versus-baseline", "acting_rich_spec.json"), {
    engine: "local3d",
    assetsDir: actingAssets
  });
  assert.equal(actingAudit.geometryStatus, "PASS");
  assert.equal(actingAudit.actingStatus, "PASS");
  assert.equal(actingAudit.overallStatus, "PASS");
  assert.ok(actingAudit.avatarCropStats.length >= 2);
  assert.ok(actingAudit.avatarCropStats[0].stdDev > 14);

  const timing15 = computeEpisodeTimingPlan({ durationSeconds: 15, shots: [{ durationSec: 3.5 }, { durationSec: 4.0 }, { durationSec: 4.0 }, { durationSec: 3.5 }] });
  assert.equal(timing15.totalDurationSec, 15);
  const wav15 = buildEpisodeWavBuffer([{}, {}, {}, {}], timing15.shotDurations);
  assert.equal(wav15.length, 44 + Math.floor(22050 * 15) * 2);
});

test("CLI formatters support 10 languages plus zh-en", () => {
  const spec = buildMinifigSpec({ archetype: "classic-builder", name: "Bricky" });
  const plan = compileStoryboard({ template: "monday-brick-alarm", duration: 15, engine: "kling" });
  const report = inspectPrompt({ prompt: "LEGO minifigure waves", engine: "kling", mode: "i2v" });
  for (const code of ["en", "zh", "zh-tw", "ja", "ko", "es", "fr", "de", "pt", "ru", "zh-en"]) {
    assert.equal(normalizeLang(code), code);
    assert.match(formatMinifigSpecMarkdown(spec, code), new RegExp(`lang: ${code}`));
    assert.match(formatStoryboardMarkdown(plan, code), new RegExp(`lang: ${code}`));
    assert.match(formatDriftCheckMarkdown(report, code), new RegExp(`lang: ${code}`));
  }
});

test("discovery audit passes all fixed bilingual queries", () => {
  const report = auditLocalDiscovery(ROOT);
  assert.equal(report.expectedSkill, "lego-style-video");
  assert.equal(report.passed, true, JSON.stringify(report.checks.filter((c) => !c.passed)));
  assert.equal(normalizeRelativePath("agents\\openai.yaml"), "agents/openai.yaml");
});

test("render_preview smoke-renders a valid PNG from custom_story_spec.json without ffmpeg", { timeout: 60_000 }, () => {
  const rawDir = fs.mkdtempSync(path.join(os.tmpdir(), "lego-style-video-render-"));
  try {
    execFileSync(
      process.execPath,
      [
        path.join(ROOT, "scripts", "render_preview.mjs"),
        "--spec",
        path.join(ROOT, "templates", "custom_story_spec.json"),
        "--raw-dir",
        rawDir,
        "--shard",
        "0/1000",
        "--force"
      ],
      { cwd: ROOT, encoding: "utf8", timeout: 55_000 }
    );
    const png = fs.readFileSync(path.join(rawDir, "turn_front.png"));
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.ok(png.length > 1_000);
  } finally {
    fs.rmSync(rawDir, { recursive: true, force: true });
  }
});

test("validate_skill CLI verifies repository files, versions, and synced skill bundle", () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, "scripts", "validate_skill.mjs")], { cwd: ROOT, encoding: "utf8" });
  assert.match(out, /lego-style-video v1\.0\.0 package is valid/);
});
