#!/usr/bin/env node
/**
 * render_preview.mjs
 * Studio-Grade LEGO-Style Brickfilm 3D Renderer & Stop-Motion Engine (Zero External Dependencies).
 *
 * Rendering & Material Upgrades (v1.1.0):
 * - Glossy Injection-Molded ABS PBR Shader with analytical studio softbox reflections & clearcoat
 * - Colored Baseplate Bounce GI + 4-Tap Crease Ambient Occlusion + 5-Step Penumbra Soft Shadows
 * - ACES Filmic Tone Mapping + Subtle Studio Vignette + 50mm f/2.8 Macro Tabletop Depth-of-Field Bokeh
 * - Edge-Aware Adaptive 2x2 Supersampling Anti-Aliasing (SSAA) + Smooth Anti-Aliased 2D Pad Prints
 * - Zero Foot-Stud Clipping via exact sole contact (y = -0.860) and oriented foot-zone occlusion
 * - Authentic AFOL / Brickfilm Community Showcases: Stepping on a 2x4 Brick, Brick Separator Rescue,
 *   Stop-Motion Brick Ramen ASMR, Leftover Piece Panic, Classic Space Mission, Castle Dragon Siege,
 *   and Missing Last Piece A/B Acting Study.
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

function v3(x = 0, y = 0, z = 0) {
  return { x, y, z };
}
const add3 = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub3 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mul3 = (a, s) => ({ x: a.x * s, y: a.y * s, z: a.z * s });
const dot3 = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const len3 = (a) => Math.hypot(a.x, a.y, a.z);
const norm3 = (a) => {
  const l = len3(a) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};
const cross3 = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x
});
const mixColor = (c1, c2, t) => {
  const k = clamp(t, 0, 1);
  return [c1[0] + (c2[0] - c1[0]) * k, c1[1] + (c2[1] - c1[1]) * k, c1[2] + (c2[2] - c1[2]) * k];
};

function rotY(p, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return { x: c * p.x + s * p.z, y: p.y, z: -s * p.x + c * p.z };
}
function rotX(p, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return { x: p.x, y: c * p.y - s * p.z, z: s * p.y + c * p.z };
}
function rotZ(p, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return { x: c * p.x - s * p.y, y: s * p.x + c * p.y, z: p.z };
}

function sdRoundBox(p, b, r) {
  const qx = Math.abs(p.x) - b.x + r;
  const qy = Math.abs(p.y) - b.y + r;
  const qz = Math.abs(p.z) - b.z + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

function sdRoundedCylinder(p, ra, rb, h) {
  const dx = Math.hypot(p.x, p.z) - ra + rb;
  const dy = Math.abs(p.y) - h + rb;
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - rb;
}

function sdSphere(p, r) {
  return len3(p) - r;
}

function sdTaperedCapsule(p, a, b, r1, r2) {
  const pa = sub3(p, a);
  const ba = sub3(b, a);
  const baba = dot3(ba, ba) || 1e-6;
  const h = clamp(dot3(pa, ba) / baba, 0, 1);
  const r = r1 + (r2 - r1) * h;
  return len3(sub3(pa, mul3(ba, h))) - r;
}

function sdTrapezoidTorso(p, botW, topW, h, d, r) {
  const r1 = botW - r;
  const r2 = topW - r;
  const he = h - r;
  const hz = d - r;
  const ax = Math.abs(p.x);
  const py = p.y;
  const k2x = r2 - r1;
  const k2y = 2.0 * he;
  const qx = ax - Math.min(ax, py < 0 ? r1 : r2);
  const qy = Math.abs(py) - he;
  const t = clamp(((r2 - ax) * k2x + (he - py) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
  const bx = ax - r2 + k2x * t;
  const by = py - he + k2y * t;
  const s = bx < 0 && qy < 0 ? -1 : 1;
  const d2 = s * Math.sqrt(Math.min(qx * qx + qy * qy, bx * bx + by * by));
  const dz = Math.abs(p.z) - hz;
  return Math.hypot(Math.max(d2, 0), Math.max(dz, 0)) + Math.min(Math.max(d2, dz), 0) - r;
}

function sdMinifigCClaw(p, side = 1, wristRoll = 0) {
  let q = rotY(p, side * -0.44 + wristRoll);
  q = rotZ(q, side * 0.22);
  const dOuter = sdRoundedCylinder(q, 0.095, 0.015, 0.046);
  const dInner = sdRoundedCylinder(q, 0.052, 0.008, 0.088);
  const dMouth = sdRoundBox(sub3(q, v3(0, 0, 0.084)), v3(0.044, 0.088, 0.078), 0.008);
  return Math.max(dOuter, -Math.min(dInner, dMouth));
}

class SceneHit {
  constructor() {
    this.d = 1e9;
    this.color = [128, 128, 128];
    this.roughness = 0.16;
    this.id = 0;
  }
  add(d, color, roughness = 0.16, id = 1) {
    if (d < this.d) {
      this.d = d;
      this.color = color;
      this.roughness = roughness;
      this.id = id;
    }
    return this;
  }
  merge(other) {
    if (other && other.d < this.d) {
      this.d = other.d;
      this.color = other.color;
      this.roughness = other.roughness;
      this.id = other.id;
    }
    return this;
  }
}

// ---------- 3D Raised Studded LEGO Baseplate Helper (Zero Foot-Stud Clipping!) ----------
export const STUD_PITCH = 0.32;

function isStudOccludedByFoot(studX, studZ, footZones) {
  if (!footZones || footZones.length === 0) return false;
  for (let i = 0; i < footZones.length; i++) {
    const fz = footZones[i];
    const dx = studX - fz.x;
    const dz = studZ - fz.z;
    const c = Math.cos(-(fz.yaw || 0));
    const s = Math.sin(-(fz.yaw || 0));
    const lx = c * dx + s * dz;
    const lz = -s * dx + c * dz;
    const hw = fz.hw ?? 0.33;
    const hdBack = fz.hdBack ?? 0.21;
    const hdFront = fz.hdFront ?? 0.24;
    if (Math.abs(lx) < hw && lz > -hdBack && lz < hdFront) return true;
  }
  return false;
}

function addBaseplateStuds(hit, p, floorY, studCol, opts = {}) {
  if (floorY === null || floorY === undefined) return;
  if (p.y - (floorY + 0.088) > hit.d) return;
  if (Math.abs(p.x) > 2.65 || Math.abs(p.z) > 2.65) return;

  const style = opts.floorStyle || "studded_baseplate";
  if (style === "roblox_smooth_grid" || style === "smooth_tile_floor") return;
  if (style === "wood_tile_bricks" && Math.abs(p.x) < 1.32 && Math.abs(p.z) < 0.85) return;
  if (style === "checker_tile_bricks" && Math.abs(p.x) < 1.25 && p.z > -0.70 && p.z < 0.85) return;
  if (style === "workbench_plate" && p.z > -0.30 && p.z < 0.70 && Math.abs(p.x) < 0.95) return;

  const gx = Math.floor(p.x / STUD_PITCH);
  const gz = Math.floor((p.z + STUD_PITCH * 0.5) / STUD_PITCH);
  const studX = (gx + 0.5) * STUD_PITCH;
  const studZ = gz * STUD_PITCH;

  // Suppress studs underneath standing/rotated minifigure feet or props so studs NEVER poke through plastic toes!
  if (isStudOccludedByFoot(studX, studZ, opts.footZones)) return;

  const lx = p.x - studX;
  const lz = p.z - studZ;
  const ly = p.y - (floorY + 0.028);

  const dStud = sdRoundedCylinder(v3(lx, ly, lz), 0.094, 0.010, 0.032);
  if (dStud < hit.d) {
    let col = studCol;
    let rough = 0.14;
    if (style === "lava_studs") {
      const w = Math.sin(gx * 1.3 + (opts.phase || 0) * 6.28) + Math.cos(gz * 1.1 - (opts.phase || 0) * 6.28);
      col = w > 0.55 ? [254, 240, 138] : w > -0.25 ? [249, 115, 22] : [220, 38, 38];
      rough = w > 0.25 ? 0.04 : 0.12;
    } else if (style === "space_crater_plate" && ((gx * 7 + gz * 13) & 7) === 0) {
      col = [148, 163, 184];
    }
    hit.add(dStud, col, rough, 14);
  }
}

function addStuddedBrick(hit, p, center, halfSize, color, rough = 0.15, id = 20, studTop = true) {
  const q = sub3(p, center);
  const boundR = Math.hypot(halfSize.x, halfSize.y, halfSize.z) + 0.12;
  if (len3(q) - boundR > hit.d) return;

  const dBox = sdRoundBox(q, halfSize, Math.min(0.014, halfSize.y * 0.42));
  if (dBox < hit.d) {
    let col = color;
    if (Math.abs(q.y) < halfSize.y - 0.012 && halfSize.y > 0.085) {
      const seamY = Math.abs(((q.y + 4) / 0.115) % 1 - 0.5);
      if (seamY > 0.472) col = [col[0] * 0.78, col[1] * 0.78, col[2] * 0.78];
    }
    hit.add(dBox, col, rough, id);
  }

  if (studTop && q.y > halfSize.y - 0.03 && q.y < halfSize.y + 0.09 && Math.abs(q.x) < halfSize.x - 0.015 && Math.abs(q.z) < halfSize.z - 0.015) {
    const nx = Math.max(1, Math.round((halfSize.x * 2) / STUD_PITCH));
    const nz = Math.max(1, Math.round((halfSize.z * 2) / STUD_PITCH));
    const sx = clamp(Math.floor((q.x + (nx * STUD_PITCH) / 2) / STUD_PITCH), 0, nx - 1);
    const sz = clamp(Math.floor((q.z + (nz * STUD_PITCH) / 2) / STUD_PITCH), 0, nz - 1);
    const cx = (sx + 0.5 - nx / 2) * STUD_PITCH;
    const cz = (sz + 0.5 - nz / 2) * STUD_PITCH;
    const dS = sdRoundedCylinder(v3(q.x - cx, q.y - (halfSize.y + 0.026), q.z - cz), 0.090, 0.009, 0.028);
    hit.add(dS, color, rough * 0.85, id);
  }
}

// ---------- Smooth Anti-Aliased 2D Pad-Printed Minifigure Face Evaluator ----------
function evalFaceDecal(u, v, expression = "smile", faceMod = {}, baseSkin = [254, 205, 22]) {
  if (Math.abs(u) > 0.44 || Math.abs(v) > 0.44) return baseSkin;

  const ink = [15, 18, 26];
  const white = [255, 255, 255];
  const mouthIn = [98, 20, 28];
  const tongue = [244, 102, 112];
  const tear = [56, 189, 248];
  const aa = 0.009;
  let col = baseSkin;

  const gx = clamp(Number(faceMod.gazeX) || 0, -1, 1);
  const gy = clamp(Number(faceMod.gazeY) || 0, -1, 1);
  const browMode = String(faceMod.brows || "").toLowerCase();

  const eyeSign = u >= 0 ? 1 : -1;
  const eyeCx = eyeSign * 0.128;
  const lx = u - eyeCx;
  const ex = Math.abs(u) - 0.128;
  const ey = v - 0.075;

  // 1. Waterfall Tears (under eyes)
  if (expression === "tears") {
    const tMask = smoothstep(0.038 + aa, 0.038 - aa, Math.abs(ex)) * smoothstep(0.03, 0.01, v) * smoothstep(-0.35, -0.32, v);
    if (tMask > 0) col = mixColor(col, tear, tMask * 0.92);
  }

  // 2. Smooth Anti-Aliased Expressive & Asymmetrical Eyebrows
  const drawBrow = (dy, halfW = 0.074, halfH = 0.016) => {
    const m = smoothstep(halfW + aa, halfW - aa, Math.abs(lx)) * smoothstep(halfH + aa, halfH - aa, Math.abs(dy));
    if (m > 0) col = mixColor(col, ink, m);
  };
  if (browMode && browMode !== "none") {
    if (browMode === "left-up-right-down" || browMode === "asymmetrical") {
      drawBrow(ey - (u < 0 ? 0.122 - lx * 0.18 : 0.090 + lx * 0.24));
    } else if (browMode === "right-up-left-down") {
      drawBrow(ey - (u < 0 ? 0.090 - lx * 0.24 : 0.122 + lx * 0.18));
    } else if (browMode === "furrowed") {
      drawBrow(ey - (0.098 - (0.14 - Math.abs(u)) * 0.36));
    } else if (browMode === "worried") {
      drawBrow(ey - (0.108 + (0.14 - Math.abs(u)) * 0.28));
    } else if (browMode === "raised") {
      drawBrow(ey - (0.122 - lx * lx * 1.4));
    } else if (browMode === "flat") {
      drawBrow(ey - 0.102);
    }
  } else if (expression === "slam" || expression === "angry") {
    drawBrow(ey - (0.098 - (0.14 - Math.abs(u)) * 0.38));
  } else if (expression === "shocked" || expression === "tears") {
    drawBrow(ey - (0.112 + (0.14 - Math.abs(u)) * 0.26));
  } else if (expression === "smirk") {
    const slope = u > 0 ? 0.26 : -0.10;
    drawBrow(ey - (0.102 + ex * slope));
  }

  // 3. Anti-Aliased Pad-Printed Eyes with Directional Pupil Tracking
  if (expression === "deadpan") {
    const slx = lx - gx * 0.024;
    const sey = ey - gy * 0.012;
    const barM = smoothstep(0.068 + aa, 0.068 - aa, Math.abs(slx)) * smoothstep(0.017 + aa, 0.017 - aa, Math.abs(sey));
    if (barM > 0) col = mixColor(col, ink, barM);
    if (Math.hypot(gx, gy) > 0.18 && ey < sey) {
      const px = lx - gx * 0.036;
      const py = ey - gy * 0.014 + 0.022;
      const pM = smoothstep(1.0 + 0.25, 1.0 - 0.25, Math.hypot(px / 0.026, py / 0.026));
      if (pM > 0) col = mixColor(col, ink, pM);
    }
  } else if (expression === "sleepy") {
    const slx = lx - gx * 0.020;
    const barM = smoothstep(0.070 + aa, 0.070 - aa, Math.abs(slx)) * smoothstep(0.016 + aa, 0.016 - aa, Math.abs(ey + 0.008));
    if (barM > 0) col = mixColor(col, ink, barM);
    const lidR = Math.hypot(slx / 0.058, (ey + 0.008) / 0.038);
    if (ey < -0.008) {
      const arcM = smoothstep(1.08, 0.92, lidR) * smoothstep(0.62, 0.74, lidR);
      if (arcM > 0) col = mixColor(col, ink, arcM);
    }
  } else if (expression === "dizzy") {
    const boxM = smoothstep(0.064 + aa, 0.064 - aa, Math.max(Math.abs(ex), Math.abs(ey)));
    const xM = Math.max(smoothstep(0.021 + aa, 0.021 - aa, Math.abs(ex - ey)), smoothstep(0.021 + aa, 0.021 - aa, Math.abs(ex + ey)));
    if (boxM * xM > 0) col = mixColor(col, ink, boxM * xM);
  } else if (expression === "shocked") {
    const rOut = Math.hypot((lx - gx * 0.006) / 0.074, (ey - gy * 0.005) / 0.082);
    const outM = smoothstep(1.08, 0.92, rOut);
    if (outM > 0) {
      const ringM = smoothstep(0.74, 0.84, rOut);
      let eCol = mixColor(white, ink, ringM);
      const px = lx - gx * 0.030;
      const py = ey - gy * 0.028;
      const pupM = smoothstep(1.15, 0.85, Math.hypot(px / 0.031, py / 0.035));
      eCol = mixColor(eCol, ink, pupM);
      col = mixColor(col, eCol, outM);
    }
  } else {
    const elx = lx - gx * 0.028;
    const eey = ey - gy * 0.018;
    const rEye = Math.hypot(elx / 0.049, eey / 0.063);
    const eyeM = smoothstep(1.10, 0.90, rEye);
    if (eyeM > 0) {
      const rHl = Math.hypot((elx - gx * 0.005 + 0.016) / 0.019, (eey - gy * 0.005 - 0.021) / 0.019);
      const hlM = smoothstep(1.15, 0.80, rHl);
      col = mixColor(col, mixColor(ink, white, hlM), eyeM);
    }
  }

  // 4. Anti-Aliased Pad-Printed Mouth
  const my = v + 0.125;
  if (expression === "shocked") {
    const rM = Math.hypot(u / 0.080, my / 0.088);
    const mMask = smoothstep(1.08, 0.92, rM);
    if (mMask > 0) {
      let mCol = mouthIn;
      if (my > 0.025) mCol = mixColor(mCol, white, smoothstep(0.020, 0.032, my));
      if (my < -0.022) mCol = mixColor(mCol, tongue, smoothstep(-0.018, -0.032, my));
      mCol = mixColor(mCol, ink, smoothstep(0.72, 0.84, rM));
      col = mixColor(col, mCol, mMask);
    }
  } else if (expression === "tears" || expression === "grin") {
    const rx = 0.134;
    const ry = 0.088;
    const rArc = Math.hypot(u / rx, (my - 0.035) / (ry + 0.035));
    const topClip = smoothstep(0.042, 0.028, my);
    const arcMask = smoothstep(1.06, 0.94, rArc) * topClip;
    if (arcMask > 0) {
      let mCol = mouthIn;
      mCol = mixColor(mCol, white, smoothstep(-0.016, -0.004, my));
      if (Math.abs(u) < rx * 0.58) mCol = mixColor(mCol, tongue, smoothstep(-0.038, -0.052, my));
      const border = Math.max(smoothstep(0.78, 0.88, rArc), smoothstep(0.012, 0.024, my));
      mCol = mixColor(mCol, ink, border);
      col = mixColor(col, mCol, arcMask);
    }
  } else if (expression === "sleepy") {
    const rY = Math.hypot(u / 0.044, my / 0.050);
    const mMask = smoothstep(1.12, 0.88, rY);
    if (mMask > 0) col = mixColor(col, mixColor(mouthIn, ink, smoothstep(0.66, 0.80, rY)), mMask);
  } else if (expression === "deadpan" || expression === "dizzy") {
    const mMask = smoothstep(0.078 + aa, 0.078 - aa, Math.abs(u)) * smoothstep(0.016 + aa, 0.016 - aa, Math.abs(my));
    if (mMask > 0) col = mixColor(col, ink, mMask);
  } else if (expression === "slam" || expression === "smirk") {
    const sy = my - u * 0.20 - u * u * 0.45;
    const mMask = smoothstep(-0.11, -0.09, u) * smoothstep(0.14, 0.12, u) * smoothstep(0.018 + aa, 0.018 - aa, Math.abs(sy));
    if (mMask > 0) col = mixColor(col, ink, mMask);
  } else {
    const curve = u * u * 1.55;
    const mMask = smoothstep(0.152 + aa, 0.144 - aa, Math.abs(u)) * smoothstep(0.018 + aa, 0.018 - aa, Math.abs(my - curve + 0.026));
    if (mMask > 0) col = mixColor(col, ink, mMask);
  }

  return col;
}

// ---------- Authentic Minifigure Cast Presets (Unbranded Original Prints) ----------
export function getMinifigPreset(theme = "builder") {
  const YELLOW = [254, 205, 22];
  if (theme === "smiley" || theme === "classic-smiley") {
    return { skin: YELLOW, top: [220, 38, 38], sleeve: [220, 38, 38], hip: [29, 78, 216], pants: [29, 78, 216], accent: [255, 255, 255], hairStyle: "bald", hairColor: null, hat: null, details: [] };
  }
  if (theme === "spaceman" || theme === "retro-spaceman") {
    return { skin: YELLOW, top: [244, 246, 250], sleeve: [244, 246, 250], hip: [244, 246, 250], pants: [244, 246, 250], accent: [250, 204, 21], hairStyle: "bald", hairColor: null, hat: "space_helmet", details: ["space_orbit"], defaultBackProp: "air_tanks" };
  }
  if (theme === "spaceman_blue") {
    return { skin: YELLOW, top: [29, 78, 216], sleeve: [29, 78, 216], hip: [29, 78, 216], pants: [29, 78, 216], accent: [250, 204, 21], hairStyle: "bald", hairColor: null, hat: "space_helmet_blue", details: ["space_orbit"], defaultBackProp: "air_tanks_blue" };
  }
  if (theme === "builder" || theme === "classic-builder") {
    return { skin: YELLOW, top: [249, 115, 22], sleeve: [29, 78, 216], hip: [30, 58, 138], pants: [30, 58, 138], accent: [250, 204, 21], hairStyle: "bald", hairColor: null, hat: "hardhat_yellow", details: ["hivis_stripes", "belt"] };
  }
  if (theme === "chef" || theme === "brick-chef") {
    return { skin: YELLOW, top: [252, 250, 245], sleeve: [252, 250, 245], hip: [30, 41, 59], pants: [51, 65, 85], accent: [220, 38, 38], hairStyle: "bald", hairColor: null, hat: "toque_white", details: ["chef_buttons", "neckerchief"] };
  }
  if (theme === "officer" || theme === "city-officer" || theme === "police") {
    return { skin: YELLOW, top: [30, 58, 138], sleeve: [30, 58, 138], hip: [15, 23, 42], pants: [23, 37, 84], accent: [250, 204, 21], hairStyle: "bald", hairColor: null, hat: "cap_navy", details: ["police_badge", "belt"] };
  }
  if (theme === "robber" || theme === "skater" || theme === "street-skater") {
    return { skin: YELLOW, top: [30, 41, 59], sleeve: [30, 41, 59], hip: [15, 23, 42], pants: [15, 23, 42], accent: [248, 250, 252], hairStyle: "bald", hairColor: null, hat: "beanie_black", details: ["stripes_horiz", "belt"] };
  }
  if (theme === "knight" || theme === "castle-knight") {
    return { skin: YELLOW, top: [100, 116, 139], sleeve: [71, 85, 105], hip: [51, 65, 85], pants: [71, 85, 105], accent: [220, 38, 38], hairStyle: "bald", hairColor: null, hat: "knight_helmet", details: ["knight_crest", "belt"] };
  }
  if (theme === "firefighter" || theme === "fire-rescue") {
    return { skin: YELLOW, top: [24, 28, 38], sleeve: [24, 28, 38], hip: [24, 28, 38], pants: [24, 28, 38], accent: [234, 179, 8], hairStyle: "bald", hairColor: null, hat: "fire_helmet", details: ["hivis_stripes", "belt"] };
  }
  if (theme === "zombie" || theme === "brick-zombie") {
    return { skin: [134, 172, 116], top: [120, 74, 44], sleeve: [120, 74, 44], hip: [51, 65, 85], pants: [51, 65, 85], accent: [163, 230, 53], hairStyle: "bald", hairColor: null, hat: null, details: ["collar_v"] };
  }
  if (theme === "pajama" || theme === "sleepy-afol") {
    return { skin: YELLOW, top: [96, 165, 250], sleeve: [96, 165, 250], hip: [30, 64, 175], pants: [59, 130, 246], accent: [253, 224, 71], hairStyle: "messy", hairColor: [115, 58, 24], hat: null, details: ["pajama_buttons", "moon_badge"] };
  }
  if (theme === "commuter" || theme === "city-commuter") {
    return { skin: YELLOW, top: [244, 114, 182], sleeve: [244, 114, 182], hip: [241, 245, 249], pants: [241, 245, 249], accent: [56, 189, 248], hairStyle: "bob", hairColor: [92, 48, 28], hat: null, details: ["hoodie_neat"] };
  }
  return { skin: YELLOW, top: [37, 99, 235], sleeve: [37, 99, 235], hip: [30, 41, 59], pants: [51, 65, 85], accent: [250, 204, 21], hairStyle: "messy", hairColor: [110, 54, 22], hat: null, details: ["hoodie_neat", "moon_badge"] };
}

// ---------- Molded Glossy ABS Hairpieces & Headgear (Complete Stud Coverage!) ----------
function evalMinifigHeadgearSDF(hit, pHead, pal, driftMode) {
  if (driftMode !== "none") return;

  if (pal.hairColor && pal.hairStyle && pal.hairStyle !== "bald") {
    // High-crowned sculpted dome that completely encloses the hollow top stud (y up to 0.285!)
    const qCap = { x: pHead.x / 0.246, y: (pHead.y - 0.165) / 0.145, z: (pHead.z + 0.015) / 0.250 };
    let dHair = (len3(qCap) - 1.0) * 0.15;
    dHair = Math.max(dHair, -(pHead.y - 0.095 - pHead.z * 0.16));
    if (pal.hairStyle === "messy") {
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(-0.19, 0.20, 0.08), v3(0.15, 0.275, 0.16), 0.068, 0.048));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(-0.10, 0.24, 0.12), v3(0.19, 0.21, 0.14), 0.056, 0.042));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(-0.215, 0.12, -0.02), v3(-0.225, -0.04, -0.02), 0.048, 0.032));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(0.215, 0.12, -0.02), v3(0.225, -0.04, -0.02), 0.048, 0.032));
      dHair = Math.min(dHair, sdRoundBox(sub3(pHead, v3(0, 0.03, -0.195)), v3(0.205, 0.145, 0.068), 0.040));
    } else if (pal.hairStyle === "bob") {
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(-0.18, 0.205, 0.14), v3(0.18, 0.205, 0.14), 0.054, 0.054));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(-0.225, 0.14, -0.01), v3(-0.245, -0.13, 0.02), 0.062, 0.050));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(0.225, 0.14, -0.01), v3(0.245, -0.13, 0.02), 0.062, 0.050));
      dHair = Math.min(dHair, sdRoundBox(sub3(pHead, v3(0, -0.02, -0.195)), v3(0.22, 0.18, 0.072), 0.044));
    }
    hit.add(dHair, pal.hairColor, 0.15, 5);
  }

  const hat = pal.hat;
  if (!hat) return;
  if (hat === "hardhat_yellow") {
    const dDome = sdRoundedCylinder(sub3(pHead, v3(0, 0.17, 0)), 0.246, 0.082, 0.112);
    const dRidge = sdRoundBox(sub3(pHead, v3(0, 0.268, 0)), v3(0.038, 0.030, 0.215), 0.012);
    const dBrim = sdRoundedCylinder(sub3(pHead, v3(0, 0.095, 0.035)), 0.280, 0.015, 0.018);
    hit.add(Math.min(dDome, dRidge, dBrim), [250, 204, 21], 0.12, 5);
  } else if (hat === "space_helmet" || hat === "space_helmet_blue") {
    const hCol = hat === "space_helmet_blue" ? [29, 78, 216] : [244, 246, 250];
    const dOuter = sdSphere(sub3(pHead, v3(0, 0.03, -0.01)), 0.282);
    const dFaceCut = sdRoundBox(sub3(pHead, v3(0, 0.015, 0.21)), v3(0.175, 0.135, 0.16), 0.045);
    const dBotCut = -(pHead.y + 0.185);
    const dShell = Math.max(dOuter, -dFaceCut, dBotCut);
    const dChin = sdRoundBox(sub3(pHead, v3(0, -0.148, 0.205)), v3(0.19, 0.028, 0.055), 0.014);
    const dCrest = sdRoundBox(sub3(pHead, v3(0, 0.26, -0.03)), v3(0.032, 0.04, 0.18), 0.012);
    hit.add(Math.min(dShell, dChin, dCrest), hCol, 0.12, 5);
  } else if (hat === "cap_navy" || hat === "cap_red") {
    const capCol = hat === "cap_red" ? [220, 38, 38] : [30, 58, 138];
    const brimCol = hat === "cap_red" ? [220, 38, 38] : [15, 23, 42];
    hit.add(sdRoundedCylinder(sub3(pHead, v3(0, 0.17, 0)), 0.244, 0.072, 0.108), capCol, 0.14, 5);
    hit.add(sdRoundBox(rotX(sub3(pHead, v3(0, 0.095, 0.195)), 0.14), v3(0.182, 0.020, 0.125), 0.012), brimCol, 0.14, 5);
    if (hat === "cap_navy") hit.add(sdSphere(sub3(pHead, v3(0, 0.178, 0.232)), 0.034), [250, 204, 21], 0.10, 5);
  } else if (hat === "beanie_black") {
    const dDome = sdRoundedCylinder(sub3(pHead, v3(0, 0.18, 0)), 0.240, 0.078, 0.112);
    const dCuff = sdRoundedCylinder(sub3(pHead, v3(0, 0.108, 0)), 0.250, 0.022, 0.032);
    hit.add(Math.min(dDome, dCuff), [24, 28, 38], 0.18, 5);
  } else if (hat === "toque_white") {
    const dBand = sdRoundedCylinder(sub3(pHead, v3(0, 0.188, 0)), 0.224, 0.020, 0.058);
    const dPuff = sdRoundedCylinder(sub3(pHead, v3(0, 0.312, 0)), 0.270, 0.088, 0.118);
    hit.add(Math.min(dBand, dPuff), [252, 250, 245], 0.15, 5);
  } else if (hat === "knight_helmet") {
    const dOuter = sdRoundedCylinder(sub3(pHead, v3(0, 0.06, -0.01)), 0.258, 0.075, 0.238);
    const dFaceCut = sdRoundBox(sub3(pHead, v3(0, -0.01, 0.21)), v3(0.17, 0.135, 0.15), 0.03);
    const dVisorTop = sdRoundBox(rotX(sub3(pHead, v3(0, 0.155, 0.22)), -0.35), v3(0.22, 0.05, 0.06), 0.012);
    const dPinL = sdRoundedCylinder(rotZ(sub3(pHead, v3(-0.258, 0.04, 0.02)), Math.PI / 2), 0.036, 0.008, 0.022);
    const dPinR = sdRoundedCylinder(rotZ(sub3(pHead, v3(0.258, 0.04, 0.02)), Math.PI / 2), 0.036, 0.008, 0.022);
    hit.add(Math.min(Math.max(dOuter, -dFaceCut), dVisorTop, dPinL, dPinR), [100, 116, 139], 0.15, 5);
    const dPlume = Math.min(
      sdTaperedCapsule(pHead, v3(0, 0.29, 0.06), v3(0, 0.44, -0.06), 0.056, 0.044),
      sdTaperedCapsule(pHead, v3(0, 0.44, -0.06), v3(0, 0.36, -0.28), 0.044, 0.018)
    );
    hit.add(dPlume, [220, 38, 38], 0.14, 5);
  } else if (hat === "fire_helmet") {
    const dDome = sdRoundedCylinder(sub3(pHead, v3(0, 0.17, 0)), 0.244, 0.076, 0.112);
    const dBackFlare = sdRoundBox(rotX(sub3(pHead, v3(0, 0.085, -0.14)), -0.22), v3(0.265, 0.022, 0.18), 0.014);
    const dShield = sdRoundBox(sub3(pHead, v3(0, 0.188, 0.225)), v3(0.068, 0.072, 0.020), 0.012);
    hit.add(Math.min(dDome, dBackFlare), [220, 38, 38], 0.12, 5);
    hit.add(dShield, [250, 204, 21], 0.10, 5);
  }
}

// ---------- Properly Oriented 3.18mm C-Claw Hand Props (Pitch-Compensated!) ----------
function evalClawPropSDF(hit, pClawCenter, propType, armPitch = 0) {
  if (!propType) return;
  if (propType === "mug") {
    // World-upright classic LEGO coffee mug with handle cleanly clipped inside C-claw!
    const q = rotX(pClawCenter, armPitch * 0.85);
    hit.add(sdRoundedCylinder(q, 0.034, 0.008, 0.078), [220, 38, 38], 0.12, 8);
    const pm = sub3(q, v3(0, 0.01, 0.135));
    const dBody = Math.max(
      sdRoundedCylinder(pm, 0.095, 0.016, 0.112),
      -sdRoundedCylinder(sub3(pm, v3(0, 0.06, 0)), 0.072, 0.008, 0.075)
    );
    hit.add(dBody, [220, 38, 38], 0.12, 8);
    hit.add(sdRoundedCylinder(sub3(pm, v3(0, 0.078, 0)), 0.072, 0.005, 0.016), [62, 32, 18], 0.18, 8);
  } else if (propType === "wrench") {
    const pw = rotX(pClawCenter, armPitch * 0.45);
    hit.add(sdRoundedCylinder(sub3(pw, v3(0, 0.08, 0)), 0.032, 0.008, 0.22), [148, 163, 184], 0.12, 8);
    const headP = sub3(pw, v3(0, 0.30, 0));
    const dJaw = Math.max(
      sdRoundedCylinder(rotX(headP, Math.PI / 2), 0.092, 0.012, 0.028),
      -sdRoundBox(sub3(headP, v3(0, 0.055, 0)), v3(0.042, 0.075, 0.06), 0.006)
    );
    hit.add(dJaw, [148, 163, 184], 0.12, 8);
  } else if (propType === "sword") {
    const ps = rotX(pClawCenter, armPitch * 0.52 - 0.12);
    hit.add(sdRoundedCylinder(ps, 0.032, 0.008, 0.10), [71, 85, 105], 0.15, 8);
    hit.add(sdSphere(sub3(ps, v3(0, -0.105, 0)), 0.042), [250, 204, 21], 0.12, 8);
    hit.add(sdRoundBox(sub3(ps, v3(0, 0.095, 0)), v3(0.145, 0.025, 0.036), 0.009), [250, 204, 21], 0.12, 8);
    hit.add(sdRoundBox(sub3(ps, v3(0, 0.42, 0)), v3(0.040, 0.31, 0.016), 0.007), [226, 232, 240], 0.09, 8);
  } else if (propType === "shield") {
    // Classic beveled triangular brick castle shield clipped cleanly on the knight's LEFT C-claw!
    const qs = rotY(rotX(sub3(pClawCenter, v3(0, 0.04, 0.11)), armPitch * 0.7), -0.25);
    const dShield = sdRoundBox(qs, v3(0.19, 0.24, 0.026), 0.016);
    if (dShield < hit.d) {
      let sCol = [100, 116, 139];
      if (Math.abs(qs.x) < 0.15 && Math.abs(qs.y) < 0.19 && qs.z > 0.01) {
        sCol = Math.abs(qs.x) < 0.032 || Math.abs(qs.y - 0.02) < 0.032 ? [250, 204, 21] : [220, 38, 38];
      }
      hit.add(dShield, sCol, 0.14, 8);
    }
  } else if (propType === "cleaver") {
    // Silver LEGO chef cleaver for Stop-Motion Brick Ramen ASMR!
    const pk = rotX(pClawCenter, armPitch * 0.75 - 0.25);
    hit.add(sdRoundedCylinder(pk, 0.030, 0.006, 0.09), [30, 41, 59], 0.18, 8);
    hit.add(sdRoundBox(sub3(pk, v3(0, 0.22, 0.045)), v3(0.014, 0.15, 0.088), 0.006), [226, 232, 240], 0.08, 8);
  } else if (propType === "separator") {
    // Iconic Bright Orange Brick Separator held proudly in the C-claw!
    const ps = rotZ(rotX(sub3(pClawCenter, v3(0, 0.04, 0.14)), armPitch * 0.75 + 0.35), -0.2);
    hit.add(sdRoundBox(ps, v3(0.085, 0.038, 0.26), 0.012), [249, 115, 22], 0.12, 8);
    hit.add(sdRoundBox(rotX(sub3(ps, v3(0, -0.022, 0.27)), 0.35), v3(0.082, 0.012, 0.095), 0.005), [249, 115, 22], 0.12, 8);
    hit.add(sdRoundedCylinder(sub3(ps, v3(0, 0.055, -0.10)), 0.052, 0.006, 0.026), [249, 115, 22], 0.11, 8);
  } else if (propType === "brick_2x2" || propType === "brick_cyan") {
    const col = propType === "brick_cyan" ? [14, 165, 233] : [220, 38, 38];
    const qb = rotX(sub3(pClawCenter, v3(0, 0.02, 0.13)), armPitch + 0.38);
    addStuddedBrick(hit, qb, v3(0, 0, 0), v3(0.145, 0.075, 0.145), col, 0.12, 8, true);
  } else if (propType === "brick_1x2_cyan") {
    const qb = rotX(sub3(pClawCenter, v3(0, 0.02, 0.12)), armPitch + 0.42);
    addStuddedBrick(hit, qb, v3(0, 0, 0), v3(0.15, 0.075, 0.085), [14, 165, 233], 0.12, 8, true);
  } else if (propType === "crystal") {
    const q = rotX(pClawCenter, armPitch * 0.78);
    hit.add(sdRoundedCylinder(q, 0.030, 0.006, 0.078), [148, 163, 184], 0.16, 8);
    const pk = sub3(q, v3(0, 0.09, 0.02));
    hit.add(sdTaperedCapsule(pk, v3(0, -0.02, 0), v3(0, 0.24, 0), 0.068, 0.012), [56, 189, 248], 0.04, 8);
    hit.add(sdTaperedCapsule(pk, v3(0, 0.0, 0), v3(0.095, 0.15, 0.02), 0.046, 0.010), [125, 211, 252], 0.04, 8);
    hit.add(sdTaperedCapsule(pk, v3(0, 0.0, 0), v3(-0.085, 0.14, -0.02), 0.044, 0.010), [56, 189, 248], 0.04, 8);
  } else if (propType === "flag") {
    // Counter-rotated flag so pole always points cleanly UP even when arm is cheering overhead!
    const pf = rotX(pClawCenter, armPitch);
    hit.add(sdRoundedCylinder(sub3(pf, v3(0, 0.22, 0)), 0.024, 0.006, 0.34), [226, 232, 240], 0.14, 8);
    hit.add(sdRoundBox(sub3(pf, v3(0.145, 0.45, 0)), v3(0.145, 0.092, 0.015), 0.006), [220, 38, 38], 0.14, 8);
  } else if (propType === "megaphone" || propType === "flashlight") {
    const pf = rotX(pClawCenter, armPitch + 1.50);
    hit.add(sdRoundedCylinder(pf, 0.034, 0.008, 0.11), [30, 41, 59], 0.15, 8);
    hit.add(sdRoundedCylinder(sub3(pf, v3(0, 0.11, 0)), 0.072, 0.014, 0.045), [51, 65, 85], 0.14, 8);
    hit.add(sdRoundedCylinder(sub3(pf, v3(0, 0.156, 0)), 0.058, 0.006, 0.012), propType === "flashlight" ? [254, 240, 138] : [226, 232, 240], propType === "flashlight" ? 0.03 : 0.14, 8);
  } else if (propType === "croissant") {
    const pc = rotY(rotX(sub3(pClawCenter, v3(0, 0.02, 0.09)), armPitch * 0.8), 0.35);
    const dCr = Math.min(
      sdRoundBox(pc, v3(0.085, 0.048, 0.060), 0.028),
      Math.min(sdRoundBox(rotY(sub3(pc, v3(-0.085, -0.005, 0.032)), 0.45), v3(0.062, 0.038, 0.046), 0.022), sdRoundBox(rotY(sub3(pc, v3(0.085, -0.005, 0.032)), -0.45), v3(0.062, 0.038, 0.046), 0.022))
    );
    hit.add(dCr, [245, 158, 11], 0.16, 8);
  } else if (propType === "brick_duck") {
    // Classic 6-brick yellow LEGO duck with the stolen cyan 2x2 brick on its head!
    const qd = rotX(sub3(pClawCenter, v3(0, 0.08, 0.14)), armPitch * 0.85);
    addStuddedBrick(hit, qd, v3(0, 0, 0), v3(0.11, 0.07, 0.14), [250, 204, 21], 0.13, 8, false);
    addStuddedBrick(hit, qd, v3(0, 0.13, 0.06), v3(0.085, 0.065, 0.085), [250, 204, 21], 0.13, 8, false);
    hit.add(sdRoundBox(sub3(qd, v3(0, 0.12, 0.17)), v3(0.065, 0.028, 0.055), 0.008), [249, 115, 22], 0.13, 8);
    addStuddedBrick(hit, qd, v3(0, 0.24, 0.06), v3(0.095, 0.05, 0.095), [14, 165, 233], 0.11, 8, true);
  }
}

// ---------- Canonical LEGO Minifigure SDF Evaluator ----------
export function evalMinifigSDF(pWorld, cfg = {}) {
  const {
    pos = v3(0, 0, 0),
    yaw = 0,
    roll = 0,
    bodyPitch = 0,
    waistPitch = 0,
    headYaw = 0,
    headPitch = 0,
    armLPitch = -0.10,
    armRPitch = -0.15,
    legLPitch = 0,
    legRPitch = 0,
    expression = "smile",
    gazeX = 0,
    gazeY = 0,
    brows = "",
    theme = "builder",
    customPalette = null,
    noAccessories = false,
    shortLegs = false,
    driftMode = "none",
    hasMug = false,
    handPropL = null,
    handPropR = null,
    backProp = null
  } = cfg;

  const basePal = getMinifigPreset(theme);
  const mergedPal = customPalette ? { ...basePal, ...customPalette } : basePal;
  const pal = noAccessories
    ? { ...mergedPal, hat: null, hairStyle: "bald", hairColor: null, defaultBackProp: null }
    : mergedPal;
  const effectiveBackProp = noAccessories ? null : backProp !== undefined && backProp !== null ? backProp : pal.defaultBackProp || null;

  let p = sub3(pWorld, pos);
  if (roll !== 0) p = add3(rotZ(sub3(p, v3(0, -0.82, 0)), -roll), v3(0, -0.82, 0));
  p = rotY(p, -yaw);
  if (bodyPitch !== 0) p = add3(rotX(sub3(p, v3(0, -0.78, 0)), -bodyPitch), v3(0, -0.78, 0));

  const hit = new SceneHit();
  const dBound = Math.hypot(p.x, p.y - 0.08, p.z) - 1.32;
  if (dBound > 0.18) {
    hit.d = dBound;
    return hit;
  }

  const isRobloxDrift = driftMode === "roblox-r6";
  const isVoxelDrift = driftMode === "minecraft-voxel";
  const isHumanDrift = driftMode === "human-fingers";

  const pWaist = rotX(sub3(p, v3(0, -0.15, 0)), -waistPitch);
  const pUpper = add3(pWaist, v3(0, -0.15, 0));

  // 1. Tapered Trapezoidal Torso with Crisp Vector-Quality Pad Prints
  const pTorso = sub3(pUpper, v3(0, 0.125, 0));
  const dTorso = isRobloxDrift
    ? sdRoundBox(pTorso, v3(0.34, 0.30, 0.165), 0.026)
    : isVoxelDrift
    ? sdRoundBox(pTorso, v3(0.30, 0.27, 0.155), 0.003)
    : sdTrapezoidTorso(pTorso, 0.312, 0.240, 0.262, 0.152, 0.020);

  if (dTorso < hit.d) {
    let col = pal.top;
    if (dTorso < 0.012 && pTorso.z > 0.115 && !isVoxelDrift) {
      const det = pal.details || [];
      const ink = [20, 24, 34];
      if (det.includes("collar_v") && pTorso.y > 0.175 && Math.abs(pTorso.x) < (pTorso.y - 0.15) * 0.95) col = pal.skin;
      if (det.includes("hivis_stripes")) {
        if (Math.abs(pTorso.y + 0.10) < 0.036) col = [236, 240, 246];
        else if (Math.abs(Math.abs(pTorso.x) - 0.13) < 0.032 && pTorso.y > -0.12) col = [236, 240, 246];
        else if (Math.abs(pTorso.x) < 0.014) col = ink;
        else if (Math.abs(pTorso.y + 0.10) < 0.044) col = ink;
      }
      if (det.includes("space_orbit")) {
        const rOrb = Math.hypot(pTorso.x * 0.85 + pTorso.y * 0.35, pTorso.y * 1.45 - pTorso.x * 0.45);
        const mPlanet = smoothstep(0.078, 0.068, Math.hypot(pTorso.x, pTorso.y - 0.02));
        const mRing = smoothstep(0.020, 0.012, Math.abs(rOrb - 0.145));
        const mShip = smoothstep(0.038, 0.028, Math.hypot(pTorso.x - 0.13, pTorso.y - 0.09));
        col = mixColor(col, [250, 204, 21], Math.max(mPlanet, mRing));
        col = mixColor(col, [220, 38, 38], mShip);
      }
      if (det.includes("chef_buttons")) {
        if (Math.abs(pTorso.x - 0.02) < 0.008 && pTorso.y < 0.14) col = [203, 213, 225];
        for (const by of [0.06, -0.04, -0.14]) {
          const bm = Math.max(smoothstep(0.021, 0.014, Math.hypot(pTorso.x - 0.068, pTorso.y - by)), smoothstep(0.021, 0.014, Math.hypot(pTorso.x + 0.068, pTorso.y - by)));
          col = mixColor(col, ink, bm);
        }
      }
      if (det.includes("neckerchief") && pTorso.y > 0.145 && Math.abs(pTorso.x) < 0.135 && pTorso.y > 0.23 - Math.abs(pTorso.x) * 0.65) {
        col = pal.accent || [220, 38, 38];
      }
      if (det.includes("police_badge")) {
        if (Math.abs(pTorso.x) < 0.024 && pTorso.y > -0.16 && pTorso.y < 0.21) col = [214, 222, 232];
        const sx = pTorso.x + 0.13;
        const sy = pTorso.y - 0.08;
        const ang = Math.atan2(sy, sx);
        if (Math.hypot(sx, sy) < 0.042 + 0.018 * Math.cos(ang * 5)) col = [250, 204, 21];
      }
      if (det.includes("stripes_horiz") && (Math.floor((pTorso.y + 0.5) / 0.085) & 1)) col = [241, 245, 249];
      if (det.includes("knight_crest")) {
        const ty = 0.14 - pTorso.y;
        if (ty >= 0 && ty <= 0.24 && Math.abs(pTorso.x) < 0.12 - Math.max(0, ty - 0.10) * 0.8) {
          col = Math.abs(pTorso.x) < 0.028 || Math.abs(pTorso.y - 0.02) < 0.025 ? [250, 204, 21] : [220, 38, 38];
        }
      }
      if (det.includes("pajama_buttons")) {
        if (Math.abs(pTorso.x) < 0.010 && pTorso.y < 0.20) col = [59, 130, 246];
        for (const by of [0.10, -0.02, -0.14]) {
          const bm = smoothstep(0.022, 0.014, Math.hypot(pTorso.x, pTorso.y - by));
          col = mixColor(col, [255, 255, 255], bm);
        }
      }
      if (det.includes("moon_badge")) {
        const d1 = Math.hypot(pTorso.x + 0.12, pTorso.y - 0.08);
        const d2 = Math.hypot(pTorso.x + 0.098, pTorso.y - 0.095);
        if (d1 < 0.056 && d2 > 0.042) col = [253, 224, 71];
      }
      if (det.includes("hoodie_neat")) {
        if (Math.abs(pTorso.x) < 0.010 && pTorso.y < 0.21) col = [col[0] * 0.72, col[1] * 0.72, col[2] * 0.72];
        if ((Math.abs(pTorso.x - 0.048) < 0.010 || Math.abs(pTorso.x + 0.048) < 0.010) && pTorso.y > 0.08 && pTorso.y < 0.22) col = [255, 255, 255];
        if (pTorso.y < -0.06 && pTorso.y > -0.19 && Math.abs(pTorso.x) < 0.16 && (Math.abs(pTorso.y + 0.06) < 0.012 || Math.abs(Math.abs(pTorso.x) - 0.16) < 0.012)) {
          col = [col[0] * 0.78, col[1] * 0.78, col[2] * 0.78];
        }
      }
      if (det.includes("belt") && pTorso.y < -0.20) {
        col = Math.abs(pTorso.x) < 0.048 ? [250, 204, 21] : ink;
      }
    }
    hit.add(dTorso, col, isRobloxDrift ? 0.34 : 0.14, 2);
  }

  // Back Accessories
  if ((effectiveBackProp === "air_tanks" || effectiveBackProp === "air_tanks_blue") && driftMode === "none") {
    const tCol = effectiveBackProp === "air_tanks_blue" ? [29, 78, 216] : [244, 246, 250];
    const ptL = sub3(pUpper, v3(-0.095, 0.17, -0.235));
    const ptR = sub3(pUpper, v3(0.095, 0.17, -0.235));
    hit.add(Math.min(sdRoundedCylinder(ptL, 0.078, 0.025, 0.19), sdRoundedCylinder(ptR, 0.078, 0.025, 0.19)), tCol, 0.13, 3);
    hit.add(sdRoundBox(sub3(pUpper, v3(0, 0.22, -0.19)), v3(0.14, 0.11, 0.05), 0.014), tCol, 0.15, 3);
  }

  // 2. Neck Post + 3. Head Cylinder + Headgear (tight vertical early-out!)
  if (pUpper.y > 0.12 || hit.d > 0.22) {
    hit.add(sdRoundedCylinder(sub3(pUpper, v3(0, 0.415, 0)), 0.104, 0.010, 0.052), pal.skin, 0.14, 4);

    const pHeadLocal = rotY(rotX(sub3(pUpper, v3(0, 0.625, 0)), -headPitch), -headYaw);
    const dHead = isVoxelDrift
      ? sdRoundBox(pHeadLocal, v3(0.23, 0.23, 0.23), 0.002)
      : isRobloxDrift
      ? sdRoundedCylinder(pHeadLocal, 0.225, 0.085, 0.215)
      : sdRoundedCylinder(pHeadLocal, 0.214, 0.046, 0.186);

    if (dHead < hit.d) {
      let hCol = pal.skin;
      if (isVoxelDrift) {
        const vx = Math.floor((pHeadLocal.x + 2) * 10);
        const vy = Math.floor((pHeadLocal.y + 2) * 10);
        const vz = Math.floor((pHeadLocal.z + 2) * 10);
        if ((vx + vy + vz) % 2 === 0) hCol = [hCol[0] - 32, hCol[1] - 32, hCol[2] - 20];
      }
      if (dHead < 0.012 && pHeadLocal.z > 0.08) {
        hCol = evalFaceDecal(pHeadLocal.x / 0.42, pHeadLocal.y / 0.37, expression, { gazeX, gazeY, brows }, hCol);
      }
      hit.add(dHead, hCol, isRobloxDrift ? 0.30 : 0.12, 4);
    }

    if (!isRobloxDrift && !isVoxelDrift && !pal.hat && (!pal.hairColor || pal.hairStyle === "bald")) {
      const pStud = sub3(pHeadLocal, v3(0, 0.214, 0));
      const dStudOuter = sdRoundedCylinder(pStud, 0.102, 0.009, 0.046);
      const dStudHollow = sdRoundedCylinder(sub3(pStud, v3(0, 0.028, 0)), 0.060, 0.005, 0.036);
      hit.add(Math.max(dStudOuter, -dStudHollow), pal.skin, 0.12, 4);
    }

    if (isHumanDrift) {
      hit.add(sdRoundBox(sub3(pHeadLocal, v3(0, -0.01, 0.245)), v3(0.036, 0.056, 0.070), 0.020), [242, 180, 140], 0.35, 4);
    }

    evalMinifigHeadgearSDF(hit, pHeadLocal, pal, driftMode);
  }

  // 4. Arms & C-Claws
  for (const side of [-1, 1]) {
    const pitch = side < 0 ? armLPitch : armRPitch;
    if (isRobloxDrift) {
      const pSh = sub3(pUpper, v3(side * 0.505, 0.31, 0));
      const pArmLoc = rotX(pSh, -pitch);
      hit.add(sdRoundBox(sub3(pArmLoc, v3(0, -0.19, 0)), v3(0.158, 0.32, 0.158), 0.024), pal.sleeve, 0.34, 6);
      hit.add(sdRoundBox(sub3(pArmLoc, v3(0, -0.45, 0)), v3(0.154, 0.065, 0.154), 0.020), pal.skin, 0.30, 7);
    } else {
      const pSh = sub3(pUpper, v3(side * 0.268, 0.285, 0));
      const pArmLoc = rotX(pSh, -pitch);
      const pElb = v3(side * 0.118, -0.205, 0.018);
      const pWristCuff = v3(side * 0.132, -0.395, 0.095);
      const pWristPeg = v3(side * 0.136, -0.448, 0.122);
      const pClaw = v3(side * 0.140, -0.505, 0.162);

      hit.add(Math.min(sdTaperedCapsule(pArmLoc, v3(0, 0, 0), pElb, 0.088, 0.080), sdTaperedCapsule(pArmLoc, pElb, pWristCuff, 0.080, 0.066)), pal.sleeve, 0.14, 6);
      hit.add(sdTaperedCapsule(pArmLoc, pWristCuff, pWristPeg, 0.048, 0.046), pal.skin, 0.12, 7);

      const pHandLocal = sub3(pArmLoc, pClaw);
      if (isHumanDrift) {
        let dFingers = sdRoundBox(pHandLocal, v3(0.085, 0.055, 0.045), 0.015);
        for (let f = -2; f <= 2; f++) dFingers = Math.min(dFingers, sdRoundBox(sub3(pHandLocal, v3(f * 0.036, -0.095, 0.01)), v3(0.013, 0.068, 0.014), 0.006));
        hit.add(dFingers, [242, 180, 140], 0.35, 7);
      } else {
        hit.add(sdMinifigCClaw(pHandLocal, side, 0), pal.skin, 0.12, 7);
      }

      if (driftMode === "none") {
        const activeProp = side < 0 ? handPropL : handPropR || (hasMug ? "mug" : null);
        evalClawPropSDF(hit, pHandLocal, activeProp, pitch);
      }
    }
  }

  // 5. T-Hip Divider + Dual Legs with Exact Sole Contact at y = -0.860!
  if (p.y < 0.08 || hit.d > 0.24) {
  if (isRobloxDrift) {
    for (const side of [-1, 1]) {
      const pitch = side < 0 ? legLPitch : legRPitch;
      const pHip = sub3(p, v3(side * 0.172, -0.16, 0));
      const pLegLoc = rotX(pHip, -pitch);
      hit.add(sdRoundBox(sub3(pLegLoc, v3(0, -0.35, 0)), v3(0.164, 0.35, 0.164), 0.024), pal.pants, 0.36, 9);
    }
  } else {
    hit.add(sdRoundBox(sub3(p, v3(0, -0.210, 0)), v3(0.308, 0.066, 0.152), 0.014), pal.hip, 0.15, 9);
    hit.add(sdRoundBox(sub3(p, v3(0, -0.340, 0)), v3(0.030, 0.105, 0.144), 0.007), pal.hip, 0.15, 9);

    const legH = shortLegs ? 0.215 : 0.278;
    const legCenterY = shortLegs ? -0.22 : -0.288;
    const toeY = shortLegs ? -0.39 : -0.515;

    for (const side of [-1, 1]) {
      const pitch = shortLegs ? 0 : side < 0 ? legLPitch : legRPitch;
      const pHipPivot = sub3(p, v3(side * 0.166, -0.285, 0));
      const pLegLoc = rotX(pHipPivot, -pitch);
      const dBarrel = sdRoundedCylinder(rotZ(pLegLoc, Math.PI / 2), 0.146, 0.012, 0.128);
      const dShaft = sdRoundBox(sub3(pLegLoc, v3(0, legCenterY, 0)), v3(0.130, legH, 0.148), 0.014);
      const dToe = sdRoundBox(sub3(pLegLoc, v3(0, toeY, 0.036)), v3(0.130, 0.060, 0.145), 0.012);
      hit.add(Math.min(dBarrel, dShaft, dToe), pal.pants, 0.15, 9);
    }
  }
  }

  return hit;
}

// ---------- Floor Surface Evaluator ----------
function evalFloorSurface(fp, floorStyle, col1, col2, phase = 0.5) {
  if (floorStyle === "roblox_smooth_grid") {
    const cell = 0.34;
    const gx = Math.floor(fp.x / cell);
    const gz = Math.floor(fp.z / cell);
    const fx = fp.x / cell - gx - 0.5;
    const fz = fp.z / cell - gz - 0.5;
    const base = (gx + gz) & 1 ? [182, 194, 210] : [168, 182, 198];
    return Math.abs(fx) > 0.468 || Math.abs(fz) > 0.468 ? [base[0] * 0.88, base[1] * 0.88, base[2] * 0.88] : base;
  }
  if (floorStyle === "smooth_tile_floor" || floorStyle === "wood_tile_bricks") {
    const plankW = 0.32;
    const row = Math.floor(fp.z / plankW);
    const fz = fp.z / plankW - row;
    const stagger = (row & 1) * 0.64;
    const colIdx = Math.floor((fp.x + stagger) / 1.28);
    const fx = (fp.x + stagger) / 1.28 - colIdx;
    const isSeam = fz < 0.038 || fz > 0.962 || fx < 0.018 || fx > 0.982;
    const base = (row + colIdx) & 1 ? col1 : col2;
    return isSeam ? [base[0] * 0.76, base[1] * 0.76, base[2] * 0.76] : base;
  }
  if (floorStyle === "checker_tile_bricks" || floorStyle === "workbench_plate") {
    const sz = STUD_PITCH * 2;
    const gx = Math.floor(fp.x / sz);
    const gz = Math.floor(fp.z / sz);
    const fx = fp.x / sz - gx;
    const fz = fp.z / sz - gz;
    const isGrout = fx < 0.030 || fx > 0.970 || fz < 0.030 || fz > 0.970;
    const base = (gx + gz) & 1 ? col1 : col2;
    return isGrout ? [base[0] * 0.80, base[1] * 0.80, base[2] * 0.80] : base;
  }
  if (floorStyle === "lava_studs") {
    const w = Math.sin(fp.x * 3.8 + phase * 6.28) + Math.cos(fp.z * 3.4 - phase * 6.28);
    if (w > 0.65) return [254, 240, 138];
    if (w > -0.25) return [249, 115, 22];
    return [185, 28, 28];
  }
  const gx = Math.floor(fp.x / STUD_PITCH);
  const gz = Math.floor((fp.z + STUD_PITCH * 0.5) / STUD_PITCH);
  const fx = fp.x / STUD_PITCH - gx - 0.5;
  const fz = fp.z / STUD_PITCH - gz;
  const r = Math.hypot(fx, fz);
  const base = (gx + gz) & 1 ? col1 : col2;
  if (r < 0.34 && (Math.abs(fp.x) > 2.6 || Math.abs(fp.z) > 2.6)) {
    return [clamp(base[0] * 1.08, 0, 255), clamp(base[1] * 1.08, 0, 255), clamp(base[2] * 1.08, 0, 255)];
  }
  if (r > 0.29 && r < 0.38) return [base[0] * 0.88, base[1] * 0.88, base[2] * 0.88];
  return base;
}

// ---------- Analytical Studio Skybox + Softbox Reflection + ACES Filmic Tonemap ----------
function evalStudioSky(rd, bgTop, bgBot, skyMode = "studio") {
  const t = clamp(0.5 - rd.y * 0.85, 0, 1);
  let r = mix(bgTop[0], bgBot[0], t);
  let g = mix(bgTop[1], bgBot[1], t);
  let b = mix(bgTop[2], bgBot[2], t);

  if (skyMode === "space") {
    // Deep space nebula glow + crisp pinprick starfield!
    const neb = Math.exp(-Math.pow(rd.y - 0.12, 2) * 9.0) * 0.35;
    r += 24 * neb;
    g += 46 * neb;
    b += 86 * neb;
    const sx = Math.floor((rd.x + 2) * 95);
    const sy = Math.floor((rd.y + 2) * 95);
    const h = Math.sin(sx * 127.1 + sy * 311.7) * 43758.5453;
    const star = h - Math.floor(h);
    if (star > 0.992 && rd.y > -0.05) {
      const bright = (star - 0.992) * 125;
      r = clamp(r + 220 * bright, 0, 255);
      g = clamp(g + 235 * bright, 0, 255);
      b = clamp(b + 255 * bright, 0, 255);
    }
  } else if (skyMode === "volcanic") {
    const glow = Math.exp(-Math.pow(rd.y + 0.08, 2) * 8.0);
    r = clamp(r + 95 * glow, 0, 255);
    g = clamp(g + 38 * glow, 0, 255);
    b = clamp(b + 10 * glow, 0, 255);
  } else {
    // Subtle overhead studio softbox falloff so studio backdrops feel genuinely photographed
    const soft = Math.exp(-rd.x * rd.x * 1.4 - Math.pow(rd.y - 0.25, 2) * 1.8) * 16;
    r = clamp(r + soft, 0, 255);
    g = clamp(g + soft, 0, 255);
    b = clamp(b + soft * 0.95, 0, 255);
  }
  return [r, g, b];
}

function sampleSoftboxIBL(R, rough) {
  // Analytical rectangular overhead & key-side studio softbox reflection for glossy ABS plastic!
  const kKey = smoothstep(0.66 - rough * 0.4, 0.92, R.x * 0.56 + R.y * 0.70 + R.z * 0.44);
  const kTop = smoothstep(0.76 - rough * 0.3, 0.95, R.y) * 0.65;
  const kRim = smoothstep(0.74 - rough * 0.3, 0.94, -R.x * 0.68 + R.y * 0.45 - R.z * 0.56) * 0.45;
  return (kKey * 0.85 + kTop + kRim) * clamp(1.15 - rough * 3.2, 0.08, 1.0);
}

function acesToneChannel(x) {
  // Exposure-calibrated ACES filmic curve: bright vibrant LEGO primaries + clean studio skies + smooth glossy highlight roll-off
  const lin = Math.max(0, (x / 255) * 1.38);
  const mapped = (lin * (2.51 * lin + 0.03)) / (lin * (2.43 * lin + 0.59) + 0.14);
  return clamp(Math.pow(clamp(mapped, 0, 1), 1 / 1.08) * 255, 0, 255);
}

export function render3DViewport(width, height, rawSceneFn, camCfg = {}) {
  const buf = new Uint8Array(width * height * 4);
  const depthBuf = new Float32Array(width * height);
  const matBuf = new Uint8Array(width * height);

  const ro = camCfg.ro || v3(0, 0.30, 3.15);
  const ta = camCfg.ta || v3(0, 0.06, 0);
  const fov = camCfg.fov || 1.9;
  const bgTop = camCfg.bgTop || [147, 197, 253];
  const bgBot = camCfg.bgBot || [240, 249, 255];
  const skyMode = camCfg.skyMode || "studio";
  const floorY = camCfg.floorY === undefined ? -0.86 : camCfg.floorY;
  const floorStyle = camCfg.floorStyle || "studded_baseplate";
  const floorPhase = camCfg.phase ?? 0.5;
  const floorColor1 = camCfg.floorColor1 || [74, 184, 92];
  const floorColor2 = camCfg.floorColor2 || [66, 174, 84];
  const studColor = camCfg.studColor || floorColor1;
  const footZones = camCfg.footZones || null;
  const bounceCol = camCfg.bounceColor || floorColor1;
  const focusDist = camCfg.focusDist ?? len3(sub3(ta, ro));
  const enableBokeh = camCfg.bokeh !== false && width >= 220;
  const aaMode = camCfg.aaMode || (camCfg.fastAA ? "fast" : "adaptive");

  const sceneFn =
    floorY !== null && floorStyle !== "roblox_smooth_grid" && floorStyle !== "smooth_tile_floor"
      ? (p) => {
          const hit = rawSceneFn(p);
          addBaseplateStuds(hit, p, floorY, studColor, { floorStyle, phase: floorPhase, footZones });
          return hit;
        }
      : rawSceneFn;

  const fw = norm3(sub3(ta, ro));
  const rt = norm3(cross3(fw, v3(0, 1, 0)));
  const up = cross3(rt, fw);

  const keyLight = norm3(v3(0.56, 0.84, 0.64));
  const fillLight = norm3(v3(-0.68, 0.40, 0.54));
  const rimLight = norm3(v3(-0.52, 0.60, -0.74));
  const maxSteps = camCfg.maxSteps || 44;

  const calcNormal = (p, centerDist) => {
    const e = 0.0022;
    const d0 = centerDist ?? sceneFn(p).d;
    return norm3(v3(sceneFn(v3(p.x + e, p.y, p.z)).d - d0, sceneFn(v3(p.x, p.y + e, p.z)).d - d0, sceneFn(v3(p.x, p.y, p.z + e)).d - d0));
  };

  const calcSoftShadow = (orig, dir) => {
    const h1 = sceneFn(add3(orig, mul3(dir, 0.10))).d;
    const h2 = sceneFn(add3(orig, mul3(dir, 0.26))).d;
    return clamp(0.48 + 0.52 * clamp(Math.min(h1 * 9.0, h2 * 4.5), 0, 1), 0.48, 1.0);
  };

  const calcAO = (pos, N) => {
    const a1 = sceneFn(add3(pos, mul3(N, 0.038))).d / 0.038;
    const a2 = sceneFn(add3(pos, mul3(N, 0.115))).d / 0.115;
    return clamp(0.56 + 0.44 * clamp(a1 * 0.6 + a2 * 0.4, 0, 1), 0.52, 1.0);
  };

  const tracePixel = (fx, fy) => {
    const nx = ((2 * fx) / width - 1) * (width / height);
    const ny = 1 - (2 * fy) / height;
    const rd = norm3(add3(add3(mul3(rt, nx), mul3(up, ny)), mul3(fw, fov)));

    const sky = evalStudioSky(rd, bgTop, bgBot, skyMode);
    let r = sky[0];
    let g = sky[1];
    let b = sky[2];
    let depth = 12.0;
    let matId = 0;

    const ocx = ro.x;
    const ocy = ro.y - 0.05;
    const ocz = ro.z;
    const bSphere = ocx * rd.x + ocy * rd.y + ocz * rd.z;
    const cSphere = ocx * ocx + ocy * ocy + ocz * ocz - 4.7 * 4.7;
    const disc = bSphere * bSphere - cSphere;

    let t = disc > 0 ? Math.max(0.2, -bSphere - Math.sqrt(disc)) : 99.0;
    let tMax = disc > 0 ? Math.min(9.8, -bSphere + Math.sqrt(disc)) : 0.0;
    let tf = -1;
    if (floorY !== null && rd.y < -0.001) {
      tf = (floorY - ro.y) / rd.y;
      if (tf > 0 && tf < tMax) tMax = tf + 0.01;
    }

    let hit = null;
    if (disc > 0 && tMax > 0.2) {
      for (let step = 0; step < maxSteps; step++) {
        if (t > tMax) break;
        const pos = add3(ro, mul3(rd, t));
        const res = sceneFn(pos);
        if (res.d < 0.0040) {
          hit = { pos, res, t };
          break;
        }
        t += floorY !== null && pos.y < floorY + 0.11 && Math.abs(pos.x) < 2.65 && Math.abs(pos.z) < 2.65 ? Math.min(res.d, 0.095) : res.d;
      }
    }

    if (hit && (tf <= 0 || hit.t <= tf)) {
      depth = hit.t;
      matId = hit.res.id;
      const rough = hit.res.roughness ?? 0.15;
      if (rough <= 0.05) {
        // Glowing translucent LEGO polycarbonate piece
        const base = hit.res.color;
        r = base[0] * 1.18 + 26;
        g = base[1] * 1.18 + 26;
        b = base[2] * 1.18 + 26;
      } else if (hit.res.id === 19) {
        const sh = calcSoftShadow(v3(hit.pos.x, hit.pos.y, hit.pos.z + 0.03), keyLight);
        const wallLit = 0.56 + 0.46 * sh;
        const base = hit.res.color;
        r = base[0] * wallLit;
        g = base[1] * wallLit;
        b = base[2] * wallLit;
      } else {
        const N = calcNormal(hit.pos, hit.res.d);
        const V = mul3(rd, -1);
        const sh = dot3(N, keyLight) > 0 ? calcSoftShadow(add3(hit.pos, mul3(N, 0.014)), keyLight) : 0.46;
        const ao = calcAO(hit.pos, N);

        const keyDiff = Math.max(0, dot3(N, keyLight)) * sh;
        const fillDiff = Math.max(0, dot3(N, fillLight)) * 0.30;
        const skyAmb = 0.36 + 0.16 * (0.5 + 0.5 * N.y);
        const bounceAmt = Math.max(0, -N.y) * 0.16 * ao;
        const lighting = (skyAmb + keyDiff * 0.72 + fillDiff) * ao;

        // Dual-lobe glossy ABS clearcoat + analytical studio softbox reflection!
        const H = norm3(add3(keyLight, V));
        const ndh = Math.max(0, dot3(N, H));
        const specTight = Math.pow(ndh, rough < 0.18 ? 84 : 32) * (rough < 0.18 ? 0.52 : 0.20) * sh;
        const specBroad = Math.pow(ndh, 14) * (rough < 0.18 ? 0.15 : 0.08) * sh;

        const ndv = Math.max(0, dot3(N, V));
        const R = sub3(rd, mul3(N, 2 * dot3(rd, N)));
        const fresnel = 0.04 + 0.96 * Math.pow(1 - ndv, 4.0);
        const softbox = sampleSoftboxIBL(R, rough) * (0.28 + 0.72 * fresnel) * sh;
        const rim = Math.pow(1 - ndv, 3.0) * Math.max(0, dot3(N, rimLight)) * 0.34;

        const base = hit.res.color;
        const specTotal = (specTight + specBroad + softbox * 0.58) * 255;
        r = base[0] * lighting + bounceCol[0] * bounceAmt + specTotal + 250 * rim;
        g = base[1] * lighting + bounceCol[1] * bounceAmt + specTotal * 0.99 + 248 * rim;
        b = base[2] * lighting + bounceCol[2] * bounceAmt + specTotal * 0.97 + 255 * rim;
      }
    } else if (tf > 0 && tf < 14.5 && floorY !== null) {
      depth = tf;
      matId = 13;
      const fp = add3(ro, mul3(rd, tf));
      const tileCol = evalFloorSurface(fp, floorStyle, floorColor1, floorColor2, floorPhase);
      const floorShadow =
        floorStyle === "lava_studs" || tf > 5.0
          ? 1.0
          : Math.abs(fp.x) < 2.2 && Math.abs(fp.z) < 2.0
          ? calcSoftShadow(v3(fp.x, floorY + 0.024, fp.z), keyLight)
          : 1.0;
      const floorSpec = floorStyle === "lava_studs" ? 0 : Math.pow(Math.max(0, dot3(v3(0, 1, 0), norm3(add3(keyLight, mul3(rd, -1))))), 32) * 24 * floorShadow;
      const fade = Math.exp(-0.042 * tf * tf);
      r = mix(r, tileCol[0] * (0.98 * floorShadow) + floorSpec, fade);
      g = mix(g, tileCol[1] * (0.98 * floorShadow) + floorSpec, fade);
      b = mix(b, tileCol[2] * (0.98 * floorShadow) + floorSpec, fade);
    }

    return [r, g, b, depth, matId];
  };

  // Pass 1: Primary linear HDR pass
  const hdr = new Float32Array(width * height * 3);
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const [r, g, b, d, id] = tracePixel(px + 0.5, py + 0.5);
      const p = py * width + px;
      hdr[p * 3] = r;
      hdr[p * 3 + 1] = g;
      hdr[p * 3 + 2] = b;
      depthBuf[p] = d;
      matBuf[p] = id;
    }
  }

  // Pass 2: Fast Edge-Aware Supersampling AA (only true silhouettes & sharp print edges!)
  if (aaMode !== "off") {
    const offsets = aaMode === "fast" ? [[0.28, 0.28]] : [[0.25, 0.25], [0.75, 0.75]];
    const invCount = 1 / (1 + offsets.length);
    for (let py = 1; py < height - 1; py++) {
      for (let px = 1; px < width - 1; px++) {
        const p = py * width + px;
        const id = matBuf[p];
        const r0 = hdr[p * 3];
        const g0 = hdr[p * 3 + 1];
        const b0 = hdr[p * 3 + 2];
        const pL = p - 1;
        const pT = p - width;
        const maxDiff = Math.max(
          Math.abs(r0 - hdr[pL * 3]),
          Math.abs(g0 - hdr[pL * 3 + 1]),
          Math.abs(b0 - hdr[pL * 3 + 2]),
          Math.abs(r0 - hdr[pT * 3]),
          Math.abs(g0 - hdr[pT * 3 + 1]),
          Math.abs(b0 - hdr[pT * 3 + 2])
        );
        if (id !== matBuf[pL] || id !== matBuf[pT] || maxDiff > 26) {
          let sr = r0;
          let sg = g0;
          let sb = b0;
          for (let k = 0; k < offsets.length; k++) {
            const s = tracePixel(px + offsets[k][0], py + offsets[k][1]);
            sr += s[0];
            sg += s[1];
            sb += s[2];
          }
          hdr[p * 3] = sr * invCount;
          hdr[p * 3 + 1] = sg * invCount;
          hdr[p * 3 + 2] = sb * invCount;
        }
      }
    }
  }

  // Pass 3: Subtle 50mm f/2.8 Macro Tabletop Depth-of-Field Bokeh on Far Background Only
  let finalHdr = hdr;
  if (enableBokeh) {
    finalHdr = new Float32Array(hdr);
    const farStart = focusDist + 1.05;
    for (let py = 2; py < height - 2; py++) {
      for (let px = 2; px < width - 2; px++) {
        const p = py * width + px;
        const cd = depthBuf[p];
        if (cd <= farStart) continue;
        const blurAmt = clamp((cd - farStart) * 0.45, 0, 1);
        const rad = blurAmt > 0.55 ? 2 : 1;
        let ar = hdr[p * 3];
        let ag = hdr[p * 3 + 1];
        let ab = hdr[p * 3 + 2];
        let wSum = 1.0;
        const taps = [
          [-rad, 0],
          [rad, 0],
          [0, -rad],
          [0, rad],
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1]
        ];
        for (let k = 0; k < taps.length; k++) {
          const np = (py + taps[k][1]) * width + (px + taps[k][0]);
          if (depthBuf[np] > farStart - 0.15) {
            ar += hdr[np * 3];
            ag += hdr[np * 3 + 1];
            ab += hdr[np * 3 + 2];
            wSum += 1.0;
          }
        }
        finalHdr[p * 3] = mix(hdr[p * 3], ar / wSum, blurAmt * 0.85);
        finalHdr[p * 3 + 1] = mix(hdr[p * 3 + 1], ag / wSum, blurAmt * 0.85);
        finalHdr[p * 3 + 2] = mix(hdr[p * 3 + 2], ab / wSum, blurAmt * 0.85);
      }
    }
  }

  // Pass 4: ACES Filmic Tone Mapping + Subtle Warm Tabletop Studio Vignette
  for (let py = 0; py < height; py++) {
    const vy = (py / height - 0.5) * 2;
    for (let px = 0; px < width; px++) {
      const vx = (px / width - 0.5) * 2;
      const vig = 1.0 - clamp((vx * vx + vy * vy) * 0.065, 0, 0.18);
      const p = py * width + px;
      const i = p * 4;
      buf[i] = Math.round(acesToneChannel(finalHdr[p * 3] * vig));
      buf[i + 1] = Math.round(acesToneChannel(finalHdr[p * 3 + 1] * vig));
      buf[i + 2] = Math.round(acesToneChannel(finalHdr[p * 3 + 2] * vig));
      buf[i + 3] = 255;
    }
  }

  return buf;
}

// ---------- Zero-Dependency PNG Encoder ----------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
export function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, rowStart + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([signature, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
}

// ---------- Authentic AFOL / Brickfilm Architectural & Prop Builders ----------
function addBrickWallBackdrop(hit, p, wallCol = [226, 232, 240], trimCol = [203, 213, 225]) {
  if (p.z - (-0.75) > hit.d) return;
  const dWall = sdRoundBox(sub3(p, v3(0, 0.35, -1.08)), v3(2.9, 1.65, 0.06), 0.01);
  if (dWall < hit.d) {
    const row = Math.floor((p.y + 4) / 0.22);
    const fy = (p.y + 4) / 0.22 - row;
    const stagger = (row & 1) * 0.32;
    const fx = (((p.x + stagger + 4) / 0.64) % 1 + 1) % 1;
    const isSeam = fy < 0.045 || fx < 0.025;
    const base = p.y < -0.22 ? trimCol : wallCol;
    hit.add(dWall, isSeam ? [base[0] * 0.80, base[1] * 0.80, base[2] * 0.80] : base, 0.24, 19);
  }
}

function addBrickSeparator(hit, p, center, tiltZ = 0.0, scale = 1.0) {
  // Iconic Bright Orange LEGO Brick Separator (wedge nose + angled spine + top 2-stud grip!)
  const q0 = mul3(sub3(p, center), 1 / scale);
  if ((len3(q0) - 0.72) * scale > hit.d) return;
  const q = rotZ(q0, tiltZ);
  const ORANGE = [249, 115, 22];
  // Main angled handle body
  hit.add(sdRoundBox(rotZ(sub3(q, v3(0.14, 0.04, 0)), 0.14), v3(0.32, 0.048, 0.125), 0.014) * scale, ORANGE, 0.12, 26);
  // Thin pry-wedge tip on the left (-X)
  hit.add(sdRoundBox(rotZ(sub3(q, v3(-0.24, -0.025, 0)), -0.18), v3(0.16, 0.014, 0.122), 0.005) * scale, ORANGE, 0.11, 26);
  // Iconic raised grip ridges + 2 stud-grip cylinders on top!
  for (const sx of [-0.04, 0.12]) {
    hit.add(sdRoundedCylinder(sub3(q, v3(sx, 0.095, 0)), 0.068, 0.008, 0.032) * scale, ORANGE, 0.11, 26);
  }
  hit.add(sdRoundedCylinder(sub3(q, v3(0.30, 0.06, 0)), 0.045, 0.008, 0.062) * scale, [234, 88, 12], 0.14, 26);
}

function addBrickSportsCar(hit, p, center, stages = 4) {
  const q = sub3(p, center);
  if (len3(q) - 0.95 > hit.d) return;
  // Stage 1: Black chassis plate + 4 wheels
  addStuddedBrick(hit, q, v3(0, -0.16, 0), v3(0.52, 0.055, 0.28), [30, 41, 59], 0.16, 40, stages < 2);
  for (const wx of [-0.32, 0.32]) {
    for (const wz of [-0.28, 0.28]) {
      hit.add(sdRoundedCylinder(rotX(sub3(q, v3(wx, -0.22, wz)), Math.PI / 2), 0.115, 0.02, 0.042), [20, 24, 32], 0.38, 41);
      hit.add(sdRoundedCylinder(rotX(sub3(q, v3(wx, -0.22, wz + (wz > 0 ? 0.022 : -0.022))), Math.PI / 2), 0.058, 0.008, 0.025), [226, 232, 240], 0.12, 41);
    }
  }
  // Stage 2: Bright Red brick body + white racing stripe
  if (stages >= 2) {
    addStuddedBrick(hit, q, v3(0, -0.04, 0), v3(0.50, 0.085, 0.26), [220, 38, 38], 0.12, 42, stages < 3);
    hit.add(sdRoundBox(sub3(q, v3(0.50, -0.04, 0.14)), v3(0.025, 0.042, 0.055), 0.008), [254, 240, 138], 0.04, 42);
    hit.add(sdRoundBox(sub3(q, v3(0.50, -0.04, -0.14)), v3(0.025, 0.042, 0.055), 0.008), [254, 240, 138], 0.04, 42);
  }
  // Stage 3: Translucent blue windshield + white roof
  if (stages >= 3) {
    hit.add(sdRoundBox(rotZ(sub3(q, v3(0.08, 0.11, 0)), -0.35), v3(0.14, 0.095, 0.22), 0.015), [125, 211, 252], 0.05, 43);
    addStuddedBrick(hit, q, v3(-0.10, 0.15, 0), v3(0.20, 0.055, 0.22), [248, 250, 252], 0.13, 43, true);
  }
  // Stage 4: Rear brick spoiler wing!
  if (stages >= 4) {
    hit.add(sdRoundBox(sub3(q, v3(-0.44, 0.14, 0)), v3(0.065, 0.025, 0.28), 0.008), [250, 204, 21], 0.12, 44);
    hit.add(sdRoundBox(sub3(q, v3(-0.44, 0.06, -0.16)), v3(0.025, 0.07, 0.025), 0.006), [30, 41, 59], 0.16, 44);
    hit.add(sdRoundBox(sub3(q, v3(-0.44, 0.06, 0.16)), v3(0.025, 0.07, 0.025), 0.006), [30, 41, 59], 0.16, 44);
  }
}

function addInstructionBooklet(hit, p, center) {
  const q = rotY(sub3(p, center), 0.28);
  if (len3(q) - 0.55 > hit.d) return;
  const dBook = sdRoundBox(q, v3(0.26, 0.018, 0.18), 0.008);
  if (dBook < hit.d) {
    let col = [248, 250, 252];
    if (q.y > 0.008) {
      if (Math.abs(q.x) < 0.014) col = [148, 163, 184];
      else if (Math.abs(q.x + 0.13) < 0.08 && Math.abs(q.z) < 0.08) col = [220, 38, 38];
      else if (Math.abs(q.x - 0.12) < 0.09 && Math.abs(q.z + 0.03) < 0.06) col = [56, 189, 248];
    }
    hit.add(dBook, col, 0.22, 45);
  }
}

function addClassicSpaceShip(hit, p, center, phase = 0.5, thrust = false) {
  const q0 = sub3(p, center);
  if (len3(q0) - 1.15 > hit.d) return;
  const q = rotY(rotX(q0, thrust ? -0.38 : 0.0), -0.58);
  // Classic 1979 Blue & Light-Gray Wing-Jet Spaceship with iconic Trans-Yellow canopy!
  addStuddedBrick(hit, q, v3(0, 0, 0), v3(0.24, 0.095, 0.52), [29, 78, 216], 0.13, 60, true);
  // Swept classic gray delta wings
  addStuddedBrick(hit, q, v3(-0.40, -0.02, -0.08), v3(0.28, 0.042, 0.34), [203, 213, 225], 0.14, 61, true);
  addStuddedBrick(hit, q, v3(0.40, -0.02, -0.08), v3(0.28, 0.042, 0.34), [203, 213, 225], 0.14, 61, true);
  // Iconic Trans-Yellow cockpit canopy!
  hit.add(sdRoundBox(rotX(sub3(q, v3(0, 0.16, 0.14)), 0.28), v3(0.17, 0.11, 0.24), 0.022), [250, 204, 21], 0.04, 62);
  // Twin rear thruster bells + glowing Trans-Orange brick flame cones!
  for (const tx of [-0.14, 0.14]) {
    hit.add(sdRoundedCylinder(rotX(sub3(q, v3(tx, 0.0, -0.58)), Math.PI / 2), 0.085, 0.012, 0.085), [71, 85, 105], 0.18, 63);
    if (thrust) {
      const fLen = 0.34 + Math.sin(phase * Math.PI * 10 + tx * 5) * 0.06;
      hit.add(sdTaperedCapsule(sub3(q, v3(tx, 0, -0.66)), v3(0, 0, 0), v3(0, 0, -fLen), 0.082, 0.015), [249, 115, 22], 0.03, 64);
      hit.add(sdTaperedCapsule(sub3(q, v3(tx, 0, -0.66)), v3(0, 0, 0), v3(0, 0, -fLen * 0.62), 0.052, 0.012), [254, 240, 138], 0.03, 64);
    }
  }
}

function addBrickDragonFacingLeft(hit, p, center, phase = 0.5, scale = 1.0, breathingFire = true) {
  // Rebuilt AFOL Brick-Built Castle Dragon clearly facing LEFT (-X) toward the Castle Knight!
  const q0 = mul3(sub3(p, center), 1 / scale);
  if ((len3(q0) - 1.15) * scale > hit.d) return;
  const q = rotY(q0, 0.22); // slight 3/4 turn toward camera while clearly facing the knight on -X!

  // Studded Emerald Green Brick Torso + Tail
  addStuddedBrick(hit, q, v3(0.12, -0.02, 0), v3(0.24, 0.14, 0.16), [22, 163, 74], 0.14, 53, true);
  addStuddedBrick(hit, q, v3(0.42, -0.06, -0.02), v3(0.16, 0.08, 0.09), [21, 128, 61], 0.14, 53, true);
  // Brick Neck + Stepped Dragon Snout facing LEFT (-X)
  addStuddedBrick(hit, q, v3(-0.14, 0.12, 0.02), v3(0.11, 0.11, 0.11), [22, 163, 74], 0.14, 53, false);
  const ph = sub3(q, v3(-0.32, 0.22, 0.04));
  // Upper stepped snout with bright yellow 1x1 stud eyes + white fangs + gold horn slopes!
  addStuddedBrick(hit, ph, v3(0, 0.04, 0), v3(0.20, 0.075, 0.12), [34, 197, 94], 0.13, 53, true);
  // Glowing yellow 1x1 round eye studs on sides of head
  hit.add(sdRoundedCylinder(rotX(sub3(ph, v3(-0.02, 0.06, 0.125)), Math.PI / 2), 0.042, 0.008, 0.018) * scale, [254, 240, 138], 0.04, 53);
  hit.add(sdRoundedCylinder(rotX(sub3(ph, v3(-0.02, 0.06, 0.135)), Math.PI / 2), 0.020, 0.004, 0.014) * scale, [15, 23, 42], 0.14, 53);
  // Gold horn slopes sweeping back
  hit.add(sdTaperedCapsule(ph, v3(0.10, 0.11, 0.07), v3(0.24, 0.22, 0.10), 0.036, 0.010) * scale, [250, 204, 21], 0.12, 53);
  hit.add(sdTaperedCapsule(ph, v3(0.10, 0.11, -0.07), v3(0.24, 0.22, -0.10), 0.036, 0.010) * scale, [250, 204, 21], 0.12, 53);
  // Hinged Lower Brick Jaw angled down
  const pJaw = rotZ(sub3(ph, v3(-0.04, -0.07, 0)), 0.34);
  hit.add(sdRoundBox(pJaw, v3(0.17, 0.035, 0.10), 0.010) * scale, [21, 128, 61], 0.14, 53);
  // Multi-stud Translucent Orange & Yellow Brick Flame Stream blasting LEFT toward the knight!
  if (breathingFire) {
    for (let k = 0; k < 4; k++) {
      const fx = -0.26 - k * 0.12 - ((phase * 0.25) % 0.12);
      const fy = -0.02 + Math.sin(phase * 12 + k * 1.7) * 0.03;
      const rad = 0.068 - k * 0.010;
      hit.add(sdSphere(sub3(ph, v3(fx, fy, 0)), rad) * scale, k % 2 === 0 ? [249, 115, 22] : [254, 240, 138], 0.03, 54);
    }
  }
  // Articulated Crimson Brick Wings flapping dynamically!
  const flap = Math.sin(phase * Math.PI * 6) * 0.42;
  const pwBack = rotX(sub3(q, v3(0.14, 0.22, -0.22)), -0.35 - flap);
  const pwFront = rotX(sub3(q, v3(0.14, 0.22, 0.22)), 0.35 + flap);
  hit.add(Math.min(sdRoundBox(pwBack, v3(0.22, 0.20, 0.022), 0.008), sdRoundBox(pwFront, v3(0.22, 0.20, 0.022), 0.008)) * scale, [220, 38, 38], 0.14, 53);
}

// ---------- SIX 100% AUTHENTIC AFOL / LEGO COMMUNITY BRICKFILM SCENES ----------

/** 1. Stepping on a 2x4 Red Brick (深夜踩乐高痛击 — Universal LEGO #1 Meme!) */
export function buildSteppingOnBrickScene(shotIndex, phase = 0.5) {
  const isNight = shotIndex < 2;
  const camBase = {
    fov: 1.88,
    bgTop: isNight ? [30, 41, 78] : [71, 85, 138],
    bgBot: isNight ? [71, 85, 118] : [148, 163, 200],
    floorY: -0.86,
    floorStyle: "wood_tile_bricks",
    floorColor1: [204, 152, 98],
    floorColor2: [186, 136, 84],
    studColor: [204, 152, 98]
  };
  const stepX = shotIndex === 0 ? mix(-0.46, -0.14, phase) : shotIndex === 3 ? -0.18 : 0.04;
  const launchY = shotIndex === 2 ? Math.sin(smoothstep(0, 1, phase) * Math.PI) * 0.34 + 0.08 : shotIndex === 3 ? 0.02 : 0;
  const footZones = shotIndex < 2 ? [{ x: stepX, z: 0.06, yaw: 0.28 }] : [];

  return {
    cam: {
      ...camBase,
      ro: shotIndex === 1 ? v3(0.32, 0.04, 2.52) : shotIndex === 2 ? v3(0, 0.36, 3.12) : v3(-0.14, 0.30, 2.94),
      ta: shotIndex === 1 ? v3(0.06, -0.18, 0.12) : v3(0, 0.04, 0.04),
      footZones
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      const tiptoe = Math.sin(phase * Math.PI * 4) * 0.36;
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(stepX, launchY, 0.06),
          yaw: shotIndex === 3 ? 0.08 : 0.28,
          bodyPitch: shotIndex === 1 ? -0.10 : 0,
          roll: shotIndex === 3 ? 1.42 : shotIndex === 2 ? Math.sin(phase * Math.PI * 6) * 0.16 : 0,
          headPitch: shotIndex === 1 ? 0.22 : 0,
          armLPitch: shotIndex === 0 ? -0.55 : shotIndex === 1 ? -1.45 : shotIndex === 2 ? -2.25 : -0.35,
          armRPitch: shotIndex === 0 ? -0.55 : shotIndex === 1 ? -1.45 : shotIndex === 2 ? -2.25 : -0.35,
          legLPitch: shotIndex === 0 ? tiptoe : shotIndex === 1 ? -0.42 : shotIndex === 2 ? -0.65 : 0,
          legRPitch: shotIndex === 0 ? -tiptoe : shotIndex === 1 ? 0.12 : shotIndex === 2 ? 0.55 : 0,
          expression: shotIndex === 0 ? "sleepy" : shotIndex === 1 ? "shocked" : shotIndex === 2 ? "tears" : "dizzy",
          gazeX: shotIndex === 0 ? 0.45 : 0,
          gazeY: shotIndex === 1 ? -0.75 : 0,
          brows: shotIndex === 1 ? "worried" : shotIndex === 2 ? "raised" : "",
          theme: "pajama"
        })
      );
      // Brick Bedroom Wall + Moonlit Brick Window + Brick Bed
      addBrickWallBackdrop(hit, p, isNight ? [58, 72, 112] : [96, 112, 152], [203, 213, 225]);
      const pw = sub3(p, v3(-0.74, 0.52, -0.99));
      if (len3(pw) - 0.55 <= hit.d) {
        hit.add(sdRoundBox(pw, v3(0.36, 0.36, 0.03), 0.012), [248, 250, 252], 0.16, 19);
        hit.add(sdRoundBox(sub3(pw, v3(0, 0, 0.015)), v3(0.30, 0.30, 0.022), 0.008), [30, 41, 82], 0.05, 19);
        hit.add(sdSphere(sub3(pw, v3(0.10, 0.10, 0.03)), 0.085), [254, 240, 138], 0.03, 19);
      }
      // THE LETHAL LONE BRIGHT RED 2x4 BRICK ON THE FLOOR!
      addStuddedBrick(hit, p, v3(0.18, -0.785, 0.24), v3(0.28, 0.075, 0.145), [220, 38, 38], 0.10, 21, true);
      // Pain-spark glowing trans-yellow studs bursting upward on Shot 02-03!
      if (shotIndex === 1 || shotIndex === 2) {
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2 + phase * 3.14;
          const rSp = 0.28 + phase * 0.26;
          hit.add(sdSphere(sub3(p, v3(0.18 + Math.cos(ang) * rSp, -0.58 + phase * 0.45, 0.24 + Math.sin(ang) * 0.15)), 0.055), k & 1 ? [250, 204, 21] : [249, 115, 22], 0.03, 22);
        }
      }
      // Scattered extra toy bricks in background
      addStuddedBrick(hit, p, v3(-0.82, -0.78, -0.54), v3(0.16, 0.075, 0.16), [37, 99, 235], 0.12, 23, true);
      addStuddedBrick(hit, p, v3(0.84, -0.78, -0.48), v3(0.16, 0.075, 0.16), [250, 204, 21], 0.12, 23, true);
      return hit;
    }
  };
}

