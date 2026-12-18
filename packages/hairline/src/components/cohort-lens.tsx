// Hairline UI · cohort-lens · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeCohortLayout,
  retentionToCurveYPct,
  type CohortRow,
  type CohortViewMode,
} from "./cohort-lens-layout";
import { INTERACTION_FOCUS, useInteractionReducedMotion } from "./ui-interaction-motion";

export { computeCohortLayout } from "./cohort-lens-layout";
export type {
  CohortCellGeometry,
  CohortLensLayout,
  CohortRow,
  CohortSeriesGeometry,
  CohortViewMode,
} from "./cohort-lens-layout";

/* ─────────────────────────────────────────────────────────
 * COHORT LENS: spatial Grid <-> Curves retention chart
 *
 *   hierarchy  one calm outer card with rolling focal-week
 *              average, pinned Grid / Curves segmented control,
 *              shared spatial canvas, and clickable cohort legend
 *   signature  toggling Grid <-> Curves lifts every retention
 *              cell vertically off its cohort row to its exact
 *              percentage Y-height on the same week axis, narrows
 *              it into a cohort-coloured node, and draws smooth
 *              monotone hairline curves through each cohort
 *   palette    calm primary-muted retention ramp in Grid mode;
 *              --chart-1..5 categorical curves & nodes in Curves
 *              mode; grey hover/selection states, zero green slop
 * ───────────────────────────────────────────────────────── */

export interface CohortLensProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  title: string;
  subtitle?: string;
  /** Column period labels (e.g. ["W0", "W1", "W2", "W3", "W4", "W5"]). */
  periods: readonly string[];
  cohorts: readonly CohortRow[];
  /** Optional index into `periods` used for the default hero retention readout. */
  focusPeriodIndex?: number;
  /** Controlled view mode ("grid" | "curves"). */
  mode?: CohortViewMode;
  defaultMode?: CohortViewMode;
  onModeChange?: (mode: CohortViewMode) => void;
}

const PCT_FMT: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
const Y_TICKS = [100, 75, 50, 25, 0] as const;
const STAGE_HEIGHT = 232;

