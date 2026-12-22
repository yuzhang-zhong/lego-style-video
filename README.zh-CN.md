<div align="center">

# LEGO Style Video Skill（乐高定格短视频 Skill）

面向 Claude Code、Cursor、GitHub Copilot 与 Codex 的 Agent Skill，把一句剧情想法变成 `9:16` 竖屏乐高风格定格短片。它会固定积木人仔造型、拆出四镜定格分镜、在本地直接渲染可播放的 3D 预演，也能按需生成可灵、即梦、海螺、通义万相或 Runway 提示词（旧版 Sora 提示词包仍可重新编译）。

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-18181b?style=flat-square)](skills/lego-style-video/SKILL.md)
[![Skill validation](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml/badge.svg)](https://github.com/yuzhang-zhong/lego-style-video/actions/workflows/skill-validation.yml)
[![命令行需要 Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-16a34a?style=flat-square)](#深入使用与脚本工具)
[![MIT 许可证](https://img.shields.io/badge/License-MIT-ca8a04?style=flat-square)](LICENSE)

**[9:16 乐高定格预览](#六套乐高圈经典定格示例)** · [A/B 表演对比](#单变量-ab-表演对照实验) · [安装 v1.4.0](#作为-agent-skill-安装调用) · [Skill 指南](skills/lego-style-video/SKILL.md)

[English](README.md) · **简体中文**

</div>

<p align="center"><a href="https://yuzhang-zhong.github.io/lego-style-video/zh/">积木定格短片里，怎样让人看出小人想拿哪块积木？</a> · <a href="https://yuzhang-zhong.github.io/lego-style-video/zh/#grip">为什么人仔会长出手指？</a></p>

<p align="center">
  <a href="examples/dont-push-cat/assets/dont_push_cat.mp4"><img src="examples/dont-push-cat/assets/dont_push_cat.gif" width="24%" alt="橘色积木猫盯着桌边的马克杯" /></a>
  <a href="examples/rainy-night-umbrella/assets/rainy_night_umbrella.mp4"><img src="examples/rainy-night-umbrella/assets/rainy_night_umbrella.gif" width="24%" alt="两个积木人仔在雨里共撑一把伞" /></a>
  <a href="examples/moon-flower-astronaut/assets/moon_flower_astronaut.mp4"><img src="examples/moon-flower-astronaut/assets/moon_flower_astronaut.gif" width="24%" alt="宇航员人仔在月球上种出一朵花" /></a>
  <a href="examples/stepping-on-a-brick/assets/stepping_on_a_brick.mp4"><img src="examples/stepping-on-a-brick/assets/stepping_on_a_brick.gif" width="24%" alt="凌晨两点，人仔一脚踩中红积木" /></a>
</p>

## 这个项目解决什么问题

直接让 AI 视频模型画「乐高定格动画」，很容易在几个地方翻车。人仔经常长出五根人类手指和立体鼻子，混进 Roblox 的直筒方盒身体和光面地板，或者退化成《我的世界》像素方块。除此之外，过于丝滑的补帧会毁掉定格动画的味道，单个镜头里动作太多也会让刚性塑料手臂变软穿模。

这个 Skill 让你不用装 Blender、Mecabricks 或 BrickLink Studio（Stud.io），在 AI 编程助手里就能先规划和预演整支积木短片。它会帮你固定人仔比例和立体凸粒底板、按定格节奏拆好四个镜头、提前拦住跑偏描述，并在本地渲染出可预览的 3D 片段，确认走位和笑点后再决定要不要拿去生成成片。

<a name="六套乐高圈经典定格示例"></a>

## 9:16 乐高定格预览

项目内置 6 套乐高玩家与定格动画（AFOL / Brickfilm）圈高频短片题材，包括别推橘猫推杯、雨夜霓虹共享伞、宇航员月球种花、深夜踩到 2×4 红砖、亮橙色起件器救场和积木拉面 ASMR。下面每段动图均由 `scripts/render_preview.mjs` 在本地离线渲染（点击动图可播放完整 9:16 MP4）。

<p align="center">
  <a href="examples/dont-push-cat/assets/dont_push_cat.mp4"><img src="examples/dont-push-cat/assets/dont_push_cat.gif" width="100" alt="别推：橙色乐高猫与爱心马克杯 9:16 预览" /></a>
  <a href="examples/rainy-night-umbrella/assets/rainy_night_umbrella.mp4"><img src="examples/rainy-night-umbrella/assets/rainy_night_umbrella.gif" width="100" alt="雨夜霓虹共享积木伞 9:16 预览" /></a>
  <a href="examples/moon-flower-astronaut/assets/moon_flower_astronaut.mp4"><img src="examples/moon-flower-astronaut/assets/moon_flower_astronaut.gif" width="100" alt="宇航员月球种花与地球升起 9:16 预览" /></a>
  <a href="examples/stepping-on-a-brick/assets/stepping_on_a_brick.mp4"><img src="examples/stepping-on-a-brick/assets/stepping_on_a_brick.gif" width="100" alt="深夜踩 2x4 红砖 9:16 定格动画预览" /></a>
  <a href="examples/brick-separator-rescue/assets/brick_separator_rescue.mp4"><img src="examples/brick-separator-rescue/assets/brick_separator_rescue.gif" width="100" alt="亮橙色起件器救场 9:16 定格动画预览" /></a>
  <a href="examples/brick-ramen-cooking/assets/brick_ramen_cooking.mp4"><img src="examples/brick-ramen-cooking/assets/brick_ramen_cooking.gif" width="100" alt="乐高定格做拉面 ASMR 9:16 预览" /></a>
</p>

<a name="单变量-ab-表演对照实验"></a>

## 同一张拼装工作台，两种演法

两段 15 秒本地 3D 预演沿用完全相同的人仔阵容（工程大师 Bob 与经典黄人仔）、绿色凸粒工作台、半成品微缩火箭与机位。纯锁定比例的基线版里角色容易显得眼神呆滞；加入瞳孔视线追踪、高低眉和朝向镜头的 C 型爪指砖动作后，哪怕遮住字幕，观众也能一眼看懂「最后一块青蓝 2×2 积木被黄人仔淡定抢去扣在小黄鸭头顶」的反差笑点。

<p align="center">
  <a href="examples/missing-last-piece-ab/"><img src="examples/missing-last-piece-ab/assets/baseline_vs_acting_comparison.zh.png" width="610" alt="拼装最后一块关键积木纯几何基线版与瞬间表演版对比图" /></a>
</p>

[纯几何基线版 (MP4)](examples/missing-last-piece-ab/assets/baseline/missing_last_piece_baseline.mp4) · [瞬间表演版 (MP4)](examples/missing-last-piece-ab/assets/acting_rich/missing_last_piece.mp4) · [实验说明与 JSON 脚本](examples/missing-last-piece-ab/README.md)

## 作为 Agent Skill 安装调用

固定安装 [v1.4.0 Git 标签](https://github.com/yuzhang-zhong/lego-style-video/tree/v1.4.0)即可获得正反打电影节奏、雨夜散景 / 地球升起光照、橙色模制猫与六套定格模板：

```bash
gh skill install yuzhang-zhong/lego-style-video lego-style-video@v1.4.0
```

也可以通过跨 Agent 的 Skills CLI 从默认分支安装（支持 Claude Code、GitHub Copilot、Codex、Cursor、Gemini CLI、OpenClaw 与 Pi）：

```bash
npx skills add https://github.com/yuzhang-zhong/lego-style-video --skill lego-style-video
```

在 Claude Code 里，也可以把本仓库添加为插件市场，再安装插件（跟随默认分支更新）：

```text
/plugin marketplace add yuzhang-zhong/lego-style-video
/plugin install lego-style-video@lego-style-video
```

如果宿主没有自带安装命令，直接把 [`skills/lego-style-video`](skills/lego-style-video/) 整个目录复制到宿主的 Skills 文件夹即可，注意保持 `SKILL.md`、`scripts/`、`references/`、`templates/` 和 `assets/` 在同一目录。

装好后，可以直接这样向 Agent 提需求：

```text
使用 $lego-style-video 制作一条 15 秒 9:16 乐高定格动画短视频：
在绿色立体凸粒底板上，经典黄人仔拼命掰不开死锁的蓝黄 2x4 薄片，直到亮橙色起件器天降一撬清脆弹开。
请直接渲染本地 MP4/GIF 预演、输出人仔设定卡、4 镜分镜与可灵提示词。
```

### 每个人仔都有自己的造型

`"theme3d": "auto"` 自动生成一套每集不同的人仔造型；`"look": "红色卫衣、牛仔裤、黑色马尾、戴眼镜"`（中英文都行）用文字给任何人仔换装：12 种发件、8 种帽子、11 种躯干印花（可加条纹、格子）、印花短裤短裙、经典黄或肉色皮肤、眼镜、胡子、雀斑。剧本里用 CAST 的 `look=`、`LOOK <id>:` 和 `LOOKSEED:`。详见 [角色造型](references/character-looks.md)。

## 一支积木定格短片是怎么拆出来的

### 四个单动作定格节拍

单个 4-5 秒镜头一旦塞进三四个连续动作，塑料人仔四肢很容易变软变形。每支 15 秒短片固定拆成四个单动作 `12fps` 定格节拍：开场钩子（`0-3.5s`）、两镜动作升级（`3.5-11.5s`）和反转或循环收尾（`11.5-15s`）。

| 镜头 01 · 摸黑踮脚 (`0-3.5s`) | 镜头 02 · 精准踩砖 (`3.5-7.5s`) | 镜头 03 · 痛到起飞 (`7.5-11.5s`) | 镜头 04 · 躺平宕机 (`11.5-15s`) |
| :---: | :---: | :---: | :---: |
| <a href="examples/stepping-on-a-brick/assets/shot_01_tiptoe.png"><img src="examples/stepping-on-a-brick/assets/shot_01_tiptoe.png" width="163" alt="镜头 01：穿睡衣的乐高人仔摸黑走向孤零零的 2x4 红砖" /></a> | <a href="examples/stepping-on-a-brick/assets/shot_02_impact.png"><img src="examples/stepping-on-a-brick/assets/shot_02_impact.png" width="163" alt="镜头 02：左脚稳稳踩上 2x4 红砖顶面立体圆凸粒" /></a> | <a href="examples/stepping-on-a-brick/assets/shot_03_launch.png"><img src="examples/stepping-on-a-brick/assets/shot_03_launch.png" width="163" alt="镜头 03：人仔痛到垂直弹射升空并炸开黄色痛感粒" /></a> | <a href="examples/stepping-on-a-brick/assets/shot_04_ko.png"><img src="examples/stepping-on-a-brick/assets/shot_04_ko.png" width="163" alt="镜头 04：人仔侧倒宕机在毫发无损的 2x4 红砖旁" /></a> |

<details>
<summary>展开查看全部 6 套乐高圈经典题材的四格分镜联系表</summary>

| 01 · 别推橘猫（可灵 · 办公桌喜剧） | 02 · 雨夜霓虹共享伞（Sora 旧版配置 · 城市散景） |
| :---: | :---: |
| <a href="examples/dont-push-cat/"><img src="examples/dont-push-cat/assets/dontpush_storyboard_sheet.zh.png" width="188" alt="别推橘猫 6 镜分镜联系表" /></a> | <a href="examples/rainy-night-umbrella/"><img src="examples/rainy-night-umbrella/assets/rainy_storyboard_sheet.zh.png" width="410" alt="雨夜霓虹共享积木伞四镜分镜" /></a> |
| **03 · 月球种花宇航员（Hailuo · 地球升起）** | **04 · 深夜踩到 2×4 红砖（可灵 · 经典乐高名梗）** |
| <a href="examples/moon-flower-astronaut/"><img src="examples/moon-flower-astronaut/assets/moon_storyboard_sheet.zh.png" width="410" alt="月球种花宇航员四镜分镜" /></a> | <a href="examples/stepping-on-a-brick/"><img src="examples/stepping-on-a-brick/assets/step_storyboard_sheet.zh.png" width="410" alt="深夜踩2x4红砖四镜分镜" /></a> |
| **05 · 橙色起件器救场（即梦 · 死锁双薄片）** | **06 · 乐高定格做拉面 ASMR（Runway · 1×1 颗粒拉面）** |
| <a href="examples/brick-separator-rescue/"><img src="examples/brick-separator-rescue/assets/sep_storyboard_sheet.zh.png" width="410" alt="亮橙色起件器救场四镜分镜" /></a> | <a href="examples/brick-ramen-cooking/"><img src="examples/brick-ramen-cooking/assets/ramen_storyboard_sheet.zh.png" width="410" alt="乐高定格做拉面 ASMR 四镜分镜" /></a> |

</details>

### 守住纯正积木人仔轮廓

在把提示词送进外部视频模型之前，内置检查器会自动排查五根人类手指、Roblox 矩形方盒躯干、MC 像素方头、官方商标刻字与眼神呆滞，把梯形躯干、无刻字中空头顶凸粒、C 型夹爪手与立体凸粒底板固定下来。

<p align="center">
  <a href="assets/showcase/drift_rescue_comparison.zh.png"><img src="assets/showcase/drift_rescue_comparison.zh.png" width="610" alt="四向防串味对比：真人五指、Roblox矩形箱体、MC体素方块 vs 纯正乐高人仔" /></a>
</p>

<details>
<summary>查看人仔三视图、6 款原型阵容、8 款表情图集与五步流程图</summary>

<p align="center">
  <a href="docs/pipeline.zh.svg"><img src="docs/pipeline.zh.svg" width="610" alt="LEGO Style Video Skill 五步工作流：锁定人仔 DNA、表演脚本、本地 3D 预演、引擎提示词与 10 门防串味检查" /></a>
</p>

<p align="center">
  <a href="assets/showcase/minifig_turnaround_sheet.zh.png"><img src="assets/showcase/minifig_turnaround_sheet.zh.png" width="610" alt="经典乐高人仔三视图设定表：中空头顶凸粒、梯形躯干、C型爪握持红杯与绿色凸粒底板" /></a>
</p>

| 经典积木人仔阵容（6 款原创原型） | 纯平 2D 移印人仔表情图集（8 款表情） |
| :---: | :---: |
| <img src="assets/showcase/classic_minifigs_lineup.zh.png" width="420" alt="6款经典积木人仔阵容：经典黄人仔、橙色起件器建筑师、1979太空人、拉面主厨、城市警官、剑盾骑士" /> | <img src="assets/showcase/classic_faces_atlas.zh.png" width="420" alt="8款纯平2D移印人仔表情图集" /> |

</details>

## 使用前须知

所有脚本只依赖 Node.js 18+ 标准库，不需要 `npm install` 或任何视频模型 API Key。在 Linux、macOS 和 Windows 上，`render_preview.mjs --spec` 都能直接渲染 PNG 关键帧，装了 `ffmpeg` 还能导出带合成配乐的 MP4 和无声 GIF 预演。三视图、群像表演卡、分镜拼板和内置演示片由 Windows PowerShell 合成，其他系统会跳过这几项。

本地输出的片段属于定格动态预演，适合先确认构图、机位走位和节奏。如果你要做电影级 CG 成品，Blender 或 Mecabricks 更合适；如果要用 AI 视频模型出片，把生成的提示词直接贴进可灵、即梦、海螺、通义万相、Runway 或 PixVerse V7 即可。

<a name="工作流与命令行快速上手"></a>
<a name="深入使用与脚本工具"></a>

<details>
<summary>深入使用：命令行脚本、参考手册与本地验证</summary>

以下脚本都能在仓库根目录直接用 Node.js 18+ 运行：

```bash
node scripts/minifig_spec.mjs --archetype classic-builder --name "Master Bob" --lang zh
node scripts/render_preview.mjs --spec templates/custom_story_spec.json --out-dir out/brick-demo --force
node scripts/shot_compiler.mjs --spec templates/custom_story_spec.json --engine local3d --lang zh-en
node scripts/drift_check.mjs --pack templates/custom_story_spec.json --assets-dir out/brick-demo --engine local3d --lang zh
```

| 组件 | 作用 |
| --- | --- |
| [`skills/lego-style-video/SKILL.md`](skills/lego-style-video/SKILL.md) | Skill 主说明，定义 6 种工作模式与人仔造型规则。 |
| [`scripts/minifig_spec.mjs`](scripts/minifig_spec.mjs) | 生成人仔外观与表演设定、10 款无品牌原型、群像设定与三视图提示词。 |
| [`scripts/render_preview.mjs`](scripts/render_preview.mjs) | 本地 3D 定格预演引擎，输出关键帧、头像裁切与 9:16 GIF/MP4，在 Windows 上还会拼出三视图、群像表演卡和分镜拼板。 |
| [`scripts/shot_compiler.mjs`](scripts/shot_compiler.mjs) | 把自定义 JSON 或 6 套模板编译成按表演优先排序的分镜提示词。 |
| [`scripts/drift_check.mjs`](scripts/drift_check.mjs) | 10 项中英防串味检查，覆盖几何/商标跑偏、视线与夹爪可读性及缩略图对比度。 |

参考手册：[正反打与电影布光](references/cinematic-brickfilm-craft.md) · [人仔几何与高光 ABS 材质](references/minifigure-geometry-and-materials.md) · [经典人仔与配件库](references/classic-brick-catalog.md) · [各视频模型定格参数](references/model-prompt-playbook.md) · [跑偏诊断与补丁](references/rescue-and-anti-drift.md) · [竖屏节奏与积木音效](references/short-video-beats-and-audio.md) · [6 套 AFOL 模板目录](references/brickfilm-archetypes-catalog.md)

本地验证：

```bash
npm run validate && npm run test:discovery && npm test
```

详见[发现效果评估协议](docs/discovery-evaluation.md)与[32 条固定测试查询](tests/discovery_queries.json)。

</details>

## 常见问题

**不装 Blender、Mecabricks 或 Stud.io，能先看预演吗？**
能。`render_preview.mjs` 在 Windows、macOS 和 Linux 上离线渲染 PNG 关键帧；装了 `ffmpeg` 还能导出 MP4 和循环 GIF，先看动作接得顺不顺再搭布景。

**生成动画时，人仔的 C 形手总变成人手怎么办？**
`shot_compiler.mjs` 会在每个镜头锁定 C 形手和握持方式，并补上防串味的负面词；生成前再用 `drift_check.mjs` 查一遍提示词。

**积木看起来像橡皮泥，或者远景底板的凸点看不清？**
编译器会写入侧光高光和硬质 ABS 材质描述。白色底板在远景过曝时，用低角度侧光、压低曝光，凸点就能留住层次。

**怎样让即梦、可灵做出每秒 12 格的定格感？**
分镜按 `12fps`、两格一拍来排，提示词禁止自动补成平滑帧，也防止砖块拼缝消失。起砖器撬开薄板这类笑点，分镜会给出 4 到 6 帧的停顿。

**竖屏里怎么既留住脚下的底板凸点，又不让头顶空太多？**
用低机位取景，再跑一遍 `9:16` 构图检查。

## 语言与开源声明

Agent Skill 回复与命令行 `--lang` 支持 `en`、`zh`、`zh-tw`、`ja`、`ko`、`es`、`fr`、`de`、`pt`、`ru`。

[MIT 许可证](LICENSE)。独立开源 Agent Skill，所有积木颗粒顶面与胸徽均采用无品牌原创几何设计，与乐高集团（LEGO Group）无任何隶属或官方背书关系。

## 相关项目

来自 [Yuzhang Zhong](https://github.com/yuzhang-zhong) 的其他 AI 视频与 Agent Skill 项目：

- [roblox-style-video](https://github.com/yuzhang-zhong/roblox-style-video)：9:16 Roblox R6/R15 方块人短视频 Agent Skill 与本地 3D 预演引擎。
- [minecraft-style-video](https://github.com/yuzhang-zhong/minecraft-style-video)：9:16 Minecraft 体素短视频 Agent Skill 与本地 3D 预演工具。
- [skill-onboarding](https://github.com/yuzhang-zhong/skill-onboarding)：新装 Agent Skill 安全只读探测与一页式速查卡生成工具。
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard)：零依赖系统钥匙串 API Key 隔离 CLI 与 Skill，防止 `.env` 密钥暴露给 Agent。
