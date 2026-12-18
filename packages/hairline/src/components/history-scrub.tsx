// Hairline UI · history-scrub · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, GitCommitHorizontal, History, RotateCcw } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeCumulativeDiffToLive,
  computeLineageArcs,
  useHistoryScrubber,
  type HistorySnapshot,
} from "./use-history-scrubber";
import {
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  interactionIcon,
  useInteractionReducedMotion,
} from "./ui-interaction-motion";

export { computeCumulativeDiffToLive, computeLineageArcs } from "./use-history-scrubber";
export type {
  CumulativeDiffSummary,
  HistoryDiffLine,
  HistorySnapshot,
  LineageArc,
} from "./use-history-scrubber";

/* ─────────────────────────────────────────────────────────
 * HISTORY SCRUB: precision timeline instrument with lineage arcs
 *
 *   form       tight horizontal instrument bar (not a KPI card):
 *              compact inline version badge, Snapshot / Diff vs Live
 *              toggle, dense magnitude ruler with floating capsule,
 *              curved SVG restoration lineage arcs, and diff plate
 *   signature  magnitude ticks lift magnetically under a spring
 *              needle carrying a clamped floating readout capsule;
 *              pressing Restore shoots a new checkpoint forward
 *              and draws a curved SVG lineage arc (v9 -> v13) over
 *              the rail so rollback provenance stays visible
 *   palette    calm monochrome ink for history ticks & Live pin,
 *              --primary for historical preview, lineage arcs and
 *              Restore CTA, destructive red strictly for removals
 * ───────────────────────────────────────────────────────── */

export type HistoryInspectMode = "snapshot" | "diff";

export interface HistoryScrubProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  subject: string;
  context?: string;
  snapshots: readonly HistorySnapshot[];
  /** Optional initial selected snapshot index (defaults to latest Live checkpoint). */
  defaultIndex?: number;
  /** Label prefix before the version number (e.g. "v" -> "v12", "r" -> "r48"). */
  versionPrefix?: string;
  /** Called live whenever the user scrubs or steps onto a snapshot. */
  onPreview?: (snapshot: HistorySnapshot, index: number) => void;
  /** Called when the user confirms restoring an older checkpoint. */
  onRestore?: (snapshot: HistorySnapshot) => void | Promise<void>;
}

const INT_FMT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

