// Hairline UI · cohort-lens · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* Pure layout & curve geometry engine for CohortLens (Grid <-> Curves spatial morph). */

export type CohortViewMode = "grid" | "curves";

export interface CohortRow {
  id: string;
  /** Short cohort label on the left rail (e.g. "Oct 06", "Jan"). */
  label: string;
  /** Initial cohort size (e.g. 1420 users). */
  size: number;
  /** Retention percentages (0..100) per period; null marks future periods not yet elapsed. */
  values: readonly (number | null)[];
  /** Optional annotation shown when inspecting this cohort. */
  note?: string;
}

export interface CohortCellGeometry {
  key: string;
  cohortId: string;
  cohortLabel: string;
  cohortSize: number;
  cohortIndex: number;
  periodIndex: number;
  periodLabel: string;
  value: number;
  color: string;
  /** Center X in 0..100 percentage of plot canvas width. */
  centerXPct: number;
  /** Center Y in 0..100 percentage of plot canvas height (switches between grid row and retention height). */
  centerYPct: number;
  /** Grid-mode cell width in percentage of plot canvas width. */
  gridWidthPct: number;
  /** Grid-mode cell height in percentage of plot canvas height. */
  gridHeightPct: number;
  /** Curve-mode Y coordinate in 0..100 percentage space (used for SVG alignment). */
  curveYPct: number;
  /** Normalized 0..1 intensity for grid heatmap shading. */
  intensity: number;
}

export interface CohortSeriesGeometry {
  id: string;
  label: string;
  size: number;
  note?: string;
  color: string;
  rowCenterYPct: number;
  rowHeightPct: number;
  /** Smooth SVG path in viewBox "0 0 1000 400" coordinate space. */
  svgPath: string;
  /** Last observed non-null retention value and period index. */
  latestValue: number;
  latestPeriodIndex: number;
  /** Retention at the focal comparison period (or null if cohort hasn't reached it yet). */
  focusValue: number | null;
}

export interface CohortLensLayout {
  cells: CohortCellGeometry[];
  series: CohortSeriesGeometry[];
  periodAverages: (number | null)[];
  focusPeriodIndex: number;
  focusAverage: number;
  totalUsers: number;
  colWidthPct: number;
  rowHeightPct: number;
}

export const COHORT_COLORS = [
  "var(--chart-1)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-2)",
  "var(--chart-5)",
] as const;

const CURVE_PAD_TOP = 7;
const CURVE_PAD_BOTTOM = 7;
const SVG_W = 1000;
const SVG_H = 400;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function retentionToCurveYPct(value: number): number {
  const clamped = clamp(value, 0, 100);
  const usable = 100 - CURVE_PAD_TOP - CURVE_PAD_BOTTOM;
  return CURVE_PAD_TOP + ((100 - clamped) / 100) * usable;
}

