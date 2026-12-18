// Hairline UI · histogram-range · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { createSpring, useInteractionReducedMotion } from "./ui-interaction-motion";

export interface HistogramBucket {
  /** Inclusive lower bound of this bucket. */
  min: number;
  /** Exclusive upper bound of this bucket (inclusive on the final bucket). */
  max: number;
  /** Number of items falling in this bucket. */
  count: number;
}

export type ActiveThumb = "low" | "high" | "pan" | null;

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

/** Count items overlapping the selected [low, high] range, using proportional edge overlap. */
export function countMatchingBuckets(
  buckets: readonly HistogramBucket[],
  low: number,
  high: number,
): { matched: number; total: number } {
  let matched = 0;
  let total = 0;
  for (const b of buckets) {
    total += b.count;
    const width = Math.max(0.0001, b.max - b.min);
    const overlap = Math.max(0, Math.min(b.max, high) - Math.max(b.min, low));
    if (overlap > 0) {
      matched += (overlap / width) * b.count;
    }
  }
  return { matched: Math.round(matched), total };
}

const SPRING_CONFIG = { stiffness: 580, damping: 44 };

export interface UseHistogramRangeOptions {
  min: number;
  max: number;
  step: number;
  value: readonly [number, number];
  onChange: (next: [number, number]) => void;
}

