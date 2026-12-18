// Hairline UI · task-confidence · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { AlertTriangle, Check, Play, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  deriveTaskConfidence,
  type CheckpointSignal,
  type ConfidenceCheckpoint,
  type ConfidenceTier,
} from "./task-confidence-utils";
import { INTERACTION_FOCUS, INTERACTION_PRESS } from "./ui-interaction-motion";

export { deriveTaskConfidence } from "./task-confidence-utils";
export type { CheckpointSignal, ConfidenceCheckpoint, ConfidenceSummary, ConfidenceTier } from "./task-confidence-utils";

/* ─────────────────────────────────────────────────────────
 * TASK CONFIDENCE: pre-run agent readiness & drop-ghost bar
 *
 *   hierarchy  open pre-run header with deliberate Start run
 *              button pinned STILL at top-right (never auto-starts
 *              with a countdown) over a 3-tier precision hairline
 *              gauge and interactive checkpoint rows
 *   signature  lost confidence steps remain visible as crisp
 *              dashed hairline outlines ("Fell to Medium: ...");
 *              resolving a risk or blocker inline lifts the bar
 *              back into High and illuminates Start run in place
 *   palette    calm monochrome ink at High, amber at Medium,
 *              destructive at Low; --primary strictly on Start
 * ───────────────────────────────────────────────────────── */

export interface TaskConfidenceProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Task being evaluated before starting. */
  task: string;
  /** Repo path or scope scanned (e.g. "checkout/"). */
  scope?: string;
  checkpoints: readonly ConfidenceCheckpoint[];
  /** Optional explicit tier override (otherwise derived honestly from checkpoints). */
  tier?: ConfidenceTier;
  /** Called when the user resolves a risk or blocker checkpoint inline. */
  onResolveCheckpoint?: (id: string) => void | Promise<unknown>;
  /** Called only when the user deliberately clicks Start run. */
  onStart?: () => void | Promise<unknown>;
}

const TIERS: readonly { index: 1 | 2 | 3; key: "low" | "medium" | "high"; label: string }[] = [
  { index: 1, key: "low", label: "Low" },
  { index: 2, key: "medium", label: "Medium" },
  { index: 3, key: "high", label: "High" },
];

function CheckpointGlyph({ signal }: { signal: CheckpointSignal }) {
  if (signal === "checking") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
        <span className="size-3 rounded-full border-[1.5px] border-border border-t-primary animate-spin motion-reduce:animate-none" />
      </span>
    );
  }
  if (signal === "clear") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
        <Check className="size-2.5 stroke-[2.75]" />
      </span>
    );
  }
  if (signal === "risk") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-amber-600 dark:text-amber-400">
        <AlertTriangle className="size-3.5" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
      <X className="size-2.5 stroke-[2.75]" />
    </span>
  );
}

