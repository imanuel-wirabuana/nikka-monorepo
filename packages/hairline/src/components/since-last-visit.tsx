// Hairline UI · since-last-visit · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, Undo2 } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { useVisitPin, type VisitDataPoint } from "./use-visit-pin";
import { INTERACTION_FOCUS, INTERACTION_PRESS, interactionIcon, useInteractionReducedMotion } from "./ui-interaction-motion";

export type { VisitDataPoint } from "./use-visit-pin";

/* ─────────────────────────────────────────────────────────
 * SINCE LAST VISIT: spring-anchored metric catch-up chart
 *
 *   hierarchy  one calm open card (zero double-box split) with
 *              rolling delta since last visit, pinned Mark seen /
 *              Undo control, draggable SVG hairline trend chart
 *              and borderless source attribution rows
 *   signature  drag the "You were here" vertical hairline pin
 *              across any historical day via createSpring — or
 *              hit Mark caught up to glide the pin straight to
 *              Today while folding the source list cleanly shut
 *   palette    muted hairline before anchor, vivid --primary
 *              curve since anchor, monochrome ink for gains and
 *              destructive red strictly for negative movers
 * ───────────────────────────────────────────────────────── */

export interface VisitSourceDelta {
  id: string;
  name: string;
  detail?: string;
  /** Change contributed during the default away window (positive or negative). */
  delta: number;
}

export interface SinceLastVisitProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Metric title (e.g. "Net revenue"). */
  metric: string;
  /** Optional subtitle or workspace label. */
  context?: string;
  points: readonly VisitDataPoint[];
  /** Index of the user's last visit in `points`. */
  lastVisitIndex: number;
  /** Optional unit prefix (e.g. "$"). */
  prefix?: string;
  /** Optional unit suffix (e.g. " users"). */
  suffix?: string;
  /** Decimal digits for NumberRoll (default 2 for currency, 0 for counts). */
  decimals?: number;
  /** Breakdown of sources that moved since the last visit. */
  sources?: readonly VisitSourceDelta[];
  onCaughtUpChange?: (caughtUp: boolean) => void;
}

const FMT_0: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };
const FMT_2: Intl.NumberFormatOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

