// Hairline UI · shortcut-recorder · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ArrowLeftRight, RotateCcw, X } from "lucide-react";
import {
  EASE_OUT,
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  MATERIAL_RECESS,
  createSpring,
  useInteractionActivity,
  useInteractionReducedMotion,
  type Spring,
} from "./ui-interaction-motion";
import { playSound } from "./ui-sounds";

/* ─────────────────────────────────────────────────────────
 * SHORTCUT RECORDER: tactile hairline keycap recorder & matcher
 *
 * Built for real desktop-grade web apps (Linear, Raycast, Figma):
 *   - Click to arm -> recessed keywell wakes with a subtle 1.5px 8×8
 *     Bayer optical listening band while preserving razor-sharp contrast
 *   - Hold modifiers (⌘, ⇧, ⌥, ⌃) -> physical hairline keycaps spring
 *     into place visibly depressed (bottom switch skirt compressed away),
 *     paired with a waiting trigger slot
 *   - Hit trigger key -> all held keycaps rebound upward together on a
 *     shared spring as their 3D hairline skirts pop into relief, swept
 *     by an emerald 8×8 Bayer lock-in wavefront
 *   - Real infra included: layout-safe event.code capture (so Option+K
 *     on macOS records alt+k, never ˚), Mac/Windows normalization, live
 *     conflict detection with 1-click inline Swap, browser-reserved guard,
 *     plus exported matchesShortcut / formatShortcut / normalizeShortcut
 * ───────────────────────────────────────────────────────── */

export type ShortcutPlatform = "mac" | "other";

export interface ShortcutRecorderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  /** Controlled canonical shortcut string (e.g. "mod+shift+k"), or null when unbound. */
  value?: string | null;
  /** Initial uncontrolled shortcut (e.g. "mod+k"). */
  defaultValue?: string | null;
  /** Default shortcut restored by the inline reset control when the binding differs. */
  defaultShortcut?: string | null;
  /** Called whenever a valid shortcut is committed or cleared. */
  onChange?: (shortcut: string | null) => void;
  /** Map of existing bindings (canonical shortcut -> action label) to detect collisions live. */
  conflicts?: Record<string, string>;
  /** Called when the user confirms Swap on a conflict; parent can hand the previous shortcut to the conflicting action. */
  onConflictSwap?: (shortcut: string, conflictingAction: string) => void;
  /** Require a non-shift modifier (mod, ctrl, alt) for letter/number bindings (default true). */
  requireModifier?: boolean;
  /** Store Command (Mac) / Control (Windows & Linux) as portable "mod" (default true). */
  useMod?: boolean;
  /** Allow clearing the shortcut via Backspace/Delete while armed or the inline Clear control (default true). */
  clearable?: boolean;
  /** Allow browser-reserved combinations like mod+w or mod+t (default false). */
  allowReserved?: boolean;
  /** Additional canonical shortcuts to reject as reserved. */
  reserved?: string[];
  /** Override OS symbol rendering ("mac" renders ⌘ ⌥ ⇧ ⌃; "other" renders Ctrl Alt Shift). */
  platform?: ShortcutPlatform;
  /** Accessible name describing the command being bound (e.g. "Command menu"). */
  label?: string;
  /** Copy shown when no shortcut is bound (default "Add shortcut"). */
  placeholder?: string;
  /** Disable recording and controls. */
  disabled?: boolean;
  /** Opt-in quiet Web Audio key ticks and chord lock-in chime (from ui-sounds.ts). */
  sound?: boolean;
}

const MOD_ORDER = ["mod", "ctrl", "meta", "alt", "shift"] as const;
type ModToken = (typeof MOD_ORDER)[number];

const MOD_ALIASES: Record<string, ModToken> = {
  mod: "mod",
  cmdorctrl: "mod",
  commandorcontrol: "mod",
  ctrl: "ctrl",
  control: "ctrl",
  cmd: "meta",
  command: "meta",
  meta: "meta",
  win: "meta",
  super: "meta",
  alt: "alt",
  option: "alt",
  opt: "alt",
  shift: "shift",
};

const MOD_CODES = new Set([
  "MetaLeft",
  "MetaRight",
  "ControlLeft",
  "ControlRight",
  "AltLeft",
  "AltRight",
  "ShiftLeft",
  "ShiftRight",
]);

const IGNORED_CODES = new Set([
  "CapsLock",
  "NumLock",
  "ScrollLock",
  "ContextMenu",
  "Fn",
  "FnLock",
  "Hyper",
  "OSLeft",
  "OSRight",
  "Pause",
  "PrintScreen",
  "Insert",
  "Unidentified",
]);

