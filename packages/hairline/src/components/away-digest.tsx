// Hairline UI · away-digest · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, ChevronDown, FileCode2, Play, RotateCcw, Undo2 } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  useDigestScrubber,
  type AwayDigestEvent,
  type AwayEventKind,
} from "./use-digest-scrubber";
import { INTERACTION_FOCUS, INTERACTION_PRESS, interactionIcon, useInteractionReducedMotion } from "./ui-interaction-motion";

export type { AwayDigestEvent, AwayEventKind } from "./use-digest-scrubber";

/* ─────────────────────────────────────────────────────────
 * AWAY DIGEST: spring-guided scrubbable catch-up timeline
 *
 *   hierarchy  open away-window header with Mark caught up over
 *              a borderless scrubbable hairline timeline, direct
 *              Needs-you resolution rows, autonomous Decisions
 *              with inline Undo, and one compact outcome footer
 *   signature  direct pointer/keyboard timeline scrubbing powered
 *              by createSpring (zero React re-renders per pixel),
 *              magnetic event detents, hatched idle/stopped zones
 *              and bidirectional pin <-> row cross-highlighting
 *   palette    calm monochrome & tonal grey; --primary for agent
 *              decisions; amber strictly for Needs-you blockers;
 *              red strictly for errors or stopped-run alerts
 * ───────────────────────────────────────────────────────── */

export interface AwayDigestProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Run or task name shown above the header. */
  runTitle: string;
  /** Clock time when the user left (e.g. "2:10 PM"). */
  leftAt: string;
  /** Clock time now (e.g. "3:34 PM"). */
  nowAt: string;
  /** Human-readable elapsed away duration (e.g. "1h 24m"). */
  durationLabel: string;
  /** Optional midpoint axis label (e.g. "2:50 PM"). */
  midAt?: string;
  events: readonly AwayDigestEvent[];
  /** Optional normalized [start, end] span rendered as hatched idle/stopped time on the timeline. */
  idleRange?: readonly [number, number];
  /** Caption shown over the hatched idle range (e.g. "Idle · 32m"). */
  idleLabel?: string;
  /** If the run halted while away, explain why here. */
  stoppedReason?: string;
  /** Files created or modified during the away window. */
  filesTouched?: readonly string[];
  /** Controlled caught-up state. */
  caughtUp?: boolean;
  defaultCaughtUp?: boolean;
  onCaughtUpChange?: (caughtUp: boolean) => void;
  onResolve?: (eventId: string, action: string) => void | Promise<unknown>;
  onUndoDecision?: (eventId: string, reverted: boolean) => void | Promise<unknown>;
  onResume?: () => void | Promise<unknown>;
  onSelectFile?: (path: string) => void;
}

const HATCH_IDLE: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent 0px, transparent 4px, color-mix(in oklab, var(--foreground) 12%, transparent) 4px, color-mix(in oklab, var(--foreground) 12%, transparent) 5.5px)",
};

const KIND_LABEL: Record<AwayEventKind, string> = {
  step: "Step",
  decision: "Decided",
  "needs-you": "Needs you",
  error: "Error",
};

function pinGeometry(ev: AwayDigestEvent) {
  if (ev.kind === "error") {
    return { height: 26, stem: "bg-destructive/80", cap: "bg-destructive size-1.5" };
  }
  if (ev.kind === "needs-you") {
    if (ev.resolvedWith) {
      return { height: 15, stem: "bg-foreground/45", cap: "bg-foreground size-1.5" };
    }
    return { height: 26, stem: "bg-amber-500/80 dark:bg-amber-400/80", cap: "bg-amber-500 dark:bg-amber-400 size-1.5" };
  }
  if (ev.kind === "decision") {
    if (ev.reverted) {
      return { height: 10, stem: "bg-muted-foreground/35", cap: "border border-muted-foreground/65 bg-card size-1.5" };
    }
    return { height: 22, stem: "bg-primary/80", cap: "bg-primary size-1.5" };
  }
  return { height: 13, stem: "bg-foreground/30", cap: "bg-foreground/75 size-1" };
}

