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

## 同一场拼装工作台抢件：纯几何 vs. 瞬间表演

两版 15 秒本地 3D 预演使用完全相同的乐高人仔阵容（工程大师 Bob + 经典黄人仔）、绿色凸粒工作台与半成品微缩火箭。加入 `gazeTarget` 瞳孔视线追踪、不对称高低眉与朝向镜头的 C 型爪指向动作后，观众遮住字幕也能在半秒内读懂「最后一块青蓝积木被抢去给 6 砖小黄鸭当帽子」的笑点：

<p align="center">
  <a href="examples/missing-last-piece-ab/"><img src="examples/missing-last-piece-ab/assets/baseline_vs_acting_comparison.zh.png" width="800" alt="拼装最后一块关键积木纯几何基线版与瞬间表演版对比" /></a>
</p>

[纯几何基线版 (MP4)](examples/missing-last-piece-ab/assets/baseline/missing_last_piece_baseline.mp4) · [瞬间表演版 (MP4)](examples/missing-last-piece-ab/assets/acting_rich/missing_last_piece.mp4) · [对照实验与脚本](examples/missing-last-piece-ab/README.md)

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
在绿色立体凸粒底板上，经典黄人仔拼命掰不开死锁的蓝黄 2x4 薄片，直到亮橙色起件器天降一撬清脆弹开。
请直接渲染本地 MP4/GIF 预演、输出人仔 DNA 锁定卡、4 镜分镜与可灵/Sora 提示词。
```

## 六套纯正乐高圈 / AFOL 经典定格示例

以下所有 9:16 动画均由 `scripts/render_preview.mjs` 离线直出，采用摄影棚柔光箱 ABS 材质、自适应抗锯齿与 50mm 微距景深虚化，覆盖乐高玩家圈最高频的六大经典梗与题材：

<p align="center">
  <a href="examples/stepping-on-a-brick/assets/stepping_on_a_brick.mp4"><img src="examples/stepping-on-a-brick/assets/stepping_on_a_brick.gif" width="134" alt="深夜踩2x4红砖" /></a>
  <a href="examples/brick-separator-rescue/assets/brick_separator_rescue.mp4"><img src="examples/brick-separator-rescue/assets/brick_separator_rescue.gif" width="134" alt="橙色起件器救场" /></a>
  <a href="examples/brick-ramen-cooking/assets/brick_ramen_cooking.mp4"><img src="examples/brick-ramen-cooking/assets/brick_ramen_cooking.gif" width="134" alt="乐高定格做饭ASMR" /></a>
  <a href="examples/leftover-piece-panic/assets/leftover_piece_panic.mp4"><img src="examples/leftover-piece-panic/assets/leftover_piece_panic.gif" width="134" alt="拼完多出一块神秘积木" /></a>
  <a href="examples/classic-space-mission/assets/classic_space_mission.mp4"><img src="examples/classic-space-mission/assets/classic_space_mission.gif" width="134" alt="1979复古经典太空" /></a>
  <a href="examples/castle-dragon-siege/assets/castle_dragon_siege.mp4"><img src="examples/castle-dragon-siege/assets/castle_dragon_siege.gif" width="134" alt="中世纪城堡剑盾战积木龙" /></a>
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

| 01 · 深夜踩到 2×4 红砖（可灵 · 经典乐高名梗） | 02 · 橙色起件器救场（即梦 · 死锁双薄片） |
| :---: | :---: |
| <a href="examples/stepping-on-a-brick/"><img src="examples/stepping-on-a-brick/assets/step_storyboard_sheet.zh.png" width="410" alt="深夜踩2x4红砖分镜" /></a> | <a href="examples/brick-separator-rescue/"><img src="examples/brick-separator-rescue/assets/sep_storyboard_sheet.zh.png" width="410" alt="橙色起件器救场分镜" /></a> |
| **03 · 乐高定格做饭 ASMR（Runway · 1×1颗粒拉面）** | **04 · 拼完多出一块神秘积木（通义万相 · 说明书拼装）** |
| <a href="examples/brick-ramen-cooking/"><img src="examples/brick-ramen-cooking/assets/ramen_storyboard_sheet.zh.png" width="410" alt="乐高定格做饭ASMR分镜" /></a> | <a href="examples/leftover-piece-panic/"><img src="examples/leftover-piece-panic/assets/extra_storyboard_sheet.zh.png" width="410" alt="拼完多出一块神秘积木分镜" /></a> |
| **05 · 1979 复古经典太空（海螺 · 现场拼飞船起飞）** | **06 · 中世纪城堡剑盾战积木龙（Sora · 投石机暴击）** |
| <a href="examples/classic-space-mission/"><img src="examples/classic-space-mission/assets/space_storyboard_sheet.zh.png" width="410" alt="1979复古经典太空分镜" /></a> | <a href="examples/castle-dragon-siege/"><img src="examples/castle-dragon-siege/assets/castle_storyboard_sheet.zh.png" width="410" alt="中世纪城堡骑士战积木龙分镜" /></a> |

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
