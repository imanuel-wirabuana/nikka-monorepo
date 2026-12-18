// Hairline UI · run-pulse · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Bell, Play, RotateCw, Square } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { usePulseTape, type PulseEventKind, type RunPulseEvent } from "./use-pulse-tape";
import { INTERACTION_FOCUS, INTERACTION_PRESS } from "./ui-interaction-motion";

export type { PulseEventKind, RunPulseEvent } from "./use-pulse-tape";

/* ─────────────────────────────────────────────────────────
 * RUN PULSE: honest agent heartbeat tape & stall detector
 *
 *   hierarchy  open live-activity header + honest gap readout
 *              over a spring-scrubbable event pulse tape with
 *              a hatched "usual gap" tolerance zone and clickable
 *              categorical legend — never shows a fake percent bar
 *   palette    categorical --chart-1..4 ticks mark Tool calls,
 *              Writes, Searches and Thinking; amber warns strictly
 *              when silence exceeds the usual gap or hits a rate
 *              limit; red marks a stopped/failed run
 *   actions    Stalled offers inline Nudge & Stop; Rate-limited
 *              shows honest retry countdown; Stopped offers Resume
 * ───────────────────────────────────────────────────────── */

export type RunPulseStatus = "working" | "quiet-command" | "stalled" | "rate-limited" | "stopped";

export interface RunPulseProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Task name shown above the live activity headline. */
  runTitle: string;
  /** Present-tense action currently underway (e.g. "Editing summary.test.ts"). */
  activity: string;
  status: RunPulseStatus;
  /** Seconds elapsed since the last recorded event. */
  lastEventSecAgo: number;
  /** Usual maximum gap in seconds between events (e.g. 20). */
  usualGapSec?: number;
  /** Formatted total run elapsed time (e.g. "2:46"). */
  elapsedLabel: string;
  /** Events per minute cadence (e.g. 13). */
  eventsPerMin?: number;
  /** Time axis labels shown underneath the pulse tape. */
  axisLabels?: readonly [string, string, string];
  events: readonly RunPulseEvent[];
  /** Optional cumulative counts per kind (defaults to counts from `events`). */
  counts?: Partial<Record<PulseEventKind, number>>;
  /** Command running quietly without emitting events (for `quiet-command`). */
  quietCommand?: string;
  /** Seconds until retry and attempt info (for `rate-limited`). */
  retryInSec?: number;
  retryAttempt?: string;
  /** Cause and preserved work note (for `stopped`). */
  stoppedDetail?: string;
  onNudge?: () => void | Promise<unknown>;
  onStop?: () => void | Promise<unknown>;
  onRetryNow?: () => void | Promise<unknown>;
  onResume?: () => void | Promise<unknown>;
}

const KIND_ORDER: PulseEventKind[] = ["tool", "write", "search", "think"];

const KIND_META: Record<PulseEventKind, { label: string; plural: string; bar: string }> = {
  tool: { label: "Tool call", plural: "Tool calls", bar: "bg-[var(--chart-1)]" },
  write: { label: "Write", plural: "Writes", bar: "bg-[var(--chart-2)]" },
  search: { label: "Search", plural: "Searches", bar: "bg-[var(--chart-3)]" },
  think: { label: "Thinking", plural: "Thinking", bar: "bg-[var(--chart-4)]" },
};

const HATCH_BAND: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent 0px, transparent 4px, color-mix(in oklab, var(--foreground) 12%, transparent) 4px, color-mix(in oklab, var(--foreground) 12%, transparent) 5.5px)",
};

const STATUS_LABEL: Record<RunPulseStatus, string> = {
  working: "Working",
  "quiet-command": "Quiet command",
  stalled: "Stalled",
  "rate-limited": "Rate limited",
  stopped: "Stopped",
};

