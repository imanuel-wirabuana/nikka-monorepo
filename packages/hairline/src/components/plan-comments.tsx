// Hairline UI · plan-comments · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ArrowRight, Lock, MessageSquare, MessageSquarePlus, RotateCcw, Send, Trash2 } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { StatusButton, type ActionStatus } from "./status-button";
import { TextMorph } from "./text-morph";
import { EASE_OUT, INTERACTION_FOCUS, INTERACTION_PRESS, interactionIcon, useInteractionReducedMotion } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * PLAN COMMENTS: editorial plan review on one open surface
 *
 *   open       zero divide-y rules, zero nested bordered cards,
 *              zero neon green/yellow status washes
 *   redline    revised steps render calm editorial redlines:
 *              muted strikethrough for removals, crisp ink with
 *              a hairline underline for insertions
 *   inline     clicking any step reveals a borderless tonal thread
 *              and a flat hairline underline composer right below
 *   gated      Proceed stays locked until open comments reach zero
 * ───────────────────────────────────────────────────────── */

export type PlanCommentStatus = "draft" | "sent" | "reading" | "addressed" | "declined";

export interface PlanCommentStep {
  id: string;
  text: string;
  /** Previous wording before the agent revised this step; enables editorial redline diff. */
  previousText?: string;
  /** Optional file path or scope hint shown quietly under the step. */
  detail?: string;
}

export interface PlanComment {
  id: string;
  stepId: string;
  body: string;
  status: PlanCommentStatus;
  /** Agent explanation when addressed or kept as is. */
  reply?: string;
}

export interface PlanCommentsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "children"> {
  title?: string;
  steps: readonly PlanCommentStep[];
  /** Controlled comment list. Omit to manage drafts internally. */
  comments?: readonly PlanComment[];
  defaultComments?: readonly PlanComment[];
  onCommentsChange?: (comments: PlanComment[]) => void;
  /** Called with all draft comments when the user presses Send feedback. */
  onSubmitComments?: (drafts: PlanComment[]) => Promise<unknown>;
  /** Called when the user reopens a declined comment. */
  onReopenComment?: (commentId: string) => void;
  /** Called when all open comments are settled and the user presses Proceed. */
  onProceed?: () => Promise<unknown>;
  proceedLabel?: string;
}

type DiffChunk = { kind: "same" | "del" | "add"; text: string };

/** Lightweight LCS word diff so revised plan steps show calm editorial redlines. */
function diffWords(before: string, after: string): DiffChunk[] {
  const a = before.match(/\S+\s*/g) ?? [];
  const b = after.match(/\S+\s*/g) ?? [];
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i].trim() === b[j].trim() ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const chunks: DiffChunk[] = [];
  const push = (kind: DiffChunk["kind"], text: string) => {
    const prev = chunks[chunks.length - 1];
    if (prev && prev.kind === kind) prev.text += text;
    else chunks.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i].trim() === b[j].trim()) {
      push("same", b[j]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push("del", a[i++]);
    } else {
      push("add", b[j++]);
    }
  }
  while (i < m) push("del", a[i++]);
  while (j < n) push("add", b[j++]);
  return chunks;
}

const COMMENT_STATUS_LABEL: Record<PlanCommentStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  reading: "Reading",
  addressed: "Addressed",
  declined: "Kept as is",
};

const EMPTY_COMMENTS: readonly PlanComment[] = [];

function stepSegmentTone(step: PlanCommentStep, list: PlanComment[]) {
  if (list.some((c) => c.status === "draft" || c.status === "sent" || c.status === "reading")) return "bg-primary";
  if (list.some((c) => c.status === "addressed") || (step.previousText && step.previousText !== step.text)) return "bg-foreground/75";
  if (list.some((c) => c.status === "declined")) return "bg-muted-foreground/55";
  return "bg-muted";
}

