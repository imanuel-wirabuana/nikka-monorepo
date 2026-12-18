// Hairline UI · candlestick · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import {
  computeCandlestickGeometry,
  useCandlestickCrosshair,
  type CandlePoint,
} from "./use-candlestick-crosshair";
import { INTERACTION_FOCUS, useInteractionReducedMotion } from "./ui-interaction-motion";

export { computeCandlestickGeometry } from "./use-candlestick-crosshair";
export type {
  CandlePoint,
  CandlestickGeometry,
  PositionedCandle,
} from "./use-candlestick-crosshair";

/* ─────────────────────────────────────────────────────────
 * CANDLESTICK: financial OHLC + volume chart with spring crosshair
 *
 *   form       authentic trading/market terminal layout: ticker
 *              & rolling close price, pinned Candles / Line switch,
 *              fixed-height live OHLCV ticker tape, SVG candle +
 *              5-period MA plot, and aligned hairline volume strip
 *   signature  zero-lag createSpring vertical & horizontal
 *              crosshair lines write directly to GPU DOM refs while
 *              snapping OHLCV values live across mouse, touch & keys
 *   palette    --chart-3 emerald-teal for bullish up candles,
 *              destructive crimson for bearish down candles,
 *              --chart-1 dashed moving average hairline
 * ───────────────────────────────────────────────────────── */

export type CandleViewMode = "candles" | "line";

export interface CandlestickChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Ticker symbol (e.g. "NVDA", "BTC-USD", "EUR/USD"). */
  symbol: string;
  /** Instrument full name or exchange label. */
  name?: string;
  /** Timeframe caption (e.g. "1M · Daily", "24H · 1h"). */
  timeframe?: string;
  candles: readonly CandlePoint[];
  prefix?: string;
  decimals?: number;
  defaultView?: CandleViewMode;
}

const FMT_2: Intl.NumberFormatOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const FMT_4: Intl.NumberFormatOptions = { minimumFractionDigits: 4, maximumFractionDigits: 4 };
const FMT_0: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

function fmtPrice(v: number, prefix: string, decimals: number): string {
  return `${prefix}${v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
}

function fmtVol(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}k`;
  return String(Math.round(v));
}

