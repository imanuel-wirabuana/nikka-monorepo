// Hairline UI · eval-grid · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

export type EvalCellStatus = "pending" | "running" | "done";

export interface EvalRubricCriterion {
  label: string;
  score: number;
  passed: boolean;
}

export interface EvalCellResult {
  status: EvalCellStatus;
  /** Grader score from 0 to 1 once done. */
  score?: number;
  passed?: boolean;
  /** Short model answer excerpt for inline inspection. */
  output?: string;
  /** Grader explanation or failing assertion. */
  reason?: string;
  rubric?: readonly EvalRubricCriterion[];
  latencyMs?: number;
}

export interface EvalSetup {
  id: string;
  name: string;
  caption?: string;
}

export interface EvalCase {
  id: string;
  prompt: string;
  group?: string;
  /** Results keyed by setup ID. */
  results: Readonly<Record<string, EvalCellResult>>;
}

export type EvalFilter = "all" | "regressions" | "fails";

export interface SetupSummary {
  setupId: string;
  completed: number;
  passed: number;
  total: number;
  passRatePct: number;
  meanScore: number | null;
  meanDelta: number | null;
  regressionCount: number;
  failCount: number;
}

export function isCellRegression(
  cell: EvalCellResult | undefined,
  baseline: EvalCellResult | undefined,
  threshold = 0.05,
): boolean {
  if (!cell || !baseline) return false;
  if (cell.status !== "done" || baseline.status !== "done") return false;
  if (baseline.passed && cell.passed === false) return true;
  if (cell.score !== undefined && baseline.score !== undefined) {
    return baseline.score - cell.score >= threshold;
  }
  return false;
}

export function computeEvalSummaries(
  cases: readonly EvalCase[],
  setups: readonly EvalSetup[],
  baselineId: string,
  regressionThreshold = 0.05,
): {
  bySetup: Record<string, SetupSummary>;
  totalRegressions: number;
  totalFails: number;
} {
  const bySetup: Record<string, SetupSummary> = {};
  let baselineMean: number | null = null;

  // Compute baseline mean first so other setups can derive meanDelta cleanly
  {
    let sum = 0;
    let count = 0;
    for (const c of cases) {
      const r = c.results[baselineId];
      if (r?.status === "done" && r.score !== undefined) {
        sum += r.score;
        count++;
      }
    }
    baselineMean = count > 0 ? sum / count : null;
  }

  let totalRegressions = 0;
  let totalFails = 0;

  for (const setup of setups) {
    let completed = 0;
    let passed = 0;
    let sum = 0;
    let scoreCount = 0;
    let regressionCount = 0;
    let failCount = 0;

    for (const c of cases) {
      const cell = c.results[setup.id];
      const base = c.results[baselineId];
      if (cell?.status === "done") {
        completed++;
        if (cell.passed) passed++;
        else failCount++;
        if (cell.score !== undefined) {
          sum += cell.score;
          scoreCount++;
        }
        if (setup.id !== baselineId && isCellRegression(cell, base, regressionThreshold)) {
          regressionCount++;
        }
      }
    }

    const meanScore = scoreCount > 0 ? sum / scoreCount : null;
    const meanDelta =
      setup.id !== baselineId && meanScore !== null && baselineMean !== null
        ? meanScore - baselineMean
        : null;

    bySetup[setup.id] = {
      setupId: setup.id,
      completed,
      passed,
      total: cases.length,
      passRatePct: completed > 0 ? Math.round((passed / completed) * 100) : 0,
      meanScore,
      meanDelta,
      regressionCount,
      failCount,
    };
  }

  // Case-level filter counts
  for (const c of cases) {
    const base = c.results[baselineId];
    const hasReg = setups.some(
      (s) => s.id !== baselineId && isCellRegression(c.results[s.id], base, regressionThreshold),
    );
    const hasFail = setups.some((s) => c.results[s.id]?.status === "done" && c.results[s.id]?.passed === false);
    if (hasReg) totalRegressions++;
    if (hasFail) totalFails++;
  }

  return { bySetup, totalRegressions, totalFails };
}
