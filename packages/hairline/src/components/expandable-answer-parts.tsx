// Hairline UI · expandable-answer · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { AlertCircle, ArrowUpRight, ChevronDown, CircleSlash, Copy, CornerDownRight, RotateCcw, Sparkle, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { EASE_OUT, EASE_THROW, INTERACTION_FOCUS, INTERACTION_PRESS, interactionIcon } from "./ui-interaction-motion";

export type ExpandableAnswerStatus = "streaming" | "done" | "stopped" | "error";
export type ExpandableFeedback = "up" | "down" | null;
export type ExpandableReasoningStatus = "running" | "done" | "error" | "cancelled";
export type ExpandableReasoningStepStatus = "pending" | "running" | "done" | "error";

export interface ExpandableReasoningStep {
  label: string;
  detail?: string;
  href?: string;
  status?: ExpandableReasoningStepStatus;
}

export interface ExpandableReasoning {
  steps: ExpandableReasoningStep[];
  status?: ExpandableReasoningStatus;
  /** Header while running. Defaults to "Thinking". */
  label?: string;
  /** Header once settled. Defaults to "Thought for Xs" when timing is known. */
  doneLabel?: string;
  /** Start timestamp (ms) for a live rolling timer while running. */
  startedAt?: number;
  /** Fixed duration (ms) once settled. */
  durationMs?: number;
  onStepClick?: (step: ExpandableReasoningStep, index: number) => void;
}

export interface ExpandableSource {
  title: string;
  url: string;
  snippet?: string;
  /** Optional favicon or mark, e.g. <img src="…" alt="" />. */
  icon?: React.ReactNode;
  /** Optional custom CSS colour for the source dot. Defaults to --chart-1..5. */
  color?: string;
}

export interface ExpandableSection {
  id: string;
  label: string;
  /** Whether this heading currently starts below the collapsed fold. */
  hidden?: boolean;
  /** What the section holds, shown beside it in the fold's contents (e.g. "Table", "3 steps"). */
  detail?: string;
}

export const CHART_TONES = [
  "var(--chart-1, var(--primary))",
  "var(--chart-2, var(--primary))",
  "var(--chart-3, var(--primary))",
  "var(--chart-4, var(--primary))",
  "var(--chart-5, var(--primary))",
] as const;

export const SHEEN =
  "text-foreground [mask-image:linear-gradient(90deg,rgb(0_0_0/0.42)_35%,#000_50%,rgb(0_0_0/0.42)_65%)] [mask-size:200%_100%] animate-[ui-sheen_1.4s_linear_infinite] motion-reduce:animate-none motion-reduce:[mask-image:none] motion-reduce:text-foreground/75";

const TWO_DIGITS = { minimumIntegerDigits: 2 };

export function sourceColor(source: ExpandableSource | undefined, index: number): string {
  return source?.color ?? CHART_TONES[index % CHART_TONES.length];
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Inline span that slides open horizontally without disturbing text baselines. */
function InlineReveal({ show, reduced, className = "", children }: { show: boolean; reduced: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span
      aria-hidden={!show || undefined}
      className={`grid ${className}`}
      style={{
        gridTemplateColumns: show ? "1fr" : "0fr",
        opacity: show ? 1 : 0,
        filter: show ? "blur(0px)" : "blur(3px)",
        transition: reduced ? "none" : `grid-template-columns 380ms ${EASE_OUT}, opacity ${show ? "260ms" : "150ms"} ${EASE_OUT}, filter 260ms ${EASE_OUT}`,
      }}
    >
      <span className="min-w-0 whitespace-nowrap [clip-path:inset(-4px_0)]">{children}</span>
    </span>
  );
}

function ElapsedSeconds({ ms, reduced }: { ms: number; reduced: boolean }) {
  const total = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(total / 60);
  return (
    <span className="inline-flex items-baseline tabular-nums">
      <InlineReveal show={minutes > 0} reduced={reduced}>
        <NumberRoll value={minutes} suffix="m" duration={480} />
        &nbsp;
      </InlineReveal>
      <NumberRoll value={minutes ? total % 60 : total} format={minutes ? TWO_DIGITS : undefined} suffix="s" direction="up" duration={480} />
    </span>
  );
}

function Spinner({ spinning = true }: { spinning?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`size-3 shrink-0 rounded-full border-[1.5px] border-border border-t-foreground/70 motion-reduce:animate-none ${spinning ? "animate-spin" : ""}`}
    />
  );
}

