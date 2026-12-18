// Hairline UI · box-plot · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  analyzeBoxPlot,
  type BoxPlotGroup,
  type BoxPlotViewMode,
} from "./box-plot-stats";
import { INTERACTION_FOCUS, useInteractionReducedMotion } from "./ui-interaction-motion";

export { analyzeBoxPlot, BOX_PLOT_COLORS } from "./box-plot-stats";
export type {
  BoxPlotAnalysis,
  BoxPlotGroup,
  BoxPlotViewMode,
  ComputedBoxGroup,
  PositionedSample,
} from "./box-plot-stats";

/* ─────────────────────────────────────────────────────────
 * BOX PLOT: spatial Summary <-> Overlay <-> Samples distribution
 *
 *   form       horizontal multi-lane statistical distribution
 *              canvas with compact analytical header, shared
 *              vertical hairline grid, and bottom quartile bar
 *   signature  switching Summary -> Overlay -> Samples bursts
 *              every raw observation out of its Tukey box onto
 *              deterministic beeswarm coordinates to reveal
 *              bimodal clusters and skew hidden by quartiles alone
 *   palette    --chart-1..5 per distribution lane with tonal box
 *              fills, bold median dividers and hollow outlier rings
 * ───────────────────────────────────────────────────────── */

export interface BoxPlotProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  title: string;
  subtitle?: string;
  groups: readonly BoxPlotGroup[];
  /** Unit suffix printed on axis ticks and quartile readouts (e.g. "ms", "k"). */
  unit?: string;
  /** Optional prefix (e.g. "$"). */
  prefix?: string;
  /** Optional vertical reference threshold line (e.g. SLA 200ms). */
  referenceValue?: number;
  referenceLabel?: string;
  mode?: BoxPlotViewMode;
  defaultMode?: BoxPlotViewMode;
  onModeChange?: (mode: BoxPlotViewMode) => void;
}

const DEC_0: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };
const MODES: readonly { id: BoxPlotViewMode; label: string }[] = [
  { id: "summary", label: "Summary" },
  { id: "overlay", label: "Overlay" },
  { id: "samples", label: "Samples" },
];

function fmtVal(v: number, prefix: string, unit: string): string {
  const num = Math.abs(v) >= 100 ? Math.round(v).toLocaleString("en-US") : Number(v.toFixed(1)).toString();
  return `${prefix}${num}${unit ? ` ${unit}` : ""}`;
}