/** Monotone cubic Hermite spline (Fritsch-Carlson) so retention curves never overshoot 0% or 100%. */
function buildMonotonePath(pts: readonly { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} L${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
  }

  const n = pts.length;
  const dx: number[] = [];
  const dy: number[] = [];
  const slopes: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1].x - pts[i].x);
    dy.push(pts[i + 1].y - pts[i].y);
    slopes.push(dx[i] === 0 ? 0 : dy[i] / dx[i]);
  }

  const tangents: number[] = new Array(n).fill(0);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const t = 3 / h;
        tangents[i] = t * a * slopes[i];
        tangents[i + 1] = t * b * slopes[i];
      }
    }
  }

  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const segDx = dx[i] / 3;
    const c1x = pts[i].x + segDx;
    const c1y = pts[i].y + tangents[i] * segDx;
    const c2x = pts[i + 1].x - segDx;
    const c2y = pts[i + 1].y - tangents[i + 1] * segDx;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${pts[i + 1].x.toFixed(1)},${pts[i + 1].y.toFixed(1)}`;
  }
  return d;
}

export function computeCohortLayout(
  cohorts: readonly CohortRow[],
  periods: readonly string[],
  mode: CohortViewMode,
  preferredFocusPeriod?: number,
): CohortLensLayout {
  const rowCount = Math.max(1, cohorts.length);
  const colCount = Math.max(1, periods.length);
  const colWidthPct = 100 / colCount;
  const rowHeightPct = 100 / rowCount;

  // Period averages across cohorts with non-null data
  const periodAverages: (number | null)[] = periods.map((_, colIdx) => {
    let sum = 0;
    let count = 0;
    for (const c of cohorts) {
      const v = c.values[colIdx];
      if (typeof v === "number") {
        sum += v;
        count++;
      }
    }
    return count > 0 ? Math.round((sum / count) * 10) / 10 : null;
  });

  // Pick a meaningful focal comparison period (prefer caller hint, otherwise mid-late period with >=2 cohorts)
  let focusPeriodIndex = 0;
  if (
    preferredFocusPeriod !== undefined &&
    preferredFocusPeriod >= 0 &&
    preferredFocusPeriod < colCount &&
    periodAverages[preferredFocusPeriod] !== null
  ) {
    focusPeriodIndex = preferredFocusPeriod;
  } else {
    const candidate = Math.min(colCount - 1, Math.max(1, Math.floor(colCount * 0.65)));
    for (let i = candidate; i >= 0; i--) {
      const nonNull = cohorts.reduce((acc, c) => acc + (typeof c.values[i] === "number" ? 1 : 0), 0);
      if (nonNull >= 2 || i === 0) {
        focusPeriodIndex = i;
        break;
      }
    }
  }

  const cells: CohortCellGeometry[] = [];
  const series: CohortSeriesGeometry[] = [];
  let totalUsers = 0;

  cohorts.forEach((cohort, rowIdx) => {
    totalUsers += cohort.size;
    const color = COHORT_COLORS[rowIdx % COHORT_COLORS.length];
    const rowCenterYPct = (rowIdx + 0.5) * rowHeightPct;
    const svgPts: { x: number; y: number }[] = [];
    let latestValue = 0;
    let latestPeriodIndex = 0;

    periods.forEach((periodLabel, colIdx) => {
      const raw = cohort.values[colIdx];
      if (typeof raw !== "number") return;

      const value = clamp(raw, 0, 100);
      const centerXPct = (colIdx + 0.5) * colWidthPct;
      const curveYPct = retentionToCurveYPct(value);

      latestValue = value;
      latestPeriodIndex = colIdx;

      svgPts.push({
        x: (centerXPct / 100) * SVG_W,
        y: (curveYPct / 100) * SVG_H,
      });

      cells.push({
        key: `${cohort.id}-${colIdx}`,
        cohortId: cohort.id,
        cohortLabel: cohort.label,
        cohortSize: cohort.size,
        cohortIndex: rowIdx,
        periodIndex: colIdx,
        periodLabel,
        value,
        color,
        centerXPct,
        centerYPct: mode === "curves" ? curveYPct : rowCenterYPct,
        gridWidthPct: colWidthPct,
        gridHeightPct: rowHeightPct,
        curveYPct,
        intensity: clamp(value / 100, 0.06, 1),
      });
    });

    const focusRaw = cohort.values[focusPeriodIndex];
    series.push({
      id: cohort.id,
      label: cohort.label,
      size: cohort.size,
      note: cohort.note,
      color,
      rowCenterYPct,
      rowHeightPct,
      svgPath: buildMonotonePath(svgPts),
      latestValue,
      latestPeriodIndex,
      focusValue: typeof focusRaw === "number" ? focusRaw : null,
    });
  });

  return {
    cells,
    series,
    periodAverages,
    focusPeriodIndex,
    focusAverage: periodAverages[focusPeriodIndex] ?? 0,
    totalUsers,
    colWidthPct,
    rowHeightPct,
  };
}
