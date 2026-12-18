// Hairline UI · experiment-bar · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, RotateCcw } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  analyzeExperiment,
  type ConfidenceLevel,
  type ExperimentArm,
} from "./experiment-stats";
import {
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  interactionIcon,
  useInteractionReducedMotion,
} from "./ui-interaction-motion";

export { analyzeExperiment } from "./experiment-stats";
export type {
  ArmVerdict,
  ComputedExperimentArm,
  ConfidenceLevel,
  ExperimentAnalysis,
  ExperimentArm,
} from "./experiment-stats";

/* ─────────────────────────────────────────────────────────
 * EXPERIMENT BAR: statistical confidence intervals & lift
 *
 *   hierarchy  open card with rolling relative-lift hero figure,
 *              pinned 90%/95%/99% confidence switcher, sample
 *              progress control, shared-axis density-graded 2px
 *              hairline intervals, and borderless arm telemetry
 *   signature  density-graded intervals contract smoothly inward
 *              as sample size grows or confidence shifts; the
 *              moment a variant clears Control, a crisp hairline
 *              lift bridge snaps between their centers and the
 *              verdict morphs to Winner (or Regression)
 *   palette    foreground for Control, --primary for separated
 *              Winner, destructive strictly for Regression,
 *              muted for overlapping inconclusive intervals
 * ───────────────────────────────────────────────────────── */

export interface ExperimentBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  title: string;
  /** Metric measured (e.g. "Checkout conversion", "Pass rate"). */
  metric: string;
  control: ExperimentArm;
  variants: readonly ExperimentArm[];
  defaultConfidence?: ConfidenceLevel;
  /** Controlled confidence level (90 | 95 | 99). */
  confidence?: ConfidenceLevel;
  onConfidenceChange?: (level: ConfidenceLevel) => void;
  /** Initial sample accumulation fraction (0.2..1.0) so users can inspect interval contraction. */
  defaultSampleScale?: number;
  /** Show interactive sample-size contraction presets (25% / 50% / 100%). */
  showSampleScrubber?: boolean;
  /** Optional action callback when rolling out a decisive variant. */
  onShipVariant?: (variantId: string) => void | Promise<void>;
}

const CONFIDENCE_LEVELS: readonly ConfidenceLevel[] = [90, 95, 99];
const SAMPLE_PRESETS = [
  { label: "25%", value: 0.25 },
  { label: "50%", value: 0.5 },
  { label: "100%", value: 1 },
] as const;

const LIFT_FMT: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

function fmtPct(rate: number): string {
  return `${(rate * 100).toFixed(2)}%`;
}

function fmtLift(lift: number): string {
  const sign = lift >= 0 ? "+" : "−";
  return `${sign}${Math.abs(lift).toFixed(1)}%`;
}

