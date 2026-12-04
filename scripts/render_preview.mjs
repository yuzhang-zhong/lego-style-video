#!/usr/bin/env node
/**
 * render_preview.mjs
 * Authentic LEGO-Style Brickfilm 3D Preview & Stop-Motion Renderer (Zero External Dependencies).
 *
 * Implements canonical interlocking-brick minifigure proportions:
 * - Head:    Crisp glossy ABS cylinder + recessed hollow top stud + tapered neck peg
 * - Face:    Flat 2D pad-printed minifigure face decal with 1st-class pupil gaze & asymmetrical brows
 * - Torso:   Tapered trapezoidal torso (narrower shoulders flaring cleanly to waist) with crisp prints
 * - Arms:    Angled curved minifigure arms + cylindrical wrist collar + glossy 3D C-shaped claw hands
 * - Legs:    Distinct T-shaped hip/pelvis divider + dual hinged legs with front toe step
 * - World:   Real 3D raised circular baseplate studs, staggered brick walls, and multi-part brick props.
 * - Brands:  100% unbranded stud tops and original geometric emblems (zero official LEGO wordmarks).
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
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  const oz = Math.max(qz, 0);
  return Math.hypot(ox, oy, oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

function sdRoundedCylinder(p, ra, rb, h) {
  const dx = Math.hypot(p.x, p.z) - ra + rb;
  const dy = Math.abs(p.y) - h + rb;
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(ox, oy) - rb;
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

/**
 * Exact 2D isosceles trapezoid SDF extruded along Z with bevel r.
 * r1 = bottom waist half-width, r2 = top shoulder half-width, he = half-height, hz = half-depth.
 */
function sdTrapezoidTorso(p, botW, topW, h, d, r) {
  const r1 = botW - r;
  const r2 = topW - r;
  const he = h - r;
  const hz = d - r;
  const ax = Math.abs(p.x);
  const py = p.y;
  const k1x = r2;
  const k1y = he;
  const k2x = r2 - r1;
  const k2y = 2.0 * he;
  const qx = ax - Math.min(ax, py < 0 ? r1 : r2);
  const qy = Math.abs(py) - he;
  const t = clamp(((k1x - ax) * k2x + (k1y - py) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
  const bx = ax - r2 + k2x * t;
  const by = py - he + k2y * t;
  const s = bx < 0 && qy < 0 ? -1 : 1;
  const d2 = s * Math.sqrt(Math.min(qx * qx + qy * qy, bx * bx + by * by));
  const dz = Math.abs(p.z) - hz;
  return Math.hypot(Math.max(d2, 0), Math.max(dz, 0)) + Math.min(Math.max(d2, dz), 0) - r;
}

/**
 * Authentic glossy ABS minifigure C-shaped claw hand (ring axis along Y, C-opening facing +Z).
 * Rotated slightly inward toward body center so the C-hook silhouette reads crisply from both Front 0° and 3/4 views!
 */
function sdMinifigCClaw(p, side = 1, wristRoll = 0) {
  let q = rotY(p, side * -0.44 + wristRoll);
  q = rotZ(q, side * 0.22);
  const dOuter = sdRoundedCylinder(q, 0.095, 0.016, 0.046);
  const dInner = sdRoundedCylinder(q, 0.052, 0.008, 0.085);
  const dMouth = sdRoundBox(sub3(q, v3(0, 0, 0.082)), v3(0.044, 0.085, 0.075), 0.008);
  return Math.max(dOuter, -Math.min(dInner, dMouth));
}

class SceneHit {
  constructor() {
    this.d = 1e9;
    this.color = [128, 128, 128];
    this.roughness = 0.20;
    this.id = 0;
  }
  add(d, color, roughness = 0.20, id = 1) {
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

// ---------- 3D Raised Studded LEGO Baseplate Helper ----------
export const STUD_PITCH = 0.32;

function addBaseplateStuds(hit, p, floorY, studCol, opts = {}) {
  if (floorY === null || floorY === undefined) return;
  // Fast vertical early-out: skips 90% of sky/upper-body ray steps in 1 subtraction
  if (p.y - (floorY + 0.085) > hit.d) return;
  if (Math.abs(p.x) > 2.55 || Math.abs(p.z) > 2.55) return;

  const style = opts.floorStyle || "studded_baseplate";
  if (style === "roblox_smooth_grid") return;
  if (style === "city_road_plate" && p.z > -0.62 && p.z < 0.72) return;
  if (style === "subway_tile_plate" && p.z > -0.44 && p.z < 0.62) return;
  if (style === "wood_tile_bricks" && Math.abs(p.x) < 1.15 && Math.abs(p.z) < 0.72) return;
  if (style === "checker_tile_bricks" && Math.abs(p.x) < 1.10 && p.z > -0.65 && p.z < 0.78) return;

  const gx = Math.floor(p.x / STUD_PITCH);
  const gz = Math.floor((p.z + STUD_PITCH * 0.5) / STUD_PITCH);
  const lx = p.x - (gx + 0.5) * STUD_PITCH;
  const lz = p.z - gz * STUD_PITCH;
  const ly = p.y - (floorY + 0.028);

  const dStud = sdRoundedCylinder(v3(lx, ly, lz), 0.094, 0.009, 0.032);
  if (dStud < hit.d) {
    let col = studCol;
    let rough = 0.16;
    if (style === "lava_studs") {
      const w = Math.sin(gx * 1.3 + (opts.phase || 0) * 6.28) + Math.cos(gz * 1.1 - (opts.phase || 0) * 6.28);
      col = w > 0.55 ? [254, 240, 138] : w > -0.25 ? [249, 115, 22] : [220, 38, 38];
      rough = w > 0.3 ? 0.04 : 0.14;
    } else if (style === "space_crater_plate" && ((gx * 7 + gz * 13) & 7) === 0) {
      col = [148, 163, 184];
    } else if (style === "city_road_plate") {
      col = [203, 213, 225];
    }
    hit.add(dStud, col, rough, 14);
  }
}

/**
 * Helper to draw a genuine brick-built block WITH raised 3D circular studs on its top face!
 */
function addStuddedBrick(hit, p, center, halfSize, color, rough = 0.18, id = 20, studTop = true) {
  const q = sub3(p, center);
  const boundR = Math.hypot(halfSize.x, halfSize.y, halfSize.z) + 0.12;
  if (len3(q) - boundR > hit.d) return;

  const dBox = sdRoundBox(q, halfSize, Math.min(0.014, halfSize.y * 0.4));
  if (dBox < hit.d) {
    let col = color;
    // Subtle horizontal plate seam lines along vertical sides (1 brick = 3 plates)
    if (Math.abs(q.y) < halfSize.y - 0.012 && halfSize.y > 0.08) {
      const seamY = Math.abs(((q.y + 4) / 0.115) % 1 - 0.5);
      if (seamY > 0.475) col = [col[0] * 0.84, col[1] * 0.84, col[2] * 0.84];
    }
    hit.add(dBox, col, rough, id);
  }

  if (studTop && q.y > halfSize.y - 0.03 && q.y < halfSize.y + 0.09 && Math.abs(q.x) < halfSize.x - 0.02 && Math.abs(q.z) < halfSize.z - 0.02) {
    const nx = Math.max(1, Math.round((halfSize.x * 2) / STUD_PITCH));
    const nz = Math.max(1, Math.round((halfSize.z * 2) / STUD_PITCH));
    const sx = clamp(Math.floor((q.x + (nx * STUD_PITCH) / 2) / STUD_PITCH), 0, nx - 1);
    const sz = clamp(Math.floor((q.z + (nz * STUD_PITCH) / 2) / STUD_PITCH), 0, nz - 1);
    const cx = (sx + 0.5 - nx / 2) * STUD_PITCH;
    const cz = (sz + 0.5 - nz / 2) * STUD_PITCH;
    const dS = sdRoundedCylinder(v3(q.x - cx, q.y - (halfSize.y + 0.026), q.z - cz), 0.090, 0.008, 0.028);
    hit.add(dS, color, rough * 0.88, id);
  }
}

// ---------- 2D Pad-Printed Minifigure Face Evaluator (with 1st-Class Pupil Gaze & Asymmetrical Brows) ----------
function evalFaceDecal(u, v, expression = "smile", faceMod = {}) {
  if (Math.abs(u) > 0.44 || Math.abs(v) > 0.44) return null;

  const ink = [15, 18, 24];
  const white = [255, 255, 255];
  const mouthIn = [92, 18, 26];
  const tongue = [244, 102, 112];
  const tear = [56, 189, 248];

  const gx = clamp(Number(faceMod.gazeX) || 0, -1, 1);
  const gy = clamp(Number(faceMod.gazeY) || 0, -1, 1);
  const browMode = String(faceMod.brows || "").toLowerCase();

  const eyeSign = u >= 0 ? 1 : -1;
  const eyeCx = eyeSign * 0.128;
  const lx = u - eyeCx;
  const ex = Math.abs(u) - 0.128;
  const ey = v - 0.075;

  // 1. Expressive & Asymmetrical Eyebrows (skip on classic-minimal smiley unless explicitly requested)
  if (browMode && browMode !== "none") {
    if (browMode === "left-up-right-down" || browMode === "asymmetrical") {
      const targetEy = u < 0 ? 0.122 - lx * 0.18 : 0.092 + lx * 0.24;
      if (Math.abs(lx) < 0.074 && Math.abs(ey - targetEy) < 0.017) return ink;
    } else if (browMode === "right-up-left-down") {
      const targetEy = u < 0 ? 0.092 - lx * 0.24 : 0.122 + lx * 0.18;
      if (Math.abs(lx) < 0.074 && Math.abs(ey - targetEy) < 0.017) return ink;
    } else if (browMode === "furrowed") {
      const by = ey - (0.098 - (0.14 - Math.abs(u)) * 0.35);
      if (Math.abs(ex) < 0.075 && Math.abs(by) < 0.018) return ink;
    } else if (browMode === "worried") {
      const by = ey - (0.108 + (0.14 - Math.abs(u)) * 0.26);
      if (Math.abs(ex) < 0.075 && Math.abs(by) < 0.017) return ink;
    } else if (browMode === "raised") {
      const arch = 0.120 - lx * lx * 1.4;
      if (Math.abs(lx) < 0.072 && Math.abs(ey - arch) < 0.016) return ink;
    } else if (browMode === "flat") {
      if (Math.abs(lx) < 0.072 && Math.abs(ey - 0.102) < 0.016) return ink;
    }
  } else if (expression === "slam" || expression === "angry") {
    const by = ey - (0.098 - (0.14 - Math.abs(u)) * 0.36);
    if (Math.abs(ex) < 0.076 && Math.abs(by) < 0.018) return ink;
  } else if (expression === "shocked" || expression === "tears") {
    const by = ey - (0.110 + (0.14 - Math.abs(u)) * 0.26);
    if (Math.abs(ex) < 0.075 && Math.abs(by) < 0.016) return ink;
  } else if (expression === "smirk") {
    const slope = u > 0 ? 0.26 : -0.10;
    const by = ey - (0.102 + ex * slope);
    if (Math.abs(ex) < 0.072 && Math.abs(by) < 0.016) return ink;
  }

  if (expression === "tears") {
    if (Math.abs(ex) < 0.036 && v < 0.02 && v > -0.34) return tear;
  }

  // 2. Classic Pad-Printed Minifigure Eyes with Directional Pupil Tracking
  if (expression === "deadpan") {
    const slx = lx - gx * 0.024;
    const sey = ey - gy * 0.012;
    if (Math.abs(slx) < 0.068 && Math.abs(sey) < 0.018) return ink;
    if (Math.hypot(gx, gy) > 0.18) {
      const px = lx - gx * 0.036;
      const py = ey - gy * 0.014 + 0.022;
      if (ey < sey && Math.hypot(px / 0.025, py / 0.025) < 1.0) return ink;
    }
  } else if (expression === "sleepy") {
    const slx = lx - gx * 0.020;
    if (Math.abs(slx) < 0.070 && Math.abs(ey + 0.008) < 0.016) return ink;
    const lidR = Math.hypot(slx / 0.060, (ey + 0.008) / 0.038);
    if (ey < -0.008 && lidR < 1.0 && lidR > 0.68) return ink;
  } else if (expression === "dizzy") {
    const d1 = Math.abs(ex - ey);
    const d2 = Math.abs(ex + ey);
    if (Math.abs(ex) < 0.062 && Math.abs(ey) < 0.062 && (d1 < 0.020 || d2 < 0.020)) return ink;
  } else if (expression === "shocked") {
    const rOut = Math.hypot((lx - gx * 0.006) / 0.074, (ey - gy * 0.005) / 0.082);
    if (rOut < 1.0) {
      if (rOut > 0.80) return ink;
      const px = lx - gx * 0.030;
      const py = ey - gy * 0.028;
      if (Math.hypot(px / 0.030, py / 0.034) < 1.0) return ink;
      return white;
    }
  } else {
    // Classic LEGO glossy round/oval black dot eye with crisp white catchlight!
    const elx = lx - gx * 0.028;
    const eey = ey - gy * 0.018;
    const rEye = Math.hypot(elx / 0.048, eey / 0.062);
    if (rEye < 1.0) {
      const hl = Math.hypot((elx - gx * 0.006 + 0.015) / 0.018, (eey - gy * 0.005 - 0.020) / 0.018);
      if (hl < 1.0) return white;
      return ink;
    }
  }

  // 3. Pad-Printed Mouth
  const my = v + 0.125;
  if (expression === "shocked" || expression === "tears" || expression === "grin") {
    const rx = expression === "shocked" ? 0.078 : 0.132;
    const ry = 0.086;
    if (expression === "shocked") {
      const rM = Math.hypot(u / rx, my / ry);
      if (rM < 1.0) {
        if (rM > 0.78) return ink;
        if (my > 0.025) return white;
        if (my < -0.025) return tongue;
        return mouthIn;
      }
    } else {
      const inTop = my <= 0.035 && my >= -ry;
      const rArc = Math.hypot(u / rx, (my - 0.035) / (ry + 0.035));
      if (inTop && rArc < 1.0) {
        if (rArc > 0.84 || my > 0.018) return ink;
        if (my > -0.012) return white;
        if (my < -0.045 && Math.abs(u) < rx * 0.55) return tongue;
        return mouthIn;
      }
    }
  } else if (expression === "sleepy") {
    const rYawn = Math.hypot(u / 0.042, my / 0.048);
    if (rYawn < 1.0) return rYawn > 0.72 ? ink : mouthIn;
  } else if (expression === "deadpan" || expression === "dizzy") {
    if (Math.abs(u) < 0.078 && Math.abs(my) < 0.016) return ink;
  } else if (expression === "slam" || expression === "smirk") {
    const sy = my - u * 0.20 - u * u * 0.45;
    if (u > -0.10 && u < 0.13 && Math.abs(sy) < 0.018) return ink;
  } else {
    // Classic LEGO wide curved smile arc!
    const curve = u * u * 1.55;
    if (Math.abs(u) < 0.148 && Math.abs(my - curve + 0.026) < 0.019) {
      return ink;
    }
  }

  return null;
}

// ---------- Authentic Minifigure Cast Presets (Unbranded Original Prints) ----------
export function getMinifigPreset(theme = "builder") {
  const YELLOW = [254, 205, 22];
  if (theme === "smiley" || theme === "classic-smiley") {
    return {
      skin: YELLOW,
      top: [220, 38, 38],
      sleeve: [220, 38, 38],
      hip: [29, 78, 216],
      pants: [29, 78, 216],
      accent: [255, 255, 255],
      hairStyle: "bald",
      hairColor: null,
      hat: null,
      details: []
    };
  }
  if (theme === "spaceman" || theme === "retro-spaceman") {
    return {
      skin: YELLOW,
      top: [244, 246, 250],
      sleeve: [244, 246, 250],
      hip: [244, 246, 250],
      pants: [244, 246, 250],
      accent: [250, 204, 21],
      hairStyle: "bald",
      hairColor: null,
      hat: "space_helmet",
      details: ["space_orbit"],
      defaultBackProp: "air_tanks"
    };
  }
  if (theme === "builder" || theme === "classic-builder") {
    return {
      skin: YELLOW,
      top: [249, 115, 22],
      sleeve: [29, 78, 216],
      hip: [30, 58, 138],
      pants: [30, 58, 138],
      accent: [250, 204, 21],
      hairStyle: "bald",
      hairColor: null,
      hat: "hardhat_yellow",
      details: ["hivis_stripes", "belt"]
    };
  }
  if (theme === "chef" || theme === "brick-chef") {
    return {
      skin: YELLOW,
      top: [252, 250, 245],
      sleeve: [252, 250, 245],
      hip: [30, 41, 59],
      pants: [51, 65, 85],
      accent: [220, 38, 38],
      hairStyle: "bald",
      hairColor: null,
      hat: "toque_white",
      details: ["chef_buttons", "neckerchief"]
    };
  }
  if (theme === "officer" || theme === "city-officer" || theme === "police") {
    return {
      skin: YELLOW,
      top: [30, 58, 138],
      sleeve: [30, 58, 138],
      hip: [15, 23, 42],
      pants: [23, 37, 84],
      accent: [250, 204, 21],
      hairStyle: "bald",
      hairColor: null,
      hat: "cap_navy",
      details: ["police_badge", "belt"]
    };
  }
  if (theme === "robber" || theme === "skater" || theme === "street-skater") {
    return {
      skin: YELLOW,
      top: [30, 41, 59],
      sleeve: [30, 41, 59],
      hip: [15, 23, 42],
      pants: [15, 23, 42],
      accent: [248, 250, 252],
      hairStyle: "bald",
      hairColor: null,
      hat: "beanie_black",
      details: ["stripes_horiz", "belt"]
    };
  }
  if (theme === "knight" || theme === "castle-knight") {
    return {
      skin: YELLOW,
      top: [100, 116, 139],
      sleeve: [71, 85, 105],
      hip: [51, 65, 85],
      pants: [71, 85, 105],
      accent: [220, 38, 38],
      hairStyle: "bald",
      hairColor: null,
      hat: "knight_helmet",
      details: ["knight_crest", "belt"]
    };
  }
  if (theme === "firefighter" || theme === "fire-rescue") {
    return {
      skin: YELLOW,
      top: [24, 28, 38],
      sleeve: [24, 28, 38],
      hip: [24, 28, 38],
      pants: [24, 28, 38],
      accent: [234, 179, 8],
      hairStyle: "bald",
      hairColor: null,
      hat: "fire_helmet",
      details: ["hivis_stripes", "belt"]
    };
  }
  if (theme === "zombie" || theme === "brick-zombie") {
    return {
      skin: [134, 172, 116],
      top: [120, 74, 44],
      sleeve: [120, 74, 44],
      hip: [51, 65, 85],
      pants: [51, 65, 85],
      accent: [163, 230, 53],
      hairStyle: "bald",
      hairColor: null,
      hat: null,
      details: ["collar_v"]
    };
  }
  if (theme === "commuter" || theme === "city-commuter") {
    return {
      skin: YELLOW,
      top: [244, 114, 182],
      sleeve: [244, 114, 182],
      hip: [241, 245, 249],
      pants: [241, 245, 249],
      accent: [56, 189, 248],
      hairStyle: "bob",
      hairColor: [92, 48, 28],
      hat: null,
      details: ["hoodie_strings", "triangle_badge"]
    };
  }
  // Default: friendly brick city hero ("city-hero")
  return {
    skin: YELLOW,
    top: [37, 99, 235],
    sleeve: [37, 99, 235],
    hip: [30, 41, 59],
    pants: [51, 65, 85],
    accent: [250, 204, 21],
    hairStyle: "messy",
    hairColor: [110, 54, 22],
    hat: null,
    details: ["hoodie_strings", "moon_badge"]
  };
}

// ---------- Molded Glossy ABS Hairpieces & Headgear ----------
function evalMinifigHeadgearSDF(hit, pHead, pal, driftMode) {
  if (driftMode !== "none") return;

  if (pal.hairColor && pal.hairStyle && pal.hairStyle !== "bald") {
    const qCap = { x: pHead.x / 0.242, y: (pHead.y - 0.145) / 0.125, z: (pHead.z + 0.015) / 0.245 };
    let dHair = (len3(qCap) - 1.0) * 0.15;
    dHair = Math.max(dHair, -(pHead.y - 0.088 - pHead.z * 0.16));
    if (pal.hairStyle === "messy") {
      // Smooth molded ABS minifigure swept hairpiece
      dHair = Math.min(dHair, sdRoundBox(rotZ(sub3(pHead, v3(-0.04, 0.215, 0.095)), -0.18), v3(0.185, 0.048, 0.12), 0.038));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(-0.18, 0.19, 0.06), v3(0.14, 0.25, 0.15), 0.058, 0.042));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(-0.21, 0.12, -0.02), v3(-0.22, -0.04, -0.02), 0.046, 0.032));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(0.21, 0.12, -0.02), v3(0.22, -0.04, -0.02), 0.046, 0.032));
      dHair = Math.min(dHair, sdRoundBox(sub3(pHead, v3(0, 0.03, -0.19)), v3(0.20, 0.14, 0.065), 0.038));
    } else if (pal.hairStyle === "bob") {
      dHair = Math.min(dHair, sdRoundBox(rotX(sub3(pHead, v3(0, 0.195, 0.145)), 0.18), v3(0.20, 0.042, 0.08), 0.030));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(-0.22, 0.14, -0.01), v3(-0.25, -0.14, 0.02), 0.062, 0.048));
      dHair = Math.min(dHair, sdTaperedCapsule(pHead, v3(0.22, 0.14, -0.01), v3(0.25, -0.14, 0.02), 0.062, 0.048));
      dHair = Math.min(dHair, sdRoundBox(sub3(pHead, v3(0, -0.02, -0.19)), v3(0.22, 0.18, 0.07), 0.040));
    }
    hit.add(dHair, pal.hairColor, 0.18, 5);
  }

  const hat = pal.hat;
  if (!hat) return;
  if (hat === "hardhat_yellow") {
    const dDome = sdRoundedCylinder(sub3(pHead, v3(0, 0.165, 0)), 0.244, 0.082, 0.105);
    const dRidge = sdRoundBox(sub3(pHead, v3(0, 0.258, 0)), v3(0.038, 0.030, 0.215), 0.012);
    const dBrim = sdRoundedCylinder(sub3(pHead, v3(0, 0.095, 0.035)), 0.278, 0.015, 0.018);
    hit.add(Math.min(dDome, dRidge, dBrim), [250, 204, 21], 0.14, 5);
  } else if (hat === "space_helmet") {
    // Classic retro LEGO open-face space helmet with rounded shell and slim chin strap!
    const dOuter = sdSphere(sub3(pHead, v3(0, 0.02, -0.01)), 0.278);
    const dFaceCut = sdRoundBox(sub3(pHead, v3(0, 0.015, 0.21)), v3(0.175, 0.135, 0.16), 0.045);
    const dBotCut = -(pHead.y + 0.185);
    const dShell = Math.max(dOuter, -dFaceCut, dBotCut);
    const dChin = sdRoundBox(sub3(pHead, v3(0, -0.148, 0.205)), v3(0.19, 0.028, 0.055), 0.014);
    const dCrest = sdRoundBox(sub3(pHead, v3(0, 0.25, -0.03)), v3(0.032, 0.04, 0.18), 0.012);
    hit.add(Math.min(dShell, dChin, dCrest), [244, 246, 250], 0.14, 5);
  } else if (hat === "cap_navy" || hat === "cap_red") {
    const capCol = hat === "cap_red" ? [220, 38, 38] : [30, 58, 138];
    const brimCol = hat === "cap_red" ? [220, 38, 38] : [15, 23, 42];
    hit.add(sdRoundedCylinder(sub3(pHead, v3(0, 0.165, 0)), 0.242, 0.068, 0.102), capCol, 0.16, 5);
    hit.add(sdRoundBox(rotX(sub3(pHead, v3(0, 0.095, 0.195)), 0.14), v3(0.182, 0.020, 0.125), 0.012), brimCol, 0.16, 5);
    if (hat === "cap_navy") {
      hit.add(sdSphere(sub3(pHead, v3(0, 0.175, 0.232)), 0.034), [250, 204, 21], 0.12, 5);
    }
  } else if (hat === "beanie_black") {
    const dDome = sdRoundedCylinder(sub3(pHead, v3(0, 0.175, 0)), 0.238, 0.075, 0.105);
    const dCuff = sdRoundedCylinder(sub3(pHead, v3(0, 0.108, 0)), 0.248, 0.022, 0.032);
    hit.add(Math.min(dDome, dCuff), [24, 28, 38], 0.22, 5);
  } else if (hat === "toque_white") {
    const dBand = sdRoundedCylinder(sub3(pHead, v3(0, 0.185, 0)), 0.222, 0.020, 0.058);
    const dPuff = sdRoundedCylinder(sub3(pHead, v3(0, 0.305, 0)), 0.268, 0.085, 0.115);
    hit.add(Math.min(dBand, dPuff), [252, 250, 245], 0.18, 5);
  } else if (hat === "knight_helmet") {
    const dOuter = sdRoundedCylinder(sub3(pHead, v3(0, 0.06, -0.01)), 0.258, 0.075, 0.235);
    const dFaceCut = sdRoundBox(sub3(pHead, v3(0, -0.01, 0.21)), v3(0.17, 0.135, 0.15), 0.03);
    const dVisorTop = sdRoundBox(rotX(sub3(pHead, v3(0, 0.155, 0.22)), -0.35), v3(0.22, 0.05, 0.06), 0.012);
    hit.add(Math.min(Math.max(dOuter, -dFaceCut), dVisorTop), [100, 116, 139], 0.18, 5);
    // Bright red molded knight plume sweeping high above the crown!
    const dPlume = Math.min(
      sdTaperedCapsule(pHead, v3(0, 0.29, 0.06), v3(0, 0.44, -0.06), 0.056, 0.044),
      sdTaperedCapsule(pHead, v3(0, 0.44, -0.06), v3(0, 0.36, -0.28), 0.044, 0.018)
    );
    hit.add(dPlume, [220, 38, 38], 0.16, 5);
  } else if (hat === "fire_helmet") {
    const dDome = sdRoundedCylinder(sub3(pHead, v3(0, 0.165, 0)), 0.242, 0.075, 0.105);
    const dBackFlare = sdRoundBox(rotX(sub3(pHead, v3(0, 0.085, -0.14)), -0.22), v3(0.265, 0.022, 0.18), 0.014);
    const dShield = sdRoundBox(sub3(pHead, v3(0, 0.185, 0.225)), v3(0.068, 0.072, 0.020), 0.012);
    hit.add(Math.min(dDome, dBackFlare), [220, 38, 38], 0.14, 5);
    hit.add(dShield, [250, 204, 21], 0.12, 5);
  }
}