export function SinceLastVisit({
  metric,
  context,
  points,
  lastVisitIndex,
  prefix = "",
  suffix = "",
  decimals = 2,
  sources = [],
  onCaughtUpChange,
  className = "",
  ...rest
}: SinceLastVisitProps) {
  const reduced = useInteractionReducedMotion();
  const lastIdx = Math.max(0, points.length - 1);
  const safeInitial = Math.max(0, Math.min(lastIdx, lastVisitIndex));

  const [anchorIdx, setAnchorIdx] = React.useState(safeInitial);
  const [savedBeforeCatchUp, setSavedBeforeCatchUp] = React.useState(safeInitial);

  const isCaughtUp = anchorIdx >= lastIdx;

  const handleIndexChange = React.useCallback(
    (next: number) => {
      setAnchorIdx(next);
      if (next < lastIdx) setSavedBeforeCatchUp(next);
      onCaughtUpChange?.(next >= lastIdx);
    },
    [lastIdx, onCaughtUpChange],
  );

  const { trackRef, pinRef, surfaceProps, dragging } = useVisitPin({
    count: points.length,
    index: anchorIdx,
    onIndexChange: handleIndexChange,
  });

  const anchorPoint = points[anchorIdx] ?? points[0];
  const latestPoint = points[lastIdx] ?? points[0];
  const initialAnchorPoint = points[safeInitial] ?? points[0];

  const rawDelta = latestPoint && anchorPoint ? latestPoint.value - anchorPoint.value : 0;
  const baseWindowDelta = latestPoint && initialAnchorPoint ? latestPoint.value - initialAnchorPoint.value : 1;
  const scaleFactor =
    isCaughtUp
      ? 0
      : Math.abs(baseWindowDelta) > 0.0001
        ? rawDelta / baseWindowDelta
        : 1;

  const scaledSources = React.useMemo(
    () =>
      sources.map((s) => ({
        ...s,
        currentDelta: s.delta * scaleFactor,
      })),
    [sources, scaleFactor],
  );

  const maxAbsSource = React.useMemo(
    () => Math.max(1, ...scaledSources.map((s) => Math.abs(s.currentDelta))),
    [scaledSources],
  );

  // SVG chart geometry (viewBox 0 0 400 112)
  const chart = React.useMemo(() => {
    const W = 400;
    const H = 112;
    const padY = 14;
    if (points.length === 0) {
      return { coords: [] as { x: number; y: number }[], beforePath: "", afterPath: "", afterArea: "", lastCoord: { x: W, y: H / 2 } };
    }
    const vals = points.map((p) => p.value);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = Math.max(0.0001, maxV - minV);

    const coords = points.map((p, i) => ({
      x: points.length > 1 ? (i / (points.length - 1)) * W : W,
      y: H - padY - ((p.value - minV) / span) * (H - padY * 2),
    }));

    const buildLine = (slice: { x: number; y: number }[]) =>
      slice.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");

    const beforeSlice = coords.slice(0, anchorIdx + 1);
    const afterSlice = coords.slice(anchorIdx);

    const beforePath = beforeSlice.length >= 2 ? buildLine(beforeSlice) : "";
    const afterPath = afterSlice.length >= 2 ? buildLine(afterSlice) : "";
    const afterArea =
      afterSlice.length >= 2
        ? `${afterPath} L${afterSlice[afterSlice.length - 1].x.toFixed(1)},${H} L${afterSlice[0].x.toFixed(1)},${H} Z`
        : "";

    return {
      coords,
      beforePath,
      afterPath,
      afterArea,
      lastCoord: coords[coords.length - 1],
    };
  }, [points, anchorIdx]);

  const numFmt = decimals > 0 ? FMT_2 : FMT_0;
  const isNegative = rawDelta < -0.001;
  const daysSpan = Math.max(0, lastIdx - anchorIdx);

  function toggleCaughtUp() {
    if (isCaughtUp) {
      const restore = savedBeforeCatchUp < lastIdx ? savedBeforeCatchUp : safeInitial;
      handleIndexChange(restore);
    } else {
      setSavedBeforeCatchUp(anchorIdx);
      handleIndexChange(lastIdx);
    }
  }

  return (
    <div className={`w-full max-w-[600px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,600px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open hero header — Mark caught up stays pinned still at top right */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/85">{metric}</span>
                {context ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{context}</span>
                  </>
                ) : null}
                {latestPoint ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {prefix}
                      {latestPoint.value.toLocaleString("en-US", numFmt)}
                      {suffix} total
                    </span>
                  </>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <div
                  className={`flex items-baseline text-[28px] font-medium leading-none tracking-[-0.03em] ${
                    isCaughtUp ? "text-muted-foreground" : isNegative ? "text-destructive" : "text-foreground"
                  }`}
                >
                  {!isCaughtUp ? (
                    <span aria-hidden="true" className="mr-0.5 text-[22px] font-normal">
                      {isNegative ? "−" : "+"}
                    </span>
                  ) : null}
                  {prefix ? <span className="text-[19px] font-normal text-muted-foreground">{prefix}</span> : null}
                  <NumberRoll value={Math.abs(rawDelta)} duration={320} format={numFmt} />
                  {suffix ? <span className="ml-1 text-sm font-normal text-muted-foreground">{suffix}</span> : null}
                </div>

                <span className="text-xs text-muted-foreground">
                  <TextMorph>
                    {isCaughtUp
                      ? "Caught up · today"
                      : `since ${anchorPoint?.label ?? "last visit"}`}
                  </TextMorph>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleCaughtUp}
              className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                isCaughtUp
                  ? "bg-muted text-foreground hover:bg-accent"
                  : "bg-muted text-foreground hover:bg-accent"
              } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <span className="relative flex size-3.5 items-center justify-center">
                <Check aria-hidden="true" className="absolute size-3.5" style={interactionIcon(!isCaughtUp, reduced)} />
                <Undo2 aria-hidden="true" className="absolute size-3" style={interactionIcon(isCaughtUp, reduced)} />
              </span>
              <TextMorph>{isCaughtUp ? "Undo" : "Mark caught up"}</TextMorph>
            </button>
          </div>

          {/* Interactive SVG trend line with spring-draggable "You were here" pin */}
          <div className="mt-5">
            <div className="overflow-x-clip px-[6px]">
              <div
                ref={trackRef}
                role="slider"
                tabIndex={0}
                aria-label="Adjust last-visited anchor date"
                aria-valuemin={0}
                aria-valuemax={lastIdx}
                aria-valuenow={anchorIdx}
                aria-valuetext={`${anchorPoint?.label ?? ""}, ${isNegative ? "-" : "+"}${prefix}${Math.abs(rawDelta).toFixed(decimals)}${suffix}`}
                {...surfaceProps}
                className={`relative h-[120px] w-full select-none touch-pan-y cursor-ew-resize rounded-[10px] ${INTERACTION_FOCUS}`}
              >
                <svg
                  viewBox="0 0 400 112"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none block size-full overflow-visible"
                >
                  <defs>
                    <linearGradient id="slv-since-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Soft fill strictly after the anchor */}
                  {chart.afterArea ? <path d={chart.afterArea} fill="url(#slv-since-fill)" /> : null}

                  {/* Historical curve before the anchor */}
                  {chart.beforePath ? (
                    <path
                      d={chart.beforePath}
                      fill="none"
                      stroke="var(--muted-foreground)"
                      strokeOpacity="0.35"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null}

                  {/* Active curve since last visit */}
                  {chart.afterPath ? (
                    <path
                      d={chart.afterPath}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null}
                </svg>

                {/* Crisp dot at Today */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 size-2 translate-x-1/2 -translate-y-1/2 rounded-full bg-primary"
                  style={{ top: `${(chart.lastCoord.y / 112) * 100}%` }}
                />

                {/* Spring-driven "You were here" vertical hairline pin */}
                <div
                  ref={pinRef}
                  data-pin=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 will-change-transform"
                >
                  <div className="absolute top-1 bottom-1 left-0 flex -translate-x-1/2 flex-col items-center">
                    <span
                      className={`size-2.5 rounded-full border-[1.5px] bg-card transition-transform duration-150 ${
                        dragging ? "scale-125 border-primary" : "border-foreground"
                      }`}
                    />
                    <span
                      className={`w-px flex-1 ${
                        dragging ? "bg-primary" : "bg-foreground/65"
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Axis + active anchor caption */}
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums text-muted-foreground/80">
              <span>{points[0]?.label}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/65 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                <TextMorph>
                  {isCaughtUp
                    ? `Seen · ${latestPoint?.label ?? "Today"}`
                    : `You were here · ${anchorPoint?.label ?? ""}`}
                </TextMorph>
              </span>
              <span>{latestPoint?.label}</span>
            </div>
          </div>

          {/* Borderless source attribution list (folds smoothly shut when caught up) */}
          {scaledSources.length > 0 ? (
            <div
              className="grid transition-[grid-template-rows,opacity,margin] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
              style={{
                gridTemplateRows: isCaughtUp ? "0fr" : "1fr",
                opacity: isCaughtUp ? 0 : 1,
                marginTop: isCaughtUp ? 0 : 20,
              }}
            >
              <div className={`min-h-0 min-w-0 overflow-clip ${isCaughtUp ? "pointer-events-none" : ""}`}>
                <div className="mb-2 flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground">Change by source</span>
                  <span className="tabular-nums text-muted-foreground">
                    {daysSpan} {daysSpan === 1 ? "day" : "days"}
                  </span>
                </div>

                <div className="space-y-1" role="list" aria-label="Change by source since last visit">
                  {scaledSources.map((src) => {
                    const neg = src.currentDelta < -0.001;
                    const barPct = Math.max(6, Math.round((Math.abs(src.currentDelta) / maxAbsSource) * 100));
                    return (
                      <div
                        key={src.id}
                        role="listitem"
                        className="flex items-center justify-between gap-3 rounded-[11px] px-2.5 py-2 transition-colors hover:bg-muted/35"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-medium text-foreground">{src.name}</div>
                          {src.detail ? (
                            <div className="truncate text-[11.5px] text-muted-foreground">{src.detail}</div>
                          ) : null}
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <div className="hidden h-[4px] w-16 overflow-hidden rounded-full bg-muted @[24rem]:block" aria-hidden="true">
                            <div
                              className={`h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                                neg ? "bg-destructive" : "bg-foreground"
                              }`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>

                          <span
                            className={`w-20 text-right font-mono text-xs tabular-nums ${
                              neg ? "font-medium text-destructive" : "text-foreground"
                            }`}
                          >
                            {neg ? "−" : "+"}
                            {prefix}
                            {Math.abs(src.currentDelta).toLocaleString("en-US", numFmt)}
                            {suffix}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