/** 2. Brick Separator Rescue (橙色起件器掰开死锁2x4薄片 — Peak AFOL Insider Comedy!) */
export function buildBrickSeparatorScene(shotIndex, phase = 0.5) {
  const strain = shotIndex === 1 ? Math.sin(phase * Math.PI * 10) * 0.04 : 0;
  const sepDrop = shotIndex === 2 ? mix(0.95, -0.22, smoothstep(0, 0.72, phase)) : -0.22;
  const popped = shotIndex === 3;
  const popSplit = popped ? smoothstep(0, 0.65, phase) : 0;
  const footZones = [{ x: -0.32 + strain, z: 0.08, yaw: 0.24 }];

  return {
    cam: {
      ro: shotIndex === 1 ? v3(0.14, 0.32, 2.86) : v3(0.08, 0.36, 3.04),
      ta: v3(0.06, -0.02, 0.12),
      fov: 1.88,
      bgTop: shotIndex === 2 ? [254, 243, 199] : [186, 230, 253],
      bgBot: [248, 250, 252],
      floorY: -0.86,
      floorStyle: "studded_baseplate",
      floorColor1: [74, 184, 92],
      floorColor2: [66, 174, 84],
      studColor: [74, 184, 92],
      footZones
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(-0.32 + strain, popped ? Math.abs(Math.sin(phase * Math.PI * 2)) * 0.18 : 0, 0.08),
          yaw: 0.28,
          waistPitch: shotIndex === 1 ? 0.26 : 0,
          armLPitch: shotIndex === 0 ? -0.75 : shotIndex === 1 ? -1.15 : shotIndex === 2 ? -0.55 : -2.35,
          armRPitch: shotIndex === 0 ? -0.75 : shotIndex === 1 ? -1.15 : shotIndex === 2 ? -1.10 : -2.35,
          expression: shotIndex === 0 ? "smirk" : shotIndex === 1 ? "angry" : shotIndex === 2 ? "shocked" : "grin",
          gazeX: shotIndex < 3 ? 0.55 : 0,
          gazeY: shotIndex === 2 ? 0.45 : -0.35,
          brows: shotIndex === 1 ? "furrowed" : shotIndex === 2 ? "raised" : "",
          theme: "smiley",
          handPropR: popped ? "separator" : null
        })
      );
      // Studded Build Pedestal on Right holding the IMPOSSIBLY STUCK 2x4 Blue + Yellow Plates!
      addStuddedBrick(hit, p, v3(0.46, -0.68, 0.24), v3(0.42, 0.18, 0.34), [226, 232, 240], 0.16, 30, false);
      // Bottom Royal Blue 2x4 Plate
      addStuddedBrick(hit, p, v3(0.46, -0.465, 0.24), v3(0.32, 0.032, 0.16), [29, 78, 216], 0.11, 31, popped);
      // Top Bright Yellow 2x4 Plate (stuck dead-tight on Shots 0-2, flies cleanly upward on Shot 3!)
      const topY = popped ? -0.39 + popSplit * 0.36 : -0.402;
      const topX = popped ? 0.46 + popSplit * 0.16 : 0.46;
      addStuddedBrick(hit, p, v3(topX, topY, 0.24), v3(0.32, 0.032, 0.16), [250, 204, 21], 0.11, 32, true);

      // Iconic Bright Orange Brick Separator descending in Shot 02 like Excalibur!
      if (shotIndex === 2) {
        addBrickSeparator(hit, p, v3(0.42, sepDrop, 0.28), -0.22, 1.12);
        // Golden halo glow studs around the descending separator!
        for (const ox of [-0.22, 0.0, 0.22]) {
          hit.add(sdSphere(sub3(p, v3(0.42 + ox, sepDrop + 0.28 + Math.sin(phase * 8 + ox) * 0.04, 0.20)), 0.045), [254, 240, 138], 0.03, 33);
        }
      }
      return hit;
    }
  };
}

