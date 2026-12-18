// Hairline UI · histogram-range · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  countMatchingBuckets,
  useHistogramRange,
  type HistogramBucket,
} from "./use-histogram-range";
import { INTERACTION_FOCUS, INTERACTION_PRESS } from "./ui-interaction-motion";

export { countMatchingBuckets } from "./use-histogram-range";
export type { ActiveThumb, HistogramBucket } from "./use-histogram-range";

/* ─────────────────────────────────────────────────────────
 * HISTOGRAM RANGE: dual-thumb spring filter + window pan
 *
 *   hierarchy  one open card (zero nested inner frame) with big
 *              rolling range bounds, live matched count & share,
 *              razor-sharp vertical histogram bars, draggable
 *              range span pan and optional quick presets
 *   physics    two createSpring thumbs + GPU scaleX active span
 *              write straight to DOM transforms with zero React
 *              layout thrash; grab between thumbs to pan the
 *              entire window smoothly across the distribution
 *   palette    calm monochrome ink for in-range bars, muted grey
 *              for out-of-range bars, --primary only for hover
 *              bar highlight and the single Apply action
 * ───────────────────────────────────────────────────────── */

export interface HistogramPreset {
  label: string;
  range: readonly [number, number];
}

export interface HistogramRangeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  title: string;
  subtitle?: string;
  buckets: readonly HistogramBucket[];
  /** Controlled [low, high] selection. */
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onChange?: (next: [number, number]) => void;
  /** Step increment for keyboard and pointer snapping (default 5). */
  step?: number;
  /** Prefix printed before values (e.g. "$"). */
  prefix?: string;
  /** Suffix printed after values (e.g. " ms"). */
  suffix?: string;
  /** Singular/plural noun for matched items (default "items"). */
  itemLabel?: string;
  /** Optional quick preset ranges rendered above the footer. */
  presets?: readonly HistogramPreset[];
  /** Optional primary apply callback — renders "Show N <itemLabel>" CTA when supplied. */
  onApply?: (range: [number, number], matchedCount: number) => void | Promise<unknown>;
}

