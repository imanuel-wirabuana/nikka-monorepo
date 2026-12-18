// Hairline UI · passkey-button · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { TextMorph } from "./text-morph";
import {
  EASE_OUT,
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  createSpring,
  useInteractionActivity,
  useInteractionReducedMotion,
} from "./ui-interaction-motion";
import { playSound } from "./ui-sounds";

/* ─────────────────────────────────────────────────────────
 * PASSKEY BUTTON: biometric auth with optical ridge scan & 8×8 Bayer sweep
 *
 *   idle       quiet hairline pill with a 9-ridge biometric fingerprint
 *              inside a recessed sensor well; hovering gently wakes the
 *              ridges in ink
 *   scanning   while onVerify() is pending, a laser scanline sweeps
 *              vertically through the 9 ridges illuminating each ridge
 *              and minutiae junction in turn, while a cool 8×8 Bayer
 *              optical band glides across the button surface
 *   verified   the 9 ridges spring-compress inward and collapse along
 *              their strokes directly into a self-drawing emerald check
 *              as a celebratory 8×8 Bayer wavefront sweeps left-to-right
 *              across the pill and dissolves cleanly to 0% CPU rest
 *   error      a taut crimson Bayer recoil snaps back into the sensor
 *              well, the button gives a damped shake, the label morphs
 *              to "Try again" and any reason folds cleanly underneath
 *
 * Drop-in Promise<unknown> contract for WebAuthn / Better Auth / Clerk.
 * Zero animation libraries, light & dark adaptive, reduced-motion safe.
 * ───────────────────────────────────────────────────────── */

export type PasskeyStatus = "idle" | "scanning" | "verified" | "error";
export type PasskeyVariant = "surface" | "primary" | "outline";
export type PasskeySize = "default" | "lg";

export interface PasskeyButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "onError"> {
  /** Async WebAuthn / passkey handler. Resolve to verify; throw an Error to show the error state and message. */
  onVerify?: () => void | Promise<unknown>;
  /** Controlled status. Omit to let the button manage idle → scanning → verified / error from onVerify. */
  status?: PasskeyStatus;
  onStatusChange?: (status: PasskeyStatus) => void;
  /** Label overrides per state. */
  labels?: Partial<Record<PasskeyStatus, string>>;
  /** Optional inline error message shown beneath the button when status is "error". */
  errorMessage?: React.ReactNode;
  /** Visual surface: "surface" (card hairline, default), "primary" (brand action), or "outline". */
  variant?: PasskeyVariant;
  /** "default" (48px) or "lg" (54px hero auth button). */
  size?: PasskeySize;
  /** Stretch to fill its container (e.g. a sign-in card). */
  fullWidth?: boolean;
  /** Optional ms after verified to return automatically to idle (0 disables auto-reset). */
  resetAfter?: number;
  /** Called when resetting from verified back to idle. */
  onReset?: () => void;
  /** Opt-in quiet Web Audio cues (tick on press, success chime, error low tone). */
  sound?: boolean;
}

const DEFAULT_LABELS: Record<PasskeyStatus, string> = {
  idle: "Sign in with passkey",
  scanning: "Verifying passkey",
  verified: "Verified",
  error: "Try again",
};

// 9 concentric biometric fingerprint ridges sorted top-to-bottom for optical scanline illumination.
const RIDGES: readonly { d: string; yNorm: number; delay: number }[] = [
  { d: "M6.4 8.9 A7.1 7.1 0 0 1 17.6 8.9", yNorm: 0.22, delay: 0 },
  { d: "M4.9 12.1 A7.3 7.3 0 0 1 19.1 11.7", yNorm: 0.34, delay: 20 },
  { d: "M6.5 15.6 C5.8 11.2 8.2 7.7 12 7.7 C15.8 7.7 18.2 11.2 17.4 15.4", yNorm: 0.46, delay: 40 },
  { d: "M8.1 17.5 C7.5 13.7 8.9 10.1 12 10.1 C15.1 10.1 16.3 13.3 15.7 16.6", yNorm: 0.56, delay: 60 },
  { d: "M10.1 18.9 C9.6 15.7 10.1 12.4 12 12.4 C13.9 12.4 14.3 15.2 13.9 17.7", yNorm: 0.65, delay: 80 },
  { d: "M12 14.5 C12 16.4 11.8 18.2 11.1 19.7", yNorm: 0.72, delay: 100 },
  { d: "M5.1 16.0 C4.8 14.8 4.8 13.7 4.9 12.8", yNorm: 0.6, delay: 70 },
  { d: "M18.6 14.8 C18.2 16.6 17.4 18.1 16.3 19.2", yNorm: 0.73, delay: 95 },
  { d: "M6.7 18.4 C7.4 19.1 8.2 19.6 9.1 20.0", yNorm: 0.81, delay: 110 },
];

