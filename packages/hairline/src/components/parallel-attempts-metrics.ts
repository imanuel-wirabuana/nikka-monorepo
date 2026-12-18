// Hairline UI · parallel-attempts · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

export type ParallelAttemptStatus = "running" | "done" | "failed" | "cancelled";

export interface ParallelAttemptFile {
  path: string;
  added: number;
  removed: number;
}

export interface ParallelAttempt {
  id: string;
  model: string;
  status: ParallelAttemptStatus;
  /** Current step number while running (1-indexed). */
  step?: number;
  /** Total planned steps while running. */
  totalSteps?: number;
  /** Present-tense activity while running, or concise approach summary when finished. */
  activity: string;
  /** Elapsed or final duration in seconds. */
  durationSec: number;
  /** Cost spent on this attempt in USD. */
  costUsd?: number;
  files: readonly ParallelAttemptFile[];
  testsPassed?: number;
  testsTotal?: number;
  /** First failing test name when a suite fails. */
  failedTest?: string;
  /** Optional plain-English note shown when inspecting the attempt. */
  note?: string;
}

export type ParallelFactKey = "fastest" | "smallest-diff" | "all-tests";

export interface AttemptFacts {
  fastestIds: Set<string>;
  fastestSec: number | null;
  smallestDiffIds: Set<string>;
  smallestChurn: number | null;
  allTestsIds: Set<string>;
  maxChurn: number;
  totalCostUsd: number;
  runningCount: number;
  doneCount: number;
  failedCount: number;
  cancelledCount: number;
}

export function attemptDiffTotals(attempt: ParallelAttempt) {
  let added = 0;
  let removed = 0;
  for (const file of attempt.files) {
    added += Math.max(0, file.added);
    removed += Math.max(0, file.removed);
  }
  return { added, removed, total: added + removed };
}

/**
 * Derive objective comparison facts strictly from finished (`done`) attempts.
 * Failed, cancelled and in-progress attempts are never ranked.
 */
export function computeAttemptFacts(attempts: readonly ParallelAttempt[]): AttemptFacts {
  const done = attempts.filter((a) => a.status === "done");
  const fastestIds = new Set<string>();
  const smallestDiffIds = new Set<string>();
  const allTestsIds = new Set<string>();

  let fastestSec: number | null = null;
  let smallestChurn: number | null = null;
  let maxChurn = 1;
  let totalCostUsd = 0;
  let runningCount = 0;
  let failedCount = 0;
  let cancelledCount = 0;

  for (const a of attempts) {
    if (a.status === "running") runningCount++;
    else if (a.status === "failed") failedCount++;
    else if (a.status === "cancelled") cancelledCount++;
    totalCostUsd += a.costUsd ?? 0;
    const { total } = attemptDiffTotals(a);
    if (total > maxChurn) maxChurn = total;
  }

  for (const a of done) {
    if (fastestSec === null || a.durationSec < fastestSec) {
      fastestSec = a.durationSec;
    }
    const { total } = attemptDiffTotals(a);
    if (a.files.length > 0 && (smallestChurn === null || total < smallestChurn)) {
      smallestChurn = total;
    }
    if (a.testsTotal !== undefined && a.testsTotal > 0 && a.testsPassed === a.testsTotal) {
      allTestsIds.add(a.id);
    }
  }

  for (const a of done) {
    if (fastestSec !== null && a.durationSec === fastestSec) {
      fastestIds.add(a.id);
    }
    const { total } = attemptDiffTotals(a);
    if (smallestChurn !== null && a.files.length > 0 && total === smallestChurn) {
      smallestDiffIds.add(a.id);
    }
  }

  return {
    fastestIds,
    fastestSec,
    smallestDiffIds,
    smallestChurn,
    allTestsIds,
    maxChurn,
    totalCostUsd,
    runningCount,
    doneCount: done.length,
    failedCount,
    cancelledCount,
  };
}

export function formatAttemptDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${String(rem).padStart(2, "0")}s`;
}

export function formatAttemptCost(usd: number): string {
  return `$${usd.toFixed(2)}`;
}