// ---------- 3.18mm Minifigure Hand Props Clipped Inside the C-Claw ----------
function evalClawPropSDF(hit, pClawCenter, propType) {
  if (!propType) return;
  if (propType === "mug") {
    // Classic LEGO coffee mug: cylindrical handle clipped straight into the C-claw!
    const pm = sub3(pClawCenter, v3(0, 0.01, 0.14));
    hit.add(sdRoundedCylinder(pClawCenter, 0.036, 0.008, 0.085), [220, 38, 38], 0.14, 8);
    hit.add(sdRoundedCylinder(pm, 0.095, 0.016, 0.115), [220, 38, 38], 0.14, 8);
    hit.add(sdRoundedCylinder(sub3(pm, v3(0, 0.105, 0)), 0.076, 0.006, 0.018), [68, 36, 20], 0.25, 8);
  } else if (propType === "wrench") {
    const pw = rotX(pClawCenter, 0.22);
    hit.add(sdRoundedCylinder(sub3(pw, v3(0, 0.08, 0)), 0.034, 0.008, 0.22), [148, 163, 184], 0.14, 8);
    const headP = sub3(pw, v3(0, 0.31, 0));
    const dJaw = Math.max(
      sdRoundedCylinder(rotX(headP, Math.PI / 2), 0.092, 0.012, 0.028),
      -sdRoundBox(sub3(headP, v3(0, 0.055, 0)), v3(0.042, 0.075, 0.06), 0.006)
    );
    hit.add(dJaw, [148, 163, 184], 0.14, 8);
  } else if (propType === "sword") {
    const ps = rotX(pClawCenter, -0.55);
    hit.add(sdRoundedCylinder(ps, 0.034, 0.008, 0.10), [71, 85, 105], 0.18, 8);
    hit.add(sdSphere(sub3(ps, v3(0, -0.105, 0)), 0.044), [250, 204, 21], 0.14, 8);
    hit.add(sdRoundBox(sub3(ps, v3(0, 0.095, 0)), v3(0.145, 0.025, 0.036), 0.009), [250, 204, 21], 0.14, 8);
    hit.add(sdRoundBox(sub3(ps, v3(0, 0.42, 0)), v3(0.040, 0.31, 0.016), 0.007), [226, 232, 240], 0.10, 8);
  } else if (propType === "flashlight" || propType === "megaphone") {
    const pf = rotX(pClawCenter, 1.45);
    hit.add(sdRoundedCylinder(pf, 0.036, 0.008, 0.11), [30, 41, 59], 0.18, 8);
    hit.add(sdRoundedCylinder(sub3(pf, v3(0, 0.11, 0)), 0.072, 0.014, 0.045), [51, 65, 85], 0.16, 8);
    hit.add(
      sdRoundedCylinder(sub3(pf, v3(0, 0.155, 0)), 0.058, 0.006, 0.012),
      propType === "flashlight" ? [254, 240, 138] : [226, 232, 240],
      propType === "flashlight" ? 0.03 : 0.16,
      8
    );
  } else if (propType === "croissant") {
    const pc = rotY(sub3(pClawCenter, v3(0, 0.03, 0.08)), 0.35);
    const dCr = Math.min(
      sdRoundBox(pc, v3(0.085, 0.048, 0.060), 0.028),
      Math.min(
        sdRoundBox(rotY(sub3(pc, v3(-0.085, -0.005, 0.032)), 0.45), v3(0.062, 0.038, 0.046), 0.022),
        sdRoundBox(rotY(sub3(pc, v3(0.085, -0.005, 0.032)), -0.45), v3(0.062, 0.038, 0.046), 0.022)
      )
    );
    hit.add(dCr, [245, 158, 11], 0.18, 8);
  } else if (propType === "crystal") {
    const pk = sub3(pClawCenter, v3(0, 0.10, 0.02));
    hit.add(sdRoundedCylinder(pClawCenter, 0.032, 0.006, 0.08), [148, 163, 184], 0.18, 8);
    hit.add(sdTaperedCapsule(pk, v3(0, -0.02, 0), v3(0, 0.22, 0), 0.065, 0.012), [56, 189, 248], 0.04, 8);
    hit.add(sdTaperedCapsule(pk, v3(0, 0.0, 0), v3(0.09, 0.14, 0.02), 0.045, 0.010), [125, 211, 252], 0.04, 8);
    hit.add(sdTaperedCapsule(pk, v3(0, 0.0, 0), v3(-0.08, 0.13, -0.02), 0.042, 0.010), [56, 189, 248], 0.04, 8);
  } else if (propType === "flag") {
    const pf = rotX(pClawCenter, 0.18);
    hit.add(sdRoundedCylinder(sub3(pf, v3(0, 0.22, 0)), 0.026, 0.006, 0.34), [226, 232, 240], 0.16, 8);
    hit.add(sdRoundBox(sub3(pf, v3(0.14, 0.44, 0)), v3(0.14, 0.09, 0.015), 0.006), [220, 38, 38], 0.16, 8);
  } else if (propType === "brick_2x2") {
    addStuddedBrick(hit, pClawCenter, v3(0, 0.02, 0.10), v3(0.14, 0.085, 0.14), [239, 68, 68], 0.14, 8, true);
  }
}

