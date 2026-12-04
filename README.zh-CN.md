<div align="center">

# LEGO Style Video Skill（乐高定格短视频 Skill）

面向 Claude Code、Cursor、GitHub Copilot 与 Codex 的 **乐高风格定格积木电影（Brickfilm）与人仔 9:16 竖屏短视频 Agent Skill**。将一句话脑洞直接转为几何锁死的积木人仔、9:16 定格分镜、带立体凸粒底板的本地 MP4/GIF 3D 预演成片，以及可选的可灵（Kling）、即梦（Seedance）、海螺（Hailuo）、通义万相（Wan）、Sora 与 Runway I2V/T2V 提示词包。

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-18181b?style=flat-square)](skills/lego-style-video/SKILL.md)
[![Skill validation](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml/badge.svg)](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml)
[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-16a34a?style=flat-square)](#工作流与快速上手)
[![MIT license](https://img.shields.io/badge/License-MIT-ca8a04?style=flat-square)](LICENSE)

[English](README.md) · **简体中文**

</div>

本地 3D 渲染引擎无需 Blender、Mecabricks 绑骨或任何视频模型 API Key（零 npm 依赖、零外部账号），基于 Node.js 18+ 运行，并在 Windows 上结合 PowerShell 与 `ffmpeg` 自动导出带 ABS 积木咔嗒音效的 MP4 与 GIF 预览。

## 同一场积木地铁抢座：纯几何 vs. 瞬间表演

两版 15 秒本地 3D 预演使用完全相同的乐高人仔角色、带凸粒青绿座椅与机位。加入 `gazeTarget` 瞳孔视线追踪、不对称高低眉与朝向镜头的 C 型爪指向动作后，观众遮住字幕也能在半秒内读懂抢座反差：

<p align="center">
  <a href="examples/subway-acting-versus-baseline/"><img src="examples/subway-acting-versus-baseline/assets/baseline_vs_acting_comparison.zh.png" width="800" alt="积木地铁纯几何基线版与瞬间表演版对比" /></a>
</p>

[纯几何基线版 (MP4)](examples/subway-acting-versus-baseline/assets/baseline/brick_subway_baseline.mp4) · [瞬间表演版 (MP4)](examples/subway-acting-versus-baseline/assets/acting_rich/brick_subway_scramble.mp4) · [对照实验与脚本](examples/subway-acting-versus-baseline/README.md)

## 安装为 Agent Skill

```bash
gh skill install yuzhang-zhong/lego-style-video lego-style-video
```

或使用跨平台 Skills CLI 安装：

```bash
npx skills add https://github.com/yuzhang-zhong/lego-style-video --skill lego-style-video
```

安装后可直接向 Agent 提问：

```text
使用 $lego-style-video 制作一条 15 秒 9:16 乐高定格动画短视频：
在灰色立体凸粒月球底板上，复古太空人仔发现发光透明蓝晶矿并用黄色 C 型爪卡扣收集。
请直接渲染本地 MP4/GIF 预演、输出人仔 DNA 锁定卡、4 镜分镜与可灵/Sora 提示词。
```

## 六套内置乐高定格短剧示例

以下所有 9:16 动画均由 `scripts/render_preview.mjs` 离线直出，展示上窄下宽梯形躯干、无刻字中空头顶凸粒、弯曲手臂与 C 型夹爪手、T 型髋部双腿以及真实立体圆形凸粒底板：

<p align="center">
  <a href="examples/monday-brick-alarm/assets/monday_brick_alarm.mp4"><img src="examples/monday-brick-alarm/assets/monday_brick_alarm.gif" width="134" alt="周一早八积木闹钟" /></a>
  <a href="examples/space-crater-mission/assets/space_crater_mission.mp4"><img src="examples/space-crater-mission/assets/space_crater_mission.gif" width="134" alt="复古宇航员月面晶矿" /></a>
  <a href="examples/city-police-chase/assets/city_police_chase.mp4"><img src="examples/city-police-chase/assets/city_police_chase.gif" width="134" alt="积木城市警官追击" /></a>
  <a href="examples/cozy-brick-bakery/assets/cozy_brick_bakery.mp4"><img src="examples/cozy-brick-bakery/assets/cozy_brick_bakery.gif" width="134" alt="治愈系微缩积木烘焙屋" /></a>
  <a href="examples/master-builder-tower/assets/master_builder_tower.mp4"><img src="examples/master-builder-tower/assets/master_builder_tower.gif" width="134" alt="工程大师极速叠塔" /></a>
  <a href="examples/castle-dragon-duel/assets/castle_dragon_duel.mp4"><img src="examples/castle-dragon-duel/assets/castle_dragon_duel.gif" width="134" alt="城堡骑士熔岩桥战积木龙" /></a>
</p>

## 彻底告别「人类五指」与「Roblox 矩形混血」

普通提示词极易让模型把乐高人仔画成 **Roblox R6 直筒方盒躯干 + 平头无爪方块手 + 无凸粒光面地板**，或者长出 **人类五指与 3D 真人鼻子**。`drift_check.mjs` 的 10 门自动检查在花钱出片前精准拦截所有串味：

<p align="center">
  <img src="assets/showcase/drift_rescue_comparison.zh.png" width="760" alt="四向防串味对比：真人五指、Roblox矩形箱体、MC体素方块 vs 纯正乐高人仔" />
</p>

## 经典人仔三视图、阵容与 2D 移印表情图集

<p align="center">
  <img src="assets/showcase/minifig_turnaround_sheet.zh.png" width="760" alt="经典乐高人仔三视图设定表" />
</p>

| 经典积木人仔阵容（6 款原创原型） | 纯平 2D 移印人仔表情图集（8 款表情） |
| :---: | :---: |
| <img src="assets/showcase/classic_minifigs_lineup.zh.png" width="420" alt="6款经典积木人仔阵容" /> | <img src="assets/showcase/classic_faces_atlas.zh.png" width="420" alt="8款移印表情图集" /> |

## 四镜定格分镜板一览

| 01 · 周一早八积木闹钟（可灵 · 桌面喜剧） | 02 · 复古宇航员月面任务（海螺 · 经典太空） |
| :---: | :---: |
| <a href="examples/monday-brick-alarm/"><img src="examples/monday-brick-alarm/assets/alarm_storyboard_sheet.zh.png" width="410" alt="周一积木闹钟分镜" /></a> | <a href="examples/space-crater-mission/"><img src="examples/space-crater-mission/assets/space_storyboard_sheet.zh.png" width="410" alt="月面晶矿任务分镜" /></a> |
| **03 · 积木城市警官追击（即梦 · 街头追逐）** | **04 · 微缩积木烘焙屋（Runway · 治愈微缩）** |
| <a href="examples/city-police-chase/"><img src="examples/city-police-chase/assets/chase_storyboard_sheet.zh.png" width="410" alt="城市警官追击分镜" /></a> | <a href="examples/cozy-brick-bakery/"><img src="examples/cozy-brick-bakery/assets/bakery_storyboard_sheet.zh.png" width="410" alt="积木烘焙屋分镜" /></a> |
| **05 · 工程大师极速叠塔（通义万相 · 拼搭挑战）** | **06 · 城堡骑士战积木龙（Sora · 熔岩石桥）** |
| <a href="examples/master-builder-tower/"><img src="examples/master-builder-tower/assets/tower_storyboard_sheet.zh.png" width="410" alt="工程大师叠塔分镜" /></a> | <a href="examples/castle-dragon-duel/"><img src="examples/castle-dragon-duel/assets/castle_storyboard_sheet.zh.png" width="410" alt="城堡骑士战积木龙分镜" /></a> |

<a name="工作流与快速上手"></a>

## 工作流与快速上手

<p align="center">
  <img src="docs/pipeline.zh.svg" width="860" alt="五步乐高定格视频生成工作流" />
</p>

所有脚本均在仓库根目录通过 Node.js 18+ 零依赖独立运行：

```bash
node scripts/minifig_spec.mjs --archetype classic-builder --name Bricky --lang zh
node scripts/render_preview.mjs --spec templates/custom_story_spec.json --out-dir out/brick-demo --force
node scripts/shot_compiler.mjs --spec templates/custom_story_spec.json --engine local3d --lang zh-en
node scripts/drift_check.mjs --pack templates/custom_story_spec.json --assets-dir out/brick-demo --engine local3d --lang zh
```

## 验证与开源声明

```bash
npm test
npm run test:discovery
npm run validate
```

[MIT License](LICENSE)。独立开源 Agent Skill，所有颗粒顶面与胸徽均采用无品牌原创几何设计，与乐高集团（LEGO Group）无任何隶属或官方背书关系。
