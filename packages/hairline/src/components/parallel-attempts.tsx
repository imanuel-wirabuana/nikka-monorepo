// Hairline UI · parallel-attempts · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, ChevronDown, FileCode2, RotateCcw, Undo2, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  attemptDiffTotals,
  computeAttemptFacts,
  formatAttemptCost,
  formatAttemptDuration,
  type ParallelAttempt,
  type ParallelAttemptStatus,
  type ParallelFactKey,
} from "./parallel-attempts-metrics";
import { EASE_OUT, INTERACTION_FOCUS, INTERACTION_PRESS, useInteractionReducedMotion } from "./ui-interaction-motion";

export { attemptDiffTotals, computeAttemptFacts, formatAttemptCost, formatAttemptDuration } from "./parallel-attempts-metrics";
export type { AttemptFacts, ParallelAttempt, ParallelAttemptFile, ParallelAttemptStatus, ParallelFactKey } from "./parallel-attempts-metrics";

/* ─────────────────────────────────────────────────────────
 * PARALLEL ATTEMPTS: synchronized race canvas on one surface
 *
 *   hierarchy  open telemetry header with rolling total spend,
 *              interactive objective-fact spotlights (Fastest ·
 *              Smallest diff · All tests pass), and synchronized
 *              horizontal race lanes with zero lane boxes or rules
 *   spatial    picking "Use" WAAPI-FLIP glides the winning lane
 *              to the top and opens its diff summary while losing
 *              lanes fold into ultra-slim one-line ghost strips
 *   palette    calm monochrome ink & grey steps throughout;
 *              --primary marks active running steps and the one
 *              commit action; red strictly marks failures
 * ───────────────────────────────────────────────────────── */

const COST_FORMAT: Intl.NumberFormatOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

export interface ParallelAttemptsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "onSelect"> {
  /** Task headline shared across all attempts. */
  title: string;
  attempts: readonly ParallelAttempt[];
  /** Controlled selected attempt ID. Pass null for no selection. */
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelect?: (id: string | null) => void | Promise<unknown>;
  onCancel?: (id: string) => void | Promise<unknown>;
  onRetry?: (id: string) => void | Promise<unknown>;
  onApply?: (attempt: ParallelAttempt) => void | Promise<unknown>;
}

/** Snapshot lane positions after render and before DOM mutation (React Compiler-safe FLIP). */
class BeforeLaneOrder extends React.Component<{ token: string; onBeforeChange: () => void }> {
  getSnapshotBeforeUpdate(prev: { token: string }) {
    if (prev.token !== this.props.token) this.props.onBeforeChange();
    return null;
  }
  componentDidUpdate() {}
  render() {
    return null;
  }
}

function StatusGlyph({ status }: { status: ParallelAttemptStatus }) {
  if (status === "running") {
    return (
      <span aria-hidden="true" className="relative flex size-4 shrink-0 items-center justify-center">
        <span className="size-3.5 rounded-full border-[1.5px] border-border border-t-primary animate-spin motion-reduce:animate-none" />
      </span>
    );
  }
  if (status === "done") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
        <Check className="size-2.5 stroke-[2.75]" />
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
        <X className="size-2.5 stroke-[2.75]" />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center">
      <span className="h-[1.5px] w-2.5 rounded-full bg-muted-foreground/60" />
    </span>
  );
}

function TestRibbon({ passed, total }: { passed?: number; total?: number }) {
  if (total === undefined || total <= 0) {
    return <span className="text-[11px] text-muted-foreground/65">Tests pending</span>;
  }
  const safePassed = Math.max(0, Math.min(total, passed ?? 0));
  const ticks = Math.min(12, total);
  const passedTicks = Math.round((safePassed / total) * ticks);
  const allPass = safePassed === total;
  return (
    <span className="inline-flex items-center gap-2" aria-label={`${safePassed} of ${total} tests passed`}>
      <span aria-hidden="true" className="inline-flex items-center gap-[2px]">
        {Array.from({ length: ticks }, (_, i) => {
          const ok = i < passedTicks;
          return (
            <span
              key={i}
              className={`h-2.5 w-[3px] rounded-[1px] transition-colors duration-250 ${
                ok ? "bg-foreground" : allPass ? "bg-muted" : "bg-destructive"
              }`}
            />
          );
        })}
      </span>
      <span className={`text-[11px] tabular-nums ${allPass ? "text-muted-foreground" : "font-medium text-destructive"}`}>
        {safePassed}/{total}
      </span>
    </span>
  );
}

