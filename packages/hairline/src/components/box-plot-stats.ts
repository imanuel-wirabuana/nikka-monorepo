// Hairline UI · box-plot · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* Pure Tukey quartile statistics & deterministic beeswarm jitter engine for BoxPlot. */

export type BoxPlotViewMode = "summary" | "overlay" | "samples";

export interface BoxPlotGroup {
  id: string;
  label: string;
  /** Optional short descriptor (e.g. "28 samples", "p99 312ms"). */
  detail?: string;
  /** Raw numeric observations used to compute exact quartiles, whiskers, outliers & beeswarm dots. */
  values: readonly number[];
  /** Optional index into --chart-1..5 tokens. */
  colorIndex?: number;
}

export interface PositionedSample {
  id: string;
  value: number;
  xPct: number;
  /** Deterministic vertical offset in -1..+1 fraction of lane half-height. */
  jitterY: number;
  isOutlier: boolean;
}

export interface ComputedBoxGroup {
  id: string;
  label: string;
  detail?: string;
  color: string;
  count: number;
  min: number;
  whiskerLow: number;
  q1: number;
  median: number;
  q3: number;
  whiskerHigh: number;
  max: number;
  iqr: number;
  mean: number;
  outlierCount: number;
  whiskerLowPct: number;
  q1Pct: number;
  medianPct: number;
  q3Pct: number;
  whiskerHighPct: number;
  samples: PositionedSample[];
}

export interface BoxPlotAnalysis {
  groups: ComputedBoxGroup[];
  axisMin: number;
  axisMax: number;
  axisTicks: number[];
  totalSamples: number;
  referencePct: number | null;
}

export const BOX_PLOT_COLORS = [
  "var(--chart-1)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-2)",
  "var(--chart-5)",
] as const;

function quantile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1];
  return next !== undefined ? sorted[base] + rest * (next - sorted[base]) : sorted[base];
}

/** Deterministic golden-ratio / Halton-like signed jitter in [-0.85, 0.85] for clean beeswarm spread. */
function deterministicBeeswarmOffsets(xs: readonly number[]): number[] {
  const n = xs.length;
  const offsets = new Array<number>(n).fill(0);
  // Track placed points (xPct, yNorm) and pack each dot near 0 while avoiding overlap
  const placed: { x: number; y: number }[] = [];
  const xRadius = 2.1;
  const yStep = 0.24;

  for (let i = 0; i < n; i++) {
    const x = xs[i];
    // Try candidate y slots alternating above and below centerline
    const candidates = [0, 1, -1, 2, -2, 3, -3, 3.6, -3.6].map((k) => k * yStep);
    let bestY = 0;
    let bestPenalty = Infinity;

    for (const cy of candidates) {
      let penalty = Math.abs(cy) * 0.15;
      for (const p of placed) {
        const dx = (x - p.x) / xRadius;
        const dy = (cy - p.y) / 0.28;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1.15) penalty += 10 / Math.max(0.05, d2);
      }
      if (penalty < bestPenalty) {
        bestPenalty = penalty;
        bestY = cy;
      }
    }
    const clamped = Math.max(-0.88, Math.min(0.88, bestY));
    offsets[i] = clamped;
    placed.push({ x, y: clamped });
  }
  return offsets;
}

export function analyzeBoxPlot(
  groups: readonly BoxPlotGroup[],
  referenceValue?: number,
): BoxPlotAnalysis {
  let rawMin = Infinity;
  let rawMax = -Infinity;
  let totalSamples = 0;

  for (const g of groups) {
    totalSamples += g.values.length;
    for (const v of g.values) {
      if (v < rawMin) rawMin = v;
      if (v > rawMax) rawMax = v;
    }
  }
  if (referenceValue !== undefined) {
    if (referenceValue < rawMin) rawMin = referenceValue;
    if (referenceValue > rawMax) rawMax = referenceValue;
  }
  if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax)) {
    rawMin = 0;
    rawMax = 100;
  }

  const span = Math.max(1, rawMax - rawMin);
  const pad = span * 0.06;
  const axisMin = Math.max(0, rawMin >= 0 ? Math.floor(rawMin - pad) : rawMin - pad);
  const axisMax = rawMax + pad;
  const axisSpan = Math.max(1e-6, axisMax - axisMin);
  const toPct = (v: number) => Math.max(0, Math.min(100, ((v - axisMin) / axisSpan) * 100));

  const computedGroups: ComputedBoxGroup[] = groups.map((group, idx) => {
    const sorted = [...group.values].sort((a, b) => a - b);
    const count = sorted.length;
    const min = sorted[0] ?? 0;
    const max = sorted[count - 1] ?? 0;
    const q1 = quantile(sorted, 0.25);
    const median = quantile(sorted, 0.5);
    const q3 = quantile(sorted, 0.75);
    const iqr = Math.max(0, q3 - q1);
    const mean = count > 0 ? sorted.reduce((acc, v) => acc + v, 0) / count : 0;

    // Standard Tukey 1.5 * IQR fences
    const lowFence = q1 - 1.5 * iqr;
    const highFence = q3 + 1.5 * iqr;

    let whiskerLow = min;
    let whiskerHigh = max;
    for (const v of sorted) {
      if (v >= lowFence) {
        whiskerLow = v;
        break;
      }
    }
    for (let i = count - 1; i >= 0; i--) {
      if (sorted[i] <= highFence) {
        whiskerHigh = sorted[i];
        break;
      }
    }

    const xs = sorted.map(toPct);
    const ys = deterministicBeeswarmOffsets(xs);

    let outlierCount = 0;
    const samples: PositionedSample[] = sorted.map((v, si) => {
      const isOutlier = v < whiskerLow || v > whiskerHigh;
      if (isOutlier) outlierCount++;
      return {
        id: `${group.id}-${si}`,
        value: v,
        xPct: xs[si],
        jitterY: isOutlier ? 0 : ys[si],
        isOutlier,
      };
    });

    const colorIdx = group.colorIndex !== undefined ? group.colorIndex : idx;

    return {
      id: group.id,
      label: group.label,
      detail: group.detail,
      color: BOX_PLOT_COLORS[Math.abs(colorIdx) % BOX_PLOT_COLORS.length],
      count,
      min,
      whiskerLow,
      q1,
      median,
      q3,
      whiskerHigh,
      max,
      iqr,
      mean,
      outlierCount,
      whiskerLowPct: toPct(whiskerLow),
      q1Pct: toPct(q1),
      medianPct: toPct(median),
      q3Pct: toPct(q3),
      whiskerHighPct: toPct(whiskerHigh),
      samples,
    };
  });

  const tickCount = 5;
  const axisTicks = Array.from({ length: tickCount }, (_, i) => axisMin + (axisSpan * i) / (tickCount - 1));

  return {
    groups: computedGroups,
    axisMin,
    axisMax,
    axisTicks,
    totalSamples,
    referencePct: referenceValue !== undefined ? toPct(referenceValue) : null,
  };
}
