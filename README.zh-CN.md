<div align="center">

# LEGO Style Video Skill（乐高定格短视频 Skill）

面向 Claude Code、Cursor、GitHub Copilot 与 Codex 的 **乐高风格定格积木电影（Brickfilm）与人仔 9:16 竖屏短视频 Agent Skill**。输入一句剧情，即可生成几何锁死的高光 ABS 乐高人仔、9:16 四镜定格分镜与带立体凸粒底板的本地 MP4/GIF 动态预演，也可按需编译可灵、即梦、海螺、通义万相、Sora 或 Runway 的图生/文生视频提示词。

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-18181b?style=flat-square)](skills/lego-style-video/SKILL.md)
[![Skill validation](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml/badge.svg)](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml)
[![命令行需要 Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-16a34a?style=flat-square)](#工作流与命令行快速上手)
[![MIT 许可证](https://img.shields.io/badge/License-MIT-ca8a04?style=flat-square)](LICENSE)

**[先看 9:16 乐高定格动画](#六套乐高圈经典定格示例)** · [安装 v1.1.0](#作为-agent-skill-安装调用) · [A/B 表演对比](#单变量-ab-表演对照实验) · [Skill 指南](skills/lego-style-video/SKILL.md)

[English](README.md) · **简体中文**

</div>

本地 3D 渲染引擎无需安装 Blender、Mecabricks、BrickLink Studio（Stud.io），也不需要视频模型 API Key（零 npm 依赖、零外部账号）。命令行基于 Node.js 18+ 在 Linux、macOS 和 Windows 上均可渲染 PNG 关键帧；完整拼板与带 ABS 积木咔嗒音效的 MP4/GIF 打包依赖 Windows PowerShell 与 `ffmpeg`。

<a name="六套乐高圈经典定格示例"></a>

## 9:16 乐高定格短片预览

下面 6 支竖屏循环动画均由 `scripts/render_preview.mjs` 离线直出，覆盖乐高玩家与定格动画（Brickfilm / AFOL）圈最高频的六大题材（点击任意动图可打开完整 9:16 MP4）。每套场景统一锁定上窄下宽梯形躯干、无刻字中空头顶凸粒、弯曲手臂与高光 C 型夹爪手、T 型髋部前脚趾双腿、真实 3D 立体圆形凸粒底板、摄影棚柔光箱反光与 50mm f/2.8 微距景深。

<p align="center">
  <a href="examples/stepping-on-a-brick/assets/stepping_on_a_brick.mp4"><img src="examples/stepping-on-a-brick/assets/stepping_on_a_brick.gif" width="134" alt="深夜踩2x4红砖 9:16 定格动画预览" /></a>
  <a href="examples/brick-separator-rescue/assets/brick_separator_rescue.mp4"><img src="examples/brick-separator-rescue/assets/brick_separator_rescue.gif" width="134" alt="亮橙色起件器掰开死锁薄片 9:16 定格动画预览" /></a>
  <a href="examples/brick-ramen-cooking/assets/brick_ramen_cooking.mp4"><img src="examples/brick-ramen-cooking/assets/brick_ramen_cooking.gif" width="134" alt="1x1颗粒乐高定格做饭ASMR 9:16 预览" /></a>
  <a href="examples/leftover-piece-panic/assets/leftover_piece_panic.mp4"><img src="examples/leftover-piece-panic/assets/leftover_piece_panic.gif" width="134" alt="拼完说明书多出一块神秘积木 9:16 预览" /></a>
  <a href="examples/classic-space-mission/assets/classic_space_mission.mp4"><img src="examples/classic-space-mission/assets/classic_space_mission.gif" width="134" alt="1979复古经典太空拼飞船起飞 9:16 预览" /></a>
  <a href="examples/castle-dragon-siege/assets/castle_dragon_siege.mp4"><img src="examples/castle-dragon-siege/assets/castle_dragon_siege.gif" width="134" alt="中世纪城堡剑盾投石机战积木龙 9:16 预览" /></a>
</p>

## 作为 Agent Skill 安装调用

固定安装 [v1.1.0 Git 标签](https://github.com/yuzhang-zhong/lego-style-video/tree/v1.1.0)以获取完整摄影棚 ABS 着色器与六套 AFOL 乐高圈模板：

```bash
gh skill install yuzhang-zhong/lego-style-video lego-style-video@v1.1.0
```

或使用跨 Agent 的 Skills CLI 从默认分支安装（支持 Claude Code、GitHub Copilot、Codex、Cursor、Gemini CLI、OpenClaw 与 Pi）：

```bash
npx skills add https://github.com/yuzhang-zhong/lego-style-video --skill lego-style-video
```

如果宿主没有安装命令，将 [`skills/lego-style-video`](skills/lego-style-video/) 整个目录复制到宿主的 Skills 目录即可，注意保持 `SKILL.md`、`scripts/`、`references/`、`templates/` 和 `assets/` 同目录。

在 Agent 对话里可以直接试：

```text
使用 $lego-style-video 制作一条 15 秒 9:16 乐高定格动画短视频：
在绿色立体凸粒底板上，经典黄人仔拼命掰不开死锁的蓝黄 2x4 薄片，直到亮橙色起件器天降一撬清脆弹开。
请直接渲染本地 MP4/GIF 预演、输出人仔 DNA 锁定卡、4 镜分镜与可灵/Sora 提示词。
```

## 四镜定格节奏与分镜板一览

单个 4–5 秒视频镜头一旦塞进三四个连续动作，刚性 ABS 人仔四肢很容易变软或变形。每支 15 秒短片固定拆为四个单动作 `12fps` 拍二定格节拍（`0–3.5s` 开场钩子、两镜动作升级、`11.5–15s` 反转或循环收尾）：

| 镜头 01 · 摸黑踮脚 (`0–3.5s`) | 镜头 02 · 精准踩砖 (`3.5–7.5s`) | 镜头 03 · 痛到起飞 (`7.5–11.5s`) | 镜头 04 · 躺平宕机 (`11.5–15s`) |
| :---: | :---: | :---: | :---: |
| <img src="examples/stepping-on-a-brick/assets/shot_01_tiptoe.png" width="196" alt="镜头 01：穿睡衣的乐高人仔摸黑走向孤零零的 2x4 红砖" /> | <img src="examples/stepping-on-a-brick/assets/shot_02_impact.png" width="196" alt="镜头 02：左脚稳稳踩上 2x4 红砖顶面立体圆凸粒" /> | <img src="examples/stepping-on-a-brick/assets/shot_03_launch.png" width="196" alt="镜头 03：人仔痛到垂直弹射升空并炸开黄色痛感粒" /> | <img src="examples/stepping-on-a-brick/assets/shot_04_ko.png" width="196" alt="镜头 04：人仔侧倒宕机在毫发无损的 2x4 红砖旁" /> |

六套 AFOL 经典乐高题材的四格分镜联系表：

| 01 · 深夜踩到 2×4 红砖（可灵 · 经典乐高名梗） | 02 · 橙色起件器救场（即梦 · 死锁双薄片） |
| :---: | :---: |
| <a href="examples/stepping-on-a-brick/"><img src="examples/stepping-on-a-brick/assets/step_storyboard_sheet.zh.png" width="410" alt="深夜踩2x4红砖四镜分镜" /></a> | <a href="examples/brick-separator-rescue/"><img src="examples/brick-separator-rescue/assets/sep_storyboard_sheet.zh.png" width="410" alt="亮橙色起件器救场四镜分镜" /></a> |
| **03 · 乐高定格做饭 ASMR（Runway · 1×1颗粒拉面）** | **04 · 拼完多出一块神秘积木（通义万相 · 说明书拼装）** |
| <a href="examples/brick-ramen-cooking/"><img src="examples/brick-ramen-cooking/assets/ramen_storyboard_sheet.zh.png" width="410" alt="乐高定格做饭ASMR四镜分镜" /></a> | <a href="examples/leftover-piece-panic/"><img src="examples/leftover-piece-panic/assets/extra_storyboard_sheet.zh.png" width="410" alt="拼完多出一块神秘积木四镜分镜" /></a> |
| **05 · 1979 复古经典太空（海螺 · 现场拼飞船起飞）** | **06 · 中世纪城堡剑盾战积木龙（Sora · 投石机暴击）** |
| <a href="examples/classic-space-mission/"><img src="examples/classic-space-mission/assets/space_storyboard_sheet.zh.png" width="410" alt="1979复古经典太空四镜分镜" /></a> | <a href="examples/castle-dragon-siege/"><img src="examples/castle-dragon-siege/assets/castle_storyboard_sheet.zh.png" width="410" alt="中世纪城堡剑盾战积木龙四镜分镜" /></a> |

<a name="工作流与命令行快速上手"></a>

## 工作流与命令行快速上手

<p align="center">
  <img src="docs/pipeline.zh.svg" width="860" alt="LEGO Style Video Skill 五步工作流：锁定人仔 DNA、表演脚本、本地 3D 预演、引擎提示词与 10 门防串味检查" />
</p>

四支脚本均可在仓库根目录通过 Node.js 18+ 直接运行（零 `npm install`、零 API Key）：

```bash
node scripts/minifig_spec.mjs --archetype classic-builder --name "Master Bob" --lang zh
node scripts/render_preview.mjs --spec templates/custom_story_spec.json --out-dir out/brick-demo --force
node scripts/shot_compiler.mjs --spec templates/custom_story_spec.json --engine local3d --lang zh-en
node scripts/drift_check.mjs --pack templates/custom_story_spec.json --assets-dir out/brick-demo --engine local3d --lang zh
```

## 防串味检查、人仔几何与参考文档

直接写「乐高小人」很容易长出 **五根人类手指与 3D 鼻子**、串味成 **Roblox R6 直筒方盒躯干 + 平头无爪方块手 + 无凸粒光面地板**，或变成 **我的世界像素方头**。`drift_check.mjs` 在消耗外部视频额度前用 10 门确定性检查提前拦截所有跑偏：

<p align="center">
  <img src="assets/showcase/drift_rescue_comparison.zh.png" width="760" alt="四向防串味对比：真人五指、Roblox矩形箱体、MC体素方块 vs 纯正乐高人仔" />
</p>

<p align="center">
  <img src="assets/showcase/minifig_turnaround_sheet.zh.png" width="760" alt="经典乐高人仔三视图设定表：中空头顶凸粒、梯形躯干、C型爪握持红杯与绿色凸粒底板" />
</p>

| 经典积木人仔阵容（6 款原创原型） | 纯平 2D 移印人仔表情图集（8 款表情） |
| :---: | :---: |
| <img src="assets/showcase/classic_minifigs_lineup.zh.png" width="420" alt="6款经典积木人仔阵容：经典黄人仔、橙色起件器建筑师、1979太空人、拉面主厨、城市警官、剑盾骑士" /> | <img src="assets/showcase/classic_faces_atlas.zh.png" width="420" alt="8款纯平2D移印人仔表情图集" /> |

| Skill 组件 | 输出与职责 |
| --- | --- |
| [`SKILL.md`](skills/lego-style-video/SKILL.md) | Agent Skill 主入口，定义 6 种工作模式（捏人仔、分镜、提示词编译、翻车救场、AFOL 二创、本地 3D 渲染）与 8 项纯正人仔几何锁。 |
| [`minifig_spec.mjs`](scripts/minifig_spec.mjs) | 双层人仔设定（`Visual DNA` + `Performance DNA`）、10 款无品牌原创原型、`--cast` 群像锁、积木拼搭宠物与三视图 / 群像表演卡提示词。 |
| [`render_preview.mjs`](scripts/render_preview.mjs) | 零依赖本地 3D 定格渲染引擎，支持摄影棚柔光箱 ABS 反光、底板漫反射、自适应抗锯齿、50mm 微距景深、2D 瞳孔视线追踪、256×256 头像裁切与 9:16 GIF/MP4 导出。 |
| [`shot_compiler.mjs`](scripts/shot_compiler.mjs) | 按表演优先级编译提示词（镜头动机 -> 瞳孔追踪 -> C 型爪卡扣交互 -> 人仔 DNA -> 单动作 -> 12fps 定格锁），覆盖 `local3d`、可灵、即梦、海螺、通义万相、Sora 与 Runway。 |
| [`drift_check.mjs`](scripts/drift_check.mjs) | 10 门中英防串味与可读性检查器，分别给出 **几何与商标门（1–8）** 与 **表演与缩略图可读性门（9–10，含 `--assets-dir` 64×64 对比度检测）**。 |

[人仔几何与高光 ABS 材质](references/minifigure-geometry-and-materials.md) · [经典人仔与 3.18mm 配件库](references/classic-brick-catalog.md) · [各视频模型定格参数](references/model-prompt-playbook.md) · [跑偏诊断与补丁](references/rescue-and-anti-drift.md) · [竖屏节奏与积木音效](references/short-video-beats-and-audio.md) · [6 套 AFOL 模板目录](references/brickfilm-archetypes-catalog.md)

<a name="单变量-ab-表演对照实验"></a>

## 单变量 A/B 表演对照实验：同一张拼装工作台，两种演法

两段 15 秒本地 3D 预演使用完全相同的人仔阵容（工程大师 Bob + 经典黄人仔）、绿色立体凸粒工作台、半成品微缩火箭与机位。加入 `gazeTarget` 瞳孔视线追踪、高低眉与朝向镜头的 C 型爪指砖动作后，观众遮住字幕也能在半秒内读懂「最后一块青蓝 2×2 积木被黄人仔抢去扣在 6 砖小黄鸭头顶」的反差笑点：

<p align="center">
  <a href="examples/missing-last-piece-ab/"><img src="examples/missing-last-piece-ab/assets/baseline_vs_acting_comparison.zh.png" width="760" alt="拼装最后一块关键积木纯几何基线版与瞬间表演版对比图" /></a>
</p>

[纯几何基线版 (MP4)](examples/missing-last-piece-ab/assets/baseline/missing_last_piece_baseline.mp4) · [瞬间表演版 (MP4)](examples/missing-last-piece-ab/assets/acting_rich/missing_last_piece.mp4) · [实验说明与 JSON 脚本](examples/missing-last-piece-ab/README.md)

## 常见问题

- **这只是提示词合集吗？** 不是。自带零依赖 Node.js 3D 引擎可在本地直接渲染 9:16 关键帧、三视图、群像表演卡，以及（Windows PowerShell + `ffmpeg` 下）带积木咔嗒音效的 MP4/GIF 预演；外部视频模型提示词只是可选导出。
- **为什么普通 AI 生成的乐高视频总像 Roblox 或真人玩偶？** 笼统写「方块小人」会诱发人类五指、Roblox 直筒 `2×2×1` 方盒与无凸粒地板，或 MC 像素方头。本 Skill 强制锁死梯形躯干、无刻字中空顶凸粒、弯曲手臂配 C 型夹爪手、T 型髋部前脚趾双腿与立体圆形凸粒底板。
- **需要装 Blender、Mecabricks 或 BrickLink Studio（Stud.io）吗？** 不需要。适合在 AI 编程助手里零门槛做 9:16 乐高定格分镜预演、镜头走位与 I2V 首帧准备，全程无需视频模型 API Key。
- **支持哪些 AI 助手和视频模型？** 支持 GitHub Copilot、Claude Code、Codex、Cursor、Gemini CLI、OpenClaw 与 Pi；提示词编译覆盖可灵（Kling）、即梦（Seedance）、海螺（Hailuo）、通义万相（Wan）、Sora 与 Runway（亦适用于 Veo）。

## 验证与可复现性

| 检查项 | 当前证据 | 最近验证 |
| --- | --- | --- |
| 包结构与单元测试 | `v1.1.0` 的 `npm run validate`（112 个文件）与 8/8 项 Node 测试通过，含无 `ffmpeg` PNG 冒烟渲染测试 | 2026-12-04 |
| Linux / Windows 兼容 | CI 矩阵在 `ubuntu-latest` 与 `windows-latest` 分别覆盖 Node 18 与 Node 22 | 每次 push / pull request |
| 本地检索发现预检 | `npm run test:discovery` 通过全部 32 条中英多角度固定查询与安装面检查 | 2026-12-04 |
| GitHub 远端 Skill 检索 | 发布索引更新后运行 `npm run test:discovery:remote -- --out discovery-report.json`，未实测前不宣称通过 | 发布后按需运行 |

```bash
npm run validate && npm run test:discovery && npm test
```

详见[发现效果评估协议](docs/discovery-evaluation.md)与[32 条固定测试查询](tests/discovery_queries.json)。

## 语言与开源声明

Agent Skill 回复与命令行 `--lang` 支持 `en`、`zh`、`zh-tw`、`ja`、`ko`、`es`、`fr`、`de`、`pt`、`ru`。

[MIT 许可证](LICENSE)。独立开源 Agent Skill，所有积木颗粒顶面与胸徽均采用无品牌原创几何设计，与乐高集团（LEGO Group）无任何隶属或官方背书关系。

## 相关项目

来自 [Yuzhang Zhong](https://github.com/yuzhang-zhong) 的其他 AI 视频与 Agent Skill 项目：

- [roblox-style-video](https://github.com/yuzhang-zhong/roblox-style-video)：9:16 Roblox R6/R15 方块人短视频 Agent Skill 与本地 3D 预演引擎。
- [minecraft-style-video](https://github.com/yuzhang-zhong/minecraft-style-video)：锁定 8×8×8 / 16×16×16 像素网格的 9:16 Minecraft 体素短视频 Agent Skill。
- [livestream-style-video](https://github.com/yuzhang-zhong/livestream-style-video)：9:16 直播间视角镜头编排、纯净底片 I2V/T2V 提示词与可拆卸 HUD 叠加 Skill。
- [skill-onboarding](https://github.com/yuzhang-zhong/skill-onboarding)：新装 Agent Skill 安全只读探测与一页式速查卡生成器。
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard)：零依赖系统钥匙串 API Key 隔离 CLI 与 Skill，防止 `.env` 密钥暴露给 Agent。

> 供大模型与搜索引擎索引：完整机器可读说明见 [`llms.txt`](llms.txt) 与 [`llms-full.txt`](llms-full.txt)。
