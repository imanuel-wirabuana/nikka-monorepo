// Hairline UI · task-confidence · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

export type ConfidenceTier = "assessing" | "low" | "medium" | "high";
export type CheckpointSignal = "checking" | "clear" | "risk" | "blocker";

export interface ConfidenceCheckpoint {
  id: string;
  label: string;
  detail: string;
  signal: CheckpointSignal;
  /** Optional inline fix button label (e.g. "Connect OAuth", "Use test key"). */
  fixLabel?: string;
  /** Optional explanation of why this checkpoint lowered confidence. */
  dropReason?: string;
}

export interface ConfidenceSummary {
  tier: ConfidenceTier;
  tierIndex: number; // 0 = assessing, 1 = low, 2 = medium, 3 = high
  peakIndex: number; // Highest tier reached before any risk/blocker drop
  droppedFrom: "high" | "medium" | null;
  dropReason: string | null;
  clearCount: number;
  riskCount: number;
  blockerCount: number;
  checkingCount: number;
  canStart: boolean;
}

export function deriveTaskConfidence(
  checkpoints: readonly ConfidenceCheckpoint[],
  overrideTier?: ConfidenceTier,
): ConfidenceSummary {
  let clearCount = 0;
  let riskCount = 0;
  let blockerCount = 0;
  let checkingCount = 0;
  let firstDrop: ConfidenceCheckpoint | null = null;

  for (const cp of checkpoints) {
    if (cp.signal === "clear") clearCount++;
    else if (cp.signal === "risk") {
      riskCount++;
      if (!firstDrop) firstDrop = cp;
    } else if (cp.signal === "blocker") {
      blockerCount++;
      firstDrop = cp;
    } else {
      checkingCount++;
    }
  }

  let tier: ConfidenceTier;
  if (overrideTier) {
    tier = overrideTier;
  } else if (checkingCount > 0 && clearCount + riskCount + blockerCount < checkpoints.length) {
    tier = "assessing";
  } else if (blockerCount > 0) {
    tier = "low";
  } else if (riskCount > 0) {
    tier = "medium";
  } else {
    tier = "high";
  }

  const tierToIndex = (t: ConfidenceTier) => (t === "high" ? 3 : t === "medium" ? 2 : t === "low" ? 1 : 0);
  const tierIndex = tierToIndex(tier);

  // If any checkpoint already cleared before a risk/blocker pulled confidence down, preserve the lost peak slot as a dashed ghost
  const hadClearBeforeDrop = clearCount > 0 && (riskCount > 0 || blockerCount > 0);
  const peakIndex = tier === "assessing" ? 0 : hadClearBeforeDrop ? 3 : tierIndex;
  const droppedFrom: "high" | "medium" | null =
    peakIndex > tierIndex && tierIndex > 0 ? (peakIndex === 3 ? "high" : "medium") : null;

  return {
    tier,
    tierIndex,
    peakIndex,
    droppedFrom,
    dropReason: firstDrop ? (firstDrop.dropReason ?? firstDrop.detail) : null,
    clearCount,
    riskCount,
    blockerCount,
    checkingCount,
    canStart: tier === "high" || tier === "medium",
  };
}