// ---------- Canonical LEGO Minifigure SDF Evaluator (+ Anti-Drift Comparison Modes) ----------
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
  if (roll !== 0) {
    p = add3(rotZ(sub3(p, v3(0, -0.82, 0)), -roll), v3(0, -0.82, 0));
  }
  p = rotY(p, -yaw);
  if (bodyPitch !== 0) {
    p = add3(rotX(sub3(p, v3(0, -0.78, 0)), -bodyPitch), v3(0, -0.78, 0));
  }

  const hit = new SceneHit();
  const dBound = len3(p) - 2.35;
  if (dBound > 0.22) {
    hit.d = dBound;
    hit.color = [0, 0, 0];
    hit.roughness = 0.5;
    hit.id = 0;
    return hit;
  }
  const isRobloxDrift = driftMode === "roblox-r6";
  const isVoxelDrift = driftMode === "minecraft-voxel";
  const isHumanDrift = driftMode === "human-fingers";

  const pWaist = rotX(sub3(p, v3(0, -0.15, 0)), -waistPitch);
  const pUpper = add3(pWaist, v3(0, -0.15, 0));

  // 1. Torso: Authentic LEGO Trapezoid vs. Roblox 2x2x1 Box Drift
  const pTorso = sub3(pUpper, v3(0, 0.125, 0));
  const dTorso = isRobloxDrift
    ? sdRoundBox(pTorso, v3(0.34, 0.30, 0.165), 0.026)
    : isVoxelDrift
    ? sdRoundBox(pTorso, v3(0.30, 0.27, 0.155), 0.003)
    : sdTrapezoidTorso(pTorso, 0.312, 0.240, 0.262, 0.152, 0.020);

  if (dTorso < hit.d) {
    let col = pal.top;
    if (pTorso.z > 0.115 && !isVoxelDrift) {
      const det = pal.details || [];
      if (det.includes("collar_v")) {
        if (pTorso.y > 0.175 && Math.abs(pTorso.x) < (pTorso.y - 0.15) * 0.95) col = pal.skin;
      }
      if (det.includes("hivis_stripes")) {
        // Reflective silver & neon-yellow safety vest stripes + zipper
        if (Math.abs(pTorso.y + 0.10) < 0.036) col = [226, 232, 240];
        else if (Math.abs(Math.abs(pTorso.x) - 0.13) < 0.032 && pTorso.y > -0.12) col = [226, 232, 240];
        else if (Math.abs(pTorso.x) < 0.015) col = [30, 41, 59];
      }
      if (det.includes("space_orbit")) {
        // Original trademark-free golden planet + orbiting ring emblem
        const rOrb = Math.hypot(pTorso.x * 0.85 + pTorso.y * 0.35, pTorso.y * 1.45 - pTorso.x * 0.45);
        if (Math.hypot(pTorso.x, pTorso.y - 0.02) < 0.072) col = [250, 204, 21];
        else if (Math.abs(rOrb - 0.145) < 0.016) col = [250, 204, 21];
        else if (Math.hypot(pTorso.x - 0.13, pTorso.y - 0.09) < 0.032) col = [220, 38, 38];
      }
      if (det.includes("chef_buttons")) {
        for (const by of [0.06, -0.04, -0.14]) {
          if (Math.hypot(pTorso.x - 0.065, pTorso.y - by) < 0.018 || Math.hypot(pTorso.x + 0.065, pTorso.y - by) < 0.018) {
            col = [30, 41, 59];
          }
        }
      }
      if (det.includes("neckerchief")) {
        if (pTorso.y > 0.145 && Math.abs(pTorso.x) < 0.135 && pTorso.y > 0.23 - Math.abs(pTorso.x) * 0.65) {
          col = pal.accent || [220, 38, 38];
        }
      }
      if (det.includes("police_badge")) {
        if (Math.abs(pTorso.x) < 0.026 && pTorso.y > -0.16 && pTorso.y < 0.21) col = [203, 213, 225];
        const sx = pTorso.x + 0.13;
        const sy = pTorso.y - 0.08;
        const ang = Math.atan2(sy, sx);
        if (Math.hypot(sx, sy) < 0.042 + 0.018 * Math.cos(ang * 5)) col = [250, 204, 21];
      }
      if (det.includes("stripes_horiz")) {
        if (Math.floor((pTorso.y + 0.5) / 0.085) & 1) col = [241, 245, 249];
      }
      if (det.includes("knight_crest")) {
        const ty = 0.14 - pTorso.y;
        if (ty >= 0 && ty <= 0.24 && Math.abs(pTorso.x) < 0.12 - Math.max(0, ty - 0.10) * 0.8) {
          col = Math.abs(pTorso.x) < 0.028 || Math.abs(pTorso.y - 0.02) < 0.025 ? [250, 204, 21] : [220, 38, 38];
        }
      }
      if (det.includes("triangle_badge")) {
        const ty = 0.14 - pTorso.y;
        if (ty >= 0 && ty <= 0.19 && Math.abs(pTorso.x) <= ty * 0.58) col = [248, 250, 252];
      }
      if (det.includes("moon_badge")) {
        const d1 = Math.hypot(pTorso.x + 0.11, pTorso.y - 0.06);
        const d2 = Math.hypot(pTorso.x + 0.088, pTorso.y - 0.075);
        if (d1 < 0.062 && d2 > 0.046) col = [253, 224, 71];
      }
      if (det.includes("hoodie_strings")) {
        if ((Math.abs(pTorso.x - 0.055) < 0.014 || Math.abs(pTorso.x + 0.055) < 0.014) && pTorso.y > 0.06 && pTorso.y < 0.23) {
          col = [255, 255, 255];
        }
      }
      if (det.includes("belt")) {
        if (pTorso.y < -0.20) {
          col = Math.abs(pTorso.x) < 0.048 ? [250, 204, 21] : [24, 28, 38];
        }
      }
    }
    hit.add(dTorso, col, isRobloxDrift ? 0.36 : 0.17, 2);
  }

  // Optional Brick Back Accessories (Space Air Tanks / Brick Backpack)
  if (effectiveBackProp === "air_tanks" && driftMode === "none") {
    const ptL = sub3(pUpper, v3(-0.095, 0.17, -0.235));
    const ptR = sub3(pUpper, v3(0.095, 0.17, -0.235));
    hit.add(Math.min(sdRoundedCylinder(ptL, 0.078, 0.025, 0.19), sdRoundedCylinder(ptR, 0.078, 0.025, 0.19)), [244, 246, 250], 0.15, 3);
    hit.add(sdRoundBox(sub3(pUpper, v3(0, 0.22, -0.19)), v3(0.14, 0.11, 0.05), 0.014), [226, 232, 240], 0.18, 3);
  } else if (effectiveBackProp === "backpack_cyan" && driftMode === "none") {
    const pBag = sub3(pUpper, v3(0, 0.12, -0.235));
    hit.add(sdRoundBox(pBag, v3(0.20, 0.21, 0.095), 0.022), [14, 165, 233], 0.18, 3);
    hit.add(sdRoundBox(sub3(pBag, v3(0, -0.06, -0.08)), v3(0.14, 0.09, 0.035), 0.014), [56, 189, 248], 0.16, 3);
  }

  // 2. Neck Post
  hit.add(sdRoundedCylinder(sub3(pUpper, v3(0, 0.415, 0)), 0.104, 0.010, 0.052), pal.skin, 0.16, 4);

  // 3. Head Cylinder + Iconic Open Hollow Top Stud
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
    if (pHeadLocal.z > 0.08) {
      const u = pHeadLocal.x / 0.42;
      const v = pHeadLocal.y / 0.37;
      const decal = evalFaceDecal(u, v, expression, { gazeX, gazeY, brows });
      if (decal) hCol = decal;
    }
    hit.add(dHead, hCol, isRobloxDrift ? 0.30 : 0.15, 4);
  }

  // Open Recessed Hollow LEGO Top Stud (present on all authentic minifigures, omitted on Roblox/Voxel drift!)
  if (!isRobloxDrift && !isVoxelDrift) {
    const pStud = sub3(pHeadLocal, v3(0, 0.214, 0));
    const dStudOuter = sdRoundedCylinder(pStud, 0.102, 0.009, 0.046);
    const dStudHollow = sdRoundedCylinder(sub3(pStud, v3(0, 0.028, 0)), 0.060, 0.005, 0.036);
    hit.add(Math.max(dStudOuter, -dStudHollow), pal.skin, 0.15, 4);
  }

  if (isHumanDrift) {
    hit.add(sdRoundBox(sub3(pHeadLocal, v3(0, -0.01, 0.245)), v3(0.036, 0.056, 0.070), 0.020), [242, 180, 140], 0.35, 4);
  }

  // Molded ABS Hairpiece / Helmet
  evalMinifigHeadgearSDF(hit, pHeadLocal, pal, driftMode);

  // 4. Arms & Hands: Angled Curved Minifigure Arms + C-Claws vs. Roblox 1x2x1 Flat Block Arms
  for (const side of [-1, 1]) {
    const pitch = side < 0 ? armLPitch : armRPitch;
    if (isRobloxDrift) {
      // Roblox R6 Drift: straight flush 1x2x1 rectangular block arm ending in a flat fingerless block!
      const pSh = sub3(pUpper, v3(side * 0.505, 0.31, 0));
      const pArmLoc = rotX(pSh, -pitch);
      hit.add(sdRoundBox(sub3(pArmLoc, v3(0, -0.19, 0)), v3(0.158, 0.32, 0.158), 0.024), pal.sleeve, 0.34, 6);
      hit.add(sdRoundBox(sub3(pArmLoc, v3(0, -0.45, 0)), v3(0.154, 0.065, 0.154), 0.020), pal.skin, 0.30, 7);
    } else {
      // Authentic LEGO Minifigure Arm: shoulder pivot on slanted trapezoid side -> curved angled arm -> cylindrical wrist -> glossy C-claw!
      const pSh = sub3(pUpper, v3(side * 0.268, 0.285, 0));
      const pArmLoc = rotX(pSh, -pitch);
      const pElb = v3(side * 0.118, -0.205, 0.018);
      const pWristCuff = v3(side * 0.132, -0.395, 0.095);
      const pWristPeg = v3(side * 0.136, -0.448, 0.122);
      const pClaw = v3(side * 0.140, -0.505, 0.162);

      const dUpperArm = sdTaperedCapsule(pArmLoc, v3(0, 0, 0), pElb, 0.088, 0.080);
      const dForeArm = sdTaperedCapsule(pArmLoc, pElb, pWristCuff, 0.080, 0.066);
      hit.add(Math.min(dUpperArm, dForeArm), pal.sleeve, 0.17, 6);
      hit.add(sdTaperedCapsule(pArmLoc, pWristCuff, pWristPeg, 0.048, 0.046), pal.skin, 0.15, 7);

      const pHandLocal = sub3(pArmLoc, pClaw);
      if (isHumanDrift) {
        let dFingers = sdRoundBox(pHandLocal, v3(0.085, 0.055, 0.045), 0.015);
        for (let f = -2; f <= 2; f++) {
          dFingers = Math.min(dFingers, sdRoundBox(sub3(pHandLocal, v3(f * 0.036, -0.095, 0.01)), v3(0.013, 0.068, 0.014), 0.006));
        }
        hit.add(dFingers, [242, 180, 140], 0.35, 7);
      } else {
        hit.add(sdMinifigCClaw(pHandLocal, side, 0), pal.skin, 0.14, 7);
      }

      if (driftMode === "none") {
        const activeProp = side < 0 ? handPropL : handPropR || (hasMug ? "mug" : null);
        evalClawPropSDF(hit, pHandLocal, activeProp);
      }
    }
  }

  // 5. T-Shaped Hip / Pelvis Piece + Hinged Dual Legs with Front Toe Step
  if (isRobloxDrift) {
    // Roblox R6 Drift: flush 1x2x1 rectangular legs with zero hip belt bar and zero toe step
    for (const side of [-1, 1]) {
      const pitch = side < 0 ? legLPitch : legRPitch;
      const pHip = sub3(p, v3(side * 0.172, -0.16, 0));
      const pLegLoc = rotX(pHip, -pitch);
      hit.add(sdRoundBox(sub3(pLegLoc, v3(0, -0.34, 0)), v3(0.164, 0.34, 0.164), 0.024), pal.pants, 0.38, 9);
    }
  } else {
    // Authentic LEGO T-Hip Pelvis Bar + Central Crotch Divider Tab!
    hit.add(sdRoundBox(sub3(p, v3(0, -0.210, 0)), v3(0.308, 0.066, 0.152), 0.014), pal.hip, 0.18, 9);
    hit.add(sdRoundBox(sub3(p, v3(0, -0.340, 0)), v3(0.030, 0.105, 0.144), 0.007), pal.hip, 0.18, 9);

    const legH = shortLegs ? 0.215 : 0.285;
    const legCenterY = shortLegs ? -0.22 : -0.295;
    const toeY = shortLegs ? -0.39 : -0.525;

    for (const side of [-1, 1]) {
      const pitch = shortLegs ? 0 : side < 0 ? legLPitch : legRPitch;
      const pHipPivot = sub3(p, v3(side * 0.166, -0.285, 0));
      const pLegLoc = rotX(pHipPivot, -pitch);
      // Curved hip hinge barrel top + vertical rectangular leg + iconic LEGO front toe step!
      const dBarrel = sdRoundedCylinder(rotZ(pLegLoc, Math.PI / 2), 0.146, 0.012, 0.128);
      const dShaft = sdRoundBox(sub3(pLegLoc, v3(0, legCenterY, 0)), v3(0.130, legH, 0.148), 0.014);
      const dToe = sdRoundBox(sub3(pLegLoc, v3(0, toeY, 0.036)), v3(0.130, 0.065, 0.145), 0.012);
      hit.add(Math.min(dBarrel, dShaft, dToe), pal.pants, 0.18, 9);
    }
  }

  return hit;
}

