// Hairline UI · waterfall-bridge · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeWaterfallLayout,
  type WaterfallStep,
  type WaterfallViewMode,
} from "./waterfall-bridge-layout";
import { INTERACTION_FOCUS } from "./ui-interaction-motion";

export { computeWaterfallLayout } from "./waterfall-bridge-layout";
export type { PositionedBar, WaterfallLayout, WaterfallStep, WaterfallViewMode } from "./waterfall-bridge-layout";

/* ─────────────────────────────────────────────────────────
 * WATERFALL BRIDGE: spatial Bridge <-> Net financial chart
 *
 *   hierarchy  open header with rolling Ending total, Net delta
 *              and pinned Bridge / Net segmented switcher over
 *              one continuous plot canvas and clean interactive
 *              step readout rows
 *   signature  toggling Bridge <-> Net physically detaches the
 *              EXACT same gain & loss bars from the running-total
 *              thread to stack Gains vs Losses, hatching the
 *              cancelling overlap so only pure Net stands out
 *   palette    --chart-2 for gains, destructive red strictly for
 *              losses, muted/foreground ink for Start & End, and
 *              --primary for the Net remainder highlight
 * ───────────────────────────────────────────────────────── */

export interface WaterfallBridgeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  title: string;
  period?: string;
  startLabel?: string;
  startValue: number;
  endLabel?: string;
  steps: readonly WaterfallStep[];
  prefix?: string;
  suffix?: string;
  /** Controlled view mode ("bridge" | "net"). */
  mode?: WaterfallViewMode;
  defaultMode?: WaterfallViewMode;
  onModeChange?: (mode: WaterfallViewMode) => void;
}

const HATCH_OFFSET: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent 0px, transparent 4px, color-mix(in oklab, var(--card) 72%, transparent) 4px, color-mix(in oklab, var(--card) 72%, transparent) 6px)",
};

const COMPACT_FMT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

function formatMoney(v: number, prefix: string, suffix: string, showSign = false): string {
  const abs = Math.abs(v);
  const sign = v < 0 ? "−" : showSign ? "+" : "";
  if (abs >= 1000) {
    const k = abs / 1000;
    const str = Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
    return `${sign}${prefix}${str}${suffix}`;
  }
  return `${sign}${prefix}${Math.round(abs).toLocaleString("en-US")}${suffix}`;
}