// Four minutiae junction points that briefly lock-glint as the optical scanline passes over them.
const MINUTIAE: readonly { cx: number; cy: number; yNorm: number }[] = [
  { cx: 12, cy: 5.8, yNorm: 0.24 },
  { cx: 7.4, cy: 10.4, yNorm: 0.43 },
  { cx: 16.5, cy: 11.2, yNorm: 0.47 },
  { cx: 12, cy: 14.5, yNorm: 0.61 },
];

// Recursive 8×8 ordered Bayer threshold matrix (64 tonal steps for crisp optical pill sweeps).
const BAYER8: Float32Array = (() => {
  const m = [
    [0, 32, 8, 40, 2, 34, 10, 42],
    [48, 16, 56, 24, 50, 18, 58, 26],
    [12, 44, 4, 36, 14, 46, 6, 38],
    [60, 28, 52, 20, 62, 30, 54, 22],
    [3, 35, 11, 43, 1, 33, 9, 41],
    [51, 19, 59, 27, 49, 17, 57, 25],
    [15, 47, 7, 39, 13, 45, 5, 37],
    [63, 31, 55, 23, 61, 29, 53, 21],
  ];
  const out = new Float32Array(64);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      out[(y << 3) | x] = (m[y][x] + 0.5) / 64;
    }
  }
  return out;
})();

type Rgb = [number, number, number];

const IS_LE = (() => {
  const b = new ArrayBuffer(4);
  new Uint32Array(b)[0] = 0x0a0b0c0d;
  return new Uint8Array(b)[0] === 0x0d;
})();

