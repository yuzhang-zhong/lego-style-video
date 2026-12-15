<div align="center">

# LEGO Style Video Skill

Make a vertical LEGO-style stop-motion short with Claude Code, Cursor, GitHub Copilot or Codex. The skill designs consistent minifigures, plans four shots and renders a 9:16 animatic. **Local rendering is free.** Optional prompts work with Kling, Seedance, Hailuo, Wan, Sora and Runway. External services may charge separately.

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-18181b?style=flat-square)](skills/lego-style-video/SKILL.md)
[![Skill validation](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml/badge.svg)](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml)
[![Node.js 18+ for the CLI](https://img.shields.io/badge/Node.js-18%2B-16a34a?style=flat-square)](#under-the-hood)
[![MIT license](https://img.shields.io/badge/License-MIT-ca8a04?style=flat-square)](LICENSE)

**[9:16 brickfilm previews](#brickfilm-examples)** · [A/B acting study](#afol-acting-comparison) · [Install v1.4.0](#install-as-an-agent-skill) · [Skill guide](skills/lego-style-video/SKILL.md)

**English** · [简体中文](README.zh-CN.md)

</div>

<p align="center"><a href="https://yuzhang-zhong.github.io/lego-style-video/#exhibit">Watch the brickfilm comparison</a> · <a href="https://yuzhang-zhong.github.io/lego-style-video/#start">Try a four-shot prompt</a> · <a href="https://yuzhang-zhong.github.io/lego-style-video/#grip">Minifigure grip guide</a></p>

## Why this exists

Asking an AI video model for "a LEGO stop-motion short" usually drifts in predictable ways. Minifigures sprout five human fingers or a 3D nose, blend into Roblox flat box torsos on smooth studless floors, or collapse into Minecraft pixel cubes. Smooth video motion also ruins the charm of classic brickfilms, and packing too many actions into one clip makes rigid plastic arms bend like rubber.

This skill helps you plan and preview a brickfilm right inside your coding agent, with no Blender, Mecabricks, or BrickLink Studio (`Stud.io`) setup required. Your agent locks the minifigure proportions and studded baseplate look, splits the story into four stop-motion beats, checks prompts for style drift, and renders an offline 3D preview so you can verify staging and timing first.

<a name="brickfilm-examples"></a>

## 9:16 brickfilm previews

Six brickfilm and AFOL community stories are built in, from a cat pushing a mug off a desk and a rainy shared umbrella to a moon flower, stepping on a red brick, and brick ramen. Each loop below is an offline 3D animatic rendered locally by `scripts/render_preview.mjs` (click any GIF to play its 9:16 MP4).

<p align="center">
  <a href="examples/dont-push-cat/assets/dont_push_cat.mp4"><img src="examples/dont-push-cat/assets/dont_push_cat.gif" width="100" alt="Don't Push: orange LEGO cat vs heart mug 9:16 preview" /></a>
  <a href="examples/rainy-night-umbrella/assets/rainy_night_umbrella.mp4"><img src="examples/rainy-night-umbrella/assets/rainy_night_umbrella.gif" width="100" alt="Rainy night shared brick umbrella 9:16 preview" /></a>
  <a href="examples/moon-flower-astronaut/assets/moon_flower_astronaut.mp4"><img src="examples/moon-flower-astronaut/assets/moon_flower_astronaut.gif" width="100" alt="Astronaut planting a brick flower under Earth-rise 9:16 preview" /></a>
  <a href="examples/stepping-on-a-brick/assets/stepping_on_a_brick.mp4"><img src="examples/stepping-on-a-brick/assets/stepping_on_a_brick.gif" width="100" alt="Stepping on a 2x4 red brick 9:16 stop-motion preview" /></a>
  <a href="examples/brick-separator-rescue/assets/brick_separator_rescue.mp4"><img src="examples/brick-separator-rescue/assets/brick_separator_rescue.gif" width="100" alt="Bright orange brick separator rescue 9:16 stop-motion preview" /></a>
  <a href="examples/brick-ramen-cooking/assets/brick_ramen_cooking.mp4"><img src="examples/brick-ramen-cooking/assets/brick_ramen_cooking.gif" width="100" alt="Stop-motion brick ramen ASMR 9:16 preview" /></a>
</p>

<a name="afol-acting-comparison"></a>

## One build table, rendered twice

Both 15-second local animatics share the exact same cast (Master Bob and Classic Smiley), studded workbench, half-built micro-rocket, camera framing, and timing. In the acting version, Bob tracks the final cyan `2×2` nose brick with directional pupils, raises one brow, leans in, and reaches out with his yellow C-claw right before Classic Smiley calmly snaps that piece onto a 6-brick yellow duck.

<p align="center">
  <a href="examples/missing-last-piece-ab/"><img src="examples/missing-last-piece-ab/assets/baseline_vs_acting_comparison.en.png" width="610" alt="Side-by-side comparison of geometry-only baseline vs. instant-acting AFOL brickfilm Shot 01" /></a>
</p>

[Geometry-only baseline (MP4)](examples/missing-last-piece-ab/assets/baseline/missing_last_piece_baseline.mp4) · [Acting version (MP4)](examples/missing-last-piece-ab/assets/acting_rich/missing_last_piece.mp4) · [Study notes and JSON specs](examples/missing-last-piece-ab/README.md)

## Install as an Agent Skill

Pin the [v1.4.0 Git tag](https://github.com/yuzhang-zhong/lego-style-video/tree/v1.4.0) to get shot-reverse-shot cinema pacing, rainy bokeh / Earth-rise lighting, the molded orange LEGO cat, and the six brickfilm templates:

```bash
gh skill install yuzhang-zhong/lego-style-video lego-style-video@v1.4.0
```

Or install from the default branch with the cross-agent Skills CLI (Claude Code, GitHub Copilot, Codex, Cursor, Gemini CLI, OpenClaw, and Pi):

```bash
npx skills add https://github.com/yuzhang-zhong/lego-style-video --skill lego-style-video
```

If your agent host does not have a CLI installer, copy [`skills/lego-style-video`](skills/lego-style-video/) into its Skills folder, keeping `SKILL.md`, `scripts/`, `references/`, `templates/`, and `assets/` together.

Once installed, try prompting your agent:

```text
Use $lego-style-video to generate a 15-second 9:16 brickfilm on a green studded baseplate:
two stuck 2x4 plates refuse to separate until a Bright Orange Brick Separator descends and snaps them apart.
Produce the local MP4/GIF animatic, minifigure sheet, 4-shot storyboard, and optional Kling / Sora I2V prompts.
```

### Every minifig, their own look

`"theme3d": "auto"` gives a cast member a generated minifig outfit that changes per episode, and `"look": "red hoodie, blue jeans, black ponytail, glasses"` (or `红色卫衣、牛仔裤、黑色马尾、戴眼镜`) dresses anyone in words: 12 hairpieces, 8 hats, 11 torso prints with stripes or plaid, printed shorts and skirts, yellow or nougat skin, glasses, beards and freckles. In a screenplay: `look=` on a CAST entry, `LOOK <id>:` and `LOOKSEED:`. See [character looks](references/character-looks.md).

## How a brickfilm short comes together

### Four single-action stop-motion beats

Chaining several movements inside a 4-5 second clip causes video models to soften rigid plastic limbs. Each 15-second short breaks the gag into four clean `12fps` stop-motion beats: an opening hook (`0-3.5s`), two escalations (`3.5-11.5s`), and a punchline or loop return (`11.5-15s`).

| Shot 01 · Hook (`0-3.5s`) | Shot 02 · Impact (`3.5-7.5s`) | Shot 03 · Launch (`7.5-11.5s`) | Shot 04 · Payoff (`11.5-15s`) |
| :---: | :---: | :---: | :---: |
| <a href="examples/stepping-on-a-brick/assets/shot_01_tiptoe.png"><img src="examples/stepping-on-a-brick/assets/shot_01_tiptoe.png" width="163" alt="Shot 01: sleepy minifigure tiptoeing toward a lone red 2x4 brick" /></a> | <a href="examples/stepping-on-a-brick/assets/shot_02_impact.png"><img src="examples/stepping-on-a-brick/assets/shot_02_impact.png" width="163" alt="Shot 02: minifigure foot lands squarely on the red 2x4 brick studs" /></a> | <a href="examples/stepping-on-a-brick/assets/shot_03_launch.png"><img src="examples/stepping-on-a-brick/assets/shot_03_launch.png" width="163" alt="Shot 03: airborne pain jump with tears and yellow spark studs" /></a> | <a href="examples/stepping-on-a-brick/assets/shot_04_ko.png"><img src="examples/stepping-on-a-brick/assets/shot_04_ko.png" width="163" alt="Shot 04: minifigure knocked flat beside the unscathed 2x4 red brick" /></a> |

<details>
<summary>Browse 4-shot contact sheets for all 6 brickfilm stories</summary>

| 01 · Don't Push the Cat (`Kling` · Desk Comedy) | 02 · Rainy Night Umbrella (`Sora` · City Bokeh) |
| :---: | :---: |
| <a href="examples/dont-push-cat/"><img src="examples/dont-push-cat/assets/dontpush_storyboard_sheet.en.png" width="188" alt="Don't Push the Cat 6-shot storyboard" /></a> | <a href="examples/rainy-night-umbrella/"><img src="examples/rainy-night-umbrella/assets/rainy_storyboard_sheet.en.png" width="410" alt="Rainy Night Shared Umbrella 4-shot storyboard" /></a> |
| **03 · Moon Flower Astronaut (`Hailuo` · Earth-Rise)** | **04 · Stepping on a 2×4 Brick (`Kling` · Midnight Meme)** |
| <a href="examples/moon-flower-astronaut/"><img src="examples/moon-flower-astronaut/assets/moon_storyboard_sheet.en.png" width="410" alt="Moon Flower Astronaut 4-shot storyboard" /></a> | <a href="examples/stepping-on-a-brick/"><img src="examples/stepping-on-a-brick/assets/step_storyboard_sheet.en.png" width="410" alt="Stepping on a 2x4 Red Brick 4-shot storyboard" /></a> |
| **05 · Bright Orange Brick Separator (`Seedance` · AFOL Rescue)** | **06 · Brick Ramen ASMR (`Runway` · Stop-Motion Cooking)** |
| <a href="examples/brick-separator-rescue/"><img src="examples/brick-separator-rescue/assets/sep_storyboard_sheet.en.png" width="410" alt="Bright Orange Brick Separator Rescue 4-shot storyboard" /></a> | <a href="examples/brick-ramen-cooking/"><img src="examples/brick-ramen-cooking/assets/ramen_storyboard_sheet.en.png" width="410" alt="Stop-Motion Brick Ramen ASMR 4-shot storyboard" /></a> |

</details>

### Keeping the brick silhouette unmistakable

Before you run prompts in an external video generator, the skill checks that every shot keeps classic interlocking-brick proportions (tapered torso, unbranded hollow top stud, C-shaped claws, and raised circular studs underfoot) instead of sliding into human hands, Roblox box bodies, or Minecraft cubes.

<p align="center">
  <a href="assets/showcase/drift_rescue_comparison.en.png"><img src="assets/showcase/drift_rescue_comparison.en.png" width="610" alt="Four-way geometry check comparing human fingers, Roblox R6 box body, and Minecraft voxel head against an authentic LEGO-style minifigure" /></a>
</p>

<details>
<summary>Preview the 3-view turnaround, 6 built-in minifigures, 8 face decals, and workflow diagram</summary>

<p align="center">
  <a href="docs/pipeline.en.svg"><img src="docs/pipeline.en.svg" width="610" alt="Five-step LEGO Style Video Skill workflow: Minifig DNA, Acting Spec, Local 3D, I2V Prompts, and 10-Gate Lint" /></a>
</p>

<p align="center">
  <a href="assets/showcase/minifig_turnaround_sheet.en.png"><img src="assets/showcase/minifig_turnaround_sheet.en.png" width="610" alt="3-view minifigure turnaround sheet showing unbranded hollow top stud, trapezoidal torso, C-claw clipping a red brick mug, and T-hip legs on green studs" /></a>
</p>

| Classic Minifigure Lineup (6 Archetypes) | Pad-Printed Minifigure Face Atlas (8 Expressions) |
| :---: | :---: |
| <img src="assets/showcase/classic_minifigs_lineup.en.png" width="420" alt="Lineup of Classic Smiley, Builder with Brick Separator, 1979 Classic Spaceman, Brick Ramen Chef, City Officer, and Castle Knight" /> | <img src="assets/showcase/classic_faces_atlas.en.png" width="420" alt="Atlas of 8 pad-printed yellow minifigure expressions" /> |

</details>

## Good to know

The local scripts run on Node.js 18+ with zero npm dependencies and no video-model API keys. On Linux, macOS, and Windows, `render_preview.mjs` renders PNG keyframes directly; full storyboard sheet composition and MP4/GIF packaging with synthesized brick-click audio currently use Windows PowerShell and `ffmpeg`.

Local previews are stop-motion animatics meant for checking framing, camera blocking, and timing before paying for external video generation. For final studio CGI, tools like Blender or Mecabricks remain the right choice; for finished AI video clips, paste the compiled prompts into Kling, Seedance/Jimeng, Hailuo, Wan, Sora, Runway, or Veo.

<a name="skill-workflow-and-quick-start"></a>
<a name="under-the-hood"></a>

<details>
<summary>Under the hood: CLI commands, scripts, references, and verification</summary>

Every script runs standalone from the repository root on Node.js 18+:

```bash
node scripts/minifig_spec.mjs --archetype classic-builder --name "Master Bob" --lang en
node scripts/render_preview.mjs --spec templates/custom_story_spec.json --out-dir out/brick-demo --force
node scripts/shot_compiler.mjs --spec templates/custom_story_spec.json --engine local3d --lang en
node scripts/drift_check.mjs --pack templates/custom_story_spec.json --assets-dir out/brick-demo --engine local3d
```

| Component | Role |
| --- | --- |
| [`skills/lego-style-video/SKILL.md`](skills/lego-style-video/SKILL.md) | Skill instructions, 6 production modes, and minifigure geometry rules. |
| [`scripts/minifig_spec.mjs`](scripts/minifig_spec.mjs) | Generates character specs, 10 unbranded archetypes, multi-minifigure casts, brick companions, and turnaround/acting sheet prompts. |
| [`scripts/render_preview.mjs`](scripts/render_preview.mjs) | Local 3D stop-motion previewer outputting keyframes, avatar crops, Cast Acting Sheets, and 9:16 GIF/MP4 animatics. |
| [`scripts/shot_compiler.mjs`](scripts/shot_compiler.mjs) | Compiles custom JSON specs or 6 built-in templates into acting-first shot prompts across `local3d`, Kling, Seedance, Hailuo, Wan, Sora, and Runway. |
| [`scripts/drift_check.mjs`](scripts/drift_check.mjs) | 10-gate prompt and asset checker covering geometry/brand leaks, gaze and C-claw readability, 9:16 safe-zone checks, and `64×64` thumbnail contrast. |

Reference guides: [Cinematic shot-reverse-shot & lighting craft](references/cinematic-brickfilm-craft.md) · [Minifigure geometry & materials](references/minifigure-geometry-and-materials.md) · [Classic brick cast & gear](references/classic-brick-catalog.md) · [Model prompt playbook](references/model-prompt-playbook.md) · [Anti-drift rescue matrix](references/rescue-and-anti-drift.md) · [Pacing & brick-click audio](references/short-video-beats-and-audio.md) · [6 brickfilm templates](references/brickfilm-archetypes-catalog.md)

Local verification:

```bash
npm run validate && npm run test:discovery && npm test
```

See [the discovery evaluation protocol](docs/discovery-evaluation.md) and [32 fixed test queries](tests/discovery_queries.json).

</details>

<details>
<summary>中文速览与常见场景 · Chinese overview</summary>

面向乐高风格定格动画与人仔 `9:16` 竖屏短视频分镜的开源 Agent Skill，适配 Claude Code、Codex、GitHub Copilot 与 Cursor（既可作为 Claude Code 定格动画分镜技能，也支持用 Codex 从乐高搭建步骤生成逐帧镜头表）。作为轻量的 Mecabricks 替代积木动态预演方案，积木短片不装 Blender 本地预览、没装 `Stud.io` 积木本地渲染都能直接跑通，离线生成人仔竖屏动态分镜不用 Blender 和 Mecabricks（注：`render_preview.mjs` 在 Linux、macOS 与 Windows 上均可跨平台离线输出 PNG 关键帧；合成完整分镜板及导出带咔嗒音效的 MP4 / GIF 循环动图当前使用 Windows PowerShell 与 `ffmpeg`）。

- **几何锁定、ABS 高光材质与定格防平滑：** 固定梯形躯干、人仔 C形手（`3.18mm` 握持卡扣，支持人仔手爪变成手指纠偏，生成积木动画时 C形手握杯不要变成人手）、无商标人仔头顶空心凸粒（可灵乐高空心凸粒特写提示词，或乐高人仔脱帽以后露出头顶空心凸粒的镜头）与积木底板凸点，以及 Sora 乐高脸部印花固定。材质与帧率上专门解决塑料积木像橡皮泥修正（可灵塑料积木侧光反射像 ABS 而不是橡皮泥）、底板凸点远景看不见布光、乐高白色底板过曝怎么打光才看得清凸点、Runway 积木定格提示词怎么避免拼缝自动消失，以及即梦定格逐帧不要平滑补帧（用即梦做十二帧乐高短片不要补成流畅动画，不用 `Stud.io` 看人仔两步一停的动画节奏与十二帧人仔动画 / 人仔 `12fps` 走路姿势参考）。
- **竖屏构图、踩积木与起砖器段子及拼装循环：** 针对乐高竖屏构图，覆盖积木起砖器分镜（起砖器拆板定格笑点分镜、起砖器撬开两块薄板以后停半拍的定格分镜）、踩积木段子（踩 `2x4` 积木摔倒动作预演、人仔光脚踩到 `2x4` 积木怎么在竖屏表现疼）、砖片拼装循环与抖音积木拼合循环短片（搭建循环短片每块积木卡入的时间怎么排）、小红书乐高搭建竖屏取景与小红书人仔桌面拣砖视频怎样保留底板细节、本地试拍积木门口人仔低机位穿过矮门的动画，以及抖音人仔追公交竖屏同时拍到车和人的站位。
- **常见创作问答（离线试拍、定格停顿与布光取景）：**
  - **离线试拍推门、钩爪握杯与起砖器停帧：** 能在没网的电脑上先试拍一下人仔推门吗，我想确认手爪够得到把手再开始搭布景？直接运行 `render_preview.mjs` 即可离线生成 PNG 关键帧核对触达距离（在 Windows + `ffmpeg` 下还可直接先导个小动图让我看看接起来卡不卡，方便测试我想把红砖一块块扣到底板上做成循环）；能帮我写个提示词让人仔用钩爪握杯子吗，生成以后那个爪子总是变成真人的手，`shot_compiler.mjs` 会显式锁定 `3.18mm` C形手夹持并附带防手指负面词；若起砖器撬开薄板之后我想让人仔愣一下再摔倒，按十二帧来拍中间应该停多少帧，分镜表会按每秒十二格给出 `4` 到 `6` 帧的定格停顿建议。
  - **ABS 光泽布光、白色凸点层次与每秒十二格节奏：** 我想让积木看上去像有光泽的塑料而不是柔软的橡皮泥，布光和提示词要怎么写？工具会注入摄影棚侧逆柔光箱高光与硬质注塑 ABS 描述；若我在拍白色积木模型，远一点底板凸点就和背景融在一起了，怎么调灯才能看见层次，可用低角度侧光拉出凸粒边缘阴影并压低背景曝光；若即梦做出来的积木动画太顺了，怎么写才能像每秒十二格那样有明显的定格节奏，提示词会强调一拍两格的阶梯位移并禁用运动模糊与补帧平滑。
  - **第一视角踩砖、多机位印花一致与小红书竖屏取景：** 我想把踩积木这个梗拍成第一视角，有没有办法让观众在脚落下前一帧才看见那块砖？可用下移特写镜头配合落脚前定格切片；换了三次机位以后人仔脸上的印花都不一样了，写分镜时怎么标注才不容易被模型改掉，角色卡会在每一镜重复相同的平面油墨五官与视线锚点；若我要发小红书，竖屏里怎样既留着脚下那排底板凸点，又不让人仔上方空一大块，中近景低机位仰拍配合 `9:16` 安全区检查即可兼顾底板凸点与头顶留白。

完整中文说明详见 [简体中文文档（README.zh-CN.md）](README.zh-CN.md)。

**English scenario guide & creator Q&A:**

- **Glossy ABS plastic highlights, hollow top studs, and C-claw grip:** If glossy ABS looks like clay or painted wood even though you asked for plastic, `minifig_spec.mjs` and `shot_compiler.mjs` describe studio side-light specular highlights, crisp brick seams, clutch connections, and glossy colored ABS surfaces while keeping white brick studs readable without overexposure. In closeups, you can pick a slight high three-quarter angle to keep the hole in the unbranded hollow stud closeup on top of the head visible without hiding the face, check that baseplate studs do not disappear in closeups, and make a minifigure hold a mug with its C-claw without the model inventing human fingers.
- **12fps stop-motion exposure timing, rigid walk cycles, and comedic skits:** Use Claude Code, Cursor, or this Codex skill for brickfilm planning to turn a rough brickfilm idea or build sequence into poses and a shot list that shows which bricks snap in on each beat. Plan minifigure stop-motion exposure timing at twelve frames per second (`12fps`) so a Seedance or Sora brickfilm moves in little increments with no motion blur and no smearing on a rigid-knees walk cycle or run cycle. Built-in and custom specs cover a LEGO brick separator tutorial storyboard or delayed reaction gag, a stepping on `2x4` brick skit and pratfall where the punchline reads without dialogue, a sidewalk gag, an AFOL desk setup short sorting spare tiles, and a `9:16` LEGO build or assembly shot for TikTok.
- **Offline animatics without Blender, Mecabricks, or Stud.io:** Don't have Blender on your machine, want a brickfilm preview without `Stud.io`, or prefer planning a brickfilm without a Mecabricks account before setting up a physical camera? `render_preview.mjs` generates offline PNG keyframes on Linux, macOS, and Windows so you can check minifigure portrait framing where baseplate studs still read on mobile without leaving too much empty headroom, test a minifigure walking across a baseplate, or check camera height for a minifigure crawling under a plate; full contact-sheet boards and MP4 or looping GIF previews (such as bricks snapping onto a baseplate) package on Windows PowerShell with `ffmpeg`.

</details>

## Languages and license

Agent replies and CLI `--lang` output support `en`, `zh`, `zh-tw`, `ja`, `ko`, `es`, `fr`, `de`, `pt`, and `ru`.

[MIT License](LICENSE). Independent open-source Agent Skill for interlocking-brick stop-motion animation; all stud tops and chest emblems are strictly unbranded, and this project is not affiliated with or endorsed by the LEGO Group.

## Related projects

More AI video and Agent Skill projects by [Yuzhang Zhong](https://github.com/yuzhang-zhong):

- [roblox-style-video](https://github.com/yuzhang-zhong/roblox-style-video): 9:16 Roblox R6/R15 blocky-avatar short-video Agent Skill and local 3D previewer.
- [minecraft-style-video](https://github.com/yuzhang-zhong/minecraft-style-video): 9:16 Minecraft voxel character, mob, and block short-video Agent Skill and local 3D animatic CLI.
- [skill-onboarding](https://github.com/yuzhang-zhong/skill-onboarding): Post-install read-only Agent Skill probe that builds a one-page cheat sheet of commands and prompts.
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard): Zero-dependency OS keychain API key vault CLI and Skill to keep `.env` secrets away from coding agents.
