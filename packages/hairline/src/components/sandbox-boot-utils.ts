// Hairline UI · sandbox-boot · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

export type SandboxStageStatus = "pending" | "running" | "done" | "skipped" | "failed";
export type SandboxStageKind = "container" | "clone" | "setup" | "network" | "ready";

export interface SandboxBootStage {
  id: string;
  kind: SandboxStageKind;
  label: string;
  detail: string;
  status: SandboxStageStatus;
  /** Final or current stage duration in seconds. */
  durationSec?: number;
  /** Relative width share on the continuous boot ribbon (default 1). */
  weight?: number;
  /** Non-zero exit code when a setup stage fails. */
  exitCode?: number;
  /** Stage output lines shown when live, failed or inspected. */
  logs?: readonly string[];
}

export interface SandboxNetworkPolicy {
  /** True once setup finishes and outbound internet is cut off. */
  locked: boolean;
  /** Domains still reachable after internet cutoff. */
  allowedDomains: readonly string[];
}

export interface BootMetrics {
  isBooting: boolean;
  isReady: boolean;
  isFailed: boolean;
  completedCount: number;
  totalCount: number;
  activeStage: SandboxBootStage | null;
  failedStage: SandboxBootStage | null;
  savedSec: number;
  savedPct: number;
  actualBarPct: number;
  baselineMarkerPct: number | null;
}

export function formatBootDuration(seconds: number): string {
  const safe = Math.max(0, seconds);
  if (safe < 10) return `${safe.toFixed(1)} s`;
  if (safe < 60) return `${Math.round(safe)} s`;
  const mins = Math.floor(safe / 60);
  const rem = Math.round(safe % 60);
  if (rem === 0) return `${mins}m`;
  return `${mins}m ${String(rem).padStart(2, "0")}s`;
}

export function computeBootMetrics(
  stages: readonly SandboxBootStage[],
  elapsedSec: number,
  baselineSec?: number,
): BootMetrics {
  const failedStage = stages.find((s) => s.status === "failed") ?? null;
  const activeStage = stages.find((s) => s.status === "running") ?? null;
  const completedCount = stages.filter((s) => s.status === "done" || s.status === "skipped").length;
  const totalCount = stages.length;
  const isFailed = failedStage !== null;
  const isReady = !isFailed && totalCount > 0 && completedCount === totalCount;
  const isBooting = !isFailed && !isReady;

  const base = baselineSec && baselineSec > 0 ? baselineSec : 0;
  const savedSec = base > 0 ? Math.max(0, base - elapsedSec) : 0;
  const savedPct = base > 0 ? Math.round((savedSec / base) * 100) : 0;

  const maxScale = Math.max(base, elapsedSec, 1);
  const actualBarPct = Math.min(100, Math.max(elapsedSec > 0 ? 3 : 0, (elapsedSec / maxScale) * 100));
  const baselineMarkerPct = base > 0 && elapsedSec > base ? Math.round((base / maxScale) * 100) : null;

  return {
    isBooting,
    isReady,
    isFailed,
    completedCount,
    totalCount,
    activeStage,
    failedStage,
    savedSec,
    savedPct,
    actualBarPct,
    baselineMarkerPct,
  };
}
