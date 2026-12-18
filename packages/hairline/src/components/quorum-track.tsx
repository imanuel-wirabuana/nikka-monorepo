// Hairline UI · quorum-track · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { AlertTriangle, Check, RotateCcw, ShieldCheck } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeQuorumState,
  useQuorumRailSpring,
  type QuorumReviewer,
  type QuorumReviewerStatus,
} from "./use-quorum-pulse";
import {
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  interactionIcon,
  useInteractionReducedMotion,
} from "./ui-interaction-motion";

export { computeQuorumState } from "./use-quorum-pulse";
export type { QuorumReviewer, QuorumReviewerStatus, QuorumState } from "./use-quorum-pulse";

/* ─────────────────────────────────────────────────────────
 * QUORUM TRACK: multi-reviewer approval & deploy gate rail
 *
 *   hierarchy  open card with rolling quorum fraction (1 / 2),
 *              pinned gate action button, continuous hairline
 *              approval rail feeding into the Quorum pill, and
 *              interactive reviewer rows with blocker fold
 *   signature  approvals pulse down a spring-driven hairline rail
 *              until quorum pulls taut into the Quorum pill; any
 *              change request drops a crisp vertical amber gate
 *              bar straight across the rail right before the pill
 *   palette    calm monochrome ink for approved reviewers,
 *              --primary when the rail pulls taut at quorum,
 *              amber strictly for the blocking vertical gate;
 *              zero green washes, zero dividers, zero nested boxes
 * ───────────────────────────────────────────────────────── */

export interface QuorumTrackProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Action or release subject (e.g. "Deploy billing-worker v4.18"). */
  subject: string;
  /** Environment or scope note (e.g. "prod-us-east · PR #418"). */
  context?: string;
  /** Number of approvals required to unlock the gate. */
  required: number;
  /** Initial reviewer roster (uncontrolled mode) or controlled roster. */
  reviewers: readonly QuorumReviewer[];
  /** Label for the gated primary action once quorum is met (e.g. "Deploy", "Release funds"). */
  actionLabel?: string;
  /** Completed label shown after executing the gated action. */
  completedLabel?: string;
  /** Callback when a reviewer's decision changes interactively. */
  onReviewerStatusChange?: (reviewerId: string, status: QuorumReviewerStatus) => void;
  /** Callback fired when the unlocked gate action is triggered. */
  onExecute?: () => void | Promise<void>;
}

const INT_FMT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