export function PlanComments({
  title = "Implementation plan",
  steps,
  comments: commentsProp,
  defaultComments = EMPTY_COMMENTS,
  onCommentsChange,
  onSubmitComments,
  onReopenComment,
  onProceed,
  proceedLabel = "Proceed",
  className = "",
  ...rest
}: PlanCommentsProps) {
  const reduced = useInteractionReducedMotion();
  const [innerComments, setInnerComments] = React.useState<PlanComment[]>(() => [...defaultComments]);
  const comments = commentsProp !== undefined ? commentsProp : innerComments;

  const [openStepId, setOpenStepId] = React.useState<string | null>(() => {
    return defaultComments[0]?.stepId ?? commentsProp?.[0]?.stepId ?? null;
  });
  const [composerText, setComposerText] = React.useState("");
  const [nextDraftId, setNextDraftId] = React.useState(1);
  const [showDiffs, setShowDiffs] = React.useState(true);
  const [submitStatus, setSubmitStatus] = React.useState<ActionStatus>("idle");
  const [proceedStatus, setProceedStatus] = React.useState<ActionStatus>("idle");
  const [error, setError] = React.useState("");

  const updateComments = (next: PlanComment[]) => {
    if (commentsProp === undefined) setInnerComments(next);
    onCommentsChange?.(next);
  };

  const drafts = comments.filter((c) => c.status === "draft");
  const openCount = comments.filter((c) => c.status === "draft" || c.status === "sent" || c.status === "reading").length;
  const addressedCount = comments.filter((c) => c.status === "addressed").length;
  const declinedCount = comments.filter((c) => c.status === "declined").length;
  const changedCount = steps.filter((s) => s.previousText && s.previousText !== s.text).length;
  const proceedLocked = openCount > 0;

  function addDraft(stepId: string) {
    const body = composerText.trim();
    if (!body) return;
    const item: PlanComment = { id: `draft-${nextDraftId}`, stepId, body, status: "draft" };
    setNextDraftId((n) => n + 1);
    setComposerText("");
    setError("");
    updateComments([...comments, item]);
  }

  function removeComment(id: string) {
    updateComments(comments.filter((c) => c.id !== id));
  }

  function reopen(id: string) {
    if (onReopenComment) {
      onReopenComment(id);
      return;
    }
    updateComments(comments.map((c) => (c.id === id ? { ...c, status: "draft", reply: undefined } : c)));
  }

  async function sendBatch() {
    if (!drafts.length || submitStatus === "pending") return;
    setError("");
    if (!onSubmitComments) {
      updateComments(comments.map((c) => (c.status === "draft" ? { ...c, status: "sent" } : c)));
      return;
    }
    setSubmitStatus("pending");
    try {
      await onSubmitComments(drafts);
      setSubmitStatus("success");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Could not send feedback to the agent.");
      setSubmitStatus("error");
    }
  }

  async function runProceed() {
    if (proceedLocked || !onProceed || proceedStatus === "pending") return;
    setError("");
    setProceedStatus("pending");
    try {
      await onProceed();
      setProceedStatus("success");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Could not start the plan.");
      setProceedStatus("error");
    }
  }

  return (
    <div className={`w-full max-w-[580px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,580px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[24rem]:p-6">
          {/* Open header: title, quiet subtitle, readiness pill */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground">{title}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                <span>Plan</span>
                <span>·</span>
                <span>
                  <NumberRoll value={steps.length} className="text-foreground/85" /> steps
                </span>
                {changedCount > 0 ? (
                  <>
                    <span>·</span>
                    <span>
                      <NumberRoll value={changedCount} className="text-foreground/85" /> revised
                    </span>
                  </>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {changedCount > 0 ? (
                <button
                  type="button"
                  aria-pressed={showDiffs}
                  onClick={() => setShowDiffs((d) => !d)}
                  className={`inline-flex h-6 cursor-pointer items-center rounded-full px-2.5 text-[11.5px] transition-colors ${showDiffs ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"} ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  <TextMorph>{showDiffs ? "Edits on" : "Show edits"}</TextMorph>
                </button>
              ) : null}
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[11.5px] font-medium text-foreground">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${proceedLocked ? "bg-primary" : "bg-foreground"}`}
                />
                <TextMorph>{proceedLocked ? "In review" : "Ready"}</TextMorph>
              </span>
            </div>
          </div>

          {/* Quiet monochrome tally + segmented step progress rail (no divider walls) */}
          <div className="mt-4">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-foreground/75" aria-hidden="true" />
                <NumberRoll value={addressedCount} className="font-medium text-foreground" />
                <span>addressed</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-muted-foreground/55" aria-hidden="true" />
                <NumberRoll value={declinedCount} className="font-medium text-foreground" />
                <span>kept</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                <NumberRoll value={openCount} className="font-medium text-foreground" />
                <span>open</span>
              </span>
            </div>

            <div aria-hidden="true" className="mt-2.5 flex gap-1">
              {steps.map((step) => {
                const list = comments.filter((c) => c.stepId === step.id);
                return (
                  <span
                    key={step.id}
                    className={`h-[3px] flex-1 rounded-full transition-colors duration-350 motion-reduce:transition-none ${stepSegmentTone(step, list)}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Editorial numbered plan — zero divide-y rules */}
          <ol className="mt-6 space-y-4">
            {steps.map((step, idx) => {
              const stepComments = comments.filter((c) => c.stepId === step.id);
              const expanded = openStepId === step.id;
              const revised = Boolean(step.previousText && step.previousText !== step.text);
              const hasOpen = stepComments.some((c) => c.status === "draft" || c.status === "sent" || c.status === "reading");
              const chunks = revised && showDiffs ? diffWords(step.previousText!, step.text) : null;

              return (
                <li key={step.id} className="min-w-0">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => {
                      setOpenStepId(expanded ? null : step.id);
                      setComposerText("");
                    }}
                    className={`group flex w-full cursor-pointer items-start gap-3 rounded-[10px] py-0.5 text-left ${INTERACTION_FOCUS}`}
                  >
                    <span
                      className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium tabular-nums transition-colors ${
                        hasOpen
                          ? "bg-primary text-primary-foreground"
                          : stepComments.length > 0 || revised
                            ? "bg-muted text-foreground"
                            : "bg-muted/60 text-muted-foreground group-hover:bg-muted group-hover:text-foreground"
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="[overflow-wrap:anywhere] text-[13.5px] leading-5.5 text-foreground">
                        {chunks ? (
                          chunks.map((chunk, ci) => {
                            const prev = chunks[ci - 1];
                            const padBefore = chunk.kind === "add" && prev?.kind === "del" && !/\s$/.test(prev.text);
                            return chunk.kind === "del" ? (
                              <del key={ci} className="text-muted-foreground/65 line-through decoration-muted-foreground/50">
                                {chunk.text}
                              </del>
                            ) : chunk.kind === "add" ? (
                              <React.Fragment key={ci}>
                                {padBefore ? " " : null}
                                <ins className="font-medium text-foreground underline decoration-primary/70 decoration-[1.5px] underline-offset-[3px]">
                                  {chunk.text}
                                </ins>
                              </React.Fragment>
                            ) : (
                              <React.Fragment key={ci}>{chunk.text}</React.Fragment>
                            );
                          })
                        ) : (
                          step.text
                        )}
                      </div>
                      {step.detail ? <div className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground/75">{step.detail}</div> : null}
                    </div>

                    <span
                      className={`mt-0.5 inline-flex h-5 shrink-0 items-center gap-1 rounded-full px-1.5 text-[11px] transition-colors ${
                        stepComments.length
                          ? "bg-muted font-medium text-foreground"
                          : "text-muted-foreground/50 opacity-0 group-hover:bg-muted group-hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100"
                      }`}
                    >
                      {stepComments.length ? (
                        <>
                          <MessageSquare aria-hidden="true" className="size-3" />
                          <NumberRoll value={stepComments.length} duration={220} />
                        </>
                      ) : (
                        <MessageSquarePlus aria-hidden="true" className="size-3.5" />
                      )}
                    </span>
                  </button>

                  {/* Borderless tonal margin thread & inline underline composer */}
                  <div
                    className={`grid grid-cols-1 transition-[grid-template-rows,opacity] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${expanded ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"}`}
                    aria-hidden={!expanded}
                  >
                    <div className="min-h-0 min-w-0 overflow-clip">
                      <div className="ml-8 mt-2.5 space-y-2">
                        {stepComments.map((comment) => (
                          <div
                            key={comment.id}
                            className="rounded-[12px] bg-muted/45 px-3.5 py-2.5 text-xs"
                            style={reduced ? undefined : { animation: `ui-fade-up 240ms ${EASE_OUT} backwards` }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="[overflow-wrap:anywhere] font-medium leading-4.5 text-foreground">{comment.body}</p>
                              <div className="flex shrink-0 items-center gap-1">
                                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                  {comment.status === "reading" ? (
                                    <span className="size-1.5 rounded-full bg-primary [animation:ui-breathe_1.1s_ease-in-out_infinite] motion-reduce:animate-none" aria-hidden="true" />
                                  ) : null}
                                  <TextMorph>{COMMENT_STATUS_LABEL[comment.status]}</TextMorph>
                                </span>
                                {comment.status === "declined" ? (
                                  <button
                                    type="button"
                                    onClick={() => reopen(comment.id)}
                                    className={`ml-1 inline-flex h-5 cursor-pointer items-center gap-1 rounded-full px-1.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                                  >
                                    <RotateCcw aria-hidden="true" className="size-2.5" />
                                    Reopen
                                  </button>
                                ) : null}
                                {comment.status === "draft" ? (
                                  <button
                                    type="button"
                                    aria-label="Remove draft comment"
                                    onClick={() => removeComment(comment.id)}
                                    className={`ml-0.5 inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                                  >
                                    <Trash2 aria-hidden="true" className="size-3" />
                                  </button>
                                ) : null}
                              </div>
                            </div>

                            {comment.reply ? (
                              <p className="mt-1.5 [overflow-wrap:anywhere] leading-4.5 text-muted-foreground">{comment.reply}</p>
                            ) : null}
                          </div>
                        ))}

                        {/* Flat hairline underline composer — zero pill box clutter */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            addDraft(step.id);
                          }}
                          className="flex items-center gap-2 border-b border-border pb-1.5 pt-1 transition-colors focus-within:border-foreground/60"
                        >
                          <label htmlFor={`plan-comment-input-${step.id}`} className="sr-only">
                            Comment on step {idx + 1}
                          </label>
                          <input
                            id={`plan-comment-input-${step.id}`}
                            type="text"
                            value={expanded ? composerText : ""}
                            onChange={(e) => setComposerText(e.target.value)}
                            placeholder={`Add a comment on step ${idx + 1}…`}
                            className="min-w-0 flex-1 bg-transparent text-base @[20rem]:text-xs text-foreground outline-none placeholder:text-muted-foreground/75"
                          />
                          <button
                            type="submit"
                            disabled={!composerText.trim()}
                            className={`inline-flex h-6 shrink-0 cursor-pointer items-center rounded-full bg-muted px-2.5 text-[11.5px] font-medium text-foreground hover:bg-accent disabled:cursor-default disabled:opacity-40 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                          >
                            Add
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Inline error */}
          <div
            role="alert"
            className={`grid grid-cols-1 transition-[grid-template-rows] duration-300 motion-reduce:transition-none ${error ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
          >
            <div className="min-h-0 min-w-0 overflow-clip">
              {error ? <p className="pt-3 text-xs text-red-600 dark:text-red-400">{error}</p> : null}
            </div>
          </div>

          {/* Open footer — zero border-t */}
          <div className="mt-6 flex flex-col gap-3 @[26rem]:flex-row @[26rem]:items-center @[26rem]:justify-between">
            <div className="min-w-0 text-xs text-muted-foreground">
              {drafts.length > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <NumberRoll value={drafts.length} className="font-medium text-foreground" />
                  <TextMorph>{drafts.length === 1 ? "draft note queued" : "draft notes queued"}</TextMorph>
                </span>
              ) : openCount > 0 ? (
                <span>Reviewing open feedback…</span>
              ) : (
                <span>Click any step to comment, or start the run.</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {drafts.length > 0 ? (
                <StatusButton
                  size="sm"
                  variant="outline"
                  status={submitStatus}
                  onClick={sendBatch}
                  onReset={() => setSubmitStatus("idle")}
                  icon={<Send aria-hidden="true" className="size-3" />}
                  labels={{ idle: "Send feedback", pending: "Reviewing", success: "Sent", error: "Try again" }}
                />
              ) : null}

              <StatusButton
                size="sm"
                variant="primary"
                status={proceedStatus}
                aria-disabled={proceedLocked || proceedStatus === "pending"}
                onClick={runProceed}
                onReset={() => setProceedStatus("idle")}
                title={proceedLocked ? `Resolve ${openCount} open ${openCount === 1 ? "comment" : "comments"} before proceeding` : undefined}
                icon={
                  <span className="relative flex size-3.5 items-center justify-center" aria-hidden="true">
                    <span className="absolute inset-0 flex items-center justify-center" style={interactionIcon(proceedLocked, reduced)}>
                      <Lock className="size-3" />
                    </span>
                    <span className="absolute inset-0 flex items-center justify-center" style={interactionIcon(!proceedLocked, reduced)}>
                      <ArrowRight className="size-3.5" />
                    </span>
                  </span>
                }
                labels={{ idle: proceedLabel, pending: "Starting", success: "Started", error: "Try again" }}
                className={proceedLocked ? "opacity-45" : ""}
              />
            </div>
          </div>
        </div>
        <span role="status" aria-live="polite" className="sr-only">
          {proceedLocked ? `${openCount} open plan comments remaining before proceeding.` : "All plan comments resolved. Proceed is unlocked."}
        </span>
      </div>
    </div>
  );
}