export function CandlestickChart({
  symbol,
  name,
  timeframe,
  candles,
  prefix = "$",
  decimals = 2,
  defaultView = "candles",
  className = "",
  ...rest
}: CandlestickChartProps) {
  const reduced = useInteractionReducedMotion();
  const [view, setView] = React.useState<CandleViewMode>(defaultView);
  const [activeIdx, setActiveIdx] = React.useState<number | null>(null);

  const geo = React.useMemo(() => computeCandlestickGeometry(candles), [candles]);
  const { stageRef, vLineRef, hLineRef, surfaceProps } = useCandlestickCrosshair({
    candles: geo.candles,
    activeIndex: activeIdx,
    onActiveChange: setActiveIdx,
  });

  const latest = geo.candles[geo.candles.length - 1];
  const first = geo.candles[0];
  const inspected = activeIdx !== null ? geo.candles[activeIdx] ?? latest : latest;

  // Header shows session change at rest, or single-candle delta while inspecting
  const refOpen = activeIdx !== null ? inspected?.open ?? 0 : first?.open ?? 0;
  const displayClose = inspected?.close ?? 0;
  const delta = displayClose - refOpen;
  const deltaPct = refOpen !== 0 ? (delta / refOpen) * 100 : 0;
  const isUp = delta >= 0;

  const numFmt = decimals >= 4 ? FMT_4 : decimals === 0 ? FMT_0 : FMT_2;
  const xLabelIndices = React.useMemo(() => {
    const n = geo.candles.length;
    if (n <= 1) return [0];
    return [0, Math.floor((n - 1) * 0.33), Math.floor((n - 1) * 0.66), n - 1];
  }, [geo.candles.length]);

  return (
    <div className={`w-full max-w-[660px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,660px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[18px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-5">
          {/* Financial terminal header */}
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="font-mono font-semibold tracking-tight text-foreground">{symbol}</span>
                {name ? <span>{name}</span> : null}
                {timeframe ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{timeframe}</span>
                  </>
                ) : null}
              </div>

              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <div className="flex items-baseline text-[26px] font-medium leading-none tracking-[-0.03em] text-foreground">
                  {prefix ? <span className="text-[18px] font-normal text-muted-foreground">{prefix}</span> : null}
                  <NumberRoll value={displayClose} duration={220} format={numFmt} />
                </div>

                <span
                  className={`font-mono text-xs font-medium tabular-nums ${
                    isUp ? "text-[var(--chart-3)]" : "text-destructive"
                  }`}
                >
                  {isUp ? "+" : "−"}
                  {Math.abs(delta).toFixed(decimals)} ({isUp ? "+" : "−"}
                  {Math.abs(deltaPct).toFixed(2)}%)
                </span>

                <span className="text-[11px] text-muted-foreground">
                  {inspected?.label}
                </span>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Chart mode"
              className="inline-flex shrink-0 items-center rounded-full bg-muted/65 p-0.5 text-[11px]"
            >
              {(["candles", "line"] as const).map((m) => {
                const active = view === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setView(m)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors ${
                      active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                    } ${INTERACTION_FOCUS}`}
                  >
                    {m === "candles" ? "Candles" : "Line"}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fixed-height live OHLCV ticker tape */}
          {inspected ? (
            <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1 font-mono text-[11px] tabular-nums text-muted-foreground">
              <span>
                O <span className="text-foreground">{fmtPrice(inspected.open, prefix, decimals)}</span>
              </span>
              <span>
                H <span className="text-foreground">{fmtPrice(inspected.high, prefix, decimals)}</span>
              </span>
              <span>
                L <span className="text-foreground">{fmtPrice(inspected.low, prefix, decimals)}</span>
              </span>
              <span>
                C{" "}
                <span className={inspected.bullish ? "text-[var(--chart-3)]" : "text-destructive"}>
                  {fmtPrice(inspected.close, prefix, decimals)}
                </span>
              </span>
              <span>
                Vol <span className="text-foreground">{fmtVol(inspected.volume)}</span>
              </span>
            </div>
          ) : null}

          {/* Interactive OHLC + Volume stage with zero-lag spring crosshair */}
          <div className="mt-3 flex items-stretch gap-2">
            <div className="min-w-0 flex-1 overflow-x-clip">
              <div
                ref={stageRef}
                role="slider"
                tabIndex={0}
                aria-label={`${symbol} price chart`}
                aria-valuemin={0}
                aria-valuemax={Math.max(0, geo.candles.length - 1)}
                aria-valuenow={activeIdx ?? Math.max(0, geo.candles.length - 1)}
                aria-valuetext={
                  inspected
                    ? `${inspected.label}: Open ${fmtPrice(inspected.open, prefix, decimals)}, Close ${fmtPrice(inspected.close, prefix, decimals)}`
                    : ""
                }
                {...surfaceProps}
                className="relative select-none touch-pan-y cursor-crosshair rounded-[10px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-border"
              >
                {/* Upper Price Plot (196px tall) */}
                <div className="relative h-[196px] w-full">
                  {/* Horizontal faint price hairlines */}
                  {geo.priceTicks.map((tick, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      style={{ top: `${tick.yPct}%` }}
                      className="pointer-events-none absolute inset-x-0 h-px bg-border/55"
                    />
                  ))}

                  {/* SVG overlay: 5-period MA curve (Candles view) OR Close line + soft area (Line view) */}
                  <svg
                    viewBox="0 0 1000 300"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 size-full overflow-visible"
                  >
                    <defs>
                      <linearGradient id="cs-line-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* 5-period moving average hairline in Candles mode */}
                    <path
                      d={geo.maPath}
                      fill="none"
                      stroke="var(--chart-1)"
                      strokeOpacity={view === "candles" ? 0.65 : 0}
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                      vectorEffect="non-scaling-stroke"
                      style={{ transition: reduced ? "none" : "stroke-opacity 240ms ease" }}
                    />

                    {/* Line mode area & curve */}
                    <path
                      d={geo.closeAreaPath}
                      fill="url(#cs-line-fill)"
                      style={{
                        opacity: view === "line" ? 1 : 0,
                        transition: reduced ? "none" : "opacity 260ms ease",
                      }}
                    />
                    <path
                      d={geo.closeLinePath}
                      fill="none"
                      stroke="var(--chart-1)"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                      style={{
                        opacity: view === "line" ? 1 : 0,
                        transition: reduced ? "none" : "opacity 260ms ease",
                      }}
                    />
                  </svg>

                  {/* Candlestick wicks & OHLC bodies */}
                  <div
                    aria-hidden="true"
                    style={{
                      opacity: view === "candles" ? 1 : 0,
                      transition: reduced ? "none" : "opacity 240ms ease",
                    }}
                    className="pointer-events-none absolute inset-0"
                  >
                    {geo.candles.map((c) => {
                      const isSelected = activeIdx === c.index;
                      const dimmed = activeIdx !== null && !isSelected;
                      const col = c.bullish ? "var(--chart-3)" : "var(--destructive)";
                      return (
                        <React.Fragment key={c.id}>
                          {/* Wick hairline (high -> low) */}
                          <span
                            style={{
                              left: `${c.xCenterPct}%`,
                              top: `${c.wickTopPct}%`,
                              height: `${Math.max(0.8, c.wickBottomPct - c.wickTopPct)}%`,
                              backgroundColor: col,
                              opacity: dimmed ? 0.35 : 0.9,
                            }}
                            className="absolute w-[1.25px] -translate-x-1/2 rounded-full transition-opacity duration-150"
                          />
                          {/* OHLC body (open -> close) */}
                          <span
                            style={{
                              left: `${c.xCenterPct}%`,
                              width: `${c.bodyWidthPct}%`,
                              top: `${c.bodyTopPct}%`,
                              height: `${c.bodyHeightPct}%`,
                              backgroundColor: col,
                              opacity: dimmed ? 0.38 : 1,
                            }}
                            className="absolute min-w-[4px] -translate-x-1/2 rounded-[2px] transition-opacity duration-150"
                          />
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Spring-driven horizontal price hairline */}
                  <div
                    ref={hLineRef}
                    data-crosshair-h=""
                    aria-hidden="true"
                    style={{ opacity: activeIdx !== null ? 1 : 0 }}
                    className="pointer-events-none absolute inset-0 transition-opacity duration-150 will-change-transform"
                  >
                    <div className="absolute inset-x-0 top-0 h-px border-t border-dashed border-foreground/45" />
                  </div>

                  {/* Spring-driven vertical time hairline */}
                  <div
                    ref={vLineRef}
                    data-crosshair-v=""
                    aria-hidden="true"
                    style={{ opacity: activeIdx !== null ? 1 : 0 }}
                    className="pointer-events-none absolute inset-0 transition-opacity duration-150 will-change-transform"
                  >
                    <div className="absolute inset-y-0 left-0 w-px border-l border-dashed border-foreground/50" />
                  </div>

                  {/* Tactile active close anchor dot in Line view */}
                  {view === "line" && activeIdx !== null && inspected ? (
                    <span
                      aria-hidden="true"
                      style={{
                        left: `${inspected.xCenterPct}%`,
                        top: `${inspected.closeYPct}%`,
                      }}
                      className="pointer-events-none absolute z-20 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--chart-1)] ring-2 ring-card"
                    />
                  ) : null}
                </div>

                {/* Aligned hairline Volume strip underneath (34px tall) */}
                <div aria-hidden="true" className="relative mt-2 h-[34px] w-full">
                  {geo.candles.map((c) => {
                    const isSelected = activeIdx === c.index;
                    const col = c.bullish ? "var(--chart-3)" : "var(--destructive)";
                    return (
                      <span
                        key={`vol-${c.id}`}
                        style={{
                          left: `${c.xCenterPct}%`,
                          width: `${c.bodyWidthPct}%`,
                          height: `${c.volHeightPct}%`,
                          backgroundColor: col,
                          opacity: isSelected ? 0.85 : activeIdx !== null ? 0.16 : 0.3,
                        }}
                        className="absolute bottom-0 min-w-[3px] -translate-x-1/2 rounded-t-[2px] transition-opacity duration-150"
                      />
                    );
                  })}
                </div>
              </div>

              {/* Date / Session X-axis */}
              <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] tabular-nums text-muted-foreground/75">
                {xLabelIndices.map((idx) => (
                  <span key={idx}>{geo.candles[idx]?.label}</span>
                ))}
              </div>
            </div>

            {/* Crisp right-edge price scale */}
            <div
              aria-hidden="true"
              className="relative hidden h-[196px] w-12 shrink-0 select-none font-mono text-[10px] tabular-nums text-muted-foreground/80 @[24rem]:block"
            >
              {geo.priceTicks.map((tick, idx) => (
                <span
                  key={idx}
                  style={{ top: `${tick.yPct}%` }}
                  className="absolute right-0 -translate-y-1/2"
                >
                  {fmtPrice(tick.value, "", decimals >= 4 ? 3 : decimals)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