/** 3. Stop-Motion Brick Ramen ASMR (乐高定格做饭 — #1 Viral Brickfilm Genre on YouTube/TikTok/Bilibili!) */
export function buildBrickRamenScene(shotIndex, phase = 0.5) {
  const chopAmt = shotIndex === 0 ? Math.abs(Math.sin(phase * Math.PI * 4)) : 0;
  const footZones = [];
  return {
    cam: {
      ro: shotIndex === 0 ? v3(0.26, 0.62, 2.58) : shotIndex === 1 ? v3(-0.22, 0.64, 2.66) : v3(0, 0.66, 2.74),
      ta: v3(0, 0.02, 0.26),
      fov: 1.88,
      bgTop: [254, 243, 199],
      bgBot: [255, 251, 235],
      floorY: -0.86,
      floorStyle: "checker_tile_bricks",
      floorColor1: [254, 249, 238],
      floorColor2: [214, 178, 138],
      studColor: [214, 178, 138],
      footZones
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(0, 0.02, -0.14),
          yaw: shotIndex === 0 ? -0.14 : 0.08,
          armLPitch: shotIndex === 3 ? -1.15 : -0.78,
          armRPitch: shotIndex === 0 ? -0.92 - chopAmt * 0.52 : shotIndex === 3 ? -1.15 : -0.88,
          expression: shotIndex === 3 ? "grin" : shotIndex === 2 ? "shocked" : "smile",
          gazeX: shotIndex === 0 ? -0.25 : 0,
          gazeY: shotIndex < 3 ? -0.45 : 0.05,
          brows: shotIndex === 2 ? "raised" : "",
          theme: "chef",
          handPropR: shotIndex === 0 ? "cleaver" : null
        })
      );
      // Warm Brick Kitchen Wall + Hanging Pendant Lamps + Brick Menu Board
      addBrickWallBackdrop(hit, p, [254, 243, 199], [253, 230, 138]);
      const pm = sub3(p, v3(0.58, 0.62, -0.97));
      if (len3(pm) - 0.55 <= hit.d) {
        hit.add(sdRoundBox(pm, v3(0.36, 0.24, 0.024), 0.010), [146, 96, 56], 0.18, 19);
        hit.add(sdRoundBox(sub3(pm, v3(0, 0, 0.014)), v3(0.30, 0.18, 0.016), 0.008), [30, 41, 59], 0.24, 19);
      }
      // Studded Tabletop Kitchen Counter
      addStuddedBrick(hit, p, v3(0, -0.58, 0.44), v3(1.26, 0.24, 0.42), [180, 120, 74], 0.18, 40, false);
      addStuddedBrick(hit, p, v3(0, -0.32, 0.44), v3(1.30, 0.038, 0.44), [255, 251, 235], 0.14, 40, true);

      if (shotIndex === 0) {
        // Wooden Brick Cutting Board + Bright Orange Brick Carrot + Scattered 1x1 Round Carrot Stud Slices!
        addStuddedBrick(hit, p, v3(0, -0.25, 0.46), v3(0.46, 0.025, 0.26), [217, 164, 108], 0.18, 41, false);
        hit.add(sdTaperedCapsule(sub3(p, v3(-0.22, -0.18, 0.46)), v3(-0.14, 0, 0), v3(0.16, 0, 0), 0.032, 0.068), [249, 115, 22], 0.12, 42);
        // 1x1 Round Orange Brick Stud Slices popping across the board!
        for (const [sx, sz, sy] of [[0.14, 0.46, -0.20 + chopAmt * 0.06], [0.26, 0.42, -0.21], [0.34, 0.52, -0.21]]) {
          hit.add(sdRoundedCylinder(sub3(p, v3(sx, sy, sz)), 0.055, 0.008, 0.022), [249, 115, 22], 0.12, 42);
        }
      } else if (shotIndex === 1 || shotIndex === 2) {
        // Red Brick Ramen Pot over Glowing Trans-Orange Brick Burner Flame Cones + Trans-Blue Water Studs & Yellow Noodle Bricks!
        for (const fx of [-0.14, 0.0, 0.14]) {
          hit.add(sdTaperedCapsule(sub3(p, v3(fx, -0.26, 0.46)), v3(0, 0, 0), v3(0, 0.11 + Math.sin(phase * 12 + fx * 6) * 0.03, 0), 0.055, 0.012), [249, 115, 22], 0.03, 43);
        }
        const pp = sub3(p, v3(0, -0.08, 0.46));
        const dPot = Math.max(sdRoundedCylinder(pp, 0.28, 0.020, 0.14), -sdRoundedCylinder(sub3(pp, v3(0, 0.06, 0)), 0.23, 0.012, 0.11));
        hit.add(dPot, [220, 38, 38], 0.13, 44);
        // Translucent Blue 1x1 Water Studs + Yellow Brick Noodles bubbling inside!
        for (let k = 0; k < 5; k++) {
          const bx = -0.14 + k * 0.07;
          const by = shotIndex === 1 ? mix(0.32, 0.06, smoothstep(0, 0.8, phase)) : 0.07 + Math.sin(phase * 10 + k) * 0.04;
          hit.add(sdRoundedCylinder(sub3(pp, v3(bx, by, (k & 1) * 0.06 - 0.03)), 0.048, 0.008, 0.022), k & 1 ? [56, 189, 248] : [250, 204, 21], k & 1 ? 0.04 : 0.13, 45);
        }
        // White Brick Steam Studs rising in Shot 02!
        if (shotIndex === 2) {
          for (let k = 0; k < 3; k++) {
            const sy = 0.24 + ((phase * 0.45 + k * 0.18) % 0.45);
            hit.add(sdSphere(sub3(pp, v3(Math.sin(phase * 6 + k * 2) * 0.09, sy, 0)), 0.065), [255, 255, 255], 0.18, 46);
          }
        }
      } else {
        // Shot 03: Finished Glossy Black Brick Ramen Bowl with Yellow Noodles, White Egg Tile & Orange Carrot Studs!
        const pb = sub3(p, v3(0, -0.06, 0.48));
        const dBowl = Math.max(sdRoundedCylinder(pb, 0.28, 0.032, 0.13), -sdRoundedCylinder(sub3(pb, v3(0, 0.07, 0)), 0.23, 0.012, 0.10));
        hit.add(dBowl, [24, 28, 38], 0.12, 44);
        hit.add(sdRoundedCylinder(sub3(pb, v3(0, 0.06, 0)), 0.22, 0.008, 0.02), [245, 158, 11], 0.14, 45);
        hit.add(sdRoundBox(sub3(pb, v3(-0.07, 0.09, 0.02)), v3(0.08, 0.025, 0.08), 0.010), [250, 204, 21], 0.14, 45);
        hit.add(sdRoundedCylinder(sub3(pb, v3(0.09, 0.09, -0.02)), 0.068, 0.008, 0.022), [255, 255, 255], 0.12, 45);
        hit.add(sdRoundedCylinder(sub3(pb, v3(0.09, 0.112, -0.02)), 0.036, 0.006, 0.014), [249, 115, 22], 0.12, 45);
        // Brick Chopsticks resting across rim
        hit.add(sdTaperedCapsule(pb, v3(-0.32, 0.14, 0.12), v3(0.34, 0.14, 0.12), 0.018, 0.014), [180, 120, 74], 0.16, 45);
      }
      return hit;
    }
  };
}

