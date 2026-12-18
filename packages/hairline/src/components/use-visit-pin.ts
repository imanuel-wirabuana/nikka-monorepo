// Hairline UI · since-last-visit · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { createSpring, useInteractionReducedMotion } from "./ui-interaction-motion";

export interface VisitDataPoint {
  id: string;
  label: string;
  value: number;
}

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

const SPRING_CONFIG = { stiffness: 520, damping: 42 };

export interface UseVisitPinOptions {
  count: number;
  index: number;
  onIndexChange: (nextIndex: number) => void;
}

export function useVisitPin({ count, index, onIndexChange }: UseVisitPinOptions) {
  const reduced = useInteractionReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const pinRef = React.useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = React.useState(false);

  const maxIdx = Math.max(1, count - 1);
  const clampedIdx = Math.max(0, Math.min(maxIdx, index));
  const targetFrac = count > 1 ? clampedIdx / maxIdx : 1;

  const indexRef = React.useRef(clampedIdx);
  const countRef = React.useRef(count);
  const onChangeRef = React.useRef(onIndexChange);
  const dragRef = React.useRef<{ id: number; rect: DOMRect } | null>(null);
  const moveRef = React.useRef<(frac: number, instant: boolean) => void>(() => {});
  const initFracRef = React.useRef(targetFrac);
  const mountedRef = React.useRef(false);

  React.useLayoutEffect(() => {
    indexRef.current = clampedIdx;
    countRef.current = count;
    onChangeRef.current = onIndexChange;
  });

  React.useLayoutEffect(() => {
    const pin = pinRef.current;
    if (!pin) return;

    const start = initFracRef.current;
    const paint = (f: number) => {
      pin.style.transform = `translate3d(${clamp(f, 0, 1) * 100}%, 0, 0)`;
    };

    const spring = createSpring(start, SPRING_CONFIG, () => paint(spring.get()), 0.0004);
    paint(start);

    moveRef.current = (target: number, instant: boolean) => {
      const cl = clamp(target, 0, 1);
      if (instant) spring.jump(cl);
      else spring.set(cl);
    };

    return () => {
      spring.stop();
      moveRef.current = () => {};
    };
  }, []);

  React.useLayoutEffect(() => {
    if (dragRef.current) return;
    moveRef.current(targetFrac, !mountedRef.current || reduced);
    mountedRef.current = true;
  }, [targetFrac, reduced]);

  function applyClientX(clientX: number, rect: DOMRect, instant: boolean) {
    const rawFrac = rect.width > 0 ? clamp((clientX - rect.left) / rect.width, 0, 1) : 1;
    const maxI = Math.max(1, countRef.current - 1);
    const snapped = Math.round(rawFrac * maxI);
    const snapFrac = snapped / maxI;
    // Soft magnetic pull toward day ticks while scrubbing
    const visualFrac = rawFrac + (snapFrac - rawFrac) * 0.45;
    moveRef.current(visualFrac, instant || reduced);

    if (snapped !== indexRef.current) {
      indexRef.current = snapped;
      onChangeRef.current(snapped);
    }
  }

  const surfaceProps: React.HTMLAttributes<HTMLDivElement> = {
    onPointerDown(event) {
      if (event.button !== 0 || !event.isPrimary) return;
      const rect = event.currentTarget.getBoundingClientRect();
      dragRef.current = { id: event.pointerId, rect };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      setDragging(true);
      applyClientX(event.clientX, rect, false);
    },
    onPointerMove(event) {
      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      applyClientX(event.clientX, drag.rect, true);
    },
    onPointerUp(event) {
      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      dragRef.current = null;
      setDragging(false);
      const maxI = Math.max(1, countRef.current - 1);
      moveRef.current(indexRef.current / maxI, reduced);
    },
    onPointerCancel(event) {
      if (dragRef.current?.id === event.pointerId) {
        dragRef.current = null;
        setDragging(false);
      }
    },
    onLostPointerCapture(event) {
      if (dragRef.current?.id === event.pointerId) {
        dragRef.current = null;
        setDragging(false);
      }
    },
    onKeyDown(event) {
      const maxI = Math.max(0, countRef.current - 1);
      let next = indexRef.current;
      if (event.key === "ArrowRight") next = Math.min(maxI, next + 1);
      else if (event.key === "ArrowLeft") next = Math.max(0, next - 1);
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = maxI;
      else return;
      event.preventDefault();
      if (next !== indexRef.current) {
        indexRef.current = next;
        onChangeRef.current(next);
      }
    },
  };

  return {
    trackRef,
    pinRef,
    surfaceProps,
    dragging,
  };
}
