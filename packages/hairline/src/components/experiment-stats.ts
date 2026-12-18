// Hairline UI · experiment-bar · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* Statistical confidence interval & lift engine for ExperimentBar (zero dependencies). */

export type ConfidenceLevel = 90 | 95 | 99;

export interface ExperimentArm {
  id: string;
  label: string;
  /** Observed sample size (visitors, prompts, sessions). */
  visitors: number;
  /** Observed successes (conversions, passes, clicks). */
  conversions: number;
  /** Optional short descriptor (e.g. "Current button", "gpt-5-mini + CoT"). */
  detail?: string;
}

export type ArmVerdict = "control" | "winner" | "regression" | "inconclusive";

export interface ComputedExperimentArm {
  id: string;
  label: string;
  detail?: string;
  visitors: number;
  conversions: number;
  /** Observed conversion rate in 0..1. */
  rate: number;
  /** 99% outer density interval [lo, hi] in 0..1. */
  ci99: readonly [number, number];
  /** Active selected confidence interval [lo, hi] in 0..1. */
  ciSelected: readonly [number, number];
  /** 50% inner IQR core interval [lo, hi] in 0..1. */
  ci50: readonly [number, number];
  /** Percentage positions (0..100) along the shared axis. */
  centerXPct: number;
  ci99LeftPct: number;
  ci99WidthPct: number;
  ciSelLeftPct: number;
  ciSelWidthPct: number;
  ci50LeftPct: number;
  ci50WidthPct: number;
  /** Relative lift vs Control in percent (e.g. +14.2 or -8.4); 0 for Control. */
  relativeLiftPct: number;
  /** Two-sided p-value vs Control (1 for Control). */
  pValue: number;
  /** Statistical confidence percentage (0..99.9). */
  confidencePct: number;
  /** True when this variant's selected CI clears Control's CI AND p-value clears alpha. */
  separated: boolean;
  verdict: ArmVerdict;
}

export interface ExperimentAnalysis {
  control: ComputedExperimentArm;
  variants: ComputedExperimentArm[];
  allArms: ComputedExperimentArm[];
  axisMin: number;
  axisMax: number;
  axisTicks: number[];
  /** Best decisive arm (or closest leading variant if still inconclusive). */
  headlineArm: ComputedExperimentArm;
  overallStatus: "winner" | "regression" | "collecting";
  totalVisitors: number;
}

const Z_SCORES: Record<ConfidenceLevel, number> = {
  90: 1.64485,
  95: 1.95996,
  99: 2.57583,
};

const Z_50 = 0.67449;
const Z_99 = 2.57583;