function DrawnCheck({ drawn, reduced, className = "size-3.5" }: { drawn: boolean; reduced: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className}>
      <path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        style={{ strokeDashoffset: drawn ? 0 : 1, transition: drawn && !reduced ? `stroke-dashoffset 360ms ${EASE_OUT} 90ms` : "none" }}
      />
    </svg>
  );
}

/* ── RailSegment ─────────────────────────────────────────── */

const RAIL_DRAW_MS = 260;

/**
 * The piece of rail between one step's mark and the next. The mark box is 7–22px down a row
 * with 5px padding, centred 13.5px across; the rail runs from just under one glyph (21px) to
 * the top of the next box (7px into the next row), about 2px clear of each, and draws downward
 * when it mounts, so a step that arrives while thinking is reached by the line first.
 */
function RailSegment({ fresh, delay, reduced }: { fresh: boolean; delay: number; reduced: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [mount] = React.useState(() => ({ fresh, delay }));
  React.useLayoutEffect(() => {
    if (reduced) return;
    const animation = ref.current?.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], {
      duration: mount.fresh ? RAIL_DRAW_MS : 220,
      delay: mount.delay,
      easing: EASE_OUT,
      fill: "backwards",
    });
    return () => animation?.cancel();
  }, [mount, reduced]);
  return <span ref={ref} aria-hidden="true" className="pointer-events-none absolute -bottom-[7px] left-[13px] top-[21px] z-[1] w-px origin-top bg-border" />;
}

/* ── ReasoningBand ───────────────────────────────────────── */

export interface ReasoningBandProps {
  reasoning: ExpandableReasoning;
  open: boolean;
  onToggle: () => void;
  meta?: React.ReactNode;
  reduced: boolean;
}