const CODE_TO_KEY: Record<string, string> = {
  Space: "space",
  Enter: "enter",
  NumpadEnter: "enter",
  Tab: "tab",
  Backspace: "backspace",
  Delete: "delete",
  Escape: "escape",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "home",
  End: "end",
  PageUp: "pageup",
  PageDown: "pagedown",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`",
  Comma: ",",
  Period: ".",
  Slash: "/",
};

const KEY_ALIASES: Record<string, string> = {
  esc: "escape",
  return: "enter",
  arrowup: "up",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
  " ": "space",
  spacebar: "space",
  del: "delete",
};

const NAV_OR_FUNC_RE = /^(f([1-9]|1[0-2])|tab|enter|escape|backspace|delete|up|down|left|right|home|end|pageup|pagedown)$/;
const FUNC_KEY_RE = /^f([1-9]|1[0-2])$/;

const DEFAULT_RESERVED = new Set([
  "mod+w",
  "mod+t",
  "mod+n",
  "mod+r",
  "mod+q",
  "mod+l",
  "mod+tab",
  "ctrl+tab",
  "alt+f4",
]);

const MAC_GLYPHS: Record<string, string> = {
  mod: "⌘",
  meta: "⌘",
  ctrl: "⌃",
  alt: "⌥",
  shift: "⇧",
  enter: "↵",
  backspace: "⌫",
  delete: "⌦",
  tab: "⇥",
  escape: "Esc",
  space: "Space",
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  home: "Home",
  end: "End",
  pageup: "PgUp",
  pagedown: "PgDn",
};

const PC_GLYPHS: Record<string, string> = {
  mod: "Ctrl",
  meta: "Win",
  ctrl: "Ctrl",
  alt: "Alt",
  shift: "Shift",
  enter: "Enter",
  backspace: "Bksp",
  delete: "Del",
  tab: "Tab",
  escape: "Esc",
  space: "Space",
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  home: "Home",
  end: "End",
  pageup: "PgUp",
  pagedown: "PgDn",
};

const subscribeNoop = () => () => {};
function detectMac(): boolean {
  if (typeof navigator === "undefined") return true;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
}

/** Extract a layout-safe canonical key token from a KeyboardEvent (uses event.code so Option+K stays "k", never "˚"). */
function extractTriggerKey(e: KeyboardEvent | React.KeyboardEvent): string | null {
  const code = e.code || "";
  if (MOD_CODES.has(code) || IGNORED_CODES.has(code)) return null;
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^F([1-9]|1[0-2])$/.test(code)) return code.toLowerCase();
  if (code in CODE_TO_KEY) return CODE_TO_KEY[code];

  const k = (e.key || "").toLowerCase();
  if (!k || k === "meta" || k === "control" || k === "alt" || k === "shift" || k === "dead" || k === "process" || k === "unidentified") {
    return null;
  }
  if (k in KEY_ALIASES) return KEY_ALIASES[k];
  if (k.length === 1) return k;
  if (NAV_OR_FUNC_RE.test(k)) return k;
  return null;
}

/** Canonicalise any shortcut string (e.g. "Shift+Cmd+k" -> "mod+shift+k"). */
export function normalizeShortcut(shortcut: string | null | undefined): string | null {
  if (!shortcut) return null;
  const rawParts = shortcut
    .split("+")
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  if (rawParts.length === 0) return null;

  const mods = new Set<ModToken>();
  let trigger: string | null = null;
  for (const part of rawParts) {
    if (part in MOD_ALIASES) {
      mods.add(MOD_ALIASES[part]);
    } else {
      trigger = KEY_ALIASES[part] ?? part;
    }
  }
  if (!trigger) return null;
  const ordered: string[] = [];
  for (const m of MOD_ORDER) {
    if (mods.has(m)) ordered.push(m);
  }
  ordered.push(trigger);
  return ordered.join("+");
}

function splitTokens(shortcut: string | null | undefined): string[] {
  const norm = normalizeShortcut(shortcut);
  return norm ? norm.split("+") : [];
}

function tokenLabel(token: string, platform: ShortcutPlatform): string {
  const lower = token.toLowerCase();
  const table = platform === "mac" ? MAC_GLYPHS : PC_GLYPHS;
  if (lower in table) return table[lower];
  if (FUNC_KEY_RE.test(lower)) return lower.toUpperCase();
  return lower.length === 1 ? lower.toUpperCase() : lower[0].toUpperCase() + lower.slice(1);
}

function tokenSpoken(token: string, platform: ShortcutPlatform): string {
  const lower = token.toLowerCase();
  const isMac = platform === "mac";
  if (lower === "mod") return isMac ? "Command" : "Control";
  if (lower === "meta") return isMac ? "Command" : "Windows";
  if (lower === "ctrl") return "Control";
  if (lower === "alt") return isMac ? "Option" : "Alt";
  if (lower === "shift") return "Shift";
  if (lower === "up" || lower === "down" || lower === "left" || lower === "right") return `${lower} arrow`;
  return tokenLabel(lower, "other");
}

/** Format a canonical shortcut string into platform-accurate display keycap labels. */
export function formatShortcut(shortcut: string | null | undefined, platform?: ShortcutPlatform): string[] {
  const resolved: ShortcutPlatform = platform ?? (detectMac() ? "mac" : "other");
  return splitTokens(shortcut).map((t) => tokenLabel(t, resolved));
}

/** Layout-safe matcher for binding a recorded shortcut to real KeyboardEvents in your app. */
export function matchesShortcut(
  event: KeyboardEvent | React.KeyboardEvent,
  shortcut: string | null | undefined,
  platform?: ShortcutPlatform,
): boolean {
  const norm = normalizeShortcut(shortcut);
  if (!norm) return false;
  const parts = norm.split("+");
  const trigger = parts[parts.length - 1];
  const mods = new Set(parts.slice(0, -1));
  const isMac = (platform ?? (detectMac() ? "mac" : "other")) === "mac";

  const wantMeta = (mods.has("mod") && isMac) || mods.has("meta");
  const wantCtrl = (mods.has("mod") && !isMac) || mods.has("ctrl");
  const wantAlt = mods.has("alt");
  const wantShift = mods.has("shift");

  if (event.metaKey !== wantMeta) return false;
  if (event.ctrlKey !== wantCtrl) return false;
  if (event.altKey !== wantAlt) return false;
  if (event.shiftKey !== wantShift) return false;

  const actualKey = extractTriggerKey(event);
  return actualKey === trigger;
}

/* ── 8×8 Bayer optical well canvas utilities ── */

type Rgb = [number, number, number];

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

function detectLightHost(el: Element | null): boolean {
  if (!el) return false;
  const rgb = cssToRgb(el, getComputedStyle(el).color, [240, 240, 240]);
  return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 < 0.52;
}

type FlashKind = "none" | "lock" | "conflict" | "error";

interface KeycapProps {
  token: string;
  platform: ShortcutPlatform;
  pressed?: boolean;
  tone?: "default" | "conflict";
  reduced: boolean;
}

function Keycap({ token, platform, pressed = false, tone = "default", reduced }: KeycapProps) {
  const text = tokenLabel(token, platform);
  const isWide = text.length > 1;
  return (
    <span
      aria-hidden="true"
      data-pressed={pressed ? "true" : undefined}
      className={`inline-flex h-[26px] select-none items-center justify-center rounded-[7px] font-sans font-medium leading-none tracking-[-0.01em] ${
        isWide ? "min-w-[28px] px-2 text-[11.5px]" : "min-w-[26px] px-1.5 text-[12.5px]"
      } ${
        pressed
          ? "translate-y-[1.5px] scale-[0.97] bg-[color-mix(in_oklab,var(--card)_86%,var(--foreground)_14%)] text-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_55%,var(--border)),inset_0_1px_2px_rgb(0_0_0/0.12)] dark:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_60%,var(--border)),inset_0_1px_2px_rgb(0_0_0/0.45)]"
          : tone === "conflict"
            ? "-translate-y-[0.5px] bg-background text-amber-700 shadow-[inset_0_0_0_1px_rgb(245_158_11/0.45),0_2px_0_0_rgb(245_158_11/0.28),inset_0_0.5px_0_rgb(255_255_255/0.8)] dark:bg-[color-mix(in_oklab,var(--card)_88%,var(--foreground)_12%)] dark:text-amber-300 dark:shadow-[inset_0_0_0_1px_rgb(251_191_36/0.4),0_2px_0_0_rgb(0_0_0/0.65),inset_0_0.5px_0_rgb(255_255_255/0.1)]"
            : "-translate-y-[0.5px] bg-background text-foreground shadow-[inset_0_0_0_1px_var(--border),0_2px_0_0_color-mix(in_oklab,var(--border)_85%,var(--foreground)_14%),inset_0_0.5px_0_rgb(255_255_255/0.85)] dark:bg-[color-mix(in_oklab,var(--card)_88%,var(--foreground)_12%)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12),0_2px_0_0_rgb(0_0_0/0.72),inset_0_0.5px_0_rgb(255_255_255/0.12)]"
      }`}
      style={{
        transition: reduced
          ? "none"
          : `transform 140ms ${EASE_OUT}, box-shadow 140ms ${EASE_OUT}, background-color 140ms ${EASE_OUT}, color 140ms ${EASE_OUT}`,
      }}
    >
      {text}
    </span>
  );
}

export function ShortcutRecorder({
  value: controlledValue,
  defaultValue = null,
  defaultShortcut,
  onChange,
  conflicts,
  onConflictSwap,
  requireModifier = true,
  useMod = true,
  clearable = true,
  allowReserved = false,
  reserved,
  platform: platformProp,
  label = "Keyboard shortcut",
  placeholder = "Add shortcut",
  disabled = false,
  sound = false,
  className = "",
  ...props
}: ShortcutRecorderProps) {
  const reduced = useInteractionReducedMotion();
  const { ref: rootRef, active: onScreen } = useInteractionActivity<HTMLDivElement>();
  const detectedMac = React.useSyncExternalStore(subscribeNoop, detectMac, () => true);
  const platform: ShortcutPlatform = platformProp ?? (detectedMac ? "mac" : "other");
  const isMac = platform === "mac";

  const [ownValue, setOwnValue] = React.useState<string | null>(() => normalizeShortcut(defaultValue));
  const value = controlledValue !== undefined ? normalizeShortcut(controlledValue) : ownValue;
  const normDefault = React.useMemo(() => normalizeShortcut(defaultShortcut), [defaultShortcut]);

  const [recording, setRecording] = React.useState(false);
  const [heldMods, setHeldMods] = React.useState<ModToken[]>([]);
  const [notice, setNotice] = React.useState<{ kind: "error" | "conflict"; message: string; shortcut?: string; action?: string } | null>(null);
  const [liveStatus, setLiveStatus] = React.useState("");

  const wellRef = React.useRef<HTMLDivElement>(null);
  const triggerBtnRef = React.useRef<HTMLButtonElement>(null);
  const keyGroupRef = React.useRef<HTMLSpanElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const normalizedConflicts = React.useMemo(() => {
    const map = new Map<string, string>();
    if (!conflicts) return map;
    for (const [rawKey, action] of Object.entries(conflicts)) {
      const k = normalizeShortcut(rawKey);
      if (k) map.set(k, action);
    }
    return map;
  }, [conflicts]);

  const reservedSet = React.useMemo(() => {
    const set = new Set<string>(allowReserved ? [] : DEFAULT_RESERVED);
    if (reserved) {
      for (const item of reserved) {
        const k = normalizeShortcut(item);
        if (k) set.add(k);
      }
    }
    return set;
  }, [allowReserved, reserved]);

  const cfgRef = React.useRef({ recording, heldCount: heldMods.length, reduced });
  React.useLayoutEffect(() => {
    cfgRef.current = { recording, heldCount: heldMods.length, reduced };
  });

  const engineRef = React.useRef<{
    w: number;
    h: number;
    dpr: number;
    isLight: boolean;
    ink: Rgb;
    primary: Rgb;
    time: number;
    listenMix: Spring;
    chargeMix: Spring;
    reboundY: Spring;
    recoilX: Spring;
    flashKind: FlashKind;
    flashAge: number;
    flashLife: number;
    refreshTheme: () => void;
    triggerFlash: (kind: Exclude<FlashKind, "none">) => void;
    triggerRebound: () => void;
    triggerRecoil: () => void;
    stepAndDraw: (dt: number) => boolean;
    wake: () => void;
  } | null>(null);

  const rafRef = React.useRef(0);
  const runningRef = React.useRef(false);
  const wakeRef = React.useRef<() => void>(() => {});

  // Core 8×8 Bayer optical well sensor + tactile keycap rebound & recoil springs
  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;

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

    const wakeOnSpring = () => wakeRef.current();
    const listenMix = createSpring(0, { stiffness: 180, damping: 24 }, wakeOnSpring, 0.002);
    const chargeMix = createSpring(0, { stiffness: 220, damping: 22 }, wakeOnSpring, 0.002);
    const reboundY = createSpring(
      0,
      { stiffness: 360, damping: 18 },
      () => {
        const el = keyGroupRef.current;
        if (!el) return;
        const y = reboundY.get();
        el.style.transform = Math.abs(y) > 0.03 ? `translate3d(0, ${y.toFixed(2)}px, 0)` : "";
      },
      0.03,
    );
    const recoilX = createSpring(
      0,
      { stiffness: 460, damping: 16 },
      () => {
        const el = wellRef.current;
        if (!el) return;
        const x = recoilX.get();
        el.style.transform = Math.abs(x) > 0.04 ? `translate3d(${x.toFixed(2)}px, 0, 0)` : "";
      },
      0.04,
    );

    const eng: NonNullable<typeof engineRef.current> = {
      w: 0,
      h: 0,
      dpr: Math.min(2, window.devicePixelRatio || 1),
      isLight: false,
      ink: [164, 170, 182],
      primary: [48, 93, 222],
      time: 0.4,
      listenMix,
      chargeMix,
      reboundY,
      recoilX,
      flashKind: "none",
      flashAge: 0,
      flashLife: 0.54,

      refreshTheme() {
        eng.isLight = detectLightHost(root);
        eng.primary = cssToRgb(root, "var(--primary)", [48, 93, 222]);
        eng.ink = eng.isLight ? [72, 80, 94] : [168, 174, 186];
      },

      triggerFlash(kind) {
        if (cfgRef.current.reduced) return;
        eng.flashKind = kind;
        eng.flashAge = 0;
        eng.flashLife = kind === "error" ? 0.44 : 0.56;
        eng.wake();
      },

      triggerRebound() {
        if (cfgRef.current.reduced) return;
        eng.reboundY.jump(2.5);
        eng.reboundY.set(0);
        eng.reboundY.push(-34);
      },

      triggerRecoil() {
        if (cfgRef.current.reduced) return;
        eng.recoilX.jump(0);
        eng.recoilX.set(0);
        eng.recoilX.push(190);
      },

      stepAndDraw(dt: number): boolean {
        const w = eng.w;
        const h = eng.h;
        if (w <= 0 || h <= 0) return false;

        const { recording: isRec, reduced: isRed } = cfgRef.current;
        const lm = clamp01(eng.listenMix.get());
        const ch = clamp01(eng.chargeMix.get());

        if ((isRec || lm > 0.01) && !isRed) eng.time += dt;

        if (eng.flashKind !== "none" && dt > 0) {
          eng.flashAge += dt;
          if (eng.flashAge >= eng.flashLife) eng.flashKind = "none";
        }

        ctx.setTransform(eng.dpr, 0, 0, eng.dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const needsPaint = (lm > 0.01 || eng.flashKind !== "none") && !isRed;
        if (needsPaint) {
          const pitch = 1.5;
          const cols = Math.max(1, Math.ceil(w / pitch));
          const rows = Math.max(1, Math.ceil(h / pitch));
          ensureGrid(cols, rows);
          const u32 = gridU32!;
          u32.fill(0);

          const t = eng.time;
          const fk = eng.flashKind !== "none" ? eng.flashAge / eng.flashLife : 0;
          const flashFront = (1 - Math.pow(1 - fk, 2.2)) * 1.18 - 0.06;
          const flashFade = Math.sin(Math.PI * Math.pow(fk, 0.72));

          const listenRgb: Rgb = eng.isLight ? eng.primary : [118, 169, 250];
          const lockRgb: Rgb = eng.isLight ? [5, 150, 105] : [52, 211, 153];
          const conflictRgb: Rgb = eng.isLight ? [217, 119, 6] : [251, 191, 36];
          const errRgb: Rgb = eng.isLight ? [220, 38, 38] : [248, 113, 113];
          const flashRgb: Rgb = eng.flashKind === "conflict" ? conflictRgb : eng.flashKind === "error" ? errRgb : lockRgb;

          // Subtle optical scanning crest while listening
          const scanU = 0.5 + 0.42 * Math.sin(t * 1.35);

          for (let r = 0; r < rows; r++) {
            const cy = (r + 0.5) * pitch;
            const v = cy / h;
            // Low-slung bottom optical horizon while listening (clear upper canvas so prompts & keycaps stay crisp)
            const floorV = Math.pow(clamp01((v - 0.28) / 0.72), 1.9);
            const rimV = Math.pow(Math.abs(v - 0.5) * 2, 1.8);
            const rowOff = r * cols;
            const bRow = (r & 7) << 3;

            for (let c = 0; c < cols; c++) {
              const cx = (c + 0.5) * pitch;
              const u = cx / w;

              let density = 0;
              let accentMix = 0;
              let flashBoost = 0;

              // A) Subtle recessed listening horizon along the lower well + localized floor charge under depressed modifiers
              if (lm > 0.01) {
                const wave = 0.55 + 0.45 * Math.sin(u * 8.5 - t * 2.2 + v * 2.4);
                const scan = Math.exp(-((u - scanU) ** 2) / 0.085);
                const baseHorizon = floorV * (0.28 + 0.24 * wave + 0.34 * scan);

                // When modifiers are held down, brighten the optical floor right beneath the left keycap bay
                const chargeReach = 0.22 + ch * 0.3;
                const keyZone = ch > 0.01 ? Math.exp(-Math.pow(Math.max(0, u - chargeReach) / 0.14, 2)) * (0.22 + 0.78 * floorV) * ch * 0.48 : 0;

                density = (baseHorizon + keyZone) * lm;
                accentMix = clamp01((scan * 0.65 + ch * 0.8) * lm);
              }

              // B) Lock-in emerald / conflict amber / error rose Bayer wavefront across entire capture well
              if (eng.flashKind !== "none") {
                if (eng.flashKind === "error") {
                  // Symmetrical outer-edge recoil pulse
                  const edge = Math.pow(1 - Math.min(u, 1 - u) * 2, 2.0) * 0.72 + rimV * 0.38;
                  flashBoost = edge * flashFade * 0.85;
                } else {
                  const df = u - flashFront;
                  const lead = Math.exp(-(df * df) / 0.018);
                  const tail = df < 0 ? Math.exp(df / 0.22) * 0.48 : 0;
                  flashBoost = (lead + tail) * flashFade * (0.42 + 0.58 * rimV + 0.22 * (1 - rimV));
                }
                if (flashBoost * 0.78 > density) density = flashBoost * 0.78;
              }

              if (density <= 0.035) continue;
              const bayer = BAYER8[bRow | (c & 7)];
              const hit = clamp01((density - bayer + 0.05) / 0.12);
              if (hit <= 0.02) continue;

              let cr = lerp(eng.ink[0], listenRgb[0], accentMix * 0.88);
              let cg = lerp(eng.ink[1], listenRgb[1], accentMix * 0.88);
              let cb = lerp(eng.ink[2], listenRgb[2], accentMix * 0.88);

              if (flashBoost > 0.04) {
                const fm = clamp01(flashBoost * 1.15);
                cr = lerp(cr, flashRgb[0], fm);
                cg = lerp(cg, flashRgb[1], fm);
                cb = lerp(cb, flashRgb[2], fm);
              }

              const baseAlpha = eng.isLight ? 0.38 : 0.46;
              const alpha = hit * clamp01(baseAlpha + accentMix * 0.24 + flashBoost * 0.38);
              u32[rowOff + c] = packRgba(cr, cg, cb, alpha * 255);
            }
          }

          gridCtx.putImageData(gridImg!, 0, 0);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(gridCanvas, 0, 0, cols * pitch, rows * pitch);
          ctx.restore();
        }

        const springsPending =
          Math.abs(eng.listenMix.getTarget() - lm) > 0.002 ||
          Math.abs(eng.chargeMix.getTarget() - ch) > 0.002 ||
          Math.abs(eng.listenMix.getVelocity()) > 0.004 ||
          Math.abs(eng.chargeMix.getVelocity()) > 0.004;

        return !isRed && (springsPending || isRec || lm > 0.01 || eng.flashKind !== "none");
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
      listenMix.stop();
      chargeMix.stop();
      reboundY.stop();
      recoilX.stop();
      engineRef.current = null;
    };
  }, [rootRef]);

  // Drive optical well springs when recording / held modifiers change
  React.useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (reduced) {
      eng.listenMix.jump(recording ? 1 : 0);
      eng.chargeMix.jump(Math.min(1, heldMods.length / 2.5));
      eng.stepAndDraw(0);
      return;
    }
    eng.listenMix.set(recording ? 1 : 0);
    eng.chargeMix.set(recording ? Math.min(1, heldMods.length / 2.5) : 0);
    eng.wake();
  }, [recording, heldMods.length, reduced]);

  // Synchronized lock-in rebound when an external controlled value changes (e.g. partner row during a Swap)
  const prevValueRef = React.useRef<string | null | undefined>(undefined);
  const internalCommitRef = React.useRef(false);
  React.useEffect(() => {
    if (prevValueRef.current === undefined) {
      prevValueRef.current = value;
      return;
    }
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      if (!internalCommitRef.current && value) {
        engineRef.current?.triggerRebound();
        engineRef.current?.triggerFlash("lock");
      }
      internalCommitRef.current = false;
    }
  }, [value]);

  // Canvas animation frame loop (sleeps completely at rest!)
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
    if (cfgRef.current.recording) start();

    return () => {
      wakeRef.current = () => {};
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      runningRef.current = false;
    };
  }, [onScreen, reduced]);

  const commitShortcut = React.useCallback(
    (next: string | null, announce?: string) => {
      const norm = normalizeShortcut(next);
      internalCommitRef.current = true;
      if (controlledValue === undefined) setOwnValue(norm);
      onChange?.(norm);
      setRecording(false);
      setHeldMods([]);
      setNotice(null);
      if (norm) {
        engineRef.current?.triggerRebound();
        engineRef.current?.triggerFlash("lock");
        if (sound) playSound("success", 0.36);
        const spoken = splitTokens(norm)
          .map((t) => tokenSpoken(t, platform))
          .join(" ");
        setLiveStatus(announce ?? `${label} set to ${spoken}`);
      } else {
        if (sound) playSound("fold", 0.3);
        setLiveStatus(announce ?? `${label} cleared`);
      }
    },
    [controlledValue, onChange, sound, platform, label],
  );

  const cancelRecording = React.useCallback(() => {
    setRecording(false);
    setHeldMods([]);
    setNotice((prev) => (prev?.kind === "error" ? null : prev));
    setLiveStatus("Recording cancelled");
  }, []);

  const armRecording = React.useCallback(() => {
    if (disabled) return;
    setNotice(null);
    setHeldMods([]);
    setRecording(true);
    if (sound) playSound("tick", 0.32);
    setLiveStatus(`Recording ${label}. Press a key combination, or Escape to cancel.`);
    triggerBtnRef.current?.focus();
  }, [disabled, sound, label]);

  // Global key capture while armed + safe click-outside / blur exit
  React.useEffect(() => {
    if (!recording) return;

    const readModifiers = (e: KeyboardEvent): ModToken[] => {
      const list: ModToken[] = [];
      if (useMod) {
        const modActive = isMac ? e.metaKey : e.ctrlKey;
        if (modActive) list.push("mod");
        if (isMac && e.ctrlKey) list.push("ctrl");
        if (!isMac && e.metaKey) list.push("meta");
      } else {
        if (e.ctrlKey) list.push("ctrl");
        if (e.metaKey) list.push("meta");
      }
      if (e.altKey) list.push("alt");
      if (e.shiftKey) list.push("shift");
      return list;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const mods = readModifiers(e);

      // Bare Escape always cancels cleanly without wiping the previous binding
      if (e.key === "Escape" && mods.length === 0) {
        if (sound) playSound("fold", 0.28);
        cancelRecording();
        return;
      }

      // Bare Backspace / Delete clears when clearable
      if ((e.key === "Backspace" || e.key === "Delete") && mods.length === 0 && clearable) {
        commitShortcut(null);
        return;
      }

      // Update live physically-depressed modifier keycaps
      const isModifierOnly = MOD_CODES.has(e.code) || e.key === "Meta" || e.key === "Control" || e.key === "Alt" || e.key === "Shift";
      if (isModifierOnly) {
        setHeldMods((prev) => {
          const same = prev.length === mods.length && prev.every((m, idx) => m === mods[idx]);
          if (!same) {
            if (sound && mods.length > prev.length) playSound("tick", 0.34);
            setNotice(null);
          }
          return same ? prev : mods;
        });
        return;
      }

      const trigger = extractTriggerKey(e);
      if (!trigger) return;

      // Validate modifier requirement for printable keys (F1..F12 and nav keys with Shift are always allowed)
      const hasPrimaryMod = mods.some((m) => m === "mod" || m === "ctrl" || m === "alt" || m === "meta");
      const isFuncKey = FUNC_KEY_RE.test(trigger);
      const isNavWithShift = NAV_OR_FUNC_RE.test(trigger) && mods.includes("shift");

      if (requireModifier && !hasPrimaryMod && !isFuncKey && !isNavWithShift) {
        const hint = isMac ? "Include ⌘, ⌥ or ⌃" : "Include Ctrl or Alt";
        setNotice({ kind: "error", message: hint });
        setLiveStatus(hint);
        engineRef.current?.triggerFlash("error");
        engineRef.current?.triggerRecoil();
        if (sound) playSound("error", 0.34);
        return;
      }

      const candidate = normalizeShortcut([...mods, trigger].join("+"));
      if (!candidate) return;

      // Guard browser-reserved chords
      if (reservedSet.has(candidate)) {
        const readable = formatShortcut(candidate, platform).join(isMac ? "" : "+");
        const msg = `${readable} is reserved by the browser`;
        setNotice({ kind: "error", message: msg });
        setLiveStatus(msg);
        engineRef.current?.triggerFlash("error");
        engineRef.current?.triggerRecoil();
        if (sound) playSound("error", 0.34);
        return;
      }

      // Same shortcut as already bound -> clean tactile confirmation without firing unnecessary conflict
      if (candidate === value) {
        commitShortcut(candidate);
        return;
      }

      // Live conflict detection against sibling bindings
      const conflictAction = normalizedConflicts.get(candidate);
      if (conflictAction) {
        setRecording(false);
        setHeldMods([]);
        setNotice({
          kind: "conflict",
          message: `Used by ${conflictAction}`,
          shortcut: candidate,
          action: conflictAction,
        });
        engineRef.current?.triggerRebound();
        engineRef.current?.triggerFlash("conflict");
        if (sound) playSound("pop", 0.34);
        setLiveStatus(`Conflict: already used by ${conflictAction}.`);
        return;
      }

      commitShortcut(candidate);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mods = readModifiers(e);
      setHeldMods((prev) => (prev.length === mods.length && prev.every((m, i) => m === mods[i]) ? prev : mods));
    };

    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        cancelRecording();
      }
    };

    const onWindowBlur = () => cancelRecording();

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [
    recording,
    useMod,
    isMac,
    clearable,
    requireModifier,
    reservedSet,
    platform,
    value,
    normalizedConflicts,
    sound,
    cancelRecording,
    commitShortcut,
    rootRef,
  ]);

  const handleConflictSwap = () => {
    if (!notice || notice.kind !== "conflict" || !notice.shortcut || !notice.action) return;
    const { shortcut, action } = notice;
    const norm = normalizeShortcut(shortcut);
    internalCommitRef.current = true;
    if (controlledValue === undefined) setOwnValue(norm);
    onConflictSwap?.(shortcut, action);
    setRecording(false);
    setHeldMods([]);
    setNotice(null);
    engineRef.current?.triggerRebound();
    engineRef.current?.triggerFlash("lock");
    if (sound) playSound("success", 0.36);
    setLiveStatus(`Swapped with ${action}`);
  };

  const handleDismissNotice = () => {
    setNotice(null);
    if (sound) playSound("fold", 0.26);
    setLiveStatus("Kept existing shortcut");
  };

  const showReset = !disabled && !recording && normDefault !== null && value !== normDefault;
  const showClear = !disabled && clearable && (recording || Boolean(value));

  const displayTokens = React.useMemo(() => {
    if (recording) return heldMods;
    if (notice?.kind === "conflict" && notice.shortcut) return splitTokens(notice.shortcut);
    return splitTokens(value);
  }, [recording, heldMods, notice, value]);

  const spokenCurrent = value
    ? splitTokens(value)
        .map((t) => tokenSpoken(t, platform))
        .join(" ")
    : "Not set";

  const wellStateBorder = recording
    ? "border-foreground/25"
    : notice?.kind === "conflict"
      ? "border-amber-500/45 dark:border-amber-400/40"
      : notice?.kind === "error"
        ? "border-red-500/40 dark:border-red-400/40"
        : "border-border hover:border-foreground/20";

  return (
    <div ref={rootRef} className={`flex w-full flex-col ${className}`} {...props}>
      <div
        ref={wellRef}
        data-recording={recording ? "true" : "false"}
        data-conflict={notice?.kind === "conflict" ? "true" : undefined}
        className={`relative flex h-11 w-full items-center rounded-[13px] border bg-card text-card-foreground transition-[border-color,box-shadow,background-color] duration-200 ${wellStateBorder} ${
          recording
            ? MATERIAL_RECESS
            : "shadow-[inset_0_0.5px_0_rgb(255_255_255/0.75)] dark:shadow-[inset_0_0.5px_0_rgb(255_255_255/0.06)]"
        } ${disabled ? "opacity-55" : ""}`}
      >
        {/* Optical 8×8 Bayer sensor inlaid behind keycaps (0% CPU / transparent at rest) */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 z-0 h-[calc(100%_-_8px)] w-[calc(100%_-_8px)] rounded-[9px]"
        />

        {/* Full-width interactive capture trigger */}
        <button
          ref={triggerBtnRef}
          type="button"
          disabled={disabled}
          aria-label={recording ? `Recording ${label}. Press keys, or Escape to cancel.` : `${label}, ${spokenCurrent}. Activate to record.`}
          aria-pressed={recording}
          onClick={() => (recording ? cancelRecording() : armRecording())}
          className={`relative z-10 flex h-full min-w-0 flex-1 items-center justify-between gap-2 rounded-[12px] pl-3 pr-2 text-left ${
            disabled ? "cursor-not-allowed" : "cursor-pointer"
          } ${INTERACTION_FOCUS}`}
        >
          <span ref={keyGroupRef} className="inline-flex min-w-0 items-center gap-1.5">
            {recording ? (
              heldMods.length > 0 ? (
                <>
                  {heldMods.map((mod) => (
                    <Keycap key={mod} token={mod} platform={platform} pressed reduced={reduced} />
                  ))}
                  {/* Waiting keycap slot inviting the trigger key */}
                  <span
                    aria-hidden="true"
                    className="inline-flex h-[26px] min-w-[26px] items-center justify-center rounded-[7px] border border-dashed border-foreground/25 bg-card px-1.5 text-[11px] font-medium text-muted-foreground"
                  >
                    +
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="size-1.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
                  />
                  Press keys…
                </span>
              )
            ) : displayTokens.length > 0 ? (
              displayTokens.map((tok, i) => (
                <Keycap
                  key={`${tok}-${i}`}
                  token={tok}
                  platform={platform}
                  tone={notice?.kind === "conflict" ? "conflict" : "default"}
                  reduced={reduced}
                />
              ))
            ) : (
              <span className="text-[13px] text-muted-foreground">{placeholder}</span>
            )}
          </span>

          {recording && (
            <span aria-hidden="true" className="shrink-0 rounded-[5px] border border-border bg-card px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground">
              Esc
            </span>
          )}
        </button>

        {/* Quiet inline utility actions (Reset to default & Clear) */}
        {(showReset || showClear) && (
          <div className="relative z-10 flex shrink-0 items-center gap-0.5 pr-1.5">
            {showReset && (
              <button
                type="button"
                aria-label={`Reset ${label} to default`}
                title="Reset to default"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commitShortcut(normDefault, `${label} reset to default`)}
                className={`flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground hover:bg-accent hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <RotateCcw className="size-[13.5px]" strokeWidth={1.9} />
              </button>
            )}
            {showClear && (
              <button
                type="button"
                aria-label={`Clear ${label}`}
                title="Clear shortcut"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commitShortcut(null)}
                className={`flex size-7 cursor-pointer items-center justify-center rounded-[8px] text-muted-foreground hover:bg-accent hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <X className="size-[14px]" strokeWidth={1.9} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Inline hairline fold for live conflict resolution (1-click Swap) or validation errors */}
      <div
        aria-hidden={!notice || undefined}
        className={`grid ${!notice ? "pointer-events-none" : ""}`}
        style={{
          gridTemplateRows: notice ? "1fr" : "0fr",
          opacity: notice ? 1 : 0,
          transition: reduced ? "none" : `grid-template-rows 260ms ${EASE_OUT}, opacity 180ms ${EASE_OUT}`,
        }}
      >
        <div className="min-h-0 overflow-hidden">
          {notice?.kind === "conflict" ? (
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1 pt-1.5">
              <p role="alert" className="text-[12px] leading-5 text-amber-700 dark:text-amber-300">
                {notice.message}
              </p>
              <div className="flex shrink-0 items-center gap-1">
                {onConflictSwap && (
                  <button
                    type="button"
                    onClick={handleConflictSwap}
                    className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-[7px] border border-border bg-card px-2 text-[11.5px] font-medium text-foreground hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <ArrowLeftRight className="size-3 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
                    Swap
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDismissNotice}
                  className={`inline-flex h-6 cursor-pointer items-center rounded-[7px] px-1.5 text-[11.5px] text-muted-foreground hover:bg-accent hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p role="alert" className="px-1 pt-1.5 text-[12px] leading-5 text-red-600 dark:text-red-400">
              {notice?.message ?? ""}
            </p>
          )}
        </div>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </span>
    </div>
  );
}

export default ShortcutRecorder;