// ---------- Brick Baseplate & Tile Floor Surface Evaluator ----------
function evalFloorSurface(fp, floorStyle, col1, col2, phase = 0.5) {
  if (floorStyle === "roblox_smooth_grid") {
    const cell = 0.34;
    const gx = Math.floor(fp.x / cell);
    const gz = Math.floor(fp.z / cell);
    const fx = fp.x / cell - gx - 0.5;
    const fz = fp.z / cell - gz - 0.5;
    const base = (gx + gz) & 1 ? [182, 194, 210] : [168, 182, 198];
    const isSeam = Math.abs(fx) > 0.468 || Math.abs(fz) > 0.468;
    return isSeam ? [base[0] * 0.88, base[1] * 0.88, base[2] * 0.88] : base;
  }
  if (floorStyle === "city_road_plate") {
    if (fp.z <= -0.62 || fp.z >= 0.72) {
      const seam = Math.abs((fp.x / 0.64) - Math.round(fp.x / 0.64)) < 0.025;
      return seam ? [168, 178, 192] : [208, 216, 226];
    }
    if (Math.abs(fp.z - 0.05) < 0.042 && Math.abs(((fp.x + phase * 0.4) % 0.64 + 0.64) % 0.64 - 0.32) < 0.17) {
      return [250, 204, 21];
    }
    if (Math.abs(fp.z + 0.56) < 0.026 || Math.abs(fp.z - 0.66) < 0.026) return [241, 245, 249];
    return [71, 85, 105];
  }
  if (floorStyle === "wood_tile_bricks") {
    const plankW = 0.32;
    const row = Math.floor(fp.z / plankW);
    const fz = fp.z / plankW - row;
    const stagger = (row & 1) * 0.64;
    const colIdx = Math.floor((fp.x + stagger) / 1.28);
    const fx = (fp.x + stagger) / 1.28 - colIdx;
    const isSeam = fz < 0.04 || fz > 0.96 || fx < 0.02 || fx > 0.98;
    const base = (row + colIdx) & 1 ? col1 : col2;
    return isSeam ? [base[0] * 0.78, base[1] * 0.78, base[2] * 0.78] : base;
  }
  if (floorStyle === "checker_tile_bricks" || floorStyle === "subway_tile_plate") {
    const sz = STUD_PITCH * 2;
    const gx = Math.floor(fp.x / sz);
    const gz = Math.floor(fp.z / sz);
    const fx = fp.x / sz - gx;
    const fz = fp.z / sz - gz;
    const isGrout = fx < 0.032 || fx > 0.968 || fz < 0.032 || fz > 0.968;
    const base = (gx + gz) & 1 ? col1 : col2;
    return isGrout ? [base[0] * 0.80, base[1] * 0.80, base[2] * 0.80] : base;
  }
  if (floorStyle === "lava_studs") {
    const w = Math.sin(fp.x * 3.8 + phase * 6.28) + Math.cos(fp.z * 3.4 - phase * 6.28);
    if (w > 0.65) return [254, 240, 138];
    if (w > -0.25) return [249, 115, 22];
    return [185, 28, 28];
  }
  // Studded baseplate flat slab color (3D cylindrical studs sit directly above via addBaseplateStuds!)
  const gx = Math.floor(fp.x / STUD_PITCH);
  const gz = Math.floor((fp.z + STUD_PITCH * 0.5) / STUD_PITCH);
  const fx = fp.x / STUD_PITCH - gx - 0.5;
  const fz = fp.z / STUD_PITCH - gz;
  const r = Math.hypot(fx, fz);
  const base = (gx + gz) & 1 ? col1 : col2;
  // Subtle AO ring around each stud base + distant stud hint past 3D cutoff
  if (r < 0.34 && (Math.abs(fp.x) > 2.5 || Math.abs(fp.z) > 2.5)) {
    return [clamp(base[0] * 1.08, 0, 255), clamp(base[1] * 1.08, 0, 255), clamp(base[2] * 1.08, 0, 255)];
  }
  if (r > 0.30 && r < 0.38) {
    return [base[0] * 0.90, base[1] * 0.90, base[2] * 0.90];
  }
  return base;
}

export function render3DViewport(width, height, rawSceneFn, camCfg = {}) {
  const buf = new Uint8Array(width * height * 4);
  const ro = camCfg.ro || v3(0, 0.30, 3.15);
  const ta = camCfg.ta || v3(0, 0.06, 0);
  const fov = camCfg.fov || 1.9;
  const bgTop = camCfg.bgTop || [125, 198, 252];
  const bgBot = camCfg.bgBot || [224, 242, 254];
  const floorY = camCfg.floorY === undefined ? -0.86 : camCfg.floorY;
  const floorStyle = camCfg.floorStyle || "studded_baseplate";
  const floorPhase = camCfg.phase ?? 0.5;
  const floorColor1 = camCfg.floorColor1 || [74, 184, 92];
  const floorColor2 = camCfg.floorColor2 || [66, 174, 84];
  const studColor = camCfg.studColor || floorColor1;

  // Automatically compose 3D raised baseplate studs into the scene unless disabled!
  const sceneFn =
    floorY !== null && floorStyle !== "roblox_smooth_grid"
      ? (p) => {
          const hit = rawSceneFn(p);
          addBaseplateStuds(hit, p, floorY, studColor, { floorStyle, phase: floorPhase });
          return hit;
        }
      : rawSceneFn;

  const fw = norm3(sub3(ta, ro));
  const rt = norm3(cross3(fw, v3(0, 1, 0)));
  const up = cross3(rt, fw);

  const keyLight = norm3(v3(0.58, 0.84, 0.66));
  const fillLight = norm3(v3(-0.65, 0.38, 0.55));
  const rimLight = norm3(v3(-0.52, 0.58, -0.76));

  const calcNormal = (p, centerDist) => {
    const e = 0.0022;
    const d0 = centerDist ?? sceneFn(p).d;
    const dx = sceneFn(v3(p.x + e, p.y, p.z)).d - d0;
    const dy = sceneFn(v3(p.x, p.y + e, p.z)).d - d0;
    const dz = sceneFn(v3(p.x, p.y, p.z + e)).d - d0;
    return norm3(v3(dx, dy, dz));
  };

  const calcSoftShadow = (orig, dir) => {
    const h1 = sceneFn(add3(orig, mul3(dir, 0.11))).d;
    const h2 = sceneFn(add3(orig, mul3(dir, 0.26))).d;
    return clamp(0.54 + 0.46 * Math.min(h1 * 8.5, h2 * 4.6), 0.54, 1.0);
  };

  for (let py = 0; py < height; py++) {
    const ny = 1 - (2 * (py + 0.5)) / height;
    const vGrad = py / height;
    for (let px = 0; px < width; px++) {
      const nx = ((2 * (px + 0.5)) / width - 1) * (width / height);
      const rd = norm3(add3(add3(mul3(rt, nx), mul3(up, ny)), mul3(fw, fov)));

      let r = mix(bgTop[0], bgBot[0], vGrad);
      let g = mix(bgTop[1], bgBot[1], vGrad);
      let b = mix(bgTop[2], bgBot[2], vGrad);

      const ocx = ro.x;
      const ocy = ro.y - 0.05;
      const ocz = ro.z;
      const bSphere = ocx * rd.x + ocy * rd.y + ocz * rd.z;
      const cSphere = ocx * ocx + ocy * ocy + ocz * ocz - 4.6 * 4.6;
      const disc = bSphere * bSphere - cSphere;

      let t = disc > 0 ? Math.max(0.2, -bSphere - Math.sqrt(disc)) : 99.0;
      let tMax = disc > 0 ? Math.min(9.5, -bSphere + Math.sqrt(disc)) : 0.0;
      let tf = -1;
      if (floorY !== null && rd.y < -0.001) {
        tf = (floorY - ro.y) / rd.y;
        if (tf > 0 && tf < tMax) tMax = tf + 0.01;
      }

      let hit = null;
      const maxSteps = camCfg.maxSteps || 52;
      if (disc > 0 && tMax > 0.2) {
        for (let step = 0; step < maxSteps; step++) {
          if (t > tMax) break;
          const pos = add3(ro, mul3(rd, t));
          const res = sceneFn(pos);
          if (res.d < 0.0040) {
            hit = { pos, res, t };
            break;
          }
          // Cap step size inside the thin raised-stud layer so rays never skip across cell boundaries
          t += floorY !== null && pos.y < floorY + 0.15 ? Math.min(res.d, 0.072) : res.d;
        }
      }

      if (hit && (tf <= 0 || hit.t <= tf)) {
        const rough = hit.res.roughness ?? 0.18;
        if (rough <= 0.05) {
          // Translucent Neon / Trans-Clear glowing LEGO polycarbonate element
          const base = hit.res.color;
          r = clamp(base[0] * 1.08 + 20, 0, 255);
          g = clamp(base[1] * 1.08 + 20, 0, 255);
          b = clamp(base[2] * 1.08 + 20, 0, 255);
        } else if (hit.res.id === 19 || hit.res.id === 38 || hit.res.id === 44 || hit.res.id === 63) {
          const sh = calcSoftShadow(v3(hit.pos.x, hit.pos.y, hit.pos.z + 0.03), keyLight);
          const wallLit = 0.54 + 0.44 * sh;
          const base = hit.res.color;
          r = clamp(base[0] * wallLit, 0, 255);
          g = clamp(base[1] * wallLit, 0, 255);
          b = clamp(base[2] * wallLit, 0, 255);
        } else {
          const N = calcNormal(hit.pos, hit.res.d);
          const V = mul3(rd, -1);
          const sh = dot3(N, keyLight) > 0 ? calcSoftShadow(add3(hit.pos, mul3(N, 0.014)), keyLight) : 0.54;
          const keyDiff = Math.max(0, dot3(N, keyLight)) * sh;
          const fillDiff = Math.max(0, dot3(N, fillLight)) * 0.28;
          const skyAmb = 0.36 + 0.15 * (0.5 + 0.5 * N.y);
          const aoSample = sceneFn(add3(hit.pos, mul3(N, 0.06))).d / 0.06;
          const ao = clamp(0.66 + 0.34 * aoSample, 0.60, 1.0);

          const lighting = (skyAmb + keyDiff * 0.64 + fillDiff) * ao;

          // Glossy injection-molded ABS specular highlight!
          const H = norm3(add3(keyLight, V));
          const specPow = rough < 0.20 ? 48 : 22;
          const specStrength = (rough < 0.20 ? 0.44 : 0.18) * sh;
          const spec = Math.pow(Math.max(0, dot3(N, H)), specPow) * specStrength;

          const fresnel = Math.pow(1 - Math.max(0, dot3(N, V)), 3.2);
          const rim = fresnel * Math.max(0, dot3(N, rimLight)) * 0.28;

          const base = hit.res.color;
          r = clamp(base[0] * lighting + 255 * spec + 248 * rim, 0, 255);
          g = clamp(base[1] * lighting + 252 * spec + 248 * rim, 0, 255);
          b = clamp(base[2] * lighting + 245 * spec + 255 * rim, 0, 255);
        }
      } else if (tf > 0 && tf < 14.0 && floorY !== null) {
        const fp = add3(ro, mul3(rd, tf));
        const tileCol = evalFloorSurface(fp, floorStyle, floorColor1, floorColor2, floorPhase);
        const floorShadow =
          floorStyle === "lava_studs"
            ? 1.0
            : Math.abs(fp.x) < 2.2 && Math.abs(fp.z) < 2.0
            ? calcSoftShadow(v3(fp.x, floorY + 0.025, fp.z), keyLight)
            : 1.0;
        const fade = Math.exp(-0.048 * tf * tf);
        r = mix(r, clamp(tileCol[0] * floorShadow, 0, 255), fade);
        g = mix(g, clamp(tileCol[1] * floorShadow, 0, 255), fade);
        b = mix(b, clamp(tileCol[2] * floorShadow, 0, 255), fade);
      }

      const idx = (py * width + px) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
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

// ---------- Brick-Built Architectural Backdrops & Multi-Part Props ----------
function addBrickWallBackdrop(hit, p, wallCol = [226, 232, 240], trimCol = [203, 213, 225]) {
  if (p.z - (-0.75) > hit.d) return;
  const dWall = sdRoundBox(sub3(p, v3(0, 0.35, -1.08)), v3(2.8, 1.55, 0.06), 0.01);
  if (dWall < hit.d) {
    // Staggered horizontal brick mortar seams!
    const row = Math.floor((p.y + 4) / 0.22);
    const fy = ((p.y + 4) / 0.22) - row;
    const stagger = (row & 1) * 0.32;
    const fx = (((p.x + stagger + 4) / 0.64) % 1 + 1) % 1;
    const isSeam = fy < 0.045 || fx < 0.025;
    const base = p.y < -0.22 ? trimCol : wallCol;
    const col = isSeam ? [base[0] * 0.84, base[1] * 0.84, base[2] * 0.84] : base;
    hit.add(dWall, col, 0.28, 19);
  }
}

function addTwinBellBrickAlarmClock(hit, p, center, squash = 1.0, tilt = 0.0) {
  const q0 = sub3(p, center);
  if (len3(q0) - 0.38 > hit.d) return;
  const q = rotZ(q0, tilt);
  const qs = v3(q.x, q.y / squash, q.z);
  const qCyl = rotX(qs, Math.PI / 2);
  hit.add(sdRoundedCylinder(qCyl, 0.175, 0.022, 0.072), [220, 38, 38], 0.16, 21);
  const dDial = sdRoundedCylinder(add3(qCyl, v3(0, 0.018, 0)), 0.138, 0.008, 0.068);
  if (dDial < hit.d) {
    let dCol = [255, 255, 255];
    if (qs.z > 0.05) {
      const r = Math.hypot(qs.x, qs.y);
      const handMin = Math.abs(qs.x) < 0.015 && qs.y > -0.01 && qs.y < 0.105;
      const handHr = Math.abs(qs.x * 0.65 - qs.y * 0.76) < 0.016 && qs.x < 0.01 && qs.y < 0.01 && r < 0.084;
      const ticks = r > 0.106 && r < 0.126 && (Math.abs(qs.x) < 0.015 || Math.abs(qs.y) < 0.015);
      if (handMin || handHr || r < 0.022 || ticks) dCol = [15, 23, 42];
    }
    hit.add(dDial, dCol, 0.16, 22);
  }
  // Yellow brick dome bells on top
  hit.add(Math.min(sdSphere(sub3(q, v3(-0.125, 0.195 * squash, 0)), 0.058), sdSphere(sub3(q, v3(0.125, 0.195 * squash, 0)), 0.058)), [250, 204, 21], 0.12, 23);
  hit.add(sdRoundedCylinder(sub3(q, v3(0, 0.205 * squash, 0)), 0.018, 0.005, 0.045), [226, 232, 240], 0.14, 23);
}

function addBrickLaptop(hit, p, baseCenter) {
  const q = sub3(p, baseCenter);
  if (len3(q) - 0.62 > hit.d) return;
  const dBase = sdRoundBox(q, v3(0.35, 0.022, 0.24), 0.010);
  if (dBase < hit.d) {
    let bCol = [203, 213, 225];
    if (q.y > 0.012 && Math.abs(q.x) < 0.28 && q.z > -0.16 && q.z < 0.08) {
      const kx = Math.abs(((q.x + 1) * 18) % 1 - 0.5);
      const kz = Math.abs(((q.z + 1) * 18) % 1 - 0.5);
      if (kx < 0.38 && kz < 0.38) bCol = [30, 41, 59];
    }
    hit.add(dBase, bCol, 0.18, 24);
  }
  const pScr = rotX(sub3(q, v3(0, 0.22, 0.22)), -0.22);
  const dLid = sdRoundBox(pScr, v3(0.35, 0.22, 0.016), 0.010);
  if (dLid < hit.d) {
    let sCol = [51, 65, 85];
    if (pScr.z < -0.008 && Math.abs(pScr.x) < 0.31 && Math.abs(pScr.y) < 0.18) {
      sCol = [224, 242, 254];
      if (Math.abs(pScr.x) < 0.24 && (Math.abs(pScr.y - 0.08) < 0.026 || Math.abs(pScr.y) < 0.026 || Math.abs(pScr.y + 0.08) < 0.026)) {
        sCol = [239, 68, 68];
      }
    }
    hit.add(dLid, sCol, pScr.z < -0.008 ? 0.04 : 0.20, 25);
  }
}

function addBrickDragon(hit, p, center, phase = 0.5, scale = 1.0) {
  const q = mul3(sub3(p, center), 1 / scale);
  if ((len3(q) - 0.85) * scale > hit.d) return;
  // Brick-built dragon with studded blocky torso, stepped snout, 1x1 yellow round stud eyes & hinged flat brick wings!
  addStuddedBrick(hit, q, v3(0, 0, 0), v3(0.16, 0.13, 0.22), [22, 163, 74], 0.16, 53, true);
  const ph = sub3(q, v3(0, 0.18, 0.16));
  const dHead = sdRoundBox(ph, v3(0.13, 0.11, 0.16), 0.014) * scale;
  if (dHead < hit.d) {
    const isEye = ph.z > 0.04 && Math.abs(Math.abs(ph.x) - 0.08) < 0.045 && Math.abs(ph.y - 0.02) < 0.038;
    hit.add(dHead, isEye ? [250, 204, 21] : [34, 197, 94], 0.14, 53);
  }
  // Trans-orange brick flame burst from jaw
  hit.add(sdTaperedCapsule(sub3(ph, v3(0, -0.02, 0.22)), v3(0, 0, 0), v3(0, 0.02, 0.18 + Math.sin(phase * 12) * 0.04), 0.055, 0.015) * scale, [249, 115, 22], 0.04, 53);
  // Twin hinged red brick wing plates
  const flap = Math.sin(phase * Math.PI * 6) * 0.38;
  const pwL = rotZ(sub3(q, v3(-0.26, 0.10, -0.02)), -flap);
  const pwR = rotZ(sub3(q, v3(0.26, 0.10, -0.02)), flap);
  hit.add(Math.min(sdRoundBox(pwL, v3(0.22, 0.020, 0.14), 0.008), sdRoundBox(pwR, v3(0.22, 0.020, 0.14), 0.008)) * scale, [220, 38, 38], 0.16, 53);
}

// ---------- 6 Built-In Authentic LEGO Brickfilm Showcases ----------
export function buildBrickAlarmScene(shotIndex, phase = 0.5) {
  const bgTop = [147, 197, 253];
  const bgBot = [248, 250, 252];
  const camBase = {
    fov: 1.9,
    bgTop,
    bgBot,
    floorY: -0.86,
    floorStyle: "wood_tile_bricks",
    floorColor1: [208, 156, 102],
    floorColor2: [192, 140, 88],
    studColor: [208, 156, 102]
  };

  if (shotIndex === 0) {
    const shake = Math.sin(phase * Math.PI * 8) * 0.05;
    const popY = mix(-0.14, 0.02, smoothstep(0, 0.65, phase));
    return {
      cam: { ...camBase, ro: v3(0.12 + shake * 0.22, 0.48, 2.48 - phase * 0.14), ta: v3(0, 0.24, 0.12) },
      sceneFn: (p) => {
        const hit = new SceneHit();
        hit.merge(evalMinifigSDF(p, { pos: v3(0.18, popY, -0.10), yaw: -0.16, armLPitch: -0.85, armRPitch: -0.85, expression: "shocked", theme: "city-hero" }));
        addBrickWallBackdrop(hit, p, [219, 234, 254], [241, 245, 249]);
        addStuddedBrick(hit, p, v3(0, -0.44, 0.44), v3(1.28, 0.06, 0.48), [180, 120, 72], 0.20, 20, true);
        addTwinBellBrickAlarmClock(hit, p, v3(-0.34, -0.14 + Math.abs(shake) * 1.0, 0.46), 1.0, shake * 2.0);
        return hit;
      }
    };
  }
  if (shotIndex === 1) {
    const slamT = smoothstep(0.1, 0.65, phase);
    return {
      cam: { ...camBase, ro: v3(0.84, 0.44, 2.58), ta: v3(-0.02, 0.14, 0.15) },
      sceneFn: (p) => {
        const hit = new SceneHit();
        hit.merge(evalMinifigSDF(p, { pos: v3(0.24, 0, -0.02), yaw: -0.36, waistPitch: slamT * 0.18, armRPitch: mix(-2.0, -0.80, slamT), armLPitch: -0.25, expression: "slam", theme: "city-hero" }));
        addBrickWallBackdrop(hit, p, [219, 234, 254], [241, 245, 249]);
        addStuddedBrick(hit, p, v3(0, -0.44, 0.44), v3(1.28, 0.06, 0.48), [180, 120, 72], 0.20, 20, true);
        addTwinBellBrickAlarmClock(hit, p, v3(-0.24, -0.22, 0.44), mix(1.0, 0.48, slamT), 0);
        return hit;
      }
    };
  }
  if (shotIndex === 2) {
    return {
      cam: { ...camBase, ro: v3(Math.sin(phase * 0.6 - 0.3) * 0.34, 0.48, 2.48), ta: v3(0, 0.20, 0.12) },
      sceneFn: (p) => {
        const hit = new SceneHit();
        hit.merge(evalMinifigSDF(p, { pos: v3(0, -0.02, -0.10), yaw: 0, headPitch: Math.sin(phase * Math.PI * 4) * 0.04, armLPitch: -0.78, armRPitch: -0.78, expression: "tears", theme: "city-hero" }));
        addBrickWallBackdrop(hit, p, [219, 234, 254], [241, 245, 249]);
        addStuddedBrick(hit, p, v3(0, -0.44, 0.44), v3(1.28, 0.06, 0.48), [180, 120, 72], 0.20, 20, true);
        addBrickLaptop(hit, p, v3(-0.04, -0.34, 0.38));
        return hit;
      }
    };
  }
  const dropT = smoothstep(0.05, 0.55, phase);
  const bounce = phase > 0.55 ? Math.abs(Math.sin((phase - 0.55) * Math.PI * 5)) * 0.08 * (1 - phase) : 0;
  return {
    cam: { ...camBase, ro: v3(0.92, 1.02, 2.58), ta: v3(0, 0.04, 0.18) },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(evalMinifigSDF(p, { pos: v3(0, -0.02, -0.12), yaw: 0, waistPitch: mix(0.1, 1.22, dropT) - bounce, armLPitch: -0.38, armRPitch: -0.38, expression: "dizzy", theme: "city-hero" }));
      addBrickWallBackdrop(hit, p, [219, 234, 254], [241, 245, 249]);
      addStuddedBrick(hit, p, v3(0, -0.44, 0.44), v3(1.28, 0.06, 0.48), [180, 120, 72], 0.20, 20, true);
      addBrickLaptop(hit, p, v3(-0.04, -0.34, 0.42));
      return hit;
    }
  };
}

export function buildSpaceCraterScene(shotIndex, phase = 0.5) {
  const hopY = shotIndex === 0 || shotIndex === 3 ? Math.sin(phase * Math.PI) * 0.36 : 0;
  const runSwing = Math.sin(phase * Math.PI * 2) * 0.55;
  return {
    cam: {
      ro: v3(shotIndex === 1 ? 0.65 : -0.35, 0.44, 2.95),
      ta: v3(0, 0.06, 0),
      fov: 1.9,
      bgTop: [15, 23, 42],
      bgBot: [30, 41, 59],
      floorY: -0.86,
      floorStyle: "space_crater_plate",
      floorColor1: [176, 186, 200],
      floorColor2: [162, 174, 190],
      studColor: [184, 194, 208]
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(shotIndex === 0 ? mix(-0.42, 0.12, phase) : 0.05, hopY, 0.12),
          yaw: shotIndex === 1 ? -0.35 : 0.24,
          armLPitch: shotIndex === 3 ? -2.4 : runSwing,
          armRPitch: shotIndex === 2 ? -1.15 : shotIndex === 3 ? -2.4 : -runSwing,
          legLPitch: shotIndex === 0 ? -runSwing : 0,
          legRPitch: shotIndex === 0 ? runSwing : 0,
          expression: shotIndex === 1 ? "shocked" : shotIndex === 3 ? "grin" : "smile",
          theme: "spaceman",
          handPropR: shotIndex >= 2 ? "crystal" : "flashlight"
        })
      );
      // Brick Lunar Rover on the left-back studded plate
      const pr = sub3(p, v3(-0.92, -0.58, -0.78));
      if (len3(pr) - 0.85 <= hit.d) {
        addStuddedBrick(hit, pr, v3(0, 0, 0), v3(0.42, 0.11, 0.28), [203, 213, 225], 0.18, 30, true);
        hit.add(sdRoundBox(sub3(pr, v3(0.18, 0.18, 0)), v3(0.08, 0.12, 0.22), 0.015), [250, 204, 21], 0.06, 30);
        for (const wx of [-0.26, 0.26]) {
          hit.add(sdRoundedCylinder(rotX(sub3(pr, v3(wx, -0.14, 0.28)), Math.PI / 2), 0.13, 0.02, 0.05), [24, 28, 38], 0.42, 30);
        }
      }
      // Glowing Trans-Neon Blue Crystal Rock Cluster on right
      if (shotIndex < 2) {
        const pc = sub3(p, v3(0.68, -0.66, 0.15));
        if (len3(pc) - 0.55 <= hit.d) {
          addStuddedBrick(hit, pc, v3(0, -0.08, 0), v3(0.28, 0.10, 0.26), [100, 116, 139], 0.22, 31, true);
          hit.add(sdTaperedCapsule(pc, v3(0, 0.02, 0), v3(0.03, 0.36, 0), 0.085, 0.015), [56, 189, 248], 0.04, 32);
          hit.add(sdTaperedCapsule(pc, v3(-0.08, 0.02, 0.04), v3(-0.18, 0.26, 0.05), 0.06, 0.012), [125, 211, 252], 0.04, 32);
        }
      }
      // Classic Brick Space Radar Beacon in background
      const pb = sub3(p, v3(0.92, -0.25, -1.08));
      if (len3(pb) - 0.85 <= hit.d) {
        addStuddedBrick(hit, pb, v3(0, -0.42, 0), v3(0.28, 0.16, 0.26), [37, 99, 235], 0.16, 33, true);
        hit.add(sdRoundedCylinder(sub3(pb, v3(0, 0.06, 0)), 0.045, 0.008, 0.34), [203, 213, 225], 0.16, 33);
        hit.add(sdSphere(sub3(pb, v3(0, 0.42, 0)), 0.065), [239, 68, 68], 0.04, 33);
      }
      return hit;
    }
  };
}