function packRgba(r: number, g: number, b: number, a: number): number {
  const ri = r < 0 ? 0 : r > 255 ? 255 : r | 0;
  const gi = g < 0 ? 0 : g > 255 ? 255 : g | 0;
  const bi = b < 0 ? 0 : b > 255 ? 255 : b | 0;
  const ai = a < 0 ? 0 : a > 255 ? 255 : a | 0;
  return IS_LE ? ((ai << 24) | (bi << 16) | (gi << 8) | ri) >>> 0 : ((ri << 24) | (gi << 16) | (bi << 8) | ai) >>> 0;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const clamp01 = (v: number) => (Number.isFinite(v) ? clamp(v, 0, 1) : 0);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

let swatchCtx: CanvasRenderingContext2D | null = null;
function cssToRgb(host: Element, cssColor: string, fallback: Rgb): Rgb {
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style.color = cssColor;
  host.appendChild(probe);
  const resolved = getComputedStyle(probe).color;
  probe.remove();
  if (/^rgba?\(/.test(resolved)) {
    const m = resolved.match(/[\d.]+/g)?.map(Number);
    if (m && m.length >= 3) return [m[0], m[1], m[2]];
  }
  if (!swatchCtx) {
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    swatchCtx = c.getContext("2d", { willReadFrequently: true });
  }
  if (swatchCtx) {
    swatchCtx.clearRect(0, 0, 1, 1);
    swatchCtx.fillStyle = "#808080";
    swatchCtx.fillStyle = resolved;
    swatchCtx.fillRect(0, 0, 1, 1);
    const d = swatchCtx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }
  return fallback;
}

function isLightButton(el: Element | null): boolean {
  if (!el) return false;
  const rgb = cssToRgb(el, getComputedStyle(el).color, [240, 240, 240]);
  return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 < 0.52;
}

/**
 * Full-pill 8×8 Bayer optical sweep + synchronized ridge scanline driver.
 * Writes directly to DOM refs & offscreen Uint32Array buffer (0 React renders per frame, sleeps at 0% CPU when quiet).
 */
interface BiometricEngineProps {
  status: PasskeyStatus;
  variant: PasskeyVariant;
  onScreen: boolean;
  reduced: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  scanBeamRef: React.RefObject<SVGGElement | null>;
  ridgeRefs: React.RefObject<(SVGPathElement | null)[]>;
  dotRefs: React.RefObject<(SVGCircleElement | null)[]>;
}

function useBiometricEngine({
  status,
  variant,
  onScreen,
  reduced,
  canvasRef,
  scanBeamRef,
  ridgeRefs,
  dotRefs,
}: BiometricEngineProps) {
  const statusRef = React.useRef(status);
  const variantRef = React.useRef(variant);
  React.useLayoutEffect(() => {
    statusRef.current = status;
    variantRef.current = variant;
  });

  const engineRef = React.useRef<{
    w: number;
    h: number;
    dpr: number;
    isLight: boolean;
    primary: Rgb;
    time: number;
    scanWeight: ReturnType<typeof createSpring>;
    burstKind: "none" | "verify" | "error";
    burstAge: number;
    burstLife: number;
    lastStatus: PasskeyStatus;
    refreshTheme: () => void;
    onStatusChange: (prev: PasskeyStatus, next: PasskeyStatus) => void;
    stepAndDraw: (dt: number) => boolean;
    wake: () => void;
  } | null>(null);

  const rafRef = React.useRef(0);
  const runningRef = React.useRef(false);
  const wakeRef = React.useRef<() => void>(() => {});

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const gridCanvas = document.createElement("canvas");
    const gridCtx = gridCanvas.getContext("2d");
    if (!gridCtx) return;
    let gridImg: ImageData | null = null;
    let gridU32: Uint32Array | null = null;
    let gCols = 0;
    let gRows = 0;

    const ensureGrid = (cols: number, rows: number) => {
      if (cols === gCols && rows === gRows && gridImg && gridU32) return;
      gCols = cols;
      gRows = rows;
      gridCanvas.width = cols;
      gridCanvas.height = rows;
      gridImg = gridCtx.createImageData(cols, rows);
      gridU32 = new Uint32Array(gridImg.data.buffer);
    };

    const quiet = () => {};
    const initScan = statusRef.current === "scanning" ? 1 : 0;
    const scanWeight = createSpring(initScan, { stiffness: 170, damping: 22 }, quiet, 0.002);
    const lastRidgeOp = new Float32Array(RIDGES.length).fill(-1);
    const lastDotOp = new Float32Array(MINUTIAE.length).fill(-1);
    let lastBeamOp = -1;

    const eng: NonNullable<typeof engineRef.current> = {
      w: 0,
      h: 0,
      dpr: Math.min(2, window.devicePixelRatio || 1),
      isLight: false,
      primary: [48, 93, 222],
      time: 0,
      scanWeight,
      burstKind: "none",
      burstAge: 0,
      burstLife: 0.6,
      lastStatus: statusRef.current,

      refreshTheme() {
        const btn = canvas.parentElement;
        eng.isLight = isLightButton(btn);
        if (btn) {
          eng.primary = cssToRgb(btn, "var(--primary)", [48, 93, 222]);
        }
      },

      onStatusChange(prev, next) {
        if (next === "verified" && prev !== "verified") {
          eng.burstKind = "verify";
          eng.burstAge = 0;
          eng.burstLife = 0.64;
        } else if (next === "error" && prev !== "error") {
          eng.burstKind = "error";
          eng.burstAge = 0;
          eng.burstLife = 0.42;
        } else if (next === "scanning") {
          eng.burstKind = "none";
          eng.time = 0;
        }
      },

      stepAndDraw(dt: number): boolean {
        const w = eng.w;
        const h = eng.h;
        if (w <= 0 || h <= 0) return false;

        const cur = statusRef.current;
        const isPrimary = variantRef.current === "primary";
        const sw = clamp01(eng.scanWeight.get());
        eng.time += dt;

        if (eng.burstKind !== "none") {
          eng.burstAge += dt;
          if (eng.burstAge >= eng.burstLife) {
            eng.burstKind = "none";
          }
        }

        // 1) Synchronized optical ridge illumination inside the 24×24 fingerprint sensor well
        // Single transform on the scan beam group + dirty-checked ridge opacity avoids unnecessary SVG invalidation at 4× CPU.
        const scanY = 0.52 - 0.36 * Math.cos(eng.time * 4.5);
        const beamEl = scanBeamRef.current;
        if (beamEl) {
          const beamOp = sw > 0.02 ? sw : 0;
          if (beamOp > 0) {
            beamEl.style.transform = `translate3d(0, ${(scanY * 24 - 12).toFixed(2)}px, 0)`;
          }
          if (Math.abs(beamOp - lastBeamOp) > 0.02) {
            lastBeamOp = beamOp;
            beamEl.style.opacity = beamOp.toFixed(2);
          }
        }

        const ridges = ridgeRefs.current;
        if (ridges) {
          for (let i = 0; i < RIDGES.length; i++) {
            const path = ridges[i];
            if (!path) continue;
            const nextOp = sw > 0.02 ? 0.14 + 0.86 * Math.exp(-((RIDGES[i].yNorm - scanY) ** 2) / 0.024) * sw : 0;
            if (Math.abs(nextOp - lastRidgeOp[i]) > 0.03) {
              lastRidgeOp[i] = nextOp;
              path.style.opacity = nextOp.toFixed(2);
            }
          }
        }
        const dots = dotRefs.current;
        if (dots) {
          for (let i = 0; i < MINUTIAE.length; i++) {
            const dot = dots[i];
            if (!dot) continue;
            const nextOp = sw > 0.02 ? Math.exp(-((MINUTIAE[i].yNorm - scanY) ** 2) / 0.014) * sw : 0;
            if (Math.abs(nextOp - lastDotOp[i]) > 0.04) {
              lastDotOp[i] = nextOp;
              dot.style.opacity = nextOp.toFixed(2);
            }
          }
        }

        // 2) Full-pill 8×8 ordered Bayer optical sweep canvas
        ctx.setTransform(eng.dpr, 0, 0, eng.dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const activeBurst = eng.burstKind !== "none";
        if (sw > 0.008 || activeBurst) {
          const pitch = 2;
          const cols = Math.max(1, Math.ceil(w / pitch));
          const rows = Math.max(1, Math.ceil(h / pitch));
          ensureGrid(cols, rows);
          const u32 = gridU32!;
          u32.fill(0);

          // Colors calibrated for dark surface, light surface, and primary brand button
          const scanRgbA: Rgb = isPrimary
            ? [186, 230, 253]
            : eng.isLight
              ? eng.primary
              : [56, 189, 248];
          const scanRgbB: Rgb = isPrimary
            ? [255, 255, 255]
            : eng.isLight
              ? [14, 165, 233]
              : [129, 140, 248];
          const verifyRgb: Rgb = isPrimary
            ? [167, 243, 208]
            : eng.isLight
              ? [5, 150, 105]
              : [52, 211, 153];
          const verifyHot: Rgb = isPrimary ? [255, 255, 255] : eng.isLight ? [16, 185, 129] : [209, 250, 229];
          const errRgb: Rgb = isPrimary ? [254, 202, 202] : eng.isLight ? [220, 38, 38] : [248, 113, 113];

          // Scanning horizontal glider sweeps gently out from the sensor well on the left (u ≈ 0.12)
          const scanU = 0.08 + ((eng.time * 0.72) % 1.24) - 0.1;
          const bk = activeBurst ? eng.burstAge / eng.burstLife : 0;
          // Verify wavefront launches out of the sensor well (u = 0.1) across the entire pill left -> right
          const verifyFront = 0.06 + (1 - Math.pow(1 - bk, 2.3)) * 1.12;
          const verifyFade = Math.sin(Math.PI * Math.pow(bk, 0.72));
          // Error recoil snaps sharply back toward the sensor well
          const errFront = 0.65 * Math.pow(1 - bk, 1.8);
          const errFade = Math.sin(Math.PI * Math.pow(bk, 0.6));

          for (let r = 0; r < rows; r++) {
            const v = (r + 0.5) / rows;
            const vEdge = Math.sin(Math.PI * v);
            const rowOff = r * cols;
            const bRow = (r & 7) << 3;

            for (let c = 0; c < cols; c++) {
              const u = (c + 0.5) / cols;
              const bayer = BAYER8[bRow | (c & 7)];

              let energy = 0;
              let cr = scanRgbA[0];
              let cg = scanRgbA[1];
              let cb = scanRgbA[2];
              let maxAlpha = eng.isLight ? 0.24 : 0.34;

              // Subtle optical scanning band emanating from the sensor well across the pill
              if (sw > 0.008) {
                const wellAura = Math.exp(-((u - 0.09) ** 2) / 0.022) * 0.52;
                const dScan = u - scanU;
                const band = Math.exp(-(dScan * dScan) / 0.026) * 0.72;
                const wake = dScan < 0 ? Math.exp(dScan / 0.18) * 0.28 : 0;
                const bottomRim = Math.pow(v, 3.2) * 0.42;
                const scanE = (wellAura + (band + wake) * (0.45 + 0.55 * vEdge) + bottomRim * (0.4 + 0.6 * band)) * sw;
                if (scanE > energy) {
                  energy = scanE;
                  const mixT = clamp01(band * 1.1);
                  cr = lerp(scanRgbA[0], scanRgbB[0], mixT);
                  cg = lerp(scanRgbA[1], scanRgbB[1], mixT);
                  cb = lerp(scanRgbA[2], scanRgbB[2], mixT);
                  maxAlpha = isPrimary ? 0.34 : eng.isLight ? 0.22 : 0.32;
                }
              }

              // Celebratory emerald 8×8 Bayer verification wavefront sweeping cleanly across the entire pill!
              if (eng.burstKind === "verify") {
                const d = u - verifyFront;
                const lead = Math.exp(-(d * d) / 0.014);
                const tail = d < 0 ? Math.exp(d / 0.22) * 0.78 : 0;
                const ve = (lead + tail) * verifyFade * (0.55 + 0.45 * vEdge);
                if (ve > energy) {
                  energy = ve;
                  const hot = clamp01(lead * 0.9);
                  cr = lerp(verifyRgb[0], verifyHot[0], hot);
                  cg = lerp(verifyRgb[1], verifyHot[1], hot);
                  cb = lerp(verifyRgb[2], verifyHot[2], hot);
                  maxAlpha = isPrimary ? 0.44 : eng.isLight ? 0.3 : 0.46;
                }
              }

              // Crimson recoil flash snapping back toward the sensor well on error
              if (eng.burstKind === "error") {
                const d = u - errFront;
                const ee = Math.exp(-(d * d) / 0.045) * errFade * (0.5 + 0.5 * vEdge);
                if (ee > energy) {
                  energy = ee;
                  cr = errRgb[0];
                  cg = errRgb[1];
                  cb = errRgb[2];
                  maxAlpha = isPrimary ? 0.4 : eng.isLight ? 0.28 : 0.42;
                }
              }

              if (energy <= 0.04) continue;
              const hit = clamp01((energy - bayer + 0.04) / 0.09);
              if (hit <= 0.02) continue;

              u32[rowOff + c] = packRgba(cr, cg, cb, hit * maxAlpha * 255);
            }
          }

          gridCtx.putImageData(gridImg!, 0, 0);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(gridCanvas, 0, 0, cols * pitch, rows * pitch);
          ctx.restore();
        }

        // Sleep completely when idle/verified/error and every sweep has finished!
        return cur === "scanning" || sw > 0.008 || eng.burstKind !== "none" || Math.abs(eng.scanWeight.getVelocity()) > 0.005;
      },

      wake() {
        wakeRef.current();
      },
    };

    engineRef.current = eng;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nw = Math.round(rect.width);
      const nh = Math.round(rect.height);
      if (nw <= 0 || nh <= 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (nw !== eng.w || nh !== eng.h || dpr !== eng.dpr) {
        eng.w = nw;
        eng.h = nh;
        eng.dpr = dpr;
        canvas.width = Math.round(nw * dpr);
        canvas.height = Math.round(nh * dpr);
      }
      eng.refreshTheme();
      eng.stepAndDraw(0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const mo = new MutationObserver(() => {
      eng.refreshTheme();
      eng.stepAndDraw(0);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });

    return () => {
      ro.disconnect();
      mo.disconnect();
      scanWeight.stop();
      engineRef.current = null;
    };
  }, [canvasRef, scanBeamRef, ridgeRefs, dotRefs]);

  React.useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const prev = eng.lastStatus;
    eng.lastStatus = status;

    if (reduced) {
      eng.burstKind = "none";
      eng.scanWeight.jump(status === "scanning" ? 1 : 0);
      eng.time = 0.5;
      eng.stepAndDraw(0);
      return;
    }

    if (prev !== status) {
      eng.onStatusChange(prev, status);
    }
    eng.scanWeight.set(status === "scanning" ? 1 : 0);
    eng.wake();
  }, [status, reduced]);

  React.useEffect(() => {
    if (!onScreen || reduced) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      runningRef.current = false;
      if (reduced) engineRef.current?.stepAndDraw(0);
      return;
    }

    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(1 / 24, (now - last) / 1000) : 1 / 60;
      last = now;
      const eng = engineRef.current;
      if (!eng) {
        rafRef.current = 0;
        runningRef.current = false;
        return;
      }
      if (eng.stepAndDraw(dt)) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
        runningRef.current = false;
      }
    };

    const start = () => {
      if (runningRef.current) return;
      runningRef.current = true;
      last = 0;
      rafRef.current = requestAnimationFrame(tick);
    };
    wakeRef.current = start;
    start();

    return () => {
      wakeRef.current = () => {};
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      runningRef.current = false;
    };
  }, [onScreen, reduced]);
}

