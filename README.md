<div align="center">

# LEGO Style Video Skill

An installable Agent Skill for **LEGO-style brickfilm and minifigure video generation** in Claude Code, Cursor, GitHub Copilot, and Codex. Turn a story into consistent glossy-ABS minifigures, 9:16 stop-motion storyboards, offline MP4/GIF animatics on 3D studded baseplates, and optional Kling, Seedance, Hailuo, Wan, Sora, or Runway I2V/T2V prompt packs.

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-18181b?style=flat-square)](skills/lego-style-video/SKILL.md)
[![Skill validation](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml/badge.svg)](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml)
[![Node.js 18+ for the CLI](https://img.shields.io/badge/Node.js-18%2B-16a34a?style=flat-square)](#skill-workflow-and-quick-start)
[![MIT license](https://img.shields.io/badge/License-MIT-ca8a04?style=flat-square)](LICENSE)

**[See the AFOL acting comparison](#afol-acting-comparison)** · [Install v1.1.0](#install-as-an-agent-skill) · [Brickfilm examples](#brickfilm-examples) · [Skill guide](skills/lego-style-video/SKILL.md)

**English** · [简体中文](README.zh-CN.md)

</div>

The local renderer needs no Blender, Mecabricks rig setup, or video-model API keys (zero API keys, zero npm dependencies). It renders glossy injection-molded ABS minifigures with analytical studio softbox reflections, colored baseplate bounce GI, adaptive edge AA, and 50mm f/2.8 macro depth-of-field bokeh on Node.js 18+, using Windows PowerShell + `ffmpeg` to package MP4 and GIF previews with synthesized ABS brick-click audio.

<a name="afol-acting-comparison"></a>

## One AFOL build table, rendered twice

Both local 3D animatics share the exact same minifigure cast (Master Bob + Classic Smiley), green studded workbench, unfinished micro-rocket, camera, and timing. In the acting version, Bob tracks the final cyan `2×2` nose brick with directional pupils, raises one eyebrow, leans forward, and points a yellow C-claw toward it—right before Classic Smiley calmly clips it onto a classic 6-brick yellow duck.

<p align="center">
  <a href="examples/missing-last-piece-ab/"><img src="examples/missing-last-piece-ab/assets/baseline_vs_acting_comparison.en.png" width="800" alt="Side-by-side comparison of geometry-only baseline vs. instant-acting AFOL brickfilm" /></a>
</p>

[Geometry-only baseline (MP4)](examples/missing-last-piece-ab/assets/baseline/missing_last_piece_baseline.mp4) · [Acting version (MP4)](examples/missing-last-piece-ab/assets/acting_rich/missing_last_piece.mp4) · [Comparison study and specs](examples/missing-last-piece-ab/README.md)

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
Use $lego-style-video to generate a 15-second 9:16 brickfilm on a green studded baseplate:
two stuck 2x4 plates refuse to separate until a Bright Orange Brick Separator descends and snaps them apart.
Produce the local MP4/GIF animatic, minifigure DNA lock, 4-shot storyboard, and optional Kling / Sora I2V prompts.
```

<a name="brickfilm-examples"></a>

## Brickfilm examples

Every preview below is an offline 3D animatic rendered directly by `scripts/render_preview.mjs` across six authentic LEGO & AFOL community formats—complete with tapered trapezoidal torsos, unbranded open hollow top studs, curved arms with C-shaped claw hands, T-hip dual legs, and real 3D raised circular baseplate studs.

<p align="center">
  <a href="examples/stepping-on-a-brick/assets/stepping_on_a_brick.mp4"><img src="examples/stepping-on-a-brick/assets/stepping_on_a_brick.gif" width="134" alt="Stepping on a 2x4 Red Brick 9:16 animated preview" /></a>
  <a href="examples/brick-separator-rescue/assets/brick_separator_rescue.mp4"><img src="examples/brick-separator-rescue/assets/brick_separator_rescue.gif" width="134" alt="Orange Brick Separator Rescue 9:16 animated preview" /></a>
  <a href="examples/brick-ramen-cooking/assets/brick_ramen_cooking.mp4"><img src="examples/brick-ramen-cooking/assets/brick_ramen_cooking.gif" width="134" alt="Stop-Motion Brick Ramen ASMR 9:16 animated preview" /></a>
  <a href="examples/leftover-piece-panic/assets/leftover_piece_panic.mp4"><img src="examples/leftover-piece-panic/assets/leftover_piece_panic.gif" width="134" alt="Leftover Extra Piece Panic 9:16 animated preview" /></a>
  <a href="examples/classic-space-mission/assets/classic_space_mission.mp4"><img src="examples/classic-space-mission/assets/classic_space_mission.gif" width="134" alt="1979 Classic Space Mission 9:16 animated preview" /></a>
  <a href="examples/castle-dragon-siege/assets/castle_dragon_siege.mp4"><img src="examples/castle-dragon-siege/assets/castle_dragon_siege.gif" width="134" alt="Castle Dragon Siege 9:16 animated preview" /></a>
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

| 01 · Stepping on a 2×4 Brick (`Kling` · Classic LEGO Meme) | 02 · Orange Brick Separator (`Seedance` · AFOL Rescue) |
| :---: | :---: |
| <a href="examples/stepping-on-a-brick/"><img src="examples/stepping-on-a-brick/assets/step_storyboard_sheet.en.png" width="410" alt="Stepping on a 2x4 Red Brick 4-shot storyboard" /></a> | <a href="examples/brick-separator-rescue/"><img src="examples/brick-separator-rescue/assets/sep_storyboard_sheet.en.png" width="410" alt="Brick Separator Rescue 4-shot storyboard" /></a> |
| **03 · Brick Ramen ASMR (`Runway` · Stop-Motion Cooking)** | **04 · Leftover Piece Panic (`Wan` · Speed-Build)** |
| <a href="examples/brick-ramen-cooking/"><img src="examples/brick-ramen-cooking/assets/ramen_storyboard_sheet.en.png" width="410" alt="Stop-Motion Brick Ramen ASMR 4-shot storyboard" /></a> | <a href="examples/leftover-piece-panic/"><img src="examples/leftover-piece-panic/assets/extra_storyboard_sheet.en.png" width="410" alt="Leftover Extra Piece Panic 4-shot storyboard" /></a> |
| **05 · 1979 Classic Space (`Hailuo` · Spaceship Liftoff)** | **06 · Castle Dragon Siege (`Sora` · Sword, Shield & Catapult)** |
| <a href="examples/classic-space-mission/"><img src="examples/classic-space-mission/assets/space_storyboard_sheet.en.png" width="410" alt="1979 Classic Space Mission 4-shot storyboard" /></a> | <a href="examples/castle-dragon-siege/"><img src="examples/castle-dragon-siege/assets/castle_storyboard_sheet.en.png" width="410" alt="Castle Dragon Siege 4-shot storyboard" /></a> |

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

`lego-style-video`（v1.1.0）面向 GitHub Copilot、Claude Code、Codex 与 Cursor，是一款 **乐高（LEGO）风格定格积木电影（Brickfilm）与人仔 9:16 竖屏短视频 Agent Skill 及零依赖 Node.js 本地 3D 预演引擎**。针对通用 AI 视频极易把乐高人仔生成成“人类五指”或“Roblox 矩形方块人混血”的痛点，本 Skill 从几何底层锁死 **上窄下宽梯形躯干、无刻字中空头顶凸粒、弯曲手臂与高光 C 型夹爪手、T 型髋部与前脚趾台阶、以及立体圆形凸粒底板**，内置摄影棚柔光箱 ABS 材质、自适应抗锯齿与 50mm 微距景深虚化，配备 6 套纯正乐高圈 / AFOL 经典模板（深夜踩 2×4 红砖、橙色起件器掰开死锁薄片、1×1 颗粒乐高定格做饭 ASMR、拼完说明书多出一块神秘积木、1979 复古经典太空、中世纪城堡剑盾投石机战积木龙）与 **10 门防串味和可读性检查（`drift_check.mjs`）**，无需 Blender 或视频模型 API Key 即可本地直出 MP4/GIF，也可为可灵（Kling）、即梦（Seedance）、海螺（Hailuo）、通义万相（Wan）、Sora 与 Runway 编译 12fps 定格提示词。详见[简体中文完整文档](README.zh-CN.md)与 [`llms.txt`](llms.txt)。

[MIT License](LICENSE). Independent open-source Agent Skill for interlocking-brick stop-motion animation; keeps all studs and chest emblems strictly unbranded and is not affiliated with or endorsed by the LEGO Group.

## Related Projects

- [roblox-style-video](https://github.com/yuzhang-zhong/roblox-style-video): 9:16 Roblox R6/R15 blocky-avatar short-video Agent Skill and local 3D previewer.
- [minecraft-style-video](https://github.com/yuzhang-zhong/minecraft-style-video): 9:16 Minecraft voxel character, mob, and block short-video Agent Skill.
- [livestream-style-video](https://github.com/yuzhang-zhong/livestream-style-video): 9:16 livestream POV camera rigs and detachable live HUDs.
