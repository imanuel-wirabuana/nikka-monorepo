// Hairline UI · proration-bar · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import {
  createSpring,
  projectInertia,
  releaseVelocity,
  samplePointer,
  softenVelocity,
  useInteractionReducedMotion,
  type PointerSample,
  type Spring,
} from "./ui-interaction-motion";

export interface ProrationPlan {
  id: string;
  name: string;
  /** Monthly price in currency units (total or per seat when `perSeat` is true). */
  monthlyPrice: number;
  /** When true, monthly cost multiplies by active seat count. */
  perSeat?: boolean;
  /** Short descriptor (e.g. "Unlimited seats", "Per seat / mo"). */
  note?: string;
}

export type ProrationKind = "upgrade" | "downgrade" | "even";

export interface ProrationSummary {
  cycleDays: number;
  elapsedDays: number;
  remainingDays: number;
  todayRatio: number;
  currentMonthly: number;
  nextMonthly: number;
  elapsedValue: number;
  unusedCredit: number;
  nextRemainingCost: number;
  /** Positive amount charged immediately today. */
  dueToday: number;
  /** Positive leftover credit applied to next invoice on downgrade. */
  accountCredit: number;
  /** Portion of the new plan's remaining cost physically covered by unusedCredit. */
  appliedCredit: number;
  kind: ProrationKind;
  /** Shared dollar scale so Track A's Unused credit and Track B's Applied credit share exact pixel width. */
  scaleMax: number;
  elapsedWidthPct: number;
  unusedCreditWidthPct: number;
  appliedCreditWidthPct: number;
  dueTodayWidthPct: number;
  overflowCreditWidthPct: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeProration(input: {
  currentPlan: ProrationPlan;
  currentSeats: number;
  nextPlan: ProrationPlan;
  nextSeats: number;
  cycleDays: number;
  currentDay: number;
}): ProrationSummary {
  const cycleDays = Math.max(2, Math.round(input.cycleDays));
  const elapsedDays = Math.max(1, Math.min(cycleDays - 1, Math.round(input.currentDay)));
  const remainingDays = cycleDays - elapsedDays;
  const todayRatio = elapsedDays / cycleDays;
  const remainingRatio = remainingDays / cycleDays;

  const currentMonthly = round2(
    input.currentPlan.perSeat ? input.currentPlan.monthlyPrice * Math.max(1, input.currentSeats) : input.currentPlan.monthlyPrice,
  );
  const nextMonthly = round2(
    input.nextPlan.perSeat ? input.nextPlan.monthlyPrice * Math.max(1, input.nextSeats) : input.nextPlan.monthlyPrice,
  );

  const elapsedValue = round2(currentMonthly * todayRatio);
  const unusedCredit = round2(Math.max(0, currentMonthly - elapsedValue));
  const nextRemainingCost = round2(nextMonthly * remainingRatio);

  const diff = round2(nextRemainingCost - unusedCredit);
  const dueToday = diff > 0.005 ? diff : 0;
  const accountCredit = diff < -0.005 ? round2(-diff) : 0;
  const appliedCredit = round2(Math.min(unusedCredit, nextRemainingCost));
  const kind: ProrationKind = dueToday > 0 ? "upgrade" : accountCredit > 0 ? "downgrade" : "even";

  // Shared dollar scale ensures identical pixel width per dollar on both tracks
  const trackATotal = elapsedValue + unusedCredit;
  const trackBTotal = Math.max(nextRemainingCost, unusedCredit);
  const scaleMax = Math.max(1, trackATotal, trackBTotal);

  const toPct = (dollars: number) => Math.max(0, Math.min(100, (dollars / scaleMax) * 100));

  return {
    cycleDays,
    elapsedDays,
    remainingDays,
    todayRatio,
    currentMonthly,
    nextMonthly,
    elapsedValue,
    unusedCredit,
    nextRemainingCost,
    dueToday,
    accountCredit,
    appliedCredit,
    kind,
    scaleMax,
    elapsedWidthPct: toPct(elapsedValue),
    unusedCreditWidthPct: toPct(unusedCredit),
    appliedCreditWidthPct: toPct(appliedCredit),
    dueTodayWidthPct: toPct(dueToday),
    overflowCreditWidthPct: toPct(accountCredit),
  };
}

export interface UseProrationPinOptions {
  cycleDays: number;
  day: number;
  onDayChange: (day: number) => void;
}

/** Spring-guided Today pin scrubber across the billing-cycle day rail (zero React re-renders per drag frame). */
export function useProrationPin({ cycleDays, day, onDayChange }: UseProrationPinOptions) {
  const reduced = useInteractionReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const pinRef = React.useRef<HTMLDivElement>(null);

  const maxDay = Math.max(2, cycleDays - 1);
  const clampDay = React.useCallback((d: number) => Math.max(1, Math.min(maxDay, Math.round(d))), [maxDay]);
  const dayToRatio = React.useCallback((d: number) => clampDay(d) / Math.max(2, cycleDays), [clampDay, cycleDays]);

  const springRef = React.useRef<Spring | null>(null);
  const onChangeRef = React.useRef(onDayChange);
  const lastReportedRef = React.useRef(day);
  const draggingRef = React.useRef(false);
  const samplesRef = React.useRef<PointerSample[]>([]);
  const [dragging, setDragging] = React.useState(false);

  React.useLayoutEffect(() => {
    onChangeRef.current = onDayChange;
  });

  const paint = React.useCallback((ratio: number) => {
    const pin = pinRef.current;
    if (!pin) return;
    const clamped = Math.max(0.02, Math.min(0.98, ratio));
    pin.style.transform = `translate3d(${(clamped * 100).toFixed(3)}%, 0, 0)`;
  }, []);

  React.useEffect(() => {
    const initial = dayToRatio(lastReportedRef.current);
    const s = createSpring(
      initial,
      { stiffness: 360, damping: 32 },
      () => paint(s.get()),
      0.0005,
    );
    springRef.current = s;
    paint(initial);
    return () => {
      s.stop();
      springRef.current = null;
    };
  }, [dayToRatio, paint]);

  React.useEffect(() => {
    lastReportedRef.current = day;
    const target = dayToRatio(day);
    const s = springRef.current;
    if (!s) {
      paint(target);
      return;
    }
    if (!draggingRef.current) {
      if (reduced) s.jump(target);
      else s.set(target);
    }
  }, [day, dayToRatio, paint, reduced]);

  const ratioFromClientX = React.useCallback((clientX: number): number => {
    const track = trackRef.current;
    if (!track) return 0.5;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 0.5;
    return Math.max(1 / cycleDays, Math.min((cycleDays - 1) / cycleDays, (clientX - rect.left) / rect.width));
  }, [cycleDays]);

  const commitDay = React.useCallback(
    (nextDay: number) => {
      const clamped = clampDay(nextDay);
      if (clamped !== lastReportedRef.current) {
        lastReportedRef.current = clamped;
        onChangeRef.current(clamped);
      }
      return clamped;
    },
    [clampDay],
  );

  const onPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      setDragging(true);
      samplesRef.current = [];
      samplePointer(samplesRef.current, e.clientX, e.timeStamp);
      const ratio = ratioFromClientX(e.clientX);
      const nextDay = commitDay(ratio * cycleDays);
      const snapped = dayToRatio(nextDay);
      if (reduced) springRef.current?.jump(snapped);
      else springRef.current?.set(ratio);
    },
    [commitDay, cycleDays, dayToRatio, ratioFromClientX, reduced],
  );

  const onPointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      samplePointer(samplesRef.current, e.clientX, e.timeStamp);
      const ratio = ratioFromClientX(e.clientX);
      commitDay(ratio * cycleDays);
      if (reduced) springRef.current?.jump(dayToRatio(ratio * cycleDays));
      else springRef.current?.set(ratio);
    },
    [commitDay, cycleDays, dayToRatio, ratioFromClientX, reduced],
  );

  const endDrag = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      const track = trackRef.current;
      const width = track ? Math.max(1, track.getBoundingClientRect().width) : 320;
      const vxPxMs = releaseVelocity(samplesRef.current, e.timeStamp);
      const ratio = ratioFromClientX(e.clientX);
      const projectedRatio = Math.max(
        1 / cycleDays,
        Math.min((cycleDays - 1) / cycleDays, projectInertia(ratio * width, vxPxMs, 0.08) / width),
      );
      const finalDay = commitDay(projectedRatio * cycleDays);
      const target = dayToRatio(finalDay);
      const s = springRef.current;
      if (!s) return;
      if (reduced) {
        s.jump(target);
      } else {
        const vxRatioPerSec = (vxPxMs * 1000) / width;
        const softened = softenVelocity(vxRatioPerSec, target - s.get(), 8);
        s.set(target);
        s.push(softened * 0.25);
      }
    },
    [commitDay, cycleDays, dayToRatio, ratioFromClientX, reduced],
  );

  const onKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      let next: number | null = null;
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = lastReportedRef.current - 1;
      else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = lastReportedRef.current + 1;
      else if (e.key === "PageDown") next = lastReportedRef.current - 5;
      else if (e.key === "PageUp") next = lastReportedRef.current + 5;
      else if (e.key === "Home") next = 1;
      else if (e.key === "End") next = maxDay;
      if (next === null) return;
      e.preventDefault();
      const finalDay = commitDay(next);
      const target = dayToRatio(finalDay);
      if (reduced) springRef.current?.jump(target);
      else springRef.current?.set(target);
    },
    [commitDay, dayToRatio, maxDay, reduced],
  );

  return {
    trackRef,
    pinRef,
    dragging,
    surfaceProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onKeyDown,
    },
  };
}