export function buildCityChaseScene(shotIndex, phase = 0.5) {
  const runSwing = Math.sin(phase * Math.PI * 4) * 0.72;
  const tripPitch = shotIndex === 2 ? smoothstep(0.1, 0.7, phase) * 1.15 : shotIndex === 3 ? 1.40 : 0;
  const sirenFlash = Math.sin(phase * Math.PI * 6) > 0;
  return {
    cam: {
      ro: v3(shotIndex === 1 ? 0.16 : 0, 0.36, 3.45),
      ta: v3(0, 0.04, 0),
      fov: 1.88,
      bgTop: sirenFlash && shotIndex < 3 ? [96, 165, 250] : [147, 197, 253],
      bgBot: [226, 232, 240],
      floorY: -0.86,
      floorStyle: "city_road_plate",
      phase,
      floorColor1: [71, 85, 105],
      floorColor2: [60, 74, 94],
      studColor: [203, 213, 225]
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(0.60, shotIndex === 3 ? -0.32 : 0, 0.14),
          yaw: shotIndex === 3 ? 0 : 0.45,
          waistPitch: tripPitch,
          armLPitch: shotIndex >= 2 ? -0.5 : runSwing,
          armRPitch: -0.95,
          legLPitch: shotIndex >= 2 ? 0 : -runSwing,
          legRPitch: shotIndex >= 2 ? 0 : runSwing,
          expression: shotIndex === 0 ? "smirk" : shotIndex === 3 ? "deadpan" : "shocked",
          theme: "robber"
        })
      );
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(-0.64, 0, -0.02),
          yaw: 0.38,
          armLPitch: shotIndex === 3 ? 0 : -runSwing,
          armRPitch: shotIndex === 3 ? -0.45 : runSwing,
          legLPitch: shotIndex === 3 ? 0 : runSwing,
          legRPitch: shotIndex === 3 ? 0 : -runSwing,
          expression: "angry",
          theme: "officer",
          handPropR: "megaphone"
        })
      );
      // Brick Police Cruiser with flashing Trans-Red / Trans-Blue 1x1 roof studs
      const pc = sub3(p, v3(-1.02, -0.52, -0.92));
      if (len3(pc) - 0.85 <= hit.d) {
        addStuddedBrick(hit, pc, v3(0, 0, 0), v3(0.56, 0.16, 0.28), [15, 23, 42], 0.16, 82, true);
        addStuddedBrick(hit, pc, v3(-0.04, 0.24, 0), v3(0.32, 0.12, 0.24), [248, 250, 252], 0.16, 82, false);
        hit.add(sdRoundBox(sub3(pc, v3(0.14, 0.23, 0)), v3(0.15, 0.09, 0.245), 0.012), [125, 211, 252], 0.06, 82);
        hit.add(sdRoundedCylinder(sub3(pc, v3(-0.06, 0.39, 0.08)), 0.055, 0.008, 0.035), [239, 68, 68], sirenFlash ? 0.03 : 0.25, 82);
        hit.add(sdRoundedCylinder(sub3(pc, v3(-0.06, 0.39, -0.08)), 0.055, 0.008, 0.035), [59, 130, 246], !sirenFlash ? 0.03 : 0.25, 82);
        for (const wx of [-0.34, 0.34]) {
          hit.add(sdRoundedCylinder(rotX(sub3(pc, v3(wx, -0.18, 0.26)), Math.PI / 2), 0.13, 0.02, 0.05), [20, 24, 32], 0.42, 82);
        }
      }
      // Brick-Built Townhouse in background
      const ph = sub3(p, v3(1.12, 0.02, -1.25));
      if (len3(ph) - 1.05 <= hit.d) {
        addStuddedBrick(hit, ph, v3(0, 0, 0), v3(0.56, 0.50, 0.28), [254, 243, 199], 0.20, 83, false);
        addStuddedBrick(hit, ph, v3(0, 0.60, 0), v3(0.62, 0.12, 0.32), [220, 38, 38], 0.18, 83, true);
        hit.add(sdRoundBox(sub3(ph, v3(-0.18, 0.08, 0.27)), v3(0.16, 0.16, 0.02), 0.01), [125, 211, 252], 0.08, 83);
      }
      // Brick Green Loot Sack + Hydrant + Jail Bars
      if (shotIndex < 3) {
        const cashY = shotIndex === 2 ? 0.56 + phase * 0.30 : 0.05;
        const pb = sub3(p, v3(0.84, cashY, 0.36));
        if (len3(pb) - 0.30 <= hit.d) {
          hit.add(sdRoundBox(pb, v3(0.14, 0.125, 0.115), 0.042), [34, 197, 94], 0.18, 80);
          hit.add(sdRoundBox(sub3(pb, v3(0, 0, 0.10)), v3(0.08, 0.04, 0.025), 0.008), [254, 240, 138], 0.16, 80);
        }
      }
      if (shotIndex >= 2) {
        const phy = sub3(p, v3(0.96, -0.62, 0.28));
        if (len3(phy) - 0.38 <= hit.d) {
          hit.add(sdRoundedCylinder(phy, 0.10, 0.018, 0.20), [220, 38, 38], 0.16, 81);
          hit.add(sdRoundedCylinder(sub3(phy, v3(0, 0.22, 0)), 0.078, 0.010, 0.032), [250, 204, 21], 0.14, 81);
        }
      }
      if (shotIndex === 3 && Math.abs(p.z - 0.80) - 0.08 <= hit.d) {
        for (const bx of [-0.9, -0.45, 0.0, 0.45, 0.9]) {
          hit.add(sdRoundedCylinder(sub3(p, v3(bx, 0.15, 0.80)), 0.028, 0.005, 1.15), [100, 116, 139], 0.14, 84);
        }
      }
      return hit;
    }
  };
}

