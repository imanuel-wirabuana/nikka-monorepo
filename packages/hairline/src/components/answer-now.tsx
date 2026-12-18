// Hairline UI · answer-now · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ArrowRight, ChevronDown, RotateCcw, Square } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { StatusButton, type ActionStatus } from "./status-button";
import { TextMorph } from "./text-morph";
import { EASE_OUT, INTERACTION_FOCUS, INTERACTION_PRESS, useInteractionReducedMotion } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * ANSWER NOW: honest interruptible reasoning on one calm surface
 *
 *   hierarchy  big tabular elapsed figure ("14 s so far") above a
 *              full-width hairline caliper ruler — zero divider
 *              lines, zero nested boxes, zero green success badges
 *   ruler      every step lands a precision hairline tick along
 *              the ruler (source reads rise taller in --primary);
 *              an open dotted tail measures live wait without a
 *              fabricated percentage
 *   early      when offerEarly opens, an inline trade-off bar
 *              names the exact step & source count beside Answer now;
 *              pressing it closes the open tail, tucks the step list
 *              into a quiet disclosure, and reveals the reply in place
 * ───────────────────────────────────────────────────────── */

export type AnswerNowStatus = "thinking" | "wrapping" | "early" | "done" | "stopped";
export type AnswerNowStepKind = "reason" | "source" | "verify";

export interface AnswerNowStep {
  id: string;
  label: string;
  /** Source name or domain when the step read external evidence. */
  source?: string;
  /** Step duration in milliseconds, shown once settled. */
  durationMs?: number;
  kind?: AnswerNowStepKind;
}

