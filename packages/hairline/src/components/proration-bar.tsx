// Hairline UI · proration-bar · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, Minus, Plus, RotateCcw } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeProration,
  useProrationPin,
  type ProrationPlan,
} from "./proration-math";
import {
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  interactionIcon,
  useInteractionReducedMotion,
} from "./ui-interaction-motion";

export { computeProration } from "./proration-math";
export type { ProrationKind, ProrationPlan, ProrationSummary } from "./proration-math";

/* ─────────────────────────────────────────────────────────
 * PRORATION BAR: physical mid-cycle billing credit carve-out
 *
 *   hierarchy  open card with rolling Due today / Account credit
 *              hero readout, pinned plan chips & seat stepper,
 *              spring-draggable Today billing-cycle rail, two
 *              dollar-scaled proportional tracks, and concise
 *              borderless invoice rows + inline confirm action
 *   signature  switching plans, seats, or dragging Today across
 *              the cycle rail lifts unused credit off the current
 *              plan and carves its exact dollar width out of the
 *              new plan's remaining-days bar
 *   palette    muted elapsed days, hatched credit wedge, vivid
 *              --primary Due today remainder, monochrome ink for
 *              downgrade credit overflow; zero separators or boxes
 * ───────────────────────────────────────────────────────── */

export interface ProrationBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  title?: string;
  /** Renewal date label (e.g. "Jun 1"). */
  renewalDate?: string;
  /** Available plans the buyer can switch between. */
  plans: readonly ProrationPlan[];
  /** Current active plan ID. */
  currentPlanId: string;
  /** Initial target plan ID. */
  defaultNextPlanId?: string;
  /** Controlled target plan ID. */
  nextPlanId?: string;
  onNextPlanChange?: (planId: string) => void;
  currentSeats?: number;
  defaultNextSeats?: number;
  minSeats?: number;
  maxSeats?: number;
  /** Total days in the billing cycle (default 30). */
  cycleDays?: number;
  /** Starting day inside the cycle (1..cycleDays-1). */
  defaultDay?: number;
  currency?: string;
  /** Optional async callback fired when the user confirms the plan change. */
  onConfirm?: (payload: {
    nextPlanId: string;
    nextSeats: number;
    day: number;
    dueToday: number;
    accountCredit: number;
  }) => void | Promise<void>;
}

const HATCH_CREDIT: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent 0px, transparent 4px, color-mix(in oklab, var(--foreground) 14%, transparent) 4px, color-mix(in oklab, var(--foreground) 14%, transparent) 5.5px)",
};

const MONEY_FMT: Intl.NumberFormatOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

function fmtMoney(v: number, currency: string): string {
  return `${currency}${Math.abs(v).toLocaleString("en-US", MONEY_FMT)}`;
}

