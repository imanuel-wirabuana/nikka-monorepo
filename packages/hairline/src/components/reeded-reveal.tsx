// Hairline UI · reeded-reveal · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

/* ─────────────────────────────────────────────────────────
 * REEDED REVEAL: the image behind reeded glass
 *
 * While your generation runs, the well is a pane of reeded
 * glass with colour behind it and a glint that crosses the
 * reeds. When the image has loaded, you see it through the
 * glass: each reed bends its own slice and softens it, then the
 * reeds relax from the centre outward, the glint sweeping once,
 * until the picture is sharp. Works with any image host.
 * ───────────────────────────────────────────────────────── */

import * as React from "react";
import { clamp01, drawFitted } from "./image-grains";
import { Announce, ErrorFace, ProgressTag, frameClass, rgba, useArrival, useReducedMotion, useWaitCanvas, type RevealProps, type WaitPainter } from "./image-arrival";

export type { GenerationStatus, RevealLabels } from "./image-arrival";
export interface ReededRevealProps extends RevealProps {
  /** How many reeds across the glass. */
  reeds?: number;
}

const CLEAR = 1500;

/** How strongly reed i (of n) still refracts at time p: all of them at first, then clearing from the centre out. */
function refraction(i: number, n: number, p: number) {
  if (p >= 1) return 0;
  const centre = (n - 1) / 2;
  const fromCentre = Math.abs(i - centre) / Math.max(1, centre);
  const local = clamp01((p - (0.18 + fromCentre * 0.36)) / 0.4);
  return Math.pow(1 - local, 2.4);
}

/* The wait: the same reeded glass the reveal clears, with coloured light moving behind it. Each reed is a small
 * cylinder lens, so it shows a narrow slice of what is behind, squeezed and turned around, lit on one side and
 * shaded on the other; a glint crosses the reeds now and then. The light and its refraction are drawn tiny and
 * stretched (soft for free); the reeds' shading is drawn once. A frame is three full-size draws. */
const REED_PX = 8;
function flutedGlass(n: number): WaitPainter {
  return ({ ctx, w, h, dpr, colour }) => {
    const base = colour("var(--muted)");
    const lights = [colour("var(--chart-1)"), colour("var(--chart-2)"), colour("var(--chart-4)")];
    const make = (cw: number, ch: number) => {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(cw));
      c.height = Math.max(1, Math.round(ch));
      return c;
    };
    const sh = Math.max(8, Math.round(h / 6));
    const scene = make(Math.max(8, Math.round(w / 6)), sh);
    const refracted = make(n * REED_PX, sh);
    const sctx = scene.getContext("2d");
    const rctx = refracted.getContext("2d");
    // The reeds: a highlight down one side, a shadow down the other. Drawn once, at full size.
    const reedW = w / n;
    const shading = make(w * dpr, h * dpr);
    const highlights = make(w * dpr, h * dpr);
    const glint = make(w * dpr, h * dpr);
    const shade = shading.getContext("2d");
    const lit = highlights.getContext("2d");
    const gctx = glint.getContext("2d");
    for (let i = 0; i < n; i++) {
      const x = i * reedW;
      const rw = i === n - 1 ? w - x : reedW + 0.5;
      if (shade) {
        shade.setTransform(dpr, 0, 0, dpr, 0, 0);
        const g = shade.createLinearGradient(x, 0, x + rw, 0);
        g.addColorStop(0, "rgba(255,255,255,0.3)");
        g.addColorStop(0.16, "rgba(255,255,255,0.08)");
        g.addColorStop(0.52, "rgba(255,255,255,0)");
        g.addColorStop(1, "rgba(0,0,0,0.3)");
        shade.fillStyle = g;
        shade.fillRect(x, 0, rw, h);
      }
      if (lit) {
        lit.setTransform(dpr, 0, 0, dpr, 0, 0);
        const g = lit.createLinearGradient(x, 0, x + rw, 0);
        g.addColorStop(0, "rgba(255,255,255,0.4)");
        g.addColorStop(0.18, "rgba(255,255,255,0.14)");
        g.addColorStop(0.5, "rgba(255,255,255,0)");
        lit.fillStyle = g;
        lit.fillRect(x, 0, rw, h);
      }
    }
    return (t) => {
      if (!sctx || !rctx) return;
      sctx.fillStyle = rgba(base);
      sctx.fillRect(0, 0, scene.width, sh);
      lights.forEach((c, i) => {
        const x = scene.width * (0.5 + 0.36 * Math.sin(t * (0.21 + i * 0.07) + i * 2.1));
        const y = sh * (0.5 + 0.32 * Math.cos(t * (0.16 + i * 0.05) + i * 1.3));
        const r = Math.max(scene.width, sh) * (0.44 + 0.08 * Math.sin(t * 0.4 + i));
        const g = sctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(c, 0.85));
        g.addColorStop(0.5, rgba(c, 0.32));
        g.addColorStop(1, rgba(c, 0));
        sctx.fillStyle = g;
        sctx.fillRect(0, 0, scene.width, sh);
      });
      // Each reed shows a narrow slice of the light behind it, squeezed and turned around.
      rctx.imageSmoothingEnabled = true;
      for (let i = 0; i < n; i++) {
        const centre = ((i + 0.5) / n) * scene.width + Math.sin(t * 0.6 + i * 0.9) * 0.3;
        const slice = (scene.width / n) * 0.42;
        rctx.setTransform(-1, 0, 0, 1, (i + 1) * REED_PX, 0);
        rctx.drawImage(scene, centre - slice / 2, 0, slice, sh, 0, 0, REED_PX, sh);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(refracted, 0, 0, w, h);
      ctx.drawImage(shading, 0, 0, w, h);
      // The glint: the reeds' highlights, seen only inside a band that crosses them.
      if (gctx) {
        const at = (((t * 0.17) % 1.7) - 0.35) * w;
        gctx.setTransform(1, 0, 0, 1, 0, 0);
        gctx.globalCompositeOperation = "copy";
        gctx.drawImage(highlights, 0, 0);
        gctx.globalCompositeOperation = "destination-in";
        gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const band = gctx.createLinearGradient(at - w * 0.3, 0, at + w * 0.3, 0);
        band.addColorStop(0, "rgba(0,0,0,0)");
        band.addColorStop(0.5, "rgba(0,0,0,1)");
        band.addColorStop(1, "rgba(0,0,0,0)");
        gctx.fillStyle = band;
        gctx.fillRect(0, 0, w, h);
        ctx.drawImage(glint, 0, 0, w, h);
      }
    };
  };
}

