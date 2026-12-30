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
import { ENGINES, engineTag, legacyKeywords, lookupEngine, onePassPrompt, resolveEngine, unmarkedLegacyMentions } from "../scripts/engines.mjs";
import { cjkProse } from "../scripts/readme_language.mjs";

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

test("shot_compiler compiles 6 shots for dont-push-cat, 4 shots for 15s, 8 unique shots for 30s, and acting-first prompts", () => {
  const catPlan = compileStoryboard({ template: "dont-push-cat", duration: 15, engine: "kling" });
  assert.equal(catPlan.shotCount, 6);
  assert.match(catPlan.shots[0].i2vPromptZh, /可灵I2V/);

  const hailuoPlan = compileStoryboard({ template: "moon-flower-astronaut", duration: 30, engine: "hailuo" });
  assert.equal(hailuoPlan.shotCount, 8);
  assert.equal(new Set(hailuoPlan.shots.map((s) => s.actionEn)).size, 8);
  assert.match(hailuoPlan.shots[0].i2vPromptEn, /^\[Push in\]/);

  const customPlan = compileStoryboard({ spec: path.join(ROOT, "templates", "custom_story_spec.json"), engine: "kling" });
  assert.equal(customPlan.shotCount, 4);
  assert.equal(customPlan.cast.length, 2);
  const p0 = customPlan.shots[0].i2vPromptEn;
  assert.ok(p0.indexOf("Beat intent:") >= 0);
  assert.ok(p0.indexOf('pupils tracking "last_brick"') > p0.indexOf("Beat intent:"));
  assert.ok(p0.indexOf("C-claw prop interaction:") > p0.indexOf('pupils tracking "last_brick"'));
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
  const cast = buildCastSpec("classic-builder:Master Bob:classic-minifig:smirk,classic-smiley:Smiley:classic-minifig:deadpan");
  assert.equal(cast.castCount, 2);
  assert.match(cast.actingSheetPromptEn, /Cast Acting Reference Sheet/);

  const baselineAudit = inspectPackageFile(path.join(ROOT, "examples", "missing-last-piece-ab", "baseline_spec.json"), { engine: "local3d" });
  assert.equal(baselineAudit.geometryStatus, "PASS");
  assert.equal(baselineAudit.actingStatus, "WARN");

  const actingAssets = path.join(ROOT, "examples", "missing-last-piece-ab", "assets", "acting_rich");
  const actingAudit = inspectPackageFile(path.join(ROOT, "examples", "missing-last-piece-ab", "acting_rich_spec.json"), {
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
  const plan = compileStoryboard({ template: "stepping-on-a-brick", duration: 15, engine: "kling" });
  const report = inspectPrompt({ prompt: "LEGO minifigure waves", engine: "kling", mode: "i2v" });
  for (const code of ["en", "zh", "zh-tw", "ja", "ko", "es", "fr", "de", "pt", "ru", "zh-en"]) {
    assert.equal(normalizeLang(code), code);
    assert.match(formatMinifigSpecMarkdown(spec, code), new RegExp(`lang: ${code}`));
    assert.match(formatStoryboardMarkdown(plan, code), new RegExp(`lang: ${code}`));
    assert.match(formatDriftCheckMarkdown(report, code), new RegExp(`lang: ${code}`));
  }
});

test("discovery audit checks the skill path and the install commands in the README", () => {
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
  const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.ok(out.includes(`lego-style-video v${version} package is valid`), out);
});

test("the model list comes from engines.mjs: unknown engines fail, aliases resolve, Sora is legacy", async () => {
  const { DEFAULT_ENGINE, resolveEngine } = await import("../scripts/engines.mjs");
  const { compileStoryboard } = await import("../scripts/shot_compiler.mjs");
  assert.equal(DEFAULT_ENGINE, "local3d");
  assert.throws(() => resolveEngine("veo"), /Unknown --engine "veo"/);
  assert.throws(() => compileStoryboard({ template: "stepping-on-a-brick", engine: "veo" }), /Unknown --engine/);
  assert.equal(resolveEngine("jimeng").engine.id, "seedance");
  assert.equal(resolveEngine().engine.id, "local3d");
  assert.match(resolveEngine("sora").warning, /discontinued/);
  assert.equal(resolveEngine("kling").warning, "");
});

// ---------- 1.3.0 director engine: camera, acting, edit, finish, story arc ----------

const SCRIPT_FIXTURE = [
  "TITLE: 最后一块砖 / The Last Brick",
  "TONE: comedy   TARGET: 30   HOOK: cold_open",
  "HOOKTEXT: 只差一块，谁先拿到？ / One brick left. Who gets it?",
  "CAST: bob=builder:Bob:smirk, sam=smiley:Sam:deadpan",
  "## SCENE build_table | 周六 10:00 / Sat 10:00 | bob:left sam:right",
  "[establish]",
  "bob: 火箭就差这一块了！ / The rocket needs one more brick! (excited)",
  "[insert last_brick]",
  "[reaction sam deadpan]",
  "[gag bob faceplant]",
  "[reveal sam snap smirk]",
  "[button sam smirk]"
].join("\n");

test("director turns a brickfilm screenplay into a blocked episode with a slate, an end title and stop motion", async () => {
  const { parseScreenplay, directStory } = await import("../scripts/director.mjs");
  const { spec, notes } = directStory(parseScreenplay(SCRIPT_FIXTURE));
  assert.equal(spec.rig, "classic-minifig");
  assert.equal(spec.look.stopMotion, 12);
  assert.deepEqual(spec.endTitle, { zh: "最后一块砖", en: "The Last Brick" });
  const slated = spec.shots.filter((s) => s.slate);
  assert.equal(slated.length, 1);
  assert.equal(slated[0].slate.zh, "周六 10:00");
  const establish = spec.shots.find((s) => /Establish/.test(s.role || ""));
  assert.ok(establish && establish.camera.foreground, "establishing shot frames through a foreground brick");
  assert.ok(spec.shots.every((s) => s.backdrop === "build_table"));
  assert.match(notes, /Story|故事/);
});

test("drift_check reports cinematic grammar, shareability and story arc gates (11-13) for episode specs", async () => {
  const { parseScreenplay, directStory } = await import("../scripts/director.mjs");
  const { spec } = directStory(parseScreenplay(SCRIPT_FIXTURE));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lego-gates-"));
  const file = path.join(tmp, "episode.json");
  fs.writeFileSync(file, JSON.stringify(spec));
  const report = inspectPackageFile(file);
  assert.notEqual(report.cinematicStatus, "N/A");
  assert.notEqual(report.publishStatus, "N/A");
  assert.ok(Array.isArray(report.storyChecks));
  assert.match(formatDriftCheckMarkdown(report, "zh"), /Gate 11/);
  fs.rmSync(tmp, { recursive: true, force: true });
});

test("episode engine: forward-limb convention, stop-motion holds, macro depth of field and tabletop light", async () => {
  const rp = await import("../scripts/render_preview.mjs");
  const ff = await import("../scripts/film_finish.mjs");
  // Positive arm pitch swings forward in the shared convention; the minifig SDF is inverted.
  const pose = rp.toMinifigPose({ armRPitch: 0.8, legLPitch: -0.3, waistPitch: 0.1 });
  assert.equal(pose.armRPitch, -0.8);
  assert.equal(pose.legLPitch, 0.3);
  assert.equal(pose.waistPitch, 0.1);
  assert.equal(ff.resolveStopMotion({}), 12);
  assert.equal(ff.resolveStopMotion({ stopMotion: "off" }), 0);
  assert.equal(ff.resolveStopMotion({}, "8"), 8);
  const fin = ff.resolveFinish({}, "cinematic");
  assert.ok(fin.dof > 1 && fin.dofAll && fin.grain > 0 && fin.stopMotion === 12);
  assert.equal(ff.resolveFinish({}, "in_game").dof, 0);
  const spec = JSON.parse(fs.readFileSync(path.join(ROOT, "examples/missing-last-piece-ab/acting_rich_spec.json"), "utf8"));
  const sc = rp.buildDeclarativeEpisodeBuilder(spec).buildShotScene(0, 0.5, 1.0);
  assert.equal(sc.cam.lightPreset, "tabletop");
  // Adaptive tracing stays close to the full trace.
  const opts = { ...sc.cam, bokeh: false, vignette: false, aaMode: "off", maxSteps: 36 };
  const full = rp.render3DViewport(48, 84, sc.sceneFn, opts);
  const fast = rp.render3DViewport(48, 84, sc.sceneFn, { ...opts, adaptive: true });
  let diff = 0;
  for (let i = 0; i < full.length; i += 4) diff += Math.abs(full[i] - fast[i]) + Math.abs(full[i + 1] - fast[i + 1]) + Math.abs(full[i + 2] - fast[i + 2]);
  assert.ok(diff / ((full.length / 4) * 3) < 6, `adaptive trace drifts ${diff}`);
});

test("scene_kit builds studded brick, plate and tile parts at minifig scale", async () => {
  const kit = await import("../scripts/scene_kit.mjs");
  const brick = kit.compileAsset({ shape: "brick", studs: [2, 4], color: "red" });
  assert.equal(brick.parts.length, 1);
  assert.equal(brick.parts[0].group.parts.length, 9); // body + 8 studs
  assert.ok(Math.abs(brick.height - (0.384 + 0.06)) < 0.01);
  const tile = kit.compileAsset({ shape: "tile", studs: "2x2", color: "#0ea5e9" });
  assert.equal(tile.parts[0].group.parts.length, 1);
  assert.equal(kit.floorStyleName("木地板"), "wood_tile_bricks");
  assert.equal(kit.floorStyleName("grass"), "studded_baseplate");
});

test("physical comedy: a faceplant behind the build table is a head-desk, elsewhere it falls clear of the lens and the onlooker", async () => {
  const { parseScreenplay, directStory } = await import("../scripts/director.mjs");
  const { spec } = directStory(parseScreenplay(SCRIPT_FIXTURE));
  const desk = spec.shots.filter((s) => s.actors.some((a) => a.pose === "headdesk"));
  assert.ok(desk.length >= 1, "behind the table the gag lands on it");
  assert.ok(!spec.shots.some((s) => s.actors.some((a) => a.pose === "faceplant")));
  const open = directStory(parseScreenplay(SCRIPT_FIXTURE.replace("## SCENE build_table", "## SCENE studio"))).spec;
  const gag = open.shots.filter((s) => s.actors.some((a) => a.pose === "faceplant")).pop();
  assert.ok(gag, "on an open floor the faceplant stays");
  const bob = gag.actors.find((a) => a.castId === "bob");
  const sam = gag.actors.find((a) => a.castId === "sam");
  const head = [bob.pos[0] + Math.sin(bob.yaw) * 1.6, bob.pos[2] + Math.cos(bob.yaw) * 1.6];
  assert.ok(Math.abs(head[0]) <= 1.9 && head[1] >= -1.45 && head[1] <= 1.3, `head lands on the set: ${head}`);
  assert.ok(Math.cos(bob.yaw) < 0.75, "never straight into the lens");
  const abx = head[0] - bob.pos[0];
  const abz = head[1] - bob.pos[2];
  const t = Math.max(0, Math.min(1, ((sam.pos[0] - bob.pos[0]) * abx + (sam.pos[2] - bob.pos[2]) * abz) / (abx * abx + abz * abz)));
  assert.ok(Math.hypot(bob.pos[0] + abx * t - sam.pos[0], bob.pos[2] + abz * t - sam.pos[2]) > 0.5, "the fall clears Sam");
});

test("episode camera: the automatic foreground brick covers no minifig", async () => {
  const rp = await import("../scripts/render_preview.mjs");
  const v = (x, y, z) => ({ x, y, z });
  const sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z);
  const add = (a, b) => v(a.x + b.x, a.y + b.y, a.z + b.z);
  const mul = (a, k) => v(a.x * k, a.y * k, a.z * k);
  const norm = (a) => mul(a, 1 / Math.hypot(a.x, a.y, a.z));
  const cast = [{ id: "bob", archetype: "builder" }, { id: "sam", archetype: "smiley" }];
  for (const xs of [[-0.62, 0.62], [-0.3, 1.1], [-1.2, 0.2]]) {
    const two = rp.buildDeclarativeEpisodeBuilder({ cast, shots: [{ backdrop: "studio", camera: { size: "ws", subject: ["bob", "sam"], move: "static", foreground: "auto" }, actors: [{ castId: "bob", pos: [xs[0], 0, 0] }, { castId: "sam", pos: [xs[1], 0, 0.05] }] }] });
    const sc = two.buildShotScene(0, 0.5);
    for (const x of xs) {
      for (const y of [-0.7, -0.3, 0.1, 0.55]) {
        const rd = norm(sub(v(x, y, 0), sc.cam.ro));
        let t = 0.05;
        for (let k = 0; k < 200 && t < 30; k++) {
          const res = sc.sceneFn(add(sc.cam.ro, mul(rd, t)));
          if (res.d < 0.002) {
            assert.notEqual(res.id, 96, `foreground brick covers the minifig at x=${x} (${xs})`);
            break;
          }
          t += res.d;
        }
      }
    }
  }
});

test("blocking: a walk past someone curves downstage of them, and the camera holds one side of the line for the whole shot", async () => {
  const { parseScreenplay, directStory } = await import("../scripts/director.mjs");
  const text = SCRIPT_FIXTURE.replace("[reaction sam deadpan]", "[reaction sam deadpan]\n[move bob -> far_right]").replace("## SCENE build_table", "## SCENE studio");
  const { spec } = directStory(parseScreenplay(text));
  const walkIdx = spec.shots.findIndex((s) => s.actors.some((a) => a.castId === "bob" && a.fromPos));
  assert.ok(walkIdx > 0, "Bob crosses the set");
  const walker = spec.shots[walkIdx].actors.find((a) => a.castId === "bob");
  const sam = spec.shots[walkIdx].actors.find((a) => a.castId === "sam");
  assert.ok(Array.isArray(walker.viaPos), "the walk is routed around Sam");
  assert.ok(walker.viaPos[2] > sam.pos[2] + 0.4, "downstage of Sam, toward the lens");
  const rp = await import("../scripts/render_preview.mjs");
  const straight = rp.buildDeclarativeEpisodeBuilder({
    cast: [{ id: "bob", archetype: "builder" }, { id: "sam", archetype: "smiley" }],
    shots: [{ backdrop: "studio", camera: { size: "fs", subject: "bob", move: "truck_right", lens: 28 }, actors: [{ castId: "bob", pose: "walk", fromPos: [-0.9, 0, -0.1], toPos: [1.3, 0, -0.2] }, { castId: "sam", pos: [0.3, 0, 0.1] }] }]
  });
  let worst = 0;
  let prev = null;
  for (let i = 0; i <= 40; i++) {
    const { cam } = straight.buildShotScene(0, i / 40);
    if (prev) worst = Math.max(worst, Math.hypot(cam.ro.x - prev.x, cam.ro.y - prev.y, cam.ro.z - prev.z));
    prev = cam.ro;
  }
  assert.ok(worst < 0.35, `occlusion swing pops ${worst.toFixed(2)}`);
});

test("engine gate gives one result per engine, names are canonical and a pack keeps its own engine", () => {
  const guard = "UI & Engine Compatibility / 界面防乱码与引擎兼容锁";
  for (const engine of ["kling", "SORA", "veo"]) {
    const report = inspectPrompt({ prompt: "LEGO-style minifigure waves", engine });
    assert.equal(report.checks.length, 10, `${engine}: ten gates`);
    assert.equal(report.checks.filter((c) => c.gate === guard).length, 1, `${engine}: one engine result`);
  }
  assert.equal(inspectPrompt({ prompt: "LEGO-style minifigure waves", engine: "SORA" }).checks.find((c) => c.gate === guard).status, "WARN");
  assert.equal(inspectPrompt({ prompt: "LEGO-style minifigure waves", engine: "veo" }).checks.find((c) => c.gate === guard).status, "FAIL");
  assert.equal(inspectPrompt({ prompt: "LEGO-style minifigure waves", engine: "Jimeng" }).engine, "seedance");
  // With no --engine, a Sora pack is checked as Sora; an explicit engine still overrides it.
  const pack = path.join(ROOT, "examples", "rainy-night-umbrella", "prompts.json");
  assert.equal(inspectPackageFile(pack).engine, "sora");
  assert.equal(inspectPackageFile(pack).geometryStatus, "WARN");
  assert.equal(inspectPackageFile(pack, { engine: "Kling" }).engine, "kling");
  assert.equal(resolveEngine("LOCAL3D").id, "local3d");
  assert.equal(lookupEngine("veo").engine, null);
  assert.equal(engineTag("sora"), "sora (legacy)");
  assert.match(formatStoryboardMarkdown(compileStoryboard({ engine: "sora" }), "en"), /\*\*Engine\*\*: `sora \(legacy\)`/);
});

test("model list check reads every name and ties each legacy marker to one mention", () => {
  assert.deepEqual(unmarkedLegacyMentions("Try Sora today for crisp physics."), ["Sora"]);
  assert.deepEqual(unmarkedLegacyMentions("plus a legacy `sora` profile for old packs"), []);
  assert.deepEqual(unmarkedLegacyMentions("Kling 很稳。Sora 已在 2026 年停止服务。"), []);
  assert.deepEqual(unmarkedLegacyMentions("Use Sora for physics. Runway is legacy-free."), ["Sora"]);
  assert.deepEqual(unmarkedLegacyMentions("| Sora | best |"), ["Sora"]);
  assert.deepEqual(unmarkedLegacyMentions("Sorano café vlog"), []);
  // A marker covers its own sentence or cell, not a later mention on the same line.
  assert.deepEqual(unmarkedLegacyMentions("Sora (legacy). Try Sora today."), ["Sora"]);
  assert.deepEqual(unmarkedLegacyMentions("Try Sora today. Sora is discontinued."), ["Sora"]);
  assert.deepEqual(unmarkedLegacyMentions("Sora 已停止服务。推荐用 Sora 拍。"), ["Sora"]);
  assert.deepEqual(unmarkedLegacyMentions("| Sora (legacy) | best with Sora |"), ["Sora"]);
  assert.deepEqual(unmarkedLegacyMentions("OpenAI discontinued Sora in 2026; the `sora` profile stays for old packs."), []);
  assert.deepEqual(unmarkedLegacyMentions("`sora (legacy)` (Sora Stop-Motion I2V)"), []);
  assert.deepEqual(legacyKeywords(["kling", "Sora", "lego"]), ["Sora"]);
  assert.ok(ENGINES.some((e) => e.status === "legacy"));
});

test("README language check: code, links and tags may hold Chinese, prose may not", () => {
  const F = "`".repeat(3);
  const lines = (...page) => cjkProse(page.join("\n")).map((p) => p.line);
  // Code in any form Markdown allows.
  assert.deepEqual(lines("Say `你好` or ``他说 `你好` 吧`` now"), []);
  assert.deepEqual(lines("Use `动态", "提示词` here"), []);
  assert.deepEqual(lines(`${F}\`md`, F, "中文示例", F, "中文", `${F}\``), []);
  assert.deepEqual(lines(`- ${F}text`, "  中文示例", `  ${F}`), []);
  assert.deepEqual(lines("[简体中文](README.zh-CN.md) · <img src=\"a.png\"", "alt=\"中文\">"), []);
  // Prose is caught on its own line, right after code too.
  assert.deepEqual(lines("Hello", "", "这是正文"), [3]);
  assert.deepEqual(lines(F, "~~~", F, "这是正文"), [4]);
  assert.deepEqual(lines(`${F}js`, "code", F, "``代码`` 这是正文"), [4]);
  // Indented code is code, and a fence indented like code opens nothing.
  assert.deepEqual(lines("    中文示例", "\t中文示例"), []);
  assert.deepEqual(lines("    ~~~", "", "这是正文"), [3]);
  // A fence ends with the list item or quote that holds it, closed or not.
  assert.deepEqual(lines("- ~~~", "  中文示例", "- 这是正文"), [3]);
  assert.deepEqual(lines("- ~~~", "  中文示例", "", "这是正文"), [4]);
  assert.deepEqual(lines("> ~~~", "> 中文示例", "这是正文"), [3]);
  // Rules, headings, quoted blank lines and table cells end a code span; a bare "|" does not.
  for (const end of ["***", "---", "===", "# Title"]) assert.deepEqual(lines("a ` b", end, "这是正文 ` c"), [3], end);
  assert.deepEqual(lines("> a ` b", ">", "> 这是正文 ` c"), [3]);
  assert.deepEqual(lines("| a ` | 这是正文 ` |", "| --- | --- |", "| `代码` | 这是正文 |"), [1, 3]);
  assert.deepEqual(lines("Use `code", "| 提示词` here"), []);
  // An unmatched or escaped backtick opens nothing, and a span never reaches the next list item or paragraph.
  assert.deepEqual(lines("a ` 这是正文"), [1]);
  assert.deepEqual(lines("\\`这是正文\\`"), [1]);
  assert.deepEqual(lines("- a ` b", "- 这是正文 ` c"), [2]);
  assert.deepEqual(lines("a ` b", "", "这是正文 ` c"), [3]);
  assert.deepEqual(lines("if a < b 这是正文 and c > d"), [1]);
});

test("storyboards for a retired engine mark it legacy in every language", () => {
  for (const { id } of ENGINES.filter((e) => e.status === "legacy")) {
    const plan = compileStoryboard({ engine: id, loop: true });
    for (const lang of ["en", "zh", "zh-en", "zh-tw", "ja", "ko", "es", "fr", "de", "pt", "ru"]) {
      const md = formatStoryboardMarkdown(plan, lang);
      assert.ok(md.includes(engineTag(id)));
      assert.deepEqual(md.split("\n").filter((line) => unmarkedLegacyMentions(line).length), [], `${id} ${lang}`);
    }
  }
});

test("a story of up to 30 seconds also compiles to one Seedance 2.6 prompt", () => {
  const plan = compileStoryboard({ engine: "jimeng", duration: 15 });
  assert.equal(plan.onePass.generateSec, 15);
  const [look, ...lines] = plan.onePass.promptEn.split("\n");
  assert.equal(lines.length, plan.shots.length);
  assert.match(lines[0], /^Shot 1 \[0:00–0:03\.8\]: /);
  assert.match(lines.at(-1), /–0:15\]: /);
  assert.match(look, /hard cuts/);
  assert.doesNotMatch(plan.onePass.promptEn, /\p{Script=Han}/u);
  assert.match(plan.onePass.promptZh, /镜头 1 \[0:00/);
  assert.match(formatStoryboardMarkdown(plan, "en"), /## The whole story in one generation \(Seedance 2\.6\)/);
  assert.equal(compileStoryboard({ engine: "seedance", duration: 30 }).onePass.generateSec, 30);
  assert.equal(compileStoryboard({ engine: "kling", duration: 15 }).onePass, undefined);
  // Outside the range there is no such prompt; a short story is rounded up to the shortest clip.
  assert.equal(onePassPrompt("seedance", [{ seconds: 31, en: "a", zh: "b" }], { en: "", zh: "" }), null);
  assert.equal(onePassPrompt("seedance", [{ seconds: 2, en: "a", zh: "b" }], { en: "", zh: "" }).generateSec, 4);
  // Sound notes stay in the prompt of their own language; a line of dialogue is quoted.
  const mixed = onePassPrompt("seedance", [{ seconds: 5, en: "a", zh: "b", sfx: "咔嗒", dialogue: [{ speaker: "Mo", en: "Hi", zh: "嗨" }] }], { en: "", zh: "" });
  assert.match(mixed.promptEn, /Mo says: "Hi"$/);
  assert.match(mixed.promptZh, /Mo说：“嗨”音效：咔嗒。$/);
});