/** 4. The Leftover Extra Piece Panic (说明书拼完赛车·桌角多出一块神秘积木!) */
export function buildLeftoverPieceScene(shotIndex, phase = 0.5) {
  const carStages = shotIndex === 0 ? 1 : shotIndex === 1 ? Math.min(4, 2 + Math.floor(phase * 3)) : 4;
  const footZones = [{ x: -0.46, z: 0.06, yaw: 0.34 }];
  return {
    cam: {
      ro: shotIndex === 3 ? v3(0.10, 0.30, 2.80) : v3(0.06, 0.38, 3.12),
      ta: shotIndex === 3 ? v3(0.02, 0.04, 0.14) : v3(0.04, 0.04, 0.06),
      fov: 1.88,
      bgTop: [125, 211, 252],
      bgBot: [241, 245, 249],
      floorY: -0.86,
      floorStyle: "studded_baseplate",
      floorColor1: [74, 184, 92],
      floorColor2: [66, 174, 84],
      studColor: [74, 184, 92],
      footZones
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(-0.46, shotIndex === 2 ? Math.abs(Math.sin(phase * Math.PI * 2)) * 0.18 : 0, 0.06),
          yaw: 0.34,
          armLPitch: shotIndex === 2 ? -2.25 : -0.35,
          armRPitch: shotIndex === 2 ? -1.55 : shotIndex === 3 ? -1.10 : -0.88 - Math.sin(phase * Math.PI * 4) * 0.22,
          expression: shotIndex === 0 ? "smile" : shotIndex === 1 ? "smirk" : shotIndex === 2 ? "grin" : "shocked",
          gazeX: shotIndex === 3 ? 0.35 : 0.45,
          gazeY: shotIndex === 3 ? -0.35 : -0.25,
          brows: shotIndex === 3 ? "left-up-right-down" : "",
          theme: "builder",
          handPropR: shotIndex === 0 ? "wrench" : shotIndex === 1 ? "brick_2x2" : shotIndex === 3 ? "brick_1x2_cyan" : "flag"
        })
      );
      // Printed Brick Instruction Booklet on the green studded baseplate!
      addInstructionBooklet(hit, p, v3(-0.42, -0.78, 0.68));
      // Brick-Built Red & White Sports Car assembling in crisp stop-motion stages!
      addBrickSportsCar(hit, p, v3(0.42, -0.52, -0.02), carStages);
      // Shot 02-03: The Mysterious Leftover Cyan 1x2 Brick sitting right in front!
      if (shotIndex === 2) {
        addStuddedBrick(hit, p, v3(0.06, -0.78, 0.62), v3(0.15, 0.072, 0.085), [14, 165, 233], 0.11, 48, true);
      }
      return hit;
    }
  };
}

