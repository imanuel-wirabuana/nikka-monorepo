// Hairline UI · model-fallback · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

export type FallbackHopStatus = "queued" | "trying" | "answered" | "timeout" | "rate-limit" | "error";

export interface FallbackHop {
  id: string;
  model: string;
  provider: string;
  /** Role caption (e.g. "Primary", "Fallback 1"). Derived automatically if omitted. */
  role?: string;
  status: FallbackHopStatus;
  /** Concise reason or result shown under the model name (e.g. "No reply in 8 s", "142 tok/s"). */
  reason: string;
  /** Elapsed latency spent on this hop in milliseconds. */
  latencyMs?: number;
  /** Optional HTTP status code (e.g. 429, 504, 200). */
  httpStatus?: number;
  /** Optional region or endpoint shown when inspecting the hop. */
  endpoint?: string;
  /** Optional request/trace ID or error detail shown inline. */
  detail?: string;
}

export interface FallbackMetrics {
  totalMs: number;
  addedMs: number;
  fallbacksCount: number;
  answeredHop: FallbackHop | null;
  tryingHop: FallbackHop | null;
  allFailed: boolean;
}

export function isFailedHop(status: FallbackHopStatus): boolean {
  return status === "timeout" || status === "rate-limit" || status === "error";
}

export function formatHopLatency(ms: number): string {
  const safe = Math.max(0, ms);
  if (safe < 1000) return `${Math.round(safe)} ms`;
  return `${(safe / 1000).toFixed(1)} s`;
}

export function computeFallbackMetrics(hops: readonly FallbackHop[]): FallbackMetrics {
  let totalMs = 0;
  let addedMs = 0;
  let fallbacksCount = 0;
  let answeredHop: FallbackHop | null = null;
  let tryingHop: FallbackHop | null = null;

  for (let i = 0; i < hops.length; i++) {
    const hop = hops[i];
    const ms = Math.max(0, hop.latencyMs ?? 0);
    totalMs += ms;
    if (isFailedHop(hop.status)) {
      addedMs += ms;
    }
    if (hop.status === "answered" && !answeredHop) {
      answeredHop = hop;
      fallbacksCount = i;
    }
    if (hop.status === "trying" && !tryingHop) {
      tryingHop = hop;
      fallbacksCount = i;
    }
  }

  const allFailed = hops.length > 0 && hops.every((h) => isFailedHop(h.status));
  if (allFailed) fallbacksCount = Math.max(0, hops.length - 1);

  return {
    totalMs,
    addedMs,
    fallbacksCount,
    answeredHop,
    tryingHop,
    allFailed,
  };
}
