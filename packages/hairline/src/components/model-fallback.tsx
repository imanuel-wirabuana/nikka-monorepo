// Hairline UI · model-fallback · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, ChevronDown, Clock, RotateCw, TriangleAlert, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeFallbackMetrics,
  formatHopLatency,
  isFailedHop,
  type FallbackHop,
  type FallbackHopStatus,
} from "./model-fallback-metrics";
import { INTERACTION_FOCUS, INTERACTION_PRESS } from "./ui-interaction-motion";

export { computeFallbackMetrics, formatHopLatency, isFailedHop } from "./model-fallback-metrics";
export type { FallbackHop, FallbackHopStatus, FallbackMetrics } from "./model-fallback-metrics";

/* ─────────────────────────────────────────────────────────
 * MODEL FALLBACK: failover chain & proportional latency bar
 *
 *   hierarchy  open request header with big rolling total
 *              latency and honest failover overhead over one
 *              proportional hairline latency rail and clean
 *              borderless hop rows — zero boxed icons or rules
 *   signature  clickable latency rail scales every hop's real
 *              millisecond share (hatched timeouts, amber 429s,
 *              breathing primary trying, solid ink answer) and
 *              opens per-hop HTTP/trace payloads inline
 *   stillness  header controls (Retry) stay pinned above hops
 *              so live failover updates never shift buttons
 * ───────────────────────────────────────────────────────── */

export interface ModelFallbackProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Short request description shown at the top. */
  task: string;
  hops: readonly FallbackHop[];
  /** Optional retry handler pinned cleanly in the header. */
  onRetry?: () => void | Promise<unknown>;
}

const SEC_1DEC: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

const HATCH_TIMEOUT: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent 0px, transparent 3px, color-mix(in oklab, var(--destructive) 42%, transparent) 3px, color-mix(in oklab, var(--destructive) 42%, transparent) 4.5px)",
};

function HopGlyph({ status }: { status: FallbackHopStatus }) {
  if (status === "trying") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
        <span className="size-3.5 rounded-full border-[1.5px] border-border border-t-primary animate-spin motion-reduce:animate-none" />
      </span>
    );
  }
  if (status === "answered") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
        <Check className="size-2.5 stroke-[2.75]" />
      </span>
    );
  }
  if (status === "timeout") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-destructive">
        <Clock className="size-3.5" />
      </span>
    );
  }
  if (status === "rate-limit") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-amber-600 dark:text-amber-400">
        <TriangleAlert className="size-3.5" />
      </span>
    );
  }
  if (status === "error") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
        <X className="size-2.5 stroke-[2.75]" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
      <span className="size-1.5 rounded-full bg-muted-foreground/35" />
    </span>
  );
}

function statusPillLabel(status: FallbackHopStatus): string {
  if (status === "timeout") return "Timed out";
  if (status === "rate-limit") return "Rate limit";
  if (status === "error") return "Error";
  if (status === "trying") return "Trying";
  if (status === "answered") return "Answered";
  return "Next";
}