/** Abramowitz & Stegun 7.1.26 erfc approximation (max error < 1.5e-7). */
function erfcApprox(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const ans =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t *
                      (-0.18628806 +
                        t *
                          (0.27886807 +
                            t *
                              (-1.13520398 +
                                t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? ans : 2 - ans;
}

function twoSidedPValue(p1: number, n1: number, p2: number, n2: number): number {
  if (n1 <= 0 || n2 <= 0) return 1;
  const pooled = (p1 * n1 + p2 * n2) / (n1 + n2);
  const se = Math.sqrt(Math.max(1e-12, pooled * (1 - pooled) * (1 / n1 + 1 / n2)));
  const z = Math.abs(p2 - p1) / se;
  return Math.max(0.0001, Math.min(1, erfcApprox(z / Math.SQRT2)));
}

/** Wilson score interval so small-sample bounds stay valid inside [0, 1]. */
function wilsonInterval(conversions: number, visitors: number, z: number): readonly [number, number] {
  if (visitors <= 0) return [0, 0];
  const p = Math.max(0, Math.min(1, conversions / visitors));
  const z2 = z * z;
  const denom = 1 + z2 / visitors;
  const center = (p + z2 / (2 * visitors)) / denom;
  const margin = (z * Math.sqrt((p * (1 - p)) / visitors + z2 / (4 * visitors * visitors))) / denom;
  return [Math.max(0, center - margin), Math.min(1, center + margin)];
}

export function analyzeExperiment(input: {
  control: ExperimentArm;
  variants: readonly ExperimentArm[];
  confidence: ConfidenceLevel;
  /** 0.1..1.0 multiplier simulating earlier vs full sample accumulation. */
  sampleScale?: number;
}): ExperimentAnalysis {
  const scale = Math.max(0.1, Math.min(1, input.sampleScale ?? 1));
  const zSel = Z_SCORES[input.confidence];
  const alpha = 1 - input.confidence / 100;

  const scaleArm = (arm: ExperimentArm) => {
    const visitors = Math.max(25, Math.round(arm.visitors * scale));
    const rate = arm.visitors > 0 ? arm.conversions / arm.visitors : 0;
    const conversions = Math.max(0, Math.min(visitors, Math.round(visitors * rate)));
    const exactRate = visitors > 0 ? conversions / visitors : 0;
    return {
      ...arm,
      visitors,
      conversions,
      rate: exactRate,
      ci99: wilsonInterval(conversions, visitors, Z_99),
      ciSelected: wilsonInterval(conversions, visitors, zSel),
      ci50: wilsonInterval(conversions, visitors, Z_50),
    };
  };

  const ctrlScaled = scaleArm(input.control);
  const varScaled = input.variants.map(scaleArm);

  // Determine shared horizontal axis bounds across all 99% whiskers
  let rawMin = ctrlScaled.ci99[0];
  let rawMax = ctrlScaled.ci99[1];
  for (const v of varScaled) {
    if (v.ci99[0] < rawMin) rawMin = v.ci99[0];
    if (v.ci99[1] > rawMax) rawMax = v.ci99[1];
  }
  const span = Math.max(0.012, rawMax - rawMin);
  const pad = span * 0.1;
  const axisMin = Math.max(0, rawMin - pad);
  const axisMax = Math.min(1, rawMax + pad);
  const axisSpan = Math.max(0.005, axisMax - axisMin);

  const toPct = (rate: number) => Math.max(0, Math.min(100, ((rate - axisMin) / axisSpan) * 100));

  const projectArm = (
    scaled: ReturnType<typeof scaleArm>,
    isControl: boolean,
  ): ComputedExperimentArm => {
    const c99L = toPct(scaled.ci99[0]);
    const c99R = toPct(scaled.ci99[1]);
    const cSelL = toPct(scaled.ciSelected[0]);
    const cSelR = toPct(scaled.ciSelected[1]);
    const c50L = toPct(scaled.ci50[0]);
    const c50R = toPct(scaled.ci50[1]);

    if (isControl) {
      return {
        ...scaled,
        centerXPct: toPct(scaled.rate),
        ci99LeftPct: c99L,
        ci99WidthPct: Math.max(0.8, c99R - c99L),
        ciSelLeftPct: cSelL,
        ciSelWidthPct: Math.max(0.8, cSelR - cSelL),
        ci50LeftPct: c50L,
        ci50WidthPct: Math.max(0.6, c50R - c50L),
        relativeLiftPct: 0,
        pValue: 1,
        confidencePct: 0,
        separated: false,
        verdict: "control",
      };
    }

    const relativeLiftPct = ctrlScaled.rate > 0 ? ((scaled.rate - ctrlScaled.rate) / ctrlScaled.rate) * 100 : 0;
    const pValue = twoSidedPValue(ctrlScaled.rate, ctrlScaled.visitors, scaled.rate, scaled.visitors);
    const confidencePct = Math.min(99.9, Math.max(0, (1 - pValue) * 100));

    // Visual interval clearance + statistical p-value confirmation
    const clearAbove = scaled.ciSelected[0] > ctrlScaled.ciSelected[1] && pValue < alpha;
    const clearBelow = scaled.ciSelected[1] < ctrlScaled.ciSelected[0] && pValue < alpha;
    const separated = clearAbove || clearBelow;
    const verdict: ArmVerdict = clearAbove ? "winner" : clearBelow ? "regression" : "inconclusive";

    return {
      ...scaled,
      centerXPct: toPct(scaled.rate),
      ci99LeftPct: c99L,
      ci99WidthPct: Math.max(0.8, c99R - c99L),
      ciSelLeftPct: cSelL,
      ciSelWidthPct: Math.max(0.8, cSelR - cSelL),
      ci50LeftPct: c50L,
      ci50WidthPct: Math.max(0.6, c50R - c50L),
      relativeLiftPct,
      pValue,
      confidencePct,
      separated,
      verdict,
    };
  };

  const control = projectArm(ctrlScaled, true);
  const variants = varScaled.map((v) => projectArm(v, false));
  const allArms = [control, ...variants];

  const winners = variants.filter((v) => v.verdict === "winner").sort((a, b) => b.relativeLiftPct - a.relativeLiftPct);
  const regressions = variants
    .filter((v) => v.verdict === "regression")
    .sort((a, b) => a.relativeLiftPct - b.relativeLiftPct);

  const headlineArm =
    winners[0] ??
    regressions[0] ??
    [...variants].sort((a, b) => Math.abs(b.relativeLiftPct) - Math.abs(a.relativeLiftPct))[0] ??
    control;

  const overallStatus = winners.length > 0 ? "winner" : regressions.length > 0 ? "regression" : "collecting";

  const tickCount = 4;
  const axisTicks = Array.from({ length: tickCount }, (_, i) => axisMin + (axisSpan * i) / (tickCount - 1));
  const totalVisitors = allArms.reduce((acc, arm) => acc + arm.visitors, 0);

  return {
    control,
    variants,
    allArms,
    axisMin,
    axisMax,
    axisTicks,
    headlineArm,
    overallStatus,
    totalVisitors,
  };
}
