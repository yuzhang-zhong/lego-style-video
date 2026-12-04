#!/usr/bin/env node
/**
 * shot_compiler.mjs
 * Zero-dependency CLI storyboard planner and acting-first prompt compiler for 9:16
 * LEGO-style brickfilm stop-motion short videos — supporting both direct offline
 * 3D video rendering (`local3d`) and external I2V/T2V models (`kling`, `seedance`,
 * `hailuo`, `wan`, `sora`, `runway`).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildMinifigSpec, NEGATIVE_PROMPT_EN, NEGATIVE_PROMPT_ZH } from "./minifig_spec.mjs";

export const ACTING_ANCHORS = {
  "punchy-celebration": {
    en: "punchy brickfilm stop-motion celebration beat on 12fps twos, one readable triumph instant, pupils tracking the brick prize, raised asymmetrical brows, curved arms raising C-claws overhead, readable without dialogue",
    zh: "高张力乐高定格动画庆祝瞬间（12fps拍二节奏）：单一清晰胜利读点，瞳孔锁定积木战利品，挑眉高举双侧C型爪，遮住对白秒懂"
  },
  "deadpan-misunderstanding": {
    en: "deadpan brickfilm stop-motion contrast still on 12fps twos, flat horizontal Deadpan (-_-) calm beside chaos, pupils tracking the absurd trigger, entire gag readable without dialogue",
    zh: "冷面乐高定格反差瞬间：混乱旁保持死鱼眼(-_-)淡定不动，瞳孔锁定荒诞触发源，无需字幕即可秒懂笑点"
  },
  "guilty-glance": {
    en: "guilty brickfilm micro-acting beat on 12fps twos, trapezoid torso angled away while pupils dart sideways to track the trigger brick, asymmetrical eyebrows, instant subtext without dialogue",
    zh: "心虚偷瞄乐高定格瞬间：梯形躯干侧转而瞳孔斜瞄关键积木道具，高低眉不对称，半秒读出小心思"
  },
  "overconfident-reveal": {
    en: "overconfident brickfilm setup beat on 12fps twos, forward-leaning trapezoid torso, cheeky smirk brow, key brick prop clipped cleanly inside a camera-facing C-claw, readable without dialogue",
    zh: "自信亮牌积木喜剧瞬间：梯形躯干前倾，挑眉坏笑，关键道具卡扣在朝向镜头的C型爪中清晰展示，无需台词即懂"
  },
  "competitive-hesitation": {
    en: "punchy brickfilm decision instant on 12fps twos, pupils tracking the contested brick target, asymmetrical eyebrows, forward-leaning trapezoid torso with feet still snapped onto baseplate studs, readable without dialogue",
    zh: "乐高定格抉择蓄力瞬间：瞳孔死盯争夺目标，高低眉不对称，身体前倾但双脚仍扣在凸粒底板上，半秒读懂下一秒要冲刺"
  },
  "frozen-realization": {
    en: "punchy brickfilm reaction still on 12fps twos, rigid trapezoid torso recoiled 10 degrees, wide O_O eyes with pupils locked on the disaster cause, readable without dialogue",
    zh: "乐高定格石化反应瞬间：梯形躯干刚性后仰10度，震惊圆圈眼(O_O)瞳孔死锁翻车源头，遮住对白也能秒懂"
  }
};

export const VALID_INTERACTION_INTENTS = new Set(["clip", "hold", "present", "tap", "slam", "point", "snap", "drop", "receive"]);

const ENGINE_PROFILES = {
  local3d: { nativeClipSeconds: 4.0, label: "Local 3D Brickfilm Engine (render_preview.mjs)" },
  kling: { nativeClipSeconds: 5.0, label: "Kling I2V (5s native -> trim to beat)" },
  seedance: { nativeClipSeconds: 5.0, label: "Seedance / Jimeng First+Last Frame I2V" },
  hailuo: { nativeClipSeconds: 6.0, label: "Hailuo Director I2V (6s native -> trim to beat)" },
  wan: { nativeClipSeconds: 5.0, label: "Wan 2.6 I2V (5s native -> trim to beat)" },
  sora: { nativeClipSeconds: 5.0, label: "Sora Stop-Motion Brickfilm I2V (5s native)" },
  runway: { nativeClipSeconds: 5.0, label: "Runway Gen-4 I2V (5s native -> trim to beat)" }
};

export const TEMPLATES = {
  "monday-brick-alarm": {
    titleZh: "周一早八积木闹钟破防记",
    titleEn: "Monday 8 AM Brick Alarm Meltdown",
    defaultRig: "classic-minifig",
    defaultMaterial: "stopmotion-studio",
    subjectEn: "a glossy ABS LEGO-style minifigure with a yellow cylindrical head, molded swept brown ABS hair, blue trapezoidal hoodie torso, angled curved arms with yellow C-shaped claw hands, and T-hip dark-slate dual legs",
    subjectZh: "高光ABS乐高风积木人仔（亮黄圆柱头配深棕注塑假发、蓝色梯形卫衣躯干、弯曲手臂配黄C型夹爪手、深灰T型髋部与铰链双腿）",
    shots: [
      {
        role: "Hook / 黄金前3秒",
        actionEn: "pops its yellow cylindrical minifigure head sharply up behind a vibrating red twin-bell brick alarm clock mounted on a studded desk",
        actionZh: "从凸粒书桌上剧烈震动的红色双铃积木闹钟后方以12fps定格节奏猛地探出黄圆柱脑袋",
        faceEn: "flat 2D pad-printed shocked ring eyes (O_O) with pupils locked on the ringing clock and open gasp mouth",
        faceZh: "纯平2D移印震惊圆圈眼(O_O)死盯闹钟与张嘴倒吸凉气表情",
        cameraEn: "Macro 50mm f/2.8 close-up, crisp stop-motion push-in with subtle impact shake",
        cameraZh: "50mm f/2.8微距特写机位，清脆定格推镜伴随轻微震动",
        hailuoTag: "[Push in, Shake]",
        sfx: "电子闹钟铃声 + 积木咔嗒弹跳音",
        caption: "早八积木人的崩溃瞬间"
      },
      {
        role: "Escalation 1 / 动作推进",
        actionEn: "pivots its rigid curved right arm downward at the shoulder hinge so the yellow C-shaped claw hand slams squarely onto the brick alarm clock",
        actionZh: "右侧刚性弯曲手臂沿肩轴干脆下挥，用黄色C型夹爪手啪地拍停积木闹钟",
        faceEn: "flat 2D pad-printed grumpy squinted eyes (-_-) and angled frown",
        faceZh: "纯平2D移印起床气眯眯眼(-_-)与斜撇嘴",
        cameraEn: "Medium macro side-angle shot with shallow tabletop depth of field",
        cameraZh: "侧面微距中景机位，桌面微缩浅景深",
        hailuoTag: "[Static shot]",
        sfx: "清脆ABS塑料拍击声 (Snap!)",
        caption: "再睡五分钟…就五分钟"
      },
      {
        role: "Escalation 2 / 情绪升级",
        actionEn: "sits stiffly on a brick chair before a glowing brick-built laptop as blue 2D waterfall tear strips appear down its yellow cheeks",
        actionZh: "呈90度刚性髋轴折角坐在积木椅上盯着发光积木笔记本电脑，双颊浮现蓝色2D瀑布眼泪贴图",
        faceEn: "flat 2D pad-printed streaming cyan tear bands and wailing mouth",
        faceZh: "双颊青蓝瀑布流泪移印条与委屈长方嘴",
        cameraEn: "Over-the-shoulder macro arc sweeping to front close-up under cool screen light",
        cameraZh: "越肩微距镜头环绕至正面近景",
        hailuoTag: "[Pan right, Push in]",
        sfx: "消息连环提示音 + 塑料轻响",
        caption: "打开电脑：99+ 未读消息"
      },
      {
        role: "Payoff & Loop / 反转收尾",
        actionEn: "hinges its rigid trapezoidal torso forward 90 degrees at the T-hip joint and face-plants onto the brick keyboard with a crisp plastic click bounce",
        actionZh: "梯形躯干沿T型髋部转轴直挺挺向前折弯90度，黄头啪地拍在积木键盘上并清脆回弹",
        faceEn: "flat 2D pad-printed KO dizzy crossed eyes (X_X)",
        faceZh: "纯平2D移印眩晕叉叉眼(X_X)",
        cameraEn: "45-degree tabletop isometric lock-off matching Shot 1 desk framing",
        cameraZh: "45度微缩桌面固定俯拍，衔接第一镜构图",
        hailuoTag: "[Tilt down, Static shot]",
        sfx: "积木散落清脆声 + 键盘咔嗒",
        caption: "已老实，申请重拼人生"
      }
    ]
  },
  "space-crater-mission": {
    titleZh: "复古宇航员月面晶矿大冒险",
    titleEn: "Retro Spaceman Lunar Crater Mission",
    defaultRig: "classic-minifig",
    defaultMaterial: "trans-neon-brick",
    subjectEn: "a glossy white Retro Spaceman minifigure with open-face space helmet, gold planet-orbit chest emblem on a trapezoidal torso, twin air tanks, yellow C-shaped claw hands, and white T-hip legs",
    subjectZh: "复古高光纯白太空人仔（开口头盔、梯形躯干印原创金色行星轨道徽章、双联氧气瓶、黄C型夹爪手与纯白双腿）",
    shots: [
      {
        role: "Hook / 黄金前3秒",
        actionEn: "hops in bouncy 12fps low-gravity arcs across a gray studded lunar crater baseplate beside a brick-built moon rover",
        actionZh: "在铺满灰色立体凸粒的月面底板上伴随积木月球车以12fps微重力节奏弹跳前进",
        faceEn: "flat 2D pad-printed Classic Smile (:)) framed cleanly inside the white helmet",
        faceZh: "白色头盔开口内清晰呈现经典微笑(:))移印五官",
        cameraEn: "Low-angle macro tracking shot skimming just above the gray baseplate studs",
        cameraZh: "贴近灰色底板凸粒的低角度微距跟拍",
        hailuoTag: "[Push in]",
        sfx: "清脆微重力弹跳音 + 无线电哔声",
        caption: "月面凸粒低重力起跳！"
      },
      {
        role: "Escalation 1 / 动作推进",
        actionEn: "freezes mid-stride and pivots its helmeted head 35 degrees toward a glowing translucent blue brick crystal cluster",
        actionZh: "急停半步，转动圆柱头35度紧盯路旁发光的透明蓝积木晶矿簇",
        faceEn: "flat 2D pad-printed shocked O_O eyes with pupils locked on the glowing trans-blue crystal",
        faceZh: "震惊圆圈眼(O_O)瞳孔死锁发光透明蓝晶矿",
        cameraEn: "Macro snap zoom toward the glowing trans-blue crystal and minifigure visor",
        cameraZh: "微距快推聚焦透明蓝晶矿与头盔眼神",
        hailuoTag: "[Push in]",
        sfx: "清亮水晶共鸣叮声",
        caption: "发现稀有透明蓝晶矿！"
      },
      {
        role: "Escalation 2 / 情绪升级",
        actionEn: "snaps the 3.18mm crystal stem cleanly into its right yellow C-shaped claw hand with a crisp stop-motion click",
        actionZh: "抬起弯曲右臂，用黄色C型夹爪手咔嗒一声将透明蓝晶矿卡扣握紧",
        faceEn: "flat 2D pad-printed cheeky smirk with raised brows tracking the crystal",
        faceZh: "挑眉坏笑移印表情紧盯手中晶矿",
        cameraEn: "Tight macro medium shot showing the C-claw clipping cleanly around the crystal bar",
        cameraZh: "近景微距清晰展示C型爪卡扣晶矿杆的瞬间",
        hailuoTag: "[Static shot]",
        sfx: "清脆ABS卡扣咔嗒声 (Click!)",
        caption: "完美卡扣到手！"
      },
      {
        role: "Payoff & Loop / 反转收尾",
        actionEn: "raises both curved white arms straight overhead in celebration as the radar beacon blinks on the studded crater baseplate",
        actionZh: "双侧白色弯曲手臂同时沿肩轴高举过头顶欢呼跳跃，背景积木雷达灯闪烁",
        faceEn: "flat 2D pad-printed Big Grin (:D) victory expression",
        faceZh: "开心露齿大笑(:D)胜利表情",
        cameraEn: "Wide tabletop pullback framing spaceman, rover, and radar beacon for clean loop",
        cameraZh: "桌面广角拉远收入宇航员、月球车与雷达塔实现无缝循环",
        hailuoTag: "[Pull out]",
        sfx: "通关胜利和弦 + 塑料欢呼弹跳",
        caption: "任务圆满完成！"
      }
    ]
  },
  "city-police-chase": {
    titleZh: "积木城市警官街头追击记",
    titleEn: "Brick City Police Street Chase",
    defaultRig: "classic-minifig",
    defaultMaterial: "glossy-abs",
    subjectEn: "two glossy ABS LEGO-style minifigures: a striped beanie robber holding a green brick loot sack and a navy City Police Officer with gold star badge, curved arms with yellow C-shaped claw hands, and T-hip hinged legs",
    subjectZh: "同框两位高光ABS积木人仔：戴黑针织帽抱绿钱袋的横条纹小偷，与戴大檐警帽举积木喇叭的藏青色城市警官（均具梯形躯干与黄C型夹爪手）",
    shots: [
      {
        role: "Hook / 黄金前3秒",
        actionEn: "the striped robber sprints in snappy 12fps hinged-leg strides down a LEGO road plate lined with studded gray sidewalks",
        actionZh: "条纹小偷沿平整公路板与凸粒人行道以干脆的12fps铰链迈步节奏抱袋狂奔",
        faceEn: "cheeky smirk on the robber glancing sideways at the camera",
        faceZh: "小偷挑眉坏笑斜睨镜头",
        cameraEn: "Low-angle street-level macro tracking shot past brick townhouses",
        cameraZh: "贴地微距街道跟拍，背景掠过积木联排小屋",
        hailuoTag: "[Pan right]",
        sfx: "轻快塑料迈步哒哒声",
        caption: "溜了溜了，抓不到我！"
      },
      {
        role: "Escalation 1 / 动作推进",
        actionEn: "the City Officer sprints after the robber raising a dark-gray brick megaphone in its right C-claw beside a flashing brick police cruiser",
        actionZh: "城市警官在闪烁红蓝透明颗粒警灯的积木警车旁飞奔追击，右C型爪举起积木大喇叭",
        faceEn: "fierce furrowed brows (>_<) locked straight ahead on the robber",
        faceZh: "警官怒眉(>_<)死锁前方逃窜目标",
        cameraEn: "Dynamic side-track macro pan with subtle siren light flash",
        cameraZh: "侧面微距横移跟拍伴随红蓝警灯闪光",
        hailuoTag: "[Pan right, Shake]",
        sfx: "警笛声 + 塑料喇叭喊话",
        caption: "前面的积木人站住！"
      },
      {
        role: "Escalation 2 / 情绪升级",
        actionEn: "the robber clips a red brick fire hydrant with one hinged foot and pitches rigidly forward as the green loot sack pops into the air",
        actionZh: "小偷一脚绊上红色积木消防栓，全身保持刚性向前飞扑，绿色钱袋腾空飞起",
        faceEn: "wide shocked O_O eyes tracking the flying loot sack",
        faceZh: "震惊圆圈眼(O_O)死盯飞出的绿色钱袋",
        cameraEn: "Locked-off macro medium shot catching the hydrant trip silhouette",
        cameraZh: "固定微距中景捕捉绊倒与钱袋腾空剪影",
        hailuoTag: "[Static shot]",
        sfx: "积木碰撞散落声 (Clatter!)",
        caption: "哎哟！消防栓哪来的！"
      },
      {
        role: "Payoff & Loop / 反转收尾",
        actionEn: "the robber sits slumped in a 90-degree brick sit behind gray cylindrical jail bars while the officer stands proudly outside",
        actionZh: "小偷呈90度刚性端坐姿乖乖待在灰色圆柱积木铁窗后，警官在窗外骄傲叉腰",
        faceEn: "deadpan (-_-) defeated eyes on the robber; cheerful smirk on the officer",
        faceZh: "小偷切换为淡定死鱼眼(-_-)；警官露出满意微笑",
        cameraEn: "Macro push-in framing the jail bars cleanly in the foreground",
        cameraZh: "微距轻推将前景积木铁窗与人仔表情清晰框入",
        hailuoTag: "[Push in]",
        sfx: "铁门咔嗒落锁声",
        caption: "已老实，申请保释"
      }
    ]
  },
  "cozy-brick-bakery": {
    titleZh: "治愈系微缩积木烘焙屋",
    titleEn: "Cozy Miniature Brick Bakery",
    defaultRig: "classic-minifig",
    defaultMaterial: "stopmotion-studio",
    subjectEn: "a glossy ABS Brick Chef minifigure with white pleated chef toque, cream trapezoidal double-breasted coat with red neckerchief, curved arms with yellow C-shaped claw hands, and dark-slate T-hip legs",
    subjectZh: "高光ABS积木烘焙主厨人仔（白色注塑厨师高帽、奶油白双排扣红领巾梯形上衣、弯曲手臂配黄C型夹爪手与深灰双腿）",
    shots: [
      {
        role: "Hook / 黄金前3秒",
        actionEn: "pops cheerfully up behind a studded wooden brick bakery counter beside a mint brick espresso machine",
        actionZh: "在带外露顶凸粒的积木木纹吧台与薄荷绿积木咖啡机旁轻快弹起亮相",
        faceEn: "warm pad-printed Classic Smile (:)) with bright white eye catchlights",
        faceZh: "纯平2D移印温暖经典笑脸(:))",
        cameraEn: "45-degree isometric tabletop macro push-in",
        cameraZh: "45度微缩桌面微距轻推吧台",
        hailuoTag: "[Push in]",
        sfx: "风铃叮声 + 烤箱清脆提示音",
        caption: "欢迎光临微缩积木烘焙屋"
      },
      {
        role: "Escalation 1 / 动作推进",
        actionEn: "raises a glossy golden brick croissant clipped cleanly inside its camera-facing right yellow C-claw",
        actionZh: "抬起朝向镜头的右侧黄色C型夹爪手，清晰展示刚出炉的金黄积木羊角包",
        faceEn: "proud smiling eyes locked directly onto the viewer",
        faceZh: "骄傲微笑双眸直视镜头观众",
        cameraEn: "Medium close-up macro angle spotlighting the C-claw and croissant",
        cameraZh: "中近景微距聚焦C型爪与羊角包高光质感",
        hailuoTag: "[Static shot]",
        sfx: "清脆积木卡扣声 (Snap!)",
        caption: "刚出炉的积木羊角包！"
      },
      {
        role: "Escalation 2 / 情绪升级",
        actionEn: "slides a glossy red brick coffee mug cleanly along the smooth bakery tiles using its left C-claw",
        actionZh: "用左侧C型爪沿光滑积木地砖吧台平稳推出一杯亮红色积木拿铁",
        faceEn: "happy pad-printed grin tracking the sliding red brick mug",
        faceZh: "开心露齿笑眼神跟随滑出的红色积木杯",
        cameraEn: "Side-angle tabletop tracking glide following the mug",
        cameraZh: "桌面侧面微距平滑跟拍积木杯",
        hailuoTag: "[Pan left]",
        sfx: "轻快塑料滑动清脆声",
        caption: "您的热拿铁请慢用！"
      },
      {
        role: "Payoff & Loop / 反转收尾",
        actionEn: "waves its right C-claw happily as three spinning golden 1x1 round brick stud coins pop above the counter",
        actionZh: "欢快挥动右C型爪致意，吧台上方弹出三枚旋转的金色1x1圆形积木金币颗粒",
        faceEn: "joyful Big Grin (:D) victory expression",
        faceZh: "灿烂露齿大笑(:D)迎客表情",
        cameraEn: "Gentle pull-back to the opening isometric bakery frame for seamless loop",
        cameraZh: "镜头轻拉回到开场等距俯拍构图实现无缝循环",
        hailuoTag: "[Pull out]",
        sfx: "金色积木颗粒叮咚爆金币音",
        caption: "+999 积木金币，欢迎再来！"
      }
    ]
  },
  "master-builder-tower": {
    titleZh: "工程大师极速叠塔记",
    titleEn: "Master Builder Speed-Stack Tower",
    defaultRig: "classic-minifig",
    defaultMaterial: "glossy-abs",
    subjectEn: "a glossy ABS City Builder minifigure in a yellow ribbed hard hat, orange hi-vis vest print on a trapezoidal torso, royal-blue curved arms with yellow C-shaped claw hands, and dark-blue T-hip legs on a green studded baseplate",
    subjectZh: "高光ABS城市工程大师人仔（黄安全帽、橙色反光背心梯形躯干、宝蓝弯曲手臂配黄C型夹爪手与深蓝双腿，立于绿色立体凸粒底板）",
    shots: [
      {
        role: "Hook / 黄金前3秒",
        actionEn: "taps its yellow hard hat confidently with a silver brick wrench clipped in its right C-claw beside the first red 2x4 brick",
        actionZh: "在绿色凸粒底板第一块大红积木旁，用右C型爪卡扣银色扳手自信敲了敲安全帽",
        faceEn: "cheeky smirk with asymmetrical brows tracking the brick stack",
        faceZh: "挑眉坏笑锁定眼前待拼积木",
        cameraEn: "Low-angle hero macro shot highlighting green baseplate studs and hard hat",
        cameraZh: "低角度微距英雄机位凸显绿底板凸粒与黄安全帽",
        hailuoTag: "[Push in]",
        sfx: "清脆塑料扳手咔嗒声",
        caption: "大师拼搭，一秒开工！"
      },
      {
        role: "Escalation 1 / 动作推进",
        actionEn: "snaps bright yellow and royal-blue studded bricks onto the growing tower in crisp 12fps stop-motion pop-ons",
        actionZh: "以12fps干脆定格节奏咔嗒咔嗒把亮黄与宝蓝凸粒积木飞速扣紧叠高",
        faceEn: "determined grin locked on the rising top stud row",
        faceZh: "专注露齿笑紧盯不断升高的顶排凸粒",
        cameraEn: "Side-angle macro tilt-up following the rising brick tower",
        cameraZh: "侧面微距随积木塔升高向上摇镜",
        hailuoTag: "[Tilt up]",
        sfx: "连续清脆ABS咔嗒咬合音 (Click-Click!)",
        caption: "咔嗒！严丝合缝！"
      },
      {
        role: "Escalation 2 / 情绪升级",
        actionEn: "freezes with both C-claws outstretched as the four-story colorful brick tower wobbles sideways by 10 degrees",
        actionZh: "四层彩色积木塔突然向一侧微晃10度，建筑师急停伸出双C型爪屏息稳住",
        faceEn: "wide shocked O_O eyes with worried brows tracking the swaying top brick",
        faceZh: "震惊圆圈眼(O_O)配八字眉紧盯晃动塔顶",
        cameraEn: "Static macro tension shot with subtle wobble shake",
        cameraZh: "固定微距紧张机位伴随轻微晃动",
        hailuoTag: "[Shake, Static shot]",
        sfx: "紧张积木嘎吱摇晃声",
        caption: "稳住！千万别倒！"
      },
      {
        role: "Payoff & Loop / 反转收尾",
        actionEn: "hops joyfully on the green studs raising a red brick victory flag in its right C-claw as the tower settles rock-solid",
        actionZh: "高塔稳稳卡死定住，建筑师在绿色凸粒上欢呼起跳、右C型爪高举红色积木胜利旗",
        faceEn: "triumphant Big Grin (:D) facing the viewer",
        faceZh: "凯旋露齿大笑(:D)面向镜头",
        cameraEn: "Macro pullback framing the completed colorful tower and builder",
        cameraZh: "微距拉远收入完工彩色积木塔与欢呼大师",
        hailuoTag: "[Pull out]",
        sfx: "胜利叮咚和弦 + 旗杆咔嗒声",
        caption: "大师级拼搭大功告成！"
      }
    ]
  },
  "castle-dragon-duel": {
    titleZh: "城堡骑士熔岩桥战积木龙",
    titleEn: "Castle Knight vs. Brick Dragon Duel",
    defaultRig: "classic-minifig",
    defaultMaterial: "trans-neon-brick",
    subjectEn: "a metallic-slate Castle Knight minifigure with red-plumed visored helmet, red-and-gold shield crest on a trapezoidal armor torso, curved arms with yellow C-shaped claw hands holding a silver brick broadsword, facing a green brick-built dragon",
    subjectZh: "金属灰城堡骑士人仔（鲜红羽饰面甲头盔、红金盾纹梯形铠甲躯干、右黄C型爪竖握银色积木阔剑），对峙绿色高光积木拼搭巨龙",
    shots: [
      {
        role: "Hook / 黄金前3秒",
        actionEn: "plants both hinged gray legs firmly onto studded stone bridge bricks as a brick-built green dragon swoops over glowing trans-orange lava studs",
        actionZh: "骑士双脚稳稳扣在凸粒石桥上，绿色积木巨龙扇动红色积木翼板掠过发光透明橙熔岩颗粒",
        faceEn: "shocked wide eyes under the open helmet visor tracking the brick dragon",
        faceZh: "面甲下震惊双眼紧盯俯冲的积木巨龙",
        cameraEn: "Heroic low-angle macro two-shot across the studded stone bridge",
        cameraZh: "横跨凸粒石桥的低角度微距英雄双主体构图",
        hailuoTag: "[Push in]",
        sfx: "积木翼板拍打声 + 熔岩低鸣",
        caption: "前方高能：积木巨龙现身！"
      },
      {
        role: "Escalation 1 / 动作推进",
        actionEn: "pivots its rigid curved right arm downward at the shoulder hinge to swing the clipped silver brick broadsword cleanly forward",
        actionZh: "右弯曲臂沿肩轴干脆下挥，带动C型爪卡扣的银色积木阔剑向前劈出",
        faceEn: "fierce angry V-brows (>_<) locked onto the dragon snout",
        faceZh: "愤怒V字眉(>_<)死锁巨龙积木吻部",
        cameraEn: "Dynamic macro close-up tracking the broadsword arc",
        cameraZh: "微距近景紧跟银色积木阔剑挥砍弧线",
        hailuoTag: "[Shake]",
        sfx: "清脆金属质感塑料交锋声",
        caption: "接我一记积木骑士斩！"
      },
      {
        role: "Escalation 2 / 情绪升级",
        actionEn: "tilts rigidly backward 15 degrees on the bridge studs as translucent orange brick flame cones pop out from the dragon's hinged jaw",
        actionZh: "积木巨龙张开铰链下颚喷出透明橙色积木火焰锥颗粒，骑士在石桥凸粒上刚性后仰15度闪避",
        faceEn: "determined fierce eyes tracking the glowing orange flame studs",
        faceZh: "坚毅怒目追踪发光透明橙火焰颗粒",
        cameraEn: "Dramatic side-profile macro shot highlighting trans-orange brick FX",
        cameraZh: "侧面微距特写凸显透明橙积木火焰特效",
        hailuoTag: "[Pan left]",
        sfx: "火焰颗粒呼啸声 + 塑料脚步",
        caption: "好烫！透明橙火粒暴击！"
      },
      {
        role: "Payoff & Loop / 反转收尾",
        actionEn: "raises the silver brick broadsword straight overhead in its right C-claw as the brick dragon flaps briskly out of frame",
        actionZh: "积木巨龙扇动红砖翼板飞速退场，骑士右C型爪将银色积木阔剑高举过头顶凯旋",
        faceEn: "triumphant Big Grin (:D) inside the knight helmet",
        faceZh: "骑士头盔内露出胜利露齿大笑(:D)",
        cameraEn: "Heroic macro pull-out framing the castle gate and victorious knight",
        cameraZh: "英雄微距拉远框入积木城门与凯旋骑士",
        hailuoTag: "[Pull out]",
        sfx: "中世纪胜利号角 + 积木欢呼",
        caption: "石桥守卫成功，凯旋！"
      }
    ]
  }
};

function buildActingPrefix(shot = {}, lang = "en") {
  const parts = [];
  if (lang === "zh") {
    if (shot.beatIntentZh || shot.beatIntent) parts.push(`镜头动机：${shot.beatIntentZh || shot.beatIntent}`);
    if (shot.performance?.gazeTarget) parts.push(`视线焦点：瞳孔明确追踪「${shot.performance.gazeTarget}」${shot.performance.eyebrows ? `（眉形：${shot.performance.eyebrows}）` : ""}`);
    if (shot.interaction?.propId) parts.push(`C型爪交互：用${shot.interaction.hand || "right"}侧C型爪朝向镜头执行「${shot.interaction.intent || "clip"}」接触「${shot.interaction.propId}」`);
    if (shot.actingAnchor && ACTING_ANCHORS[shot.actingAnchor]) parts.push(ACTING_ANCHORS[shot.actingAnchor].zh);
  } else {
    if (shot.beatIntent) parts.push(`Beat intent: ${shot.beatIntent}.`);
    if (shot.performance?.gazeTarget) {
      const browTxt = shot.performance.eyebrows ? `, ${shot.performance.eyebrows} eyebrows` : "";
      parts.push(`Attention & gaze: pupils tracking "${shot.performance.gazeTarget}"${browTxt}.`);
    }
    if (shot.interaction?.propId) {
      parts.push(`C-claw prop interaction: ${shot.interaction.hand || "right"} C-shaped claw hand executes "${shot.interaction.intent || "clip"}" on "${shot.interaction.propId}" (${shot.interaction.visibility || "camera-facing"}).`);
    }
    if (shot.actingAnchor && ACTING_ANCHORS[shot.actingAnchor]) {
      parts.push(ACTING_ANCHORS[shot.actingAnchor].en + ".");
    }
  }
  return parts.join(" ");
}

function formatTimeWindow(start, end, exact = false) {
  return exact ? `${start.toFixed(2)}s–${end.toFixed(2)}s` : `${start.toFixed(1)}s–${end.toFixed(1)}s`;
}

function expandShotsForDuration(baseShots, targetDuration) {
  if (targetDuration <= 20) return baseShots.slice(0, 4);
  const expanded = [...baseShots];
  const extras = [
    { role: "Mid-Beat A / 停顿反差", actionEn: "freezes on the studded baseplate for a snappy 12fps double-take before pivoting its cylindrical head 45 degrees", actionZh: "在凸粒底板上干脆定格半拍，仅转动圆柱头45度做喜剧双回头", faceEn: "flat 2D pad-printed raised-brow surprise", faceZh: "纯平2D移印挑眉惊讶表情", cameraEn: "Tight macro close-up snap", cameraZh: "紧凑微距特写快切", hailuoTag: "[Static shot]", sfx: "塑料转轴轻响", caption: "等等，好像哪里不对？" },
    { role: "Mid-Beat B / 细节特写", actionEn: "tilts its right yellow C-claw toward the macro lens to inspect the clipped 3.18mm brick prop", actionZh: "抬起右侧黄色C型爪朝向微距镜头端详卡扣道具", faceEn: "flat 2D pad-printed focused squint tracking the prop", faceZh: "专注眯眼瞳孔紧盯道具", cameraEn: "Macro tabletop detail shot", cameraZh: "微缩桌面细节特写", hailuoTag: "[Push in]", sfx: "清脆积木咔嗒声", caption: "确认道具严丝合缝" },
    { role: "Mid-Beat C / 节奏蓄力", actionEn: "leans its trapezoidal torso 10 degrees forward on the baseplate studs preparing for the climax move", actionZh: "梯形躯干在凸粒底板上前倾10度蓄力准备高潮动作", faceEn: "flat 2D pad-printed determined grin with furrowed brows", faceZh: "压眉自信露齿笑", cameraEn: "Low-angle macro push-in", cameraZh: "低角度微距推进", hailuoTag: "[Push in]", sfx: "蓄力鼓点", caption: "准备放大招了！" },
    { role: "Mid-Beat D / 终局回响", actionEn: "bounces cleanly once on its hinged dual legs and settles into the final comedic tabletop beat", actionZh: "铰链双腿干脆弹跳落地，定格收尾喜剧节奏", faceEn: "flat 2D pad-printed classic smile facing camera", faceZh: "面向镜头回归经典微笑", cameraEn: "Tabletop isometric lock-off", cameraZh: "桌面等距固定机位", hailuoTag: "[Pull out]", sfx: "清脆塑料落地声", caption: "积木喜剧完美收场" }
  ];
  while (expanded.length < 8) {
    expanded.push(extras[(expanded.length - 4) % extras.length]);
  }
  return expanded.slice(0, 8);
}

export function compileStoryboard(rawOpts = {}) {
  const engine = ENGINE_PROFILES[rawOpts.engine] ? rawOpts.engine : "local3d";
  const engineProfile = ENGINE_PROFILES[engine];
  const isSpecFile = Boolean(rawOpts.spec || rawOpts.specObject);
  const specData = rawOpts.specObject
    ? rawOpts.specObject
    : rawOpts.spec
    ? JSON.parse(fs.readFileSync(path.resolve(rawOpts.spec), "utf8").replace(/^\uFEFF/, ""))
    : null;

  let titleEn;
  let titleZh;
  let duration;
  let rawShots;
  let subjectEn;
  let subjectZh;
  let cast = [];
  let rig = rawOpts.rig || "classic-minifig";

  if (specData) {
    titleEn = specData.titleEn || "Custom LEGO-Style Brickfilm";
    titleZh = specData.titleZh || "自定义乐高风定格积木短片";
    duration = Number(specData.durationSeconds) || 15;
    rig = specData.rig || rig;
    rawShots = Array.isArray(specData.shots) && specData.shots.length > 0 ? specData.shots : TEMPLATES["monday-brick-alarm"].shots;
    cast = (Array.isArray(specData.cast) ? specData.cast : []).map((c) => {
      const arch = c.visualDNA?.archetype || c.archetype || (c.theme3d === "smiley" ? "classic-smiley" : c.theme3d === "spaceman" ? "retro-spaceman" : "classic-builder");
      return { id: c.id || "hero", name: c.name || "Minifig", archetype: arch, rig: c.visualDNA?.rig || c.rig || rig };
    });
    const builtCast = cast.length > 0 ? cast.map((c) => buildMinifigSpec({ archetype: c.archetype, name: c.name, rig: c.rig })) : [buildMinifigSpec({ archetype: "classic-builder" })];
    subjectEn = builtCast.map((b) => `${b.name} (${b.locks.outfitEn})`).join("; ");
    subjectZh = builtCast.map((b) => `${b.name}（${b.locks.outfitZh}）`).join("；");
  } else {
    const tplKey = TEMPLATES[rawOpts.template] ? rawOpts.template : "monday-brick-alarm";
    const tpl = TEMPLATES[tplKey];
    titleEn = tpl.titleEn;
    titleZh = tpl.titleZh;
    duration = Number(rawOpts.duration) || 15;
    rig = rawOpts.rig || tpl.defaultRig;
    rawShots = expandShotsForDuration(tpl.shots, duration);
    subjectEn = tpl.subjectEn;
    subjectZh = tpl.subjectZh;
  }

  const totalSpecSec = rawShots.reduce((acc, s) => acc + (Number(s.durationSec) || 0), 0);
  const perShotFallback = duration / rawShots.length;
  let cursor = 0;

  const geoGuardEn =
    "Canonical LEGO-style brickfilm geometry: cylindrical glossy ABS head with unbranded hollow top stud or clip-on headgear, flat 2D pad-printed face decal (no 3D nose), tapered trapezoidal torso, angled curved arms with glossy C-shaped claw hands (zero human fingers, zero Roblox flat box hands), T-hip divider with hinged dual legs, standing on raised circular studded baseplates, 12fps stop-motion animated on twos, 50mm macro tilt-shift lighting, zero official LEGO brand logos.";
  const geoGuardZh =
    "纯正乐高定格动画几何锁定：高光ABS圆柱头配无刻字中空顶凸粒或注塑头饰、纯平2D移印五官（无3D鼻子）、上窄下宽梯形躯干、弯曲手臂配高光C型夹爪手（严禁人类五指、严禁Roblox平头方柱手）、T型髋部与铰链双腿、脚踩立体圆形凸粒底板、12fps拍二定格节奏、50mm微距移轴布光、严禁官方品牌刻字。";

  const shots = rawShots.map((sh, idx) => {
    const dur = totalSpecSec > 0 && sh.durationSec ? Number(sh.durationSec) : perShotFallback;
    const start = cursor;
    const end = cursor + dur;
    cursor = end;

    const actingEn = buildActingPrefix(sh, "en");
    const actingZh = buildActingPrefix(sh, "zh");
    const hailuoPrefix = engine === "hailuo" && sh.hailuoTag ? `${sh.hailuoTag} ` : "";
    const engineHintZh =
      engine === "kling"
        ? "【可灵I2V 5s裁剪·12fps定格节奏】"
        : engine === "seedance"
        ? "【即梦首尾帧I2V·12fps积木定格】"
        : engine === "hailuo"
        ? `【海螺导演I2V ${sh.hailuoTag || "[Static shot]"}】`
        : engine === "wan"
        ? "【通义万相2.6 I2V·12fps定格】"
        : engine === "sora"
        ? "【Sora定格积木物理I2V】"
        : engine === "runway"
        ? "【Runway Gen-4 I2V】"
        : "【本地3D乐高定格渲染 render_preview.mjs】";

    const i2vPromptEn = [
      `${hailuoPrefix}${actingEn}`.trim(),
      `Cast: ${subjectEn}.`,
      `Single action: ${sh.actionEn} while maintaining ${sh.faceEn}.`,
      `Camera: ${sh.cameraEn}.`,
      geoGuardEn
    ]
      .filter(Boolean)
      .join(" ");

    const i2vPromptZh = [
      engineHintZh,
      actingZh,
      `角色：${subjectZh}。`,
      `单镜动作：${sh.actionZh}；面部保持${sh.faceZh}。`,
      `镜头：${sh.cameraZh}。`,
      geoGuardZh
    ]
      .filter(Boolean)
      .join(" ");

    return {
      index: idx + 1,
      role: sh.role || `Shot ${idx + 1}`,
      durationSec: Number(dur.toFixed(2)),
      timeWindow: formatTimeWindow(start, end, false),
      exactTimeWindow: formatTimeWindow(start, end, true),
      actionEn: sh.actionEn,
      actionZh: sh.actionZh,
      faceEn: sh.faceEn,
      faceZh: sh.faceZh,
      cameraEn: sh.cameraEn,
      cameraZh: sh.cameraZh,
      chatEn: sh.chatEn || "",
      sfx: sh.sfx || "清脆ABS积木咔嗒声",
      caption: sh.caption || "",
      beatIntent: sh.beatIntent || "",
      audienceRead: sh.audienceRead || "",
      performance: sh.performance || null,
      interaction: sh.interaction || null,
      i2vPromptEn,
      i2vPromptZh,
      negativePromptEn: NEGATIVE_PROMPT_EN,
      negativePromptZh: NEGATIVE_PROMPT_ZH
    };
  });

  return {
    titleEn,
    titleZh,
    engine,
    engineLabel: engineProfile.label,
    rig,
    aspect: "9:16",
    durationSeconds: duration,
    shotCount: shots.length,
    cast,
    shots
  };
}

export function formatStoryboardMarkdown(plan, lang = "en") {
  const code = String(lang || "en").toLowerCase();
  const isZh = code === "zh" || code === "zh-tw";
  const isBi = code === "zh-en";
  const lines = [
    `<!-- lang: ${code} -->`,
    `# ${isBi ? `${plan.titleEn} / ${plan.titleZh}` : isZh ? plan.titleZh : plan.titleEn}`,
    "",
    `- **Engine**: \`${plan.engine}\` (${plan.engineLabel})`,
    `- **Aspect / Duration**: \`${plan.aspect}\` · \`${plan.durationSeconds}s\` (\`${plan.shotCount}\` single-action brickfilm beats)`,
    `- **Cadence**: \`12 fps stop-motion (animated on twos)\``,
    ""
  ];
  for (const s of plan.shots) {
    lines.push(
      `## Shot ${String(s.index).padStart(2, "0")} · ${s.role} (\`${s.timeWindow}\`)`,
      "",
      `- **Action**: ${isZh ? s.actionZh : s.actionEn}`,
      `- **Pad-Printed Face**: ${isZh ? s.faceZh : s.faceEn}`,
      `- **Camera**: ${isZh ? s.cameraZh : s.cameraEn}`,
      s.chatEn ? `- **Comic Bubble**: \`${s.chatEn}\`` : null,
      `- **SFX / Caption**: ${s.sfx}${s.caption ? ` · ${s.caption}` : ""}`,
      "",
      "```text",
      isZh ? s.i2vPromptZh : s.i2vPromptEn,
      "```",
      ""
    );
  }
  return lines.filter((l) => l !== null).join("\n");
}

function parseArgs(argv) {
  const opts = { template: "monday-brick-alarm", spec: "", duration: 15, engine: "local3d", rig: "", lang: "en", out: "", json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--template" && argv[i + 1]) opts.template = argv[++i];
    else if (arg === "--spec" && argv[i + 1]) opts.spec = argv[++i];
    else if (arg === "--duration" && argv[i + 1]) opts.duration = Number(argv[++i]) || 15;
    else if (arg === "--engine" && argv[i + 1]) opts.engine = argv[++i].toLowerCase();
    else if (arg === "--rig" && argv[i + 1]) opts.rig = argv[++i].toLowerCase();
    else if (arg === "--lang" && argv[i + 1]) opts.lang = argv[++i].toLowerCase();
    else if (arg === "--out" && argv[i + 1]) opts.out = argv[++i];
  }
  return opts;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`Usage: node scripts/shot_compiler.mjs [--template <id> | --spec <episode.json>] [--engine local3d|kling|seedance|hailuo|wan|sora|runway] [--duration 15|30] [--lang en|zh|zh-en] [--json] [--out <file>]`);
    process.exit(0);
  }
  const plan = compileStoryboard(opts);
  const output = opts.json ? JSON.stringify(plan, null, 2) : formatStoryboardMarkdown(plan, opts.lang);
  if (opts.out) {
    fs.mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true });
    fs.writeFileSync(path.resolve(opts.out), output, "utf8");
  } else {
    console.log(output);
  }
}