export function QuorumTrack({
  subject,
  context,
  required,
  reviewers: reviewersProp,
  actionLabel = "Deploy",
  completedLabel = "Deployed",
  onReviewerStatusChange,
  onExecute,
  className = "",
  ...rest
}: QuorumTrackProps) {
  const reduced = useInteractionReducedMotion();
  const propSignature = React.useMemo(
    () => reviewersProp.map((r) => `${r.id}:${r.status}`).join("|"),
    [reviewersProp],
  );

  const [edits, setEdits] = React.useState<{
    sig: string;
    map: Record<string, { status: QuorumReviewerStatus; note?: string; updatedAt?: string }>;
  }>(() => ({ sig: propSignature, map: {} }));
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [exec, setExec] = React.useState<{ sig: string; state: "idle" | "running" | "done" }>(() => ({
    sig: propSignature,
    state: "idle",
  }));

  const execState = exec.sig === propSignature ? exec.state : "idle";

  const localReviewers = React.useMemo(() => {
    const activeMap = edits.sig === propSignature ? edits.map : {};
    return reviewersProp.map((r) => (activeMap[r.id] ? { ...r, ...activeMap[r.id] } : r));
  }, [edits, propSignature, reviewersProp]);

  const quorum = React.useMemo(() => computeQuorumState(localReviewers, required), [localReviewers, required]);
  const { railFillRef, gateBarRef } = useQuorumRailSpring({
    progress: quorum.progress,
    isBlocked: quorum.isBlocked,
    isMet: quorum.isMet,
  });

  function updateReviewer(id: string, nextStatus: QuorumReviewerStatus, customNote?: string) {
    const base = localReviewers.find((r) => r.id === id);
    const note =
      customNote !== undefined
        ? customNote
        : nextStatus === "changes_requested"
          ? base?.note || "Needs rollback guard before prod release"
          : nextStatus === "approved"
            ? "Signed off"
            : undefined;

    setEdits((prev) => ({
      sig: propSignature,
      map: {
        ...(prev.sig === propSignature ? prev.map : {}),
        [id]: {
          status: nextStatus,
          note,
          updatedAt: nextStatus === "pending" ? undefined : "Just now",
        },
      },
    }));
    if (execState === "done") setExec({ sig: propSignature, state: "idle" });
    onReviewerStatusChange?.(id, nextStatus);
  }

  async function handleExecute() {
    if (execState === "running") return;
    if (execState === "done") {
      setExec({ sig: propSignature, state: "idle" });
      return;
    }
    if (!quorum.isMet) return;
    setExec({ sig: propSignature, state: "running" });
    try {
      await onExecute?.();
      setExec({ sig: propSignature, state: "done" });
    } catch {
      setExec({ sig: propSignature, state: "idle" });
    }
  }

  const primaryBlocker = quorum.blockers[0] ?? null;

  const statusHeadline = quorum.isBlocked
    ? `Blocked by ${primaryBlocker?.name ?? "reviewer"}`
    : quorum.isMet
      ? "Quorum met · ready"
      : `${quorum.remaining} more ${quorum.remaining === 1 ? "approval" : "approvals"} needed`;

  return (
    <div className={`w-full max-w-[600px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,600px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open header with rolling quorum count & pinned gate action */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/85">{subject}</span>
                {context ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{context}</span>
                  </>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <div
                  className={`flex items-baseline text-[28px] font-medium leading-none tracking-[-0.03em] ${
                    quorum.isBlocked
                      ? "text-amber-600 dark:text-amber-400"
                      : quorum.isMet
                        ? "text-foreground"
                        : "text-foreground"
                  }`}
                >
                  <NumberRoll value={quorum.approvedCount} duration={300} format={INT_FMT} />
                  <span className="ml-1 text-[19px] font-normal text-muted-foreground">/ {quorum.required}</span>
                </div>

                <span
                  className={`text-xs ${
                    quorum.isBlocked
                      ? "font-medium text-amber-600 dark:text-amber-400"
                      : quorum.isMet
                        ? "font-medium text-foreground"
                        : "text-muted-foreground"
                  }`}
                >
                  <TextMorph>{statusHeadline}</TextMorph>
                </span>
              </div>
            </div>

            {/* Pinned gate button — unlocks only when quorum is met and zero blockers remain */}
            <button
              type="button"
              disabled={(!quorum.isMet && execState !== "done") || execState === "running"}
              onClick={handleExecute}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors disabled:cursor-default disabled:opacity-45 ${
                execState === "done"
                  ? "bg-muted text-foreground hover:bg-accent"
                  : quorum.isMet
                    ? "bg-primary text-primary-foreground hover:opacity-92"
                    : "bg-muted text-muted-foreground"
              } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <span className="relative flex size-3.5 items-center justify-center">
                <ShieldCheck aria-hidden="true" className="absolute size-3.5" style={interactionIcon(execState !== "done", reduced)} />
                <RotateCcw aria-hidden="true" className="absolute size-3" style={interactionIcon(execState === "done", reduced)} />
              </span>
              <TextMorph>
                {execState === "done"
                  ? completedLabel
                  : execState === "running"
                    ? "Running"
                    : actionLabel}
              </TextMorph>
            </button>
          </div>

          {/* Signature Hairline Approval Rail feeding reviewer nodes into the Quorum Pill */}
          <div className="mt-5 overflow-x-clip">
            <div className="flex items-end gap-2.5 @[24rem]:gap-3">
              {/* Reviewers + spring rail */}
              <div className="min-w-0 flex-1">
                {/* Reviewer avatar nodes positioned above the hairline rail with flush feeder stems */}
                <div className="flex items-end justify-between px-2">
                  {localReviewers.map((rev) => {
                    const isSelected = selectedId === rev.id;
                    const approved = rev.status === "approved";
                    const blocked = rev.status === "changes_requested";
                    return (
                      <div key={rev.id} className="flex flex-col items-center">
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={`${rev.name}: ${rev.status.replace("_", " ")}`}
                          onClick={() => setSelectedId((prev) => (prev === rev.id ? null : rev.id))}
                          className={`relative flex size-8 cursor-pointer items-center justify-center rounded-full text-[11px] font-medium transition-transform duration-200 @[24rem]:size-9 ${
                            approved
                              ? "bg-foreground text-background"
                              : blocked
                                ? "border border-amber-500/80 bg-muted text-amber-600 dark:border-amber-400/80 dark:text-amber-400"
                                : "border border-dashed border-foreground/30 bg-card text-muted-foreground hover:border-foreground/55 hover:text-foreground"
                          } ${isSelected ? "scale-105 ring-2 ring-ring/50 ring-offset-2 ring-offset-card" : ""} ${INTERACTION_FOCUS}`}
                        >
                          <span>{rev.initials}</span>
                          {approved ? (
                            <span
                              aria-hidden="true"
                              className="absolute -right-0.5 -bottom-0.5 flex size-3.5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-[1.5px] ring-card"
                            >
                              <Check className="size-2 stroke-[3]" />
                            </span>
                          ) : blocked ? (
                            <span
                              aria-hidden="true"
                              className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-amber-500 ring-[1.5px] ring-card dark:bg-amber-400"
                            />
                          ) : null}
                        </button>

                        {/* Crisp vertical feeder hairline stem connecting flush down onto the rail */}
                        <span
                          aria-hidden="true"
                          className={`mt-1.5 h-5 w-px transition-colors duration-300 ${
                            approved
                              ? quorum.isMet
                                ? "bg-primary"
                                : "bg-foreground/75"
                              : blocked
                                ? "bg-amber-500 dark:bg-amber-400"
                                : "bg-border"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Main horizontal hairline rail + spring fill + vertical blocker gate */}
                <div className="relative flex h-6 -mt-[11px] items-center">
                  {/* Base hairline track */}
                  <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-border">
                    <div
                      ref={railFillRef}
                      data-quorum-rail=""
                      className={`h-full w-full origin-left will-change-transform transition-colors duration-300 ${
                        quorum.isBlocked
                          ? "bg-amber-500/80 dark:bg-amber-400/80"
                          : quorum.isMet
                            ? "bg-primary"
                            : "bg-foreground"
                      }`}
                    />
                  </div>

                  {/* Crisp vertical amber gate dropping right across the rail before the Quorum pill */}
                  <div
                    ref={gateBarRef}
                    data-quorum-gate=""
                    aria-hidden={!quorum.isBlocked}
                    className="pointer-events-none absolute right-[4.5%] flex h-6 flex-col items-center justify-center will-change-transform"
                  >
                    <span className="h-6 w-[2.5px] rounded-full bg-amber-500 dark:bg-amber-400" />
                  </div>
                </div>
              </div>

              {/* Terminal Quorum Pill */}
              <div
                aria-label={`Quorum ${quorum.approvedCount} of ${quorum.required}`}
                className={`mb-0.5 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors duration-300 ${
                  quorum.isMet
                    ? "bg-primary text-primary-foreground"
                    : quorum.isBlocked
                      ? "bg-muted text-amber-600 dark:text-amber-400"
                      : "bg-muted text-foreground"
                }`}
              >
                {quorum.isMet ? (
                  <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
                    <path
                      d="M2.2 6.3 L4.8 8.8 L9.8 3.4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : quorum.isBlocked ? (
                  <AlertTriangle aria-hidden="true" className="size-3" />
                ) : null}
                <span className="font-mono tabular-nums">
                  {quorum.approvedCount}/{quorum.required}
                </span>
              </div>
            </div>
          </div>

          {/* Smooth inline blocker plate when any reviewer holds the gate */}
          <div
            className="grid transition-[grid-template-rows,opacity,margin] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{
              gridTemplateRows: quorum.isBlocked ? "1fr" : "0fr",
              opacity: quorum.isBlocked ? 1 : 0,
              marginTop: quorum.isBlocked ? 14 : 0,
            }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${quorum.isBlocked ? "" : "pointer-events-none"}`}>
              {primaryBlocker ? (
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] bg-muted/45 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
                      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
                      <span>Gate held by {primaryBlocker.name}</span>
                    </div>
                    {primaryBlocker.note ? (
                      <p className="mt-0.5 text-muted-foreground">{primaryBlocker.note}</p>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={() => updateReviewer(primaryBlocker.id, "approved", "Blocker addressed")}
                    className={`shrink-0 cursor-pointer rounded-full bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    Resolve & approve
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* Interactive borderless reviewer roster (tap any row to test Approve / Block / Reset) */}
          <div className="mt-4 space-y-1" role="list" aria-label="Reviewers">
            {localReviewers.map((rev) => {
              const isSelected = selectedId === rev.id;
              const approved = rev.status === "approved";
              const blocked = rev.status === "changes_requested";

              return (
                <div
                  key={`row-${rev.id}`}
                  role="listitem"
                  className={`rounded-[12px] px-2.5 py-2 transition-colors ${
                    isSelected ? "bg-muted/55" : "hover:bg-muted/35"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedId((prev) => (prev === rev.id ? null : rev.id))}
                      className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left ${INTERACTION_FOCUS}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 rounded-full ${
                          approved
                            ? "bg-foreground"
                            : blocked
                              ? "bg-amber-500 dark:bg-amber-400"
                              : "bg-muted-foreground/35"
                        }`}
                      />
                      <span className="truncate text-[13px] font-medium text-foreground">{rev.name}</span>
                      <span className="hidden truncate text-xs text-muted-foreground @[24rem]:inline">
                        {rev.role}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-pressed={approved}
                        onClick={() => updateReviewer(rev.id, approved ? "pending" : "approved")}
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          approved
                            ? "bg-muted text-foreground"
                            : "text-muted-foreground hover:bg-muted/65 hover:text-foreground"
                        } ${INTERACTION_FOCUS}`}
                      >
                        {approved ? "Approved" : "Approve"}
                      </button>

                      <button
                        type="button"
                        aria-pressed={blocked}
                        onClick={() =>
                          updateReviewer(
                            rev.id,
                            blocked ? "pending" : "changes_requested",
                            blocked ? undefined : rev.note || "Needs rollback guard before prod release",
                          )
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          blocked
                            ? "bg-muted text-amber-600 dark:text-amber-400"
                            : "text-muted-foreground hover:bg-muted/65 hover:text-foreground"
                        } ${INTERACTION_FOCUS}`}
                      >
                        {blocked ? "Blocked" : "Block"}
                      </button>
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
