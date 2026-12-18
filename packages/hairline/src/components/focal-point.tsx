// Hairline UI · focal-point · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Focus, RotateCcw } from "lucide-react";
import { focalCrop, type FocusFrame } from "./focal-point-layout";
import { useFocalPoint, type FocusControls } from "./use-focal-point";
import { INTERACTION_FOCUS } from "./ui-interaction-motion";

export { focalCrop } from "./focal-point-layout";
export type { FocusFrame, FocusPoint } from "./focal-point-layout";

export interface FocalPointProps extends FocusControls {
  src: string;
  alt: string;
  frames?: readonly FocusFrame[];
  className?: string;
}

const defaults: FocusFrame[] = [
  { id: "banner", label: "Banner", aspect: 2.4 },
  { id: "square", label: "Square", aspect: 1 },
  { id: "story", label: "Story", aspect: 9 / 16 },
];

// Contrast on photos must stay constant when the surrounding theme changes.
const light = "oklch(from var(--foreground) 1 0 0)";
const dark = "oklch(from var(--foreground) 0 0 0 / .55)";

function Sight({ held }: { held: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 44 44" fill="none" className="size-11">
      {[dark, light].map((ink, i) => (
        <g key={ink} stroke={ink} strokeWidth={i ? 2 : 4} strokeLinecap="round">
          <circle cx="22" cy="22" r="11" />
          <path d="M22 4v4m0 28v4M4 22h4m28 0h4" className={`origin-center transition-transform duration-200 motion-reduce:transition-none ${held ? "scale-115" : ""}`} />
          <circle cx="22" cy="22" r="1" fill={ink} />
        </g>
      ))}
    </svg>
  );
}

export function FocalPoint(props: FocalPointProps) {
  return <Picker key={props.src} {...props} />;
}

function Picker({ src, alt, frames = defaults, className = "", ...controls }: FocalPointProps) {
  const [aspect, setAspect] = React.useState(0);
  // A cached image can finish loading (or fail) before hydration attaches its listeners.
  const measure = React.useCallback((image: HTMLImageElement | null) => {
    if (image?.complete) setAspect(image.naturalHeight ? image.naturalWidth / image.naturalHeight : -1);
  }, []);
  const [pinned, setPinned] = React.useState<string>();
  const [hover, setHover] = React.useState<string>();
  const valid = React.useMemo(() => frames.filter(f => Number.isFinite(f.aspect) && f.aspect > 0), [frames]);
  const ready = aspect > 0;
  const { root, point, surface, held, reset } = useFocalPoint(controls, ready ? aspect : 0, valid);
  const help = React.useId();
  const active = hover ?? pinned;
  const columns = valid.map(f => `${f.aspect}fr`).join(" ");

  return (
    <div ref={root} className={`w-full max-w-[448px] rounded-[20px] border border-border bg-card text-card-foreground ${className}`}
      onKeyDown={event => { if (event.key === "Escape") { setPinned(undefined); setHover(undefined); } }}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,448px)]"><div /></div>
      <div className="@container w-full">
        <div className="flex items-center gap-2 py-2 pl-3 pr-2 @[22rem]:pl-4">
          <Focus aria-hidden className="size-4 shrink-0" />
          <span className="text-[13px] font-medium">Focal point</span>
          <span aria-hidden data-coordinates="" className="ml-auto text-[11px] tabular-nums text-muted-foreground" />
          <button type="button" aria-label="Reset to centre" title="Reset to centre" onClick={reset} disabled={!ready}
            className={`${INTERACTION_FOCUS} grid size-8 cursor-pointer place-items-center rounded-full transition-colors hover:bg-muted disabled:cursor-default`}>
            <RotateCcw aria-hidden className="size-3.5" />
          </button>
        </div>
        <div className="mx-2 overflow-hidden rounded-[13px] bg-muted">
          <div {...(ready ? surface : {})}
            className={`relative mx-auto select-none overflow-hidden ${ready ? "touch-pan-y cursor-crosshair" : "aspect-[3/2]"}`}
            style={ready ? { width: `min(100%, ${aspect * 300}px)`, aspectRatio: aspect } : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={measure} src={src} alt={alt} draggable={false} onLoad={e => measure(e.currentTarget)}
              onError={() => setAspect(-1)} className={`pointer-events-none block size-full ${ready ? "" : "opacity-0"}`} />
            {aspect < 0 && <span role="alert" className="absolute inset-0 grid place-items-center text-xs">Image unavailable</span>}
            {aspect === 0 && <span role="status" className="sr-only">Loading image</span>}
            {ready && <>
              {valid.map(f => {
                const crop = focalCrop(point, aspect, f.aspect);
                return (
                  <div key={f.id} data-outline="" aria-hidden className={`pointer-events-none absolute left-0 top-0 border-2 transition-opacity duration-200 motion-reduce:transition-none ${active === f.id ? "opacity-100" : "opacity-0"}`}
                    style={{ width: `${crop.width * 100}%`, height: `${crop.height * 100}%`, borderColor: light, outline: `max(100cqw, 300px) solid ${dark}` }} />
                );
              })}
              <div data-pin="" className="pointer-events-none absolute inset-0">
                <div data-handle="" tabIndex={0} role="group" aria-label={`Focal point, ${Math.round(point.x * 100)}% across, ${Math.round(point.y * 100)}% down`}
                  aria-describedby={help} className="pointer-events-auto absolute left-0 top-0 size-11 -translate-1/2 touch-none cursor-grab rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing">
                  <Sight held={held} />
                </div>
              </div>
            </>}
          </div>
        </div>
        <p id={help} className="sr-only">Tap the image, drag the target or use arrow keys. Hold Shift for larger steps. Home resets the point. Select a preview to see its frame.</p>
        {ready && valid.length > 0 && (
          <div className="grid gap-1.5 p-2 @[22rem]:gap-2" style={{ gridTemplateColumns: columns }}>
            {valid.map(f => {
              const crop = focalCrop(point, aspect, f.aspect);
              return (
                <button type="button" key={f.id} aria-label={`Show ${f.label} crop`} aria-pressed={pinned === f.id}
                  onPointerEnter={event => { if (event.pointerType === "mouse") setHover(f.id); }}
                  onPointerLeave={() => setHover(undefined)}
                  onClick={() => { setPinned(pinned === f.id ? undefined : f.id); setHover(undefined); }}
                  className={`${INTERACTION_FOCUS} flex min-w-0 cursor-pointer flex-col rounded-[10px] text-muted-foreground transition-colors hover:bg-muted aria-pressed:bg-muted aria-pressed:text-foreground`}>
                  <span className="relative block w-full overflow-hidden rounded-[10px] bg-muted" style={{ aspectRatio: f.aspect }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img data-preview="" src={src} alt="" draggable={false} className="pointer-events-none absolute left-0 top-0 max-w-none select-none"
                      style={{ width: `${100 / crop.width}%`, height: `${100 / crop.height}%` }} />
                  </span>
                  <span className="block w-full truncate py-1.5 text-center text-[10px] @[22rem]:text-xs">{f.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