export function BoxPlot({
  title,
  subtitle,
  groups,
  unit = "",
  prefix = "",
  referenceValue,
  referenceLabel,
  mode: modeProp,
  defaultMode = "summary",
  onModeChange,
  className = "",
  ...rest
}: BoxPlotProps) {
  const reduced = useInteractionReducedMotion();
  const [ownMode, setOwnMode] = React.useState<BoxPlotViewMode>(defaultMode);
  const mode = modeProp ?? ownMode;
  const [focusedId, setFocusedId] = React.useState<string | null>(null);

  const analysis = React.useMemo(
    () => analyzeBoxPlot(groups, referenceValue),
    [groups, referenceValue],
  );

  function setMode(next: BoxPlotViewMode) {
    if (next === mode) return;
    if (modeProp === undefined) setOwnMode(next);
    onModeChange?.(next);
  }

  const focusedGroup =
    (focusedId ? analysis.groups.find((g) => g.id === focusedId) : null) ?? analysis.groups[0] ?? null;

  const showPoints = mode === "overlay" || mode === "samples";
  const boxOpacity = mode === "summary" ? 1 : mode === "overlay" ? 0.42 : 0.12;

  return (
    <div className={`w-full max-w-[640px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,640px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[18px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-5">
          {/* Compact analytical header with pinned Summary / Overlay / Samples switch */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 text-[13.5px] font-medium text-foreground">
                <span>{title}</span>
                {subtitle ? (
                  <span className="text-xs font-normal text-muted-foreground">· {subtitle}</span>
                ) : null}
              </div>
              <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                <TextMorph>
                  {mode === "summary"
                    ? `Tukey quartiles across ${analysis.totalSamples} observations`
                    : mode === "overlay"
                      ? `Raw beeswarm overlaid on Q1–Q3 quartile bands`
                      : `Individual samples split open around each median`}
                </TextMorph>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Box plot representation"
              className="inline-flex shrink-0 items-center rounded-full bg-muted/65 p-0.5 text-[11px]"
            >
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(m.id)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors ${
                      active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                    } ${INTERACTION_FOCUS}`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-lane horizontal distribution canvas */}
          <div className="mt-5">
            <div className="relative">
              {/* Shared vertical gridlines + optional SLA reference line aligned to the plot track */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-2.5 left-2.5 @[28rem]:left-[126px]"
              >
                {analysis.axisTicks.map((_, idx) => {
                  const pct = (idx / Math.max(1, analysis.axisTicks.length - 1)) * 100;
                  return (
                    <span
                      key={idx}
                      style={{ left: `${pct}%` }}
                      className="absolute inset-y-0 w-px bg-border/55"
                    />
                  );
                })}
                {analysis.referencePct !== null ? (
                  <div
                    style={{ left: `${analysis.referencePct}%` }}
                    className="absolute inset-y-0 w-px border-l border-dashed border-amber-500/75 dark:border-amber-400/75"
                  >
                    {referenceLabel ? (
                      <span className="absolute -top-4 left-1 whitespace-nowrap font-mono text-[9.5px] font-medium text-amber-600 dark:text-amber-400">
                        {referenceLabel}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="space-y-1.5">
                {analysis.groups.map((group) => {
                  const isFocused = focusedGroup?.id === group.id;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      aria-pressed={isFocused}
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") setFocusedId(group.id);
                      }}
                      onClick={() => setFocusedId(group.id)}
                      className={`flex w-full cursor-pointer flex-col gap-1 rounded-[12px] px-2.5 py-2 text-left transition-colors @[28rem]:flex-row @[28rem]:items-center @[28rem]:gap-3 ${
                        isFocused ? "bg-muted/55" : "hover:bg-muted/30"
                      } ${INTERACTION_FOCUS}`}
                    >
                      {/* Group label rail */}
                      <div className="flex w-full items-baseline justify-between gap-2 @[28rem]:w-[104px] @[28rem]:shrink-0 @[28rem]:flex-col @[28rem]:gap-0.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: group.color }}
                            className="size-2 shrink-0 rounded-full"
                          />
                          <span className="truncate text-xs font-medium text-foreground">{group.label}</span>
                        </div>
                        <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                          med {fmtVal(group.median, prefix, unit)}
                        </span>
                      </div>

                      {/* Distribution lane */}
                      <div className="relative h-10 w-full shrink-0 overflow-x-clip @[28rem]:flex-1">
                        {/* Tukey Box + Whiskers layer */}
                        <div
                          aria-hidden="true"
                          style={{
                            opacity: boxOpacity,
                            transition: reduced ? "none" : "opacity 340ms ease",
                          }}
                          className="pointer-events-none absolute inset-0"
                        >
                          {/* Full whisker spine (whiskerLow -> whiskerHigh) */}
                          <span
                            style={{
                              left: `${group.whiskerLowPct}%`,
                              width: `${Math.max(0.5, group.whiskerHighPct - group.whiskerLowPct)}%`,
                              backgroundColor: group.color,
                            }}
                            className="absolute top-1/2 h-[1.5px] -translate-y-1/2 opacity-75"
                          />
                          {/* Left & right whisker end caps */}
                          <span
                            style={{ left: `${group.whiskerLowPct}%`, backgroundColor: group.color }}
                            className="absolute top-1/2 h-3.5 w-[1.5px] -translate-y-1/2 rounded-full opacity-80"
                          />
                          <span
                            style={{ left: `${group.whiskerHighPct}%`, backgroundColor: group.color }}
                            className="absolute top-1/2 h-3.5 w-[1.5px] -translate-y-1/2 rounded-full opacity-80"
                          />

                          {/* IQR band (Q1 -> Q3) — clean borderless tonal ribbon */}
                          <span
                            style={{
                              left: `${group.q1Pct}%`,
                              width: `${Math.max(1.2, group.q3Pct - group.q1Pct)}%`,
                              backgroundColor: `color-mix(in oklab, ${group.color} 30%, transparent)`,
                            }}
                            className="absolute top-1/2 h-6 -translate-y-1/2 rounded-[6px]"
                          />
                        </div>

                        {/* Bold median hairline stays crisp across ALL 3 modes */}
                        <span
                          aria-hidden="true"
                          style={{
                            left: `${group.medianPct}%`,
                            backgroundColor: group.color,
                          }}
                          className="pointer-events-none absolute top-1/2 z-20 h-7 w-[2.5px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                        />

                        {/* Raw sample observations — burst out of the median into beeswarm coordinates */}
                        {group.samples.map((s, si) => {
                          const visibleDot = showPoints || s.isOutlier;
                          const yOffsetPx = showPoints ? s.jitterY * 14 : 0;
                          const xPosPct = showPoints || s.isOutlier ? s.xPct : group.medianPct;
                          const delayMs = reduced ? 0 : Math.min(180, si * 5);

                          return (
                            <span
                              key={s.id}
                              aria-hidden="true"
                              style={{
                                left: `${xPosPct}%`,
                                top: "50%",
                                transform: `translate3d(-50%, calc(-50% + ${yOffsetPx.toFixed(1)}px), 0) scale(${visibleDot ? 1 : 0.35})`,
                                opacity: visibleDot ? (s.isOutlier ? 0.95 : 0.85) : 0,
                                backgroundColor: s.isOutlier ? "var(--card)" : group.color,
                                borderColor: group.color,
                                transition: reduced
                                  ? "none"
                                  : `left 480ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 480ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, opacity 280ms ease ${delayMs}ms`,
                              }}
                              className={`pointer-events-none absolute z-10 rounded-full will-change-transform ${
                                s.isOutlier ? "size-[7px] border-[1.5px]" : "size-[5.5px]"
                              }`}
                            />
                          );
                        })}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Shared numeric axis ticks */}
              <div className="mt-2 flex items-center justify-between px-2.5 font-mono text-[10.5px] tabular-nums text-muted-foreground/80 @[28rem]:pl-[126px]">
                {analysis.axisTicks.map((tick, idx) => (
                  <span key={idx}>{fmtVal(tick, prefix, idx === analysis.axisTicks.length - 1 ? unit : "")}</span>
                ))}
              </div>
            </div>
          </div>

          {/* Focused group quartile telemetry strip */}
          {focusedGroup ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] bg-muted/45 px-3.5 py-2.5 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: focusedGroup.color }}
                  className="size-2 shrink-0 rounded-full"
                />
                <span className="font-medium text-foreground">{focusedGroup.label}</span>
                {focusedGroup.detail ? (
                  <span className="hidden truncate text-muted-foreground @[26rem]:inline">
                    · {focusedGroup.detail}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                <span className="inline-flex items-baseline gap-1">
                  <span>Med</span>
                  <span className="font-medium text-foreground">
                    {prefix}
                    <NumberRoll value={Math.round(focusedGroup.median)} duration={240} format={DEC_0} />
                    {unit ? ` ${unit}` : ""}
                  </span>
                </span>
                <span className="font-mono tabular-nums">
                  IQR {fmtVal(focusedGroup.q1, prefix, "")}–{fmtVal(focusedGroup.q3, prefix, unit)}
                </span>
                <span className="font-mono tabular-nums">
                  n={focusedGroup.count}
                  {focusedGroup.outlierCount > 0 ? ` · ${focusedGroup.outlierCount} outlier${focusedGroup.outlierCount === 1 ? "" : "s"}` : ""}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