export function buildBrickBakeryScene(shotIndex, phase = 0.5) {
  const popY = shotIndex === 0 ? mix(-0.14, 0.02, smoothstep(0, 0.65, phase)) : 0.0;
  const armWave = shotIndex === 3 ? -0.95 - Math.sin(phase * Math.PI * 4) * 0.25 : -0.72;
  return {
    cam: {
      ro: v3(shotIndex === 1 ? 0.50 : -0.30, 0.50, 2.60),
      ta: v3(0, 0.16, 0.15),
      fov: 1.9,
      bgTop: [254, 243, 199],
      bgBot: [255, 251, 235],
      floorY: -0.86,
      floorStyle: "checker_tile_bricks",
      floorColor1: [254, 249, 238],
      floorColor2: [214, 178, 138],
      studColor: [214, 178, 138]
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(0, popY, -0.10),
          yaw: shotIndex === 1 ? -0.22 : 0.12,
          armLPitch: -0.52,
          armRPitch: armWave,
          expression: shotIndex === 3 ? "grin" : "smile",
          theme: "chef",
          handPropR: shotIndex === 1 ? "croissant" : shotIndex === 2 ? "mug" : null
        })
      );
      addBrickWallBackdrop(hit, p, [254, 243, 199], [253, 230, 138]);
      // Brick Bakery Counter with exposed top studs
      addStuddedBrick(hit, p, v3(0, -0.56, 0.44), v3(1.28, 0.24, 0.42), [180, 120, 74], 0.20, 40, false);
      addStuddedBrick(hit, p, v3(0, -0.30, 0.44), v3(1.32, 0.04, 0.44), [255, 251, 235], 0.16, 40, true);
      // Brick Espresso Machine
      const pe = sub3(p, v3(-0.76, -0.09, 0.42));
      if (len3(pe) - 0.42 <= hit.d) {
        addStuddedBrick(hit, pe, v3(0, 0, 0), v3(0.19, 0.17, 0.17), [16, 185, 129], 0.16, 45, true);
        hit.add(sdRoundBox(sub3(pe, v3(0, 0.05, 0.16)), v3(0.14, 0.045, 0.04), 0.01), [226, 232, 240], 0.12, 45);
      }
      // Brick Pastry Case
      const pdc = sub3(p, v3(0.76, -0.13, 0.44));
      if (len3(pdc) - 0.42 <= hit.d) {
        hit.add(sdRoundBox(pdc, v3(0.24, 0.13, 0.18), 0.016), [224, 242, 254], 0.08, 45);
        hit.add(sdRoundedCylinder(sub3(pdc, v3(0, -0.03, 0)), 0.11, 0.016, 0.055), [244, 114, 182], 0.18, 45);
      }
      // Floating Golden 1x1 Round Brick Stud Coins on payoff!
      if (shotIndex === 3) {
        for (const cx of [-0.36, 0.0, 0.36]) {
          const pc2 = rotY(sub3(p, v3(cx, 1.02 + Math.sin(phase * 6 + cx) * 0.06, 0.12)), phase * 3.14);
          hit.add(sdRoundedCylinder(rotX(pc2, Math.PI / 2), 0.095, 0.014, 0.026), [250, 204, 21], 0.10, 43);
        }
      }
      return hit;
    }
  };
}

export function buildMasterBuilderScene(shotIndex, phase = 0.5) {
  const stackCount = shotIndex + 1;
  const sway = shotIndex === 2 ? Math.sin(phase * Math.PI * 4) * 0.08 : 0;
  const cheerJump = shotIndex === 3 ? Math.abs(Math.sin(phase * Math.PI * 2)) * 0.22 : 0;
  return {
    cam: {
      ro: v3(shotIndex === 1 ? 0.58 : -0.35, 0.42, 3.05),
      ta: v3(0, 0.08, 0),
      fov: 1.9,
      bgTop: [56, 189, 248],
      bgBot: [224, 242, 254],
      floorY: -0.86,
      floorStyle: "studded_baseplate",
      floorColor1: [74, 184, 92],
      floorColor2: [66, 174, 84],
      studColor: [74, 184, 92]
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(-0.48, cheerJump, 0.12),
          yaw: 0.36,
          armLPitch: shotIndex === 3 ? -2.4 : -0.45,
          armRPitch: shotIndex === 3 ? -2.4 : -1.15 - Math.sin(phase * Math.PI * 4) * 0.22,
          expression: shotIndex === 2 ? "shocked" : shotIndex === 3 ? "grin" : "smirk",
          theme: "builder",
          handPropR: shotIndex === 3 ? "flag" : shotIndex === 0 ? "wrench" : "brick_2x2"
        })
      );
      // Bright Primary-Color Interlocking Brick Tower on Right!
      const brickCols = [
        [220, 38, 38],
        [250, 204, 21],
        [37, 99, 235],
        [34, 197, 94]
      ];
      for (let i = 0; i < stackCount; i++) {
        const bx = 0.48 + sway * (i + 1) * 0.35;
        const by = -0.72 + i * 0.24;
        addStuddedBrick(hit, p, v3(bx, by, 0.02), v3(0.30, 0.115, 0.28), brickCols[i % brickCols.length], 0.15, 70 + i, i === stackCount - 1);
      }
      // Spare bricks scattered on the green baseplate
      addStuddedBrick(hit, p, v3(-0.88, -0.76, -0.58), v3(0.28, 0.09, 0.14), [250, 204, 21], 0.15, 75, true);
      addStuddedBrick(hit, p, v3(0.95, -0.76, -0.64), v3(0.15, 0.09, 0.28), [37, 99, 235], 0.15, 76, true);
      return hit;
    }
  };
}