/** 5. 1979 Classic Space Crater Mission ("SPACESHIP!!" — Pure AFOL Heritage!) */
export function buildClassicSpaceScene(shotIndex, phase = 0.5) {
  const hopY = shotIndex === 0 ? Math.sin(phase * Math.PI) * 0.32 : 0;
  const runSwing = Math.sin(phase * Math.PI * 2) * 0.52;
  const shipLift = shotIndex === 3 ? smoothstep(0.1, 0.95, phase) * 0.68 : 0;
  const footZones = shotIndex === 0 || shotIndex === 1 || shotIndex === 2 ? [{ x: -0.44, z: 0.14, yaw: 0.32 }] : [];

  return {
    cam: {
      ro: shotIndex === 3 ? v3(0.22, 0.42, 3.25) : v3(-0.22, 0.38, 3.02),
      ta: v3(0.05, 0.06 + shipLift * 0.35, 0),
      fov: 1.88,
      skyMode: "space",
      bgTop: [10, 16, 38],
      bgBot: [28, 38, 68],
      floorY: -0.86,
      floorStyle: "space_crater_plate",
      floorColor1: [176, 186, 200],
      floorColor2: [162, 174, 190],
      studColor: [186, 196, 210],
      bounceColor: [148, 163, 184],
      footZones
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(-0.44, hopY, 0.14),
          yaw: 0.32,
          armLPitch: shotIndex >= 2 ? -2.35 : runSwing,
          armRPitch: shotIndex === 1 ? -1.10 : shotIndex >= 2 ? -2.35 : -runSwing,
          legLPitch: shotIndex === 0 ? -runSwing : 0,
          legRPitch: shotIndex === 0 ? runSwing : 0,
          expression: shotIndex === 1 ? "shocked" : shotIndex >= 2 ? "grin" : "smile",
          gazeX: shotIndex < 3 ? 0.55 : 0.35,
          gazeY: shotIndex === 3 ? 0.45 : -0.15,
          theme: "spaceman",
          handPropR: shotIndex === 1 ? "crystal" : shotIndex === 0 ? "wrench" : null
        })
      );
      // Classic Space Moon Radar Tower in background
      const pb = sub3(p, v3(-0.98, -0.25, -0.92));
      if (len3(pb) - 0.85 <= hit.d) {
        addStuddedBrick(hit, pb, v3(0, -0.45, 0), v3(0.28, 0.16, 0.26), [29, 78, 216], 0.14, 33, true);
        hit.add(sdRoundedCylinder(sub3(pb, v3(0, 0.05, 0)), 0.042, 0.008, 0.34), [203, 213, 225], 0.14, 33);
        hit.add(sdSphere(sub3(pb, v3(0, 0.41, 0)), 0.068), [239, 68, 68], 0.03, 33);
      }
      if (shotIndex < 2) {
        // Scattered Classic Space bricks & glowing crystal before speed-build!
        addStuddedBrick(hit, p, v3(0.46, -0.74, 0.08), v3(0.28, 0.10, 0.26), [29, 78, 216], 0.13, 60, true);
        addStuddedBrick(hit, p, v3(0.76, -0.76, -0.34), v3(0.24, 0.08, 0.22), [203, 213, 225], 0.14, 61, true);
        hit.add(sdTaperedCapsule(sub3(p, v3(0.46, -0.60, 0.10)), v3(0, 0, 0), v3(0.02, 0.30, 0), 0.075, 0.012), [56, 189, 248], 0.03, 62);
      } else {
        // Completed 1979 Classic Space Blue & Gray Wing-Jet Spaceship with Trans-Yellow Canopy!
        addClassicSpaceShip(hit, p, v3(0.36, -0.38 + shipLift, 0.16), phase, shotIndex === 3);
      }
      return hit;
    }
  };
}