export function RunPulse({
  runTitle,
  activity,
  status,
  lastEventSecAgo,
  usualGapSec = 20,
  elapsedLabel,
  eventsPerMin,
  axisLabels = ["1:30", "2:00", "2:30"],
  events,
  counts: countsProp,
  quietCommand,
  retryInSec,
  retryAttempt,
  stoppedDetail,
  onNudge,
  onStop,
  onRetryNow,
  onResume,
  className = "",
  ...rest
}: RunPulseProps) {
  const latestEventId = events.length > 0 ? events[events.length - 1].id : null;
  const [activeId, setActiveId] = React.useState<string | null>(latestEventId);
  const [spotlightKind, setSpotlightKind] = React.useState<PulseEventKind | null>(null);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);

  const { trackRef, reticleRef, tapeProps, scrubbing, sortedEvents, activeEvent } = usePulseTape({
    events,
    activeId,
    onActiveChange: setActiveId,
  });

  const resolvedCounts = React.useMemo(() => {
    const derived: Record<PulseEventKind, number> = { tool: 0, write: 0, search: 0, think: 0 };
    for (const ev of events) derived[ev.kind]++;
    return {
      tool: countsProp?.tool ?? derived.tool,
      write: countsProp?.write ?? derived.write,
      search: countsProp?.search ?? derived.search,
      think: countsProp?.think ?? derived.think,
    };
  }, [events, countsProp]);

  const isStalled = status === "stalled" || (status === "working" && lastEventSecAgo > usualGapSec * 1.5);
  const isAmber = isStalled || status === "rate-limited";
  const isStopped = status === "stopped";

  // Usual-gap band occupies the right 18% of the tape; silence fraction fills across it honestly
  const bandWidthPct = 18;
  const silenceRatio = Math.min(1.6, Math.max(0, lastEventSecAgo / Math.max(1, usualGapSec)));
  const gapBarWidthPct = Math.min(28, silenceRatio * bandWidthPct);

  async function runAction(name: string, fn?: () => void | Promise<unknown>) {
    if (!fn) return;
    setBusyAction(name);
    try {
      await fn();
    } finally {
      setBusyAction(null);
    }
  }

  const inspected = activeEvent ?? (events.length > 0 ? events[events.length - 1] : null);

  return (
    <div className={`w-full max-w-[620px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,620px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open heartbeat header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-xs text-muted-foreground">{runTitle}</div>
              <div className="mt-1 text-[17px] font-medium leading-snug tracking-[-0.02em] text-foreground @[24rem]:text-[19px]">
                <TextMorph animateWidth={false}>{activity}</TextMorph>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                {status === "quiet-command" && quietCommand ? (
                  <span className="text-muted-foreground">
                    Running <span className="font-mono text-[11px] text-foreground/85">{quietCommand}</span> ·{" "}
                    <NumberRoll value={lastEventSecAgo} duration={260} className="text-foreground/85" /> s quiet (expected)
                  </span>
                ) : isStalled ? (
                  <span className="text-amber-600 dark:text-amber-400">
                    No events for <NumberRoll value={lastEventSecAgo} duration={260} className="font-medium" /> s · usually under{" "}
                    {usualGapSec} s
                  </span>
                ) : status === "rate-limited" ? (
                  <span className="text-amber-600 dark:text-amber-400">
                    {retryAttempt ? `${retryAttempt} · ` : ""}
                    {retryInSec !== undefined ? (
                      <>
                        retrying in <NumberRoll value={retryInSec} duration={260} className="font-medium" /> s
                      </>
                    ) : (
                      "waiting for provider quota"
                    )}
                  </span>
                ) : isStopped ? (
                  <span className="text-destructive">{stoppedDetail ?? "Run stopped before completion"}</span>
                ) : (
                  <span className="text-muted-foreground">
                    Last event <NumberRoll value={lastEventSecAgo} duration={240} className="text-foreground/85" /> s ago · usually under{" "}
                    {usualGapSec} s
                  </span>
                )}
              </div>
            </div>

            <span
              className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[11.5px] font-medium ${
                isStopped ? "text-destructive" : isAmber ? "text-amber-600 dark:text-amber-400" : "text-foreground"
              }`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  isStopped
                    ? "bg-destructive"
                    : isAmber
                      ? "bg-amber-500 dark:bg-amber-400"
                      : status === "quiet-command"
                        ? "bg-foreground/65"
                        : "bg-primary [animation:ui-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none"
                }`}
              />
              <TextMorph>{STATUS_LABEL[status]}</TextMorph>
            </span>
          </div>

          {/* Inline intervention bar for Stalled, Rate-limited or Stopped runs */}
          {(isStalled && (onNudge || onStop)) ||
          (status === "rate-limited" && onRetryNow) ||
          (isStopped && onResume) ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[13px] bg-muted/45 px-3 py-2.5 text-xs">
              <span className="text-muted-foreground">
                {isStalled
                  ? "Silence crossed the usual gap — nudge the agent or stop cleanly."
                  : status === "rate-limited"
                    ? "Backing off automatically until the rate-limit window resets."
                    : "Work completed before stop is preserved."}
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                {isStalled && onNudge ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => runAction("nudge", onNudge)}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <Bell aria-hidden="true" className="size-3" />
                    <TextMorph>{busyAction === "nudge" ? "Nudging" : "Nudge"}</TextMorph>
                  </button>
                ) : null}
                {isStalled && onStop ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => runAction("stop", onStop)}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-55 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <Square aria-hidden="true" className="size-2.5 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : null}
                {status === "rate-limited" && onRetryNow ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => runAction("retry", onRetryNow)}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-55 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <RotateCw aria-hidden="true" className={`size-3 ${busyAction === "retry" ? "animate-spin" : ""}`} />
                    <TextMorph>{busyAction === "retry" ? "Retrying" : "Retry now"}</TextMorph>
                  </button>
                ) : null}
                {isStopped && onResume ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => runAction("resume", onResume)}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-default disabled:opacity-60 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <Play aria-hidden="true" className="size-3 fill-current" />
                    <TextMorph>{busyAction === "resume" ? "Resuming" : "Resume"}</TextMorph>
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Spring-scrubbable event pulse tape */}
          <div className="mt-5">
            {/* Active / scrubbed event readout */}
            <div className="flex min-h-[20px] items-center justify-between gap-2 text-xs">
              {inspected ? (
                <div className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className={`h-3 w-[2.5px] shrink-0 rounded-full ${KIND_META[inspected.kind].bar}`} />
                  <span className="shrink-0 tabular-nums text-muted-foreground">{inspected.time}</span>
                  <span className="shrink-0 text-muted-foreground/75">{KIND_META[inspected.kind].label}</span>
                  <span className="truncate font-medium text-foreground">{inspected.label}</span>
                  {inspected.detail ? (
                    <span className="hidden shrink-0 font-mono text-[11px] text-muted-foreground @[28rem]:inline">
                      · {inspected.detail}
                    </span>
                  ) : null}
                </div>
              ) : (
                <span className="text-muted-foreground">Waiting for first event…</span>
              )}
            </div>

            {/* Interactive pulse tape track */}
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Inspect run pulse event tape"
              aria-valuemin={0}
              aria-valuemax={Math.max(0, sortedEvents.length - 1)}
              aria-valuenow={inspected ? Math.max(0, sortedEvents.findIndex((e) => e.id === inspected.id)) : 0}
              aria-valuetext={inspected ? `${inspected.time}, ${KIND_META[inspected.kind].label}: ${inspected.label}` : "No events"}
              {...tapeProps}
              className={`relative mt-2 h-14 w-full select-none overflow-x-clip touch-pan-y cursor-ew-resize rounded-[12px] bg-muted/35 ${INTERACTION_FOCUS}`}
            >
              {/* Usual-gap tolerance band anchored to Now (right edge) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1.5 right-1.5 bottom-1.5 rounded-[7px]"
                style={{ width: `${bandWidthPct}%`, ...HATCH_BAND }}
              >
                <span className="absolute top-1 left-1.5 font-mono text-[9.5px] text-muted-foreground/85">
                  {usualGapSec}s
                </span>
              </div>

              {/* Trailing live silence indicator on the right edge */}
              {gapBarWidthPct > 1 ? (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute right-0 bottom-0 h-[2.5px] transition-[width,background-color] duration-350 ${
                    isStalled ? "bg-amber-500 dark:bg-amber-400" : isStopped ? "bg-destructive/75" : "bg-foreground/30"
                  }`}
                  style={{ width: `${gapBarWidthPct}%` }}
                />
              ) : null}

              {/* Quiet center hairline */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-1/2 h-px bg-border/75" />

              {/* Event pulse ticks */}
              {events.map((ev) => {
                const isSelected = inspected?.id === ev.id;
                const dimmed = spotlightKind !== null && ev.kind !== spotlightKind;
                const heightPx = Math.round(12 + (ev.intensity ?? 0.65) * 18);
                const leftPct = Math.max(2, Math.min(98, ev.position * 100));
                return (
                  <span
                    key={ev.id}
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1/2 w-[2.5px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[opacity,transform] duration-200 ${
                      KIND_META[ev.kind].bar
                    } ${dimmed ? "opacity-20" : isSelected ? "scale-y-125 opacity-100" : "opacity-85"}`}
                    style={{ left: `${leftPct}%`, height: `${heightPx}px` }}
                  />
                );
              })}

              {/* Spring-driven hairline scrubber reticle */}
              <div
                ref={reticleRef}
                data-reticle=""
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 will-change-transform transition-opacity duration-200 ${
                  inspected || scrubbing ? "opacity-100" : "opacity-0"
                }`}
              >
                <div className="absolute top-1 bottom-1 left-0 flex -translate-x-1/2 flex-col items-center">
                  <span className="size-1.5 rounded-full bg-foreground" />
                  <span className="w-px flex-1 bg-foreground/70" />
                </div>
              </div>
            </div>

            {/* Time markers underneath tape */}
            <div className="mt-1.5 flex items-center justify-between font-mono text-[10.5px] tabular-nums text-muted-foreground/75">
              <span>{axisLabels[0]}</span>
              <span>{axisLabels[1]}</span>
              <span>{axisLabels[2]}</span>
            </div>
          </div>

          {/* Clickable categorical legend + cadence summary */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
            <div role="group" aria-label="Spotlight event category" className="flex flex-wrap items-center gap-1.5">
              {KIND_ORDER.map((k) => {
                const active = spotlightKind === k;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSpotlightKind((prev) => (prev === k ? null : k))}
                    className={`inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-full px-2 text-xs transition-colors ${
                      active
                        ? "bg-accent text-foreground"
                        : spotlightKind !== null
                          ? "text-muted-foreground/55 hover:bg-muted/50 hover:text-foreground"
                          : "text-muted-foreground hover:bg-muted/55 hover:text-foreground"
                    } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <span aria-hidden="true" className={`h-2.5 w-[2.5px] rounded-full ${KIND_META[k].bar}`} />
                    <span>{KIND_META[k].plural}</span>
                    <NumberRoll value={resolvedCounts[k]} duration={260} className="font-medium text-foreground" />
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-2 text-[11.5px] tabular-nums text-muted-foreground">
              <span className="font-medium text-foreground/90">{elapsedLabel}</span>
              <span>elapsed</span>
              {eventsPerMin !== undefined ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    <NumberRoll value={eventsPerMin} duration={260} className="font-medium text-foreground/90" />/min
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