export function buildCastleDragonScene(shotIndex, phase = 0.5) {
  const slashPitch = shotIndex === 1 ? -1.25 - Math.sin(phase * Math.PI * 2) * 0.35 : shotIndex === 3 ? -2.35 : -1.05;
  return {
    cam: {
      ro: v3(shotIndex === 2 ? -0.42 : 0.22, 0.44, 3.22),
      ta: v3(0, 0.06, 0),
      fov: 1.88,
      bgTop: [51, 30, 46],
      bgBot: [154, 52, 18],
      floorY: -1.04,
      floorStyle: "lava_studs",
      phase,
      floorColor1: [249, 115, 22],
      floorColor2: [220, 38, 38],
      studColor: [249, 115, 22]
    },
    sceneFn: (p) => {
      const hit = new SceneHit();
      hit.merge(
        evalMinifigSDF(p, {
          pos: v3(-0.56, 0, 0.10),
          yaw: 0.48,
          armLPitch: -0.45,
          armRPitch: slashPitch,
          expression: shotIndex === 0 ? "shocked" : shotIndex === 3 ? "grin" : "angry",
          theme: "knight",
          handPropR: "sword"
        })
      );
      // Studded Stone Brick Bridge over Lava Studs
      addStuddedBrick(hit, p, v3(0, -0.94, 0.08), v3(1.55, 0.085, 0.52), [148, 163, 184], 0.20, 90, true);
      // Castle Brick Battlement Gate behind
      if (p.z - (-0.65) <= hit.d) {
        addStuddedBrick(hit, p, v3(-0.98, 0.10, -0.98), v3(0.32, 0.96, 0.28), [100, 116, 139], 0.22, 91, true);
        addStuddedBrick(hit, p, v3(0.98, 0.10, -0.98), v3(0.32, 0.96, 0.28), [100, 116, 139], 0.22, 91, true);
        addStuddedBrick(hit, p, v3(0, 0.88, -0.98), v3(1.25, 0.18, 0.26), [100, 116, 139], 0.22, 91, true);
      }
      // Brick-Built Dragon hovering on the right!
      const dragY = shotIndex === 3 ? 0.65 + phase * 0.35 : 0.18 + Math.sin(phase * Math.PI * 4) * 0.08;
      const dragX = shotIndex === 3 ? 0.95 + phase * 0.35 : 0.62;
      addBrickDragon(hit, p, v3(dragX, dragY, 0.02), phase, 1.15);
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
  if (k.includes("chef") || k.includes("bakery")) return "chef";
  if (k.includes("officer") || k.includes("police")) return "officer";
  if (k.includes("robber") || k.includes("skater")) return "robber";
  if (k.includes("knight") || k.includes("castle")) return "knight";
  if (k.includes("fire")) return "firefighter";
  if (k.includes("zombie")) return "zombie";
  if (k.includes("commuter")) return "commuter";
  if (k.includes("builder")) return "builder";
  return "city-hero";
}

function addDeclarativeBackdrop(hit, p, backdrop = "studio", phase = 0.5) {
  if (backdrop === "subway_car") {
    addBrickWallBackdrop(hit, p, [226, 232, 240], [148, 163, 184]);
    // Brick subway windows
    for (const wx of [-0.88, 0.0, 0.88]) {
      const pw = sub3(p, v3(wx, 0.42, -1.01));
      if (len3(pw) - 0.45 <= hit.d) {
        hit.add(sdRoundBox(pw, v3(0.32, 0.24, 0.025), 0.015), [51, 65, 85], 0.20, 19);
        hit.add(sdRoundBox(sub3(pw, v3(0, 0, 0.012)), v3(0.27, 0.19, 0.020), 0.010), [125, 211, 252], 0.05, 19);
      }
    }
    // Brick-built teal subway seat on screen right + overhead yellow brick grab rail & straps!
    addStuddedBrick(hit, p, v3(0.64, -0.44, -0.76), v3(0.34, 0.06, 0.24), [20, 184, 166], 0.16, 40, true);
    addStuddedBrick(hit, p, v3(0.64, -0.18, -0.94), v3(0.34, 0.24, 0.06), [13, 148, 136], 0.16, 40, true);
    hit.add(sdRoundedCylinder(rotZ(sub3(p, v3(0, 1.18, 0.04)), Math.PI / 2), 0.028, 0.006, 1.85), [226, 232, 240], 0.14, 41);
    for (const sx of [-0.72, 0.0, 0.72]) {
      hit.add(sdRoundBox(sub3(p, v3(sx, 1.06, 0.04)), v3(0.022, 0.11, 0.022), 0.006), [148, 163, 184], 0.16, 41);
      hit.add(sdRoundBox(sub3(p, v3(sx, 0.94, 0.04)), v3(0.095, 0.055, 0.032), 0.014), [245, 158, 11], 0.14, 41);
    }
  } else if (backdrop === "bedroom") {
    addBrickWallBackdrop(hit, p, [219, 234, 254], [241, 245, 249]);
  } else if (backdrop === "bakery") {
    addBrickWallBackdrop(hit, p, [254, 243, 199], [253, 230, 138]);
  } else if (backdrop === "castle_bridge") {
    addStuddedBrick(hit, p, v3(0, -0.94, 0.08), v3(1.55, 0.085, 0.52), [148, 163, 184], 0.20, 90, true);
  }
}

function addDeclarativeProp(hit, p, prop = {}, phase = 0.5) {
  if (prop.visiblePhase) {
    const [a, b] = prop.visiblePhase;
    if (phase < a || phase > b) return;
  }
  const p0 = vecFromArr(prop.pos, v3(0, -0.35, 0.4));
  const p1 = prop.moveTo ? vecFromArr(prop.moveTo, p0) : p0;
  const center = lerpVec(p0, p1, smoothstep(0, 1, phase));
  const s0 = Number(prop.scale ?? 1.0);
  const s1 = Number(prop.scaleTo ?? s0);
  const sMul = mix(s0, s1, phase);
  const t = String(prop.type || "brick").toLowerCase();

  if (t === "alarm_clock") {
    addTwinBellBrickAlarmClock(hit, p, center, prop.squash || 1.0, prop.tilt || 0);
  } else if (t === "laptop") {
    addBrickLaptop(hit, p, center);
  } else if (t === "brick_dragon") {
    addBrickDragon(hit, p, center, phase, sMul);
  } else {
    const sz = vecFromArr(prop.size, v3(0.24, 0.12, 0.24));
    const col = Array.isArray(prop.color) ? prop.color : [239, 68, 68];
    addStuddedBrick(hit, p, center, mul3(sz, sMul), col, prop.roughness ?? 0.16, 94, prop.studs !== false);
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
    const amp = pose === "walk" ? 0.44 : 0.72;
    armLPitch = cyc * amp;
    armRPitch = -cyc * amp;
    legLPitch = -cyc * amp;
    legRPitch = cyc * amp;
  } else if (pose === "jump" || pose === "hop") {
    pos.y += Math.sin(phase * Math.PI) * 0.40;
    armLPitch = -0.85;
    armRPitch = 0.65;
    legLPitch = 0.45;
    legRPitch = -0.45;
  } else if (pose === "cheer") {
    armLPitch = -2.45;
    armRPitch = -2.45;
    pos.y += Math.abs(Math.sin(phase * Math.PI * 2)) * 0.12;
  } else if (pose === "wave" || pose === "swat") {
    armRPitch = -1.95 - Math.sin(phase * Math.PI * 6) * 0.35;
  } else if (pose === "slam") {
    const t = smoothstep(0.1, 0.7, phase);
    armRPitch = mix(-2.1, -0.85, t);
    waistPitch = t * 0.22;
  } else if (pose === "recoil") {
    const t = smoothstep(0.05, 0.6, phase);
    waistPitch = -0.26 * t;
    armLPitch = -1.35 * t;
    armRPitch = -1.25 * t;
  } else if (pose === "sit") {
    pos.y -= 0.16;
    legLPitch = -1.48;
    legRPitch = -1.48;
    armLPitch = -0.28;
    armRPitch = -0.28;
  } else if (pose === "hang_strap") {
    const sw = Math.sin(phase * Math.PI * 2) * 0.14;
    pos.y += 0.30;
    roll += sw;
    armRPitch = -3.05;
    armLPitch = -0.08;
  } else if (pose === "faceplant") {
    const t = smoothstep(0.05, 0.65, phase);
    return { pos, yaw, roll, bodyPitch: mix(0.28, 1.45, t), waistPitch: 0, headYaw, headPitch, armLPitch: -0.45, armRPitch: -0.45, legLPitch: 0, legRPitch: 0 };
  } else if (pose === "sword_slash") {
    armRPitch = -1.28 - Math.sin(phase * Math.PI * 2) * 0.32;
  }

  return { pos, yaw, roll, bodyPitch: Number(actor.bodyPitch) || 0, waistPitch, headYaw, headPitch, armLPitch, armRPitch, legLPitch, legRPitch };
}

function resolveDeclarativeCamera(shot = {}, backdrop = "studio", phase = 0.5) {
  const camSpec = shot.camera && typeof shot.camera === "object" ? shot.camera : { preset: shot.cameraPreset || "medium" };
  const preset = camSpec.preset || "medium";
  let ro = v3(0, 0.34, 3.15);
  let ta = v3(0, 0.08, 0);
  let fov = Number(camSpec.fov) || 1.9;

  if (preset === "close_up") {
    ro = v3(0, 0.44, 2.30);
    ta = v3(0, 0.24, 0.08);
  } else if (preset === "push_in") {
    ro = lerpVec(v3(0, 0.40, 3.22), v3(0, 0.36, 2.50), phase);
    ta = v3(0, 0.14, 0.05);
  } else if (preset === "pull_out") {
    ro = lerpVec(v3(0, 0.36, 2.52), v3(0, 0.42, 3.45), phase);
    ta = v3(0, 0.10, 0);
  } else if (preset === "hero_low") {
    ro = v3(0.28, 0.08, 2.75);
    ta = v3(0, 0.22, 0);
  } else if (preset === "side_track") {
    ro = lerpVec(v3(-0.55, 0.36, 3.32), v3(0.55, 0.36, 3.32), phase);
    ta = v3(mix(-0.2, 0.2, phase), 0.08, 0);
  } else if (preset === "high_iso") {
    ro = v3(0.88, 1.02, 2.92);
    ta = v3(0, 0.04, 0.12);
  } else if (preset === "wide_two_shot") {
    ro = v3(0, 0.40, 3.65);
    ta = v3(0, 0.06, 0);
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
    subway_car: { bgTop: [71, 85, 105], bgBot: [148, 163, 184], floorY: -0.86, floorStyle: "subway_tile_plate", floorColor1: [100, 116, 139], floorColor2: [82, 98, 120], studColor: [100, 116, 139] },
    bedroom: { bgTop: [147, 197, 253], bgBot: [241, 245, 249], floorY: -0.86, floorStyle: "wood_tile_bricks", floorColor1: [208, 156, 102], floorColor2: [192, 140, 88], studColor: [208, 156, 102] },
    city_street: { bgTop: [147, 197, 253], bgBot: [226, 232, 240], floorY: -0.86, floorStyle: "city_road_plate", floorColor1: [71, 85, 105], floorColor2: [60, 74, 94], studColor: [203, 213, 225] },
    space_crater: { bgTop: [15, 23, 42], bgBot: [30, 41, 59], floorY: -0.86, floorStyle: "space_crater_plate", floorColor1: [176, 186, 200], floorColor2: [162, 174, 190], studColor: [184, 194, 208] },
    bakery: { bgTop: [254, 243, 199], bgBot: [255, 251, 235], floorY: -0.86, floorStyle: "checker_tile_bricks", floorColor1: [254, 249, 238], floorColor2: [214, 178, 138], studColor: [214, 178, 138] },
    construction_site: { bgTop: [56, 189, 248], bgBot: [224, 242, 254], floorY: -0.86, floorStyle: "studded_baseplate", floorColor1: [74, 184, 92], floorColor2: [66, 174, 84], studColor: [74, 184, 92] },
    castle_bridge: { bgTop: [51, 30, 46], bgBot: [154, 52, 18], floorY: -1.04, floorStyle: "lava_studs", floorColor1: [249, 115, 22], floorColor2: [220, 38, 38], studColor: [249, 115, 22] }
  }[backdrop] || {
    bgTop: camSpec.bgTop || [219, 234, 254],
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
    explicitClipSec > 0
      ? shots.length * explicitClipSec
      : Number(specData.durationSeconds) || (sumShotSec > 0 ? sumShotSec : shots.length * 3.75);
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
    // Crisp stop-motion sampling cadence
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
  const fov = cam.fov || 1.9;
  const nx = (dot3(rel, rt) / vz) * fov;
  const ny = (dot3(rel, up) / vz) * fov;
  const aspect = 312 / 554;
  const bx = clamp(Math.round(6 + 312 * 0.5 * (1 + nx / aspect)), 78, 246);
  const by = clamp(Math.round(6 + 554 * 0.5 * (1 - ny) - 22), 20, 124);
  return { bubbleX: bx, bubbleY: by };
}

const BACKDROP_LANDMARKS = {
  subway_car: {
    empty_seat: [0.64, -0.34, -0.76],
    center_strap: [0.0, 0.94, 0.04],
    left_strap: [-0.72, 0.94, 0.04],
    right_strap: [0.72, 0.94, 0.04]
  },
  bedroom: { alarm_clock: [-0.34, -0.14, 0.46], desk_center: [0, -0.38, 0.44] },
  bakery: { counter_top: [0, -0.26, 0.44], espresso: [-0.76, -0.09, 0.42] }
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
  map.set("camera", cam.ro || v3(0, 0.34, 3.15));
  map.set("viewer", cam.ro || v3(0, 0.34, 3.15));
  const bMarks = BACKDROP_LANDMARKS[backdrop] || {};
  for (const [k, arr] of Object.entries(bMarks)) map.set(k, vecFromArr(arr));
  if (Array.isArray(specData.stageTargets)) {
    for (const st of specData.stageTargets) {
      if (st && st.id && Array.isArray(st.pos)) map.set(st.id, vecFromArr(st.pos));
    }
  }
  if (Array.isArray(shot.props)) {
    for (const pr of shot.props) {
      if (!pr) continue;
      const p0 = vecFromArr(pr.pos, v3(0, -0.3, 0.4));
      const p1 = pr.moveTo ? vecFromArr(pr.moveTo, p0) : p0;
      const center = lerpVec(p0, p1, smoothstep(0, 1, phase));
      if (pr.id) map.set(pr.id, center);
      if (pr.type && !map.has(pr.type)) map.set(pr.type, center);
    }
  }
  for (const [aid, mot] of actorMotById.entries()) {
    map.set(aid, v3(mot.pos.x, mot.pos.y + 0.62, mot.pos.z));
  }
  return map;
}

function applyActingAndInteractionToMotion(ac = {}, isLeadActor = false, baseMot = {}, shot = {}, targetMap = new Map()) {
  const mot = { ...baseMot, gazeX: 0, gazeY: 0, brows: ac.brows || "" };
  const perf = isLeadActor && shot.performance && typeof shot.performance === "object" ? shot.performance : null;

  if (!mot.brows && perf?.eyebrows) mot.brows = perf.eyebrows;
  if (perf?.bodyAttitude && ac.pose !== "faceplant" && ac.pose !== "hang_strap") {
    mot.waistPitch += parseBodyAttitudeRad(perf.bodyAttitude);
  }

  const gazeObj = ac.gaze && typeof ac.gaze === "object" ? ac.gaze : null;
  const targetKey = gazeObj?.targetId || (isLeadActor ? perf?.gazeTarget : "");
  const explicitTargetPos = gazeObj?.targetPos ? vecFromArr(gazeObj.targetPos) : null;
  const targetPos = explicitTargetPos || (targetKey && targetMap.has(targetKey) ? targetMap.get(targetKey) : null);

  if (targetPos) {
    const headWorld = v3(mot.pos.x, mot.pos.y + 0.62, mot.pos.z);
    const localRel = rotY(sub3(targetPos, headWorld), -mot.yaw);
    const horiz = Math.max(0.25, Math.hypot(localRel.x, Math.abs(localRel.z) + 0.35));
    const desiredGx = clamp((localRel.x / horiz) * 1.15, -0.95, 0.95);
    const desiredGy = clamp((localRel.y / horiz) * 0.72, -0.75, 0.75);
    mot.gazeX = desiredGx;
    mot.gazeY = desiredGy;
    if (ac.headYaw === undefined) {
      mot.headYaw = clamp(desiredGx * 0.16, -0.20, 0.20);
    }
  }

  const inter = shot.interaction && typeof shot.interaction === "object" ? shot.interaction : null;
  const isInterActor = inter && (inter.actorId ? inter.actorId === ac.castId : isLeadActor);
  if (isInterActor) {
    const intent = String(inter.intent || "").toLowerCase();
    const hand = String(inter.hand || "right").toLowerCase();
    if (intent === "point") {
      if (hand === "left") mot.armLPitch = -1.28;
      else mot.armRPitch = -1.28;
    } else if (intent === "present" || intent === "clip" || intent === "hold") {
      if (ac.pose !== "hang_strap") {
        if (hand === "both") {
          mot.armLPitch = -1.08;
          mot.armRPitch = -1.08;
        } else if (hand === "left") {
          mot.armLPitch = -1.08;
        } else {
          mot.armRPitch = -1.08;
        }
      }
    } else if (intent === "snap" || intent === "slam") {
      mot.armRPitch = -1.15;
    }
  }
  return mot;
}

function resolveSignatureActingPose(ce = {}, idx = 0) {
  const perf = ce.performanceDNA || {};
  const sig = `${perf.defaultTemperament || ""} ${perf.signatureGaze || ""} ${perf.actingMomentEn || ""}`.toLowerCase();
  if (sig.includes("deadpan") || sig.includes("unbothered")) {
    return { yaw: idx % 2 === 0 ? 0.24 : -0.24, armLPitch: -0.08, armRPitch: -0.10, expression: "deadpan", brows: "flat", gazeX: 0.55, gazeY: 0 };
  }
  if (sig.includes("side-eye") || sig.includes("hesitat") || sig.includes("anxious")) {
    return { yaw: 0.28, waistPitch: 0.12, armLPitch: -0.22, armRPitch: -1.15, expression: "shocked", brows: "left-up-right-down", gazeX: 0.78, gazeY: -0.10 };
  }
  if (sig.includes("smug") || sig.includes("overconfident")) {
    return { yaw: 0.30, waistPitch: 0.10, armLPitch: -0.20, armRPitch: -0.95, expression: "smirk", brows: "right-up-left-down", gazeX: 0.45, gazeY: 0.05 };
  }
  return { yaw: 0.30, armLPitch: -0.22, armRPitch: -0.78, expression: ce.defaultFace || "smile", brows: "raised", gazeX: 0.35, gazeY: 0 };
}

function buildDeclarativeEpisodeBuilder(specData) {
  const rawCast = Array.isArray(specData.cast) && specData.cast.length > 0 ? specData.cast : [{ id: "hero", name: "BrickHero", archetype: "classic-builder", rig: "classic-minifig" }];
  const castEntries = rawCast.map((c, idx) => {
    const vis = c.visualDNA && typeof c.visualDNA === "object" ? c.visualDNA : {};
    const theme = mapArchetypeTo3DTheme(vis.archetype || c.archetype, vis.theme3d || c.theme3d);
    return {
      id: c.id || `cast_${idx}`,
      name: c.name || `Minifig ${idx + 1}`,
      rig: vis.rig || c.rig || specData.rig || "classic-minifig",
      theme,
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
          const bc = lerpVec(b0, b1, phase);
          const sz = vecFromArr(blk.size, v3(0.24, 0.12, 0.24));
          const col = Array.isArray(blk.color) ? blk.color : [239, 68, 68];
          addStuddedBrick(hit, p, bc, sz, col, blk.roughness ?? 0.16, 95, blk.studs !== false);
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
  const durations = Array.isArray(shotDurationsOrScalar)
    ? shotDurationsOrScalar
    : shots.map(() => Number(shotDurationsOrScalar) || 2.0);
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
      let val = 0;
      // Subtle stop-motion marimba/plastic tick rhythm
      const beatT = t % 0.5;
      val += Math.sin(2 * Math.PI * 196 * t) * Math.exp(-beatT * 11) * 0.11;

      if ((cue === "snap" || cue === "click") && t < 0.14) {
        // Crisp ABS brick snap transient
        val += (Math.sin(2 * Math.PI * 1380 * t) + Math.sin(2 * Math.PI * 620 * t)) * Math.exp(-t * 32) * 0.46;
      } else if (cue === "clatter" && t < 0.45) {
        const sub = t % 0.09;
        val += Math.sin(2 * Math.PI * (960 + Math.floor(t / 0.09) * 180) * sub) * Math.exp(-sub * 36) * 0.42;
      } else if (cue === "boing" && t < 0.45) {
        const f = 260 + 440 * (t / 0.45);
        val += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 6) * 0.42;
      } else if (cue === "chime" && t < 0.5) {
        const f = t < 0.16 ? 587.33 : 880.0;
        val += Math.sin(2 * Math.PI * f * t) * Math.exp(-((t % 0.16) * 8)) * 0.40;
      } else if (cue === "siren" && t < 1.3) {
        const f = Math.floor(t * 4) % 2 === 0 ? 680 : 520;
        val += Math.sin(2 * Math.PI * f * t) * 0.26;
      } else if (cue === "drop" && t < 0.7) {
        const f = Math.max(120, 680 - 660 * (t / 0.7));
        val += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 3.5) * 0.40;
      } else if (cue === "win" && t < 0.85) {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        const nIdx = Math.min(3, Math.floor(t / 0.16));
        val += Math.sin(2 * Math.PI * notes[nIdx] * t) * Math.exp(-((t % 0.16) * 5)) * 0.42;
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

// ---------- Repository Showcase & Built-in Suite Renderer ----------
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

  // 1. 3-View Turnaround of Classic Smiley (bare open top stud + trapezoid torso + C-claws + T-hip + mug!)
  for (const [fname, yaw] of [
    ["turn_front.png", 0.0],
    ["turn_3q.png", 0.68],
    ["turn_side.png", 1.52]
  ]) {
    writePng(fname, 420, 520, () =>
      render3DViewport(
        420,
        520,
        (p) => evalMinifigSDF(p, { yaw, armLPitch: -0.22, armRPitch: -0.68, hasMug: true, theme: "smiley", expression: "smile" }),
        studioCam
      )
    );
  }

  // 2. 4-Way Anti-Drift Comparison (Human Fingers / Roblox R6 Box / Voxel Cube vs. Authentic Brick Minifigure!)
  const driftModes = [
    ["drift_1_fingers.png", "human-fingers", "shocked", "studded_baseplate"],
    ["drift_2_roblox.png", "roblox-r6", "deadpan", "roblox_smooth_grid"],
    ["drift_3_voxel.png", "minecraft-voxel", "deadpan", "roblox_smooth_grid"],
    ["drift_4_locked.png", "none", "smile", "studded_baseplate"]
  ];
  for (const [fname, dMode, expr, fStyle] of driftModes) {
    writePng(fname, 320, 420, () =>
      render3DViewport(
        320,
        420,
        (p) =>
          evalMinifigSDF(p, {
            yaw: 0.36,
            armLPitch: -0.45,
            armRPitch: -0.62,
            driftMode: dMode,
            expression: expr,
            theme: "smiley"
          }),
        { ...studioCam, ro: v3(0, 0.26, 2.68), ta: v3(0, 0.06, 0), floorStyle: fStyle }
      )
    );
  }

  // 3. Classic Minifigures Lineup (6 Iconic Archetypes)
  const classicFigs = [
    ["minifig_smiley.png", "smiley", "smile", "mug"],
    ["minifig_builder.png", "builder", "smirk", "wrench"],
    ["minifig_spaceman.png", "spaceman", "grin", "crystal"],
    ["minifig_chef.png", "chef", "smile", "croissant"],
    ["minifig_officer.png", "officer", "angry", "megaphone"],
    ["minifig_knight.png", "knight", "grin", "sword"]
  ];
  for (const [fname, thm, expr, prop] of classicFigs) {
    writePng(fname, 260, 340, () =>
      render3DViewport(
        260,
        340,
        (p) => evalMinifigSDF(p, { yaw: 0.34, armLPitch: -0.20, armRPitch: -0.78, theme: thm, expression: expr, handPropR: prop }),
        { ...studioCam, ro: v3(0, 0.24, 2.74), ta: v3(0, 0.05, 0) }
      )
    );
  }

  // 4. Pad-Printed Yellow Head Face Atlas (8 expressions showing hollow top stud!)
  const classicFaces = [
    ["face_smile.png", "smile"],
    ["face_deadpan.png", "deadpan"],
    ["face_smirk.png", "smirk"],
    ["face_grin.png", "grin"],
    ["face_shocked.png", "shocked"],
    ["face_tears.png", "tears"],
    ["face_angry.png", "angry"],
    ["face_dizzy.png", "dizzy"]
  ];
  for (const [fname, expr] of classicFaces) {
    writePng(fname, 220, 220, () =>
      render3DViewport(
        220,
        220,
        (p) => evalMinifigSDF(p, { yaw: 0.14, theme: "smiley", expression: expr }),
        { ...studioCam, ro: v3(0, 0.68, 1.24), ta: v3(0, 0.64, 0), floorY: null }
      )
    );
  }

  // 5. Six Full Brickfilm Showcase Episodes
  const suites = [
    ["alarm", buildBrickAlarmScene],
    ["space", buildSpaceCraterScene],
    ["chase", buildCityChaseScene],
    ["bakery", buildBrickBakeryScene],
    ["tower", buildMasterBuilderScene],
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
          return render3DViewport(270, 480, sceneFn, { ...cam, maxSteps: 30 });
        });
      }
    }
  }
}

export function buildBoardsManifest(rawDir) {
  const showcaseDir = path.join(ROOT, "assets", "showcase");
  const alarmDir = path.join(ROOT, "examples", "monday-brick-alarm", "assets");
  const spaceDir = path.join(ROOT, "examples", "space-crater-mission", "assets");
  const chaseDir = path.join(ROOT, "examples", "city-police-chase", "assets");
  const bakeryDir = path.join(ROOT, "examples", "cozy-brick-bakery", "assets");
  const towerDir = path.join(ROOT, "examples", "master-builder-tower", "assets");
  const castleDir = path.join(ROOT, "examples", "castle-dragon-duel", "assets");
  for (const d of [showcaseDir, alarmDir, spaceDir, chaseDir, bakeryDir, towerDir, castleDir]) {
    fs.mkdirSync(d, { recursive: true });
  }

  // Pre-synthesize brick-click WAV files for each showcase episode (4s preview at 8fps x 32 frames)
  const wavMap = {};
  for (const [prefix, cues] of [
    ["alarm", ["chime", "snap", "drop", "clatter"]],
    ["space", ["boing", "chime", "snap", "win"]],
    ["chase", ["snap", "siren", "clatter", "drop"]],
    ["bakery", ["chime", "snap", "click", "win"]],
    ["tower", ["snap", "snap", "clatter", "win"]],
    ["castle", ["drop", "snap", "boing", "win"]]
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
      outDefault: [
        path.join(showcaseDir, "minifig_turnaround_sheet.png"),
        path.join(alarmDir, "minifig_turnaround_sheet.png")
      ],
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
        { file: "minifig_builder.png", labelZh: "City Builder · 工程建筑师", labelEn: "City Builder" },
        { file: "minifig_spaceman.png", labelZh: "Retro Spaceman · 复古宇航员", labelEn: "Retro Spaceman" },
        { file: "minifig_chef.png", labelZh: "Brick Chef · 烘焙大厨", labelEn: "Brick Chef" },
        { file: "minifig_officer.png", labelZh: "City Officer · 城市警官", labelEn: "City Officer" },
        { file: "minifig_knight.png", labelZh: "Castle Knight · 城堡骑士", labelEn: "Castle Knight" }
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
        prefix: "alarm",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.alarm,
        sheetZh: path.join(alarmDir, "alarm_storyboard_sheet.zh.png"),
        sheetEn: path.join(alarmDir, "alarm_storyboard_sheet.en.png"),
        sheetDefault: path.join(alarmDir, "alarm_storyboard_sheet.png"),
        gifPath: path.join(alarmDir, "monday_brick_alarm.gif"),
        mp4Path: path.join(alarmDir, "monday_brick_alarm.mp4"),
        shots: [
          { labelZh: "01 · 闹钟惊醒 (0–3.5s)", labelEn: "01 · 7:59 AM Hook (0–3.5s)", chatEn: "7:59?!", bubbleX: 186, bubbleY: 36, savePath: path.join(alarmDir, "shot_01_hook.png") },
          { labelZh: "02 · C爪拍停 (3.5–7.5s)", labelEn: "02 · Claw Snooze Slam", chatEn: "5 more mins", bubbleX: 182, bubbleY: 38, savePath: path.join(alarmDir, "shot_02_slam.png") },
          { labelZh: "03 · 消息刷屏 (7.5–11.5s)", labelEn: "03 · 99+ Pings", chatEn: "99+ pings?!", bubbleX: 165, bubbleY: 36, savePath: path.join(alarmDir, "shot_03_tears.png") },
          { labelZh: "04 · 90°拍键循环 (11.5–15s)", labelEn: "04 · Faceplant Loop", chatEn: "click...", bubbleX: 156, bubbleY: 88, savePath: path.join(alarmDir, "shot_04_faceplant.png") }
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
        gifPath: path.join(spaceDir, "space_crater_mission.gif"),
        mp4Path: path.join(spaceDir, "space_crater_mission.mp4"),
        shots: [
          { labelZh: "01 · 月面微重力跳", labelEn: "01 · Crater Moon Hop", chatEn: "Low gravity!", bubbleX: 160, bubbleY: 36 },
          { labelZh: "02 · 发现透明晶矿", labelEn: "02 · Neon Crystal Spot", chatEn: "WHOA!!", bubbleX: 160, bubbleY: 38 },
          { labelZh: "03 · C爪卡扣采集", labelEn: "03 · C-Claw Clip", chatEn: "Got it!", bubbleX: 160, bubbleY: 38 },
          { labelZh: "04 · 太空庆祝循环", labelEn: "04 · Mission Win", chatEn: "SPACESHIP!", bubbleX: 160, bubbleY: 36 }
        ]
      },
      {
        prefix: "chase",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.chase,
        sheetZh: path.join(chaseDir, "chase_storyboard_sheet.zh.png"),
        sheetEn: path.join(chaseDir, "chase_storyboard_sheet.en.png"),
        sheetDefault: path.join(chaseDir, "chase_storyboard_sheet.png"),
        gifPath: path.join(chaseDir, "city_police_chase.gif"),
        mp4Path: path.join(chaseDir, "city_police_chase.mp4"),
        shots: [
          { labelZh: "01 · 抱袋逃窜", labelEn: "01 · Brick Heist Dash", chatEn: "Catch me!", bubbleX: 205, bubbleY: 38 },
          { labelZh: "02 · 警灯红蓝追击", labelEn: "02 · Siren Pursuit", chatEn: "HEY!!", bubbleX: 105, bubbleY: 38 },
          { labelZh: "03 · 消防栓绊倒", labelEn: "03 · Hydrant Trip", chatEn: "WHOA!", bubbleX: 195, bubbleY: 38 },
          { labelZh: "04 · 铁窗拿下", labelEn: "04 · Busted!", chatEn: "busted...", bubbleX: 190, bubbleY: 64 }
        ]
      },
      {
        prefix: "bakery",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.bakery,
        sheetZh: path.join(bakeryDir, "bakery_storyboard_sheet.zh.png"),
        sheetEn: path.join(bakeryDir, "bakery_storyboard_sheet.en.png"),
        sheetDefault: path.join(bakeryDir, "bakery_storyboard_sheet.png"),
        gifPath: path.join(bakeryDir, "cozy_brick_bakery.gif"),
        mp4Path: path.join(bakeryDir, "cozy_brick_bakery.mp4"),
        shots: [
          { labelZh: "01 · 积木吧台开张", labelEn: "01 · Bakery Pop-Up", chatEn: "Fresh bricks!", bubbleX: 160, bubbleY: 36 },
          { labelZh: "02 · C爪夹起羊角包", labelEn: "02 · Croissant Clip", chatEn: "Hot & crisp!", bubbleX: 160, bubbleY: 38 },
          { labelZh: "03 · 递出红杯拿铁", labelEn: "03 · Brick Mug Pour", chatEn: "One latte!", bubbleX: 160, bubbleY: 38 },
          { labelZh: "04 · 金色圆粒爆金币", labelEn: "04 · Gold Stud Coins", chatEn: "+999 Studs!", bubbleX: 160, bubbleY: 36 }
        ]
      },
      {
        prefix: "tower",
        framesPerShot: 8,
        inFps: 8,
        wavPath: wavMap.tower,
        sheetZh: path.join(towerDir, "tower_storyboard_sheet.zh.png"),
        sheetEn: path.join(towerDir, "tower_storyboard_sheet.en.png"),
        sheetDefault: path.join(towerDir, "tower_storyboard_sheet.png"),
        gifPath: path.join(towerDir, "master_builder_tower.gif"),
        mp4Path: path.join(towerDir, "master_builder_tower.mp4"),
        shots: [
          { labelZh: "01 · 扳手就位拼搭", labelEn: "01 · Speed Build Start", chatEn: "Build time!", bubbleX: 120, bubbleY: 36 },
          { labelZh: "02 · 咔嗒扣紧积木", labelEn: "02 · Stud Snap!", chatEn: "CLICK!", bubbleX: 120, bubbleY: 38 },
          { labelZh: "03 · 高塔摇晃惊魂", labelEn: "03 · Tower Wobble", chatEn: "HOLD IT!!", bubbleX: 120, bubbleY: 36 },
          { labelZh: "04 · 插旗封顶庆祝", labelEn: "04 · Flag Topped!", chatEn: "MASTER BUILD!", bubbleX: 135, bubbleY: 36 }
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
        gifPath: path.join(castleDir, "castle_dragon_duel.gif"),
        mp4Path: path.join(castleDir, "castle_dragon_duel.mp4"),
        shots: [
          { labelZh: "01 · 熔岩桥遭遇积木龙", labelEn: "01 · Brick Dragon", chatEn: "A DRAGON?!", bubbleX: 118, bubbleY: 38 },
          { labelZh: "02 · 骑士挥剑迎战", labelEn: "02 · Broadsword Clash", chatEn: "EN GARDE!", bubbleX: 118, bubbleY: 38 },
          { labelZh: "03 · 透明火粒喷射", labelEn: "03 · Brick Flame Dodge", chatEn: "HOT BRICKS!", bubbleX: 118, bubbleY: 38 },
          { labelZh: "04 · 龙退骑士凯旋", labelEn: "04 · Bridge Cleared", chatEn: "VICTORY!", bubbleX: 118, bubbleY: 36 }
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

  const portraitCam = {
    ro: v3(0.08, 0.66, 1.44),
    ta: v3(0, 0.58, 0),
    fov: 2.08,
    bgTop: [224, 242, 254],
    bgBot: [248, 250, 252],
    floorY: null
  };

  for (const [fname, yaw] of [
    ["turn_front.png", 0.0],
    ["turn_3q.png", 0.68],
    ["turn_side.png", 1.52]
  ]) {
    writePng(fname, 420, 520, () =>
      render3DViewport(
        420,
        520,
        (p) =>
          evalMinifigSDF(p, {
            yaw,
            theme: primaryCast.theme,
            customPalette: primaryCast.customPalette,
            noAccessories: primaryCast.noAccessories,
            shortLegs: primaryCast.shortLegs,
            expression: primaryCast.defaultFace || "smile",
            backProp: primaryCast.defaultBackProp
          }),
        studioCam
      )
    );
  }

  castEntries.forEach((ce, idx) => {
    const actPose = resolveSignatureActingPose(ce, idx);
    writePng(`cast_acting_${idx}.png`, 380, 460, () =>
      render3DViewport(
        380,
        460,
        (p) =>
          evalMinifigSDF(p, {
            ...actPose,
            theme: ce.theme,
            customPalette: ce.customPalette,
            noAccessories: ce.noAccessories,
            shortLegs: ce.shortLegs,
            backProp: ce.defaultBackProp
          }),
        studioCam
      )
    );
    const safeId = String(ce.id || `cast_${idx}`).replace(/[^a-z0-9_-]/gi, "_");
    writePngTo(avatarsDir, `${safeId}_avatar.png`, 256, 256, () =>
      render3DViewport(
        256,
        256,
        (p) =>
          evalMinifigSDF(p, {
            ...actPose,
            pos: v3(0, 0, 0),
            waistPitch: 0.05,
            theme: ce.theme,
            customPalette: ce.customPalette,
            noAccessories: ce.noAccessories,
            shortLegs: ce.shortLegs,
            backProp: ce.defaultBackProp
          }),
        portraitCam
      )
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
        return render3DViewport(270, 480, sceneFn, { ...cam, maxSteps: 28 });
      });
    }
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]).endsWith("render_preview.mjs");
if (isMain) {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(`Usage:
  node scripts/render_preview.mjs --spec <episode.json> --out-dir <dir> [--workers <n>] [--force]
  node scripts/render_preview.mjs [--raw-dir <dir>] [--force] [--only <prefixes>] [--shots-only]

Render self-contained 3D LEGO-style brickfilm turnaround sheets, 9:16 storyboards, GIFs, and H.264 MP4 videos with brick-click audio.`);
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
    if (!fs.existsSync(absSpec)) {
      console.error(`ERROR: Spec file not found: ${absSpec}`);
      process.exit(1);
    }
    const specData = JSON.parse(fs.readFileSync(absSpec, "utf8").replace(/^\uFEFF/, ""));
    if (!Array.isArray(specData.shots) || specData.shots.length === 0) {
      console.error("ERROR: Spec file must contain a non-empty shots[] array");
      process.exit(1);
    }

    const outDir = outDirArg ? path.resolve(outDirArg) : path.join(path.dirname(absSpec), "assets");
    const tmpRoot = getArg("--raw-dir") ? path.resolve(getArg("--raw-dir")) : path.join(outDir, ".render_tmp");

    if (shardArg) {
      const [sIdx, sTotal] = shardArg.split("/").map(Number);
      renderCustomSpecShard(absSpec, tmpRoot, force, sIdx, sTotal, outDir);
      process.exit(0);
    }

    fs.mkdirSync(outDir, { recursive: true });
    fs.mkdirSync(tmpRoot, { recursive: true });
    const workers = clamp(Number(getArg("--workers")) || 2, 1, 6);
    await Promise.all(
      Array.from({ length: workers }, (_, i) => {
        return new Promise((resolve, reject) => {
          const args = [process.argv[1], "--spec", absSpec, "--out-dir", outDir, "--raw-dir", tmpRoot, "--shard", `${i}/${workers}`];
          if (force) args.push("--force");
          const child = spawn(process.execPath, args, { stdio: "inherit" });
          child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`Custom shard ${i} exited ${code}`))));
        });
      })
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
        panels: castEntries.map((ce, idx) => {
          const momEn = ce.performanceDNA?.actingMomentEn || ce.performanceDNA?.defaultTemperament || "Signature acting moment";
          const momZh = ce.performanceDNA?.actingMomentZh || ce.performanceDNA?.defaultTemperament || "标志性瞬间表演";
          const trunc = (t, n) => (String(t).length > n ? `${String(t).slice(0, n - 1)}…` : String(t));
          return {
            file: `cast_acting_${idx}.png`,
            titleEn: `${ce.name} (${ce.rig})`,
            titleZh: `${ce.name} (${ce.rig})`,
            momentEn: trunc(momEn, 78),
            momentZh: trunc(momZh, 38)
          };
        })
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
    if (!process.argv.includes("--keep-tmp")) {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
    console.log(`Rendered custom brickfilm episode video: ${path.join(outDir, `${slug}.mp4`)}`);
    process.exit(0);
  }

  // Mode 2: Repository Showcase & Examples Render
  const rawDir = getArg("--raw-dir") ? path.resolve(getArg("--raw-dir")) : path.join(ROOT, "tmp", "raw_3d");
  const onlyPrefixes = getArg("--only") ? getArg("--only").split(",") : null;
  const shotsOnly = process.argv.includes("--shots-only");

  if (shardArg) {
    const [sIdx, sTotal] = shardArg.split("/").map(Number);
    renderRawPanelSet(rawDir, force, sIdx, sTotal, onlyPrefixes, shotsOnly);
    process.exit(0);
  }

  fs.mkdirSync(rawDir, { recursive: true });
  const workers = clamp(Number(getArg("--workers")) || 4, 1, 6);
  await Promise.all(
    Array.from({ length: workers }, (_, i) => {
      return new Promise((resolve, reject) => {
        const args = [process.argv[1], "--raw-dir", rawDir, "--shard", `${i}/${workers}`];
        if (force) args.push("--force");
        if (shotsOnly) args.push("--shots-only");
        if (onlyPrefixes) args.push("--only", onlyPrefixes.join(","));
        const child = spawn(process.execPath, args, { stdio: "inherit" });
        child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`Shard ${i} exited ${code}`))));
      });
    })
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