/** 6. Castle Drawbridge & Brick Dragon Siege (中世纪骑士+盾牌+投石机战积木龙!) */
export function buildCastleDragonScene(shotIndex, phase = 0.5) {
  const slashPitch = shotIndex === 1 ? -1.25 - Math.sin(phase * Math.PI * 2) * 0.32 : shotIndex === 3 ? -2.25 : -0.92;
  const boulderT = shotIndex === 2 ? smoothstep(0.05, 0.90, phase) : 0;
  const footZones = [{ x: -0.56, z: 0.12, yaw: 0.42 }];

  return {
    cam: {
      ro: shotIndex === 1 ? v3(0.10, 0.36, 3.12) : v3(0.14, 0.42, 3.32),
      ta: v3(0.02, 0.08, 0),
      fov: 1.88,
      skyMode: "volcanic",
      bgTop: [42, 22, 38],
      bgBot: [154, 52, 18],
      floorY: -1.04,
      floorStyle: "lava_studs",
      phase,
      floorColor1: [249, 115, 22],
      floorColor2: [220, 38, 38],
      studColor: [249, 115, 22],
      bounceColor: [251, 146, 60],
      footZones
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(-0.56, 0, 0.12),
          yaw: 0.42,
          armLPitch: -0.82,
          armRPitch: slashPitch,
          expression: shotIndex === 0 ? "shocked" : shotIndex === 3 ? "grin" : "angry",
          gazeX: 0.55,
          gazeY: 0.12,
          theme: "knight",
          handPropL: "shield",
          handPropR: "sword"
        })
      );
      // Studded Stone Brick Castle Bridge over Lava Studs
      addStuddedBrick(hit, p, v3(0, -0.94, 0.10), v3(1.55, 0.085, 0.52), [148, 163, 184], 0.18, 90, true);
      // Medieval Brick Battlement Gate + Glowing Trans-Orange Wall Torches!
      if (p.z - (-0.65) <= hit.d) {
        addStuddedBrick(hit, p, v3(-0.98, 0.10, -0.98), v3(0.32, 0.96, 0.28), [100, 116, 139], 0.20, 91, true);
        addStuddedBrick(hit, p, v3(0.98, 0.10, -0.98), v3(0.32, 0.96, 0.28), [100, 116, 139], 0.20, 91, true);
        addStuddedBrick(hit, p, v3(0, 0.88, -0.98), v3(1.25, 0.18, 0.26), [100, 116, 139], 0.20, 91, true);
        for (const tx of [-0.62, 0.62]) {
          hit.add(sdRoundedCylinder(sub3(p, v3(tx, 0.30, -0.78)), 0.032, 0.008, 0.10), [120, 72, 42], 0.22, 91);
          hit.add(sdSphere(sub3(p, v3(tx, 0.44 + Math.sin(phase * 12 + tx) * 0.02, -0.78)), 0.068), [249, 115, 22], 0.03, 92);
        }
      }
      // Flying 2x2 Round Gray Brick Catapult Boulder bonking the dragon in Shot 02!
      if (shotIndex === 2) {
        const bx = mix(-0.42, 0.46, boulderT);
        const by = 0.06 + Math.sin(boulderT * Math.PI) * 0.48;
        hit.add(sdSphere(sub3(p, v3(bx, by, 0.14)), 0.13), [148, 163, 184], 0.18, 93);
      }
      // Rebuilt Brick-Built Castle Dragon facing LEFT toward the Knight!
      const dragX = shotIndex === 3 ? 0.86 + phase * 0.48 : 0.50;
      const dragY = shotIndex === 3 ? 0.58 + phase * 0.35 : 0.16 + Math.sin(phase * Math.PI * 4) * 0.07;
      addBrickDragonFacingLeft(hit, p, v3(dragX, dragY, 0.06), phase, 1.02, shotIndex < 3);
      return hit;
    }
  };
}

// ---------- Declarative Custom Episode Builder (--spec <episode.json>) ----------
function vecFromArr(arr, def = v3(0, 0, 0)) {
  return Array.isArray(arr) && arr.length >= 3 ? v3(Number(arr[0]) || 0, Number(arr[1]) || 0, Number(arr[2]) || 0) : def;
}
function lerpVec(a, b, t) {
  return v3(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t));
}

function mapArchetypeTo3DTheme(archetype = "", explicit = "") {
  if (explicit) return explicit;
  const k = String(archetype || "").toLowerCase();
  if (k.includes("smiley")) return "smiley";
  if (k.includes("space")) return "spaceman";
  if (k.includes("chef") || k.includes("ramen") || k.includes("bakery")) return "chef";
  if (k.includes("officer") || k.includes("police")) return "officer";
  if (k.includes("robber") || k.includes("skater")) return "robber";
  if (k.includes("knight") || k.includes("castle")) return "knight";
  if (k.includes("fire")) return "firefighter";
  if (k.includes("zombie")) return "zombie";
  if (k.includes("pajama") || k.includes("sleepy")) return "pajama";
  if (k.includes("commuter")) return "commuter";
  if (k.includes("builder")) return "builder";
  return "builder";
}

function addDeclarativeBackdrop(hit, p, backdrop = "studio", phase = 0.5) {
  if (backdrop === "build_table") {
    // Authentic AFOL Brick-Building Studio Workbench!
    addBrickWallBackdrop(hit, p, [224, 242, 254], [203, 213, 225]);
    // Wall storage bins shelf in background
    const ps = sub3(p, v3(0, 0.72, -0.94));
    if (len3(ps) - 1.35 <= hit.d) {
      addStuddedBrick(hit, ps, v3(0, -0.06, 0), v3(1.18, 0.032, 0.14), [180, 120, 74], 0.18, 19, false);
      addStuddedBrick(hit, ps, v3(-0.76, 0.08, 0.02), v3(0.22, 0.10, 0.11), [220, 38, 38], 0.14, 19, true);
      addStuddedBrick(hit, ps, v3(-0.24, 0.08, 0.02), v3(0.22, 0.10, 0.11), [250, 204, 21], 0.14, 19, true);
      addStuddedBrick(hit, ps, v3(0.28, 0.08, 0.02), v3(0.22, 0.10, 0.11), [29, 78, 216], 0.14, 19, true);
      addStuddedBrick(hit, ps, v3(0.78, 0.08, 0.02), v3(0.20, 0.10, 0.11), [34, 197, 94], 0.14, 19, true);
    }
    // Foreground Green Studded Build Table + Almost-Finished Brick Micro-Rocket missing its cyan nose cone!
    addStuddedBrick(hit, p, v3(0, -0.58, 0.44), v3(1.38, 0.24, 0.42), [148, 163, 184], 0.18, 40, false);
    addStuddedBrick(hit, p, v3(0, -0.32, 0.44), v3(1.42, 0.038, 0.44), [74, 184, 92], 0.14, 40, true);
    // Almost-finished white & red Brick Micro-Rocket on left of workbench (flat top missing its final cyan brick!)
    addStuddedBrick(hit, p, v3(-0.76, -0.18, 0.46), v3(0.18, 0.10, 0.16), [220, 38, 38], 0.13, 41, false);
    addStuddedBrick(hit, p, v3(-0.76, 0.02, 0.46), v3(0.14, 0.11, 0.14), [248, 250, 252], 0.13, 41, true);
  } else if (backdrop === "bedroom") {
    addBrickWallBackdrop(hit, p, [219, 234, 254], [241, 245, 249]);
  } else if (backdrop === "kitchen") {
    addBrickWallBackdrop(hit, p, [254, 243, 199], [253, 230, 138]);
  } else if (backdrop === "castle_bridge") {
    addStuddedBrick(hit, p, v3(0, -0.94, 0.08), v3(1.55, 0.085, 0.52), [148, 163, 184], 0.18, 90, true);
  }
}

function addDeclarativeProp(hit, p, prop = {}, phase = 0.5) {
  if (prop.visiblePhase) {
    const [a, b] = prop.visiblePhase;
    if (phase < a || phase > b) return;
  }
  const p0 = vecFromArr(prop.pos, v3(0, -0.22, 0.46));
  const p1 = prop.moveTo ? vecFromArr(prop.moveTo, p0) : p0;
  const center = lerpVec(p0, p1, smoothstep(0, 1, phase));
  const s0 = Number(prop.scale ?? 1.0);
  const s1 = Number(prop.scaleTo ?? s0);
  const sMul = mix(s0, s1, phase);
  const t = String(prop.type || "brick").toLowerCase();

  if (t === "brick_separator") {
    addBrickSeparator(hit, p, center, prop.tilt || 0, sMul);
  } else if (t === "brick_dragon") {
    addBrickDragonFacingLeft(hit, p, center, phase, sMul, prop.fire !== false);
  } else if (t === "sports_car") {
    addBrickSportsCar(hit, p, center, prop.stages || 4);
  } else if (t === "instruction_booklet") {
    addInstructionBooklet(hit, p, center);
  } else if (t === "brick_duck") {
    const qd = mul3(sub3(p, center), 1 / sMul);
    addStuddedBrick(hit, qd, v3(0, 0, 0), v3(0.14, 0.08, 0.16), [250, 204, 21], 0.13, 55, false);
    addStuddedBrick(hit, qd, v3(0, 0.14, 0.06), v3(0.10, 0.075, 0.10), [250, 204, 21], 0.13, 55, !prop.hasCyanCap);
    hit.add(sdRoundBox(sub3(qd, v3(0, 0.13, 0.19)), v3(0.075, 0.032, 0.065), 0.008) * sMul, [249, 115, 22], 0.13, 55);
    if (prop.hasCyanCap) {
      addStuddedBrick(hit, qd, v3(0, 0.26, 0.06), v3(0.11, 0.055, 0.11), [14, 165, 233], 0.10, 56, true);
    }
  } else {
    const sz = vecFromArr(prop.size, v3(0.16, 0.08, 0.16));
    const col = Array.isArray(prop.color) ? prop.color : [14, 165, 233];
    addStuddedBrick(hit, p, center, mul3(sz, sMul), col, prop.roughness ?? 0.11, 94, prop.studs !== false);
  }
}

function resolveActorMotion(actor = {}, phase = 0.5) {
  const pStart = vecFromArr(actor.fromPos || actor.pos, v3(0, 0, 0));
  const pEnd = vecFromArr(actor.toPos || actor.pos, pStart);
  const pos = lerpVec(pStart, pEnd, smoothstep(0, 1, phase));
  const yaw = mix(Number(actor.fromYaw ?? actor.yaw ?? 0), Number(actor.toYaw ?? actor.yaw ?? 0), phase);
  let roll = mix(Number(actor.fromRoll ?? actor.roll ?? 0), Number(actor.toRoll ?? actor.roll ?? 0), smoothstep(0, 1, phase));
  let waistPitch = Number(actor.waistPitch) || 0;
  let headYaw = Number(actor.headYaw) || 0;
  let headPitch = Number(actor.headPitch) || 0;
  let armLPitch = -0.10;
  let armRPitch = -0.14;
  let legLPitch = 0;
  let legRPitch = 0;

  const pose = actor.pose || "idle";
  const cyc = Math.sin(phase * Math.PI * 4);
  if (pose === "walk" || pose === "run" || pose === "sprint") {
    const amp = pose === "walk" ? 0.42 : 0.70;
    armLPitch = cyc * amp;
    armRPitch = -cyc * amp;
    legLPitch = -cyc * amp;
    legRPitch = cyc * amp;
  } else if (pose === "jump" || pose === "hop") {
    pos.y += Math.sin(phase * Math.PI) * 0.38;
    armLPitch = -0.85;
    armRPitch = 0.65;
    legLPitch = 0.45;
    legRPitch = -0.45;
  } else if (pose === "cheer") {
    armLPitch = -2.38;
    armRPitch = -2.38;
    pos.y += Math.abs(Math.sin(phase * Math.PI * 2)) * 0.14;
  } else if (pose === "reach") {
    const t = smoothstep(0, 1, phase);
    waistPitch = 0.22 * t;
    armRPitch = mix(-0.65, -1.35, t);
    armLPitch = -0.45;
  } else if (pose === "slump") {
    const t = smoothstep(0.05, 0.7, phase);
    waistPitch = mix(0.15, 0.92, t);
    armLPitch = -0.45;
    armRPitch = -0.45;
  } else if (pose === "recoil") {
    const t = smoothstep(0.05, 0.6, phase);
    waistPitch = -0.24 * t;
    armLPitch = -1.35 * t;
    armRPitch = -1.25 * t;
  } else if (pose === "sit") {
    pos.y -= 0.16;
    legLPitch = -1.48;
    legRPitch = -1.48;
    armLPitch = -0.28;
    armRPitch = -0.28;
  } else if (pose === "present") {
    armLPitch = -0.25;
    armRPitch = -1.12;
  }

  return { pos, yaw, roll, bodyPitch: Number(actor.bodyPitch) || 0, waistPitch, headYaw, headPitch, armLPitch, armRPitch, legLPitch, legRPitch };
}

function resolveDeclarativeCamera(shot = {}, backdrop = "studio", phase = 0.5) {
  const camSpec = shot.camera && typeof shot.camera === "object" ? shot.camera : { preset: shot.cameraPreset || "medium" };
  const preset = camSpec.preset || "medium";
  let ro = v3(0, 0.38, 3.25);
  let ta = v3(0, 0.08, 0.08);
  let fov = Number(camSpec.fov) || 1.82;

  if (preset === "close_up") {
    ro = v3(0, 0.44, 2.48);
    ta = v3(0, 0.20, 0.10);
  } else if (preset === "push_in") {
    ro = lerpVec(v3(0, 0.44, 3.38), v3(0, 0.40, 2.86), phase);
    ta = v3(0, 0.12, 0.12);
  } else if (preset === "pull_out") {
    ro = lerpVec(v3(0, 0.40, 2.82), v3(0, 0.44, 3.48), phase);
    ta = v3(0, 0.10, 0.08);
  } else if (preset === "wide_two_shot") {
    ro = v3(0, 0.42, 3.48);
    ta = v3(0, 0.08, 0.10);
  }

  if (camSpec.ro || camSpec.fromRo) {
    const r0 = vecFromArr(camSpec.fromRo || camSpec.ro, ro);
    const r1 = vecFromArr(camSpec.toRo || camSpec.ro, r0);
    ro = lerpVec(r0, r1, phase);
  }
  if (camSpec.ta || camSpec.fromTa) {
    const t0 = vecFromArr(camSpec.fromTa || camSpec.ta, ta);
    const t1 = vecFromArr(camSpec.toTa || camSpec.ta, t0);
    ta = lerpVec(t0, t1, phase);
  }
  if (camSpec.shake) {
    const sh = Number(camSpec.shake) * Math.sin(phase * Math.PI * 10);
    ro = add3(ro, v3(sh, Math.abs(sh) * 0.5, 0));
  }

  const stageTheme = {
    build_table: { bgTop: [186, 230, 253], bgBot: [248, 250, 252], floorY: -0.86, floorStyle: "workbench_plate", floorColor1: [226, 232, 240], floorColor2: [203, 213, 225], studColor: [203, 213, 225] },
    bedroom: { bgTop: [30, 41, 78], bgBot: [71, 85, 118], floorY: -0.86, floorStyle: "wood_tile_bricks", floorColor1: [204, 152, 98], floorColor2: [186, 136, 84], studColor: [204, 152, 98] },
    space_crater: { skyMode: "space", bgTop: [10, 16, 38], bgBot: [28, 38, 68], floorY: -0.86, floorStyle: "space_crater_plate", floorColor1: [176, 186, 200], floorColor2: [162, 174, 190], studColor: [186, 196, 210] },
    kitchen: { bgTop: [254, 243, 199], bgBot: [255, 251, 235], floorY: -0.86, floorStyle: "checker_tile_bricks", floorColor1: [254, 249, 238], floorColor2: [214, 178, 138], studColor: [214, 178, 138] },
    castle_bridge: { skyMode: "volcanic", bgTop: [42, 22, 38], bgBot: [154, 52, 18], floorY: -1.04, floorStyle: "lava_studs", floorColor1: [249, 115, 22], floorColor2: [220, 38, 38], studColor: [249, 115, 22] }
  }[backdrop] || {
    bgTop: camSpec.bgTop || [186, 230, 253],
    bgBot: camSpec.bgBot || [248, 250, 252],
    floorY: camSpec.floorY === undefined ? -0.86 : camSpec.floorY,
    floorStyle: camSpec.floorStyle || "studded_baseplate",
    floorColor1: camSpec.floorColor1 || [74, 184, 92],
    floorColor2: camSpec.floorColor2 || [66, 174, 84],
    studColor: camSpec.studColor || [74, 184, 92]
  };

  return {
    ro,
    ta,
    fov,
    phase,
    skyMode: camSpec.skyMode || stageTheme.skyMode || "studio",
    bgTop: camSpec.bgTop || stageTheme.bgTop,
    bgBot: camSpec.bgBot || stageTheme.bgBot,
    floorY: camSpec.floorY !== undefined ? camSpec.floorY : stageTheme.floorY,
    floorStyle: camSpec.floorStyle || stageTheme.floorStyle,
    floorColor1: camSpec.floorColor1 || stageTheme.floorColor1,
    floorColor2: camSpec.floorColor2 || stageTheme.floorColor2,
    studColor: camSpec.studColor || stageTheme.studColor
  };
}

export function computeEpisodeTimingPlan(specData = {}) {
  const shots = Array.isArray(specData.shots) && specData.shots.length > 0 ? specData.shots : [{}];
  const explicitClipSec = Number(specData.clipSecPerShot) || 0;
  const sumShotSec = shots.reduce((acc, s) => acc + (Number(s.durationSec) || 0), 0);
  const targetTotalSec =
    explicitClipSec > 0 ? shots.length * explicitClipSec : Number(specData.durationSeconds) || (sumShotSec > 0 ? sumShotSec : shots.length * 3.75);
  const fallbackShotSec = targetTotalSec / shots.length;
  const rawDurations = shots.map((s) => (explicitClipSec > 0 ? explicitClipSec : Number(s.durationSec) || fallbackShotSec));
  const rawSum = rawDurations.reduce((a, b) => a + b, 0) || targetTotalSec;
  const scaleSec = explicitClipSec > 0 || !specData.durationSeconds ? 1 : targetTotalSec / rawSum;
  const shotDurations = rawDurations.map((d) => Number((d * scaleSec).toFixed(3)));
  const totalDurationSec = shotDurations.reduce((a, b) => a + b, 0);

  let shotFrameCounts;
  if (specData.framesPerShot) {
    const baseFrames = clamp(Number(specData.framesPerShot), 4, 24);
    const avgSec = totalDurationSec / shots.length;
    shotFrameCounts = shotDurations.map((d) => Math.max(4, Math.round((d / avgSec) * baseFrames)));
  } else {
    const sampleFps = clamp(Number(specData.sampleFps) || (totalDurationSec > 20 ? 3.0 : 4.0), 2, 12);
    shotFrameCounts = shotDurations.map((d) => Math.max(4, Math.round(d * sampleFps)));
  }
  const totalFrames = shotFrameCounts.reduce((a, b) => a + b, 0);
  const inFps = Number((totalFrames / totalDurationSec).toFixed(4));
  return { shotDurations, totalDurationSec, shotFrameCounts, totalFrames, inFps };
}

function projectHeadToCardBubble(worldPos, cam) {
  const headAbove = v3(worldPos.x, worldPos.y + 1.08, worldPos.z);
  const fw = norm3(sub3(cam.ta, cam.ro));
  const rt = norm3(cross3(fw, v3(0, 1, 0)));
  const up = cross3(rt, fw);
  const rel = sub3(headAbove, cam.ro);
  const vz = Math.max(0.35, dot3(rel, fw));
  const fov = cam.fov || 1.82;
  const nx = (dot3(rel, rt) / vz) * fov;
  const ny = (dot3(rel, up) / vz) * fov;
  const aspect = 312 / 554;
  return {
    bubbleX: clamp(Math.round(6 + 312 * 0.5 * (1 + nx / aspect)), 78, 246),
    bubbleY: clamp(Math.round(6 + 554 * 0.5 * (1 - ny) - 22), 20, 124)
  };
}

const BACKDROP_LANDMARKS = {
  build_table: {
    last_brick: [0.02, -0.21, 0.48],
    micro_rocket: [-0.76, -0.02, 0.46],
    brick_duck: [0.58, -0.16, 0.46]
  },
  bedroom: { red_brick: [0.18, -0.78, 0.24] },
  kitchen: { cutting_board: [0, -0.25, 0.46] }
};

function parseBodyAttitudeRad(att = "") {
  const s = String(att || "").toLowerCase();
  if (!s) return 0;
  const degMatch = s.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:deg|degrees?)/);
  const deg = degMatch ? Number(degMatch[1]) : 8;
  const rad = (deg * Math.PI) / 180;
  if (s.includes("lean-forward") || s.includes("forward-lean")) return rad;
  if (s.includes("recoil") || s.includes("lean-back")) return -rad;
  return 0;
}