function EventDot({ ev }: { ev: AwayDigestEvent }) {
  if (ev.kind === "error") return <span aria-hidden="true" className="block size-1.5 shrink-0 rounded-full bg-destructive" />;
  if (ev.kind === "needs-you") {
    return (
      <span
        aria-hidden="true"
        className={`block size-1.5 shrink-0 rounded-full ${
          ev.resolvedWith ? "bg-foreground" : "bg-amber-500 dark:bg-amber-400"
        }`}
      />
    );
  }
  if (ev.kind === "decision") {
    return (
      <span
        aria-hidden="true"
        className={`block size-1.5 shrink-0 rounded-full ${
          ev.reverted ? "border border-muted-foreground/65" : "bg-primary"
        }`}
      />
    );
  }
  return <span aria-hidden="true" className="block size-1.5 shrink-0 rounded-full bg-foreground/55" />;
}

export function AwayDigest({
  runTitle,
  leftAt,
  nowAt,
  durationLabel,
  midAt,
  events,
  idleRange,
  idleLabel,
  stoppedReason,
  filesTouched,
  caughtUp: caughtUpProp,
  defaultCaughtUp = false,
  onCaughtUpChange,
  onResolve,
  onUndoDecision,
  onResume,
  onSelectFile,
  className = "",
  ...rest
}: AwayDigestProps) {
  const reduced = useInteractionReducedMotion();
  const [ownCaughtUp, setOwnCaughtUp] = React.useState(defaultCaughtUp);
  const isCaughtUp = caughtUpProp !== undefined ? caughtUpProp : ownCaughtUp;

  const initialFocusId = React.useMemo(() => {
    const urgent =
      events.find((e) => e.kind === "needs-you" && !e.resolvedWith) ??
      events.find((e) => e.kind === "error") ??
      events.find((e) => e.kind === "decision") ??
      events[events.length - 1] ??
      null;
    return urgent?.id ?? null;
  }, [events]);

  const [activeId, setActiveId] = React.useState<string | null>(initialFocusId);
  const [showFullLog, setShowFullLog] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [resuming, setResuming] = React.useState(false);

  const {
    trackRef,
    needleRef,
    trackProps,
    scrubbing,
    sortedEvents,
    activeEvent: inspected,
  } = useDigestScrubber({
    events,
    activeId,
    onActiveChange: setActiveId,
  });

  const needsYou = events.filter((e) => e.kind === "needs-you");
  const openNeedsCount = needsYou.filter((e) => !e.resolvedWith).length;
  const decisions = events.filter((e) => e.kind === "decision");
  const stepsCount = events.filter((e) => e.kind === "step").length;
  const errorsCount = events.filter((e) => e.kind === "error").length;

  function toggleCaughtUp() {
    const next = !isCaughtUp;
    if (caughtUpProp === undefined) setOwnCaughtUp(next);
    onCaughtUpChange?.(next);
  }

  async function handleResolve(ev: AwayDigestEvent, action: string) {
    setBusyId(ev.id);
    try {
      await onResolve?.(ev.id, action);
    } finally {
      setBusyId(null);
    }
  }

  async function handleUndoDecision(ev: AwayDigestEvent) {
    setBusyId(ev.id);
    try {
      await onUndoDecision?.(ev.id, !ev.reverted);
    } finally {
      setBusyId(null);
    }
  }

  async function handleResume() {
    if (!onResume) return;
    setResuming(true);
    try {
      await onResume();
    } finally {
      setResuming(false);
    }
  }

  return (
    <div className={`w-full max-w-[620px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,620px)]"><div /></div>
      <div className="@container w-full">
        <div
          className={`rounded-[20px] border border-border bg-card p-4 text-card-foreground transition-opacity duration-300 @[26rem]:p-6 ${
            isCaughtUp ? "opacity-80" : "opacity-100"
          }`}
        >
          {/* Open hero header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="truncate font-medium text-foreground/85">{runTitle}</span>
                <span aria-hidden="true">·</span>
                <span>Left {leftAt}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="text-[20px] font-medium leading-tight tracking-[-0.025em] text-foreground @[24rem]:text-[22px]">
                  While you were away
                </span>
                <span className="text-sm tabular-nums text-muted-foreground">{durationLabel}</span>
              </div>
            </div>

            <button
              type="button"
              aria-pressed={isCaughtUp}
              onClick={toggleCaughtUp}
              className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                isCaughtUp
                  ? "bg-accent text-foreground"
                  : "bg-muted text-foreground hover:bg-accent"
              } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <span className="relative flex size-3.5 items-center justify-center">
                <Check aria-hidden="true" className="absolute size-3.5" style={interactionIcon(isCaughtUp, reduced)} />
                <span
                  aria-hidden="true"
                  className="absolute size-1.5 rounded-full bg-foreground/70"
                  style={interactionIcon(!isCaughtUp, reduced)}
                />
              </span>
              <TextMorph>{isCaughtUp ? "Caught up" : "Mark caught up"}</TextMorph>
            </button>
          </div>

          {/* Optional halted-while-away strip (borderless tonal plate) */}
          {stoppedReason ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[13px] bg-muted/50 px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2 text-xs">
                <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-destructive" />
                <span className="[overflow-wrap:anywhere] text-foreground">{stoppedReason}</span>
              </div>
              {onResume ? (
                <button
                  type="button"
                  disabled={resuming}
                  onClick={handleResume}
                  className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  <Play aria-hidden="true" className="size-3 fill-current" />
                  <TextMorph>{resuming ? "Resuming" : "Resume run"}</TextMorph>
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Spring-guided scrubbable hairline event timeline */}
          <div className="mt-5">
            {/* Live scrubbed event readout */}
            <div className="flex min-h-[20px] items-center justify-between gap-2 text-xs">
              {inspected ? (
                <div className="flex min-w-0 items-center gap-2">
                  <EventDot ev={inspected} />
                  <span className="shrink-0 tabular-nums text-muted-foreground">{inspected.time}</span>
                  <span className="shrink-0 text-muted-foreground/75">{KIND_LABEL[inspected.kind]}</span>
                  <span className="truncate font-medium text-foreground">{inspected.title}</span>
                </div>
              ) : (
                <span className="text-muted-foreground">Scrub timeline or hover any item below</span>
              )}
            </div>

            {/* Interactive scrubbable hairline canvas */}
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Scrub away-window timeline"
              aria-valuemin={0}
              aria-valuemax={Math.max(0, sortedEvents.length - 1)}
              aria-valuenow={inspected ? Math.max(0, sortedEvents.findIndex((e) => e.id === inspected.id)) : 0}
              aria-valuetext={inspected ? `${inspected.time}, ${KIND_LABEL[inspected.kind]}: ${inspected.title}` : "No event selected"}
              {...trackProps}
              className={`relative mt-2 h-14 w-full select-none overflow-x-clip touch-pan-y cursor-ew-resize rounded-[10px] ${INTERACTION_FOCUS}`}
            >
              {/* Hatched idle / stopped span */}
              {idleRange ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 bottom-4 overflow-hidden rounded-[6px]"
                  style={{
                    left: `${Math.max(0, Math.min(1, idleRange[0])) * 100}%`,
                    width: `${Math.max(0, Math.min(1, idleRange[1]) - Math.max(0, Math.min(1, idleRange[0]))) * 100}%`,
                    ...HATCH_IDLE,
                  }}
                >
                  {idleLabel ? (
                    <span className="absolute top-1 left-2 text-[10px] font-medium text-muted-foreground/85">{idleLabel}</span>
                  ) : null}
                </div>
              ) : null}

              {/* Hairline axis + quarter ticks */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-4 h-px bg-border" />
              {[0, 0.25, 0.5, 0.75, 1].map((mark) => (
                <span
                  key={mark}
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-[13px] h-[6px] w-px bg-border"
                  style={{ left: `${mark * 100}%` }}
                />
              ))}

              {/* Event pins */}
              {events.map((ev) => {
                const geo = pinGeometry(ev);
                const isActive = activeId === ev.id;
                const posPct = Math.max(0, Math.min(1, ev.position)) * 100;
                return (
                  <span
                    key={ev.id}
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-4 flex -translate-x-1/2 flex-col items-center"
                    style={{ left: `${posPct}%` }}
                  >
                    <span
                      className={`rounded-full transition-transform duration-200 ${geo.cap} ${
                        isActive ? "scale-150" : "scale-100"
                      }`}
                    />
                    <span
                      className={`w-[1.5px] transition-[height,opacity] duration-250 ${geo.stem} ${
                        isActive ? "opacity-100" : "opacity-75"
                      }`}
                      style={{ height: `${geo.height}px` }}
                    />
                  </span>
                );
              })}

              {/* Spring-driven vertical hairline scrubber needle (GPU translate3d, zero React re-renders) */}
              <div
                ref={needleRef}
                data-needle=""
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 will-change-transform transition-opacity duration-200 ${
                  activeId || scrubbing ? "opacity-100" : "opacity-0"
                }`}
              >
                <div className="absolute top-1.5 bottom-2.5 left-0 -translate-x-1/2 flex flex-col items-center">
                  <span className="size-1.5 rotate-45 rounded-[1px] bg-foreground" />
                  <span className="w-px flex-1 bg-foreground/65" />
                </div>
              </div>
            </div>

            {/* Clock boundaries + compact count strip */}
            <div className="flex items-center justify-between text-[11px] tabular-nums text-muted-foreground/80">
              <span>Left {leftAt}</span>
              {midAt ? <span className="hidden @[22rem]:inline">{midAt}</span> : null}
              <span>Now {nowAt}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-foreground/55" />
                <NumberRoll value={stepsCount} duration={260} className="font-medium text-foreground" />{" "}
                {stepsCount === 1 ? "step" : "steps"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
                <NumberRoll value={decisions.length} duration={260} className="font-medium text-foreground" />{" "}
                {decisions.length === 1 ? "decision" : "decisions"}
              </span>
              {needsYou.length > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${openNeedsCount > 0 ? "bg-amber-500 dark:bg-amber-400" : "bg-foreground"}`}
                  />
                  <NumberRoll value={openNeedsCount} duration={260} className="font-medium text-foreground" />{" "}
                  {openNeedsCount === 1 ? "needs you" : "need you"}
                </span>
              ) : null}
              {errorsCount > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-destructive" />
                  <NumberRoll value={errorsCount} duration={260} className="font-medium text-foreground" />{" "}
                  {errorsCount === 1 ? "error" : "errors"}
                </span>
              ) : null}
            </div>
          </div>

          {/* Borderless Needs-you section (rendered ONLY when waiting/resolved items exist — never an empty box) */}
          {needsYou.length > 0 ? (
            <div className="mt-6">
              <div className="mb-1.5 flex items-center gap-2 text-xs">
                <span className="font-medium text-foreground">Needs you</span>
                <NumberRoll value={openNeedsCount} duration={260} className="text-muted-foreground" />
              </div>
              <div className="space-y-1" role="list" aria-label="Items needing your input">
                {needsYou.map((ev) => {
                  const isActive = activeId === ev.id;
                  const actions = ev.actions ?? ["Approve", "Skip"];
                  const isBusy = busyId === ev.id;
                  return (
                    <div
                      key={ev.id}
                      role="listitem"
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") setActiveId(ev.id);
                      }}
                      onFocus={() => setActiveId(ev.id)}
                      className={`rounded-[13px] px-3 py-2.5 transition-colors duration-200 ${
                        isActive ? "bg-muted/70" : "bg-muted/30 hover:bg-muted/55"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2.5">
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <span className="mt-[7px] flex shrink-0"><EventDot ev={ev} /></span>
                          <div className="min-w-0">
                            <div className={`text-[13px] font-medium ${ev.resolvedWith ? "text-muted-foreground" : "text-foreground"}`}>
                              {ev.title}
                            </div>
                            <div className="mt-0.5 text-xs text-muted-foreground">
                              <span className="tabular-nums">{ev.time}</span>
                              {ev.detail ? ` · ${ev.detail}` : ""}
                            </div>
                          </div>
                        </div>

                        {ev.resolvedWith ? (
                          <span className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-card px-2.5 text-xs text-muted-foreground">
                            <Check aria-hidden="true" className="size-3 text-foreground" />
                            <span>{ev.resolvedWith}</span>
                          </span>
                        ) : (
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {actions.map((action, idx) => (
                              <button
                                key={action}
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleResolve(ev, action)}
                                className={`inline-flex h-7 cursor-pointer items-center rounded-full px-3 text-xs font-medium transition-colors disabled:cursor-default disabled:opacity-55 ${
                                  idx === 0
                                    ? "bg-primary text-primary-foreground hover:opacity-90"
                                    : "bg-card text-foreground hover:bg-accent"
                                } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                              >
                                {action}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Borderless Decided-for-you section with timeline-synced Undo */}
          {decisions.length > 0 ? (
            <div className="mt-6">
              <div className="mb-1.5 flex items-center gap-2 text-xs">
                <span className="font-medium text-foreground">Decided for you</span>
                <span className="tabular-nums text-muted-foreground">{decisions.length}</span>
              </div>
              <div className="space-y-1" role="list" aria-label="Autonomous decisions made while away">
                {decisions.map((ev) => {
                  const isActive = activeId === ev.id;
                  const isBusy = busyId === ev.id;
                  return (
                    <div
                      key={ev.id}
                      role="listitem"
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") setActiveId(ev.id);
                      }}
                      onFocus={() => setActiveId(ev.id)}
                      className={`flex items-start justify-between gap-3 rounded-[13px] px-3 py-2.5 transition-colors duration-200 ${
                        isActive ? "bg-muted/70" : "hover:bg-muted/40"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <span className="mt-[7px] flex shrink-0"><EventDot ev={ev} /></span>
                        <div className="min-w-0">
                          <div
                            className={`text-[13px] font-medium transition-colors ${
                              ev.reverted ? "text-muted-foreground line-through decoration-muted-foreground/50" : "text-foreground"
                            }`}
                          >
                            {ev.title}
                          </div>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            <span className="tabular-nums">{ev.time}</span>
                            {ev.reverted ? " · Reverted" : ev.detail ? ` · ${ev.detail}` : ""}
                          </div>
                        </div>
                      </div>

                      {onUndoDecision ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUndoDecision(ev)}
                          className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-55 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                        >
                          {ev.reverted ? (
                            <RotateCcw aria-hidden="true" className="size-3" />
                          ) : (
                            <Undo2 aria-hidden="true" className="size-3" />
                          )}
                          <TextMorph>{ev.reverted ? "Redo" : "Undo"}</TextMorph>
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Compact open outcome footer (zero 3-box stat cards) */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {filesTouched && filesTouched.length > 0 ? (
                filesTouched.map((path) => {
                  const base = path.split("/").pop() ?? path;
                  return (
                    <button
                      key={path}
                      type="button"
                      title={path}
                      onClick={() => onSelectFile?.(path)}
                      className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-[6px] bg-muted/55 px-2 font-mono text-[11px] text-foreground/85 transition-colors hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                    >
                      <FileCode2 aria-hidden="true" className="size-3 text-muted-foreground" />
                      <span>{base}</span>
                    </button>
                  );
                })
              ) : (
                <span className="text-xs text-muted-foreground">{events.length} events recorded</span>
              )}
            </div>

            <button
              type="button"
              aria-expanded={showFullLog}
              onClick={() => setShowFullLog((prev) => !prev)}
              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <TextMorph>{showFullLog ? "Hide log" : `All ${events.length} events`}</TextMorph>
              <ChevronDown
                aria-hidden="true"
                className={`size-3 transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  showFullLog ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {/* Expandable chronological full event log */}
          <div
            className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{ gridTemplateRows: showFullLog ? "1fr" : "0fr", opacity: showFullLog ? 1 : 0 }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${showFullLog ? "" : "pointer-events-none"}`}>
              <div className="mt-3 rounded-[13px] bg-muted/40 p-2">
                <div className="space-y-0.5" role="list" aria-label="Full chronological away log">
                  {sortedEvents.map((ev) => {
                    const isActive = activeId === ev.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") setActiveId(ev.id);
                        }}
                        onClick={() => setActiveId(ev.id)}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left text-xs transition-colors ${
                          isActive ? "bg-card text-foreground" : "text-muted-foreground hover:bg-card/55 hover:text-foreground"
                        } ${INTERACTION_FOCUS}`}
                      >
                        <EventDot ev={ev} />
                        <span className="w-14 shrink-0 tabular-nums text-[11px] text-muted-foreground">{ev.time}</span>
                        <span className={`min-w-0 flex-1 truncate ${ev.reverted ? "line-through opacity-65" : ""}`}>
                          {ev.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