export function ExperimentBar({
  title,
  metric,
  control,
  variants,
  defaultConfidence = 95,
  confidence: confidenceProp,
  onConfidenceChange,
  defaultSampleScale = 1,
  showSampleScrubber = true,
  onShipVariant,
  className = "",
  ...rest
}: ExperimentBarProps) {
  const reduced = useInteractionReducedMotion();
  const [ownConfidence, setOwnConfidence] = React.useState<ConfidenceLevel>(defaultConfidence);
  const confidence = confidenceProp ?? ownConfidence;

  const [sampleScale, setSampleScale] = React.useState(defaultSampleScale);
  const [focusedId, setFocusedId] = React.useState<string | null>(null);
  const [shipState, setShipState] = React.useState<"idle" | "shipping" | "shipped">("idle");

  const analysis = React.useMemo(
    () =>
      analyzeExperiment({
        control,
        variants,
        confidence,
        sampleScale,
      }),
    [control, variants, confidence, sampleScale],
  );

  const focusedArm =
    (focusedId ? analysis.allArms.find((a) => a.id === focusedId) : null) ?? analysis.headlineArm;

  // Lift bridge connects Control's center to the focused arm (if variant & separated) or best separated variant
  const bridgeArm =
    focusedArm.verdict !== "control" && focusedArm.separated
      ? focusedArm
      : analysis.headlineArm.separated
        ? analysis.headlineArm
        : null;

  function selectConfidence(level: ConfidenceLevel) {
    if (level === confidence) return;
    if (confidenceProp === undefined) setOwnConfidence(level);
    onConfidenceChange?.(level);
    if (shipState === "shipped") setShipState("idle");
  }

  async function handleShip() {
    if (!bridgeArm || bridgeArm.verdict !== "winner" || shipState === "shipping") return;
    if (shipState === "shipped") {
      setShipState("idle");
      return;
    }
    setShipState("shipping");
    try {
      await onShipVariant?.(bridgeArm.id);
      setShipState("shipped");
    } catch {
      setShipState("idle");
    }
  }

  const heroArm = focusedArm.verdict === "control" ? analysis.headlineArm : focusedArm;
  const heroNeg = heroArm.relativeLiftPct < 0;

  const statusText =
    analysis.overallStatus === "winner"
      ? `Winner · ${analysis.headlineArm.confidencePct.toFixed(1)}% sig`
      : analysis.overallStatus === "regression"
        ? `Regression · ${analysis.headlineArm.confidencePct.toFixed(1)}% sig`
        : `Overlapping · ${analysis.headlineArm.confidencePct.toFixed(0)}% sig`;

  const bridgeLeftPct = bridgeArm ? Math.min(analysis.control.centerXPct, bridgeArm.centerXPct) : 0;
  const bridgeWidthPct = bridgeArm ? Math.abs(bridgeArm.centerXPct - analysis.control.centerXPct) : 0;
  const bridgeIsLoss = bridgeArm?.verdict === "regression";

  return (
    <div className={`w-full max-w-[620px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,620px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open header with pinned confidence-level selector */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/85">{title}</span>
                <span aria-hidden="true">·</span>
                <span>{metric}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{analysis.totalVisitors.toLocaleString("en-US")} samples</span>
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <div
                  className={`flex items-baseline text-[28px] font-medium leading-none tracking-[-0.03em] ${
                    heroArm.verdict === "regression"
                      ? "text-destructive"
                      : heroArm.verdict === "winner"
                        ? "text-foreground"
                        : "text-muted-foreground"
                  }`}
                >
                  <span aria-hidden="true" className="mr-0.5 text-[21px] font-normal">
                    {heroNeg ? "−" : "+"}
                  </span>
                  <NumberRoll value={Math.abs(heroArm.relativeLiftPct)} duration={320} format={LIFT_FMT} />
                  <span className="ml-0.5 text-[18px] font-normal text-muted-foreground">%</span>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium ${
                    analysis.overallStatus === "regression"
                      ? "text-destructive"
                      : analysis.overallStatus === "winner"
                        ? "text-foreground"
                        : "text-muted-foreground"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${
                      analysis.overallStatus === "winner"
                        ? "bg-primary"
                        : analysis.overallStatus === "regression"
                          ? "bg-destructive"
                          : "bg-muted-foreground/50"
                    }`}
                  />
                  <TextMorph>{statusText}</TextMorph>
                </span>
              </div>
            </div>

            {/* Pinned 90% / 95% / 99% confidence threshold */}
            <div
              role="radiogroup"
              aria-label="Confidence interval threshold"
              className="inline-flex shrink-0 items-center rounded-full bg-muted/65 p-0.5 text-xs"
            >
              {CONFIDENCE_LEVELS.map((lvl) => {
                const active = confidence === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => selectConfidence(lvl)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                      active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                    } ${INTERACTION_FOCUS}`}
                  >
                    {lvl}%
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional pinned sample-size contraction strip */}
          {showSampleScrubber ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">Sample size</span>
              <div className="inline-flex items-center gap-1">
                {SAMPLE_PRESETS.map((preset) => {
                  const active = Math.abs(sampleScale - preset.value) < 0.02;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSampleScale(preset.value);
                        if (shipState === "shipped") setShipState("idle");
                      }}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[11px] transition-colors ${
                        active
                          ? "bg-muted font-medium text-foreground"
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                      } ${INTERACTION_FOCUS}`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Shared-axis density-graded confidence interval plot */}
          <div className="mt-4">
            {/* Snapping Lift Bridge header band — exact same mx-2.5 inset as the lane tracks below */}
            <div className="relative mx-2.5 h-6 select-none overflow-x-clip">
              <div
                aria-hidden={!bridgeArm}
                style={{
                  left: `${bridgeLeftPct}%`,
                  width: `${Math.max(0.5, bridgeWidthPct)}%`,
                  transition: reduced
                    ? "none"
                    : "left 460ms cubic-bezier(0.16, 1, 0.3, 1), width 460ms cubic-bezier(0.16, 1, 0.3, 1), opacity 260ms ease",
                }}
                className={`pointer-events-none absolute bottom-1 flex items-center ${
                  bridgeArm ? "opacity-100" : "opacity-0"
                }`}
              >
                {/* Left terminal tick */}
                <span
                  className={`h-2.5 w-px shrink-0 ${
                    bridgeIsLoss ? "bg-destructive" : "bg-primary"
                  }`}
                />
                {/* Connecting hairline */}
                <span
                  className={`h-[1.5px] flex-1 ${
                    bridgeIsLoss ? "bg-destructive/80" : "bg-primary/80"
                  }`}
                />
                {/* Centered crisp lift pill */}
                {bridgeArm ? (
                  <span
                    className={`mx-1 shrink-0 rounded-full px-1.5 py-px font-mono text-[10.5px] font-medium tabular-nums ${
                      bridgeIsLoss
                        ? "bg-card text-destructive"
                        : "bg-card text-primary"
                    }`}
                  >
                    {fmtLift(bridgeArm.relativeLiftPct)}
                  </span>
                ) : null}
                <span
                  className={`h-[1.5px] flex-1 ${
                    bridgeIsLoss ? "bg-destructive/80" : "bg-primary/80"
                  }`}
                />
                {/* Right terminal tick */}
                <span
                  className={`h-2.5 w-px shrink-0 ${
                    bridgeIsLoss ? "bg-destructive" : "bg-primary"
                  }`}
                />
              </div>
            </div>

            {/* Interval lanes with shared Control center hairline dropped vertically across all rows */}
            <div className="relative space-y-1.5">
              {/* Vertical Control baseline hairline — shares exact inset-x-2.5 with lane tracks */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-2.5 inset-y-1">
                <div
                  style={{
                    left: `${analysis.control.centerXPct}%`,
                    transition: reduced ? "none" : "left 460ms cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                  className="absolute inset-y-0 w-px border-l border-dashed border-foreground/30"
                />
              </div>

              {analysis.allArms.map((arm) => {
                const isFocused = focusedArm.id === arm.id;
                const isWinner = arm.verdict === "winner";
                const isRegression = arm.verdict === "regression";
                const isControl = arm.verdict === "control";

                const barColor = isWinner
                  ? "bg-primary"
                  : isRegression
                    ? "bg-destructive"
                    : isControl
                      ? "bg-foreground/75"
                      : "bg-muted-foreground";

                return (
                  <button
                    key={arm.id}
                    type="button"
                    aria-pressed={isFocused}
                    onClick={() => setFocusedId(arm.id)}
                    className={`block w-full cursor-pointer rounded-[12px] px-2.5 py-2 text-left transition-colors ${
                      isFocused ? "bg-muted/55" : "hover:bg-muted/35"
                    } ${INTERACTION_FOCUS}`}
                  >
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium text-foreground">{arm.label}</span>
                        {isControl ? (
                          <span className="shrink-0 text-[11px] text-muted-foreground">Baseline</span>
                        ) : arm.separated ? (
                          <span
                            className={`shrink-0 text-[11px] font-medium ${
                              isRegression ? "text-destructive" : "text-primary"
                            }`}
                          >
                            {isRegression ? "Slower" : "Winner"}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-baseline gap-2 font-mono text-[11.5px] tabular-nums">
                        <span className="text-foreground">{fmtPct(arm.rate)}</span>
                        {!isControl ? (
                          <span
                            className={
                              isRegression
                                ? "text-destructive"
                                : isWinner
                                  ? "font-medium text-primary"
                                  : "text-muted-foreground"
                            }
                          >
                            {fmtLift(arm.relativeLiftPct)}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* 3-tier density-graded hairline interval */}
                    <div className="relative mt-2 h-4 w-full overflow-x-clip">
                      {/* Tier 1: outer 99% faint density tail */}
                      <span
                        aria-hidden="true"
                        style={{
                          left: `${arm.ci99LeftPct}%`,
                          width: `${arm.ci99WidthPct}%`,
                          transition: reduced
                            ? "none"
                            : "left 460ms cubic-bezier(0.16, 1, 0.3, 1), width 460ms cubic-bezier(0.16, 1, 0.3, 1)",
                        }}
                        className={`absolute top-1/2 h-px -translate-y-1/2 rounded-full opacity-25 ${barColor}`}
                      />

                      {/* Tier 2: selected confidence level (90/95/99%) crisp 2px hairline */}
                      <span
                        aria-hidden="true"
                        style={{
                          left: `${arm.ciSelLeftPct}%`,
                          width: `${arm.ciSelWidthPct}%`,
                          transition: reduced
                            ? "none"
                            : "left 460ms cubic-bezier(0.16, 1, 0.3, 1), width 460ms cubic-bezier(0.16, 1, 0.3, 1)",
                        }}
                        className={`absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full opacity-60 ${barColor}`}
                      />

                      {/* Tier 3: inner 50% IQR dense core */}
                      <span
                        aria-hidden="true"
                        style={{
                          left: `${arm.ci50LeftPct}%`,
                          width: `${arm.ci50WidthPct}%`,
                          transition: reduced
                            ? "none"
                            : "left 460ms cubic-bezier(0.16, 1, 0.3, 1), width 460ms cubic-bezier(0.16, 1, 0.3, 1)",
                        }}
                        className={`absolute top-1/2 h-[4.5px] -translate-y-1/2 rounded-full opacity-95 ${barColor}`}
                      />

                      {/* Point estimate bead */}
                      <span
                        aria-hidden="true"
                        style={{
                          left: `${arm.centerXPct}%`,
                          transition: reduced ? "none" : "left 460ms cubic-bezier(0.16, 1, 0.3, 1)",
                        }}
                        className={`absolute top-1/2 size-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card ${barColor}`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Clean horizontal percentage axis */}
            <div className="mt-2 flex items-center justify-between px-2.5 font-mono text-[10.5px] tabular-nums text-muted-foreground/75">
              {analysis.axisTicks.map((tick, idx) => (
                <span key={idx}>{fmtPct(tick)}</span>
              ))}
            </div>
          </div>

          {/* Focused arm telemetry plate (one borderless tonal surface) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-muted/45 px-3.5 py-2.5 text-xs">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="font-medium text-foreground">{focusedArm.label}</span>
                {focusedArm.detail ? (
                  <span className="text-muted-foreground">{focusedArm.detail}</span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                <span>
                  {focusedArm.conversions.toLocaleString("en-US")} / {focusedArm.visitors.toLocaleString("en-US")}
                </span>
                <span>
                  {confidence}% CI [{fmtPct(focusedArm.ciSelected[0])} – {fmtPct(focusedArm.ciSelected[1])}]
                </span>
                {focusedArm.verdict !== "control" ? (
                  <span>p = {focusedArm.pValue < 0.001 ? "<0.001" : focusedArm.pValue.toFixed(3)}</span>
                ) : null}
              </div>
            </div>

            {bridgeArm && bridgeArm.verdict === "winner" ? (
              <button
                type="button"
                disabled={shipState === "shipping"}
                onClick={handleShip}
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                  shipState === "shipped"
                    ? "bg-card text-foreground hover:bg-accent"
                    : "bg-primary text-primary-foreground hover:opacity-92"
                } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <span className="relative flex size-3 items-center justify-center">
                  <Check aria-hidden="true" className="absolute size-3" style={interactionIcon(shipState !== "shipped", reduced)} />
                  <RotateCcw aria-hidden="true" className="absolute size-3" style={interactionIcon(shipState === "shipped", reduced)} />
                </span>
                <TextMorph>
                  {shipState === "shipped"
                    ? `Rolled out ${bridgeArm.label}`
                    : shipState === "shipping"
                      ? "Rolling out"
                      : `Ship ${bridgeArm.label}`}
                </TextMorph>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
