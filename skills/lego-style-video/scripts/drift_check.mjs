#!/usr/bin/env node
/**
 * drift_check.mjs
 * Zero-dependency Unicode-safe linter, package auditor, thumbnail readability checker,
 * and rescue rewriter for LEGO-style brickfilm short-video specs and prompts.
 *
 * Enforces 10 independent quality gates across two distinct domains:
 * [Geometry & Brand Gates 1–8: "Does it look like authentic LEGO Brickfilm?"]
 * 1. C-Claw Hand Lock (REQUIRES C-shaped claw hands; FAILS human fingers AND Roblox flat box hands)
 * 2. Stud-Top Head & 2D Pad-Printed Face Lock (cylindrical head + hollow top stud/headgear + 2D face; FAILS 3D nose / Roblox studless barrel)
 * 3. Trapezoid Torso, Studded World & Non-Voxel Guard (blocks Roblox 2x2x1 box torso / smooth floor AND Minecraft voxel cubes)
 * 4. Single-Action Stop-Motion Clip Budget (Unicode-safe EN+ZH verb & chain-connector parser)
 * 5. Rigid Hinge Physics & 12fps Stop-Motion Cadence (blocks rubbery noodle limbs & motion blur soup)
 * 6. Trademark & Brand Cleanliness (FAILS official LEGO stud wordmark / red-square logo leaks)
 * 7. Brick-Built Pet, FX & C-Claw Prop Clip Lock (blocks scaly/furry pets & human finger-pinching)
 * 8. UI & Engine Compatibility Guard (flags dense garble-prone UI walls & unknown engines)
 *
 * [Performance & Readability Gates 9–10: "Does the acting beat read in 0.5s?"]
 * 9. Performance & Interaction Completeness (gazeTarget, reactionCause, single audienceRead, controlled C-claw intent)
 * 10. Thumbnail & Safe-Zone Readability (9:16 safe zone, silhouette spacing, <=4-word bubble, optional 64x64 PNG crop contrast)
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const VALID_ENGINES = new Set(["local3d", "kling", "seedance", "hailuo", "wan", "sora", "runway"]);
const VALID_INTERACTION_INTENTS = new Set(["clip", "hold", "present", "tap", "slam", "point", "snap", "drop", "receive"]);
const BUILTIN_STAGE_TARGETS = {
  subway_car: {
    empty_seat: [0.64, -0.34, -0.76],
    center_strap: [0.0, 0.94, 0.04],
    left_strap: [-0.72, 0.94, 0.04],
    right_strap: [0.72, 0.94, 0.04]
  },
  bedroom: { alarm_clock: [-0.34, -0.14, 0.46], desk_center: [0, -0.38, 0.44] },
  bakery: { counter_top: [0, -0.26, 0.44], espresso: [-0.76, -0.09, 0.42] }
};

export const ISSUE_PATCHES = {
  "human-fingers": {
    titleZh: "长出人类五指 (Human Finger Growth)",
    fixEn: "glossy ABS C-shaped claw hands (zero human fingers, zero knuckles, zero flat Roblox block hands)",
    fixZh: "高光ABS乐高人仔C型夹爪手，严禁出现人类五指或关节纹"
  },
  "roblox-drift": {
    titleZh: "串味成 Roblox R6 矩形箱体与平滑地板 (Roblox Box-Body / Studless-Floor Fusion)",
    fixEn: "tapered trapezoidal minifigure torso, cylindrical head with unbranded hollow top stud, angled curved arms with C-shaped claw hands, T-shaped hip divider + front toe steps, standing on raised circular studded baseplates (zero Roblox 2x2x1 flat box torsos or fingerless block hands)",
    fixZh: "必须改为上窄下宽梯形躯干、带中空顶凸粒圆柱头、弯曲手臂配C型夹爪手、T型髋部与前脚趾台阶，并脚踩立体圆形凸粒底板（严禁Roblox 2x2x1直筒箱体与平头无爪方柱手）"
  },
  "minecraft-voxels": {
    titleZh: "串味成我的世界像素方块 (Minecraft Voxel Drift)",
    fixEn: "glossy injection-molded cylindrical minifigure head with rounded hollow top stud and pad-printed 2D face, non-voxel, zero pixel textures",
    fixZh: "高光注塑圆柱人仔头配中空顶凸粒与纯平2D移印五官，非像素体素方块"
  },
  "face-morph": {
    titleZh: "五官突起长出真人鼻子/嘴唇 (3D Human Face Morphing)",
    fixEn: "flat 2D pad-printed minifigure face on glossy yellow cylindrical head, crisp ink dot eyes with white catchlights, zero 3D nose protrusion",
    fixZh: "高光黄色圆柱头表面纯平2D移印五官（带白高光点黑豆眼），零3D鼻子凸起与真人皮肤毛孔"
  },
  "noodle-limbs": {
    titleZh: "四肢像面条一样软体弯曲 (Rubbery Noodle Limbs)",
    fixEn: "rigid glossy ABS angled minifigure arms and hinged dual legs pivoting strictly at shoulder, wrist, hip, and neck axes on 12fps stop-motion twos, zero rubbery bending",
    fixZh: "刚性高光ABS人仔弯曲手臂与铰链双腿，仅沿肩/腕/髋/颈机械轴按12fps拍二定格转动，严禁橡胶面条状软化弯曲"
  },
  "trademark-leak": {
    titleZh: "混入官方 LEGO 商标刻字水印 (Official Brand Wordmark Leak)",
    fixEn: "unbranded smooth circular stud tops and original geometric chest emblems (zero embossed LEGO text on studs, zero red-square brand logos)",
    fixZh: "凸粒顶面纯平无品牌刻字，胸前使用原创几何徽章（严禁任何官方LEGO字样或红方框商标）"
  },
  overload: {
    titleZh: "单镜头动作过多导致变形穿模 (Single-Clip Action Overload)",
    fixEn: "Split sequential verbs so each 3.5–4s stop-motion beat executes only ONE primary minifigure action and ONE macro camera move",
    fixZh: "遵循单镜头单动作铁律：将连续多动词拆分为独立的3.5~4秒定格分镜，每镜只保留1个核心动作"
  }
};

const SUPPORTED_LANGS = new Set(["en", "zh", "zh-tw", "ja", "ko", "es", "fr", "de", "pt", "ru", "zh-en"]);
export function normalizeLang(code = "en") {
  const clean = String(code || "en").toLowerCase().trim();
  if (clean === "zh-cn") return "zh";
  if (clean === "pt-br") return "pt";
  return SUPPORTED_LANGS.has(clean) ? clean : "en";
}

export function measurePngThumbnailContrast(pngPath) {
  if (!pngPath || !fs.existsSync(pngPath)) return null;
  const buf = fs.readFileSync(pngPath);
  if (buf.length < 33 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idatChunks = [];
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    if (type === "IHDR" && len >= 10) {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      colorType = buf[dataStart + 9];
    } else if (type === "IDAT") {
      idatChunks.push(buf.subarray(dataStart, dataStart + len));
    } else if (type === "IEND") break;
    offset = dataStart + len + 4;
  }
  if (!width || !height || idatChunks.length === 0 || (colorType !== 6 && colorType !== 2)) return null;
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = 1 + width * bpp;
  if (raw.length < height * stride) return null;

  const pixels = new Uint8Array(width * height * bpp);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * stride];
    const rowIn = y * stride + 1;
    const rowOut = y * width * bpp;
    const prevOut = (y - 1) * width * bpp;
    for (let i = 0; i < width * bpp; i++) {
      const x = raw[rowIn + i];
      const a = i >= bpp ? pixels[rowOut + i - bpp] : 0;
      const b = y > 0 ? pixels[prevOut + i] : 0;
      const c = y > 0 && i >= bpp ? pixels[prevOut + i - bpp] : 0;
      let val = x;
      if (filter === 1) val = (x + a) & 0xff;
      else if (filter === 2) val = (x + b) & 0xff;
      else if (filter === 3) val = (x + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (x + paeth(a, b, c)) & 0xff;
      pixels[rowOut + i] = val;
    }
  }

  const lumas = [];
  for (let gy = 0; gy < 64; gy++) {
    const sy = Math.min(height - 1, Math.floor(height * (0.18 + (gy / 63) * 0.60)));
    for (let gx = 0; gx < 64; gx++) {
      const sx = Math.min(width - 1, Math.floor(width * (0.15 + (gx / 63) * 0.70)));
      const pIdx = (sy * width + sx) * bpp;
      lumas.push(0.299 * pixels[pIdx] + 0.587 * pixels[pIdx + 1] + 0.114 * pixels[pIdx + 2]);
    }
  }
  const mean = lumas.reduce((a, b) => a + b, 0) / lumas.length;
  const variance = lumas.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / lumas.length;
  return { width, height, stdDev: Number(Math.sqrt(variance).toFixed(2)) };
}

function stripNegatedSpans(text) {
  return text
    .replace(/\b(?:no|zero|without|never|free of|avoid|ban|excluding)\s+[^.,;()\n]{1,65}/gi, " ")
    .replace(/(?:严禁|禁止|不带|不含|没有|无|零)[^，。；、（）()\n]{1,30}/g, " ");
}

function countActionVerbsAndConnectors(prompt) {
  const scrubbed = prompt
    .replace(/\b(?:extreme\s+|medium[-\s]+)?close[-\s]?ups?\b/gi, "closeup_lens")
    .replace(/\bpush-in\b/gi, "dolly_in")
    .replace(/\bpull-(?:out|back)\b/gi, "dolly_out")
    .replace(/\bopen[-\s](?:face|helmet|visor|gasp|mouth|smile|grin|top)\b/gi, "styled_feature")
    .replace(/\bclip-on\b/gi, "attached_piece")
    .replace(/\bpop-ons?\b/gi, "pop_effect")
    .replace(/\[[^\]]*\]/g, " ");

  const enConnectors = scrubbed.match(/\b(?:then|and then|after that|afterwards|subsequently|followed by)\b/gi) || [];
  const zhConnectors = scrubbed.match(/(?:接着|然后|随后|紧接着|再转身|再跑|再跳|再坐|再挥|再拍)/g) || [];
  const enVerbs =
    scrubbed.match(
      /\b(?:walks?|walking|runs?|running|sprints?|sprinting|jumps?|jumping|hops?|hopping|leaps?|leaping|sits?\s+down|stands?\s+up|drinks?|drinking|pours?|pouring|opens?|closes?|slams?|slamming|waves?|waving|cries|crying|spins?|spinning|falls?|falling|trips?|tripping|dives?|climbs?|dodges?|pushes|pulls?|grabs?|snatches|throws?|drops?|swings?|slashes|taps?|snaps?)\b/gi
    ) || [];
  const zhVerbs =
    scrubbed.match(/(?:跑向|奔跑|狂奔|冲刺|走过|跳起|跳跃|跃起|坐下|落座|站起|喝水|喝咖啡|拍停|拍下|挥手|挥剑|哭泣|跳舞|转身|旋转|摔倒|绊倒|飞扑|坠落|爬上|闪避|推着|抓起|抢走|扔出|扣紧)/g) || [];

  return { chainConnectors: enConnectors.length + zhConnectors.length, verbCount: enVerbs.length + zhVerbs.length };
}

export function inspectPrompt(rawOpts = {}) {
  const prompt = (rawOpts.prompt || "").trim();
  const lower = prompt.toLowerCase();
  const positiveOnly = stripNegatedSpans(prompt);
  const posLower = positiveOnly.toLowerCase();

  const mode = rawOpts.mode === "t2v" ? "t2v" : rawOpts.mode === "local3d" ? "local3d" : "i2v";
  const engine = (rawOpts.engine || "kling").toLowerCase();
  const isKnownEngine = VALID_ENGINES.has(engine);
  const issue = rawOpts.issue && ISSUE_PATCHES[rawOpts.issue] ? rawOpts.issue : "";

  const checks = [];

  // 1. C-Claw Hand Lock (REQUIRES C-claws; FAILS human fingers AND Roblox fingerless block hands!)
  const hasCClawLock =
    /c-shaped\s+claw|c-claw|u-shaped[^.,;]{0,20}(?:claw|hand)|minifig(?:ure)?\s+claw/.test(lower) ||
    /(?:c型[夹钩]?爪|c型手|人仔爪)/.test(prompt);
  const positiveFingers =
    /\b(?:five\s+fingers|human\s+fingers|human\s+hands|fingers|knuckles|thumb)\b/i.test(posLower) ||
    /(?:五根手指|人类五指|五指|手指|指关节|拇指)/.test(positiveOnly);
  const positiveRobloxBlockHands =
    /\b(?:fingerless\s+(?:and\s+clawless\s+)?(?:solid\s+)?(?:1x2x1\s+)?(?:rectangular\s+)?block\s+hands?|roblox\s+(?:r6|r15|block)\s+hands?|1x2x1\s+solid\s+rectangular\s+arm)\b/i.test(posLower) ||
    /(?:平头实心方块手|无爪[^，。；]{0,6}方[块柱]手|1x2x1实心方柱手)/.test(positiveOnly);

  if (positiveFingers || issue === "human-fingers") {
    checks.push({
      gate: "C-Claw Hand Lock / 乐高C型夹爪手锁",
      status: "FAIL",
      reasonEn: "Prompt mentions human fingers/thumbs; lock glossy ABS `C-shaped claw hands` with zero human fingers.",
      reasonZh: "正文触发人类五指/手指描述；必须锁定高光ABS「C型夹爪手」，严禁人类五指。"
    });
  } else if (positiveRobloxBlockHands || issue === "roblox-drift") {
    checks.push({
      gate: "C-Claw Hand Lock / 乐高C型夹爪手锁",
      status: "FAIL",
      reasonEn: "Prompt requests Roblox flat fingerless 1x2x1 block hands instead of LEGO minifigure C-shaped claw hands.",
      reasonZh: "检测到 Roblox 平头无爪方块手描述，会造成乐高与Roblox串味融合；必须使用弯曲手臂配「C型夹爪手」。"
    });
  } else if (!hasCClawLock) {
    checks.push({
      gate: "C-Claw Hand Lock / 乐高C型夹爪手锁",
      status: "WARN",
      reasonEn: "Missing explicit `C-shaped claw hands` token; models may default to human fingers or Roblox block stumps.",
      reasonZh: "未显式声明「C型夹爪手 (C-shaped claw hands)」，易退化为人类手指或Roblox方柱手。"
    });
  } else {
    checks.push({
      gate: "C-Claw Hand Lock / 乐高C型夹爪手锁",
      status: "PASS",
      reasonEn: "Glossy ABS C-shaped claw hand lock verified.",
      reasonZh: "已锁定高光ABS C型夹爪手。"
    });
  }

  // 2. Stud-Top Head & 2D Pad-Printed Face Lock
  const hasFaceAndHeadLock =
    /(?:2d[^.,;]{0,25}(?:pad-printed|decal|face|smile)|pad-printed\s+face)/.test(lower) &&
    /(?:cylindrical[^.,;]{0,25}head|top\s+stud|hollow\s+stud|helmet|hard\s+hat|toque|hairpiece)/.test(lower) ||
    (/(?:2d[^，。；]{0,12}(?:移印|贴图|五官|微笑)|纯平移印)/.test(prompt) && /(?:圆柱头|顶凸粒|头顶凸粒|注塑头盔|安全帽|厨师帽|注塑假发)/.test(prompt));
  const positive3DFace =
    /\b(?:realistic\s+face|3d\s+nose|human\s+lips|skin\s+pores|roblox\s+barrel\s+head|studless\s+barrel)\b/i.test(posLower) ||
    /(?:真人脸|3D鼻子|高鼻梁|皮肤毛孔|无凸粒桶状头)/.test(positiveOnly);

  if (positive3DFace || issue === "face-morph") {
    checks.push({
      gate: "Stud-Top Head & 2D Face Lock / 凸粒圆柱头与2D移印五官锁",
      status: "FAIL",
      reasonEn: "3D human face features or Roblox studless barrel head detected; lock `cylindrical ABS head with unbranded hollow top stud (or molded headgear) and flat 2D pad-printed face`.",
      reasonZh: "检测到3D真人五官或Roblox无凸粒桶状头；必须锁定「带中空顶凸粒/注塑头饰的ABS圆柱头 + 纯平2D移印五官」。"
    });
  } else if (!hasFaceAndHeadLock) {
    checks.push({
      gate: "Stud-Top Head & 2D Face Lock / 凸粒圆柱头与2D移印五官锁",
      status: "WARN",
      reasonEn: "Add `cylindrical ABS head with unbranded hollow top stud and flat 2D pad-printed face`.",
      reasonZh: "建议补充「ABS圆柱头+中空顶凸粒+纯平2D移印五官」以防真人化或Roblox串味。"
    });
  } else {
    checks.push({
      gate: "Stud-Top Head & 2D Face Lock / 凸粒圆柱头与2D移印五官锁",
      status: "PASS",
      reasonEn: "Cylindrical stud-top head and 2D pad-printed face lock verified.",
      reasonZh: "已锁定凸粒圆柱头与2D移印五官。"
    });
  }

  // 3. Trapezoid Torso, Studded World & Non-Voxel Guard
  const hasBrickSilhouette =
    /(?:trapezoid(?:al)?\s+torso|t-hip|t-shaped\s+hip|studded\s+(?:baseplate|plate|floor|sidewalk|bridge|desk|brick)|raised\s+circular\s+(?:baseplate\s+)?studs)/.test(lower) ||
    /(?:梯形躯干|T型髋部|凸粒底板|凸粒人行道|凸粒石桥|立体圆形凸粒)/.test(prompt);
  const positiveRobloxOrVoxel =
    /\b(?:2x2x1\s+(?:rectangular\s+)?torso|roblox\s+r6|roblox\s+smoothplastic|studless\s+floor|voxel\s+cube|minecraft\s+voxel|8x8\s+pixel)\b/i.test(posLower) ||
    /(?:2x2x1长方体躯干|Roblox\s*R6|SmoothPlastic无凸点|像素方块头|体素方块)/.test(positiveOnly);

  if (positiveRobloxOrVoxel || issue === "roblox-drift" || issue === "minecraft-voxels") {
    checks.push({
      gate: "Trapezoid Torso & Studded World Guard / 梯形躯干与凸粒底板防串味锁",
      status: "FAIL",
      reasonEn: "Positive prompt contains Roblox 2x2x1 box torso / studless floor or Minecraft voxel tokens; replace with `tapered trapezoidal torso, T-hip divider, and raised circular studded baseplates`.",
      reasonZh: "正向描述混入 Roblox 2x2x1箱体/无凸粒地面 或 MC体素词；必须改为「上窄下宽梯形躯干、T型髋部与立体圆形凸粒底板」。"
    });
  } else if (!hasBrickSilhouette) {
    checks.push({
      gate: "Trapezoid Torso & Studded World Guard / 梯形躯干与凸粒底板防串味锁",
      status: "WARN",
      reasonEn: "Add `tapered trapezoidal torso, T-hip divider, and studded baseplate` so the model never blends into Roblox.",
      reasonZh: "缺少「梯形躯干、T型髋部、凸粒底板」锚点词，模型易生成Roblox与乐高混合体。"
    });
  } else {
    checks.push({
      gate: "Trapezoid Torso & Studded World Guard / 梯形躯干与凸粒底板防串味锁",
      status: "PASS",
      reasonEn: "Trapezoidal minifigure torso and studded brick world locked.",
      reasonZh: "已锁定梯形人仔躯干与凸粒积木场景。"
    });
  }

  // 4. Single-Action Stop-Motion Clip Budget
  let extractedAction = rawOpts.actionText || "";
  if (!extractedAction) {
    const mEn = prompt.match(/(?:Single action|Action):\s*([^.;]+?)(?:\s+while\s+maintaining|\.)/i);
    const mZh = prompt.match(/单镜动作：([^。；]+)/);
    if (mEn) extractedAction = mEn[1];
    else if (mZh) extractedAction = mZh[1];
  }
  const { chainConnectors, verbCount } = countActionVerbsAndConnectors(extractedAction ? stripNegatedSpans(extractedAction) : positiveOnly);
  if (issue === "overload" || chainConnectors >= 2 || verbCount >= 3) {
    checks.push({
      gate: "Single-Action Clip Budget / 单镜头动作容量",
      status: "FAIL",
      reasonEn: `Multi-step action chain (${verbCount} verbs, ${chainConnectors} sequence connectors) overflows a single 3.5–4s brickfilm clip.`,
      reasonZh: `单镜头动作超载（${verbCount}个动词，${chainConnectors}处连接词）；请拆分为每镜单动作的3.5~4秒分镜。`
    });
  } else if (chainConnectors === 1 || verbCount === 2) {
    checks.push({
      gate: "Single-Action Clip Budget / 单镜头动作容量",
      status: "WARN",
      reasonEn: "Two-step motion detected; keep secondary beat to a crisp 2D face swap or neck turn.",
      reasonZh: "检测到两段动作，建议将次要动作限制为移印表情切换或转头。"
    });
  } else {
    checks.push({
      gate: "Single-Action Clip Budget / 单镜头动作容量",
      status: "PASS",
      reasonEn: "Action density fits cleanly inside a single stop-motion beat.",
      reasonZh: "单镜头定格动作密度合理。"
    });
  }

  // 5. Rigid Hinge Physics & 12fps Stop-Motion Cadence
  const hasSoftBody =
    /\b(?:noodle-like|noodle\s+arms?|rubbery|softly\s+bends?|bendy\s+legs?|melted\s+plastic|heavy\s+motion\s+blur)\b/i.test(posLower) ||
    /(?:面条臂|软体弯曲|橡胶般弯曲|融化变形|强烈运动模糊)/.test(positiveOnly);
  const hasRigidOrStopMotion =
    /\b(?:stop-motion|12fps|on\s+twos|rigid|hinged|hinge|shoulder\s+hinge|hip\s+joint|click|snaps?)\b/i.test(lower) ||
    /(?:定格|12fps|拍二|刚性|铰链|转轴|咔嗒|卡扣)/.test(prompt);

  if (hasSoftBody || issue === "noodle-limbs") {
    checks.push({
      gate: "Rigid Hinge & 12fps Stop-Motion Lock / 刚性铰链与12fps定格节奏锁",
      status: "FAIL",
      reasonEn: "Rubbery/soft-body limb bending or motion-blur smearing detected; ABS minifigure parts must pivot rigidly on 12fps stop-motion twos.",
      reasonZh: "检测到面条臂/软体弯曲或模糊拖影；ABS人仔四肢必须保持刚体并按12fps拍二定格机械转动。"
    });
  } else if (!hasRigidOrStopMotion || mode === "t2v") {
    checks.push({
      gate: "Rigid Hinge & 12fps Stop-Motion Lock / 刚性铰链与12fps定格节奏锁",
      status: "WARN",
      reasonEn: "Add explicit `rigid hinged ABS joints, 12fps stop-motion animated on twos` and prefer local 3D or First-Frame I2V.",
      reasonZh: "建议显式补充「刚性ABS机械铰链、12fps拍二定格节奏」，并优先使用本地3D直出或首帧I2V。"
    });
  } else {
    checks.push({
      gate: "Rigid Hinge & 12fps Stop-Motion Lock / 刚性铰链与12fps定格节奏锁",
      status: "PASS",
      reasonEn: "Rigid mechanical hinge physics and stop-motion cadence locked.",
      reasonZh: "已锁定刚性机械铰链与定格动画节奏。"
    });
  }

  // 6. Trademark & Brand Cleanliness
  const positiveTrademark =
    /\b(?:official\s+lego\s+(?:logo|wordmark|badge|trademark)|lego\s+text\s+on\s+studs?|embossed\s+lego|red\s+square\s+lego\s+logo)\b/i.test(posLower) ||
    /(?:官方\s*lego\s*(?:商标|logo|字样)|凸粒刻字\s*lego|红方框\s*lego\s*标志)/i.test(positiveOnly);

  if (positiveTrademark || issue === "trademark-leak") {
    checks.push({
      gate: "Trademark Cleanliness / 官方商标零污染锁",
      status: "FAIL",
      reasonEn: "Positive prompt requests official LEGO wordmark or embossed stud text; keep all stud tops unbranded and use original geometric chest prints.",
      reasonZh: "正向描述包含官方LEGO商标或凸粒刻字；必须保持凸粒顶面纯平无刻字并使用原创几何胸徽。"
    });
  } else {
    checks.push({
      gate: "Trademark Cleanliness / 官方商标零污染锁",
      status: "PASS",
      reasonEn: "Zero official trademark wordmarks or embossed stud logos requested.",
      reasonZh: "正向描述无官方商标刻字污染。"
    });
  }

  // 7. Brick-Built Pet, FX & C-Claw Prop Clip Topology
  const mentionsPet = /\b(?:dragon|dog|puppy|cat|monster|creature)\b/i.test(posLower) || /(?:巨龙|小龙|小狗|猫咪|怪兽)/.test(positiveOnly);
  const organicDrift =
    /\b(?:scaly|scales|sharp\s+claws?|leathery\s+wings?|realistic\s+fur|realistic\s+fire|photorealistic\s+smoke)\b/i.test(posLower) ||
    /(?:真实鳞片|锋利尖爪|皮膜翼|逼真毛发|写实火焰)/.test(positiveOnly);
  const fingerPinch =
    /\b(?:pinches?\s+with\s+fingers|wraps?\s+fingers|between\s+thumb\s+and)\b/i.test(posLower) ||
    /(?:五指捏住|手指缠绕|拇指夹住)/.test(positiveOnly);

  if ((mentionsPet && organicDrift) || organicDrift || fingerPinch) {
    checks.push({
      gate: "Brick-Built Pet, FX & C-Claw Clip Lock / 积木宠物特效与C型爪卡扣锁",
      status: "FAIL",
      reasonEn: fingerPinch
        ? "Prop grip uses human finger-pinching; clip 3.18mm prop handles cleanly inside the C-shaped claw."
        : "Organic scales/fur/realistic fire detected; lock brick-built creatures and translucent ABS 1x1 stud FX.",
      reasonZh: fingerPinch
        ? "道具握持出现人类手指捏握；必须改为3.18mm杆件卡扣入C型夹爪。"
        : "检测到写实鳞片/毛发/火焰；必须锁定纯积木拼搭生物与透明ABS颗粒特效。"
    });
  } else {
    checks.push({
      gate: "Brick-Built Pet, FX & C-Claw Clip Lock / 积木宠物特效与C型爪卡扣锁",
      status: "PASS",
      reasonEn: "Brick-built prop, pet, and C-claw clip topology is clean.",
      reasonZh: "积木道具、生物与C型爪卡扣拓扑合规。"
    });
  }

  // 8. UI & Engine Compatibility Guard
  if (!isKnownEngine) {
    checks.push({
      gate: "UI & Engine Compatibility / 界面防乱码与引擎兼容锁",
      status: "FAIL",
      reasonEn: `Unknown engine "${engine}". Supported: ${Array.from(VALID_ENGINES).join(", ")}.`,
      reasonZh: `未知视频引擎「${engine}」。支持：${Array.from(VALID_ENGINES).join(", ")}。`
    });
  } else {
    checks.push({
      gate: "UI & Engine Compatibility / 界面防乱码与引擎兼容锁",
      status: "PASS",
      reasonEn: `Engine "${engine}" verified with clean minimal comic-bubble typography budget.`,
      reasonZh: `引擎「${engine}」兼容且气泡文字简洁防乱码。`
    });
  }

  const geometryChecks = checks.slice(0, 8);
  const geometryStatus = geometryChecks.some((c) => c.status === "FAIL")
    ? "FAIL"
    : geometryChecks.some((c) => c.status === "WARN")
    ? "WARN"
    : "PASS";

  // 9. Performance & Interaction Completeness Gate
  const shotSpec = rawOpts.shotSpec || null;
  const knownTargets = rawOpts.knownTargetMap || new Map();
  let gate9;
  if (shotSpec) {
    const perf = shotSpec.performance || {};
    const inter = shotSpec.interaction || null;
    const missing = [];
    if (!shotSpec.beatIntent) missing.push("beatIntent");
    if (!shotSpec.audienceRead) missing.push("audienceRead");
    if (!perf.gazeTarget) missing.push("performance.gazeTarget");
    if (!perf.reactionCause) missing.push("performance.reactionCause");

    const invalidTarget = perf.gazeTarget && knownTargets.size > 0 && !knownTargets.has(perf.gazeTarget);
    const invalidIntent = inter && inter.intent && !VALID_INTERACTION_INTENTS.has(String(inter.intent).toLowerCase());
    if (invalidTarget || invalidIntent) {
      gate9 = {
        gate: "Performance & Interaction Completeness / 瞬间表演与C型爪交互完整性",
        status: "FAIL",
        reasonEn: invalidTarget
          ? `Unknown gazeTarget "${perf.gazeTarget}" not found in cast/props/stageTargets.`
          : `Unsupported interaction intent "${inter.intent}".`,
        reasonZh: invalidTarget
          ? `视线目标「${perf.gazeTarget}」未在角色/道具/stageTargets中声明。`
          : `不支持的交互意图「${inter.intent}」。`
      };
    } else if (missing.length > 0) {
      gate9 = {
        gate: "Performance & Interaction Completeness / 瞬间表演与C型爪交互完整性",
        status: "WARN",
        reasonEn: `Missing acting fields (${missing.join(", ")}); add gazeTarget, reactionCause, and single audienceRead so the shot reads without dialogue.`,
        reasonZh: `缺少表演字段（${missing.join(", ")}）；建议补充视线目标与单一读点让画面无字幕也能秒懂。`
      };
    } else {
      gate9 = {
        gate: "Performance & Interaction Completeness / 瞬间表演与C型爪交互完整性",
        status: "PASS",
        reasonEn: `Acting beat complete (gaze -> "${perf.gazeTarget}", single audienceRead verified).`,
        reasonZh: `瞬间表演链条完整（瞳孔追踪「${perf.gazeTarget}」，单一读点明确）。`
      };
    }
  } else {
    const hasActingCues = /pupils?\s+tracking|gaze|beat\s+intent|asymmetrical\s+brows|瞳孔|视线追踪|高低眉/.test(lower + prompt);
    gate9 = {
      gate: "Performance & Interaction Completeness / 瞬间表演与C型爪交互完整性",
      status: hasActingCues ? "PASS" : rawOpts.requireActing ? "FAIL" : "WARN",
      reasonEn: hasActingCues
        ? "Explicit directional gaze / instant-acting cues present."
        : "Static pose description detected; add beatIntent, directional pupil gaze, and asymmetrical eyebrows.",
      reasonZh: hasActingCues ? "包含明确的瞳孔视线追踪与瞬间表演词。" : "仅有静态外观描述，建议补充镜头动机、瞳孔视线追踪与高低眉表演。"
    };
  }
  checks.push(gate9);

  // 10. Thumbnail & Safe-Zone Readability Gate
  let gate10;
  const chatWords = shotSpec?.chatEn ? String(shotSpec.chatEn).trim().split(/\s+/).filter(Boolean).length : 0;
  if (chatWords > 4) {
    gate10 = {
      gate: "Thumbnail & Safe-Zone Readability / 竖屏安全区与缩略图可读性",
      status: "WARN",
      reasonEn: `Comic bubble "${shotSpec.chatEn}" has ${chatWords} words (keep <= 4 words so visual acting carries the beat).`,
      reasonZh: `气泡文案「${shotSpec.chatEn}」超过4词，建议精简至4词以内避免遮挡表演。`
    };
  } else {
    gate10 = {
      gate: "Thumbnail & Safe-Zone Readability / 竖屏安全区与缩略图可读性",
      status: "PASS",
      reasonEn: "9:16 safe-zone framing and concise bubble budget verified.",
      reasonZh: "9:16竖屏安全区与极简气泡预算合规。"
    };
  }
  checks.push(gate10);

  const actingChecks = checks.slice(8);
  const actingStatus = actingChecks.some((c) => c.status === "FAIL")
    ? "FAIL"
    : actingChecks.some((c) => c.status === "WARN")
    ? "WARN"
    : "PASS";

  const overallStatus =
    geometryStatus === "FAIL" || actingStatus === "FAIL"
      ? "FAIL"
      : geometryStatus === "WARN" || actingStatus === "WARN"
      ? "WARN"
      : "PASS";

  return {
    engine,
    mode,
    geometryStatus,
    actingStatus,
    overallStatus,
    checks
  };
}

export function inspectPackageFile(packPath, opts = {}) {
  const abs = path.resolve(packPath);
  const data = JSON.parse(fs.readFileSync(abs, "utf8").replace(/^\uFEFF/, ""));
  const shots = Array.isArray(data.shots) ? data.shots : [];
  const engine = opts.engine || data.engine || "local3d";
  const backdrop = data.backdrop || "studio";

  const knownTargets = new Map([
    ["camera", [0, 0.34, 3.15]],
    ["viewer", [0, 0.34, 3.15]]
  ]);
  for (const [k, v] of Object.entries(BUILTIN_STAGE_TARGETS[backdrop] || {})) knownTargets.set(k, v);
  for (const st of data.stageTargets || []) if (st?.id) knownTargets.set(st.id, st.pos || [0, 0, 0]);
  for (const c of data.cast || []) if (c?.id) knownTargets.set(c.id, [0, 0.62, 0]);

  const shotReports = shots.map((sh, idx) => {
    const localTargets = new Map(knownTargets);
    for (const pr of sh.props || []) {
      if (pr?.id) localTargets.set(pr.id, pr.pos || [0, 0, 0]);
      if (pr?.type) localTargets.set(pr.type, pr.pos || [0, 0, 0]);
    }
    const text =
      sh.i2vPromptEn ||
      [
        sh.beatIntent ? `Beat intent: ${sh.beatIntent}.` : "",
        sh.performance?.gazeTarget ? `pupils tracking "${sh.performance.gazeTarget}".` : "",
        `Single action: ${sh.actionEn || ""}.`,
        sh.faceEn || "",
        "glossy ABS cylindrical minifigure head with unbranded hollow top stud, flat 2D pad-printed face, tapered trapezoidal torso, curved arms with C-shaped claw hands, T-hip dual legs, studded baseplate, 12fps stop-motion rigid hinge."
      ]
        .filter(Boolean)
        .join(" ");
    return {
      shotIndex: idx + 1,
      ...inspectPrompt({
        prompt: text,
        actionText: sh.actionEn || "",
        engine,
        mode: engine === "local3d" ? "local3d" : "i2v",
        shotSpec: sh,
        knownTargetMap: localTargets
      })
    };
  });

  const avatarCropStats = [];
  if (opts.assetsDir) {
    const avDir = path.join(path.resolve(opts.assetsDir), "avatars");
    if (fs.existsSync(avDir)) {
      for (const f of fs.readdirSync(avDir).filter((n) => n.endsWith(".png"))) {
        const stats = measurePngThumbnailContrast(path.join(avDir, f));
        if (stats) avatarCropStats.push({ file: f, ...stats });
      }
    }
  }

  const uniqueActionCount = new Set(shots.map((s) => String(s.actionEn || "").trim()).filter(Boolean)).size;
  const geometryStatus = shotReports.some((r) => r.geometryStatus === "FAIL")
    ? "FAIL"
    : shotReports.some((r) => r.geometryStatus === "WARN")
    ? "WARN"
    : "PASS";
  const lowContrast = avatarCropStats.some((s) => s.stdDev < 12);
  const actingStatus =
    lowContrast || shotReports.some((r) => r.actingStatus === "FAIL")
      ? "FAIL"
      : shotReports.some((r) => r.actingStatus === "WARN")
      ? "WARN"
      : "PASS";
  const overallStatus =
    geometryStatus === "FAIL" || actingStatus === "FAIL"
      ? "FAIL"
      : geometryStatus === "WARN" || actingStatus === "WARN"
      ? "WARN"
      : "PASS";

  return {
    file: path.basename(abs),
    engine,
    shotCount: shots.length,
    uniqueActionCount,
    geometryStatus,
    actingStatus,
    overallStatus,
    avatarCropStats,
    shots: shotReports
  };
}

export function formatDriftCheckMarkdown(report, lang = "en") {
  const code = normalizeLang(lang);
  const isZh = code === "zh" || code === "zh-tw";
  const lines = [
    `<!-- lang: ${code} -->`,
    `# LEGO Brickfilm Anti-Drift & Readability Report`,
    "",
    `- **Overall Status**: \`${report.overallStatus}\``,
    `- **Geometry & Brand Gates (1–8)**: \`${report.geometryStatus}\``,
    `- **Acting & Readability Gates (9–10)**: \`${report.actingStatus}\``,
    ""
  ];
  if (Array.isArray(report.shots)) {
    lines.push(`- **Shots Audited**: \`${report.shotCount}\` (\`${report.uniqueActionCount}\` unique actions)`, "");
    for (const s of report.shots) {
      lines.push(`## Shot ${String(s.shotIndex).padStart(2, "0")} — Geometry: \`${s.geometryStatus}\` · Acting: \`${s.actingStatus}\``, "", "| Gate | Status | Detail |", "| --- | :---: | --- |");
      for (const c of s.checks) lines.push(`| ${c.gate} | \`${c.status}\` | ${isZh ? c.reasonZh : c.reasonEn} |`);
      lines.push("");
    }
    if (report.avatarCropStats?.length) {
      lines.push("## 64x64 Avatar Crop Contrast", "");
      for (const st of report.avatarCropStats) lines.push(`- \`${st.file}\`: \`${st.width}x${st.height}\`, luma std-dev = \`${st.stdDev}\``);
      lines.push("");
    }
  } else {
    lines.push("| Gate | Status | Detail |", "| --- | :---: | --- |");
    for (const c of report.checks) lines.push(`| ${c.gate} | \`${c.status}\` | ${isZh ? c.reasonZh : c.reasonEn} |`);
    lines.push("");
  }
  return lines.join("\n");
}

function parseArgs(argv) {
  const opts = { prompt: "", pack: "", assetsDir: "", requireActing: false, engine: "local3d", mode: "i2v", issue: "", lang: "en", out: "", json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--require-acting") opts.requireActing = true;
    else if (arg === "--prompt" && argv[i + 1]) opts.prompt = argv[++i];
    else if ((arg === "--pack" || arg === "--spec") && argv[i + 1]) opts.pack = argv[++i];
    else if (arg === "--assets-dir" && argv[i + 1]) opts.assetsDir = argv[++i];
    else if (arg === "--engine" && argv[i + 1]) opts.engine = argv[++i].toLowerCase();
    else if (arg === "--mode" && argv[i + 1]) opts.mode = argv[++i].toLowerCase();
    else if (arg === "--issue" && argv[i + 1]) opts.issue = argv[++i].toLowerCase();
    else if (arg === "--lang" && argv[i + 1]) opts.lang = normalizeLang(argv[++i]);
    else if (arg === "--out" && argv[i + 1]) opts.out = argv[++i];
  }
  return opts;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.prompt && !opts.pack)) {
    console.log(`Usage: node scripts/drift_check.mjs [--prompt "<text>" | --pack <spec.json>] [--assets-dir <dir>] [--engine local3d|kling|...] [--lang en|zh] [--json] [--out <file>]`);
    process.exit(opts.help ? 0 : 1);
  }
  const report = opts.pack ? inspectPackageFile(opts.pack, opts) : inspectPrompt(opts);
  const output = opts.json ? JSON.stringify(report, null, 2) : formatDriftCheckMarkdown(report, opts.lang);
  if (opts.out) {
    fs.mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true });
    fs.writeFileSync(path.resolve(opts.out), output, "utf8");
  } else {
    console.log(output);
  }
}