export function ReasoningBand({ reasoning, open, onToggle, meta, reduced }: ReasoningBandProps) {
  const status: ExpandableReasoningStatus = reasoning.status ?? "done";
  const running = status === "running";
  const panelId = React.useId();
  const listRef = React.useRef<HTMLDivElement>(null);
  const [listHeight, setListHeight] = React.useState<number | null>(null);
  const [initialCount] = React.useState(reasoning.steps.length);

  React.useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const next = el.offsetHeight;
      setListHeight((prev) => (prev === next ? prev : next));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [now, setNow] = React.useState(reasoning.startedAt ?? 0);
  const [endedAt, setEndedAt] = React.useState<number | undefined>(undefined);
  const [seenRunning, setSeenRunning] = React.useState(running);
  if (running !== seenRunning) {
    setSeenRunning(running);
    if (running && endedAt !== undefined) setEndedAt(undefined);
  }

  React.useEffect(() => {
    if (!running) {
      if (endedAt !== undefined || reasoning.startedAt === undefined) return;
      const frame = requestAnimationFrame(() => setEndedAt(Date.now()));
      return () => cancelAnimationFrame(frame);
    }
    if (reasoning.startedAt === undefined) return;
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [running, reasoning.startedAt, endedAt]);

  const took = reasoning.durationMs ?? (reasoning.startedAt !== undefined && endedAt !== undefined ? endedAt - reasoning.startedAt : undefined);
  const timed = status === "done" && !reasoning.doneLabel && took !== undefined;
  const settledLabel =
    status === "error" ? "Stopped with error" : status === "cancelled" ? "Stopped thinking" : timed ? "Thought for" : "Thought it through";
  const label = running ? (reasoning.label ?? "Thinking") : (reasoning.doneLabel ?? settledLabel);
  const showTime = (running && reasoning.startedAt !== undefined) || timed;
  const elapsedMs = running ? Math.max(0, now - (reasoning.startedAt ?? now)) : (took ?? 0);

  const headerKey = status === "error" ? "error" : status === "cancelled" ? "cancelled" : "sparkle";

  return (
    <div className="rounded-t-[17px] border-b border-border bg-muted/25">
      <div className="flex min-h-10 items-center justify-between gap-2 px-3.5 py-2 @[28rem]:px-5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className={`cursor-pointer -ml-1.5 inline-flex min-w-0 max-w-full items-center gap-2 rounded-lg px-1.5 py-1 text-[12.5px] font-medium transition-colors duration-150 hover:bg-accent ${INTERACTION_FOCUS}`}
        >
          <span aria-hidden="true" className={`relative flex size-3.5 shrink-0 items-center justify-center ${running ? "text-foreground" : "text-muted-foreground"}`}>
            <span className="absolute inset-0 flex items-center justify-center" style={interactionIcon(headerKey === "sparkle", reduced)}>
              <Sparkle className="size-3.5" fill="currentColor" strokeWidth={0} />
            </span>
            <span className="absolute inset-0 flex items-center justify-center text-red-600 dark:text-red-400" style={interactionIcon(headerKey === "error", reduced)}>
              <AlertCircle className="size-3.5" />
            </span>
            <span className="absolute inset-0 flex items-center justify-center" style={interactionIcon(headerKey === "cancelled", reduced)}>
              <CircleSlash className="size-3.5" />
            </span>
          </span>

          <span className="flex min-w-0 items-baseline">
            <span className={`min-w-0 truncate ${running ? SHEEN : "text-foreground/85"}`}>
              <TextMorph>{label}</TextMorph>
            </span>
            {(reasoning.startedAt !== undefined || reasoning.durationMs !== undefined) && (
              <InlineReveal show={showTime} reduced={reduced} className="shrink-0">
                <span className="pl-1 text-[12px] font-normal text-muted-foreground">
                  <ElapsedSeconds ms={elapsedMs} reduced={reduced} />
                </span>
              </InlineReveal>
            )}
            {reasoning.steps.length > 0 && (
              <span className="hidden shrink-0 items-baseline pl-1.5 text-[11.5px] font-normal text-muted-foreground @[22rem]:inline-flex">
                <span aria-hidden="true" className="pr-1.5 text-muted-foreground/50">
                  ·
                </span>
                <NumberRoll value={reasoning.steps.length} duration={480} />
                <span className="pl-[0.3em]">{reasoning.steps.length === 1 ? "step" : "steps"}</span>
              </span>
            )}
          </span>

          <ChevronDown
            aria-hidden="true"
            className={`size-3.5 shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            style={{ transitionTimingFunction: EASE_OUT }}
          />
        </button>

        {meta && <div className="shrink-0 text-[11.5px] text-muted-foreground">{meta}</div>}
      </div>

      <div
        id={panelId}
        inert={!open}
        className="overflow-clip"
        style={{
          height: open ? (listHeight ?? "auto") : 0,
          opacity: open ? 1 : 0,
          transition: reduced || listHeight === null ? "none" : `height 420ms ${EASE_OUT}, opacity 280ms ${EASE_OUT}`,
        }}
      >
        <div ref={listRef} className="border-t border-border/70 px-3.5 py-2 @[28rem]:px-5">
          {/* The trace: every mark sits on one rail, and a segment joins each mark to the next. */}
          <ul className="-mx-1.5 flex flex-col">
            {reasoning.steps.map((step, i) => {
              const last = i === reasoning.steps.length - 1;
              const stepStatus: ExpandableReasoningStepStatus =
                step.status ?? (last && running ? "running" : last && status === "error" ? "error" : "done");
              const failed = stepStatus === "error";
              const pending = stepStatus === "pending";
              const arrived = i >= initialCount;
              // Rows there from the start rise in turn; a step that arrives later waits for the rail to reach it.
              const rowDelay = arrived ? RAIL_DRAW_MS - 100 : Math.min(i * 65, 260);

              const rowInner = (
                <>
                  <span aria-hidden="true" className="relative mt-[2px] flex size-[15px] shrink-0 items-center justify-center">
                    <span className="absolute inset-0 flex items-center justify-center" style={interactionIcon(pending, reduced)}>
                      <span className="size-[9px] rounded-full border-[1.5px] border-[color-mix(in_oklab,var(--foreground)_22%,var(--border))]" />
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center" style={interactionIcon(stepStatus === "running", reduced)}>
                      <Spinner spinning={stepStatus === "running"} />
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center text-muted-foreground" style={interactionIcon(stepStatus === "done", reduced)}>
                      <DrawnCheck drawn={stepStatus === "done"} reduced={reduced} className="size-3.5" />
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center text-red-600 dark:text-red-400" style={interactionIcon(failed, reduced)}>
                      <X className="size-3.5" strokeWidth={2.3} />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1 text-[12.5px] leading-[19px]">
                    <span className={pending ? "text-muted-foreground" : "text-foreground/90"}>{step.label}</span>
                    {step.detail && (
                      <>
                        {" "}
                        <span className="whitespace-nowrap tabular-nums text-muted-foreground">{step.detail}</span>
                      </>
                    )}
                  </span>
                </>
              );

              const rowClass = `relative flex w-full items-start gap-2.5 rounded-md px-1.5 py-[5px] text-left ${INTERACTION_FOCUS}`;

              return (
                <li
                  key={`${i}-${step.label}`}
                  className="relative animate-[ui-fade-up_280ms_cubic-bezier(0.23,1,0.32,1)_backwards] motion-reduce:animate-none"
                  style={{ animationDelay: `${rowDelay}ms` }}
                >
                  {!last && <RailSegment fresh={i + 1 >= initialCount} delay={i + 1 >= initialCount ? 0 : Math.min((i + 1) * 65, 260)} reduced={reduced} />}
                  {step.href ? (
                    <a href={step.href} target="_blank" rel="noreferrer" className={`${rowClass} transition-colors hover:bg-accent`}>
                      {rowInner}
                    </a>
                  ) : reasoning.onStepClick ? (
                    <button type="button" onClick={() => reasoning.onStepClick?.(step, i)} className={`${rowClass} cursor-pointer transition-colors hover:bg-accent`}>
                      {rowInner}
                    </button>
                  ) : (
                    <div className={rowClass}>{rowInner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ── SourceDotStack ──────────────────────────────────────── */

export function SourceDotStack({ sources, ringClass = "ring-card" }: { sources: ExpandableSource[]; ringClass?: string }) {
  return (
    <span className="flex items-center -space-x-1.5" aria-hidden="true">
      {sources.slice(0, 4).map((source, i) =>
        source.icon ? (
          <span key={`${source.url}-${i}`} className={`flex size-3.5 items-center justify-center overflow-hidden rounded-full bg-background ring-2 ${ringClass}`}>
            {source.icon}
          </span>
        ) : (
          <span
            key={`${source.url}-${i}`}
            className={`size-3.5 rounded-full ring-2 ${ringClass}`}
            style={{ backgroundColor: sourceColor(source, i) }}
          />
        ),
      )}
    </span>
  );
}

/* ── SourcesDrawer ───────────────────────────────────────── */

export interface SourcesDrawerProps {
  id: string;
  sources: ExpandableSource[];
  open: boolean;
  activeIndex: number | null;
  onSelectSource?: (source: ExpandableSource, index: number) => void;
  reduced: boolean;
}

export function SourcesDrawer({ id, sources, open, activeIndex, onSelectSource, reduced }: SourcesDrawerProps) {
  const cardRefs = React.useRef<(HTMLAnchorElement | null)[]>([]);

  React.useEffect(() => {
    if (!open || activeIndex === null) return;
    const el = cardRefs.current[activeIndex];
    if (!el) return;
    const timer = window.setTimeout(() => {
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
      if (!reduced) {
        el.animate([{ transform: "scale(0.985)" }, { transform: "none" }], { duration: 340, easing: EASE_OUT });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [open, activeIndex, reduced]);

  if (!sources.length) return null;

  return (
    <div
      id={id}
      inert={!open}
      className="grid grid-cols-1"
      style={{
        gridTemplateRows: open ? "1fr" : "0fr",
        opacity: open ? 1 : 0,
        transition: reduced ? "none" : `grid-template-rows 420ms ${EASE_OUT}, opacity ${open ? "300ms" : "180ms"} ${EASE_OUT}`,
      }}
    >
      <div className={`min-h-0 min-w-0 overflow-clip ${open ? "" : "pointer-events-none"}`}>
        <div className="border-t border-border px-3.5 pb-2.5 pt-3 @[28rem]:px-5">
          <p className="mb-1 text-[11.5px] font-medium text-muted-foreground">Sources</p>

          <ol className="-mx-2 flex flex-col">
            {sources.map((source, i) => {
              const active = activeIndex === i;
              return (
                <li key={`${source.url}-${i}`}>
                  <a
                    ref={(node) => {
                      cardRefs.current[i] = node;
                    }}
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-current={active || undefined}
                    onClick={() => onSelectSource?.(source, i)}
                    className={`group flex min-w-0 items-start gap-2.5 rounded-[10px] px-2 py-2 text-left transition-colors duration-150 ${
                      active ? "bg-muted" : "hover:bg-accent"
                    } ${INTERACTION_FOCUS}`}
                  >
                    <span
                      className={`mt-px inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-[5px] px-1 text-[10.5px] font-medium leading-none tabular-nums transition-colors duration-200 ${
                        active ? "bg-foreground text-background" : "bg-muted text-muted-foreground group-hover:bg-background"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[12.5px] font-medium leading-[18px] text-foreground @[28rem]:line-clamp-1">{source.title}</span>
                      <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11.5px] leading-4 text-muted-foreground">
                        {source.icon ? (
                          <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center overflow-hidden rounded-full">
                            {source.icon}
                          </span>
                        ) : (
                          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: sourceColor(source, i) }} />
                        )}
                        <span className="shrink-0">{hostnameOf(source.url)}</span>
                        {source.snippet && <span className="hidden min-w-0 truncate text-muted-foreground/80 @[28rem]:block">{source.snippet}</span>}
                      </span>
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/60 transition-[translate,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground motion-reduce:transition-none"
                    />
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

/* ── AnswerFooterBar ─────────────────────────────────────── */

function ToolbarIconButton({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`cursor-pointer disabled:cursor-default relative flex size-7 items-center justify-center rounded-lg transition-colors duration-150 hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40 ${
        pressed ? "bg-accent text-foreground" : "text-muted-foreground"
      } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
    >
      {children}
    </button>
  );
}

function ThumbGlyph({ down, filled, reduced }: { down?: boolean; filled: boolean; reduced: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const first = React.useRef(true);
  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!filled || reduced) return;
    ref.current?.animate([{ transform: "scale(0.78) rotate(-9deg)" }, { transform: "none" }], { duration: 420, easing: EASE_THROW });
  }, [filled, reduced]);
  const Icon = down ? ThumbsDown : ThumbsUp;
  return (
    <span ref={ref} className="flex">
      <Icon className="size-3.5" style={{ fill: filled ? "currentColor" : "transparent", transition: reduced ? "none" : `fill 220ms ${EASE_OUT}` }} />
    </span>
  );
}

export interface AnswerFooterBarProps {
  footerRef?: React.Ref<HTMLDivElement>;
  copyText?: string;
  onRegenerate?: () => void;
  feedback?: ExpandableFeedback;
  defaultFeedback?: ExpandableFeedback;
  onFeedback?: (value: ExpandableFeedback) => void;
  canCollapse: boolean;
  expanded: boolean;
  bodyId: string;
  onToggleExpand: () => void;
  expandLabel: string;
  collapseLabel: string;
  sources: ExpandableSource[];
  sourcesOpen: boolean;
  sourcesPanelId: string;
  onToggleSources: () => void;
  disabled?: boolean;
  reduced: boolean;
}

export function AnswerFooterBar({
  footerRef,
  copyText,
  onRegenerate,
  feedback,
  defaultFeedback = null,
  onFeedback,
  canCollapse,
  expanded,
  bodyId,
  onToggleExpand,
  expandLabel,
  collapseLabel,
  sources,
  sourcesOpen,
  sourcesPanelId,
  onToggleSources,
  disabled,
  reduced,
}: AnswerFooterBarProps) {
  const [copied, setCopied] = React.useState(false);
  const [ownFeedback, setOwnFeedback] = React.useState<ExpandableFeedback>(defaultFeedback);
  const currentFeedback = feedback !== undefined ? feedback : ownFeedback;

  React.useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
    } catch {
      // Clipboard blocked by browser policy.
    }
  };

  const rate = (value: "up" | "down") => {
    const next = currentFeedback === value ? null : value;
    if (feedback === undefined) setOwnFeedback(next);
    onFeedback?.(next);
  };

  return (
    <div ref={footerRef} className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3.5 py-2 @[28rem]:px-5">
      <div className="flex items-center gap-0.5">
        {copyText !== undefined && (
          <ToolbarIconButton label="Copy answer" disabled={disabled} onClick={copy}>
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center" style={interactionIcon(!copied, reduced)}>
              <Copy className="size-3.5" />
            </span>
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-emerald-600 dark:text-emerald-400" style={interactionIcon(copied, reduced)}>
              <DrawnCheck drawn={copied} reduced={reduced} className="size-3.5" />
            </span>
          </ToolbarIconButton>
        )}
        {onRegenerate && (
          <ToolbarIconButton label="Regenerate answer" disabled={disabled} onClick={onRegenerate}>
            <RotateCcw className="size-3.5" />
          </ToolbarIconButton>
        )}
        <ToolbarIconButton label="Helpful" pressed={currentFeedback === "up"} disabled={disabled} onClick={() => rate("up")}>
          <ThumbGlyph filled={currentFeedback === "up"} reduced={reduced} />
        </ToolbarIconButton>
        <ToolbarIconButton label="Not helpful" pressed={currentFeedback === "down"} disabled={disabled} onClick={() => rate("down")}>
          <ThumbGlyph down filled={currentFeedback === "down"} reduced={reduced} />
        </ToolbarIconButton>

        <InlineReveal show={canCollapse && expanded} reduced={reduced}>
          <span className="inline-flex items-center">
            <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-border" />
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={bodyId}
              tabIndex={canCollapse && expanded ? 0 : -1}
              onClick={onToggleExpand}
              className={`cursor-pointer inline-flex h-7.5 items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <TextMorph>{expanded ? collapseLabel : expandLabel}</TextMorph>
              <ChevronDown
                aria-hidden="true"
                className={`size-3.5 transition-transform duration-300 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
                style={{ transitionTimingFunction: EASE_OUT }}
              />
            </button>
          </span>
        </InlineReveal>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Copied to clipboard" : ""}
      </span>

      {sources.length > 0 && (
        <button
          type="button"
          aria-expanded={sourcesOpen}
          aria-controls={sourcesPanelId}
          aria-label={`${sources.length} ${sources.length === 1 ? "source" : "sources"}`}
          onClick={onToggleSources}
          className={`cursor-pointer inline-flex h-7 items-center gap-1.5 rounded-full px-2 text-[12px] font-medium transition-colors duration-150 ${
            sourcesOpen ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
          } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
        >
          <SourceDotStack sources={sources} ringClass={sourcesOpen ? "ring-muted" : "ring-card"} />
          <span className="inline-flex items-baseline gap-[0.3em] tabular-nums">
            <NumberRoll value={sources.length} duration={540} />
            <span className="hidden @[20rem]:inline">{sources.length === 1 ? "source" : "sources"}</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-3 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none ${sourcesOpen ? "rotate-180" : ""}`}
            style={{ transitionTimingFunction: EASE_OUT }}
          />
        </button>
      )}
    </div>
  );
}

/* ── FollowUpList ────────────────────────────────────────── */

export interface FollowUpListProps {
  items: string[];
  label: string;
  show: boolean;
  onSelect?: (question: string) => void;
  reduced: boolean;
}

export function FollowUpList({ items, label, show, onSelect, reduced }: FollowUpListProps) {
  if (!items.length) return null;

  return (
    <div
      inert={!show}
      className="grid grid-cols-1"
      style={{
        gridTemplateRows: show ? "1fr" : "0fr",
        opacity: show ? 1 : 0,
        transition: reduced ? "none" : `grid-template-rows 420ms ${EASE_OUT}, opacity 280ms ${EASE_OUT}`,
      }}
    >
      <div className={`min-h-0 min-w-0 overflow-clip ${show ? "" : "pointer-events-none"}`}>
        <div className="rounded-b-[17px] border-t border-border px-3.5 py-2.5 @[28rem]:px-5 @[28rem]:py-3">
          <p className="mb-1.5 text-[11.5px] font-medium text-muted-foreground">{label}</p>
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => onSelect?.(item)}
                  className={`group cursor-pointer -mx-1.5 flex w-[calc(100%_+_0.75rem)] items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] leading-snug text-foreground transition-colors duration-150 hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  <CornerDownRight
                    aria-hidden="true"
                    className="mt-[2px] size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
                  />
                  <span className="min-w-0 flex-1">{item}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