export function CohortLens({
  title,
  subtitle,
  periods,
  cohorts,
  focusPeriodIndex,
  mode: modeProp,
  defaultMode = "grid",
  onModeChange,
  className = "",
  ...rest
}: CohortLensProps) {
  const reduced = useInteractionReducedMotion();
  const [ownMode, setOwnMode] = React.useState<CohortViewMode>(defaultMode);
  const mode = modeProp ?? ownMode;

  const [hoveredCohortId, setHoveredCohortId] = React.useState<string | null>(null);
  const [pinnedCohortId, setPinnedCohortId] = React.useState<string | null>(null);
  const [hoveredCellKey, setHoveredCellKey] = React.useState<string | null>(null);

  const layout = React.useMemo(
    () => computeCohortLayout(cohorts, periods, mode, focusPeriodIndex),
    [cohorts, periods, mode, focusPeriodIndex],
  );

  function setMode(next: CohortViewMode) {
    if (next === mode) return;
    if (modeProp === undefined) setOwnMode(next);
    onModeChange?.(next);
  }

  const activeCell = hoveredCellKey ? layout.cells.find((c) => c.key === hoveredCellKey) ?? null : null;
  const activeCohortId = activeCell?.cohortId ?? hoveredCohortId ?? pinnedCohortId;
  const activeSeries = activeCohortId ? layout.series.find((s) => s.id === activeCohortId) ?? null : null;

  // Hero figure tracks inspected cell, focused cohort's comparison period, or overall average
  const heroValue = activeCell
    ? activeCell.value
    : activeSeries && activeSeries.focusValue !== null
      ? activeSeries.focusValue
      : activeSeries
        ? activeSeries.latestValue
        : layout.focusAverage;

  const focusPeriodLabel = periods[layout.focusPeriodIndex] ?? periods[0] ?? "";
  const heroLabel = activeCell
    ? `${activeCell.cohortLabel} · ${activeCell.periodLabel}`
    : activeSeries
      ? `${activeSeries.label} · ${activeSeries.focusValue !== null ? focusPeriodLabel : periods[activeSeries.latestPeriodIndex]}`
      : `Avg retention · ${focusPeriodLabel}`;

  // Compare active cell against that period's average
  const activePeriodAvg = activeCell ? layout.periodAverages[activeCell.periodIndex] : null;
  const activeDeltaPts =
    activeCell && activePeriodAvg !== null ? Math.round((activeCell.value - activePeriodAvg) * 10) / 10 : null;

  const gridCellHeightPx = Math.max(24, Math.floor(STAGE_HEIGHT / Math.max(1, cohorts.length) - 6));

  function toggleCohortPin(id: string) {
    setPinnedCohortId((prev) => (prev === id ? null : id));
  }

  return (
    <div className={`w-full max-w-[640px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,640px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open header with pinned Grid <-> Curves switcher */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/85">{title}</span>
                {subtitle ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{subtitle}</span>
                  </>
                ) : null}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{layout.totalUsers.toLocaleString("en-US")} users</span>
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <div className="flex items-baseline text-[28px] font-medium leading-none tracking-[-0.03em] text-foreground">
                  <NumberRoll value={heroValue} duration={340} format={PCT_FMT} />
                  <span className="ml-0.5 text-[18px] font-normal text-muted-foreground">%</span>
                </div>

                <span className="text-xs text-muted-foreground">
                  <TextMorph>{heroLabel}</TextMorph>
                </span>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Cohort view mode"
              className="inline-flex shrink-0 items-center rounded-full bg-muted/65 p-0.5 text-xs"
            >
              {(["grid", "curves"] as const).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(m)}
                    className={`cursor-pointer rounded-full px-3 py-1 font-medium transition-colors ${
                      active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                    } ${INTERACTION_FOCUS}`}
                  >
                    {m === "grid" ? "Grid" : "Curves"}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calm single-line telemetry readout (fixed min-height so nothing shifts) */}
          <div className="mt-4 flex min-h-[20px] items-center justify-between gap-2 text-xs">
            {activeCell ? (
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: activeCell.color }}
                />
                <span className="font-medium text-foreground">{activeCell.cohortLabel}</span>
                <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                  {Math.round((activeCell.cohortSize * activeCell.value) / 100).toLocaleString("en-US")} /{" "}
                  {activeCell.cohortSize.toLocaleString("en-US")}
                </span>
                {activeDeltaPts !== null ? (
                  <span
                    className={`font-mono text-[11.5px] tabular-nums ${
                      activeDeltaPts < -0.5 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
                    }`}
                  >
                    {activeDeltaPts > 0 ? `+${activeDeltaPts.toFixed(1)}` : activeDeltaPts.toFixed(1)} pts vs avg
                  </span>
                ) : null}
              </div>
            ) : activeSeries ? (
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: activeSeries.color }}
                />
                <span className="font-medium text-foreground">{activeSeries.label}</span>
                <span className="tabular-nums text-muted-foreground">
                  {activeSeries.size.toLocaleString("en-US")} users
                </span>
                {activeSeries.note ? (
                  <span className="truncate text-muted-foreground">· {activeSeries.note}</span>
                ) : null}
              </div>
            ) : (
              <span className="text-muted-foreground">
                <TextMorph>
                  {mode === "grid"
                    ? "Select any cohort or cell to trace its retention curve"
                    : "Each cell lifted to its exact retention percentage"}
                </TextMorph>
              </span>
            )}

            {pinnedCohortId ? (
              <button
                type="button"
                onClick={() => setPinnedCohortId(null)}
                className={`shrink-0 cursor-pointer rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-accent ${INTERACTION_FOCUS}`}
              >
                Show all
              </button>
            ) : null}
          </div>

          {/* Spatial Grid <-> Curves canvas */}
          <div className="mt-3">
            {/* Shared Period X-Axis header */}
            <div className="flex items-center">
              <div className="w-[58px] shrink-0 text-[10.5px] text-muted-foreground/75 @[26rem]:w-[70px]">
                <TextMorph>{mode === "grid" ? "Cohort" : "Retained"}</TextMorph>
              </div>
              <div
                className="grid flex-1 text-center text-[10.5px] font-medium tabular-nums text-muted-foreground"
                style={{ gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))` }}
              >
                {periods.map((p, idx) => (
                  <span
                    key={p}
                    className={`truncate transition-colors ${
                      activeCell?.periodIndex === idx ? "text-foreground" : ""
                    }`}
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>

            {/* Unified plot body: left rail crossfades Cohort Labels <-> Y% Ticks; right canvas morphs Cells <-> Curve Nodes */}
            <div className="mt-1.5 flex items-stretch">
              {/* Left rail */}
              <div
                className="relative w-[58px] shrink-0 select-none @[26rem]:w-[70px]"
                style={{ height: STAGE_HEIGHT }}
              >
                {/* Grid-mode cohort labels aligned 1:1 with each matrix row */}
                {layout.series.map((s) => {
                  const isFocused = activeCohortId === s.id;
                  const dimmed = activeCohortId !== null && !isFocused;
                  return (
                    <button
                      key={`lbl-${s.id}`}
                      type="button"
                      tabIndex={mode === "grid" ? 0 : -1}
                      aria-hidden={mode !== "grid"}
                      aria-pressed={pinnedCohortId === s.id}
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse" && mode === "grid") setHoveredCohortId(s.id);
                      }}
                      onPointerLeave={() => setHoveredCohortId(null)}
                      onClick={() => toggleCohortPin(s.id)}
                      style={{ top: `${s.rowCenterYPct}%` }}
                      className={`absolute left-0 flex w-full -translate-y-1/2 cursor-pointer items-center gap-1.5 pr-1.5 text-left text-[11px] transition-opacity duration-300 motion-reduce:transition-none ${
                        mode === "grid"
                          ? dimmed
                            ? "opacity-35"
                            : "opacity-100"
                          : "pointer-events-none opacity-0"
                      } ${isFocused ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"} ${INTERACTION_FOCUS}`}
                    >
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="truncate">{s.label}</span>
                    </button>
                  );
                })}

                {/* Curve-mode Y-axis percentage ticks aligned 1:1 with retentionToCurveYPct */}
                {Y_TICKS.map((tick) => (
                  <span
                    key={`ytick-${tick}`}
                    aria-hidden={mode !== "curves"}
                    style={{ top: `${retentionToCurveYPct(tick)}%` }}
                    className={`pointer-events-none absolute right-2.5 -translate-y-1/2 font-mono text-[10px] tabular-nums text-muted-foreground/75 transition-opacity duration-300 motion-reduce:transition-none ${
                      mode === "curves" ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    {tick}%
                  </span>
                ))}
              </div>

              {/* Plot stage — exact same cell DOM elements glide between Grid cells and Curve nodes */}
              <div
                className="relative flex-1 select-none overflow-x-clip"
                style={{ height: STAGE_HEIGHT }}
                onPointerLeave={() => {
                  setHoveredCellKey(null);
                  setHoveredCohortId(null);
                }}
              >
                {/* Curve-mode faint horizontal reference hairlines */}
                {Y_TICKS.map((tick) => (
                  <div
                    key={`hline-${tick}`}
                    aria-hidden="true"
                    style={{ top: `${retentionToCurveYPct(tick)}%` }}
                    className={`pointer-events-none absolute inset-x-0 h-px bg-border/65 transition-opacity duration-300 motion-reduce:transition-none ${
                      mode === "curves" ? "opacity-100" : "opacity-0"
                    }`}
                  />
                ))}

                {/* Smooth SVG monotone hairline curves threading through each cohort's nodes */}
                <svg
                  viewBox="0 0 1000 400"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 size-full overflow-visible"
                >
                  {layout.series.map((s, idx) => {
                    const isFocused = activeCohortId === s.id;
                    const dimmed = activeCohortId !== null && !isFocused;
                    const delayMs = reduced ? 0 : idx * 45;
                    return (
                      <path
                        key={`path-${s.id}`}
                        d={s.svgPath}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={isFocused ? 2.4 : 1.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                        pathLength={1}
                        strokeDasharray="1"
                        style={{
                          strokeDashoffset: mode === "curves" ? 0 : 1,
                          opacity: mode === "curves" ? (dimmed ? 0.16 : isFocused ? 1 : 0.85) : 0,
                          transition: reduced
                            ? "none"
                            : `stroke-dashoffset 520ms cubic-bezier(0.16, 1, 0.3, 1) ${mode === "curves" ? delayMs : 0}ms, opacity 240ms ease, stroke-width 200ms ease`,
                        }}
                      />
                    );
                  })}
                </svg>

                {/* Every retention cell morphs in place: tinted matrix cell <-> cohort-coloured curve node */}
                {layout.cells.map((cell) => {
                  const isCurve = mode === "curves";
                  const isCohortFocused = activeCohortId === cell.cohortId;
                  const isCellFocused = hoveredCellKey === cell.key;
                  const dimmed = activeCohortId !== null && !isCohortFocused;

                  const gridBg = isCohortFocused
                    ? `color-mix(in oklab, ${cell.color} ${Math.round(14 + cell.intensity * 26)}%, var(--muted))`
                    : `color-mix(in oklab, var(--primary) ${Math.round(5 + cell.intensity * 26)}%, var(--muted))`;

                  const nodeSize = isCellFocused ? 12 : isCohortFocused ? 10 : 8;

                  return (
                    <button
                      key={cell.key}
                      type="button"
                      aria-label={`${cell.cohortLabel} ${cell.periodLabel}: ${cell.value}% retained`}
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") {
                          setHoveredCellKey(cell.key);
                          setHoveredCohortId(cell.cohortId);
                        }
                      }}
                      onFocus={() => {
                        setHoveredCellKey(cell.key);
                        setHoveredCohortId(cell.cohortId);
                      }}
                      onBlur={() => {
                        setHoveredCellKey(null);
                        setHoveredCohortId(null);
                      }}
                      onClick={() => toggleCohortPin(cell.cohortId)}
                      style={{
                        left: `${cell.centerXPct}%`,
                        top: `${cell.centerYPct}%`,
                        width: isCurve ? `${nodeSize}px` : `calc(${cell.gridWidthPct}% - 4px)`,
                        height: isCurve ? `${nodeSize}px` : `${gridCellHeightPx}px`,
                        borderRadius: isCurve ? "999px" : "7px",
                        backgroundColor: isCurve ? cell.color : gridBg,
                        opacity: dimmed ? (isCurve ? 0.18 : 0.28) : 1,
                        transition: reduced
                          ? "none"
                          : "top 520ms cubic-bezier(0.16, 1, 0.3, 1), width 460ms cubic-bezier(0.16, 1, 0.3, 1), height 460ms cubic-bezier(0.16, 1, 0.3, 1), border-radius 460ms cubic-bezier(0.16, 1, 0.3, 1), background-color 320ms ease, opacity 220ms ease",
                      }}
                      className={`absolute flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center overflow-hidden ${
                        isCurve
                          ? isCellFocused
                            ? "z-20 ring-2 ring-card"
                            : "z-10 ring-[1.5px] ring-card"
                          : isCellFocused
                            ? "z-20 ring-1 ring-foreground/65"
                            : "z-10"
                      } ${INTERACTION_FOCUS}`}
                    >
                      <span
                        aria-hidden={isCurve}
                        className={`pointer-events-none select-none font-mono text-[10px] font-medium tabular-nums text-foreground transition-opacity motion-reduce:transition-none @[26rem]:text-[11px] ${
                          isCurve ? "opacity-0 duration-100" : "opacity-100 delay-150 duration-200"
                        }`}
                      >
                        {Math.round(cell.value)}
                        <span className="hidden @[26rem]:inline">%</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive cohort legend strip (isolates any cohort across Grid and Curves) */}
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
            {layout.series.map((s) => {
              const isPinned = pinnedCohortId === s.id;
              const isActive = activeCohortId === s.id;
              return (
                <button
                  key={`leg-${s.id}`}
                  type="button"
                  aria-pressed={isPinned}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") setHoveredCohortId(s.id);
                  }}
                  onPointerLeave={() => setHoveredCohortId(null)}
                  onClick={() => toggleCohortPin(s.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors ${
                    isPinned || isActive
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/55 hover:text-foreground"
                  } ${INTERACTION_FOCUS}`}
                >
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  <span>{s.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {Math.round(s.latestValue)}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
