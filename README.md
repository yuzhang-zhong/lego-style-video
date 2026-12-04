<div align="center">

# LEGO Style Video Skill

An installable Agent Skill for **LEGO-style brickfilm and minifigure video generation** in Claude Code, Cursor, GitHub Copilot, and Codex. Turn a story into consistent glossy-ABS minifigures, 9:16 stop-motion storyboards, offline MP4/GIF animatics on 3D studded baseplates, and optional Kling, Seedance, Hailuo, Wan, Sora, or Runway I2V/T2V prompt packs.

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-18181b?style=flat-square)](skills/lego-style-video/SKILL.md)
[![Skill validation](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml/badge.svg)](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml)
[![Node.js 18+ for the CLI](https://img.shields.io/badge/Node.js-18%2B-16a34a?style=flat-square)](#skill-workflow-and-quick-start)
[![MIT license](https://img.shields.io/badge/License-MIT-ca8a04?style=flat-square)](LICENSE)

**[See the subway acting comparison](#subway-acting-comparison)** · [Install v1.0.0](#install-as-an-agent-skill) · [Brickfilm examples](#brickfilm-examples) · [Skill guide](skills/lego-style-video/SKILL.md)

**English** · [简体中文](README.zh-CN.md)

</div>

The local renderer needs no Blender, Mecabricks rig setup, or video-model API keys (zero API keys, zero npm dependencies). It runs on Node.js 18+ and uses Windows PowerShell + `ffmpeg` to package MP4 and GIF previews with synthesized ABS brick-click audio.

<a name="subway-acting-comparison"></a>

## One brick subway scene, rendered twice

Both local 3D animatics share the exact same minifigure cast, studded teal brick seat, camera, and timing. In the acting version, Mo tracks the open seat with directional pupils, raises one eyebrow, leans forward, and points a yellow C-claw toward the seat before Classic Smiley snaps into it first.

<p align="center">
  <a href="examples/subway-acting-versus-baseline/"><img src="examples/subway-acting-versus-baseline/assets/baseline_vs_acting_comparison.en.png" width="800" alt="Side-by-side comparison of geometry-only baseline vs. instant-acting brickfilm" /></a>
</p>

[Geometry-only baseline (MP4)](examples/subway-acting-versus-baseline/assets/baseline/brick_subway_baseline.mp4) · [Acting version (MP4)](examples/subway-acting-versus-baseline/assets/acting_rich/brick_subway_scramble.mp4) · [Comparison study and specs](examples/subway-acting-versus-baseline/README.md)

## Install as an Agent Skill

```bash
gh skill install yuzhang-zhong/lego-style-video lego-style-video
```

Or install with the cross-agent Skills CLI:

```bash
npx skills add https://github.com/yuzhang-zhong/lego-style-video --skill lego-style-video
```

If your agent host has no CLI installer, copy [`skills/lego-style-video`](skills/lego-style-video/) into its Skills folder, keeping `SKILL.md`, `scripts/`, `references/`, `templates/`, and `assets/` together.

Try prompting your agent:

```text
Use $lego-style-video to generate a 15-second 9:16 brickfilm set on a gray studded lunar crater baseplate:
a Retro Spaceman minifigure discovers a glowing trans-blue brick crystal and clips it into a yellow C-claw.
Produce the local MP4/GIF animatic, minifigure DNA lock, 4-shot storyboard, and optional Kling / Sora I2V prompts.
```

<a name="brickfilm-examples"></a>

## Brickfilm examples

Every preview below is an offline 3D animatic rendered directly by `scripts/render_preview.mjs` across six classic brickfilm genres—complete with tapered trapezoidal torsos, unbranded open hollow top studs, curved arms with C-shaped claw hands, T-hip dual legs, and real 3D raised circular baseplate studs.

<p align="center">
  <a href="examples/monday-brick-alarm/assets/monday_brick_alarm.mp4"><img src="examples/monday-brick-alarm/assets/monday_brick_alarm.gif" width="134" alt="Monday Brick Alarm 9:16 animated preview" /></a>
  <a href="examples/space-crater-mission/assets/space_crater_mission.mp4"><img src="examples/space-crater-mission/assets/space_crater_mission.gif" width="134" alt="Retro Space Crater Mission 9:16 animated preview" /></a>
  <a href="examples/city-police-chase/assets/city_police_chase.mp4"><img src="examples/city-police-chase/assets/city_police_chase.gif" width="134" alt="Brick City Police Chase 9:16 animated preview" /></a>
  <a href="examples/cozy-brick-bakery/assets/cozy_brick_bakery.mp4"><img src="examples/cozy-brick-bakery/assets/cozy_brick_bakery.gif" width="134" alt="Cozy Brick Bakery 9:16 animated preview" /></a>
  <a href="examples/master-builder-tower/assets/master_builder_tower.mp4"><img src="examples/master-builder-tower/assets/master_builder_tower.gif" width="134" alt="Master Builder Tower 9:16 animated preview" /></a>
  <a href="examples/castle-dragon-duel/assets/castle_dragon_duel.mp4"><img src="examples/castle-dragon-duel/assets/castle_dragon_duel.gif" width="134" alt="Castle Dragon Duel 9:16 animated preview" /></a>
</p>

## Why generic "LEGO prompts" drift into Roblox or human dolls

Unconstrained video models routinely blend LEGO minifigures with **Roblox R6 flat box torsos and fingerless block hands**, sprout **five human fingers and a 3D nose**, or flatten into **Minecraft pixel cubes**. `drift_check.mjs` flags all of these before you spend external generation credits:

<p align="center">
  <img src="assets/showcase/drift_rescue_comparison.en.png" width="760" alt="Four-way geometry check comparing human fingers, Roblox R6 box body, and voxel cube head against an authentic LEGO-style minifigure" />
</p>

## Classic minifigures, turnaround lock, and 2D faces

<p align="center">
  <img src="assets/showcase/minifig_turnaround_sheet.en.png" width="760" alt="3-view minifigure turnaround sheet showing hollow top stud, trapezoidal torso, C-claw clipping a red brick mug, and T-hip legs on green studs" />
</p>

| Classic Minifigure Lineup (6 Archetypes) | Pad-Printed Minifigure Face Atlas (8 Expressions) |
| :---: | :---: |
| <img src="assets/showcase/classic_minifigs_lineup.en.png" width="420" alt="Lineup of Classic Smiley, City Builder, Retro Spaceman, Brick Chef, City Officer, and Castle Knight" /> | <img src="assets/showcase/classic_faces_atlas.en.png" width="420" alt="Atlas of 8 pad-printed yellow minifigure expressions" /> |

## Storyboard sheets and single-action stop-motion beats

Each 15-second short splits into four single-action `12fps` stop-motion beats (`0–3.5s` hook, two escalations, and an `11.5–15s` payoff or loop):

| 01 · Monday Brick Alarm (`Kling` · Desk Slapstick) | 02 · Retro Space Crater (`Hailuo` · Classic Space) |
| :---: | :---: |
| <a href="examples/monday-brick-alarm/"><img src="examples/monday-brick-alarm/assets/alarm_storyboard_sheet.en.png" width="410" alt="Monday Brick Alarm 4-shot storyboard" /></a> | <a href="examples/space-crater-mission/"><img src="examples/space-crater-mission/assets/space_storyboard_sheet.en.png" width="410" alt="Retro Space Crater Mission 4-shot storyboard" /></a> |
| **03 · Brick City Police Chase (`Seedance` · Street Pursuit)** | **04 · Cozy Brick Bakery (`Runway` · Miniature Diorama)** |
| <a href="examples/city-police-chase/"><img src="examples/city-police-chase/assets/chase_storyboard_sheet.en.png" width="410" alt="Brick City Police Chase 4-shot storyboard" /></a> | <a href="examples/cozy-brick-bakery/"><img src="examples/cozy-brick-bakery/assets/bakery_storyboard_sheet.en.png" width="410" alt="Cozy Brick Bakery 4-shot storyboard" /></a> |
| **05 · Master Builder Tower (`Wan` · Speed Build)** | **06 · Castle Dragon Duel (`Sora` · Lava Bridge)** |
| <a href="examples/master-builder-tower/"><img src="examples/master-builder-tower/assets/tower_storyboard_sheet.en.png" width="410" alt="Master Builder Tower 4-shot storyboard" /></a> | <a href="examples/castle-dragon-duel/"><img src="examples/castle-dragon-duel/assets/castle_storyboard_sheet.en.png" width="410" alt="Castle Dragon Duel 4-shot storyboard" /></a> |

## Skill workflow and quick start

<p align="center">
  <img src="docs/pipeline.en.svg" width="860" alt="Five-step LEGO Style Video Skill workflow" />
</p>

Every CLI tool runs directly from the repository root on Node.js 18+ with zero `npm install` and zero API keys:

```bash
node scripts/minifig_spec.mjs --archetype classic-builder --name Bricky --lang en
node scripts/render_preview.mjs --spec templates/custom_story_spec.json --out-dir out/brick-demo --force
node scripts/shot_compiler.mjs --spec templates/custom_story_spec.json --engine local3d --lang en
node scripts/drift_check.mjs --pack templates/custom_story_spec.json --assets-dir out/brick-demo --engine local3d
```

## Components and reference docs

| Component | Purpose |
| --- | --- |
| [`SKILL.md`](skills/lego-style-video/SKILL.md) | Main Agent Skill specification defining 6 production modes and 8 authentic minifigure invariants. |
| [`minifig_spec.mjs`](scripts/minifig_spec.mjs) | Two-layer Minifigure DNA (`Visual DNA` + `Performance DNA`), 10 unbranded archetypes, `--cast` locks, brick-built companions, and 3-view / Cast Acting Sheet prompts. |
| [`render_preview.mjs`](scripts/render_preview.mjs) | Zero-dependency 3D brickfilm raymarcher rendering trapezoidal torsos, hollow top studs, 3D C-claws, T-hip legs, 3D studded baseplates, 2D pupil tracking, Cast Acting Sheets, `256×256` avatar crops, and 9:16 GIF/MP4 previews. |
| [`shot_compiler.mjs`](scripts/shot_compiler.mjs) | Acting-first prompt compiler (`Beat Intent -> Gaze -> C-Claw Clip -> Minifig DNA -> Single Action -> Brickfilm Guard`) for `local3d`, Kling, Seedance/Jimeng, Hailuo, Wan, Sora, and Runway. |
| [`drift_check.mjs`](scripts/drift_check.mjs) | 10-gate Unicode-safe linter separating **Geometry & Brand Gates (1–8)** from **Acting & Readability Gates (9–10)**, plus `64×64` PNG thumbnail contrast checks. |

[Minifigure geometry & ABS shaders](references/minifigure-geometry-and-materials.md) · [Classic brick cast & gear](references/classic-brick-catalog.md) · [Model prompt playbook](references/model-prompt-playbook.md) · [Anti-drift rescue matrix](references/rescue-and-anti-drift.md) · [Pacing & audio cues](references/short-video-beats-and-audio.md) · [6 brickfilm templates](references/brickfilm-archetypes-catalog.md)

## Verification

Run the deterministic local checks from a clone:

```bash
npm test
npm run test:discovery
npm run validate
```

## 中文简介

`lego-style-video`（v1.0.0）面向 GitHub Copilot、Claude Code、Codex 与 Cursor，是一款 **乐高（LEGO）风格定格积木电影（Brickfilm）与人仔 9:16 竖屏短视频 Agent Skill 及零依赖 Node.js 本地 3D 预演引擎**。针对通用 AI 视频极易把乐高人仔生成成“人类五指”或“Roblox 矩形方块人混血”的痛点，本 Skill 从几何底层锁死 **上窄下宽梯形躯干、无刻字中空头顶凸粒、弯曲手臂与高光 C 型夹爪手、T 型髋部与前脚趾台阶、以及立体圆形凸粒底板**，支持 **2D 瞳孔视线追踪（`gazeTarget`）与群像表演卡（Cast Acting Sheet）**，内置 6 套积木短剧模板与 **10 门防串味和可读性检查（`drift_check.mjs`）**，无需 Blender 或视频模型 API Key 即可本地直出 MP4/GIF，也可为可灵（Kling）、即梦（Seedance）、海螺（Hailuo）、通义万相（Wan）、Sora 与 Runway 编译 12fps 定格提示词。详见[简体中文完整文档](README.zh-CN.md)与 [`llms.txt`](llms.txt)。

[MIT License](LICENSE). Independent open-source Agent Skill for interlocking-brick stop-motion animation; keeps all studs and chest emblems strictly unbranded and is not affiliated with or endorsed by the LEGO Group.

## Related Projects

- [roblox-style-video](https://github.com/yuzhang-zhong/roblox-style-video): 9:16 Roblox R6/R15 blocky-avatar short-video Agent Skill and local 3D previewer.
- [minecraft-style-video](https://github.com/yuzhang-zhong/minecraft-style-video): 9:16 Minecraft voxel character, mob, and block short-video Agent Skill.
- [livestream-style-video](https://github.com/yuzhang-zhong/livestream-style-video): 9:16 livestream POV camera rigs and detachable live HUDs.