export function PasskeyButton({
  onVerify,
  status: controlledStatus,
  onStatusChange,
  labels: labelOverrides,
  errorMessage,
  variant = "surface",
  size = "default",
  fullWidth = false,
  resetAfter = 0,
  onReset,
  sound = false,
  disabled = false,
  className = "",
  onClick,
  ...props
}: PasskeyButtonProps) {
  const reduced = useInteractionReducedMotion();
  const labels = React.useMemo(() => ({ ...DEFAULT_LABELS, ...labelOverrides }), [labelOverrides]);

  const [ownStatus, setOwnStatus] = React.useState<PasskeyStatus>("idle");
  const [caughtError, setCaughtError] = React.useState<string | null>(null);
  const [hovered, setHovered] = React.useState(false);

  const status = controlledStatus ?? ownStatus;
  const setStatus = React.useCallback(
    (next: PasskeyStatus) => {
      if (controlledStatus === undefined) setOwnStatus(next);
      onStatusChange?.(next);
    },
    [controlledStatus, onStatusChange],
  );

  const { ref: buttonRef, active: onScreen } = useInteractionActivity<HTMLButtonElement>();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const scanBeamRef = React.useRef<SVGGElement>(null);
  const ridgeRefs = React.useRef<(SVGPathElement | null)[]>([]);
  const dotRefs = React.useRef<(SVGCircleElement | null)[]>([]);
  const mountedRef = React.useRef(true);
  const scanClipId = React.useId();

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useBiometricEngine({
    status,
    variant,
    onScreen,
    reduced,
    canvasRef,
    scanBeamRef,
    ridgeRefs,
    dotRefs,
  });

  // Damped tactile shake on error
  React.useEffect(() => {
    if (status !== "error" || reduced) return;
    buttonRef.current?.animate(
      [
        { transform: "none" },
        { transform: "translateX(-4.5px)" },
        { transform: "translateX(4px)" },
        { transform: "translateX(-2px)" },
        { transform: "translateX(1px)" },
        { transform: "none" },
      ],
      { duration: 360, easing: "ease-out" },
    );
  }, [status, reduced, buttonRef]);

  // Optional auto-reset timer after verified
  React.useEffect(() => {
    if (status !== "verified" || resetAfter <= 0) return;
    const timer = window.setTimeout(() => {
      if (controlledStatus === undefined) setOwnStatus("idle");
      onReset?.();
    }, resetAfter);
    return () => window.clearTimeout(timer);
  }, [status, resetAfter, controlledStatus, onReset]);

  const scanning = status === "scanning";
  const verified = status === "verified";
  const isError = status === "error";
  const displayError = isError ? (errorMessage ?? caughtError) : null;
  const isPrimary = variant === "primary";
  const isLg = size === "lg";

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || disabled || scanning) return;
    if (verified && !onReset && controlledStatus === undefined) {
      // Allow re-verifying cleanly if already verified in uncontrolled mode
      setStatus("idle");
      return;
    }
    if (!onVerify) return;
    setCaughtError(null);
    if (sound) playSound("tick", 0.45);
    const res = onVerify();
    if (res && typeof (res as Promise<unknown>).then === "function") {
      setStatus("scanning");
      void (res as Promise<unknown>).then(
        () => {
          if (!mountedRef.current) return;
          setStatus("verified");
          if (sound) playSound("success", 0.45);
        },
        (err: unknown) => {
          if (!mountedRef.current) return;
          setCaughtError(err instanceof Error && err.message ? err.message : "Passkey verification was cancelled.");
          setStatus("error");
          if (sound) playSound("error", 0.45);
        },
      );
    } else {
      setStatus("verified");
      if (sound) playSound("success", 0.45);
    }
  };

  const surfaceClasses = isPrimary
    ? "bg-primary text-primary-foreground border-transparent hover:bg-primary/92"
    : variant === "outline"
      ? "bg-background text-foreground border-border hover:bg-accent/60"
      : "bg-card text-card-foreground border-border hover:bg-accent/45 shadow-[inset_0_0.5px_0_rgb(255_255_255/0.8)] dark:shadow-[inset_0_0.5px_0_rgb(255_255_255/0.07)]";

  const wellClasses = verified
    ? isPrimary
      ? "bg-white/20 border-white/30 text-white"
      : "bg-emerald-600 dark:bg-emerald-500 border-transparent text-white"
    : isError
      ? isPrimary
        ? "bg-red-500/35 border-red-200/45 text-white"
        : "bg-red-500/12 border-red-500/35 text-red-600 dark:text-red-400"
      : isPrimary
        ? "bg-white/14 border-white/20 text-primary-foreground"
        : "bg-muted border-border text-foreground";

  return (
    <div className={`inline-flex flex-col ${fullWidth ? "w-full" : "w-fit max-w-full items-center"} ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        data-status={status}
        disabled={disabled}
        aria-busy={scanning || undefined}
        onClick={handleClick}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        className={`group relative isolate inline-flex cursor-pointer items-center overflow-clip rounded-full border font-medium select-none disabled:cursor-default disabled:opacity-45 ${
          isLg ? "h-[54px] gap-3.5 pl-2.5 pr-6 text-[15px]" : "h-[46px] gap-3 pl-2 pr-5 text-[14px]"
        } ${fullWidth ? "w-full justify-center" : ""} ${surfaceClasses} ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
        {...props}
      >
        {/* Full-pill 8×8 optical Bayer scanning & emerald verification wavefront canvas */}
        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 size-full" />

        {/* Recessed concentric biometric sensor well */}
        <span
          aria-hidden="true"
          className={`relative z-10 flex shrink-0 items-center justify-center overflow-hidden rounded-full border transition-[background-color,border-color,color] duration-300 ${
            isLg ? "size-9" : "size-8"
          } ${wellClasses}`}
        >
          {/* 9-ridge biometric fingerprint + optical scanline & minutiae lock points */}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="absolute inset-0 m-auto size-[20px]"
            style={{
              transform: verified ? "scale(0.68)" : scanning ? "scale(1.03)" : hovered ? "scale(1.02)" : "scale(1)",
              opacity: verified ? 0 : 1,
              transition: reduced ? "none" : `transform 340ms ${EASE_OUT}, opacity 240ms ${EASE_OUT}`,
            }}
          >
            <defs>
              <clipPath id={scanClipId}>
                <circle cx="12" cy="12" r="9.5" />
              </clipPath>
              <linearGradient id={`${scanClipId}-grad`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
                <stop offset="50%" stopColor="currentColor" stopOpacity="0.65" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Base dormant ridges that wake softly on hover & collapse radially on verified */}
            <g
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              style={{
                opacity: isError ? 0.85 : scanning ? 0.24 : hovered ? 0.92 : 0.62,
                transition: reduced ? "none" : `opacity 240ms ${EASE_OUT}`,
              }}
            >
              {RIDGES.map((ridge) => (
                <path
                  key={ridge.d}
                  d={ridge.d}
                  pathLength={1}
                  strokeDasharray={1}
                  style={{
                    strokeDashoffset: verified ? 1 : 0,
                    transition: reduced ? "none" : `stroke-dashoffset 260ms ${EASE_OUT} ${verified ? ridge.delay * 0.4 : 0}ms`,
                  }}
                />
              ))}
            </g>

            {/* Illuminated scan ridges (driven directly from the 60fps biometric rAF loop) */}
            <g
              stroke={isPrimary ? "#ffffff" : "var(--primary)"}
              strokeWidth="1.65"
              strokeLinecap="round"
            >
              {RIDGES.map((ridge, i) => (
                <path
                  key={`lit-${ridge.d}`}
                  ref={(el) => {
                    ridgeRefs.current[i] = el;
                  }}
                  d={ridge.d}
                  style={{ opacity: 0 }}
                />
              ))}
            </g>

            {/* Precision minutiae junction lock dots */}
            <g fill={isPrimary ? "#e0f2fe" : "#0ea5e9"}>
              {MINUTIAE.map((pt, i) => (
                <circle
                  key={`${pt.cx}-${pt.cy}`}
                  ref={(el) => {
                    dotRefs.current[i] = el;
                  }}
                  cx={pt.cx}
                  cy={pt.cy}
                  r={1}
                  style={{ opacity: 0 }}
                />
              ))}
            </g>

            {/* Razor-thin horizontal optical scan beam inside the circular well */}
            <g clipPath={`url(#${scanClipId})`} className={isPrimary ? "text-sky-200" : "text-primary"}>
              <g ref={scanBeamRef} style={{ opacity: 0 }}>
                <rect x="2" y="8.4" width="20" height="7.2" fill={`url(#${scanClipId}-grad)`} opacity={0.5} />
                <line x1="2.5" x2="21.5" y1="12" y2="12" stroke="currentColor" strokeWidth="1.15" opacity={0.92} />
              </g>
            </g>
          </svg>

          {/* Self-drawing precision checkmark emerging straight out of the collapsing ridges */}
          <svg
            viewBox="0 0 18 18"
            fill="none"
            className="absolute inset-0 m-auto size-[16px]"
            style={{
              opacity: verified ? 1 : 0,
              transform: verified ? "scale(1)" : "scale(0.65)",
              transition: reduced ? "none" : `opacity 200ms ${EASE_OUT} 90ms, transform 340ms ${EASE_OUT} 70ms`,
            }}
          >
            <path
              d="M3.75 9.35 7.25 12.85 14.25 5.4"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              style={{
                strokeDashoffset: verified ? 0 : 1,
                transition: verified && !reduced ? `stroke-dashoffset 360ms ${EASE_OUT} 110ms` : "none",
              }}
            />
          </svg>
        </span>

        {/* Morphing label */}
        <span className="relative z-10 whitespace-nowrap tracking-[-0.01em]">
          <TextMorph animateWidth={!fullWidth}>{labels[status]}</TextMorph>
        </span>
      </button>

      {/* Inline error reason folding cleanly beneath the pill without jumping layout */}
      <div
        aria-hidden={!displayError || undefined}
        className={`grid ${!displayError ? "pointer-events-none" : ""}`}
        style={{
          gridTemplateRows: displayError ? "1fr" : "0fr",
          opacity: displayError ? 1 : 0,
          transition: reduced ? "none" : `grid-template-rows 300ms ${EASE_OUT}, opacity 220ms ${EASE_OUT}`,
        }}
      >
        <div className="min-h-0 overflow-hidden">
          <p role="alert" className="max-w-[300px] pt-2 text-center text-[12.5px] leading-5 text-red-600 dark:text-red-400">
            {displayError}
          </p>
        </div>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {scanning ? labels.scanning : verified ? labels.verified : isError ? labels.error : ""}
      </span>
    </div>
  );
}

export default PasskeyButton;
