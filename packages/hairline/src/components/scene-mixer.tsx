// Hairline UI · scene-mixer · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { LightSurface, clamp, resolvePalette, useLightReducedMotion, type LightPalette, type LightPaletteName, type LightSurfaceHandle } from "./light-surface";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { INTERACTION_FOCUS, INTERACTION_PRESS } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * SCENE MIXER: a few levels and the scenes that set them
 *
 *   levels   each channel is a fine track with a thumb you
 *            drag, or step with the arrow keys
 *   scene    the pill names the next scene; press it and a
 *            soft veil of light drifts across the card, the
 *            scene changes under it, and every level glides to
 *            its new place while the figures roll there
 *   lit      a scene with a palette colours the tracks and
 *            keeps the card's rim lit while it's set
 *
 * Reduced motion: no veil; levels move in place.
 * ───────────────────────────────────────────────────────── */

export interface MixerChannel {
  id: string;
  label: string;
  value: number;
}

export interface MixerScene {
  name: string;
  /** Levels by channel id. */
  values: Record<string, number>;
  /** Colours the tracks and lights the rim while this scene is set. */
  palette?: LightPaletteName | LightPalette;
}

export interface SceneMixerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  channels: MixerChannel[];
  /** A level moved by hand. */
  onChannelChange: (id: string, value: number) => void;
  scenes?: MixerScene[];
  /** The scene that's set, by name; leave it out once the levels no longer match one. */
  scene?: string;
  /** Called under the veil with the scene to set: set the scene and its levels here. */
  onSceneChange?: (name: string) => void;
  max?: number;
  unit?: string;
}

function Level({
  channel,
  max,
  unit,
  fill,
  glide,
  onChange,
}: {
  channel: MixerChannel;
  max: number;
  unit: string;
  fill: string;
  glide: boolean;
  onChange: (value: number) => void;
}) {
  const track = React.useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const k = clamp(channel.value / max, 0, 1);
  const move = glide && !dragging ? "transform 640ms cubic-bezier(0.16,1,0.3,1)" : "none";
  const fromPointer = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (r) onChange(clamp(Math.round(((clientX - r.left) / r.width) * max), 0, max));
  };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 @[24rem]:grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)_3rem]">
      <span className="truncate text-[13px] text-muted-foreground">{channel.label}</span>
      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label={channel.label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={channel.value}
        aria-valuetext={`${channel.value}${unit}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          fromPointer(e.clientX);
        }}
        onPointerMove={(e) => dragging && fromPointer(e.clientX)}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onKeyDown={(e) => {
          const by = e.shiftKey ? 10 : 1;
          const keys: Record<string, number> = { ArrowRight: by, ArrowUp: by, ArrowLeft: -by, ArrowDown: -by, PageUp: 10, PageDown: -10 };
          if (e.key in keys) onChange(clamp(channel.value + keys[e.key], 0, max));
          else if (e.key === "Home") onChange(0);
          else if (e.key === "End") onChange(max);
          else return;
          e.preventDefault();
        }}
        className={`relative order-3 col-span-2 flex h-6 cursor-pointer touch-none select-none items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50 @[24rem]:order-2 @[24rem]:col-span-1 ${dragging ? "cursor-grabbing" : ""}`}
      >
        <span className="relative h-[3px] w-full overflow-clip rounded-full bg-[color-mix(in_oklab,var(--foreground)_13%,transparent)]">
          <span className="absolute inset-0 origin-left rounded-full" style={{ background: fill, transform: `scaleX(${k})`, transition: move, willChange: "transform" }} />
        </span>
        <span aria-hidden className="pointer-events-none absolute inset-0" style={{ transform: `translateX(${k * 100}%)`, transition: move }}>
          <span
            className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground shadow-[0_0_0_2px_var(--card)] transition-[scale] duration-150 ${dragging ? "scale-[1.18]" : ""}`}
          />
        </span>
      </div>
      <span className="order-2 text-right text-[12.5px] font-medium tabular-nums text-foreground @[24rem]:order-3">
        {dragging ? (
          <span>
            {channel.value}
            {unit}
          </span>
        ) : (
          <NumberRoll value={channel.value} suffix={unit} duration={720} />
        )}
      </span>
    </div>
  );
}

export function SceneMixer({
  title,
  subtitle,
  icon,
  channels,
  onChannelChange,
  scenes = [],
  scene,
  onSceneChange,
  max = 100,
  unit = "%",
  className = "",
  ...props
}: SceneMixerProps) {
  const surface = React.useRef<LightSurfaceHandle>(null);
  const reduced = useLightReducedMotion();
  const current = scenes.find((s) => s.name === scene);
  const index = current ? scenes.indexOf(current) : -1;
  const next = scenes.length ? scenes[(index + 1) % scenes.length] : undefined;
  const pal = current?.palette ? resolvePalette(current.palette) : null;
  const fill = pal ? `linear-gradient(90deg, ${pal.ink}, color-mix(in oklab, ${pal.ink} 45%, white))` : "var(--foreground)";
  const busy = React.useRef(false);

  const apply = () => {
    if (!next || !onSceneChange || busy.current) return;
    const s = surface.current;
    if (!s || reduced) return onSceneChange(next.name);
    busy.current = true;
    s.wave({
      direction: "diagonal",
      palette: next.palette ?? "dusk",
      onMidpoint: () => onSceneChange(next.name),
      onComplete: () => {
        busy.current = false;
      },
    });
  };

  return (
    <LightSurface ref={surface} palette={current?.palette ?? "dusk"} direction="diagonal" lit={!!pal} className={`rounded-[30px] ${className}`} {...props}>
      <div className="@container px-6 pb-6 pt-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {icon && <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-foreground">{icon}</span>}
            <div className="min-w-0">
              <div className="truncate text-[14px] font-medium text-foreground">{title}</div>
              {subtitle && <div className="truncate text-[12.5px] text-muted-foreground">{subtitle}</div>}
            </div>
          </div>
          {next && onSceneChange && (
            <button
              type="button"
              onClick={apply}
              aria-label={`Set scene: ${next.name}`}
              className={`h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full bg-muted px-4 text-[12.5px] font-medium text-foreground hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <TextMorph>{next.name}</TextMorph>
            </button>
          )}
        </div>
        <div className="mt-5 text-[20px] font-medium tracking-[-0.02em] text-foreground">{scene ?? "Custom"}</div>
        <div className="mt-3 space-y-2 @[24rem]:space-y-1.5">
          {channels.map((c) => (
            <Level key={c.id} channel={c} max={max} unit={unit} fill={fill} glide={!reduced} onChange={(v) => onChannelChange(c.id, v)} />
          ))}
        </div>
      </div>
    </LightSurface>
  );
}
