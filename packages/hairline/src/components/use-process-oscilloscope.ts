// Hairline UI · process-tray · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { useInteractionReducedMotion } from "./ui-interaction-motion";

export type ProcessRunStatus = "running" | "restarting" | "stopped" | "crashed";

interface ScopeEntry {
  canvas: HTMLCanvasElement;
  status: ProcessRunStatus;
  ratePerMin: number;
  seed: number;
  color: string;
  visible: boolean;
  reduced: boolean;
}

const scopes = new Set<ScopeEntry>();
let scopeRaf = 0;
let themeObserver: MutationObserver | null = null;

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

/** Deterministic continuous impulse curve for an x coordinate along the scope timeline. */
function impulseAt(u: number, density: number, seed: number): number {
  const cell = Math.floor(u * density);
  const local = u * density - cell;
  // Deterministic pseudo-random per impulse bucket
  const n = Math.sin(cell * 12.9898 + seed * 78.233) * 43758.5453;
  const frac = n - Math.floor(n);
  if (frac < 0.24) return 0;
  const amp = 0.28 + 0.72 * ((frac - 0.24) / 0.76);
  const center = 0.22 + 0.56 * ((Math.sin(cell * 4.13 + seed * 19.7) + 1) * 0.5);
  const dist = (local - center) * 6.5;
  return amp * Math.exp(-dist * dist);
}

function paintScope(entry: ScopeEntry, nowMs: number) {
  const { canvas, status, ratePerMin, seed, color } = entry;
  const cssW = canvas.clientWidth || 76;
  const cssH = canvas.clientHeight || 20;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);

  const baseY = cssH - 4.5;
  const maxLift = cssH - 7;

  // Hairline reference baseline
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.lineTo(cssW, baseY);
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1;
  ctx.stroke();

  if (status === "stopped") {
    ctx.restore();
    return;
  }

  const timeSec = entry.reduced ? 0 : nowMs / 1000;
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (status === "crashed") {
    // One stalled exit spike followed by flatline
    ctx.globalAlpha = 0.9;
    for (let x = 0; x <= cssW; x += 1) {
      const t = x / cssW;
      const dx = (t - 0.32) * 18;
      const spike = Math.exp(-dx * dx) * maxLift * 0.85 * Math.cos(dx * 1.4);
      const y = Math.min(baseY + 2, Math.max(2, baseY - Math.max(0, spike)));
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (status === "restarting") {
    ctx.globalAlpha = 0.7;
    const phase = timeSec * 5.2;
    for (let x = 0; x <= cssW; x += 1) {
      const t = x / cssW;
      const env = Math.sin(Math.PI * t);
      const wave = (0.5 + 0.5 * Math.sin(t * 14 - phase)) * maxLift * 0.45 * env;
      const y = baseY - wave;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Running: smooth hairline impulse scope scaled by live output rate
  const clampedRate = Math.max(0, ratePerMin);
  const density = Math.min(18, Math.max(2.5, 2.5 + Math.log10(clampedRate + 1) * 7.2));
  const speed = 0.28 + Math.min(1.1, clampedRate / 120);
  const heightGain = clampedRate <= 0 ? 0.1 : Math.min(1, 0.28 + Math.log10(clampedRate + 1) * 0.36);

  ctx.globalAlpha = clampedRate > 0 ? 0.85 : 0.38;
  for (let x = 0; x <= cssW; x += 1) {
    const t = x / cssW;
    // Fade impulses gently at the left edge so incoming/outgoing strokes never pop
    const edgeFade = Math.min(1, t * 5) * Math.min(1, (1 - t) * 8);
    const u = t + timeSec * speed;
    const val = impulseAt(u, density, seed) * heightGain * edgeFade;
    const y = baseY - val * maxLift;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Leading crisp live tip dot on the right edge while running
  const tipU = 1 + timeSec * speed;
  const tipVal = impulseAt(tipU, density, seed) * heightGain * 0.4;
  ctx.beginPath();
  ctx.arc(cssW - 1.5, baseY - tipVal * maxLift, 1.5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.9;
  ctx.fill();

  ctx.restore();
}

function shouldTick(): boolean {
  if (typeof document === "undefined" || document.hidden) return false;
  for (const entry of scopes) {
    if (entry.visible && !entry.reduced && (entry.status === "running" || entry.status === "restarting")) {
      return true;
    }
  }
  return false;
}

function refreshColorsAndPaint() {
  const now = performance.now();
  scopes.forEach((entry) => {
    entry.color = getComputedStyle(entry.canvas).color || "currentColor";
    paintScope(entry, now);
  });
}

function tickScopes(now: number) {
  if (!shouldTick()) {
    scopeRaf = 0;
    return;
  }
  scopes.forEach((entry) => {
    if (!entry.visible) return;
    if (entry.reduced) return;
    if (entry.status === "running" || entry.status === "restarting") {
      paintScope(entry, now);
    }
  });
  scopeRaf = requestAnimationFrame(tickScopes);
}

function ensureLoop() {
  if (scopeRaf || !shouldTick()) return;
  scopeRaf = requestAnimationFrame(tickScopes);
}

function ensureThemeWatcher() {
  if (themeObserver || typeof MutationObserver === "undefined" || typeof document === "undefined") return;
  themeObserver = new MutationObserver(() => {
    refreshColorsAndPaint();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) ensureLoop();
  });
}

export function useProcessOscilloscope(id: string, status: ProcessRunStatus, ratePerMin: number) {
  const reduced = useInteractionReducedMotion();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const entryRef = React.useRef<ScopeEntry | null>(null);

  React.useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    ensureThemeWatcher();

    const entry: ScopeEntry = {
      canvas,
      status,
      ratePerMin,
      seed: hashSeed(id),
      color: getComputedStyle(canvas).color || "currentColor",
      visible: true,
      reduced,
    };
    entryRef.current = entry;
    scopes.add(entry);
    paintScope(entry, performance.now());

    const observer = new IntersectionObserver(([item]) => {
      entry.visible = item.isIntersecting;
      if (entry.visible) {
        entry.color = getComputedStyle(canvas).color || "currentColor";
        paintScope(entry, performance.now());
        ensureLoop();
      }
    });
    observer.observe(canvas);
    ensureLoop();

    return () => {
      observer.disconnect();
      scopes.delete(entry);
      entryRef.current = null;
      if (scopes.size === 0 && scopeRaf) {
        cancelAnimationFrame(scopeRaf);
        scopeRaf = 0;
      }
    };
  }, [id, status, ratePerMin, reduced]);

  return canvasRef;
}