export interface AnswerNowProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Optional prompt or topic line shown quietly at the top. */
  prompt?: string;
  /** Optional small context line under the prompt (e.g. "Billing review"). */
  context?: string;
  status: AnswerNowStatus;
  steps: readonly AnswerNowStep[];
  /** Whole seconds spent thinking. Omit to count automatically while thinking. */
  elapsedSeconds?: number;
  /** Show the honest "Answer now" trade-off offer while thinking. */
  offerEarly?: boolean;
  /** Optional note shown before Answer now unlocks, e.g. "Answer now from 8 s". */
  offerHint?: string;
  /** Rendered reply once answered early or completed. */
  answer?: React.ReactNode;
  /** Short trade-off note shown beside Answer now (auto-computed when omitted). */
  tradeoffNote?: string;
  /** Called when the user takes an early answer (or answers from stopped steps). */
  onAnswerNow?: () => Promise<unknown> | void;
  /** Called when the user escalates an early answer or resumes a stopped run. */
  onThinkThrough?: () => Promise<unknown> | void;
  /** Called when the user stops thinking mid-run. */
  onStop?: () => void;
  /** Expand or collapse the reasoning steps. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const RULER_SLOTS = 36;

function formatStepTime(ms?: number) {
  if (ms == null) return null;
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function RulerTick({ kind, active, reduced }: { kind: AnswerNowStepKind; active: boolean; reduced: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const entered = React.useRef(false);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || entered.current) return;
    entered.current = true;
    if (reduced) return;
    const anim = el.animate(
      [
        { opacity: 0, transform: "scaleY(0.25)" },
        { opacity: 1, transform: "scaleY(1.22)", offset: 0.45 },
        { opacity: 1, transform: "scaleY(1)" },
      ],
      { duration: 340, easing: EASE_OUT },
    );
    return () => anim.cancel();
  }, [reduced]);

  const isSource = kind === "source";
  return (
    <span
      ref={ref}
      className={`block w-[2px] origin-bottom rounded-full transition-opacity duration-300 motion-reduce:transition-none ${
        isSource ? "h-4 bg-primary" : "h-2.5 bg-foreground/75"
      } ${active ? "opacity-100" : "opacity-85"}`}
    />
  );
}

export function AnswerNow({
  prompt,
  context,
  status,
  steps,
  elapsedSeconds,
  offerEarly = false,
  offerHint,
  answer,
  tradeoffNote,
  onAnswerNow,
  onThinkThrough,
  onStop,
  open: openProp,
  defaultOpen,
  onOpenChange,
  className = "",
  ...rest
}: AnswerNowProps) {
  const reduced = useInteractionReducedMotion();
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen ?? (status === "thinking" || status === "stopped"));
  const [seenStatus, setSeenStatus] = React.useState(status);
  const [tickSeconds, setTickSeconds] = React.useState(elapsedSeconds ?? 0);
  const [earlyAction, setEarlyAction] = React.useState<ActionStatus>("idle");
  const [resumeAction, setResumeAction] = React.useState<ActionStatus>("idle");
  const [error, setError] = React.useState("");
  const answerRef = React.useRef<HTMLDivElement>(null);
  const prevAnswerShown = React.useRef(false);

  if (seenStatus !== status) {
    setSeenStatus(status);
    if (openProp === undefined) {
      if (status === "wrapping" || status === "early" || status === "done") setInnerOpen(false);
      else if (status === "thinking" || status === "stopped") setInnerOpen(true);
    }
    if (status === "thinking") {
      setEarlyAction("idle");
      setResumeAction("idle");
      setError("");
    }
  }

  React.useEffect(() => {
    if (elapsedSeconds !== undefined || (status !== "thinking" && status !== "wrapping")) return;
    const id = window.setInterval(() => setTickSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [elapsedSeconds, status]);

  const open = openProp !== undefined ? openProp : innerOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const seconds = elapsedSeconds !== undefined ? elapsedSeconds : tickSeconds;
  const sourceCount = React.useMemo(() => new Set(steps.filter((s) => s.source).map((s) => s.source)).size, [steps]);
  const isActive = status === "thinking" || status === "wrapping";
  const showOffer = status === "thinking" && offerEarly && steps.length > 0 && Boolean(onAnswerNow);
  const showStopped = status === "stopped" && (Boolean(onAnswerNow) || Boolean(onThinkThrough));
  const showAnswer = (status === "early" || status === "done") && Boolean(answer);

  React.useLayoutEffect(() => {
    const el = answerRef.current;
    const wasShown = prevAnswerShown.current;
    prevAnswerShown.current = showAnswer;
    if (!el || !showAnswer || wasShown || reduced) return;
    const anim = el.animate(
      [
        { opacity: 0, transform: "translateY(8px)", filter: "blur(4px)" },
        { opacity: 1, transform: "none", filter: "blur(0px)" },
      ],
      { duration: 360, easing: EASE_OUT },
    );
    return () => anim.cancel();
  }, [showAnswer, reduced]);

  const pillLabel =
    status === "thinking"
      ? "Thinking"
      : status === "wrapping"
        ? "Wrapping up"
        : status === "early"
          ? "Answered early"
          : status === "stopped"
            ? "Stopped"
            : "Completed";

  const timeCaption =
    status === "thinking"
      ? "so far"
      : status === "wrapping"
        ? "finishing early"
        : status === "early"
          ? "early reply"
          : status === "stopped"
            ? "when stopped"
            : "total think";

  const announcement =
    status === "early"
      ? `Answered early after ${seconds} seconds from ${steps.length} steps.`
      : status === "done"
        ? `Finished thinking in ${seconds} seconds.`
        : status === "stopped"
          ? `Stopped thinking at ${seconds} seconds with ${steps.length} steps kept.`
          : showOffer
            ? `Answer now available with ${steps.length} steps and ${sourceCount} sources.`
            : "";

  async function triggerEarly() {
    if (!onAnswerNow || earlyAction === "pending") return;
    setError("");
    setEarlyAction("pending");
    try {
      await onAnswerNow();
      setEarlyAction("idle");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Could not generate an early answer.");
      setEarlyAction("error");
    }
  }

  async function triggerThinkThrough() {
    if (!onThinkThrough || resumeAction === "pending") return;
    setError("");
    setResumeAction("pending");
    try {
      await onThinkThrough();
      setResumeAction("idle");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Could not continue reasoning.");
      setResumeAction("error");
    }
  }

  const defaultTradeoff = `${steps.length} ${steps.length === 1 ? "step" : "steps"}${sourceCount ? `, ${sourceCount} ${sourceCount === 1 ? "source" : "sources"}` : ""} · skips the rest`;

  // Map steps cleanly along the full-width hairline caliper ruler
  const stepPositions = React.useMemo(() => {
    const map = new Map<number, AnswerNowStep>();
    const total = steps.length;
    if (!total) return map;
    const span = isActive ? Math.min(RULER_SLOTS - 6, Math.max(total * 3, 8)) : RULER_SLOTS - 1;
    steps.forEach((step, idx) => {
      const slot = total === 1 ? Math.min(4, span) : Math.round(((idx + 1) / total) * span);
      map.set(Math.min(RULER_SLOTS - 1, Math.max(0, slot)), step);
    });
    return map;
  }, [steps, isActive]);

  const headSlot = React.useMemo(() => {
    let max = 0;
    stepPositions.forEach((_, k) => {
      if (k > max) max = k;
    });
    return steps.length ? max : 2;
  }, [stepPositions, steps.length]);

  return (
    <div className={`w-full max-w-[560px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,560px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[24rem]:p-6">
          {/* Top prompt + quiet monochrome status pill */}
          {(prompt || context) ? (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {prompt ? <div className="text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground">{prompt}</div> : null}
                {context ? <div className="mt-0.5 text-xs text-muted-foreground">{context}</div> : null}
              </div>
              <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[11.5px] font-medium text-foreground">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    status === "thinking" || status === "wrapping"
                      ? "bg-primary [animation:ui-breathe_1.3s_ease-in-out_infinite] motion-reduce:animate-none"
                      : status === "early"
                        ? "bg-foreground/70"
                        : status === "stopped"
                          ? "bg-muted-foreground"
                          : "bg-foreground"
                  }`}
                />
                <TextMorph>{pillLabel}</TextMorph>
              </span>
            </div>
          ) : null}

          {/* Big hero elapsed counter + Stop / status action */}
          <div className={`${prompt || context ? "mt-5" : ""} flex min-h-7 items-center justify-between gap-3`}>
            <div className="flex items-baseline gap-2">
              <span aria-hidden="true" className="inline-flex items-baseline text-[26px] font-medium leading-none tracking-[-0.03em] text-foreground tabular-nums @[24rem]:text-[30px]">
                <NumberRoll value={seconds} direction="up" duration={360} />
                <span className="ml-0.5 text-[22px] font-normal text-foreground/85 @[24rem]:text-[24px]">s</span>
              </span>
              <TextMorph className="text-[13px] text-muted-foreground">{timeCaption}</TextMorph>
              <span className="sr-only">{`${pillLabel}, ${seconds} seconds, ${steps.length} steps, ${sourceCount} sources`}</span>
            </div>

            {status === "thinking" && onStop ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop thinking"
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-muted px-3 text-xs font-medium text-foreground hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <Square aria-hidden="true" className="size-2.5 fill-current" />
                <span>Stop</span>
              </button>
            ) : !prompt && !context ? (
              <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[11.5px] font-medium text-foreground">
                <TextMorph>{pillLabel}</TextMorph>
              </span>
            ) : null}
          </div>

          {/* Full-width hairline reasoning caliper ruler */}
          <div className="mt-4" aria-hidden="true">
            <div className="relative flex h-5 items-end justify-between">
              {/* Hairline baseline spanning active progress */}
              <span
                className="pointer-events-none absolute inset-x-0 bottom-[5px] h-px bg-border"
              />
              <span
                className="pointer-events-none absolute bottom-[5px] left-0 h-px bg-foreground/65 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                style={{ width: `${Math.round(((headSlot + 0.5) / RULER_SLOTS) * 100)}%` }}
              />
              {Array.from({ length: RULER_SLOTS }, (_, slot) => {
                const landed = stepPositions.get(slot);
                const pastHead = slot > headSlot;
                if (landed) {
                  const kind = landed.kind ?? (landed.source ? "source" : "reason");
                  return (
                    <span key={slot} className="relative z-10 flex h-5 w-1 items-end justify-center pb-[3px]">
                      <RulerTick kind={kind} active={isActive && slot === headSlot} reduced={reduced} />
                    </span>
                  );
                }
                return (
                  <span key={slot} className="relative z-10 flex h-5 w-1 items-end justify-center pb-[4px]">
                    <span
                      className={`block size-[2px] rounded-full transition-opacity duration-300 motion-reduce:transition-none ${
                        pastHead && !isActive ? "opacity-0" : pastHead ? "bg-muted-foreground/35" : "bg-foreground/25"
                      }`}
                    />
                  </span>
                );
              })}
            </div>
          </div>

          {/* Quiet metrics + steps disclosure toggle (zero border!) */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-foreground/65" aria-hidden="true" />
                <span>Steps</span>
                <NumberRoll value={steps.length} duration={300} className="font-medium text-foreground" />
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                <span>Sources</span>
                <NumberRoll value={sourceCount} duration={300} className="font-medium text-foreground" />
              </span>
              {status === "thinking" && !offerEarly && offerHint ? (
                <span className="text-muted-foreground/75">{offerHint}</span>
              ) : null}
            </div>

            {steps.length > 0 ? (
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-full px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground ${INTERACTION_FOCUS}`}
              >
                <TextMorph>{open ? "Hide steps" : "Show steps"}</TextMorph>
                <ChevronDown
                  aria-hidden="true"
                  className="size-3.5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                  style={{ transform: open ? "rotate(180deg)" : "none" }}
                />
              </button>
            ) : null}
          </div>

          {/* Actions sit above the steps: a streamed step must never push the button the reader is reaching for. */}
          {/* Honest mid-think Answer Now offer — ONE calm tonal surface, zero border */}
          <div
            className={`grid grid-cols-1 transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${showOffer ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"}`}
            aria-hidden={!showOffer}
          >
            <div className="min-h-0 min-w-0 overflow-clip">
              <div className="mt-5 flex flex-col gap-3 rounded-[14px] bg-muted/55 px-4 py-3 @[26rem]:flex-row @[26rem]:items-center @[26rem]:justify-between">
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-foreground">Take an early answer</div>
                  <div className="mt-0.5 [overflow-wrap:anywhere] text-xs text-muted-foreground">{tradeoffNote ?? defaultTradeoff}</div>
                </div>
                <StatusButton
                  size="sm"
                  variant="primary"
                  status={earlyAction}
                  onClick={triggerEarly}
                  icon={<ArrowRight aria-hidden="true" className="size-3.5" />}
                  labels={{ idle: "Answer now", pending: "Wrapping up", success: "Ready", error: "Try again" }}
                  className="w-fit shrink-0"
                />
              </div>
            </div>
          </div>

          {/* Stopped run actions */}
          <div
            className={`grid grid-cols-1 transition-[grid-template-rows,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${showStopped ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"}`}
            aria-hidden={!showStopped}
          >
            <div className="min-h-0 min-w-0 overflow-clip">
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] bg-muted/55 px-4 py-3">
                <span className="text-xs text-muted-foreground">
                  Kept <NumberRoll value={steps.length} className="font-medium text-foreground" /> {steps.length === 1 ? "step" : "steps"} from this run.
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {onThinkThrough ? (
                    <button
                      type="button"
                      onClick={triggerThinkThrough}
                      disabled={resumeAction === "pending"}
                      className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 text-xs font-medium text-foreground hover:bg-accent disabled:cursor-default disabled:opacity-50 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                    >
                      <RotateCcw aria-hidden="true" className="size-3" />
                      <TextMorph>{resumeAction === "pending" ? "Resuming" : "Resume"}</TextMorph>
                    </button>
                  ) : null}
                  {onAnswerNow ? (
                    <StatusButton
                      size="sm"
                      variant="primary"
                      status={earlyAction}
                      onClick={triggerEarly}
                      labels={{ idle: "Answer from these", pending: "Writing", success: "Done", error: "Try again" }}
                    />
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Inline error */}
          <div
            role="alert"
            className={`grid grid-cols-1 transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${error ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
          >
            <div className="min-h-0 min-w-0 overflow-clip">
              {error ? <p className="pt-3 text-xs text-red-600 dark:text-red-400">{error}</p> : null}
            </div>
          </div>

          {/* Reasoning steps fold — open typographic list, zero horizontal dividers */}
          <div
            className={`grid grid-cols-1 transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"}`}
            aria-hidden={!open}
          >
            <div className="min-h-0 min-w-0 overflow-clip">
              <div className="pt-4">
                {steps.length === 0 ? (
                  <p className="text-[13px] text-muted-foreground">Starting to reason…</p>
                ) : (
                  <ol className="space-y-2.5">
                    {steps.map((step, i) => {
                      const kind = step.kind ?? (step.source ? "source" : "reason");
                      const isLive = status === "thinking" && i === steps.length - 1;
                      const dur = formatStepTime(step.durationMs);
                      return (
                        <li
                          key={step.id}
                          className="flex min-w-0 items-baseline gap-2.5 text-[13px] leading-5"
                          style={reduced ? undefined : { animation: `ui-fade-up 280ms ${EASE_OUT} backwards` }}
                        >
                          <span className="flex w-2.5 shrink-0 items-center justify-center self-center">
                            <span
                              aria-hidden="true"
                              className={`size-1.5 rounded-full ${
                                kind === "source" ? "bg-primary" : "bg-foreground/55"
                              } ${isLive ? "[animation:ui-breathe_1.3s_ease-in-out_infinite] motion-reduce:animate-none" : ""}`}
                            />
                          </span>
                          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="[overflow-wrap:anywhere] text-foreground/95">{step.label}</span>
                            {step.source ? (
                              <span className="truncate font-mono text-[11.5px] text-muted-foreground">{step.source}</span>
                            ) : null}
                          </div>
                          {dur ? <span className="shrink-0 text-[11.5px] text-muted-foreground/75 tabular-nums">{dur}</span> : null}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          </div>

          {/* Settled answer — breathing space, zero box/divider wall */}
          {showAnswer ? (
            <div ref={answerRef} className="mt-5 space-y-3.5">
              <div className="text-[14px] leading-6 text-foreground">{answer}</div>
              {status === "early" && onThinkThrough ? (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-muted-foreground">
                    Answered early from <NumberRoll value={steps.length} className="font-medium text-foreground" /> steps
                    {sourceCount ? (
                      <>
                        {" · "}
                        <NumberRoll value={sourceCount} className="font-medium text-foreground" /> {sourceCount === 1 ? "source" : "sources"}
                      </>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    onClick={triggerThinkThrough}
                    disabled={resumeAction === "pending"}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-muted px-3 text-xs font-medium text-foreground hover:bg-accent disabled:cursor-default disabled:opacity-50 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <RotateCcw aria-hidden="true" className="size-3" />
                    <TextMorph>{resumeAction === "pending" ? "Starting pass" : "Think it through"}</TextMorph>
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
        <span role="status" aria-live="polite" className="sr-only">{announcement}</span>
      </div>
    </div>
  );
}
