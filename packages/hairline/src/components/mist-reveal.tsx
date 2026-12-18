// Hairline UI · mist-reveal · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

/* ─────────────────────────────────────────────────────────
 * MIST REVEAL: the calm wait for a generated image
 *
 * While your generation runs, a slow band of the theme's chart
 * colours drifts through a quiet well. When the image is ready
 * and has really loaded, the mist moves off towards a corner
 * and the picture sharpens out of a soft blur in the same move.
 * It follows your status, never a timer.
 * ───────────────────────────────────────────────────────── */

import * as React from "react";
import { hash2 } from "./image-grains";
import { Announce, ErrorFace, ProgressTag, frameClass, useArrival, useNextFrame, useReducedMotion, type RevealProps } from "./image-arrival";

export type { GenerationStatus, RevealLabels } from "./image-arrival";
export type MistRevealProps = RevealProps;

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const REVEAL = 1100;

/* The wait is fog: one small cloud texture, drawn once per page and tiled, masks three layers (two in the
 * theme's cool chart colours, one in the page's own light). They drift past each other on the compositor at
 * different speeds, so wisps thicken and thin where they cross. Nothing is drawn per frame. */
const FOG = 128;
let fogMask = "";
function drawFog() {
  const c = document.createElement("canvas");
  c.width = c.height = FOG;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(FOG, FOG);
  // Value noise that wraps at its period, summed over octaves: tiles with no seam.
  const wrap = (v: number, p: number) => ((v % p) + p) % p;
  const smooth = (v: number) => v * v * (3 - 2 * v);
  const noise = (x: number, y: number, p: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = smooth(x - xi);
    const v = smooth(y - yi);
    const at = (i: number, j: number) => hash2(wrap(i, p), wrap(j, p) + p * 13);
    const top = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * u;
    const bottom = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * u;
    return top + (bottom - top) * v;
  };
  const field = new Float32Array(FOG * FOG);
  for (let y = 0; y < FOG; y++)
    for (let x = 0; x < FOG; x++) {
      let sum = 0;
      let amp = 1;
      let total = 0;
      for (let o = 0; o < 4; o++) {
        const p = 3 << o;
        sum += noise((x / FOG) * p, (y / FOG) * p, p) * amp;
        total += amp;
        amp *= 0.5;
      }
      field[y * FOG + x] = sum / total;
    }
  // Soften the lattice of the noise with a box blur that wraps around, so the tile still has no seam.
  const tmp = new Float32Array(FOG * FOG);
  const R = 4;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < FOG; y++)
      for (let x = 0; x < FOG; x++) {
        let acc = 0;
        for (let d = -R; d <= R; d++) acc += field[y * FOG + wrap(x + d, FOG)];
        tmp[y * FOG + x] = acc / (2 * R + 1);
      }
    for (let y = 0; y < FOG; y++)
      for (let x = 0; x < FOG; x++) {
        let acc = 0;
        for (let d = -R; d <= R; d++) acc += tmp[wrap(y + d, FOG) * FOG + x];
        field[y * FOG + x] = acc / (2 * R + 1);
      }
  }
  for (let i = 0; i < FOG * FOG; i++) {
    const a = Math.min(1, Math.max(0, (field[i] - 0.38) / 0.3));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255;
    img.data[i * 4 + 3] = Math.round(a * a * (3 - 2 * a) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL("image/png");
}
const noSubscribe = () => () => {};
const readFog = () => fogMask || (fogMask = drawFog());
const useFog = () => React.useSyncExternalStore(noSubscribe, readFog, () => "");

const FOG_LAYERS = [
  { fill: "linear-gradient(125deg, var(--chart-1), var(--chart-4))", size: "62%", at: "0% 0%", opacity: 0.8, drift: "ui-mist-drift 11s ease-in-out infinite alternate" },
  { fill: "linear-gradient(300deg, var(--chart-3), var(--chart-1) 70%)", size: "88%", at: "40% 70%", opacity: 0.5, drift: "ui-mist-drift 15s ease-in-out -6s infinite alternate-reverse" },
  { fill: "var(--background)", size: "46%", at: "70% 20%", opacity: 0.6, drift: "ui-mist-drift 9s ease-in-out -3s infinite alternate" },
];

export function MistReveal({ src, status, progress, alt, crossOrigin, onReady, onRetry, labels, className }: MistRevealProps) {
  const reduced = useReducedMotion();
  const { phase, onLoad, onError, imageRef, finish } = useArrival(src, status, onReady);
  const revealing = phase === "revealing";
  const go = useNextFrame(revealing && !reduced);
  const fog = useFog();

  React.useEffect(() => {
    if (!revealing) return;
    const id = window.setTimeout(finish, reduced ? 0 : REVEAL);
    return () => window.clearTimeout(id);
  }, [revealing, reduced, finish]);

  const showing = phase === "shown" || (revealing && (go || reduced));
  const misty = phase === "waiting" || (revealing && !go && !reduced);

  return (
    <figure className={frameClass(className)} aria-busy={phase === "waiting"}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imageRef}
          key={src}
          src={src}
          alt={alt}
          crossOrigin={crossOrigin}
          onLoad={onLoad}
          onError={onError}
          draggable={false}
          className="absolute inset-0 size-full object-cover"
          style={{
            opacity: showing ? 1 : 0,
            filter: showing ? "blur(0px)" : "blur(14px)",
            transform: showing ? "scale(1)" : "scale(1.06)",
            transition: revealing && !reduced ? `opacity 600ms ease-out, filter ${REVEAL}ms ${EASE}, transform ${REVEAL + 100}ms ${EASE}` : "none",
          }}
        />
      )}
      {(phase === "waiting" || revealing) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[30%]"
          style={{
            opacity: misty ? 1 : 0,
            transform: misty ? "translate3d(0,0,0) scale(1)" : "translate3d(32%,28%,0) scale(1.2)",
            transition: revealing ? `opacity ${REVEAL - 200}ms ease-out, transform ${REVEAL}ms ${EASE}` : "none",
          }}
        >
          {fog &&
            FOG_LAYERS.map((layer, i) => (
              <div
                key={i}
                className="absolute inset-0"
                style={{
                  background: layer.fill,
                  opacity: layer.opacity,
                  maskImage: `url(${fog})`,
                  WebkitMaskImage: `url(${fog})`,
                  maskSize: `${layer.size} ${layer.size}`,
                  WebkitMaskSize: `${layer.size} ${layer.size}`,
                  maskPosition: layer.at,
                  WebkitMaskPosition: layer.at,
                  animation: reduced ? "none" : layer.drift,
                }}
              />
            ))}
        </div>
      )}
      {phase === "waiting" && <ProgressTag progress={progress} label={labels?.generating ?? "Generating"} />}
      {phase === "error" && <ErrorFace labels={labels} onRetry={onRetry} />}
      <Announce phase={phase} labels={labels} />
    </figure>
  );
}