function resolveStageTargetMap(shot = {}, specData = {}, actorMotById = new Map(), backdrop = "studio", cam = {}, phase = 0.5) {
  const map = new Map();
  map.set("camera", cam.ro || v3(0, 0.38, 3.25));
  map.set("viewer", cam.ro || v3(0, 0.38, 3.25));
  for (const [k, arr] of Object.entries(BACKDROP_LANDMARKS[backdrop] || {})) map.set(k, vecFromArr(arr));
  for (const st of specData.stageTargets || []) if (st?.id && Array.isArray(st.pos)) map.set(st.id, vecFromArr(st.pos));
  for (const pr of shot.props || []) {
    if (!pr) continue;
    const p0 = vecFromArr(pr.pos, v3(0, -0.22, 0.46));
    const p1 = pr.moveTo ? vecFromArr(pr.moveTo, p0) : p0;
    const center = lerpVec(p0, p1, smoothstep(0, 1, phase));
    if (pr.id) map.set(pr.id, center);
    if (pr.type && !map.has(pr.type)) map.set(pr.type, center);
  }
  for (const [aid, mot] of actorMotById.entries()) map.set(aid, v3(mot.pos.x, mot.pos.y + 0.62, mot.pos.z));
  return map;
}

function applyActingAndInteractionToMotion(ac = {}, isLeadActor = false, baseMot = {}, shot = {}, targetMap = new Map()) {
  const mot = { ...baseMot, gazeX: 0, gazeY: 0, brows: ac.brows || "" };
  const perf = isLeadActor && shot.performance && typeof shot.performance === "object" ? shot.performance : null;
  if (!mot.brows && perf?.eyebrows) mot.brows = perf.eyebrows;
  if (perf?.bodyAttitude && ac.pose !== "slump") mot.waistPitch += parseBodyAttitudeRad(perf.bodyAttitude);

  const gazeObj = ac.gaze && typeof ac.gaze === "object" ? ac.gaze : null;
  const targetKey = gazeObj?.targetId || (isLeadActor ? perf?.gazeTarget : "");
  const explicitTargetPos = gazeObj?.targetPos ? vecFromArr(gazeObj.targetPos) : null;
  const targetPos = explicitTargetPos || (targetKey && targetMap.has(targetKey) ? targetMap.get(targetKey) : null);

  if (targetPos) {
    const headWorld = v3(mot.pos.x, mot.pos.y + 0.62, mot.pos.z);
    const localRel = rotY(sub3(targetPos, headWorld), -mot.yaw);
    const horiz = Math.max(0.25, Math.hypot(localRel.x, Math.abs(localRel.z) + 0.35));
    mot.gazeX = clamp((localRel.x / horiz) * 1.15, -0.95, 0.95);
    mot.gazeY = clamp((localRel.y / horiz) * 0.72, -0.75, 0.75);
    if (ac.headYaw === undefined) mot.headYaw = clamp(mot.gazeX * 0.16, -0.20, 0.20);
  }

  const inter = shot.interaction && typeof shot.interaction === "object" ? shot.interaction : null;
  const isInterActor = inter && (inter.actorId ? inter.actorId === ac.castId : isLeadActor);
  if (isInterActor) {
    const intent = String(inter.intent || "").toLowerCase();
    const hand = String(inter.hand || "right").toLowerCase();
    if (intent === "point") {
      if (hand === "left") mot.armLPitch = -1.18;
      else mot.armRPitch = -1.18;
    } else if (intent === "present" || intent === "clip" || intent === "hold") {
      if (hand === "both") {
        mot.armLPitch = -1.08;
        mot.armRPitch = -1.08;
      } else if (hand === "left") mot.armLPitch = -1.08;
      else mot.armRPitch = -1.08;
    }
  }
  return mot;
}

function resolveSignatureActingPose(ce = {}, idx = 0) {
  const perf = ce.performanceDNA || {};
  const sig = `${perf.defaultTemperament || ""} ${perf.signatureGaze || ""} ${perf.actingMomentEn || ""}`.toLowerCase();
  if (sig.includes("deadpan") || sig.includes("unbothered")) {
    return { yaw: idx % 2 === 0 ? 0.22 : -0.22, armLPitch: -0.10, armRPitch: -0.92, expression: "deadpan", brows: "flat", gazeX: 0.45, gazeY: 0, handPropR: "brick_duck" };
  }
  if (sig.includes("side-eye") || sig.includes("hesitat") || sig.includes("overconfident") || sig.includes("builder")) {
    return { yaw: 0.28, waistPitch: 0.10, armLPitch: -0.22, armRPitch: -1.12, expression: "shocked", brows: "left-up-right-down", gazeX: 0.72, gazeY: -0.22, handPropR: "wrench" };
  }
  return { yaw: 0.30, armLPitch: -0.22, armRPitch: -0.78, expression: ce.defaultFace || "smile", brows: "raised", gazeX: 0.35, gazeY: 0 };
}

function buildDeclarativeEpisodeBuilder(specData) {
  const rawCast = Array.isArray(specData.cast) && specData.cast.length > 0 ? specData.cast : [{ id: "builder", name: "Master Bob", archetype: "classic-builder", rig: "classic-minifig" }];
  const castEntries = rawCast.map((c, idx) => {
    const vis = c.visualDNA && typeof c.visualDNA === "object" ? c.visualDNA : {};
    return {
      id: c.id || `cast_${idx}`,
      name: c.name || `Minifig ${idx + 1}`,
      rig: vis.rig || c.rig || specData.rig || "classic-minifig",
      theme: mapArchetypeTo3DTheme(vis.archetype || c.archetype, vis.theme3d || c.theme3d),
      customPalette: c.customPalette || null,
      noAccessories: Boolean(vis.noAccessories ?? c.noAccessories),
      shortLegs: (vis.rig || c.rig) === "short-legs",
      defaultFace: vis.face || c.face || "smile",
      defaultBackProp: c.backProp ?? null,
      performanceDNA: c.performanceDNA || {}
    };
  });
  const castMap = new Map(castEntries.map((c) => [c.id, c]));
  const primaryCast = castEntries[0];

  const buildShotScene = (shotIdx, phase = 0.5) => {
    const shot = specData.shots[shotIdx] || specData.shots[0] || {};
    const backdrop = shot.backdrop || specData.backdrop || "studio";
    const cam = resolveDeclarativeCamera(shot, backdrop, phase);
    const actors = Array.isArray(shot.actors) && shot.actors.length > 0 ? shot.actors : [{ castId: primaryCast.id, pos: [0, 0, 0], pose: "idle" }];
    const props = Array.isArray(shot.props) ? shot.props : [];
    const blocks = Array.isArray(shot.blocks) ? shot.blocks : [];

    const baseMotList = actors.map((ac) => resolveActorMotion(ac, phase));
    const actorMotById = new Map();
    actors.forEach((ac, idx) => {
      if (ac.castId) actorMotById.set(ac.castId, baseMotList[idx]);
    });
    const targetMap = resolveStageTargetMap(shot, specData, actorMotById, backdrop, cam, phase);
    const resolvedActors = actors.map((ac, idx) => ({
      ac,
      mot: applyActingAndInteractionToMotion(ac, idx === 0, baseMotList[idx], shot, targetMap)
    }));

    cam.footZones = resolvedActors.filter(({ mot }) => Math.abs(mot.pos.y) < 0.08).map(({ mot }) => ({ x: mot.pos.x, z: mot.pos.z, yaw: mot.yaw }));
    const leadMot = resolvedActors.length > 0 ? resolvedActors[0].mot : { pos: v3(0, 0, 0) };
    const autoBubble = projectHeadToCardBubble(leadMot.pos, cam);

    return {
      cam,
      autoBubble,
      sceneFn: (p) => {
        const hit = new SceneHit();
        for (const { ac, mot } of resolvedActors) {
          const castDef = castMap.get(ac.castId) || primaryCast;
          hit.merge(
            evalMinifigSDF(p, {
              ...mot,
              theme: ac.theme ? mapArchetypeTo3DTheme(ac.theme, ac.theme) : castDef.theme,
              customPalette: ac.customPalette || castDef.customPalette,
              noAccessories: ac.noAccessories !== undefined ? Boolean(ac.noAccessories) : castDef.noAccessories,
              shortLegs: ac.shortLegs !== undefined ? Boolean(ac.shortLegs) : castDef.shortLegs,
              expression: ac.expression || shot.expressionPrimary || castDef.defaultFace || "smile",
              handPropL: ac.handPropL || null,
              handPropR: ac.handPropR || null,
              backProp: ac.backProp !== undefined ? ac.backProp : castDef.defaultBackProp
            })
          );
        }
        addDeclarativeBackdrop(hit, p, backdrop, phase);
        for (const pr of props) addDeclarativeProp(hit, p, pr, phase);
        for (const blk of blocks) {
          const b0 = vecFromArr(blk.pos, v3(0, 0, 0));
          const b1 = blk.moveTo ? vecFromArr(blk.moveTo, b0) : b0;
          addStuddedBrick(hit, p, lerpVec(b0, b1, phase), vecFromArr(blk.size, v3(0.24, 0.12, 0.24)), Array.isArray(blk.color) ? blk.color : [239, 68, 68], blk.roughness ?? 0.14, 95, blk.studs !== false);
        }
        return hit;
      }
    };
  };

  return { primaryCast, castEntries, buildShotScene };
}

// ---------- Synthesized Tactile Brick-Click WAV Audio ----------
export function buildEpisodeWavBuffer(shots = [], shotDurationsOrScalar = 2.0) {
  const sampleRate = 22050;
  const durations = Array.isArray(shotDurationsOrScalar) ? shotDurationsOrScalar : shots.map(() => Number(shotDurationsOrScalar) || 2.0);
  const totalSec = Math.max(2, durations.reduce((a, b) => a + b, 0));
  const numSamples = Math.floor(sampleRate * totalSec);
  const pcm = new Int16Array(numSamples);

  let cursorSec = 0;
  for (let s = 0; s < shots.length; s++) {
    const durSec = durations[s] || 2.0;
    const cue = (shots[s].sfxCue || (s === shots.length - 1 ? "win" : s === 0 ? "snap" : "click")).toLowerCase();
    const startSample = Math.floor(cursorSec * sampleRate);
    const shotSamples = Math.floor(durSec * sampleRate);
    cursorSec += durSec;

    for (let i = 0; i < shotSamples && startSample + i < numSamples; i++) {
      const t = i / sampleRate;
      let val = Math.sin(2 * Math.PI * 196 * t) * Math.exp(-(t % 0.5) * 11) * 0.11;
      if ((cue === "snap" || cue === "click") && t < 0.14) {
        val += (Math.sin(2 * Math.PI * 1420 * t) + Math.sin(2 * Math.PI * 640 * t)) * Math.exp(-t * 32) * 0.48;
      } else if (cue === "clatter" && t < 0.45) {
        const sub = t % 0.085;
        val += Math.sin(2 * Math.PI * (980 + Math.floor(t / 0.085) * 190) * sub) * Math.exp(-sub * 36) * 0.44;
      } else if (cue === "boing" && t < 0.45) {
        val += Math.sin(2 * Math.PI * (260 + 440 * (t / 0.45)) * t) * Math.exp(-t * 6) * 0.42;
      } else if (cue === "chime" && t < 0.5) {
        const f = t < 0.16 ? 587.33 : 880.0;
        val += Math.sin(2 * Math.PI * f * t) * Math.exp(-((t % 0.16) * 8)) * 0.40;
      } else if (cue === "drop" && t < 0.7) {
        val += Math.sin(2 * Math.PI * Math.max(120, 680 - 660 * (t / 0.7)) * t) * Math.exp(-t * 3.5) * 0.40;
      } else if (cue === "win" && t < 0.85) {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        val += Math.sin(2 * Math.PI * notes[Math.min(3, Math.floor(t / 0.16))] * t) * Math.exp(-((t % 0.16) * 5)) * 0.42;
      }
      pcm[startSample + i] = clamp(Math.round(val * 28000), -32767, 32767);
    }
  }

  const header = Buffer.alloc(44);
  const byteLen = pcm.length * 2;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + byteLen, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(byteLen, 40);
  return Buffer.concat([header, Buffer.from(pcm.buffer)]);
}

// ---------- Repository Showcase & 6 Authentic AFOL Brickfilm Suite Renderer ----------
export function renderRawPanelSet(tmpDir, force = false, shardIdx = 0, shardCount = 1, onlyPrefixes = null, shotsOnly = false) {
  fs.mkdirSync(tmpDir, { recursive: true });
  let taskCounter = 0;
  const writePng = (name, w, h, computeFn) => {
    if (shotsOnly && !/_shot_[0-3]\.png$/.test(name)) return;
    if (onlyPrefixes && !onlyPrefixes.some((p) => name.startsWith(p + "_"))) return;
    const myTask = taskCounter++;
    if (myTask % shardCount !== shardIdx) return;
    const outPath = path.join(tmpDir, name);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) return;
    fs.writeFileSync(outPath, encodePNG(w, h, computeFn()));
  };

  const studioCam = {
    ro: v3(0, 0.24, 2.72),
    ta: v3(0, 0.04, 0),
    fov: 1.95,
    bgTop: [224, 242, 254],
    bgBot: [248, 250, 252],
    floorY: -0.86,
    floorStyle: "studded_baseplate",
    floorColor1: [74, 184, 92],
    floorColor2: [66, 174, 84],
    studColor: [74, 184, 92]
  };

  // 1. 3-View Turnaround of Classic Smiley (zero stud clipping + crisp upright red brick mug!)
  for (const [fname, yaw] of [
    ["turn_front.png", 0.0],
    ["turn_3q.png", 0.68],
    ["turn_side.png", 1.52]
  ]) {
    writePng(fname, 420, 520, () =>
      render3DViewport(
        420,
        520,
        (p) => evalMinifigSDF(p, { yaw, armLPitch: -0.18, armRPitch: -0.72, hasMug: true, theme: "smiley", expression: "smile" }),
        { ...studioCam, footZones: [{ x: 0, z: 0, yaw }] }
      )
    );
  }

  // 2. 4-Way Anti-Drift Comparison (clean Roblox R6 neutral pose!)
  const driftModes = [
    ["drift_1_fingers.png", "human-fingers", "shocked", "studded_baseplate", -0.42, -0.58],
    ["drift_2_roblox.png", "roblox-r6", "deadpan", "roblox_smooth_grid", -0.06, -0.08],
    ["drift_3_voxel.png", "minecraft-voxel", "deadpan", "roblox_smooth_grid", -0.32, -0.45],
    ["drift_4_locked.png", "none", "smile", "studded_baseplate", -0.22, -0.68]
  ];
  for (const [fname, dMode, expr, fStyle, aL, aR] of driftModes) {
    writePng(fname, 320, 420, () =>
      render3DViewport(
        320,
        420,
        (p) => evalMinifigSDF(p, { yaw: 0.34, armLPitch: aL, armRPitch: aR, driftMode: dMode, expression: expr, theme: "smiley" }),
        { ...studioCam, ro: v3(0, 0.26, 2.72), ta: v3(0, 0.06, 0), floorStyle: fStyle, footZones: [{ x: 0, z: 0, yaw: 0.34 }] }
      )
    );
  }

  // 3. Classic Minifigures Lineup (6 Iconic Archetypes with Properly Oriented C-Claw Gear!)
  const classicFigs = [
    ["minifig_smiley.png", "smiley", "smile", "mug", null],
    ["minifig_builder.png", "builder", "smirk", "separator", null],
    ["minifig_spaceman.png", "spaceman", "grin", "crystal", null],
    ["minifig_chef.png", "chef", "smile", "cleaver", null],
    ["minifig_officer.png", "officer", "angry", "megaphone", null],
    ["minifig_knight.png", "knight", "grin", "sword", "shield"]
  ];
  for (const [fname, thm, expr, propR, propL] of classicFigs) {
    writePng(fname, 260, 340, () =>
      render3DViewport(
        260,
        340,
        (p) => evalMinifigSDF(p, { yaw: 0.32, armLPitch: propL ? -0.78 : -0.18, armRPitch: -0.78, theme: thm, expression: expr, handPropR: propR, handPropL: propL }),
        { ...studioCam, ro: v3(0, 0.24, 2.78), ta: v3(0, 0.05, 0), footZones: [{ x: 0, z: 0, yaw: 0.32 }] }
      )
    );
  }

  // 4. Pad-Printed Yellow Head Face Atlas (silky anti-aliased 2D decals + glossy softbox reflection!)
  for (const [fname, expr] of [
    ["face_smile.png", "smile"],
    ["face_deadpan.png", "deadpan"],
    ["face_smirk.png", "smirk"],
    ["face_grin.png", "grin"],
    ["face_shocked.png", "shocked"],
    ["face_tears.png", "tears"],
    ["face_angry.png", "angry"],
    ["face_dizzy.png", "dizzy"]
  ]) {
    writePng(fname, 220, 220, () =>
      render3DViewport(
        220,
        220,
        (p) => evalMinifigSDF(p, { yaw: 0.14, theme: "smiley", expression: expr }),
        { ...studioCam, ro: v3(0, 0.68, 1.24), ta: v3(0, 0.64, 0), floorY: null, bokeh: false }
      )
    );
  }

  // 5. Six 100% Authentic AFOL / LEGO Community Brickfilm Suites
  const suites = [
    ["step", buildSteppingOnBrickScene],
    ["sep", buildBrickSeparatorScene],
    ["ramen", buildBrickRamenScene],
    ["extra", buildLeftoverPieceScene],
    ["space", buildClassicSpaceScene],
    ["castle", buildCastleDragonScene]
  ];
  for (const [prefix, builder] of suites) {
    for (let s = 0; s < 4; s++) {
      writePng(`${prefix}_shot_${s}.png`, 360, 640, () => {
        const { cam, sceneFn } = builder(s, 0.55);
        return render3DViewport(360, 640, sceneFn, cam);
      });
    }
    let frameIdx = 0;
    for (let s = 0; s < 4; s++) {
      for (let f = 0; f < 8; f++) {
        const phase = (f + 0.5) / 8;
        const idx = frameIdx++;
        writePng(`${prefix}_anim_${String(idx).padStart(2, "0")}.png`, 270, 480, () => {
          const { cam, sceneFn } = builder(s, phase);
          return render3DViewport(270, 480, sceneFn, { ...cam, fastAA: true, maxSteps: 36 });
        });
      }
    }
  }
}

