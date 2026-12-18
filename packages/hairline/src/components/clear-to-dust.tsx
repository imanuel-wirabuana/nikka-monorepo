// Hairline UI · clear-to-dust · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

/* ─────────────────────────────────────────────────────────
 * CLEAR TO DUST: a field's text blows away when you clear it
 *
 * One call before you clear an input or a textarea:
 *   clearToDust(inputRef.current); setPrompt("");
 * It takes a snapshot of the text exactly where it sits (font,
 * padding, scroll, wrapping), so your state can clear in the
 * same line; the letters then lift away left to right as fine
 * dust in the text's own colour. Many times a day, so it is
 * short: about 0.45s, and it travels a few dozen pixels.
 * ───────────────────────────────────────────────────────── */

export interface ClearToDustOptions {
  /** Milliseconds for the whole clear. */
  duration?: number;
}

type Dot = { x: number; y: number; vx: number; vy: number; a: number; s: number; delay: number };

const PAD = 48;
const MAX_DOTS = 3500;

let layer: HTMLDivElement | null = null;
function topLayer() {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483000;contain:layout style;overflow:clip;";
  document.body.appendChild(layer);
  return layer;
}

/** The lines a textarea shows: its own line breaks, then words wrapped to its width. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/(\s+)/)) {
      const next = line + word;
      if (line && ctx.measureText(next).width > width) {
        lines.push(line);
        line = word.trimStart();
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

/** Blows the field's current text away as dust. Resolves when the dust has gone; clear the field's value yourself, straight after calling it. */
export function clearToDust(field: HTMLInputElement | HTMLTextAreaElement | null | undefined, options: ClearToDustOptions = {}): Promise<void> {
  if (!field || !field.value || typeof window === "undefined") return Promise.resolve();
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const text = field.value;
  const rect = field.getBoundingClientRect();
  const cs = getComputedStyle(field);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = rect.width;
  const h = rect.height;
  const left = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
  const right = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth);
  const top = parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth);
  const bottom = parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth);
  const fontSize = parseFloat(cs.fontSize) || 14;
  const lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.4;

  // The text as it sits in the field, drawn once at device resolution.
  const glyphs = document.createElement("canvas");
  glyphs.width = Math.max(1, Math.round(w * dpr));
  glyphs.height = Math.max(1, Math.round(h * dpr));
  const g = glyphs.getContext("2d", { willReadFrequently: true });
  if (!g) return Promise.resolve();
  g.scale(dpr, dpr);
  g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  if ("letterSpacing" in g && cs.letterSpacing !== "normal") (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing;
  g.fillStyle = cs.color;
  g.textBaseline = "middle";
  g.beginPath();
  g.rect(left, top, w - left - right, h - top - bottom);
  g.clip();
  const inner = w - left - right;
  if (field instanceof HTMLTextAreaElement) {
    wrap(g, text, inner).forEach((line, i) => g.fillText(line, left, top + lineHeight * (i + 0.5) - field.scrollTop));
  } else {
    const shown = field.type === "password" ? "•".repeat(text.length) : text;
    const measured = g.measureText(shown).width;
    const x = cs.textAlign === "center" ? left + (inner - measured) / 2 : cs.textAlign === "right" || cs.textAlign === "end" ? w - right - measured : left;
    g.fillText(shown, x - field.scrollLeft, h / 2);
  }

  const data = g.getImageData(0, 0, glyphs.width, glyphs.height).data;
  const dots: Dot[] = [];
  const step = Math.max(1, Math.round(1.5 * dpr));
  let hits = 0;
  for (let y = 0; y < glyphs.height; y += step)
    for (let x = 0; x < glyphs.width; x += step)
      if (data[(y * glyphs.width + x) * 4 + 3] >= 70) hits++;
  if (!hits) return Promise.resolve();
  // Cap evenly across the whole field so a full multi-line textarea stays smooth without dropping the bottom lines.
  const keepRatio = hits > MAX_DOTS ? MAX_DOTS / hits : 1;
  const sizeBoost = hits > MAX_DOTS ? Math.min(1.5, Math.sqrt(hits / MAX_DOTS)) : 1;
  let acc = 0;
  for (let y = 0; y < glyphs.height; y += step)
    for (let x = 0; x < glyphs.width; x += step) {
      const a = data[(y * glyphs.width + x) * 4 + 3];
      if (a < 70) continue;
      if (keepRatio < 1) {
        acc += keepRatio;
        if (acc < 1) continue;
        acc -= 1;
      }
      const nx = x / dpr / w;
      dots.push({ x: x / dpr, y: y / dpr, vx: 0.4 + Math.random() * 1.5, vy: -0.4 - Math.random() * 1.3, a: a / 255, s: (1.1 + Math.random() * 0.9) * sizeBoost, delay: nx * 0.4 });
    }
  if (!dots.length) return Promise.resolve();

  const canvas = document.createElement("canvas");
  canvas.width = Math.round((w + PAD * 2) * dpr);
  canvas.height = Math.round((h + PAD * 2) * dpr);
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${w + PAD * 2}px;height:${h + PAD * 2}px;transform:translate(${rect.left - PAD}px, ${rect.top - PAD}px);will-change:transform;`;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = cs.color;
  ctx.imageSmoothingQuality = "high";
  topLayer().appendChild(canvas);

  const duration = options.duration ?? 450;
  const draw = (p: number) => {
    ctx.clearRect(0, 0, w + PAD * 2, h + PAD * 2);
    // Text the front hasn't reached yet stays solid, exactly as it was in the field.
    const front = (p / 0.4) * w;
    if (front < w) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(PAD + front, 0, w - front + PAD, h + PAD * 2);
      ctx.clip();
      ctx.drawImage(glyphs, PAD, PAD, w, h);
      ctx.restore();
    }
    for (const d of dots) {
      const life = (p - d.delay) / (1 - d.delay);
      if (life <= 0 || life >= 1) continue;
      const ease = 1 - Math.pow(1 - life, 2);
      ctx.globalAlpha = d.a * (1 - life);
      ctx.fillRect(PAD + d.x + d.vx * ease * 30, PAD + d.y + d.vy * ease * 20, d.s, d.s);
    }
    ctx.globalAlpha = 1;
  };
  // The first frame is drawn now, so the text never blinks when your state clears the field. The placeholder waits
  // until the dust has gone, so the two never show on top of each other.
  draw(0);
  const placeholder = field.getAttribute("placeholder");
  if (placeholder) field.setAttribute("placeholder", "");
  return new Promise((resolve) => {
    const begin = performance.now();
    const frame = (now: number) => {
      const p = Math.min(1, (now - begin) / duration);
      if (field.isConnected) {
        const r = field.getBoundingClientRect();
        canvas.style.transform = `translate(${r.left - PAD}px, ${r.top - PAD}px)`;
      }
      draw(p);
      if (p < 1) requestAnimationFrame(frame);
      else {
        canvas.remove();
        if (placeholder && field.getAttribute("placeholder") === "") field.setAttribute("placeholder", placeholder);
        resolve();
      }
    };
    requestAnimationFrame(frame);
  });
}