export function ParallelAttempts({
  title,
  attempts,
  selectedId: selectedProp,
  defaultSelectedId = null,
  onSelect,
  onCancel,
  onRetry,
  onApply,
  className = "",
  ...rest
}: ParallelAttemptsProps) {
  const reduced = useInteractionReducedMotion();
  const [ownSelected, setOwnSelected] = React.useState<string | null>(defaultSelectedId);
  const selectedId = selectedProp !== undefined ? selectedProp : ownSelected;

  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [pinnedFact, setPinnedFact] = React.useState<ParallelFactKey | null>(null);
  const [hoverFact, setHoverFact] = React.useState<ParallelFactKey | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [appliedId, setAppliedId] = React.useState<string | null>(null);

  const laneRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRectsRef = React.useRef<Map<string, DOMRect>>(new Map());

  const facts = React.useMemo(() => computeAttemptFacts(attempts), [attempts]);

  const orderedAttempts = React.useMemo(() => {
    if (!selectedId) return attempts;
    const winner = attempts.find((a) => a.id === selectedId);
    if (!winner) return attempts;
    return [winner, ...attempts.filter((a) => a.id !== selectedId)];
  }, [attempts, selectedId]);

  const orderToken = React.useMemo(
    () => `${selectedId ?? ""}|${orderedAttempts.map((a) => `${a.id}:${a.status}`).join(",")}`,
    [orderedAttempts, selectedId],
  );

  const captureLanes = React.useCallback(() => {
    const rects = new Map<string, DOMRect>();
    laneRefs.current.forEach((node, id) => {
      rects.set(id, node.getBoundingClientRect());
    });
    prevRectsRef.current = rects;
  }, []);

  React.useLayoutEffect(() => {
    const prev = prevRectsRef.current;
    if (!reduced && prev.size > 0) {
      laneRefs.current.forEach((node, id) => {
        const before = prev.get(id);
        if (!before) return;
        const after = node.getBoundingClientRect();
        const dy = before.top - after.top;
        if (Math.abs(dy) > 1) {
          node.animate(
            [{ transform: `translate3d(0, ${dy}px, 0)` }, { transform: "translate3d(0, 0, 0)" }],
            { duration: 420, easing: EASE_OUT },
          );
        }
      });
    }
    prevRectsRef.current = new Map();
  }, [orderToken, reduced]);

  const registerLane = React.useCallback((id: string) => (el: HTMLDivElement | null) => {
    if (el) laneRefs.current.set(id, el);
    else laneRefs.current.delete(id);
  }, []);

  const activeFact = selectedId ? null : (hoverFact ?? pinnedFact);
  const spotlightSet = React.useMemo(() => {
    if (!activeFact) return null;
    if (activeFact === "fastest") return facts.fastestIds;
    if (activeFact === "smallest-diff") return facts.smallestDiffIds;
    return facts.allTestsIds;
  }, [activeFact, facts]);

  async function choose(id: string | null) {
    setBusyId(id ?? "__undo__");
    setAppliedId(null);
    try {
      await onSelect?.(id);
      if (selectedProp === undefined) setOwnSelected(id);
      if (id !== null) {
        setPinnedFact(null);
        setHoverFact(null);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(id: string) {
    setBusyId(id);
    try {
      await onCancel?.(id);
    } finally {
      setBusyId(null);
    }
  }

  async function handleRetry(id: string) {
    setBusyId(id);
    try {
      await onRetry?.(id);
    } finally {
      setBusyId(null);
    }
  }

  async function handleApply(attempt: ParallelAttempt) {
    setBusyId(attempt.id);
    try {
      await onApply?.(attempt);
      setAppliedId(attempt.id);
    } finally {
      setBusyId(null);
    }
  }

  const factPills: { key: ParallelFactKey; label: string; value: string; ready: boolean; count: number }[] = [
    {
      key: "fastest",
      label: "Fastest",
      value: facts.fastestSec !== null ? formatAttemptDuration(facts.fastestSec) : "waiting",
      ready: facts.fastestIds.size > 0,
      count: facts.fastestIds.size,
    },
    {
      key: "smallest-diff",
      label: "Smallest diff",
      value: facts.smallestChurn !== null ? `${facts.smallestChurn} lines` : "waiting",
      ready: facts.smallestDiffIds.size > 0,
      count: facts.smallestDiffIds.size,
    },
    {
      key: "all-tests",
      label: "All tests pass",
      value: facts.doneCount > 0 ? `${facts.allTestsIds.size} of ${facts.doneCount}` : "waiting",
      ready: facts.allTestsIds.size > 0,
      count: facts.allTestsIds.size,
    },
  ];

  const statusSummary =
    selectedId !== null
      ? "1 attempt selected"
      : facts.runningCount > 0
        ? `${facts.runningCount} running`
        : `${facts.doneCount} finished`;

  const hasCost = attempts.some((a) => a.costUsd !== undefined);

  return (
    <div className={`w-full max-w-[620px] ${className}`} {...rest}>
      <BeforeLaneOrder token={orderToken} onBeforeChange={captureLanes} />
      <div data-natural-width="" className="grid grid-cols-[minmax(0,620px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open telemetry header */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground">{title}</div>
              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                <span>
                  <NumberRoll value={attempts.length} duration={300} className="text-foreground/85" /> attempts
                </span>
                <span aria-hidden="true">·</span>
                <TextMorph>{statusSummary}</TextMorph>
              </div>
            </div>
            {hasCost ? (
              <div className="shrink-0 text-right">
                <div className="flex items-baseline justify-end text-[24px] font-medium leading-none tracking-[-0.03em] text-foreground @[24rem]:text-[26px]">
                  <span aria-hidden="true" className="text-[17px] font-normal text-muted-foreground">$</span>
                  <NumberRoll value={facts.totalCostUsd} duration={420} format={COST_FORMAT} />
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {facts.runningCount > 0 ? "spent so far" : "total spend"}
                </div>
              </div>
            ) : null}
          </div>

          {/* Interactive objective-fact spotlight bar (folds cleanly once an attempt is picked) */}
          <div
            className="grid transition-[grid-template-rows,opacity,margin] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{
              gridTemplateRows: selectedId ? "0fr" : "1fr",
              opacity: selectedId ? 0 : 1,
              marginTop: selectedId ? 0 : 18,
            }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${selectedId ? "pointer-events-none" : ""}`}>
              <div role="group" aria-label="Compare finished attempts by objective facts" className="flex flex-wrap items-center gap-1.5">
                {factPills.map((pill) => {
                  const active = activeFact === pill.key;
                  const pinned = pinnedFact === pill.key;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      disabled={!pill.ready}
                      aria-pressed={pinned}
                      onPointerMove={(e) => {
                        if (e.pointerType === "mouse" && pill.ready && hoverFact !== pill.key) {
                          setHoverFact(pill.key);
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType === "mouse") setHoverFact(null);
                      }}
                      onClick={() => {
                        if (!pill.ready) return;
                        setPinnedFact((prev) => (prev === pill.key ? null : pill.key));
                        setHoverFact(null);
                      }}
                      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs transition-[background-color,color,opacity] duration-200 disabled:cursor-default disabled:opacity-50 ${
                        active
                          ? "bg-accent text-foreground"
                          : "bg-muted/55 text-muted-foreground hover:bg-muted hover:text-foreground"
                      } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-1.5 rounded-full transition-colors duration-200 ${
                          active ? "bg-foreground" : pill.ready ? "bg-muted-foreground/55" : "bg-muted-foreground/25"
                        }`}
                      />
                      <span>{pill.label}</span>
                      <span className={`tabular-nums ${active ? "font-medium text-foreground" : "text-muted-foreground/85"}`}>
                        {pill.value}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Open synchronized race lanes — zero nested borders, zero dividers */}
          <div className="mt-5 space-y-1.5" role="list" aria-label="Parallel attempts">
            {orderedAttempts.map((attempt) => {
              const isSelected = selectedId === attempt.id;
              const isFoldedLoser = selectedId !== null && !isSelected;
              const isExpanded = isSelected || expandedId === attempt.id;
              const diff = attemptDiffTotals(attempt);
              const diffWidthPct = diff.total > 0 ? Math.max(8, Math.round((diff.total / facts.maxChurn) * 100)) : 0;
              const addedSharePct = diff.total > 0 ? Math.round((diff.added / diff.total) * 100) : 0;

              const matchesSpotlight = !spotlightSet || spotlightSet.has(attempt.id);
              const dimmed = Boolean(spotlightSet && !matchesSpotlight);
              const isFastest = facts.fastestIds.has(attempt.id);
              const isSmallest = facts.smallestDiffIds.has(attempt.id);
              const passesAll = facts.allTestsIds.has(attempt.id);
              const isBusy = busyId === attempt.id;

              if (isFoldedLoser) {
                return (
                  <div
                    key={attempt.id}
                    ref={registerLane(attempt.id)}
                    role="listitem"
                    className="flex items-center justify-between gap-2 rounded-[11px] px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted/35"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <StatusGlyph status={attempt.status} />
                      <span className="truncate font-medium text-foreground/80">{attempt.model}</span>
                      <span className="hidden tabular-nums text-muted-foreground/80 @[24rem]:inline">
                        {formatAttemptDuration(attempt.durationSec)}
                      </span>
                      {diff.total > 0 ? (
                        <span className="hidden font-mono text-[11px] tabular-nums text-muted-foreground/75 @[28rem]:inline">
                          +{diff.added} −{diff.removed}
                        </span>
                      ) : null}
                      {attempt.testsTotal ? (
                        <span className="hidden tabular-nums text-muted-foreground/75 @[32rem]:inline">
                          {attempt.testsPassed ?? 0}/{attempt.testsTotal}
                        </span>
                      ) : null}
                    </div>
                    {attempt.status === "done" ? (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => choose(attempt.id)}
                        className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-50 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                      >
                        Switch
                      </button>
                    ) : (
                      <span className="shrink-0 text-[11px] capitalize text-muted-foreground/70">{attempt.status}</span>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={attempt.id}
                  ref={registerLane(attempt.id)}
                  role="listitem"
                  className={`rounded-[14px] px-3 py-3 transition-[background-color,opacity] duration-250 ${
                    isSelected ? "bg-muted/45" : isExpanded ? "bg-muted/35" : "hover:bg-muted/30"
                  } ${dimmed ? "opacity-35" : "opacity-100"}`}
                >
                  {/* Lane top row: model identity + timing + primary action */}
                  <div className="flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => {
                        if (!isSelected) setExpandedId((prev) => (prev === attempt.id ? null : attempt.id));
                      }}
                      className={`group flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left ${INTERACTION_FOCUS} rounded-[8px]`}
                    >
                      <StatusGlyph status={attempt.status} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="truncate text-[13.5px] font-medium text-foreground">{attempt.model}</span>
                          {isSelected ? (
                            <span className="rounded-full bg-card px-2 py-0.5 text-[10.5px] font-medium text-foreground">
                              Selected
                            </span>
                          ) : null}
                          {!isSelected && attempt.status === "done" && (isFastest || isSmallest || passesAll) ? (
                            <span className="hidden items-center gap-1 @[28rem]:inline-flex">
                              {isFastest ? (
                                <span
                                  className={`rounded-[5px] px-1.5 py-0.5 text-[10.5px] transition-colors ${
                                    activeFact === "fastest" ? "bg-accent font-medium text-foreground" : "bg-muted/70 text-muted-foreground"
                                  }`}
                                >
                                  Fastest
                                </span>
                              ) : null}
                              {isSmallest ? (
                                <span
                                  className={`rounded-[5px] px-1.5 py-0.5 text-[10.5px] transition-colors ${
                                    activeFact === "smallest-diff" ? "bg-accent font-medium text-foreground" : "bg-muted/70 text-muted-foreground"
                                  }`}
                                >
                                  Smallest
                                </span>
                              ) : null}
                              {passesAll && !isFastest && !isSmallest ? (
                                <span
                                  className={`rounded-[5px] px-1.5 py-0.5 text-[10.5px] transition-colors ${
                                    activeFact === "all-tests" ? "bg-accent font-medium text-foreground" : "bg-muted/70 text-muted-foreground"
                                  }`}
                                >
                                  All pass
                                </span>
                              ) : null}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="truncate">{attempt.activity}</span>
                          {!isSelected ? (
                            <ChevronDown
                              aria-hidden="true"
                              className={`size-3 shrink-0 opacity-60 transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          ) : null}
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-2 @[24rem]:gap-3">
                      <div className="hidden text-right tabular-nums @[24rem]:block">
                        <div
                          className={`text-xs ${
                            activeFact === "fastest" && isFastest ? "font-medium text-foreground" : "text-foreground/90"
                          }`}
                        >
                          {formatAttemptDuration(attempt.durationSec)}
                        </div>
                        {attempt.costUsd !== undefined ? (
                          <div className="text-[11px] text-muted-foreground">{formatAttemptCost(attempt.costUsd)}</div>
                        ) : null}
                      </div>

                      {isSelected ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId !== null}
                            onClick={() => choose(null)}
                            className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-50 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                          >
                            <Undo2 aria-hidden="true" className="size-3" />
                            <span>Undo</span>
                          </button>
                          {onApply ? (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => handleApply(attempt)}
                              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                            >
                              <TextMorph>{appliedId === attempt.id ? "Applied" : isBusy ? "Applying" : "Apply"}</TextMorph>
                            </button>
                          ) : null}
                        </div>
                      ) : attempt.status === "running" ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCancel(attempt.id)}
                          className={`inline-flex h-7 cursor-pointer items-center rounded-full bg-muted px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:cursor-default disabled:opacity-50 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                        >
                          Cancel
                        </button>
                      ) : attempt.status === "done" ? (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => choose(attempt.id)}
                          className={`inline-flex h-7 cursor-pointer items-center rounded-full px-3 text-xs font-medium transition-colors disabled:cursor-default disabled:opacity-50 ${
                            activeFact && matchesSpotlight
                              ? "bg-primary text-primary-foreground hover:opacity-90"
                              : "bg-muted text-foreground hover:bg-accent"
                          } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                        >
                          Use
                        </button>
                      ) : attempt.status === "failed" && onRetry ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRetry(attempt.id)}
                          className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-50 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                        >
                          <RotateCcw aria-hidden="true" className="size-3" />
                          <span>Retry</span>
                        </button>
                      ) : (
                        <span className="text-[11px] capitalize text-muted-foreground/75">{attempt.status}</span>
                      )}
                    </div>
                  </div>

                  {/* Synchronized telemetry strip: step rail OR scaled diff bar + test ribbon */}
                  <div className="mt-2.5 flex flex-col gap-2 pl-[26px] @[25rem]:flex-row @[25rem]:items-center @[25rem]:justify-between @[25rem]:gap-x-4">
                    {attempt.status === "running" && attempt.totalSteps ? (
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          role="progressbar"
                          aria-label={`${attempt.model} step ${attempt.step ?? 1} of ${attempt.totalSteps}`}
                          aria-valuenow={attempt.step ?? 1}
                          aria-valuemin={0}
                          aria-valuemax={attempt.totalSteps}
                          className="flex h-[4px] w-24 shrink-0 gap-[3px] @[25rem]:w-28"
                        >
                          {Array.from({ length: attempt.totalSteps }, (_, idx) => {
                            const n = idx + 1;
                            const doneStep = n < (attempt.step ?? 1);
                            const currentStep = n === (attempt.step ?? 1);
                            return (
                              <span
                                key={n}
                                className={`h-full flex-1 rounded-full transition-colors duration-300 ${
                                  doneStep
                                    ? "bg-foreground"
                                    : currentStep
                                      ? "bg-primary [animation:ui-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none"
                                      : "bg-muted"
                                }`}
                              />
                            );
                          })}
                        </div>
                        <span className="whitespace-nowrap text-[11px] tabular-nums text-muted-foreground">
                          Step {attempt.step ?? 1}/{attempt.totalSteps}
                        </span>
                      </div>
                    ) : (
                      <div className="flex min-w-0 items-center gap-2.5">
                        {/* Scaled proportional diff hairline */}
                        <div
                          aria-hidden="true"
                          className="flex h-[4px] w-20 shrink-0 overflow-hidden rounded-full bg-muted @[25rem]:w-24"
                        >
                          {diffWidthPct > 0 ? (
                            <span
                              className="flex h-full overflow-hidden rounded-full transition-[width] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                              style={{ width: `${diffWidthPct}%` }}
                            >
                              <span className="h-full bg-foreground" style={{ width: `${addedSharePct}%` }} />
                              <span className="h-full bg-muted-foreground/45" style={{ width: `${100 - addedSharePct}%` }} />
                            </span>
                          ) : null}
                        </div>
                        <span
                          className={`whitespace-nowrap font-mono text-[11px] tabular-nums ${
                            activeFact === "smallest-diff" && isSmallest ? "font-medium text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {diff.total > 0 ? (
                            <>
                              <span className="text-foreground">+{diff.added}</span>{" "}
                              <span className="text-muted-foreground">−{diff.removed}</span>
                            </>
                          ) : (
                            "No diff yet"
                          )}
                        </span>
                        <span className="hidden whitespace-nowrap text-[11px] text-muted-foreground/75 @[28rem]:inline">
                          · {attempt.files.length} {attempt.files.length === 1 ? "file" : "files"}
                        </span>
                      </div>
                    )}

                    <div className="flex shrink-0 items-center justify-between gap-3 @[25rem]:justify-end">
                      <TestRibbon passed={attempt.testsPassed} total={attempt.testsTotal} />
                      <span className="whitespace-nowrap text-[11px] tabular-nums text-muted-foreground @[24rem]:hidden">
                        {formatAttemptDuration(attempt.durationSec)}
                        {attempt.costUsd !== undefined ? ` · ${formatAttemptCost(attempt.costUsd)}` : ""}
                      </span>
                    </div>
                  </div>

                  {/* Inline expandable file diff & approach drawer (zero modal, zero border box) */}
                  <div
                    className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                    style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr", opacity: isExpanded ? 1 : 0 }}
                  >
                    <div className={`min-h-0 min-w-0 overflow-clip ${isExpanded ? "" : "pointer-events-none"}`}>
                      <div className="mt-3 pl-[26px]">
                        <div className={`rounded-[11px] px-3 py-2.5 text-xs ${isSelected ? "bg-card/75" : "bg-muted/45"}`}>
                          {attempt.note ? <p className="text-muted-foreground">{attempt.note}</p> : null}
                          {attempt.failedTest ? (
                            <p className={`${attempt.note ? "mt-1.5" : ""} font-mono text-[11px] text-destructive`}>
                              Failed: {attempt.failedTest}
                            </p>
                          ) : null}
                          {attempt.files.length > 0 ? (
                            <div className={`${attempt.note || attempt.failedTest ? "mt-2" : ""} space-y-1`}>
                              {attempt.files.map((file) => (
                                <div key={file.path} className="flex items-center justify-between gap-2 font-mono text-[11px]">
                                  <span className="flex min-w-0 items-center gap-1.5 text-foreground/85">
                                    <FileCode2 aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
                                    <span className="truncate">{file.path}</span>
                                  </span>
                                  <span className="shrink-0 tabular-nums">
                                    <span className="text-foreground">+{file.added}</span>{" "}
                                    <span className="text-muted-foreground">−{file.removed}</span>
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-muted-foreground/80">No files modified yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