export function ModelFallback({ task, hops, onRetry, className = "", ...rest }: ModelFallbackProps) {
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [retrying, setRetrying] = React.useState(false);

  const metrics = React.useMemo(() => computeFallbackMetrics(hops), [hops]);

  const headerStatus = metrics.tryingHop
    ? `Trying ${metrics.tryingHop.model}`
    : metrics.answeredHop
      ? metrics.fallbacksCount === 0
        ? "Primary answered"
        : `Answered · fallback ${metrics.fallbacksCount}`
      : metrics.allFailed
        ? "All providers failed"
        : "Queued";

  // Proportional width calculation: attempted hops share real latency; queued hops hold a quiet floor sliver
  const activeMsTotal = Math.max(1, metrics.totalMs);
  const queuedCount = hops.filter((h) => h.status === "queued").length;
  const queuedReservePct = Math.min(28, queuedCount * 8);
  const activeBudgetPct = 100 - queuedReservePct;

  async function handleRetry() {
    if (!onRetry) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className={`w-full max-w-[600px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,600px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open telemetry header — actions stay pinned still at top */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-[14.5px] font-medium leading-snug tracking-[-0.01em] text-foreground">
                {task}
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <div className="flex items-baseline gap-1 text-[26px] font-medium leading-none tracking-[-0.03em] text-foreground">
                  {metrics.totalMs < 1000 ? (
                    <>
                      <NumberRoll value={Math.round(metrics.totalMs)} duration={320} />
                      <span className="text-sm font-normal text-muted-foreground">ms</span>
                    </>
                  ) : (
                    <>
                      <NumberRoll value={metrics.totalMs / 1000} duration={360} format={SEC_1DEC} />
                      <span className="text-sm font-normal text-muted-foreground">s</span>
                    </>
                  )}
                </div>

                <span className="text-xs text-muted-foreground">
                  {metrics.addedMs > 0 ? (
                    <>
                      <span className="font-medium text-foreground">+{formatHopLatency(metrics.addedMs)}</span> failover overhead
                    </>
                  ) : metrics.answeredHop ? (
                    "0 failover overhead"
                  ) : (
                    "Waiting on primary"
                  )}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <span
                className={`inline-flex h-6 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[11.5px] font-medium ${
                  metrics.allFailed ? "text-destructive" : "text-foreground"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    metrics.allFailed
                      ? "bg-destructive"
                      : metrics.tryingHop
                        ? "bg-primary [animation:ui-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none"
                        : "bg-foreground"
                  }`}
                />
                <TextMorph>{headerStatus}</TextMorph>
              </span>

              {onRetry ? (
                <button
                  type="button"
                  disabled={retrying || Boolean(metrics.tryingHop)}
                  onClick={handleRetry}
                  aria-label="Replay failover chain"
                  title="Replay failover chain"
                  className={`grid size-6 cursor-pointer place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-default disabled:opacity-45 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  <RotateCw aria-hidden="true" className={`size-3 ${retrying ? "animate-spin" : ""}`} />
                </button>
              ) : null}
            </div>
          </div>

          {/* Continuous proportional failover latency rail */}
          <div role="group" aria-label="Latency share across model hops" className="mt-4 flex h-[7px] w-full gap-[3px]">
            {hops.map((hop) => {
              const isQueued = hop.status === "queued";
              const ms = Math.max(0, hop.latencyMs ?? 0);
              const sharePct = isQueued
                ? queuedReservePct / Math.max(1, queuedCount)
                : Math.max(6, (ms / activeMsTotal) * activeBudgetPct);
              const isSelected = expandedId === hop.id;
              return (
                <button
                  key={hop.id}
                  type="button"
                  title={`${hop.model}: ${statusPillLabel(hop.status)}${ms > 0 ? ` (${formatHopLatency(ms)})` : ""}`}
                  aria-label={`${hop.model}, ${statusPillLabel(hop.status)}`}
                  onClick={() => setExpandedId((prev) => (prev === hop.id ? null : hop.id))}
                  style={{
                    width: `${sharePct}%`,
                    ...(hop.status === "timeout" ? HATCH_TIMEOUT : undefined),
                  }}
                  className={`h-full cursor-pointer rounded-full transition-[width,background-color,transform,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    hop.status === "answered"
                      ? "bg-foreground"
                      : hop.status === "trying"
                        ? "bg-primary [animation:ui-breathe_1.1s_ease-in-out_infinite] motion-reduce:animate-none"
                        : hop.status === "rate-limit"
                          ? "bg-amber-500/80 dark:bg-amber-400/80"
                          : hop.status === "error"
                            ? "bg-destructive"
                            : hop.status === "timeout"
                              ? "bg-muted/70"
                              : "bg-muted"
                  } ${isSelected ? "scale-y-125" : "hover:opacity-80"} ${INTERACTION_FOCUS}`}
                />
              );
            })}
          </div>

          {/* Borderless failover hop rows */}
          <div className="mt-5 space-y-1" role="list" aria-label="Provider failover sequence">
            {hops.map((hop, idx) => {
              const roleLabel = hop.role ?? (idx === 0 ? "Primary" : `Fallback ${idx}`);
              const hasDetail = Boolean(hop.detail || hop.endpoint || hop.httpStatus !== undefined);
              const isOpen = expandedId === hop.id && hasDetail;
              const failed = isFailedHop(hop.status);

              return (
                <div
                  key={hop.id}
                  role="listitem"
                  className={`rounded-[13px] px-2.5 py-2.5 transition-colors duration-200 @[24rem]:px-3 ${
                    isOpen ? "bg-muted/40" : hasDetail ? "hover:bg-muted/30" : ""
                  }`}
                >
                  <button
                    type="button"
                    disabled={!hasDetail}
                    aria-expanded={hasDetail ? isOpen : undefined}
                    onClick={() => {
                      if (!hasDetail) return;
                      setExpandedId((prev) => (prev === hop.id ? null : hop.id));
                    }}
                    className={`flex w-full items-center justify-between gap-3 text-left rounded-[6px] ${
                      hasDetail ? "cursor-pointer" : "cursor-default"
                    } ${INTERACTION_FOCUS}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <HopGlyph status={hop.status} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className={`text-[13.5px] font-medium ${
                              hop.status === "queued" ? "text-muted-foreground" : "text-foreground"
                            }`}
                          >
                            {hop.model}
                          </span>
                          <span className="text-[11px] text-muted-foreground/80">
                            {roleLabel} · {hop.provider}
                          </span>
                          {hasDetail ? (
                            <ChevronDown
                              aria-hidden="true"
                              className={`size-3 text-muted-foreground/60 transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                                isOpen ? "rotate-180" : ""
                              }`}
                            />
                          ) : null}
                        </div>
                        <div
                          className={`mt-0.5 truncate text-xs ${
                            hop.status === "timeout" || hop.status === "error"
                              ? "text-destructive"
                              : hop.status === "rate-limit"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-muted-foreground"
                          }`}
                        >
                          {hop.reason}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <div
                        className={`text-xs font-medium ${
                          hop.status === "answered"
                            ? "text-foreground"
                            : hop.status === "trying"
                              ? "text-primary"
                              : hop.status === "rate-limit"
                                ? "text-amber-600 dark:text-amber-400"
                                : failed
                                  ? "text-destructive"
                                  : "text-muted-foreground/65"
                        }`}
                      >
                        {statusPillLabel(hop.status)}
                      </div>
                      {hop.latencyMs !== undefined && hop.latencyMs > 0 ? (
                        <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                          {failed ? `+${formatHopLatency(hop.latencyMs)}` : formatHopLatency(hop.latencyMs)}
                        </div>
                      ) : null}
                    </div>
                  </button>

                  {/* Inline HTTP / trace payload strip */}
                  {hasDetail ? (
                    <div
                      className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                      style={{ gridTemplateRows: isOpen ? "1fr" : "0fr", opacity: isOpen ? 1 : 0 }}
                    >
                      <div className={`min-h-0 min-w-0 overflow-clip ${isOpen ? "" : "pointer-events-none"}`}>
                        <div className="mt-2.5 @[24rem]:pl-[26px]">
                          <div className="rounded-[10px] bg-muted/55 px-3 py-2.5 font-mono text-[11px] leading-relaxed">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-muted-foreground">
                              {hop.httpStatus !== undefined ? (
                                <span className={failed ? "font-medium text-destructive" : "font-medium text-foreground"}>
                                  HTTP {hop.httpStatus}
                                </span>
                              ) : null}
                              {hop.endpoint ? <span className="truncate">{hop.endpoint}</span> : null}
                            </div>
                            {hop.detail ? (
                              <div className="mt-1 [overflow-wrap:anywhere] text-foreground/85">{hop.detail}</div>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