export function ProrationBar({
  title = "Plan change",
  renewalDate = "Jun 1",
  plans,
  currentPlanId,
  defaultNextPlanId,
  nextPlanId: nextPlanProp,
  onNextPlanChange,
  currentSeats = 1,
  defaultNextSeats,
  minSeats = 1,
  maxSeats = 25,
  cycleDays = 30,
  defaultDay = 18,
  currency = "$",
  onConfirm,
  className = "",
  ...rest
}: ProrationBarProps) {
  const reduced = useInteractionReducedMotion();
  const safePlans = plans.length > 0 ? plans : [{ id: currentPlanId, name: "Current", monthlyPrice: 49 }];
  const currentPlan = safePlans.find((p) => p.id === currentPlanId) ?? safePlans[0];

  const [ownNextPlanId, setOwnNextPlanId] = React.useState(defaultNextPlanId ?? currentPlan.id);
  const activeNextPlanId = nextPlanProp ?? ownNextPlanId;
  const nextPlan = safePlans.find((p) => p.id === activeNextPlanId) ?? currentPlan;

  const [nextSeats, setNextSeats] = React.useState(defaultNextSeats ?? currentSeats);
  const [day, setDay] = React.useState(Math.max(1, Math.min(cycleDays - 1, defaultDay)));
  const [confirmState, setConfirmState] = React.useState<"idle" | "saving" | "done">("idle");

  const { trackRef, pinRef, surfaceProps, dragging } = useProrationPin({
    cycleDays,
    day,
    onDayChange: (d) => {
      setDay(d);
      if (confirmState === "done") setConfirmState("idle");
    },
  });

  const summary = React.useMemo(
    () =>
      computeProration({
        currentPlan,
        currentSeats,
        nextPlan,
        nextSeats,
        cycleDays,
        currentDay: day,
      }),
    [currentPlan, currentSeats, nextPlan, nextSeats, cycleDays, day],
  );

  const showSeats = Boolean(currentPlan.perSeat || nextPlan.perSeat);
  const isUnchanged = nextPlan.id === currentPlan.id && (!showSeats || nextSeats === currentSeats);

  function selectPlan(id: string) {
    if (nextPlanProp === undefined) setOwnNextPlanId(id);
    onNextPlanChange?.(id);
    if (confirmState === "done") setConfirmState("idle");
  }

  function stepSeats(delta: number) {
    setNextSeats((s) => Math.max(minSeats, Math.min(maxSeats, s + delta)));
    if (confirmState === "done") setConfirmState("idle");
  }

  async function handleConfirm() {
    if (isUnchanged || confirmState === "saving") return;
    if (confirmState === "done") {
      setConfirmState("idle");
      return;
    }
    setConfirmState("saving");
    try {
      await onConfirm?.({
        nextPlanId: nextPlan.id,
        nextSeats,
        day: summary.elapsedDays,
        dueToday: summary.dueToday,
        accountCredit: summary.accountCredit,
      });
      setConfirmState("done");
    } catch {
      setConfirmState("idle");
    }
  }

  const heroAmount = summary.kind === "downgrade" ? summary.accountCredit : summary.dueToday;
  const heroLabel =
    isUnchanged
      ? "No change selected"
      : summary.kind === "upgrade"
        ? "Due today"
        : summary.kind === "downgrade"
          ? "Credit to next bill"
          : "No charge today";

  const dayTicks = React.useMemo(() => Array.from({ length: summary.cycleDays }, (_, i) => i + 1), [summary.cycleDays]);

  return (
    <div className={`w-full max-w-[600px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,600px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open header with rolling Due today / Credit hero figure */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/85">{title}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  Day {summary.elapsedDays} of {summary.cycleDays}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{summary.remainingDays}d left</span>
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <div
                  className={`flex items-baseline text-[28px] font-medium leading-none tracking-[-0.03em] ${
                    isUnchanged ? "text-muted-foreground" : "text-foreground"
                  }`}
                >
                  {summary.kind === "downgrade" && !isUnchanged ? (
                    <span aria-hidden="true" className="mr-0.5 text-[20px] font-normal text-muted-foreground">
                      +
                    </span>
                  ) : null}
                  <span className="text-[19px] font-normal text-muted-foreground">{currency}</span>
                  <NumberRoll value={heroAmount} duration={320} format={MONEY_FMT} />
                </div>

                <span className="text-xs text-muted-foreground">
                  <TextMorph>{heroLabel}</TextMorph>
                </span>
              </div>
            </div>

            {/* Pinned inline confirm action — never shifts when numbers update */}
            <button
              type="button"
              disabled={isUnchanged || confirmState === "saving"}
              onClick={handleConfirm}
              className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors disabled:cursor-default disabled:opacity-45 ${
                confirmState === "done"
                  ? "bg-muted text-foreground hover:bg-accent"
                  : isUnchanged
                    ? "bg-muted text-muted-foreground"
                    : "bg-primary text-primary-foreground hover:opacity-92"
              } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
            >
              <span className="relative flex size-3.5 items-center justify-center">
                <Check aria-hidden="true" className="absolute size-3.5" style={interactionIcon(confirmState !== "done", reduced)} />
                <RotateCcw aria-hidden="true" className="absolute size-3" style={interactionIcon(confirmState === "done", reduced)} />
              </span>
              <TextMorph>
                {confirmState === "done"
                  ? "Plan updated"
                  : confirmState === "saving"
                    ? "Updating"
                    : summary.kind === "downgrade"
                      ? "Apply change"
                      : "Confirm upgrade"}
              </TextMorph>
            </button>
          </div>

          {/* Pinned plan selector & optional seat stepper */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <div
              role="radiogroup"
              aria-label="Target subscription plan"
              className="inline-flex flex-wrap items-center gap-0.5 rounded-[14px] bg-muted/60 p-0.5 @[24rem]:gap-1 @[24rem]:rounded-full"
            >
              {safePlans.map((plan) => {
                const selected = plan.id === nextPlan.id;
                const isCurrent = plan.id === currentPlan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => selectPlan(plan.id)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-xs font-medium transition-colors @[24rem]:gap-1.5 @[24rem]:px-2.5 ${
                      selected ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                    } ${INTERACTION_FOCUS}`}
                  >
                    <span>{plan.name}</span>
                    <span className="font-mono text-[11px] font-normal tabular-nums text-muted-foreground">
                      {currency}
                      {plan.monthlyPrice}
                      {plan.perSeat ? "/seat" : ""}
                    </span>
                    {isCurrent ? (
                      <span
                        title="Current plan"
                        aria-label="(current)"
                        className="size-1.5 rounded-full bg-foreground/45"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {showSeats ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-1.5 py-0.5 text-xs">
                <button
                  type="button"
                  aria-label="Remove seat"
                  disabled={nextSeats <= minSeats}
                  onClick={() => stepSeats(-1)}
                  className={`flex size-6 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-card disabled:cursor-default disabled:opacity-35 ${INTERACTION_FOCUS}`}
                >
                  <Minus className="size-3" />
                </button>
                <span className="min-w-[54px] text-center font-medium tabular-nums text-foreground">
                  {nextSeats} {nextSeats === 1 ? "seat" : "seats"}
                </span>
                <button
                  type="button"
                  aria-label="Add seat"
                  disabled={nextSeats >= maxSeats}
                  onClick={() => stepSeats(1)}
                  className={`flex size-6 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-card disabled:cursor-default disabled:opacity-35 ${INTERACTION_FOCUS}`}
                >
                  <Plus className="size-3" />
                </button>
              </div>
            ) : null}
          </div>

          {/* Billing-cycle day rail with spring-draggable vertical Today pin */}
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] tabular-nums text-muted-foreground">
              <span>Day 1</span>
              <span className="font-medium text-foreground">
                Today · Day {summary.elapsedDays}
              </span>
              <span>Day {summary.cycleDays} ({renewalDate})</span>
            </div>

            <div className="overflow-x-clip px-[6px]">
              <div
                ref={trackRef}
                role="slider"
                tabIndex={0}
                aria-label="Switch day within billing cycle"
                aria-valuemin={1}
                aria-valuemax={summary.cycleDays - 1}
                aria-valuenow={summary.elapsedDays}
                aria-valuetext={`Day ${summary.elapsedDays} of ${summary.cycleDays}, ${summary.remainingDays} days remaining`}
                {...surfaceProps}
                className={`relative flex h-8 w-full cursor-ew-resize select-none touch-pan-y items-center justify-between rounded-[8px] ${INTERACTION_FOCUS}`}
              >
                {dayTicks.map((d) => {
                  const elapsed = d <= summary.elapsedDays;
                  const major = d === 1 || d % 5 === 0 || d === summary.cycleDays;
                  return (
                    <span
                      key={d}
                      aria-hidden="true"
                      className={`pointer-events-none w-px rounded-full transition-colors duration-150 ${
                        major ? "h-4" : "h-2.5"
                      } ${elapsed ? "bg-foreground/30" : "bg-primary/50"}`}
                    />
                  );
                })}

                {/* Spring-driven vertical Today hairline pin */}
                <div
                  ref={pinRef}
                  data-today-pin=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 will-change-transform"
                >
                  <div className="absolute inset-y-0 left-0 flex -translate-x-1/2 flex-col items-center">
                    <span
                      className={`size-2.5 rounded-full border-[1.5px] bg-card transition-transform duration-150 ${
                        dragging ? "scale-125 border-primary" : "border-foreground"
                      }`}
                    />
                    <span className={`w-[1.5px] flex-1 ${dragging ? "bg-primary" : "bg-foreground"}`} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Two dollar-scaled proportional tracks: Unused credit visibly carves out of New plan remaining */}
          <div className="mt-5 space-y-3">
            {/* Track 1: Current plan cycle */}
            <div>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
                <span className="font-medium text-foreground">
                  Current · {currentPlan.name}
                  {currentPlan.perSeat ? ` (${currentSeats})` : ""}
                </span>
                <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                  {fmtMoney(summary.elapsedValue, currency)} used · {fmtMoney(summary.unusedCredit, currency)} unused
                </span>
              </div>

              <div className="relative flex h-7 w-full items-stretch overflow-hidden rounded-[9px] bg-muted/35">
                <div
                  aria-hidden="true"
                  style={{ width: `${summary.elapsedWidthPct}%` }}
                  className="h-full shrink-0 bg-muted transition-[width] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                />
                <div
                  aria-hidden="true"
                  style={{ width: `${summary.unusedCreditWidthPct}%`, ...HATCH_CREDIT }}
                  className="relative flex h-full shrink-0 items-center justify-center overflow-hidden rounded-r-[8px] border border-dashed border-foreground/30 bg-muted/55 transition-[width] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                >
                  {summary.unusedCreditWidthPct >= 16 ? (
                    <span className="truncate px-1.5 font-mono text-[10.5px] font-medium tabular-nums text-foreground">
                      −{fmtMoney(summary.unusedCredit, currency)}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Subtle credit transfer bridge cue */}
            <div className="flex items-center gap-2 pl-1 text-[11px] text-muted-foreground">
              <span aria-hidden="true" className="inline-block h-3 w-2.5 rounded-bl-[5px] border-b border-l border-border" />
              <span>
                Unused credit{" "}
                <span className="font-mono font-medium tabular-nums text-foreground">
                  −{fmtMoney(summary.unusedCredit, currency)}
                </span>{" "}
                carved out of remaining {summary.remainingDays}d on {nextPlan.name}
              </span>
            </div>

            {/* Track 2: New plan remaining days (exact same dollar-to-pixel scale!) */}
            <div>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs">
                <span className="font-medium text-foreground">
                  New · {nextPlan.name}
                  {nextPlan.perSeat ? ` (${nextSeats})` : ""} · {summary.remainingDays}d left
                </span>
                <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
                  {fmtMoney(summary.nextRemainingCost, currency)} prorated
                </span>
              </div>

              <div className="relative flex h-7 w-full items-stretch overflow-hidden rounded-[9px] bg-muted/35">
                {/* Carved-out credit wedge — physically identical dollar width */}
                <div
                  aria-hidden="true"
                  style={{ width: `${summary.appliedCreditWidthPct}%`, ...HATCH_CREDIT }}
                  className="flex h-full shrink-0 items-center justify-center overflow-hidden rounded-l-[8px] border border-dashed border-foreground/30 bg-muted/55 transition-[width] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                >
                  {summary.appliedCreditWidthPct >= 16 ? (
                    <span className="truncate px-1.5 font-mono text-[10.5px] tabular-nums text-muted-foreground">
                      Credit
                    </span>
                  ) : null}
                </div>

                {/* Upgrade remainder: Due today in vivid --primary */}
                {summary.dueTodayWidthPct > 0 ? (
                  <div
                    aria-hidden="true"
                    style={{ width: `${summary.dueTodayWidthPct}%` }}
                    className="flex h-full shrink-0 items-center justify-center overflow-hidden rounded-r-[8px] bg-primary text-primary-foreground transition-[width] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                  >
                    {summary.dueTodayWidthPct >= 16 ? (
                      <span className="truncate px-1.5 font-mono text-[10.5px] font-medium tabular-nums">
                        {fmtMoney(summary.dueToday, currency)}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {/* Downgrade overflow: leftover credit carried to next invoice */}
                {summary.overflowCreditWidthPct > 0 ? (
                  <div
                    aria-hidden="true"
                    style={{ width: `${summary.overflowCreditWidthPct}%` }}
                    className="flex h-full shrink-0 items-center justify-center overflow-hidden rounded-r-[8px] bg-foreground/12 transition-[width] duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                  >
                    {summary.overflowCreditWidthPct >= 16 ? (
                      <span className="truncate px-1.5 font-mono text-[10.5px] font-medium tabular-nums text-foreground">
                        +{fmtMoney(summary.accountCredit, currency)}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {/* Concise borderless proration summary rows (zero internal dividers) */}
          <div className="mt-5 space-y-1.5 rounded-[12px] bg-muted/45 px-3.5 py-3 text-xs">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-muted-foreground">
                Unused time on {currentPlan.name} ({summary.remainingDays}d)
              </span>
              <span className="font-mono tabular-nums text-foreground">
                −{fmtMoney(summary.unusedCredit, currency)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-muted-foreground">
                Remaining time on {nextPlan.name} ({summary.remainingDays}d)
              </span>
              <span className="font-mono tabular-nums text-foreground">
                {fmtMoney(summary.nextRemainingCost, currency)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-3 pt-1 text-foreground">
              <span className="font-medium">
                {summary.kind === "downgrade"
                  ? `Credit toward ${renewalDate} renewal`
                  : `Due today · then ${fmtMoney(summary.nextMonthly, currency)}/mo on ${renewalDate}`}
              </span>
              <span className="shrink-0 font-mono font-medium tabular-nums">
                {summary.kind === "downgrade"
                  ? `+${fmtMoney(summary.accountCredit, currency)}`
                  : fmtMoney(summary.dueToday, currency)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
