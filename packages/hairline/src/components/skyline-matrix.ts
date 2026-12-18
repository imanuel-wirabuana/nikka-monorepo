// Hairline UI · skyline-footer · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* ─────────────────────────────────────────────────────────
 * SKYLINE MATRIX (React-free 6px pixel-grid skyline engine)
 *
 * Draws a parametric architectural skyline quantized to a crisp
 * 6px cell grid (5px tile + 1px hairline gutter) in warm
 * sodium-vapor amber & smoked basalt charcoal (or archival
 * graphite & amber in light mode), overrideable via `accent`.
 *
 *   Act I   staggered bottom-up tower construction with sparkling
 *           leading-edge pixels dancing above each rising roofline
 *   Act II  upward light wave across the foreground canopy that
 *           settles into layered silhouette depth
 *   Act III asynchronous office windows, out-of-phase 5-tile '+'
 *           spire beacons, twinkling stars / daylight clouds, faint
 *           atmospheric shafts, and a periodic pixel aircraft with
 *           a fading contrail
 * ───────────────────────────────────────────────────────── */

export type Rgb = [number, number, number];
export type SkylinePreset = "metropolis" | "harbor" | "campus";

export interface SkylinePalette {
  bg: Rgb;
  farTower: Rgb;
  midTower: Rgb;
  nearTower: Rgb;
  rim: Rgb;
  windowDim: Rgb;
  windowLit: Rgb;
  canopyDark: Rgb;
  canopyLit: Rgb;
  star: Rgb;
  beacon: Rgb;
  craft: Rgb;
  isDark: boolean;
}

interface Tower {
  x0: number;
  x1: number;
  height: number;
  crown: "flat" | "stepped" | "pyramid" | "gable" | "spire" | "dome";
  spireHeight: number;
  layer: 0 | 1 | 2;
  delay: number;
  duration: number;
  hasBeacon: boolean;
  beaconPhase: number;
  beaconPeriod: number;
  ribPhase: number;
}

interface WindowCell {
  col: number;
  row: number;
  towerIdx: number;
  level: number;
  target: number;
  nextToggle: number;
  warm: boolean;
}

interface Star {
  col: number;
  row: number;
  phase: number;
  speed: number;
  maxAlpha: number;
}

interface CloudBand {
  x: number;
  row: number;
  width: number;
  height: number;
  speed: number;
}

interface Aircraft {
  x: number;
  row: number;
  dir: 1 | -1;
  speed: number;
  trail: number;
}