export function buildBoardsManifest(rawDir) {
  const showcaseDir = path.join(ROOT, "assets", "showcase");
  const stepDir = path.join(ROOT, "examples", "stepping-on-a-brick", "assets");
  const sepDir = path.join(ROOT, "examples", "brick-separator-rescue", "assets");
  const ramenDir = path.join(ROOT, "examples", "brick-ramen-cooking", "assets");
  const extraDir = path.join(ROOT, "examples", "leftover-piece-panic", "assets");
  const spaceDir = path.join(ROOT, "examples", "classic-space-mission", "assets");
  const castleDir = path.join(ROOT, "examples", "castle-dragon-siege", "assets");
  for (const d of [showcaseDir, stepDir, sepDir, ramenDir, extraDir, spaceDir, castleDir]) {
    fs.mkdirSync(d, { recursive: true });
  }

  const wavMap = {};
  for (const [prefix, cues] of [
    ["step", ["click", "drop", "boing", "clatter"]],
    ["sep", ["click", "clatter", "chime", "win"]],
    ["ramen", ["snap", "clatter", "chime", "win"]],
    ["extra", ["snap", "click", "win", "drop"]],
    ["space", ["boing", "chime", "snap", "win"]],
    ["castle", ["drop", "snap", "clatter", "win"]]
  ]) {
    const wp = path.join(rawDir, `${prefix}_audio.wav`);
    fs.writeFileSync(wp, buildEpisodeWavBuffer(cues.map((sfxCue) => ({ sfxCue })), [1.0, 1.0, 1.0, 1.0]));
    wavMap[prefix] = wp;
  }

  return {
    rootDir: ROOT,
    rawDir,
    turnaround: {
      outZh: path.join(showcaseDir, "minifig_turnaround_sheet.zh.png"),
      outEn: path.join(showcaseDir, "minifig_turnaround_sheet.en.png"),
      outDefault: [path.join(showcaseDir, "minifig_turnaround_sheet.png")],
      views: [
        { file: "turn_front.png", labelZh: "正面 0°", labelEn: "Front 0°" },
        { file: "turn_3q.png", labelZh: "斜侧 45°", labelEn: "3/4 View 45°" },
        { file: "turn_side.png", labelZh: "侧面 90°", labelEn: "Profile 90°" }
      ]
    },
    drift: {
      outZh: path.join(showcaseDir, "drift_rescue_comparison.zh.png"),
      outEn: path.join(showcaseDir, "drift_rescue_comparison.en.png"),
      outDefault: path.join(showcaseDir, "drift_rescue_comparison.png"),
      panels: [
        { file: "drift_1_fingers.png", labelZh: "× 真人手指 / 鼻子", labelEn: "× Human Fingers / Nose", r: 225, g: 29, b: 72 },
        { file: "drift_2_roblox.png", labelZh: "× Roblox 矩形箱体", labelEn: "× Roblox R6 Box Body", r: 217, g: 119, b: 6 },
        { file: "drift_3_voxel.png", labelZh: "× MC 直角像素块", labelEn: "× Voxel Cube Head", r: 124, g: 58, b: 237 },
        { file: "drift_4_locked.png", labelZh: "✓ 纯正乐高人仔比例", labelEn: "✓ Brick Minifigure", r: 5, g: 150, b: 105 }
      ]
    },
    classicAssetSheet: {
      minifigsOutZh: path.join(showcaseDir, "classic_minifigs_lineup.zh.png"),
      minifigsOutEn: path.join(showcaseDir, "classic_minifigs_lineup.en.png"),
      minifigsOutDefault: path.join(showcaseDir, "classic_minifigs_lineup.png"),
      facesOutZh: path.join(showcaseDir, "classic_faces_atlas.zh.png"),
      facesOutEn: path.join(showcaseDir, "classic_faces_atlas.en.png"),
      facesOutDefault: path.join(showcaseDir, "classic_faces_atlas.png"),
      minifigs: [
        { file: "minifig_smiley.png", labelZh: "Classic Smiley · 经典黄人仔", labelEn: "Classic Smiley" },
        { file: "minifig_builder.png", labelZh: "AFOL Builder · 橙色起件器", labelEn: "Builder + Separator" },
        { file: "minifig_spaceman.png", labelZh: "1979 Spaceman · 复古太空", labelEn: "Classic Spaceman" },
        { file: "minifig_chef.png", labelZh: "ASMR Chef · 积木料理厨师", labelEn: "Brick Ramen Chef" },
        { file: "minifig_officer.png", labelZh: "City Officer · 城市警官", labelEn: "City Officer" },
        { file: "minifig_knight.png", labelZh: "Castle Knight · 剑盾骑士", labelEn: "Castle Knight" }
      ],
      faces: [
        { file: "face_smile.png", labelZh: "Classic Smile · 经典微笑", labelEn: "Classic Smile :)" },
        { file: "face_deadpan.png", labelZh: "Deadpan · 淡定死鱼眼", labelEn: "Deadpan -_-" },
        { file: "face_smirk.png", labelZh: "Cheeky Smirk · 挑眉坏笑", labelEn: "Cheeky Smirk" },
        { file: "face_grin.png", labelZh: "Big Grin · 露齿大笑", labelEn: "Big Grin :D" },
        { file: "face_shocked.png", labelZh: "Shocked · 震惊大眼", labelEn: "Shocked O_O" },
        { file: "face_tears.png", labelZh: "Crying · 瀑布流泪", labelEn: "Waterfall Tears" },
        { file: "face_angry.png", labelZh: "Fierce · 皱眉怒视", labelEn: "Fierce >_<" },
        { file: "face_dizzy.png", labelZh: "KO Dizzy · 眩晕宕机", labelEn: "KO Dizzy X_X" }
      ]
    },
    cases: [
      {
        prefix: "step",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.step,
        sheetZh: path.join(stepDir, "step_storyboard_sheet.zh.png"),
        sheetEn: path.join(stepDir, "step_storyboard_sheet.en.png"),
        sheetDefault: path.join(stepDir, "step_storyboard_sheet.png"),
        gifPath: path.join(stepDir, "stepping_on_a_brick.gif"),
        mp4Path: path.join(stepDir, "stepping_on_a_brick.mp4"),
        shots: [
          { labelZh: "01 · 深夜摸黑踮脚", labelEn: "01 · Midnight Tiptoe", chatEn: "2 AM snack...", bubbleX: 132, bubbleY: 38, savePath: path.join(stepDir, "shot_01_tiptoe.png") },
          { labelZh: "02 · 踩中 2×4 红砖!", labelEn: "02 · THE 2×4 BRICK!", chatEn: "NOOO!!", bubbleX: 162, bubbleY: 36, savePath: path.join(stepDir, "shot_02_impact.png") },
          { labelZh: "03 · 原地痛到起飞", labelEn: "03 · Instant Orbit", chatEn: "MY FOOT!!", bubbleX: 160, bubbleY: 28, savePath: path.join(stepDir, "shot_03_launch.png") },
          { labelZh: "04 · 彻底宕机躺平", labelEn: "04 · Critical KO", chatEn: "999 DMG...", bubbleX: 160, bubbleY: 94, savePath: path.join(stepDir, "shot_04_ko.png") }
        ]
      },
      {
        prefix: "sep",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.sep,
        sheetZh: path.join(sepDir, "sep_storyboard_sheet.zh.png"),
        sheetEn: path.join(sepDir, "sep_storyboard_sheet.en.png"),
        sheetDefault: path.join(sepDir, "sep_storyboard_sheet.png"),
        gifPath: path.join(sepDir, "brick_separator_rescue.gif"),
        mp4Path: path.join(sepDir, "brick_separator_rescue.mp4"),
        shots: [
          { labelZh: "01 · 发现死锁双薄片", labelEn: "01 · Stuck 2×4 Plates", chatEn: "Easy split...", bubbleX: 122, bubbleY: 38 },
          { labelZh: "02 · 双爪猛掰纹丝不动", labelEn: "02 · Zero Budge Strain", chatEn: "STUCK!!", bubbleX: 122, bubbleY: 38 },
          { labelZh: "03 · 橙色起件器天降", labelEn: "03 · Orange Separator!", chatEn: "THE SAVIOR!", bubbleX: 126, bubbleY: 36 },
          { labelZh: "04 · 咔嗒清脆弹开!", labelEn: "04 · Clean SNAP!", chatEn: "SNAP!!", bubbleX: 126, bubbleY: 32 }
        ]
      },
      {
        prefix: "ramen",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.ramen,
        sheetZh: path.join(ramenDir, "ramen_storyboard_sheet.zh.png"),
        sheetEn: path.join(ramenDir, "ramen_storyboard_sheet.en.png"),
        sheetDefault: path.join(ramenDir, "ramen_storyboard_sheet.png"),
        gifPath: path.join(ramenDir, "brick_ramen_cooking.gif"),
        mp4Path: path.join(ramenDir, "brick_ramen_cooking.mp4"),
        shots: [
          { labelZh: "01 · 积木切出 1×1 橙粒", labelEn: "01 · Chop 1×1 Studs", chatEn: "Chop! Click!", bubbleX: 160, bubbleY: 36 },
          { labelZh: "02 · 蓝水粒黄面条下锅", labelEn: "02 · Studs Into Pot", chatEn: "Clack-clack!", bubbleX: 160, bubbleY: 36 },
          { labelZh: "03 · 透明橙火粒爆炒", labelEn: "03 · Brick Simmer", chatEn: "Sizzle!", bubbleX: 160, bubbleY: 36 },
          { labelZh: "04 · 积木拉面出锅!", labelEn: "04 · Brick Ramen!", chatEn: "Bon Appetit!", bubbleX: 160, bubbleY: 36 }
        ]
      },
      {
        prefix: "extra",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.extra,
        sheetZh: path.join(extraDir, "extra_storyboard_sheet.zh.png"),
        sheetEn: path.join(extraDir, "extra_storyboard_sheet.en.png"),
        sheetDefault: path.join(extraDir, "extra_storyboard_sheet.png"),
        gifPath: path.join(extraDir, "leftover_piece_panic.gif"),
        mp4Path: path.join(extraDir, "leftover_piece_panic.mp4"),
        shots: [
          { labelZh: "01 · 翻开说明书开工", labelEn: "01 · Step 1 Chassis", chatEn: "Let's build!", bubbleX: 118, bubbleY: 38 },
          { labelZh: "02 · 咔嗒极速拼装赛车", labelEn: "02 · Speed-Build Snap", chatEn: "CLICK! CLICK!", bubbleX: 118, bubbleY: 38 },
          { labelZh: "03 · 完工插旗庆祝!", labelEn: "03 · Set Complete!", chatEn: "DONE!!", bubbleX: 122, bubbleY: 32 },
          { labelZh: "04 · 等等…多出一块件?!", labelEn: "04 · ONE PIECE LEFT?!", chatEn: "WAIT... WHAT?!", bubbleX: 124, bubbleY: 36 }
        ]
      },
      {
        prefix: "space",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.space,
        sheetZh: path.join(spaceDir, "space_storyboard_sheet.zh.png"),
        sheetEn: path.join(spaceDir, "space_storyboard_sheet.en.png"),
        sheetDefault: path.join(spaceDir, "space_storyboard_sheet.png"),
        gifPath: path.join(spaceDir, "classic_space_mission.gif"),
        mp4Path: path.join(spaceDir, "classic_space_mission.mp4"),
        shots: [
          { labelZh: "01 · 1979 月面低重力跳", labelEn: "01 · Crater Moon Hop", chatEn: "1979 Space!", bubbleX: 124, bubbleY: 36 },
          { labelZh: "02 · 发现透明晶矿与散件", labelEn: "02 · Bricks & Crystal!", chatEn: "PARTS!!", bubbleX: 124, bubbleY: 36 },
          { labelZh: "03 · 现场极速拼出蓝飞船", labelEn: "03 · Speed-Build Jet!", chatEn: "SPACESHIP!!", bubbleX: 124, bubbleY: 32 },
          { labelZh: "04 · 透明橙尾焰点火升空", labelEn: "04 · Trans-Orange Blast!", chatEn: "LIFTOFF!!", bubbleX: 124, bubbleY: 32 }
        ]
      },
      {
        prefix: "castle",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.castle,
        sheetZh: path.join(castleDir, "castle_storyboard_sheet.zh.png"),
        sheetEn: path.join(castleDir, "castle_storyboard_sheet.en.png"),
        sheetDefault: path.join(castleDir, "castle_storyboard_sheet.png"),
        gifPath: path.join(castleDir, "castle_dragon_siege.gif"),
        mp4Path: path.join(castleDir, "castle_dragon_siege.mp4"),
        shots: [
          { labelZh: "01 · 积木巨龙突袭石桥", labelEn: "01 · Brick Dragon Raid", chatEn: "A DRAGON?!", bubbleX: 118, bubbleY: 36 },
          { labelZh: "02 · 剑盾骑士迎战喷火", labelEn: "02 · Sword & Shield!", chatEn: "HOLD BRIDGE!", bubbleX: 118, bubbleY: 36 },
          { labelZh: "03 · 投石机圆石砸中龙!", labelEn: "03 · Catapult BONK!", chatEn: "BONK!!", bubbleX: 118, bubbleY: 36 },
          { labelZh: "04 · 巨龙逃离骑士凯旋", labelEn: "04 · Castle Saved!", chatEn: "VICTORY!", bubbleX: 118, bubbleY: 34 }
        ]
      }
    ]
  };
}

function renderCustomSpecShard(specPath, rawDir, force, shardIdx, shardCount, outDir = "") {
  const specData = JSON.parse(fs.readFileSync(specPath, "utf8").replace(/^\uFEFF/, ""));
  const { primaryCast, castEntries, buildShotScene } = buildDeclarativeEpisodeBuilder(specData);
  const { shotFrameCounts } = computeEpisodeTimingPlan(specData);
  const prefix = (specData.slug || path.basename(specPath, path.extname(specPath)) || "episode").replace(/[^a-z0-9_-]/gi, "_");

  fs.mkdirSync(rawDir, { recursive: true });
  const avatarsDir = outDir ? path.join(outDir, "avatars") : path.join(rawDir, "avatars");
  fs.mkdirSync(avatarsDir, { recursive: true });

  let taskCounter = 0;
  const writePngTo = (targetDir, name, w, h, computeFn) => {
    const myTask = taskCounter++;
    if (myTask % shardCount !== shardIdx) return;
    const outPath = path.join(targetDir, name);
    if (!force && fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) return;
    fs.writeFileSync(outPath, encodePNG(w, h, computeFn()));
  };
  const writePng = (name, w, h, computeFn) => writePngTo(rawDir, name, w, h, computeFn);

  const studioCam = {
    ro: v3(0, 0.24, 2.72),
    ta: v3(0, 0.04, 0),
    fov: 1.95,
    bgTop: [224, 242, 254],
    bgBot: [248, 250, 252],
    floorY: -0.86,
    floorStyle: "studded_baseplate",
    floorColor1: [74, 184, 92],
    floorColor2: [66, 174, 84],
    studColor: [74, 184, 92]
  };

  const portraitCam = { ro: v3(0.08, 0.66, 1.44), ta: v3(0, 0.58, 0), fov: 2.08, bgTop: [224, 242, 254], bgBot: [248, 250, 252], floorY: null, bokeh: false };

  for (const [fname, yaw] of [["turn_front.png", 0.0], ["turn_3q.png", 0.68], ["turn_side.png", 1.52]]) {
    writePng(fname, 420, 520, () =>
      render3DViewport(420, 520, (p) => evalMinifigSDF(p, { yaw, theme: primaryCast.theme, customPalette: primaryCast.customPalette, noAccessories: primaryCast.noAccessories, shortLegs: primaryCast.shortLegs, expression: primaryCast.defaultFace || "smile", backProp: primaryCast.defaultBackProp }), { ...studioCam, footZones: [{ x: 0, z: 0, yaw }] })
    );
  }

  castEntries.forEach((ce, idx) => {
    const actPose = resolveSignatureActingPose(ce, idx);
    writePng(`cast_acting_${idx}.png`, 380, 460, () =>
      render3DViewport(380, 460, (p) => evalMinifigSDF(p, { ...actPose, theme: ce.theme, customPalette: ce.customPalette, noAccessories: ce.noAccessories, shortLegs: ce.shortLegs, backProp: ce.defaultBackProp }), { ...studioCam, footZones: [{ x: 0, z: 0, yaw: actPose.yaw || 0 }] })
    );
    const safeId = String(ce.id || `cast_${idx}`).replace(/[^a-z0-9_-]/gi, "_");
    writePngTo(avatarsDir, `${safeId}_avatar.png`, 256, 256, () =>
      render3DViewport(256, 256, (p) => evalMinifigSDF(p, { ...actPose, pos: v3(0, 0, 0), waistPitch: 0.05, theme: ce.theme, customPalette: ce.customPalette, noAccessories: ce.noAccessories, shortLegs: ce.shortLegs, backProp: ce.defaultBackProp }), portraitCam)
    );
  });

  const shotCount = specData.shots.length;
  for (let s = 0; s < shotCount; s++) {
    writePng(`${prefix}_shot_${s}.png`, 360, 640, () => {
      const { cam, sceneFn } = buildShotScene(s, 0.55);
      return render3DViewport(360, 640, sceneFn, cam);
    });
  }

  let frameIdx = 0;
  for (let s = 0; s < shotCount; s++) {
    const countForShot = shotFrameCounts[s];
    for (let f = 0; f < countForShot; f++) {
      const phase = (f + 0.5) / countForShot;
      const idx = frameIdx++;
      writePng(`${prefix}_anim_${String(idx).padStart(4, "0")}.png`, 270, 480, () => {
        const { cam, sceneFn } = buildShotScene(s, phase);
        return render3DViewport(270, 480, sceneFn, { ...cam, fastAA: true, maxSteps: 36 });
      });
    }
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]).endsWith("render_preview.mjs");
if (isMain) {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(`Usage:
  node scripts/render_preview.mjs --spec <episode.json> --out-dir <dir> [--workers <n>] [--force]
  node scripts/render_preview.mjs [--raw-dir <dir>] [--force] [--only <prefixes>] [--shots-only]`);
    process.exit(0);
  }

  const getArg = (flag) => {
    const idx = process.argv.indexOf(flag);
    return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
  };
  const specArg = getArg("--spec");
  const outDirArg = getArg("--out-dir");
  const force = process.argv.includes("--force");
  const shardArg = getArg("--shard");

  if (specArg) {
    const absSpec = path.resolve(specArg);
    const specData = JSON.parse(fs.readFileSync(absSpec, "utf8").replace(/^\uFEFF/, ""));
    const outDir = outDirArg ? path.resolve(outDirArg) : path.join(path.dirname(absSpec), "assets");
    const tmpRoot = getArg("--raw-dir") ? path.resolve(getArg("--raw-dir")) : path.join(outDir, ".render_tmp");
    if (shardArg) {
      const [sIdx, sTotal] = shardArg.split("/").map(Number);
      renderCustomSpecShard(absSpec, tmpRoot, force, sIdx, sTotal, outDir);
      process.exit(0);
    }
    fs.mkdirSync(outDir, { recursive: true });
    fs.mkdirSync(tmpRoot, { recursive: true });
    const workers = clamp(Number(getArg("--workers")) || 4, 1, 6);
    await Promise.all(
      Array.from({ length: workers }, (_, i) => new Promise((resolve, reject) => {
        const args = [process.argv[1], "--spec", absSpec, "--out-dir", outDir, "--raw-dir", tmpRoot, "--shard", `${i}/${workers}`];
        if (force) args.push("--force");
        const child = spawn(process.execPath, args, { stdio: "inherit" });
        child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`Custom shard ${i} exited ${code}`))));
      }))
    );

    const slug = (specData.slug || path.basename(absSpec, path.extname(absSpec))).replace(/[^a-z0-9_-]/gi, "_");
    const { shotDurations, shotFrameCounts, totalFrames, inFps } = computeEpisodeTimingPlan(specData);
    const { castEntries, buildShotScene } = buildDeclarativeEpisodeBuilder(specData);
    const wavPath = path.join(tmpRoot, `${slug}_audio.wav`);
    fs.writeFileSync(wavPath, buildEpisodeWavBuffer(specData.shots, shotDurations));

    const customManifest = {
      rootDir: outDir,
      rawDir: tmpRoot,
      turnaround: {
        outZh: path.join(outDir, "turnaround_sheet.zh.png"),
        outEn: path.join(outDir, "turnaround_sheet.en.png"),
        outDefault: [path.join(outDir, "turnaround_sheet.png")],
        views: [
          { file: "turn_front.png", labelZh: "正面 0°", labelEn: "Front 0°" },
          { file: "turn_3q.png", labelZh: "斜侧 45°", labelEn: "3/4 View 45°" },
          { file: "turn_side.png", labelZh: "侧面 90°", labelEn: "Profile 90°" }
        ]
      },
      castActingSheet: {
        outZh: path.join(outDir, "cast_acting_sheet.zh.png"),
        outEn: path.join(outDir, "cast_acting_sheet.en.png"),
        outDefault: path.join(outDir, "cast_acting_sheet.png"),
        panels: castEntries.map((ce, idx) => ({
          file: `cast_acting_${idx}.png`,
          titleEn: `${ce.name} (${ce.rig})`,
          titleZh: `${ce.name} (${ce.rig})`,
          momentEn: String(ce.performanceDNA?.actingMomentEn || "Signature acting moment").slice(0, 78),
          momentZh: String(ce.performanceDNA?.actingMomentZh || "标志性瞬间表演").slice(0, 38)
        }))
      },
      drift: { panels: [{ file: "__skip__" }] },
      cases: [
        {
          prefix: slug,
          framePadWidth: 4,
          totalFrames,
          inFps,
          wavPath,
          sheetZh: path.join(outDir, "storyboard_sheet.zh.png"),
          sheetEn: path.join(outDir, "storyboard_sheet.en.png"),
          sheetDefault: path.join(outDir, "storyboard_sheet.png"),
          gifPath: path.join(outDir, `${slug}.gif`),
          mp4Path: path.join(outDir, `${slug}.mp4`),
          shots: specData.shots.map((sh, idx) => {
            const num = String(idx + 1).padStart(2, "0");
            const { autoBubble } = buildShotScene(idx, 0.55);
            return {
              frameCount: shotFrameCounts[idx],
              labelZh: sh.labelZh || `${num} · ${sh.role || `镜头 ${num}`}`,
              labelEn: sh.labelEn || `${num} · ${(sh.role || `Shot ${num}`).split("/")[0].trim()}`,
              chatEn: sh.chatEn || "",
              bubbleX: sh.bubbleX ?? autoBubble.bubbleX,
              bubbleY: sh.bubbleY ?? autoBubble.bubbleY,
              savePath: path.join(outDir, `shot_${num}.png`)
            };
          })
        }
      ]
    };

    const manifestPath = path.join(tmpRoot, "boards_manifest.json");
    fs.writeFileSync(manifestPath, JSON.stringify(customManifest, null, 2), "utf8");
    const ps1Path = path.join(ROOT, "scripts", "compose_boards.ps1");
    if (process.platform === "win32" && fs.existsSync(ps1Path)) {
      execFileSync("powershell", ["-ExecutionPolicy", "Bypass", "-File", ps1Path, "-ManifestPath", manifestPath], { stdio: "inherit" });
    }
    if (!process.argv.includes("--keep-tmp")) fs.rmSync(tmpRoot, { recursive: true, force: true });
    console.log(`Rendered custom brickfilm episode video: ${path.join(outDir, `${slug}.mp4`)}`);
    process.exit(0);
  }

  const rawDir = getArg("--raw-dir") ? path.resolve(getArg("--raw-dir")) : path.join(ROOT, "tmp", "raw_3d");
  const onlyPrefixes = getArg("--only") ? getArg("--only").split(",") : null;
  const shotsOnly = process.argv.includes("--shots-only");
  if (shardArg) {
    const [sIdx, sTotal] = shardArg.split("/").map(Number);
    renderRawPanelSet(rawDir, force, sIdx, sTotal, onlyPrefixes, shotsOnly);
    process.exit(0);
  }
  fs.mkdirSync(rawDir, { recursive: true });
  const workers = clamp(Number(getArg("--workers")) || 6, 1, 6);
  await Promise.all(
    Array.from({ length: workers }, (_, i) => new Promise((resolve, reject) => {
      const args = [process.argv[1], "--raw-dir", rawDir, "--shard", `${i}/${workers}`];
      if (force) args.push("--force");
      if (shotsOnly) args.push("--shots-only");
      if (onlyPrefixes) args.push("--only", onlyPrefixes.join(","));
      const child = spawn(process.execPath, args, { stdio: "inherit" });
      child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`Shard ${i} exited ${code}`))));
    }))
  );
  console.log(`Rendered raw 3D brickfilm panel set into ${rawDir} using ${workers} parallel workers`);
  if (process.platform === "win32") {
    const manifestPath = path.join(ROOT, "tmp", "boards_manifest.json");
    fs.writeFileSync(manifestPath, JSON.stringify(buildBoardsManifest(rawDir), null, 2), "utf8");
    const ps1Path = path.join(ROOT, "scripts", "compose_boards.ps1");
    if (fs.existsSync(ps1Path)) {
      execFileSync("powershell", ["-ExecutionPolicy", "Bypass", "-File", ps1Path, "-ManifestPath", manifestPath], { stdio: "inherit" });
    }
  }
}