export function TaskConfidence({
  task,
  scope,
  checkpoints,
  tier: tierProp,
  onResolveCheckpoint,
  onStart,
  className = "",
  ...rest
}: TaskConfidenceProps) {
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [starting, setStarting] = React.useState(false);
  const [started, setStarted] = React.useState(false);

  const summary = React.useMemo(
    () => deriveTaskConfidence(checkpoints, tierProp),
    [checkpoints, tierProp],
  );

  const headline =
    started
      ? "Run started"
      : summary.tier === "assessing"
        ? "Checking if it can finish"
        : summary.tier === "high"
          ? "High confidence · ready"
          : summary.tier === "medium"
            ? `Medium confidence · ${summary.riskCount} ${summary.riskCount === 1 ? "constraint" : "constraints"}`
            : `Low confidence · ${summary.blockerCount} ${summary.blockerCount === 1 ? "blocker" : "blockers"}`;

  async function handleResolve(id: string) {
    if (!onResolveCheckpoint) return;
    setBusyId(id);
    try {
      await onResolveCheckpoint(id);
    } finally {
      setBusyId(null);
    }
  }

  async function handleStart() {
    if (!onStart || !summary.canStart || started) return;
    setStarting(true);
    try {
      await onStart();
      setStarted(true);
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className={`w-full max-w-[600px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,600px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open pre-run header — Start run stays pinned STILL at top-right */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="truncate font-medium text-foreground/85">{task}</span>
                {scope ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[11px]">{scope}</span>
                  </>
                ) : null}
              </div>

              <div className="mt-1.5 text-[18px] font-medium leading-snug tracking-[-0.02em] text-foreground @[24rem]:text-[20px]">
                <TextMorph animateWidth={false}>{headline}</TextMorph>
              </div>

              <div className="mt-1 text-xs text-muted-foreground">
                <NumberRoll value={summary.clearCount} duration={240} className="font-medium text-foreground" /> of{" "}
                {checkpoints.length} checks clear
                {summary.tier === "high" && !started ? " · waiting for Start" : ""}
              </div>
            </div>

            {onStart ? (
              <button
                type="button"
                disabled={!summary.canStart || starting || started}
                onClick={handleStart}
                className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-[background-color,color,opacity] duration-250 disabled:cursor-default disabled:opacity-45 ${
                  started
                    ? "bg-muted text-foreground"
                    : summary.tier === "high"
                      ? "bg-primary text-primary-foreground hover:opacity-90"
                      : "bg-muted text-foreground hover:bg-accent"
                } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                {started ? (
                  <Check aria-hidden="true" className="size-3.5" />
                ) : (
                  <Play aria-hidden="true" className="size-3 fill-current" />
                )}
                <TextMorph>{started ? "Running" : starting ? "Starting" : "Start run"}</TextMorph>
              </button>
            ) : null}
          </div>

          {/* 3-tier precision hairline confidence gauge with dashed drop-ghost outline */}
          <div className="mt-5" role="meter" aria-label="Task completion confidence" aria-valuemin={0} aria-valuemax={3} aria-valuenow={summary.tierIndex} aria-valuetext={summary.tier}>
            <div className="grid grid-cols-3 gap-2">
              {TIERS.map((t) => {
                const isFilled = summary.tierIndex >= t.index;
                const isGhostDrop = !isFilled && summary.peakIndex >= t.index;
                const isAssessing = summary.tier === "assessing";

                const fillTone =
                  summary.tier === "high"
                    ? "bg-foreground"
                    : summary.tier === "medium"
                      ? "bg-amber-500 dark:bg-amber-400"
                      : "bg-destructive";

                return (
                  <div key={t.key} className="min-w-0">
                    <div
                      className={`h-[7px] w-full rounded-full transition-[background-color,border-color,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                        isAssessing
                          ? "bg-muted [animation:ui-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none"
                          : isFilled
                            ? fillTone
                            : isGhostDrop
                              ? "border border-dashed border-muted-foreground/55 bg-transparent"
                              : "bg-muted"
                      }`}
                    />
                    <div
                      className={`mt-1.5 flex items-center justify-between text-[11px] ${
                        summary.tier === t.key
                          ? "font-medium text-foreground"
                          : isGhostDrop
                            ? "text-muted-foreground/75"
                            : "text-muted-foreground/60"
                      }`}
                    >
                      <span>{t.label}</span>
                      {isGhostDrop && t.index === summary.peakIndex ? (
                        <span className="hidden text-[10px] @[24rem]:inline">was {t.label}</span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Honest drop explanation line when confidence fell from an earlier checkpoint */}
            {summary.droppedFrom && summary.dropReason ? (
              <div className="mt-3 rounded-[11px] bg-muted/45 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  Fell to {summary.tier === "medium" ? "Medium" : "Low"}:
                </span>{" "}
                {summary.dropReason}
              </div>
            ) : null}
          </div>

          {/* Borderless checkpoint evidence rows with inline blocker resolution */}
          <div className="mt-5 space-y-1" role="list" aria-label="Confidence checkpoints">
            {checkpoints.map((cp) => {
              const isActionable = (cp.signal === "risk" || cp.signal === "blocker") && Boolean(cp.fixLabel && onResolveCheckpoint);
              const isBusy = busyId === cp.id;
              return (
                <div
                  key={cp.id}
                  role="listitem"
                  className="flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] px-2.5 py-2 transition-colors hover:bg-muted/35"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    <span className="mt-0.5"><CheckpointGlyph signal={cp.signal} /></span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-foreground">{cp.label}</div>
                      <div
                        className={`mt-0.5 text-xs ${
                          cp.signal === "blocker"
                            ? "text-destructive"
                            : cp.signal === "risk"
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-muted-foreground"
                        }`}
                      >
                        {cp.detail}
                      </div>
                    </div>
                  </div>

                  {isActionable ? (
                    <button
                      type="button"
                      disabled={isBusy || started}
                      onClick={() => handleResolve(cp.id)}
                      className={`inline-flex h-7 shrink-0 cursor-pointer items-center rounded-full bg-muted px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-50 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                    >
                      <TextMorph>{isBusy ? "Updating" : cp.fixLabel!}</TextMorph>
                    </button>
                  ) : (
                    <span className="shrink-0 text-[11px] capitalize text-muted-foreground/75">
                      {cp.signal === "clear" ? "Clear" : cp.signal === "checking" ? "Checking" : cp.signal}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