export function useHistogramRange({
  min,
  max,
  step,
  value,
  onChange,
}: UseHistogramRangeOptions) {
  const reduced = useInteractionReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const lowThumbRef = React.useRef<HTMLDivElement>(null);
  const highThumbRef = React.useRef<HTMLDivElement>(null);
  const spanRef = React.useRef<HTMLDivElement>(null);

  const [activeThumb, setActiveThumb] = React.useState<ActiveThumb>(null);

  const rangeSpan = Math.max(0.0001, max - min);
  const lowFrac = clamp((value[0] - min) / rangeSpan, 0, 1);
  const highFrac = clamp((value[1] - min) / rangeSpan, 0, 1);

  const valueRef = React.useRef<readonly [number, number]>(value);
  const onChangeRef = React.useRef(onChange);
  const dragRef = React.useRef<{
    id: number;
    mode: "low" | "high" | "pan";
    rect: DOMRect;
    startFrac: number;
    startLow: number;
    startHigh: number;
  } | null>(null);
  const moveRef = React.useRef<(lo: number, hi: number, instant: boolean) => void>(() => {});
  const initRef = React.useRef<[number, number]>([lowFrac, highFrac]);
  const mountedRef = React.useRef(false);

  React.useLayoutEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
  });

  React.useLayoutEffect(() => {
    const loEl = lowThumbRef.current;
    const hiEl = highThumbRef.current;
    const spanEl = spanRef.current;
    if (!loEl || !hiEl || !spanEl) return;

    const [initLo, initHi] = initRef.current;

    let loSpring: ReturnType<typeof createSpring> | null = null;
    let hiSpring: ReturnType<typeof createSpring> | null = null;

    const paint = () => {
      const l = clamp(loSpring ? loSpring.get() : initLo, 0, 1);
      const h = clamp(hiSpring ? hiSpring.get() : initHi, l, 1);
      loEl.style.transform = `translate3d(${l * 100}%, 0, 0)`;
      hiEl.style.transform = `translate3d(${h * 100}%, 0, 0)`;
      spanEl.style.transform = `translate3d(${l * 100}%, 0, 0) scaleX(${Math.max(0, h - l)})`;
    };

    loSpring = createSpring(initLo, SPRING_CONFIG, paint, 0.0004);
    hiSpring = createSpring(initHi, SPRING_CONFIG, paint, 0.0004);
    paint();

    moveRef.current = (nextLo: number, nextHi: number, instant: boolean) => {
      const clLo = clamp(nextLo, 0, 1);
      const clHi = clamp(nextHi, clLo, 1);
      if (instant) {
        loSpring!.jump(clLo);
        hiSpring!.jump(clHi);
      } else {
        loSpring!.set(clLo);
        hiSpring!.set(clHi);
      }
    };

    return () => {
      loSpring?.stop();
      hiSpring?.stop();
      moveRef.current = () => {};
    };
  }, []);

  React.useLayoutEffect(() => {
    if (dragRef.current) return;
    moveRef.current(lowFrac, highFrac, !mountedRef.current || reduced);
    mountedRef.current = true;
  }, [lowFrac, highFrac, reduced]);

  function snapValue(raw: number): number {
    const snapped = min + Math.round((raw - min) / step) * step;
    return Number(clamp(snapped, min, max).toFixed(4));
  }

  function emitIfChanged(nextLo: number, nextHi: number) {
    const [curLo, curHi] = valueRef.current;
    if (nextLo !== curLo || nextHi !== curHi) {
      valueRef.current = [nextLo, nextHi];
      onChangeRef.current([nextLo, nextHi]);
    }
  }

  function startPointerDrag(
    event: React.PointerEvent<HTMLElement>,
    forcedMode?: "low" | "high" | "pan",
  ) {
    if (event.button !== 0 || !event.isPrimary) return;
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const rawFrac = rect.width > 0 ? clamp((event.clientX - rect.left) / rect.width, 0, 1) : 0;
    const [curLo, curHi] = valueRef.current;
    const curLoF = (curLo - min) / rangeSpan;
    const curHiF = (curHi - min) / rangeSpan;

    let mode: "low" | "high" | "pan";
    if (forcedMode) {
      mode = forcedMode;
    } else {
      const dLo = Math.abs(rawFrac - curLoF);
      const dHi = Math.abs(rawFrac - curHiF);
      mode = dLo <= dHi ? "low" : "high";
    }

    dragRef.current = {
      id: event.pointerId,
      mode,
      rect,
      startFrac: rawFrac,
      startLow: curLo,
      startHigh: curHi,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setActiveThumb(mode);

    if (mode !== "pan") {
      const rawVal = min + rawFrac * rangeSpan;
      if (mode === "low") {
        const nextLo = Math.min(snapValue(rawVal), curHi - step);
        moveRef.current((nextLo - min) / rangeSpan, curHiF, reduced);
        emitIfChanged(nextLo, curHi);
      } else {
        const nextHi = Math.max(snapValue(rawVal), curLo + step);
        moveRef.current(curLoF, (nextHi - min) / rangeSpan, reduced);
        emitIfChanged(curLo, nextHi);
      }
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const rawFrac = drag.rect.width > 0 ? clamp((event.clientX - drag.rect.left) / drag.rect.width, 0, 1) : 0;
    const [curLo, curHi] = valueRef.current;

    if (drag.mode === "low") {
      const maxLoFrac = (curHi - step - min) / rangeSpan;
      const clampedFrac = clamp(rawFrac, 0, Math.max(0, maxLoFrac));
      moveRef.current(clampedFrac, (curHi - min) / rangeSpan, true);
      const nextLo = Math.min(snapValue(min + clampedFrac * rangeSpan), curHi - step);
      emitIfChanged(nextLo, curHi);
    } else if (drag.mode === "high") {
      const minHiFrac = (curLo + step - min) / rangeSpan;
      const clampedFrac = clamp(rawFrac, Math.min(1, minHiFrac), 1);
      moveRef.current((curLo - min) / rangeSpan, clampedFrac, true);
      const nextHi = Math.max(snapValue(min + clampedFrac * rangeSpan), curLo + step);
      emitIfChanged(curLo, nextHi);
    } else {
      // Pan the selected window preserving exact width
      const spanVal = drag.startHigh - drag.startLow;
      const deltaVal = (rawFrac - drag.startFrac) * rangeSpan;
      const rawNextLo = clamp(drag.startLow + deltaVal, min, max - spanVal);
      const nextLo = snapValue(rawNextLo);
      const nextHi = Number(clamp(nextLo + spanVal, min + step, max).toFixed(4));
      const clampedLo = Number((nextHi - spanVal).toFixed(4));
      moveRef.current((rawNextLo - min) / rangeSpan, (rawNextLo + spanVal - min) / rangeSpan, true);
      emitIfChanged(clampedLo, nextHi);
    }
  }

  function endPointerDrag(event: React.PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    setActiveThumb(null);
    const [curLo, curHi] = valueRef.current;
    moveRef.current((curLo - min) / rangeSpan, (curHi - min) / rangeSpan, reduced);
  }

  function handleThumbKeyDown(thumb: "low" | "high", event: React.KeyboardEvent) {
    const delta = event.shiftKey ? step * 5 : step;
    const [curLo, curHi] = valueRef.current;
    let nextLo = curLo;
    let nextHi = curHi;

    if (thumb === "low") {
      if (event.key === "ArrowRight" || event.key === "ArrowUp") nextLo = Math.min(curHi - step, curLo + delta);
      else if (event.key === "ArrowLeft" || event.key === "ArrowDown") nextLo = Math.max(min, curLo - delta);
      else if (event.key === "Home") nextLo = min;
      else if (event.key === "End") nextLo = curHi - step;
      else return;
    } else {
      if (event.key === "ArrowRight" || event.key === "ArrowUp") nextHi = Math.min(max, curHi + delta);
      else if (event.key === "ArrowLeft" || event.key === "ArrowDown") nextHi = Math.max(curLo + step, curHi - delta);
      else if (event.key === "Home") nextHi = curLo + step;
      else if (event.key === "End") nextHi = max;
      else return;
    }

    event.preventDefault();
    emitIfChanged(snapValue(nextLo), snapValue(nextHi));
  }

  return {
    trackRef,
    lowThumbRef,
    highThumbRef,
    spanRef,
    activeThumb,
    startPointerDrag,
    handlePointerMove,
    endPointerDrag,
    handleThumbKeyDown,
  };
}