export function ReededReveal({ src, status, progress, alt, crossOrigin, onReady, onRetry, labels, className, reeds = 14 }: ReededRevealProps) {
  const reduced = useReducedMotion();
  const { phase, onLoad, onError, imageRef, finish } = useArrival(src, status, onReady);
  const figure = React.useRef<HTMLElement>(null);
  const image = React.useRef<HTMLImageElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const revealing = phase === "revealing";
  const n = Math.max(4, Math.min(40, Math.round(reeds)));
  const painter = React.useMemo(() => flutedGlass(n), [n]);
  const glass = useWaitCanvas(phase === "waiting", reduced, figure, painter);

  React.useLayoutEffect(() => {
    if (!revealing) return;
    const el = canvas.current;
    const box = figure.current;
    const img = image.current;
    if (reduced || !el || !box || !img) {
      const id = window.setTimeout(finish, 0);
      return () => window.clearTimeout(id);
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = box.clientWidth;
    const h = box.clientHeight;
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const fit = getComputedStyle(img).objectFit || "cover";
    // Both copies at device resolution, so the hand-over to the real image never sharpens with a jump.
    const W = el.width;
    const H = el.height;
    const sharp = document.createElement("canvas");
    sharp.width = W;
    sharp.height = H;
    const sctx = sharp.getContext("2d");
    if (sctx) drawFitted(sctx, img, img.naturalWidth, img.naturalHeight, 0, 0, W, H, fit);
    // Frosted: a tenth-size copy scaled back up is soft without a canvas filter (which Safari lacks).
    const tiny = document.createElement("canvas");
    tiny.width = Math.max(4, Math.round(w / 10));
    tiny.height = Math.max(4, Math.round(h / 10));
    tiny.getContext("2d")?.drawImage(sharp, 0, 0, tiny.width, tiny.height);
    const frost = document.createElement("canvas");
    frost.width = W;
    frost.height = H;
    const fctx = frost.getContext("2d");
    if (fctx) {
      fctx.imageSmoothingQuality = "high";
      fctx.drawImage(tiny, -8 * dpr, -8 * dpr, W + 16 * dpr, H + 16 * dpr);
    }

    const reedW = w / n;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = clamp01((now - start) / CLEAR);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.drawImage(sharp, 0, 0, w, h);
      const glint = -0.25 + p * 1.6;
      for (let i = 0; i < n; i++) {
        const r = refraction(i, n, p);
        if (r <= 0.005) continue;
        const x = i * reedW;
        const rw = i === n - 1 ? w - x : reedW + 0.5;
        // Each reed shows its slice shifted and squeezed, as a cylinder lens would.
        const shift = ((i % 2 ? -1 : 1) * 11 + Math.sin(p * 6.9 + i * 0.62) * 5) * r;
        const sx = Math.max(0, Math.min(w - rw, x + shift));
        const sw = Math.max(4, rw * (1 - 0.34 * r));
        ctx.globalAlpha = Math.min(1, r * 1.15);
        ctx.drawImage(frost, sx * dpr, 0, sw * dpr, H, x, 0, rw, h);
        const lit = Math.max(0, 1 - Math.abs(i / (n - 1) - glint) * 3.6);
        const g = ctx.createLinearGradient(x, 0, x + rw, 0);
        g.addColorStop(0, `rgba(255,255,255,${(r * (0.26 + lit * 0.3)).toFixed(3)})`);
        g.addColorStop(0.16, `rgba(255,255,255,${(r * (0.08 + lit * 0.12)).toFixed(3)})`);
        g.addColorStop(0.52, "rgba(255,255,255,0)");
        g.addColorStop(1, `rgba(0,0,0,${(r * 0.36).toFixed(3)})`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, rw, h);
      }
      ctx.globalAlpha = 1;
      if (p < 1) frame = requestAnimationFrame(step);
      else finish();
    };
    // Paint the first frame now, before the browser paints, so the hand-over from the wait never shows an empty frame.
    step(start);
    return () => cancelAnimationFrame(frame);
  }, [revealing, reduced, finish, n]);

  const waiting = phase === "waiting";
  return (
    <figure ref={figure} className={frameClass(className)} aria-busy={waiting}>
      {waiting && <canvas ref={glass} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />}
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={(el) => {
            image.current = el;
            imageRef(el);
          }}
          key={src}
          src={src}
          alt={alt}
          crossOrigin={crossOrigin}
          onLoad={onLoad}
          onError={onError}
          draggable={false}
          className="absolute inset-0 size-full object-cover"
          style={{ opacity: phase === "shown" ? 1 : 0 }}
        />
      )}
      {revealing && <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />}
      {waiting && <ProgressTag progress={progress} label={labels?.generating ?? "Generating"} />}
      {phase === "error" && <ErrorFace labels={labels} onRetry={onRetry} />}
      <Announce phase={phase} labels={labels} />
    </figure>
  );
}
