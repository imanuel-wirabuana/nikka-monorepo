// Hairline UI · eval-grid · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ArrowDownRight, ArrowUpRight, Check, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeEvalSummaries,
  isCellRegression,
  type EvalCase,
  type EvalCellResult,
  type EvalFilter,
  type EvalSetup,
} from "./eval-grid-metrics";
import { INTERACTION_FOCUS, INTERACTION_PRESS } from "./ui-interaction-motion";

export { computeEvalSummaries, isCellRegression } from "./eval-grid-metrics";
export type {
  EvalCase,
  EvalCellResult,
  EvalCellStatus,
  EvalFilter,
  EvalRubricCriterion,
  EvalSetup,
  SetupSummary,
} from "./eval-grid-metrics";

/* ─────────────────────────────────────────────────────────
 * EVAL GRID: interactive grader matrix with live baselines
 *
 *   hierarchy  open suite header + tonal filter pills + clickable
 *              setup headers with rolling pass rates & deltas
 *              over borderless grouped case rows — zero green
 *              washed boxes, zero table borders or dividers
 *   spatial    click any setup column to promote it to Baseline
 *              and recompute every regression/delta live; click
 *              any cell to unfold its rubric & baseline diff
 *              directly underneath that row
 *   keyboard   full 2D arrow-key matrix navigation + Enter/Esc
 * ───────────────────────────────────────────────────────── */

export interface EvalGridProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  title: string;
  subtitle?: string;
  setups: readonly EvalSetup[];
  cases: readonly EvalCase[];
  /** Controlled baseline setup ID used to compute deltas and regressions. */
  baselineId?: string;
  defaultBaselineId?: string;
  onBaselineChange?: (setupId: string) => void;
  /** Score drop threshold flagged as a regression (default 0.05). */
  regressionThreshold?: number;
}

const SCORE_2DEC: Intl.NumberFormatOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

