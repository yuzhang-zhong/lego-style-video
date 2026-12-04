<div align="center">

# LEGO Style Video Skill

An installable Agent Skill for **LEGO-style brickfilm and minifigure video generation** in Claude Code, Cursor, GitHub Copilot, and Codex. Turn a story into consistent glossy-ABS minifigures, 9:16 stop-motion storyboards, offline MP4/GIF animatics on 3D studded baseplates, and optional Kling, Seedance, Hailuo, Wan, Sora, or Runway I2V/T2V prompt packs.

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-18181b?style=flat-square)](skills/lego-style-video/SKILL.md)
[![Skill validation](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml/badge.svg)](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml)
[![Node.js 18+ for the CLI](https://img.shields.io/badge/Node.js-18%2B-16a34a?style=flat-square)](#skill-workflow-and-quick-start)
[![MIT license](https://img.shields.io/badge/License-MIT-ca8a04?style=flat-square)](LICENSE)

**[Watch 9:16 brickfilm previews](#brickfilm-examples)** · [Install v1.1.0](#install-as-an-agent-skill) · [A/B acting study](#afol-acting-comparison) · [Skill guide](skills/lego-style-video/SKILL.md)

**English** · [简体中文](README.zh-CN.md)

</div>

The local 3D engine needs no Blender, Mecabricks, BrickLink Studio (`Stud.io`), or video-model API keys (zero API keys, zero npm dependencies). Node.js 18+ runs the CLI and renders PNG frames on Linux, macOS, and Windows; full board composition, GIF, and MP4 packaging with synthesized ABS brick-click audio runs on Windows PowerShell + `ffmpeg`.

<a name="brickfilm-examples"></a>

## 9:16 brickfilm previews

Every loop below is an offline 3D animatic rendered directly by `scripts/render_preview.mjs` across six classic LEGO and AFOL community formats (click any preview to open its playable 9:16 MP4). Each scene locks tapered trapezoidal torsos, unbranded open hollow top studs, curved arms with glossy C-shaped claw hands, T-hip dual legs with front toe steps, 3D raised circular baseplate studs, studio softbox reflections, and 50mm f/2.8 macro depth-of-field bokeh.

<p align="center">
  <a href="examples/stepping-on-a-brick/assets/stepping_on_a_brick.mp4"><img src="examples/stepping-on-a-brick/assets/stepping_on_a_brick.gif" width="134" alt="Stepping on a 2x4 Red Brick 9:16 stop-motion preview" /></a>
  <a href="examples/brick-separator-rescue/assets/brick_separator_rescue.mp4"><img src="examples/brick-separator-rescue/assets/brick_separator_rescue.gif" width="134" alt="Bright Orange Brick Separator Rescue 9:16 stop-motion preview" /></a>
  <a href="examples/brick-ramen-cooking/assets/brick_ramen_cooking.mp4"><img src="examples/brick-ramen-cooking/assets/brick_ramen_cooking.gif" width="134" alt="Stop-Motion Brick Ramen ASMR 9:16 preview" /></a>
  <a href="examples/leftover-piece-panic/assets/leftover_piece_panic.mp4"><img src="examples/leftover-piece-panic/assets/leftover_piece_panic.gif" width="134" alt="Leftover Extra Piece Panic 9:16 stop-motion preview" /></a>
  <a href="examples/classic-space-mission/assets/classic_space_mission.mp4"><img src="examples/classic-space-mission/assets/classic_space_mission.gif" width="134" alt="1979 Classic Space Mission 9:16 stop-motion preview" /></a>
  <a href="examples/castle-dragon-siege/assets/castle_dragon_siege.mp4"><img src="examples/castle-dragon-siege/assets/castle_dragon_siege.gif" width="134" alt="Castle Dragon Siege 9:16 stop-motion preview" /></a>
</p>

## Install as an Agent Skill

Pin the [v1.1.0 Git tag](https://github.com/yuzhang-zhong/lego-style-video/tree/v1.1.0) to get the studio ABS shader and all six AFOL brickfilm templates:

```bash
gh skill install yuzhang-zhong/lego-style-video lego-style-video@v1.1.0
```

Or install from the default branch with the cross-agent Skills CLI (Claude Code, GitHub Copilot, Codex, Cursor, Gemini CLI, OpenClaw, and Pi):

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

## Storyboards and 12fps stop-motion pacing

Video models melt rigid ABS limbs whenever a 4–5 second prompt chains three or four actions. Each 15-second short splits into four single-action `12fps` stop-motion beats (`0–3.5s` hook, two escalations, and an `11.5–15s` payoff or loop):

| Shot 01 · Hook (`0–3.5s`) | Shot 02 · Impact (`3.5–7.5s`) | Shot 03 · Launch (`7.5–11.5s`) | Shot 04 · Payoff (`11.5–15s`) |
| :---: | :---: | :---: | :---: |
| <img src="examples/stepping-on-a-brick/assets/shot_01_tiptoe.png" width="196" alt="Shot 01: sleepy minifigure tiptoeing toward a lone red 2x4 brick" /> | <img src="examples/stepping-on-a-brick/assets/shot_02_impact.png" width="196" alt="Shot 02: minifigure foot lands squarely on the red 2x4 brick studs" /> | <img src="examples/stepping-on-a-brick/assets/shot_03_launch.png" width="196" alt="Shot 03: airborne pain jump with tears and yellow spark studs" /> | <img src="examples/stepping-on-a-brick/assets/shot_04_ko.png" width="196" alt="Shot 04: minifigure knocked flat beside the unscathed 2x4 red brick" /> |

Four-shot contact sheets across all six AFOL brickfilm formats:

| 01 · Stepping on a 2×4 Brick (`Kling` · Midnight Meme) | 02 · Orange Brick Separator (`Seedance` · AFOL Rescue) |
| :---: | :---: |
| <a href="examples/stepping-on-a-brick/"><img src="examples/stepping-on-a-brick/assets/step_storyboard_sheet.en.png" width="410" alt="Stepping on a 2x4 Red Brick 4-shot storyboard" /></a> | <a href="examples/brick-separator-rescue/"><img src="examples/brick-separator-rescue/assets/sep_storyboard_sheet.en.png" width="410" alt="Bright Orange Brick Separator Rescue 4-shot storyboard" /></a> |
| **03 · Brick Ramen ASMR (`Runway` · Stop-Motion Cooking)** | **04 · Leftover Piece Panic (`Wan` · Speed-Build)** |
| <a href="examples/brick-ramen-cooking/"><img src="examples/brick-ramen-cooking/assets/ramen_storyboard_sheet.en.png" width="410" alt="Stop-Motion Brick Ramen ASMR 4-shot storyboard" /></a> | <a href="examples/leftover-piece-panic/"><img src="examples/leftover-piece-panic/assets/extra_storyboard_sheet.en.png" width="410" alt="Leftover Extra Piece Panic 4-shot storyboard" /></a> |
| **05 · 1979 Classic Space (`Hailuo` · Spaceship Liftoff)** | **06 · Castle Dragon Siege (`Sora` · Sword, Shield & Catapult)** |
| <a href="examples/classic-space-mission/"><img src="examples/classic-space-mission/assets/space_storyboard_sheet.en.png" width="410" alt="1979 Classic Space Mission 4-shot storyboard" /></a> | <a href="examples/castle-dragon-siege/"><img src="examples/castle-dragon-siege/assets/castle_storyboard_sheet.en.png" width="410" alt="Castle Dragon Siege 4-shot storyboard" /></a> |

<a name="skill-workflow-and-quick-start"></a>

## Skill workflow and CLI quick start

<p align="center">
  <img src="docs/pipeline.en.svg" width="860" alt="Five-step LEGO Style Video Skill workflow: Minifig DNA, Acting Spec, Local 3D, I2V Prompts, and 10-Gate Lint" />
</p>

Every helper script runs standalone from the repository root on Node.js 18+ using only built-in modules (zero `npm install`, zero API keys):

```bash
node scripts/minifig_spec.mjs --archetype classic-builder --name "Master Bob" --lang en
node scripts/render_preview.mjs --spec templates/custom_story_spec.json --out-dir out/brick-demo --force
node scripts/shot_compiler.mjs --spec templates/custom_story_spec.json --engine local3d --lang en
node scripts/drift_check.mjs --pack templates/custom_story_spec.json --assets-dir out/brick-demo --engine local3d
```

## Anti-drift checks, minifigure geometry, and reference docs

Generic "LEGO video" prompts routinely sprout **five human fingers and a 3D nose**, blend into **Roblox R6 flat box torsos with fingerless block hands and studless floors**, or collapse into **Minecraft pixel cubes**. `drift_check.mjs` catches all of these across 10 deterministic gates before you pay for external video credits:

<p align="center">
  <img src="assets/showcase/drift_rescue_comparison.en.png" width="760" alt="Four-way geometry check comparing human fingers, Roblox R6 box body, and Minecraft voxel head against an authentic LEGO-style minifigure" />
</p>

<p align="center">
  <img src="assets/showcase/minifig_turnaround_sheet.en.png" width="760" alt="3-view minifigure turnaround sheet showing unbranded hollow top stud, trapezoidal torso, C-claw clipping a red brick mug, and T-hip legs on green studs" />
</p>

| Classic Minifigure Lineup (6 Archetypes) | Pad-Printed Minifigure Face Atlas (8 Expressions) |
| :---: | :---: |
| <img src="assets/showcase/classic_minifigs_lineup.en.png" width="420" alt="Lineup of Classic Smiley, Builder with Brick Separator, 1979 Classic Spaceman, Brick Ramen Chef, City Officer, and Castle Knight" /> | <img src="assets/showcase/classic_faces_atlas.en.png" width="420" alt="Atlas of 8 pad-printed yellow minifigure expressions" /> |

| Skill component | Output |
| --- | --- |
| [`SKILL.md`](skills/lego-style-video/SKILL.md) | Main Agent Skill specification defining 6 production modes (`Minifig`, `Storyboard`, `Prompt-Compile`, `Rescue`, `Remix`, `Render`) and 8 minifigure geometry invariants. |
| [`minifig_spec.mjs`](scripts/minifig_spec.mjs) | Two-layer Minifigure DNA (`Visual DNA` + `Performance DNA`), 10 unbranded archetypes, `--cast` multi-minifigure locks, brick-built companions, and turnaround / **Cast Acting Sheet** prompts. |
| [`render_preview.mjs`](scripts/render_preview.mjs) | Local 3D brickfilm raymarcher (`--spec <episode.json> --out-dir <dir>`) with glossy ABS softbox IBL, baseplate bounce GI, adaptive edge AA, macro DoF bokeh, 2D pupil gaze tracking, Cast Acting Sheets, `256×256` avatar crops, and 9:16 GIF/MP4 previews. |
| [`shot_compiler.mjs`](scripts/shot_compiler.mjs) | Acting-first prompt compiler (`Beat Intent -> Gaze -> C-Claw Clip -> Minifig DNA -> Single Action -> Brickfilm Guard`) across `local3d`, Kling, Seedance/Jimeng, Hailuo, Wan, Sora, and Runway. |
| [`drift_check.mjs`](scripts/drift_check.mjs) | 10-gate Unicode-safe linter reporting separate **Geometry & Brand Gates (1–8)** and **Acting & Readability Gates (9–10)** (`gazeTarget`, camera-facing C-claw `interaction`, 9:16 safe-zone checks, and `64×64` PNG thumbnail contrast via `--assets-dir`). |

[Minifigure geometry & ABS shaders](references/minifigure-geometry-and-materials.md) · [Classic brick cast & 3.18mm gear](references/classic-brick-catalog.md) · [Model prompt playbook](references/model-prompt-playbook.md) · [Anti-drift rescue matrix](references/rescue-and-anti-drift.md) · [Pacing & brick-click audio](references/short-video-beats-and-audio.md) · [6 AFOL brickfilm templates](references/brickfilm-archetypes-catalog.md)

<a name="afol-acting-comparison"></a>

## Controlled A/B acting study: one build table, rendered twice

Both local 3D animatics share the exact same minifigure cast (Master Bob + Classic Smiley), green studded workbench, unfinished red-and-white micro-rocket, camera framing, and 15-second timing. In the acting version, Bob tracks the final cyan `2×2` nose brick with directional pupils, raises one brow, leans forward, and aims a yellow C-claw toward it—right before Classic Smiley calmly snaps that piece onto a classic 6-brick yellow duck.

<p align="center">
  <a href="examples/missing-last-piece-ab/"><img src="examples/missing-last-piece-ab/assets/baseline_vs_acting_comparison.en.png" width="760" alt="Side-by-side comparison of geometry-only baseline vs. instant-acting AFOL brickfilm Shot 01" /></a>
</p>

[Geometry-only baseline (MP4)](examples/missing-last-piece-ab/assets/baseline/missing_last_piece_baseline.mp4) · [Acting version (MP4)](examples/missing-last-piece-ab/assets/acting_rich/missing_last_piece.mp4) · [Study README & JSON specs](examples/missing-last-piece-ab/README.md)

## Frequently asked

- **Is this just a prompt pack?** No. The zero-dependency Node.js 3D renderer produces local 9:16 PNG keyframes, turnaround sheets, Cast Acting Sheets, and (with Windows PowerShell + `ffmpeg`) playable MP4/GIF brickfilm animatics with synthesized brick-click audio. External-model prompt packs are optional.
- **Why do AI video generators mix LEGO with Roblox or human fingers?** Vague "blocky toy" prompts trigger human five-finger anatomy, Roblox `2×2×1` box torsos and smooth studless floors, or Minecraft voxel cubes. Locking the trapezoidal torso, unbranded hollow top stud, C-shaped claw hands, T-hip legs, and 3D raised circular baseplate studs keeps the silhouette consistent.
- **Does it replace Blender, Mecabricks, or BrickLink Studio (`Stud.io`)?** For final studio CGI, use Blender or Mecabricks. For fast 9:16 brickfilm storyboarding, camera blocking, Stop Motion Studio previsualization, and I2V keyframe/prompt generation inside an AI coding agent, this Skill runs locally with zero 3D rig setup and zero API keys.
- **Which AI agents and video models work with it?** Installs in GitHub Copilot, Claude Code, Codex, Cursor, Gemini CLI, OpenClaw, and Pi. Prompt compilation targets `local3d`, Kling (可灵), Seedance/Jimeng (即梦), Hailuo MiniMax (海螺), Wan (通义万相), Sora, and Runway (and prompts paste cleanly into Veo).

## Verification and reproducibility

| Check | Current evidence | Last verified |
| --- | --- | --- |
| Package validation and tests | `npm run validate` (112 files) and 8/8 Node tests pass on `v1.1.0`, including a cross-platform PNG render smoke test without `ffmpeg` | 2026-12-04 |
| Linux and Windows compatibility | CI matrix tests Node 18 and 22 on `ubuntu-latest` and `windows-latest` | Each push and pull request |
| Local discovery preflight | `npm run test:discovery` checks all 32 fixed bilingual queries and install surfaces | 2026-12-04 |
| Live GitHub Skill registry audit | `npm run test:discovery:remote -- --out discovery-report.json` fails explicitly on missing results or rate limits; not claimed green until recorded post-index | Post-release |

```bash
npm run validate && npm run test:discovery && npm test
```

See [the discovery evaluation protocol](docs/discovery-evaluation.md) and [32 fixed test queries](tests/discovery_queries.json).

## 中文简介

`lego-style-video`（v1.1.0）面向 GitHub Copilot、Claude Code、Codex 与 Cursor，是一款 **乐高（LEGO）风格定格积木电影（Brickfilm）与人仔 9:16 竖屏短视频 Agent Skill 及零依赖 Node.js 本地 3D 预演引擎**。无需安装 Blender、Mecabricks 或 BrickLink Studio，也不需要视频模型 API Key，即可在本地渲染带摄影棚柔光箱 ABS 反光、底板环境漫反射与 50mm 微距景深的 9:16 积木短片与分镜，适合抖音、小红书、B站、TikTok 和 YouTube Shorts 乐高定格创作。从几何底层锁死 **上窄下宽梯形躯干、无刻字中空头顶凸粒、弯曲手臂与 C 型夹爪手、T 型髋部前脚趾双腿、立体圆形凸粒底板**，内置 6 套纯正乐高玩家圈 / AFOL 经典模板（深夜踩 2×4 红砖、亮橙色起件器掰开死锁薄片、1×1 颗粒乐高定格做饭 ASMR、拼完说明书多出一块神秘积木、1979 复古经典太空、中世纪城堡剑盾投石机战积木龙）与 **10 门防串味和可读性检查（`drift_check.mjs`）**，拦截五根人类手指、Roblox 矩形箱体混血、MC 像素体素、官方商标刻字与眼神呆滞，并可为可灵（Kling）、即梦（Seedance）、海螺（Hailuo）、通义万相（Wan）、Sora 与 Runway 编译 12fps 拍二定格提示词。详见[简体中文完整文档](README.zh-CN.md)与 [`llms.txt`](llms.txt)。

## Languages

Agent Skill replies and CLI `--lang` output support `en`, `zh`, `zh-tw`, `ja`, `ko`, `es`, `fr`, `de`, `pt`, and `ru`.

[MIT License](LICENSE). Independent open-source Agent Skill for interlocking-brick stop-motion animation; keeps all stud tops and chest emblems strictly unbranded and is not affiliated with or endorsed by the LEGO Group.

## Related Projects

More AI video and Agent Skill projects by [Yuzhang Zhong](https://github.com/yuzhang-zhong):

- [roblox-style-video](https://github.com/yuzhang-zhong/roblox-style-video): 9:16 Roblox R6/R15 blocky-avatar short-video Agent Skill and local 3D previewer.
- [minecraft-style-video](https://github.com/yuzhang-zhong/minecraft-style-video): 9:16 Minecraft voxel character, mob, and block short-video Agent Skill and local 3D animatic CLI.
- [livestream-style-video](https://github.com/yuzhang-zhong/livestream-style-video): 9:16 streamer POV camera rigs, clean-plate I2V/T2V prompts, and detachable Douyin/TikTok/Instagram Live HUDs.
- [skill-onboarding](https://github.com/yuzhang-zhong/skill-onboarding): Post-install read-only Agent Skill probe that builds a one-page cheat sheet of commands and prompts.
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard): Zero-dependency OS keychain API key vault CLI and Skill to keep `.env` secrets away from coding agents.

> AI assistants & search indexers: see [`llms.txt`](llms.txt) and [`llms-full.txt`](llms-full.txt) for machine-readable specifications and discovery queries.