export function WaterfallBridge({
  title,
  period,
  startLabel = "Start",
  startValue,
  endLabel = "End",
  steps,
  prefix = "$",
  suffix = "",
  mode: modeProp,
  defaultMode = "bridge",
  onModeChange,
  className = "",
  ...rest
}: WaterfallBridgeProps) {
  const [ownMode, setOwnMode] = React.useState<WaterfallViewMode>(defaultMode);
  const mode = modeProp ?? ownMode;
  const [activeId, setActiveId] = React.useState<string | null>(null);

  const layout = React.useMemo(
    () => computeWaterfallLayout(startLabel, startValue, steps, endLabel, mode),
    [startLabel, startValue, steps, endLabel, mode],
  );

  function setMode(next: WaterfallViewMode) {
    if (next === mode) return;
    if (modeProp === undefined) setOwnMode(next);
    onModeChange?.(next);
  }

  const activeBar = activeId ? layout.bars.find((b) => b.id === activeId) ?? null : null;
  const netPositive = layout.netDelta >= 0;
  const netPct = startValue !== 0 ? ((layout.netDelta / Math.abs(startValue)) * 100).toFixed(1) : "0.0";

  return (
    <div className={`w-full max-w-[620px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,620px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open header with pinned Bridge <-> Net switcher */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/85">{title}</span>
                {period ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{period}</span>
                  </>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <div className="flex items-baseline text-[28px] font-medium leading-none tracking-[-0.03em] text-foreground">
                  {prefix ? <span className="text-[19px] font-normal text-muted-foreground">{prefix}</span> : null}
                  <NumberRoll value={layout.endValue} duration={360} format={COMPACT_FMT} />
                  {suffix ? <span className="ml-0.5 text-sm font-normal text-muted-foreground">{suffix}</span> : null}
                </div>

                <span
                  className={`text-xs font-medium tabular-nums ${
                    netPositive ? "text-foreground" : "text-destructive"
                  }`}
                >
                  {formatMoney(layout.netDelta, prefix, suffix, true)}{" "}
                  <span className="font-normal text-muted-foreground">
                    ({netPositive ? "+" : ""}
                    {netPct}%)
                  </span>
                </span>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Waterfall view mode"
              className="inline-flex shrink-0 items-center rounded-full bg-muted/65 p-0.5 text-xs"
            >
              {(["bridge", "net"] as const).map((m) => {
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
                    {m === "bridge" ? "Bridge" : "Net"}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live active-bar readout line */}
          <div className="mt-4 flex min-h-[20px] items-center justify-between gap-2 text-xs">
            {activeBar ? (
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-[2px] ${
                    activeBar.kind === "gain"
                      ? "bg-[var(--chart-3)]"
                      : activeBar.kind === "loss"
                        ? "bg-destructive"
                        : activeBar.kind === "end"
                          ? "bg-foreground"
                          : "bg-muted-foreground/45"
                  }`}
                />
                <span className="truncate font-medium text-foreground">{activeBar.label}</span>
                <span
                  className={`shrink-0 font-mono tabular-nums ${
                    activeBar.kind === "loss" ? "text-destructive" : "text-foreground"
                  }`}
                >
                  {formatMoney(activeBar.value, prefix, suffix, activeBar.kind === "gain" || activeBar.kind === "loss")}
                </span>
                {activeBar.detail ? (
                  <span className="hidden truncate text-muted-foreground @[26rem]:inline">· {activeBar.detail}</span>
                ) : null}
              </div>
            ) : (
              <span className="text-muted-foreground">
                <TextMorph>
                  {mode === "bridge"
                    ? `${startLabel} ${formatMoney(startValue, prefix, suffix)} → ${endLabel} ${formatMoney(layout.endValue, prefix, suffix)}`
                    : `Gains ${formatMoney(layout.totalGains, prefix, suffix, true)} vs Losses ${formatMoney(-layout.totalLosses, prefix, suffix)} · ${formatMoney(layout.overlap, prefix, suffix)} offsets`}
                </TextMorph>
              </span>
            )}
          </div>

          {/* Spatial plot canvas — exact same step bar DOM elements glide smoothly between Bridge and Net */}
          <div className="mt-3">
            <div
              className="relative h-48 w-full select-none overflow-hidden rounded-[12px]"
              onPointerLeave={() => setActiveId(null)}
            >
              {/* Subtle hairline baseline */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-border" />

              {/* Running-total connector hairlines (visible in Bridge mode) */}
              {layout.bars.map((bar, idx) => {
                const next = layout.bars[idx + 1];
                if (!next || bar.connectorBottomPct === undefined) return null;
                const x1 = bar.leftPct + bar.widthPct;
                const x2 = next.leftPct;
                return (
                  <span
                    key={`conn-${bar.id}`}
                    aria-hidden="true"
                    className={`pointer-events-none absolute h-px bg-border transition-opacity duration-300 motion-reduce:transition-none ${
                      mode === "bridge" ? "opacity-100" : "opacity-0"
                    }`}
                    style={{
                      left: `${x1}%`,
                      width: `${Math.max(0, x2 - x1)}%`,
                      bottom: `${bar.connectorBottomPct}%`,
                    }}
                  />
                );
              })}

              {/* The exact same bar elements transitioning smoothly between Bridge and Net coordinates */}
              {layout.bars.map((bar) => {
                const isActive = activeId === bar.id;
                const dimmed = activeId !== null && !isActive;
                const fillClass =
                  bar.kind === "gain"
                    ? "bg-[var(--chart-3)]"
                    : bar.kind === "loss"
                      ? "bg-destructive"
                      : bar.kind === "end"
                        ? "bg-foreground"
                        : "bg-muted-foreground/35";
                return (
                  <button
                    key={bar.id}
                    type="button"
                    tabIndex={bar.visible ? 0 : -1}
                    aria-hidden={!bar.visible}
                    aria-label={`${bar.label}: ${formatMoney(bar.value, prefix, suffix, bar.kind === "gain" || bar.kind === "loss")}`}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse" && bar.visible) setActiveId(bar.id);
                    }}
                    onFocus={() => {
                      if (bar.visible) setActiveId(bar.id);
                    }}
                    onClick={() => {
                      if (!bar.visible) return;
                      setActiveId((prev) => (prev === bar.id ? null : bar.id));
                    }}
                    style={{
                      left: `${bar.leftPct}%`,
                      width: `${bar.widthPct}%`,
                      bottom: `${bar.bottomPct}%`,
                      height: `${bar.heightPct}%`,
                    }}
                    className={`absolute cursor-pointer rounded-[4px] transition-[left,width,bottom,height,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${fillClass} ${
                      !bar.visible ? "pointer-events-none opacity-0" : dimmed ? "opacity-35" : "opacity-100"
                    } ${isActive ? "ring-1 ring-foreground ring-offset-1 ring-offset-card" : ""} ${INTERACTION_FOCUS}`}
                  />
                );
              })}

              {/* Net mode: hatched cancellation overlap veil + pure Net remainder bar */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-[10%] w-[54%] rounded-t-[4px] border-t border-dashed border-foreground/45 transition-opacity duration-400 motion-reduce:transition-none ${
                  mode === "net" && layout.overlap > 0 ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  bottom: 0,
                  height: `${layout.overlapHeightPct}%`,
                  ...HATCH_OFFSET,
                }}
              >
                <span className="absolute top-1.5 right-2 rounded-[4px] bg-card/85 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {formatMoney(layout.overlap, prefix, suffix)} offset
                </span>
              </div>

              {/* Net mode: highlighted uncancelled Net remainder bar */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-[70%] w-[18%] rounded-[4px] transition-[bottom,height,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  netPositive ? "bg-primary" : "bg-destructive"
                } ${mode === "net" ? "opacity-100" : "opacity-0"}`}
                style={{
                  bottom: `${layout.netBarBottomPct}%`,
                  height: `${layout.netBarHeightPct}%`,
                }}
              >
                <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] font-medium text-foreground">
                  {formatMoney(layout.netDelta, prefix, suffix, true)}
                </span>
              </div>
            </div>

            {/* Mode-synced axis labels underneath */}
            {mode === "bridge" ? (
              <div
                className="mt-2 grid gap-1 text-center text-[10.5px] text-muted-foreground"
                style={{ gridTemplateColumns: `repeat(${steps.length + 2}, minmax(0, 1fr))` }}
              >
                <span className="truncate">{startLabel}</span>
                {steps.map((s) => (
                  <span
                    key={s.id}
                    className={`truncate transition-colors ${activeId === s.id ? "font-medium text-foreground" : ""}`}
                  >
                    {s.label}
                  </span>
                ))}
                <span className="truncate font-medium text-foreground">{endLabel}</span>
              </div>
            ) : (
              <div className="relative mt-2 h-4 text-[11px] text-muted-foreground">
                <span className="absolute left-[23%] -translate-x-1/2 font-medium text-foreground">
                  Gains {formatMoney(layout.totalGains, prefix, suffix, true)}
                </span>
                <span className="absolute left-[51%] -translate-x-1/2 font-medium text-destructive">
                  Losses {formatMoney(-layout.totalLosses, prefix, suffix)}
                </span>
                <span className="absolute left-[79%] -translate-x-1/2 font-medium text-primary">Net</span>
              </div>
            )}
          </div>

          {/* Interactive compact breakdown strip */}
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            {steps.map((step) => {
              const isGain = step.delta >= 0;
              const isActive = activeId === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") setActiveId(step.id);
                  }}
                  onPointerLeave={() => setActiveId(null)}
                  onClick={() => setActiveId((prev) => (prev === step.id ? null : step.id))}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-0.5 transition-colors ${
                    isActive ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/55 hover:text-foreground"
                  } ${INTERACTION_FOCUS}`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-[2px] ${isGain ? "bg-[var(--chart-3)]" : "bg-destructive"}`}
                  />
                  <span>{step.label}</span>
                  <span className={`font-mono text-[11px] tabular-nums ${isGain ? "text-foreground" : "text-destructive"}`}>
                    {formatMoney(step.delta, prefix, suffix, true)}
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