export function HistogramRange({
  title,
  subtitle,
  buckets,
  value: valueProp,
  defaultValue,
  onChange,
  step = 5,
  prefix = "",
  suffix = "",
  itemLabel = "items",
  presets,
  onApply,
  className = "",
  ...rest
}: HistogramRangeProps) {
  const domainMin = buckets.length > 0 ? buckets[0].min : 0;
  const domainMax = buckets.length > 0 ? buckets[buckets.length - 1].max : 100;
  const initialRange: [number, number] = defaultValue
    ? [defaultValue[0], defaultValue[1]]
    : [domainMin, domainMax];

  const [ownValue, setOwnValue] = React.useState<[number, number]>(initialRange);
  const currentValue: readonly [number, number] = valueProp ?? ownValue;

  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const [applying, setApplying] = React.useState(false);

  const commitChange = React.useCallback(
    (next: [number, number]) => {
      if (valueProp === undefined) setOwnValue(next);
      onChange?.(next);
    },
    [valueProp, onChange],
  );

  const {
    trackRef,
    lowThumbRef,
    highThumbRef,
    spanRef,
    activeThumb,
    startPointerDrag,
    handlePointerMove,
    endPointerDrag,
    handleThumbKeyDown,
  } = useHistogramRange({
    min: domainMin,
    max: domainMax,
    step,
    value: currentValue,
    onChange: commitChange,
  });

  const maxBucketCount = React.useMemo(
    () => Math.max(1, ...buckets.map((b) => b.count)),
    [buckets],
  );

  const { matched, total } = React.useMemo(
    () => countMatchingBuckets(buckets, currentValue[0], currentValue[1]),
    [buckets, currentValue],
  );

  const isNarrowed = currentValue[0] > domainMin || currentValue[1] < domainMax;
  const sharePct = total > 0 ? Math.round((matched / total) * 100) : 0;
  const hoveredBucket = hoveredIdx !== null ? buckets[hoveredIdx] ?? null : null;
  const midTick = Math.round((domainMin + domainMax) / 2);

  async function handleApply() {
    if (!onApply) return;
    setApplying(true);
    try {
      await onApply([currentValue[0], currentValue[1]], matched);
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className={`w-full max-w-[540px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,540px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[24rem]:p-6">
          {/* Open header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground">{title}</div>
              {subtitle ? <div className="mt-0.5 text-xs text-muted-foreground">{subtitle}</div> : null}
            </div>
            <div className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">
              <NumberRoll value={matched} duration={240} className="font-medium text-foreground" /> of {total}
              <span className="ml-1.5 text-[11px] text-muted-foreground/75">{sharePct}%</span>
            </div>
          </div>

          {/* Hero rolling range figure + hover bucket readout */}
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1 text-[26px] font-medium leading-none tracking-[-0.03em] text-foreground @[24rem]:text-[28px]">
              <span className="inline-flex items-baseline">
                {prefix ? <span className="text-[18px] font-normal text-muted-foreground">{prefix}</span> : null}
                <NumberRoll value={currentValue[0]} duration={220} />
                {suffix ? <span className="ml-0.5 text-[14px] font-normal text-muted-foreground">{suffix}</span> : null}
              </span>
              <span aria-hidden="true" className="mx-1 text-[18px] font-normal text-muted-foreground/65">–</span>
              <span className="inline-flex items-baseline">
                {prefix ? <span className="text-[18px] font-normal text-muted-foreground">{prefix}</span> : null}
                <NumberRoll value={currentValue[1]} duration={220} />
                {suffix ? <span className="ml-0.5 text-[14px] font-normal text-muted-foreground">{suffix}</span> : null}
              </span>
            </div>

            <div className="min-h-[18px] text-xs tabular-nums text-muted-foreground">
              {hoveredBucket ? (
                <span>
                  {prefix}
                  {hoveredBucket.min}–{prefix}
                  {hoveredBucket.max}
                  {suffix} · <span className="font-medium text-foreground">{hoveredBucket.count}</span>
                </span>
              ) : activeThumb === "pan" ? (
                <span>Panning window</span>
              ) : null}
            </div>
          </div>

          {/* Hairline distribution bars + dual-thumb spring rail */}
          <div className="mt-5">
            {/* Clickable & hoverable vertical bars */}
            <div
              onPointerLeave={() => setHoveredIdx(null)}
              onPointerDown={(e) => startPointerDrag(e)}
              onPointerMove={handlePointerMove}
              onPointerUp={endPointerDrag}
              onPointerCancel={endPointerDrag}
              onLostPointerCapture={endPointerDrag}
              className="flex h-24 w-full cursor-pointer items-end gap-[2px] px-[9px] select-none touch-pan-y"
            >
              {buckets.map((bucket, idx) => {
                const center = (bucket.min + bucket.max) / 2;
                const inRange = center >= currentValue[0] && center <= currentValue[1];
                const isHover = hoveredIdx === idx;
                const pct = bucket.count > 0 ? Math.max(6, Math.round((bucket.count / maxBucketCount) * 100)) : 2;
                return (
                  <div
                    key={`${bucket.min}-${bucket.max}`}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setHoveredIdx(idx);
                    }}
                    className="flex h-full min-w-0 flex-1 items-end"
                  >
                    <span
                      aria-hidden="true"
                      className={`block w-full rounded-t-[2px] transition-[background-color,opacity,transform] duration-180 ${
                        isHover
                          ? "bg-primary"
                          : inRange
                            ? "bg-foreground"
                            : "bg-muted-foreground/22"
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Dual-thumb spring rail with draggable window pan (9px inset keeps thumbs unclipped at 0% & 100%) */}
            <div className="relative mt-2 overflow-x-clip px-[9px]">
              <div
                ref={trackRef}
                onPointerDown={(e) => startPointerDrag(e)}
                onPointerMove={handlePointerMove}
                onPointerUp={endPointerDrag}
                onPointerCancel={endPointerDrag}
                onLostPointerCapture={endPointerDrag}
                className="relative flex h-7 w-full select-none items-center touch-pan-y cursor-pointer"
              >
                {/* Clipped rail + draggable active span */}
                <div className="pointer-events-none relative h-[3px] w-full overflow-x-clip rounded-full bg-muted">
                  <div
                    ref={spanRef}
                    aria-hidden="true"
                    className="pointer-events-auto absolute inset-y-0 left-0 w-full origin-left cursor-grab bg-foreground will-change-transform active:cursor-grabbing"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startPointerDrag(e, "pan");
                    }}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endPointerDrag}
                    onPointerCancel={endPointerDrag}
                    onLostPointerCapture={endPointerDrag}
                  />
                </div>

                {/* Lower thumb carrier */}
                <div ref={lowThumbRef} className="pointer-events-none absolute inset-0 will-change-transform">
                  <button
                    type="button"
                    role="slider"
                    aria-label={`Minimum ${title.toLowerCase()}`}
                    aria-valuemin={domainMin}
                    aria-valuemax={currentValue[1] - step}
                    aria-valuenow={currentValue[0]}
                    aria-valuetext={`${prefix}${currentValue[0]}${suffix}`}
                    onKeyDown={(e) => handleThumbKeyDown("low", e)}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startPointerDrag(e, "low");
                    }}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endPointerDrag}
                    onPointerCancel={endPointerDrag}
                    onLostPointerCapture={endPointerDrag}
                    className={`pointer-events-auto absolute top-1/2 left-0 size-4.5 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-[1.5px] border-foreground bg-card transition-transform duration-150 active:cursor-grabbing ${
                      activeThumb === "low" ? "scale-120 border-primary" : "hover:scale-110"
                    } ${INTERACTION_FOCUS}`}
                  />
                </div>

                {/* Upper thumb carrier */}
                <div ref={highThumbRef} className="pointer-events-none absolute inset-0 will-change-transform">
                  <button
                    type="button"
                    role="slider"
                    aria-label={`Maximum ${title.toLowerCase()}`}
                    aria-valuemin={currentValue[0] + step}
                    aria-valuemax={domainMax}
                    aria-valuenow={currentValue[1]}
                    aria-valuetext={`${prefix}${currentValue[1]}${suffix}`}
                    onKeyDown={(e) => handleThumbKeyDown("high", e)}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      startPointerDrag(e, "high");
                    }}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endPointerDrag}
                    onPointerCancel={endPointerDrag}
                    onLostPointerCapture={endPointerDrag}
                    className={`pointer-events-auto absolute top-1/2 left-0 size-4.5 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-[1.5px] border-foreground bg-card transition-transform duration-150 active:cursor-grabbing ${
                      activeThumb === "high" ? "scale-120 border-primary" : "hover:scale-110"
                    } ${INTERACTION_FOCUS}`}
                  />
                </div>
              </div>
            </div>

            {/* Domain axis ticks */}
            <div className="mt-1 flex items-center justify-between px-[9px] font-mono text-[10.5px] tabular-nums text-muted-foreground/75">
              <span>
                {prefix}
                {domainMin}
                {suffix}
              </span>
              <span>
                {prefix}
                {midTick}
                {suffix}
              </span>
              <span>
                {prefix}
                {domainMax}
                {suffix}+
              </span>
            </div>
          </div>

          {/* Quick presets */}
          {presets && presets.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick range presets">
              {presets.map((preset) => {
                const active = currentValue[0] === preset.range[0] && currentValue[1] === preset.range[1];
                return (
                  <button
                    key={preset.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => commitChange([preset.range[0], preset.range[1]])}
                    className={`h-7 cursor-pointer rounded-full px-2.5 text-xs transition-colors ${
                      active
                        ? "bg-accent font-medium text-foreground"
                        : "bg-muted/55 text-muted-foreground hover:bg-muted hover:text-foreground"
                    } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Clean footer strip */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={!isNarrowed}
              onClick={() => commitChange([domainMin, domainMax])}
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-muted/65 px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-default disabled:opacity-40 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              <span>Reset</span>
            </button>

            {onApply ? (
              <button
                type="button"
                disabled={applying}
                onClick={handleApply}
                className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <TextMorph>{applying ? "Applying" : "Show"}</TextMorph>
                {!applying ? (
                  <>
                    <NumberRoll value={matched} duration={240} />
                    <span>{itemLabel}</span>
                  </>
                ) : null}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