const CELL = 6;
const TILE = 5;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(text: string, preset: SkylinePreset): number {
  let h = preset === "metropolis" ? 0x51f23a : preset === "harbor" ? 0x9c41b7 : 0x2a7e5d;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

function hash2d(x: number, y: number, step: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(step, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const rgba = (c: Rgb, a = 1) =>
  `rgba(${Math.round(clamp(c[0], 0, 1) * 255)},${Math.round(clamp(c[1], 0, 1) * 255)},${Math.round(clamp(c[2], 0, 1) * 255)},${clamp(a, 0, 1).toFixed(3)})`;

export function readSkylineRgb(css: string, fallback: Rgb): Rgb {
  if (typeof document === "undefined" || !css) return fallback;
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d");
  if (!ctx) return fallback;
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

export function buildSkylinePalette(bg: Rgb, fg: Rgb, accent: Rgb, forceNight: boolean): SkylinePalette {
  const lum = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2];
  const isDark = forceNight || lum < 0.42;
  if (isDark) {
    // Smoked basalt architecture lit by warm accent highlights (no blue/purple cast)
    const stone = mixRgb([0.52, 0.5, 0.47], accent, 0.24);
    const brightGlow = mixRgb(accent, [1.0, 0.96, 0.88], 0.48);
    return {
      bg,
      farTower: mixRgb(bg, stone, 0.22),
      midTower: mixRgb(bg, stone, 0.36),
      nearTower: mixRgb(bg, stone, 0.52),
      rim: mixRgb(stone, accent, 0.58),
      windowDim: mixRgb(bg, accent, 0.65),
      windowLit: brightGlow,
      canopyDark: mixRgb(bg, stone, 0.2),
      canopyLit: mixRgb(stone, brightGlow, 0.64),
      star: mixRgb([0.96, 0.93, 0.88], accent, 0.22),
      beacon: mixRgb(accent, [1.0, 0.95, 0.85], 0.35),
      craft: brightGlow,
      isDark: true,
    };
  }
  // Light theme: warm architectural graphite drafting plate with amber-gold glazed windows
  const graphite = mixRgb(fg, [0.32, 0.3, 0.28], 0.35);
  return {
    bg,
    farTower: mixRgb(bg, graphite, 0.16),
    midTower: mixRgb(bg, graphite, 0.3),
    nearTower: mixRgb(bg, graphite, 0.48),
    rim: mixRgb(graphite, accent, 0.55),
    windowDim: mixRgb(bg, accent, 0.48),
    windowLit: accent,
    canopyDark: mixRgb(bg, graphite, 0.68),
    canopyLit: mixRgb(bg, accent, 0.58),
    star: mixRgb(bg, graphite, 0.16),
    beacon: accent,
    craft: mixRgb(graphite, accent, 0.55),
    isDark: false,
  };
}

function towerMask(t: Tower, col: number, row: number): { inside: boolean; rim: number; isSpire: boolean } {
  if (col < t.x0 || col > t.x1 || row < 0 || row >= t.height) return { inside: false, rim: 0, isSpire: false };
  const w = t.x1 - t.x0 + 1;
  const cx = (t.x0 + t.x1) * 0.5;
  const bodyH = t.height - t.spireHeight;

  if (row >= bodyH) {
    const dist = Math.abs(col - Math.round(cx));
    const frac = (row - bodyH) / Math.max(1, t.spireHeight);
    const halfW = frac < 0.35 ? 1 : 0;
    const inside = dist <= halfW;
    return { inside, rim: inside ? 0.84 : 0, isSpire: inside };
  }

  const topFrac = row / Math.max(1, bodyH);
  let inset = 0;

  if (t.crown === "stepped" && topFrac > 0.52) {
    const step = Math.floor(((topFrac - 0.52) / 0.48) * 3.4);
    inset = Math.min(Math.floor((w - 3) / 2), step * Math.max(1, Math.floor(w * 0.14)));
  } else if (t.crown === "spire" && topFrac > 0.38) {
    const step = Math.floor(((topFrac - 0.38) / 0.62) * 4.5);
    inset = Math.min(Math.floor((w - 3) / 2), step * Math.max(1, Math.floor(w * 0.13)));
  } else if (t.crown === "pyramid" && topFrac > 0.72) {
    const f = (topFrac - 0.72) / 0.28;
    inset = Math.min(Math.floor((w - 1) / 2), Math.floor(f * (w * 0.5)));
  } else if (t.crown === "gable" && topFrac > 0.68) {
    const f = (topFrac - 0.68) / 0.32;
    inset = Math.min(Math.floor((w - 2) / 2), Math.round(f * (w * 0.48)));
  } else if (t.crown === "dome" && topFrac > 0.76) {
    const f = (topFrac - 0.76) / 0.24;
    inset = Math.min(Math.floor((w - 2) / 2), Math.floor((1 - Math.sqrt(Math.max(0, 1 - f * f))) * (w * 0.48)));
  }

  const left = t.x0 + inset;
  const right = t.x1 - inset;
  if (col < left || col > right) return { inside: false, rim: 0, isSpire: false };

  const rim = row >= bodyH - 1 ? 0.7 : col === right ? 0.5 : col === left ? 0.26 : 0;
  return { inside: true, rim, isSpire: false };
}

export class SkylineEngine {
  private cols = 0;
  private rows = 0;
  /** Rows the city may rise into, counted from the bottom; the sky above it holds the text. */
  private cityRows = 0;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private towers: Tower[] = [];
  private windows: WindowCell[] = [];
  private stars: Star[] = [];
  private clouds: CloudBand[] = [];
  private canopyHeight: Float32Array = new Float32Array(0);
  private aircraft: Aircraft[] = [];
  private nextCraftAt = 5.4;

  private pointerX = -1;
  private pointerY = -1;
  private smoothPointerX = -1;
  private smoothPointerY = -1;
  private pointerStrength = 0;
  private districtX = -1;
  private districtStrength = 0;

  private revealStart = -1;
  private elapsed = 0;
  private seedKey = "";
  private preset: SkylinePreset = "metropolis";
  private palette: SkylinePalette;

  constructor(palette: SkylinePalette, seedKey: string, preset: SkylinePreset) {
    this.palette = palette;
    this.seedKey = seedKey;
    this.preset = preset;
  }

  setPalette(palette: SkylinePalette) {
    this.palette = palette;
  }

  /** `cityFraction`: how much of the height (from the bottom) the towers may use. */
  resize(cssW: number, cssH: number, dpr: number, cityFraction = 1) {
    const nextCols = Math.max(24, Math.ceil(cssW / CELL));
    const nextRows = Math.max(24, Math.ceil(cssH / CELL));
    const nextCity = Math.max(24, Math.min(nextRows, Math.round(nextRows * cityFraction)));
    const changed = nextCols !== this.cols || nextRows !== this.rows || nextCity !== this.cityRows;
    this.cssW = cssW;
    this.cssH = cssH;
    this.dpr = dpr;
    this.cols = nextCols;
    this.rows = nextRows;
    this.cityRows = nextCity;
    if (changed) this.generate();
  }

  startReveal(nowSec: number) {
    if (this.revealStart < 0) this.revealStart = nowSec;
  }

  setRevealedImmediate() {
    this.revealStart = 0;
    this.elapsed = 12;
  }

  setPointer(normX: number, normY: number, active: boolean) {
    if (!active) {
      this.pointerX = -1;
      this.pointerY = -1;
      return;
    }
    this.pointerX = clamp(normX, 0, 1) * this.cols;
    this.pointerY = clamp(normY, 0, 1) * this.rows;
    if (this.smoothPointerX < 0) {
      this.smoothPointerX = this.pointerX;
      this.smoothPointerY = this.pointerY;
    }
  }

  setDistrict(normX: number | null) {
    this.districtX = normX === null ? -1 : clamp(normX, 0, 1) * this.cols;
  }

  dispatchAircraft(normX?: number, normY?: number) {
    if (this.aircraft.length >= 3 || this.cols < 20) return;
    const dir: 1 | -1 = normX !== undefined ? (normX > 0.5 ? -1 : 1) : -1;
    // Planes cross the sky just above the towers, below the text.
    const minRow = this.rows - this.cityRows + 2;
    const maxRow = Math.max(minRow + 4, minRow + Math.floor(this.cityRows * 0.3));
    const row =
      normY !== undefined
        ? Math.round(clamp(normY * this.rows, minRow, maxRow))
        : minRow + Math.floor(Math.random() * (maxRow - minRow));
    this.aircraft.push({
      x: dir === -1 ? this.cols + 4 : -4,
      row,
      dir,
      speed: 13 + Math.random() * 4,
      trail: 16,
    });
  }

  private generate() {
    const rand = mulberry32(hashSeed(this.seedKey, this.preset));
    const { cols, rows, preset } = this;
    const city = this.cityRows || rows;
    const sky = rows - city;
    const towers: Tower[] = [];

    let x = -2;
    while (x < cols + 2) {
      const w = Math.max(6, Math.round(7 + rand() * 9));
      const hFrac = preset === "campus" ? 0.28 + rand() * 0.22 : 0.32 + rand() * 0.34;
      towers.push({
        x0: x,
        x1: x + w - 1,
        height: Math.max(10, Math.round(city * hFrac)),
        crown: rand() > 0.62 ? "stepped" : "flat",
        spireHeight: 0,
        layer: 0,
        delay: 0.04 + rand() * 0.14,
        duration: 0.36 + rand() * 0.14,
        hasBeacon: false,
        beaconPhase: rand() * Math.PI * 2,
        beaconPeriod: 2.2 + rand() * 0.8,
        ribPhase: Math.floor(rand() * 2),
      });
      x += w + Math.floor(rand() * 3) - 1;
    }

    const centerCol = Math.round(cols * 0.45);
    const heroHalf = Math.max(5, Math.round(Math.min(11, cols * 0.055)));
    const heroHeight = Math.round(city * (preset === "campus" ? 0.7 : 0.88));
    const heroSpire = preset === "campus" ? 5 : Math.max(7, Math.round(city * 0.14));

    towers.push({
      x0: centerCol - heroHalf,
      x1: centerCol + heroHalf,
      height: heroHeight,
      crown: preset === "campus" ? "dome" : "spire",
      spireHeight: heroSpire,
      layer: 2,
      delay: 0.02,
      duration: 0.44,
      hasBeacon: true,
      beaconPhase: 0.4,
      beaconPeriod: 2.35,
      ribPhase: 0,
    });

    const crownPool: Tower["crown"][] =
      preset === "harbor"
        ? ["flat", "stepped", "gable", "flat", "dome"]
        : preset === "campus"
          ? ["gable", "dome", "flat", "stepped", "pyramid"]
          : ["stepped", "pyramid", "flat", "gable", "stepped", "dome"];

    const fillSpan = (startX: number, endX: number, sideDir: -1 | 1) => {
      let cur = startX;
      let idx = 0;
      while (sideDir === 1 ? cur < endX : cur > endX) {
        const w = Math.max(7, Math.round(9 + rand() * 10));
        const distNorm = Math.abs(cur - centerCol) / Math.max(1, cols * 0.55);
        const envelope = 1 - 0.34 * distNorm;
        const baseFrac = (preset === "campus" ? 0.34 : 0.42) + rand() * (preset === "campus" ? 0.24 : 0.34);
        const crown = crownPool[(idx + Math.floor(rand() * crownPool.length)) % crownPool.length];
        const wantsSpire = (crown === "stepped" || crown === "pyramid" || crown === "gable") && rand() > 0.35;
        const spireHeight = wantsSpire ? Math.max(3, Math.round(city * (0.06 + rand() * 0.05))) : 0;
        const height = Math.max(12, Math.min(Math.round(city * 0.78), Math.round(city * baseFrac * envelope) + spireHeight));

        const x0 = sideDir === 1 ? cur : cur - w + 1;
        const x1 = sideDir === 1 ? cur + w - 1 : cur;
        towers.push({
          x0,
          x1,
          height,
          crown,
          spireHeight,
          layer: idx % 2 === 0 ? 2 : 1,
          delay: 0.03 + clamp(distNorm * 0.14 + rand() * 0.08, 0, 0.2),
          duration: 0.36 + rand() * 0.14,
          hasBeacon: spireHeight >= 4 && rand() > 0.25,
          beaconPhase: rand() * Math.PI * 2,
          beaconPeriod: 2.1 + rand() * 1.1,
          ribPhase: idx % 2,
        });

        cur += sideDir * Math.max(6, Math.round(w * (0.76 + rand() * 0.34)));
        idx++;
      }
    };

    fillSpan(centerCol - heroHalf - 2, -6, -1);
    fillSpan(centerCol + heroHalf + 2, cols + 6, 1);

    towers.sort((a, b) => a.layer - b.layer || a.height - b.height);
    this.towers = towers;

    const canopy = new Float32Array(cols);
    const numMounds = Math.max(7, Math.round(cols / 16));
    const mounds: { cx: number; r: number; h: number }[] = [];
    for (let i = 0; i < numMounds; i++) {
      mounds.push({
        cx: ((i + 0.2 + rand() * 0.6) / numMounds) * cols,
        r: 7 + rand() * 11,
        h: Math.round(city * (preset === "harbor" ? 0.09 + rand() * 0.09 : 0.14 + rand() * 0.13)),
      });
    }
    for (let c = 0; c < cols; c++) {
      let h = Math.round(city * (preset === "harbor" ? 0.04 : 0.07));
      for (let m = 0; m < mounds.length; m++) {
        const md = mounds[m];
        const dx = (c - md.cx) / md.r;
        if (Math.abs(dx) < 1) {
          const dome = Math.sqrt(1 - dx * dx) * md.h;
          if (dome > h) h = dome;
        }
      }
      canopy[c] = Math.max(2, Math.round(h + (hash2d(c, 19, 7) - 0.5) * 2.2));
    }
    this.canopyHeight = canopy;

    const windows: WindowCell[] = [];
    for (let ti = 0; ti < towers.length; ti++) {
      const t = towers[ti];
      if (t.layer === 0) continue;
      const bodyH = t.height - t.spireHeight;
      for (let r = 3; r < bodyH - 2; r += 2) {
        for (let c = t.x0 + 1; c <= t.x1 - 1; c += 2) {
          if (c < 0 || c >= cols) continue;
          const m = towerMask(t, c, r);
          if (!m.inside || m.isSpire || r < canopy[c] + 1) continue;
          if (rand() > 0.48) continue;
          const startOn = rand() > 0.54;
          windows.push({
            col: c,
            row: r,
            towerIdx: ti,
            level: startOn ? 0.65 + rand() * 0.35 : 0,
            target: startOn ? 0.65 + rand() * 0.35 : 0,
            nextToggle: 1.5 + rand() * 9.5,
            warm: rand() > 0.42,
          });
        }
      }
    }
    this.windows = windows;

    this.stars = Array.from({ length: Math.max(28, Math.round(cols * 0.34)) }, () => ({
      col: Math.floor(rand() * cols),
      row: 1 + Math.floor(rand() * Math.max(8, rows - Math.floor(city * 0.45))),
      phase: rand() * Math.PI * 2,
      speed: 0.7 + rand() * 1.4,
      maxAlpha: 0.25 + rand() * 0.65,
    }));

    this.clouds = Array.from({ length: 5 }, () => ({
      x: rand() * cols,
      row: sky + Math.floor(rand() * Math.max(6, Math.floor(city * 0.28))),
      width: 14 + Math.floor(rand() * 20),
      height: 2 + Math.floor(rand() * 2),
      speed: 0.55 + rand() * 0.65,
    }));
  }

  step(dt: number, nowSec: number, reduced: boolean) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    if (reduced) {
      this.elapsed = 12;
      return;
    }
    if (this.revealStart < 0) return;
    this.elapsed = Math.max(0, nowSec - this.revealStart);

    const pTarget = this.pointerX >= 0 ? 1 : 0;
    this.pointerStrength += (pTarget - this.pointerStrength) * Math.min(1, safeDt * 7);
    if (this.pointerX >= 0) {
      this.smoothPointerX += (this.pointerX - this.smoothPointerX) * Math.min(1, safeDt * 10);
      this.smoothPointerY += (this.pointerY - this.smoothPointerY) * Math.min(1, safeDt * 10);
    }
    const dTarget = this.districtX >= 0 ? 1 : 0;
    this.districtStrength += (dTarget - this.districtStrength) * Math.min(1, safeDt * 6);

    for (let i = 0; i < this.windows.length; i++) {
      const w = this.windows[i];
      if (this.elapsed > w.nextToggle) {
        const turnOn = w.target < 0.2 ? Math.random() < 0.45 : Math.random() < 0.35;
        w.target = turnOn ? 0.55 + Math.random() * 0.45 : 0;
        w.nextToggle = this.elapsed + 2.8 + Math.random() * 9.0;
      }
      let boost = 0;
      if (this.pointerStrength > 0.05) {
        const wy = this.rows - 1 - w.row;
        const dist = Math.hypot(w.col - this.smoothPointerX, wy - this.smoothPointerY);
        if (dist < 14) boost = (1 - dist / 14) * 0.72 * this.pointerStrength;
      }
      if (this.districtStrength > 0.05 && this.districtX >= 0) {
        const dx = Math.abs(w.col - this.districtX);
        if (dx < 16) boost = Math.max(boost, (1 - dx / 16) * 0.48 * this.districtStrength);
      }
      w.level += (Math.min(1, w.target + boost) - w.level) * Math.min(1, safeDt * 3.2);
    }

    for (let i = 0; i < this.clouds.length; i++) {
      const cl = this.clouds[i];
      cl.x += cl.speed * safeDt;
      if (cl.x > this.cols + 8) cl.x = -cl.width - 4;
    }

    if (this.elapsed >= this.nextCraftAt) {
      this.dispatchAircraft();
      this.nextCraftAt = this.elapsed + 8.5 + Math.random() * 4.5;
    }
    for (let i = this.aircraft.length - 1; i >= 0; i--) {
      const a = this.aircraft[i];
      a.x += a.dir * a.speed * safeDt;
      if ((a.dir === -1 && a.x < -a.trail - 6) || (a.dir === 1 && a.x > this.cols + a.trail + 6)) {
        this.aircraft.splice(i, 1);
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const { cols, rows, palette, elapsed, dpr } = this;
    if (cols <= 0 || rows <= 0) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = rgba(palette.bg, 1);
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    // Subtle warm sodium horizon glow behind the midtown core in dark mode
    if (palette.isDark) {
      const glow = ctx.createRadialGradient(this.cssW * 0.46, this.cssH * 0.92, 12, this.cssW * 0.46, this.cssH * 0.85, this.cssW * 0.52);
      glow.addColorStop(0, rgba(palette.beacon, 0.11));
      glow.addColorStop(1, rgba(palette.bg, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
    }

    const skyOpacity = clamp((elapsed - 0.42) / 0.55, 0, 1);

    if (palette.isDark) {
      if (skyOpacity > 0.01) {
        const shaftCount = Math.max(5, Math.floor(cols / 28));
        for (let s = 0; s < shaftCount; s++) {
          const sx = Math.floor(((s + 0.5) / shaftCount) * cols + Math.sin(elapsed * 0.25 + s * 2.1) * 5);
          const topR = this.rows - this.cityRows + 3 + ((s * 7) % Math.max(4, Math.floor(this.cityRows * 0.22)));
          const len = 8 + ((s * 5) % 10);
          const pulse = (Math.sin(elapsed * 0.8 + s * 1.9) * 0.5 + 0.5) * 0.1 * skyOpacity;
          if (pulse < 0.015) continue;
          for (let k = 0; k < len; k++) {
            ctx.fillStyle = rgba(palette.midTower, pulse * Math.sin((k / len) * Math.PI));
            ctx.fillRect(sx * CELL, (topR + k) * CELL, TILE, TILE);
          }
        }
        for (let i = 0; i < this.stars.length; i++) {
          const st = this.stars[i];
          const tw = Math.sin(elapsed * st.speed + st.phase) * 0.5 + 0.5;
          ctx.fillStyle = rgba(palette.star, (0.14 + tw * tw * st.maxAlpha) * skyOpacity);
          ctx.fillRect(st.col * CELL, st.row * CELL, TILE, TILE);
        }
      }
    } else if (skyOpacity > 0.01) {
      for (let i = 0; i < this.clouds.length; i++) {
        const cl = this.clouds[i];
        const xStart = Math.floor(cl.x);
        for (let r = 0; r < cl.height; r++) {
          const inset = r === 0 ? 2 : 0;
          for (let c = xStart + inset; c < xStart + cl.width - inset; c++) {
            if (c < 0 || c >= cols) continue;
            const edge = Math.min(c - (xStart + inset), xStart + cl.width - inset - 1 - c);
            ctx.fillStyle = rgba(palette.farTower, clamp((edge + 1) / 4, 0.25, 1) * 0.45 * skyOpacity);
            ctx.fillRect(c * CELL, (cl.row + r) * CELL, TILE, TILE);
          }
        }
      }
    }

    if (this.districtStrength > 0.02 && this.districtX >= 0) {
      const cx = this.districtX * CELL;
      const grad = ctx.createRadialGradient(cx, 0, CELL * 2, cx, this.cssH * 0.45, CELL * 28);
      grad.addColorStop(0, rgba(palette.beacon, (palette.isDark ? 0.15 : 0.1) * this.districtStrength));
      grad.addColorStop(1, rgba(palette.beacon, 0));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.cssW, this.cssH);
    }

    const sparkStep = Math.floor(elapsed * 22);
    for (let ti = 0; ti < this.towers.length; ti++) {
      const t = this.towers[ti];
      const rawP = clamp((elapsed - t.delay) / t.duration, 0, 1);
      if (rawP <= 0) continue;
      const buildP = 1 - Math.pow(1 - rawP, 3);
      const maxRow = Math.ceil(t.height * buildP);
      const building = rawP < 0.995;

      const baseCol = t.layer === 0 ? palette.farTower : t.layer === 1 ? palette.midTower : palette.nearTower;
      const towerCenter = (t.x0 + t.x1) * 0.5;

      let focusLift = 0;
      if (this.districtStrength > 0.02 && this.districtX >= 0) {
        const d = Math.abs(towerCenter - this.districtX);
        if (d < 18) focusLift = Math.max(focusLift, (1 - d / 18) * 0.26 * this.districtStrength);
      }
      if (this.pointerStrength > 0.02) {
        const d = Math.abs(towerCenter - this.smoothPointerX);
        if (d < 16) focusLift = Math.max(focusLift, (1 - d / 16) * 0.22 * this.pointerStrength);
      }

      const xMin = Math.max(0, t.x0);
      const xMax = Math.min(cols - 1, t.x1);
      const upperLimit = Math.min(t.height, maxRow + (building ? 4 : 0));

      for (let r = 0; r < upperLimit; r++) {
        const yPx = (rows - 1 - r) * CELL;
        if (yPx < -CELL) continue;
        const heightShade = 0.62 + 0.38 * (r / Math.max(1, t.height));

        for (let c = xMin; c <= xMax; c++) {
          const m = towerMask(t, c, r);
          if (!m.inside) continue;

          if (building && r >= maxRow - 2) {
            const distAbove = r - (maxRow - 2);
            if (hash2d(c, r, sparkStep) > clamp(0.88 - distAbove * 0.22, 0.08, 0.9)) continue;
            ctx.fillStyle = rgba(palette.windowLit, clamp(0.95 - distAbove * 0.16, 0.35, 0.95));
            ctx.fillRect(c * CELL, yPx, TILE, TILE);
            continue;
          }

          const isRib = ((c - t.x0 + t.ribPhase) & 1) === 0;
          const ribFactor = t.layer === 0 ? 0.92 : isRib ? 1.0 : 0.72;
          const cellRgb = mixRgb(baseCol, palette.rim, clamp(m.rim * 0.6 + focusLift, 0, 0.85));
          const shade = clamp(heightShade * ribFactor + focusLift * 0.24, 0.34, 1.0);
          ctx.fillStyle = rgba(mixRgb(palette.bg, cellRgb, shade), 1);
          ctx.fillRect(c * CELL, yPx, TILE, TILE);
        }
      }

      if (t.hasBeacon && !building) {
        const cx = Math.round(towerCenter);
        const topY = (rows - 1 - (t.height - 1)) * CELL;
        const wave = Math.sin((elapsed * Math.PI * 2) / t.beaconPeriod + t.beaconPhase) * 0.5 + 0.5;
        const pulse = Math.pow(wave, 3.2);
        if (cx >= 0 && cx < cols && topY >= 0) {
          ctx.fillStyle = rgba(palette.beacon, 0.38 + pulse * 0.62);
          ctx.fillRect(cx * CELL, topY, TILE, TILE);
          if (pulse > 0.22) {
            ctx.fillStyle = rgba(palette.beacon, (pulse - 0.22) * 0.72);
            if (cx > 0) ctx.fillRect((cx - 1) * CELL, topY, TILE, TILE);
            if (cx + 1 < cols) ctx.fillRect((cx + 1) * CELL, topY, TILE, TILE);
            if (topY >= CELL) ctx.fillRect(cx * CELL, topY - CELL, TILE, TILE);
            ctx.fillRect(cx * CELL, topY + CELL, TILE, TILE);
          }
        }
      }
    }

    for (let i = 0; i < this.windows.length; i++) {
      const w = this.windows[i];
      const t = this.towers[w.towerIdx];
      if (clamp((elapsed - t.delay) / t.duration, 0, 1) < 0.98 || w.level < 0.08) continue;
      const yPx = (rows - 1 - w.row) * CELL;
      const c = w.warm ? palette.windowLit : mixRgb(palette.windowDim, palette.windowLit, 0.55);
      ctx.fillStyle = rgba(c, w.level * (palette.isDark ? 0.94 : 0.84));
      ctx.fillRect(w.col * CELL, yPx, TILE, TILE);
    }

    const canopyReveal = clamp((elapsed - 0.34) / 0.52, 0, 1);
    if (canopyReveal > 0) {
      const sweepPos = (elapsed - 0.44) / 0.64;
      const sweepActive = sweepPos > -0.1 && sweepPos < 1.35;
      for (let c = 0; c < cols; c++) {
        const fullH = this.canopyHeight[c];
        const maxR = Math.ceil(fullH * (1 - Math.pow(1 - canopyReveal, 2.6)));
        for (let r = 0; r < maxR; r++) {
          const fromTop = fullH - 1 - r;
          if (fromTop <= 1 && hash2d(c, r, 31) > 0.72) continue;
          const yPx = (rows - 1 - r) * CELL;
          const normH = r / Math.max(1, fullH);
          const lit = sweepActive ? clamp(1 - Math.abs(normH - sweepPos) / 0.36, 0, 1) * clamp(1.3 - sweepPos, 0, 1) : 0;
          const base = mixRgb(palette.bg, palette.canopyDark, 0.48 + hash2d(c, r, 13) * 0.32 + (fromTop <= 2 ? 0.18 : 0));
          ctx.fillStyle = rgba(lit > 0.02 ? mixRgb(base, palette.canopyLit, lit * 0.85) : base, 1);
          ctx.fillRect(c * CELL, yPx, TILE, TILE);
        }
      }
    }

    for (let i = 0; i < this.aircraft.length; i++) {
      const a = this.aircraft[i];
      const headCol = Math.round(a.x);
      const yPx = a.row * CELL;
      for (let k = 1; k <= a.trail; k++) {
        const tc = headCol - a.dir * (k + 2);
        if (tc < 0 || tc >= cols) continue;
        ctx.fillStyle = rgba(palette.craft, Math.pow(1 - k / a.trail, 1.8) * (palette.isDark ? 0.36 : 0.3));
        ctx.fillRect(tc * CELL, yPx, TILE, TILE);
      }
      const body: [number, number, number][] = [
        [headCol, a.row, 1.0],
        [headCol - a.dir, a.row, 0.92],
        [headCol - a.dir * 2, a.row, 0.78],
        [headCol - a.dir, a.row - 1, 0.72],
        [headCol - a.dir, a.row + 1, 0.58],
      ];
      for (let b = 0; b < body.length; b++) {
        const [bc, br, alpha] = body[b];
        if (bc < 0 || bc >= cols || br < 0 || br >= rows) continue;
        ctx.fillStyle = rgba(palette.craft, alpha);
        ctx.fillRect(bc * CELL, br * CELL, TILE, TILE);
      }
    }

    // The small print sits on the foot of the city: on a pale plate, mist settles there so it reads.
    if (!palette.isDark) {
      const foot = Math.min(104, this.cssH * 0.18);
      const mist = ctx.createLinearGradient(0, this.cssH - foot, 0, this.cssH);
      mist.addColorStop(0, rgba(palette.bg, 0));
      mist.addColorStop(0.55, rgba(palette.bg, 0.82));
      mist.addColorStop(1, rgba(palette.bg, 0.9));
      ctx.fillStyle = mist;
      ctx.fillRect(0, this.cssH - foot, this.cssW, foot);
    }

    ctx.restore();
  }
}