function formatDelta(delta: number): string {
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${Math.abs(delta).toFixed(2)}`;
}

export function EvalGrid({
  title,
  subtitle,
  setups,
  cases,
  baselineId: baselineProp,
  defaultBaselineId,
  onBaselineChange,
  regressionThreshold = 0.05,
  className = "",
  ...rest
}: EvalGridProps) {
  const fallbackBase = defaultBaselineId ?? setups[0]?.id ?? "";
  const [ownBaseline, setOwnBaseline] = React.useState(fallbackBase);
  const baselineId = baselineProp ?? ownBaseline;

  const [filter, setFilter] = React.useState<EvalFilter>("all");
  const [selected, setSelected] = React.useState<{ caseId: string; setupId: string } | null>(null);

  const cellRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());

  const { bySetup, totalRegressions, totalFails } = React.useMemo(
    () => computeEvalSummaries(cases, setups, baselineId, regressionThreshold),
    [cases, setups, baselineId, regressionThreshold],
  );

  const visibleCases = React.useMemo(() => {
    if (filter === "all") return cases;
    return cases.filter((c) => {
      const base = c.results[baselineId];
      if (filter === "regressions") {
        return setups.some((s) => s.id !== baselineId && isCellRegression(c.results[s.id], base, regressionThreshold));
      }
      return setups.some((s) => c.results[s.id]?.status === "done" && c.results[s.id]?.passed === false);
    });
  }, [cases, filter, setups, baselineId, regressionThreshold]);

  function selectBaseline(setupId: string) {
    if (baselineProp === undefined) setOwnBaseline(setupId);
    onBaselineChange?.(setupId);
  }

  function registerCell(caseId: string, setupId: string) {
    const key = `${caseId}::${setupId}`;
    return (el: HTMLButtonElement | null) => {
      if (el) cellRefs.current.set(key, el);
      else cellRefs.current.delete(key);
    };
  }

  function handleCellKeyDown(event: React.KeyboardEvent, rowIndex: number, colIndex: number) {
    let nextRow = rowIndex;
    let nextCol = colIndex;
    if (event.key === "ArrowRight") nextCol = Math.min(setups.length - 1, colIndex + 1);
    else if (event.key === "ArrowLeft") nextCol = Math.max(0, colIndex - 1);
    else if (event.key === "ArrowDown") nextRow = Math.min(visibleCases.length - 1, rowIndex + 1);
    else if (event.key === "ArrowUp") nextRow = Math.max(0, rowIndex - 1);
    else if (event.key === "Escape") {
      setSelected(null);
      return;
    } else {
      return;
    }
    if (nextRow === rowIndex && nextCol === colIndex) return;
    event.preventDefault();
    const targetCase = visibleCases[nextRow];
    const targetSetup = setups[nextCol];
    if (!targetCase || !targetSetup) return;
    cellRefs.current.get(`${targetCase.id}::${targetSetup.id}`)?.focus();
  }

  const filterOptions: { key: EvalFilter; label: string; count: number }[] = [
    { key: "all", label: "All", count: cases.length },
    { key: "regressions", label: "Regressions", count: totalRegressions },
    { key: "fails", label: "Fails", count: totalFails },
  ];

  const baselineSetup = setups.find((s) => s.id === baselineId);

  return (
    <div className={`w-full max-w-[660px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,660px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open header + filter bar */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground">{title}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {subtitle ?? `${cases.length} cases · ${setups.length} setups · click any column to set baseline`}
              </div>
            </div>

            <div role="tablist" aria-label="Filter eval cases" className="inline-flex items-center gap-1 rounded-full bg-muted/60 p-0.5">
              {filterOptions.map((opt) => {
                const active = filter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setFilter(opt.key);
                      setSelected(null);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                      active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                    } ${INTERACTION_FOCUS}`}
                  >
                    <span>{opt.label}</span>
                    <NumberRoll value={opt.count} duration={240} className="text-[11px] text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clickable setup summary strip (desktop aligned over matrix columns; compact cards on mobile) */}
          <div className="mt-5 grid grid-cols-1 gap-2 @[30rem]:grid-cols-[minmax(0,1.45fr)_repeat(3,minmax(0,1fr))] @[30rem]:items-end @[30rem]:gap-2">
            <div className="hidden pb-1 text-[11.5px] text-muted-foreground @[30rem]:block">Case</div>
            <div className="grid grid-cols-3 gap-1.5 @[30rem]:contents">
              {setups.map((setup) => {
                const sum = bySetup[setup.id];
                const isBase = setup.id === baselineId;
                const delta = sum?.meanDelta ?? null;
                return (
                  <button
                    key={setup.id}
                    type="button"
                    aria-pressed={isBase}
                    title={isBase ? `${setup.name} is the current baseline` : `Set ${setup.name} as baseline`}
                    onClick={() => selectBaseline(setup.id)}
                    className={`group flex min-w-0 cursor-pointer flex-col rounded-[12px] px-2.5 py-2 text-left transition-colors ${
                      isBase ? "bg-muted/70" : "bg-muted/30 hover:bg-muted/55"
                    } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-medium text-foreground">{setup.name}</span>
                      {isBase ? (
                        <span className="hidden shrink-0 rounded-full bg-card px-1.5 py-0.5 text-[9.5px] font-medium text-foreground @[24rem]:inline">
                          Base
                        </span>
                      ) : null}
                    </div>
                    {setup.caption ? (
                      <span className="truncate text-[10.5px] text-muted-foreground">{setup.caption}</span>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
                      <span className="text-[19px] font-medium leading-none tracking-[-0.03em] text-foreground">
                        <NumberRoll value={sum?.passRatePct ?? 0} duration={340} />
                        <span className="text-xs font-normal text-muted-foreground">%</span>
                      </span>
                      {sum?.meanScore !== null && sum?.meanScore !== undefined ? (
                        <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                          <NumberRoll value={sum.meanScore} duration={300} format={SCORE_2DEC} />
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-0.5 min-h-[14px] text-[10.5px] tabular-nums">
                      {isBase ? (
                        <span className="text-muted-foreground/80">Baseline</span>
                      ) : delta !== null ? (
                        <span
                          className={
                            delta >= 0.02
                              ? "font-medium text-primary"
                              : delta <= -regressionThreshold
                                ? "font-medium text-amber-600 dark:text-amber-400"
                                : "text-muted-foreground"
                          }
                        >
                          {formatDelta(delta)} vs base
                        </span>
                      ) : (
                        <span className="text-muted-foreground/60">Grading…</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grouped borderless matrix rows */}
          <div className="mt-4 space-y-1.5" role="grid" aria-label={`${title} evaluation matrix`}>
            {visibleCases.length === 0 ? (
              <div className="rounded-[12px] bg-muted/35 px-4 py-6 text-center text-xs text-muted-foreground">
                No {filter === "regressions" ? "regressions" : "failing cases"} against {baselineSetup?.name ?? "baseline"}.
              </div>
            ) : (
              visibleCases.map((evalCase, rowIdx) => {
                const showGroup = Boolean(evalCase.group && evalCase.group !== visibleCases[rowIdx - 1]?.group);
                const selectedForRow = selected?.caseId === evalCase.id ? selected : null;
                const inspectedCell: EvalCellResult | null = selectedForRow
                  ? evalCase.results[selectedForRow.setupId] ?? null
                  : null;
                const inspectedSetup = selectedForRow
                  ? setups.find((s) => s.id === selectedForRow.setupId) ?? null
                  : null;
                const baseCell = evalCase.results[baselineId];

                return (
                  <React.Fragment key={evalCase.id}>
                    {showGroup ? (
                      <div className="pt-2.5 pb-0.5 text-[11px] font-medium text-muted-foreground">
                        {evalCase.group}
                      </div>
                    ) : null}

                    <div role="row" className="rounded-[13px] transition-colors">
                      <div className="grid grid-cols-1 gap-1.5 py-1 @[30rem]:grid-cols-[minmax(0,1.45fr)_repeat(3,minmax(0,1fr))] @[30rem]:items-center @[30rem]:gap-2">
                        <div
                          role="rowheader"
                          className="min-w-0 pr-1 text-[12.5px] leading-snug text-foreground/90"
                          title={evalCase.prompt}
                        >
                          <span className="line-clamp-2 @[30rem]:line-clamp-1">{evalCase.prompt}</span>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 @[30rem]:contents">
                          {setups.map((setup, colIdx) => {
                            const cell = evalCase.results[setup.id];
                            const isSelected = selected?.caseId === evalCase.id && selected?.setupId === setup.id;
                            const isBase = setup.id === baselineId;
                            const regressed = !isBase && isCellRegression(cell, baseCell, regressionThreshold);
                            const failed = cell?.status === "done" && cell.passed === false;
                            const delta =
                              !isBase &&
                              cell?.status === "done" &&
                              baseCell?.status === "done" &&
                              cell.score !== undefined &&
                              baseCell.score !== undefined
                                ? cell.score - baseCell.score
                                : null;
                            const improved = delta !== null && delta >= 0.03;
                            const fillPct = cell?.score !== undefined ? Math.max(6, Math.round(cell.score * 100)) : 0;

                            return (
                              <button
                                key={setup.id}
                                ref={registerCell(evalCase.id, setup.id)}
                                type="button"
                                role="gridcell"
                                aria-selected={isSelected}
                                aria-label={`${evalCase.prompt}, ${setup.name}: ${
                                  cell?.status === "done" && cell.score !== undefined
                                    ? `${cell.score.toFixed(2)}, ${cell.passed ? "passed" : "failed"}${regressed ? ", regression" : ""}`
                                    : cell?.status ?? "pending"
                                }`}
                                onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                                onClick={() => {
                                  if (!cell || cell.status !== "done") return;
                                  setSelected((prev) =>
                                    prev?.caseId === evalCase.id && prev?.setupId === setup.id
                                      ? null
                                      : { caseId: evalCase.id, setupId: setup.id },
                                  );
                                }}
                                className={`relative flex h-9 min-w-0 cursor-pointer items-center justify-between overflow-hidden rounded-[9px] px-2.5 text-xs transition-colors ${
                                  isSelected
                                    ? "bg-accent text-foreground"
                                    : cell?.status === "done"
                                      ? "bg-muted/45 text-foreground hover:bg-muted/80"
                                      : "cursor-default bg-muted/25 text-muted-foreground"
                                } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                              >
                                {cell?.status === "done" && cell.score !== undefined ? (
                                  <>
                                    <span className="inline-flex items-center gap-1 font-mono text-[11.5px] tabular-nums">
                                      {failed ? (
                                        <X aria-hidden="true" className="size-3 shrink-0 text-destructive" />
                                      ) : (
                                        <Check aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
                                      )}
                                      <span className={failed ? "font-medium text-destructive" : "text-foreground"}>
                                        {cell.score.toFixed(2)}
                                      </span>
                                    </span>

                                    {regressed ? (
                                      <ArrowDownRight
                                        aria-hidden="true"
                                        className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                                      />
                                    ) : improved ? (
                                      <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                                    ) : null}

                                    {/* Bottom hairline score bar */}
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-transparent"
                                    >
                                      <span
                                        className={`block h-full transition-[width] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                                          failed
                                            ? "bg-destructive"
                                            : regressed
                                              ? "bg-amber-500 dark:bg-amber-400"
                                              : improved
                                                ? "bg-primary"
                                                : "bg-foreground/55"
                                        }`}
                                        style={{ width: `${fillPct}%` }}
                                      />
                                    </span>
                                  </>
                                ) : cell?.status === "running" ? (
                                  <span className="mx-auto size-1.5 rounded-full bg-primary [animation:ui-breathe_1.1s_ease-in-out_infinite] motion-reduce:animate-none" />
                                ) : (
                                  <span className="mx-auto size-1 rounded-full bg-muted-foreground/35" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* In-place rubric & output diff drawer directly under the selected row */}
                      <div
                        className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                        style={{
                          gridTemplateRows: selectedForRow && inspectedCell ? "1fr" : "0fr",
                          opacity: selectedForRow && inspectedCell ? 1 : 0,
                        }}
                      >
                        <div className={`min-h-0 min-w-0 overflow-clip ${selectedForRow ? "" : "pointer-events-none"}`}>
                          {selectedForRow && inspectedCell && inspectedSetup ? (
                            <div className="mt-1.5 mb-2 rounded-[13px] bg-muted/45 p-3.5 text-xs">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span className="font-medium text-foreground">{inspectedSetup.name}</span>
                                  {inspectedCell.score !== undefined ? (
                                    <span className={`font-mono tabular-nums ${inspectedCell.passed ? "text-foreground" : "font-medium text-destructive"}`}>
                                      {inspectedCell.score.toFixed(2)}
                                    </span>
                                  ) : null}
                                  {selectedForRow.setupId !== baselineId &&
                                  baseCell?.score !== undefined &&
                                  inspectedCell.score !== undefined ? (
                                    <span className="tabular-nums text-muted-foreground">
                                      vs {baseCell.score.toFixed(2)} {baselineSetup?.name} ({formatDelta(inspectedCell.score - baseCell.score)})
                                    </span>
                                  ) : null}
                                  {inspectedCell.latencyMs !== undefined ? (
                                    <span className="tabular-nums text-muted-foreground">· {inspectedCell.latencyMs} ms</span>
                                  ) : null}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setSelected(null)}
                                  className={`cursor-pointer rounded-full px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-card hover:text-foreground ${INTERACTION_FOCUS}`}
                                >
                                  <TextMorph>Close</TextMorph>
                                </button>
                              </div>

                              {inspectedCell.reason ? (
                                <p
                                  className={`mt-2 leading-relaxed ${
                                    inspectedCell.passed === false
                                      ? "text-destructive"
                                      : isCellRegression(inspectedCell, baseCell, regressionThreshold)
                                        ? "text-amber-600 dark:text-amber-400"
                                        : "text-muted-foreground"
                                  }`}
                                >
                                  {inspectedCell.reason}
                                </p>
                              ) : null}

                              {inspectedCell.output ? (
                                <p className="mt-2 rounded-[9px] bg-card/75 px-3 py-2 leading-relaxed text-foreground/90">
                                  “{inspectedCell.output}”
                                </p>
                              ) : null}

                              {inspectedCell.rubric && inspectedCell.rubric.length > 0 ? (
                                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                                  {inspectedCell.rubric.map((crit) => (
                                    <div key={crit.label} className="inline-flex items-center gap-2">
                                      <span className="text-[11px] text-muted-foreground">{crit.label}</span>
                                      <span className="h-[3px] w-10 overflow-hidden rounded-full bg-card" aria-hidden="true">
                                        <span
                                          className={`block h-full rounded-full ${crit.passed ? "bg-foreground" : "bg-destructive"}`}
                                          style={{ width: `${Math.round(crit.score * 100)}%` }}
                                        />
                                      </span>
                                      <span className={`font-mono text-[10.5px] tabular-nums ${crit.passed ? "text-foreground" : "text-destructive"}`}>
                                        {crit.score.toFixed(2)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