export function HistoryScrub({
  subject,
  context,
  snapshots: snapshotsProp,
  defaultIndex,
  versionPrefix = "v",
  onPreview,
  onRestore,
  className = "",
  ...rest
}: HistoryScrubProps) {
  const reduced = useInteractionReducedMotion();
  const propSig = React.useMemo(() => snapshotsProp.map((s) => s.id).join("|"), [snapshotsProp]);

  const [appended, setAppended] = React.useState<{ sig: string; items: HistorySnapshot[] }>(() => ({
    sig: propSig,
    items: [],
  }));

  const timeline = React.useMemo(
    () => [...snapshotsProp, ...(appended.sig === propSig ? appended.items : [])],
    [appended, propSig, snapshotsProp],
  );

  const lastIdx = Math.max(0, timeline.length - 1);
  const initialIdx =
    defaultIndex !== undefined ? Math.max(0, Math.min(lastIdx, defaultIndex)) : lastIdx;

  const [cursor, setCursor] = React.useState<{ sig: string; index: number }>(() => ({
    sig: propSig,
    index: initialIdx,
  }));
  const activeIdx = cursor.sig === propSig ? Math.min(lastIdx, Math.max(0, cursor.index)) : initialIdx;

  const [inspectMode, setInspectMode] = React.useState<HistoryInspectMode>("snapshot");
  const [restoreState, setRestoreState] = React.useState<"idle" | "restoring">("idle");

  const handleIndexChange = React.useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(lastIdx, next));
      setCursor({ sig: propSig, index: clamped });
      const snap = timeline[clamped];
      if (snap) onPreview?.(snap, clamped);
    },
    [lastIdx, onPreview, propSig, timeline],
  );

  const { trackRef, needleRef, capsuleRef, setTickRef, dragging, surfaceProps } = useHistoryScrubber({
    count: timeline.length,
    index: activeIdx,
    onIndexChange: handleIndexChange,
  });

  const active = timeline[activeIdx] ?? timeline[lastIdx];
  const live = timeline[lastIdx];
  const isLive = activeIdx === lastIdx;

  const lineageArcs = React.useMemo(() => computeLineageArcs(timeline), [timeline]);
  const cumulative = React.useMemo(
    () => computeCumulativeDiffToLive(timeline, activeIdx),
    [timeline, activeIdx],
  );

  async function handleRestore() {
    if (isLive || !active || restoreState === "restoring") return;
    setRestoreState("restoring");
    try {
      await onRestore?.(active);
      const nextNum = (live?.number ?? timeline.length) + 1;
      const fresh: HistorySnapshot = {
        id: `${active.id}-restored-${nextNum}`,
        version: `${versionPrefix}${nextNum}`,
        number: nextNum,
        title: `Restored ${active.version}: ${active.title}`,
        author: "You",
        timestamp: "Just now",
        magnitude: Math.max(0.58, active.magnitude),
        added: active.added,
        removed: active.removed,
        restoredFromId: active.id,
        restoredFrom: active.version,
        preview: active.preview,
      };
      const nextLength = timeline.length + 1;
      setAppended((prev) => ({
        sig: propSig,
        items: [...(prev.sig === propSig ? prev.items : []), fresh],
      }));
      setCursor({ sig: propSig, index: nextLength - 1 });
      setInspectMode("snapshot");
      onPreview?.(fresh, nextLength - 1);
    } finally {
      setRestoreState("idle");
    }
  }

  return (
    <div className={`w-full max-w-[640px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,640px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[18px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-5">
          {/* Compact instrument toolbar: subject + inline version pill on left, mode & Restore pinned on right */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="inline-flex h-6 items-center gap-0.5 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground">
                <span className="text-muted-foreground">{versionPrefix}</span>
                <NumberRoll value={active?.number ?? 1} duration={240} format={INT_FMT} />
              </span>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
                  <span className="font-medium text-foreground">{subject}</span>
                  {context ? (
                    <span className="text-muted-foreground">· {context}</span>
                  ) : null}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${isLive ? "bg-foreground" : "bg-primary"}`}
                  />
                  <TextMorph>
                    {isLive
                      ? `Live · ${active?.timestamp ?? "now"}`
                      : `${cumulative.commitsBehind} ${cumulative.commitsBehind === 1 ? "checkpoint" : "checkpoints"} behind Live`}
                  </TextMorph>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {/* Snapshot vs Diff-to-Live compact switcher */}
              <div
                role="tablist"
                aria-label="Inspect checkpoint view"
                className="inline-flex items-center rounded-full bg-muted/65 p-0.5 text-[11px]"
              >
                {(["snapshot", "diff"] as const).map((m) => {
                  const selected = inspectMode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setInspectMode(m)}
                      className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors ${
                        selected ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                      } ${INTERACTION_FOCUS}`}
                    >
                      {m === "snapshot" ? "Snapshot" : "vs Live"}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={isLive || restoreState === "restoring"}
                onClick={handleRestore}
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors disabled:cursor-default disabled:opacity-45 ${
                  isLive
                    ? "bg-muted text-muted-foreground"
                    : "bg-primary text-primary-foreground hover:opacity-92"
                } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <span className="relative flex size-3 items-center justify-center">
                  <History aria-hidden="true" className="absolute size-3" style={interactionIcon(isLive, reduced)} />
                  <RotateCcw aria-hidden="true" className="absolute size-3" style={interactionIcon(!isLive, reduced)} />
                </span>
                <TextMorph>
                  {restoreState === "restoring"
                    ? "Restoring"
                    : isLive
                      ? "At Live"
                      : `Restore ${active?.version ?? ""}`}
                </TextMorph>
              </button>
            </div>
          </div>

          {/* Dense magnitude-tick ruler + curved SVG lineage arcs + floating spring needle capsule */}
          <div className="mt-5">
            <div className="overflow-x-clip px-[10px]">
              {/* Floating readout capsule riding directly on the spring scrub needle */}
              <div className="relative h-6 select-none">
                <div
                  ref={capsuleRef}
                  data-history-capsule=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 will-change-transform"
                >
                  <div className="absolute top-0 left-0 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-muted px-2.5 py-0.5 font-mono text-[10.5px] tabular-nums text-foreground">
                    <span className="font-medium">{active?.version}</span>
                    {active?.added !== undefined ? (
                      <span className="text-muted-foreground">+{active.added}</span>
                    ) : null}
                    {active?.removed !== undefined && active.removed > 0 ? (
                      <span className="text-destructive">−{active.removed}</span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div
                ref={trackRef}
                role="slider"
                tabIndex={0}
                aria-label="Scrub checkpoint history"
                aria-valuemin={0}
                aria-valuemax={lastIdx}
                aria-valuenow={activeIdx}
                aria-valuetext={`${active?.version ?? ""}: ${active?.title ?? ""}`}
                {...surfaceProps}
                className={`relative h-[86px] w-full cursor-ew-resize select-none touch-pan-y rounded-[10px] ${INTERACTION_FOCUS}`}
              >
                {/* Curved SVG restoration lineage arcs arching over the timeline */}
                {lineageArcs.length > 0 ? (
                  <svg
                    viewBox="0 0 1000 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[44px] w-full overflow-visible"
                  >
                    {lineageArcs.map((arc) => {
                      const x1 = arc.fromPct * 10;
                      const x2 = arc.toPct * 10;
                      const midX = (x1 + x2) / 2;
                      const span = Math.max(80, x2 - x1);
                      const ctrlY = Math.max(8, 84 - span * 0.14);
                      const highlighted =
                        activeIdx === arc.toIndex || activeIdx === arc.fromIndex || arc.isLiveTarget;
                      return (
                        <g key={arc.id}>
                          <path
                            d={`M${x1.toFixed(1)},88 Q${midX.toFixed(1)},${ctrlY.toFixed(1)} ${x2.toFixed(1)},88`}
                            fill="none"
                            stroke={highlighted ? "var(--primary)" : "var(--muted-foreground)"}
                            strokeOpacity={highlighted ? 0.78 : 0.32}
                            strokeWidth={highlighted ? 1.6 : 1.1}
                            strokeDasharray="4 3"
                            vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      );
                    })}
                  </svg>
                ) : null}

                {/* Lineage arc caption pill on apex of newest restored checkpoint */}
                {lineageArcs.length > 0 ? (
                  <div
                    aria-hidden="true"
                    style={{
                      left: `${(lineageArcs[lineageArcs.length - 1].fromPct + lineageArcs[lineageArcs.length - 1].toPct) / 2}%`,
                    }}
                    className="pointer-events-none absolute top-0.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-card px-1.5 py-px font-mono text-[9.5px] font-medium text-primary"
                  >
                    {lineageArcs[lineageArcs.length - 1].fromVersion} ↷ {lineageArcs[lineageArcs.length - 1].toVersion}
                  </div>
                ) : null}

                {/* Continuous horizontal hairline baseline */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-2 h-px bg-border" />

                {/* Span highlight connecting previewed snapshot to the anchored Live ghost pin */}
                {!isLive && lastIdx > 0 ? (
                  <div
                    aria-hidden="true"
                    style={{
                      left: `${(activeIdx / lastIdx) * 100}%`,
                      right: 0,
                      transition: reduced ? "none" : "left 240ms cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    className="pointer-events-none absolute bottom-[7px] h-[2px] bg-primary/40"
                  />
                ) : null}

                {/* Dense magnitude-sized hairline ticks with magnetic proximity lift */}
                {timeline.map((snap, i) => {
                  const pct = lastIdx > 0 ? (i / lastIdx) * 100 : 100;
                  const heightPx = Math.round(14 + Math.max(0.15, Math.min(1, snap.magnitude)) * 32);
                  const isActive = i === activeIdx;
                  const inGap = !isLive && i > activeIdx;

                  return (
                    <button
                      key={snap.id}
                      ref={(el) => setTickRef(i, el)}
                      type="button"
                      tabIndex={-1}
                      aria-label={`${snap.version}: ${snap.title}`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        handleIndexChange(i);
                      }}
                      style={{ left: `${pct}%` }}
                      className="absolute bottom-2 flex h-14 w-3.5 -translate-x-1/2 cursor-pointer items-end justify-center bg-transparent p-0 focus:outline-none"
                    >
                      <span
                        aria-hidden="true"
                        style={{ height: `${heightPx}px` }}
                        className={`block w-[2px] origin-bottom rounded-full transition-colors duration-150 will-change-transform ${
                          isActive
                            ? isLive
                              ? "bg-foreground"
                              : "bg-primary"
                            : inGap
                              ? "bg-primary/45"
                              : snap.restoredFrom
                                ? "bg-primary/70"
                                : snap.tag
                                  ? "bg-foreground/55"
                                  : "bg-foreground/26"
                        }`}
                      />
                    </button>
                  );
                })}

                {/* Dashed Ghost Pin anchored permanently at Live */}
                <div
                  aria-hidden={isLive}
                  className={`pointer-events-none absolute top-4 bottom-2 right-0 flex translate-x-1/2 flex-col items-center transition-opacity duration-200 ${
                    isLive ? "opacity-0" : "opacity-100"
                  }`}
                >
                  <span className="size-2 rounded-full border border-dashed border-foreground/65 bg-card" />
                  <span className="w-px flex-1 border-l border-dashed border-foreground/45" />
                </div>

                {/* Spring-driven vertical scrub needle */}
                <div
                  ref={needleRef}
                  data-history-needle=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 will-change-transform"
                >
                  <div className="absolute top-3 bottom-2 left-0 flex -translate-x-1/2 flex-col items-center">
                    <span
                      className={`size-2.5 rounded-full border-[1.5px] bg-card transition-transform duration-150 ${
                        dragging
                          ? "scale-125 border-primary"
                          : isLive
                            ? "border-foreground"
                            : "border-primary"
                      }`}
                    />
                    <span
                      className={`w-[1.5px] flex-1 ${
                        dragging || !isLive ? "bg-primary" : "bg-foreground/85"
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Clean axis footer with steppers & Jump to Live shortcut */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Older checkpoint"
                  disabled={activeIdx <= 0}
                  onClick={() => handleIndexChange(activeIdx - 1)}
                  className={`flex size-6 cursor-pointer items-center justify-center rounded-full bg-muted/65 text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-35 ${INTERACTION_FOCUS}`}
                >
                  <ChevronLeft className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Newer checkpoint"
                  disabled={activeIdx >= lastIdx}
                  onClick={() => handleIndexChange(activeIdx + 1)}
                  className={`flex size-6 cursor-pointer items-center justify-center rounded-full bg-muted/65 text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-35 ${INTERACTION_FOCUS}`}
                >
                  <ChevronRight className="size-3.5" />
                </button>
                <span className="ml-1 tabular-nums">
                  {activeIdx + 1} / {timeline.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {!isLive && live ? (
                  <button
                    type="button"
                    onClick={() => handleIndexChange(lastIdx)}
                    className={`cursor-pointer rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent ${INTERACTION_FOCUS}`}
                  >
                    Live ({live.version})
                  </button>
                ) : (
                  <span className="tabular-nums">
                    {active?.author} · {active?.timestamp}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Live Inspector Footer — toggles cleanly between single Snapshot and Cumulative Diff vs Live */}
          {active ? (
            <div className="mt-4 rounded-[12px] bg-muted/45 px-3.5 py-3 text-xs">
              {inspectMode === "diff" && !isLive ? (
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-medium text-foreground">
                      Restoring {active.version} rolls back {cumulative.commitsBehind}{" "}
                      {cumulative.commitsBehind === 1 ? "checkpoint" : "checkpoints"}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {cumulative.totalAdded} added · {cumulative.totalRemoved} removed since {active.version}
                    </span>
                  </div>

                  <div className="mt-2.5 space-y-1">
                    {cumulative.revertedTitles.slice(0, 4).map((line, i) => (
                      <div key={i} className="flex items-center gap-2 text-[11.5px] text-muted-foreground">
                        <GitCommitHorizontal aria-hidden="true" className="size-3.5 shrink-0 text-destructive/80" />
                        <span className="truncate">{line}</span>
                      </div>
                    ))}
                    {cumulative.revertedTitles.length > 4 ? (
                      <div className="pl-5 text-[11px] text-muted-foreground/80">
                        +{cumulative.revertedTitles.length - 4} more checkpoints
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      <span className="font-medium text-foreground">{active.title}</span>
                      {active.tag ? (
                        <span className="rounded-full bg-card px-2 py-0.5 text-[10.5px] text-muted-foreground">
                          {active.tag}
                        </span>
                      ) : null}
                      {active.restoredFrom ? (
                        <span className="rounded-full bg-card px-2 py-0.5 font-mono text-[10.5px] text-primary">
                          from {active.restoredFrom}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums">
                      <span className="hidden font-sans text-muted-foreground @[26rem]:inline">
                        {active.author} · {active.timestamp}
                      </span>
                      {active.added !== undefined ? (
                        <span className="text-foreground">+{active.added}</span>
                      ) : null}
                      {active.removed !== undefined ? (
                        <span className="text-destructive">−{active.removed}</span>
                      ) : null}
                    </div>
                  </div>

                  {active.preview && active.preview.length > 0 ? (
                    <div className="mt-2.5 space-y-1 font-mono text-[11px] leading-relaxed">
                      {active.preview.map((line, idx) => (
                        <div
                          key={idx}
                          className={`flex items-start gap-2 rounded-[6px] px-2 py-0.5 ${
                            line.kind === "add"
                              ? "bg-card/85 text-foreground"
                              : line.kind === "remove"
                                ? "bg-destructive/10 text-destructive"
                                : "text-muted-foreground"
                          }`}
                        >
                          <span aria-hidden="true" className="w-2.5 shrink-0 select-none opacity-75">
                            {line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}
                          </span>
                          <span className="min-w-0 break-words">{line.text}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
