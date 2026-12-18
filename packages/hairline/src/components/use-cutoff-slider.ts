// Hairline UI · retrieval-results · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { createSpring, useInteractionReducedMotion } from "./ui-interaction-motion";

function clamp(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, v));
}

const SPRING_CONFIG = { stiffness: 560, damping: 44 };

export interface UseCutoffSliderOptions {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (next: number) => void;
}

export function useCutoffSlider({
  value,
  min = 0.4,
  max = 1.0,
  step = 0.01,
  onChange,
}: UseCutoffSliderOptions) {
  const reduced = useInteractionReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const gateRef = React.useRef<HTMLDivElement>(null);
  const fillRef = React.useRef<HTMLDivElement>(null);

  const [dragging, setDragging] = React.useState(false);

  const onChangeRef = React.useRef(onChange);
  const valueRef = React.useRef(value);
  const dragRef = React.useRef<{ id: number; rect: DOMRect } | null>(null);
  const moveRef = React.useRef<(frac: number, instant: boolean) => void>(() => {});
  const initialFracRef = React.useRef(clamp((value - min) / Math.max(0.0001, max - min), 0, 1));
  const mountedRef = React.useRef(false);

  React.useLayoutEffect(() => {
    onChangeRef.current = onChange;
    valueRef.current = value;
  });

  const fraction = clamp((value - min) / Math.max(0.0001, max - min), 0, 1);

  React.useLayoutEffect(() => {
    const gate = gateRef.current;
    const fill = fillRef.current;
    if (!gate) return;

    const start = initialFracRef.current;
    const paint = (f: number) => {
      const clamped = clamp(f, 0, 1);
      gate.style.transform = `translate3d(${clamped * 100}%, 0, 0)`;
      if (fill) fill.style.transform = `scaleX(${clamped})`;
    };

    const spring = createSpring(start, SPRING_CONFIG, () => paint(spring.get()), 0.0004);
    paint(start);

    moveRef.current = (target: number, instant: boolean) => {
      const clamped = clamp(target, 0, 1);
      if (instant) spring.jump(clamped);
      else spring.set(clamped);
    };

    return () => {
      spring.stop();
      moveRef.current = () => {};
    };
  }, []);

  React.useLayoutEffect(() => {
    if (dragRef.current) return;
    moveRef.current(fraction, !mountedRef.current || reduced);
    mountedRef.current = true;
  }, [fraction, reduced]);

  function quantizeFromFraction(frac: number): number {
    const raw = min + clamp(frac, 0, 1) * (max - min);
    const snapped = Math.round(raw / step) * step;
    return Number(clamp(snapped, min, max).toFixed(2));
  }

  function applyClientX(clientX: number, rect: DOMRect, instant: boolean) {
    const rawFrac = rect.width > 0 ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0;
    moveRef.current(rawFrac, instant || reduced);
    const next = quantizeFromFraction(rawFrac);
    if (next !== valueRef.current) {
      valueRef.current = next;
      onChangeRef.current(next);
    }
  }

  const sliderProps: React.HTMLAttributes<HTMLDivElement> = {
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
      const next = valueRef.current;
      const snappedFrac = clamp((next - min) / Math.max(0.0001, max - min), 0, 1);
      moveRef.current(snappedFrac, reduced);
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
      const delta = event.shiftKey ? step * 5 : step;
      let next: number | null = null;
      if (event.key === "ArrowRight" || event.key === "ArrowUp") next = valueRef.current + delta;
      else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = valueRef.current - delta;
      else if (event.key === "Home") next = min;
      else if (event.key === "End") next = max;
      if (next === null) return;
      event.preventDefault();
      const clamped = Number(clamp(Math.round(next / step) * step, min, max).toFixed(2));
      if (clamped !== valueRef.current) {
        valueRef.current = clamped;
        onChangeRef.current(clamped);
      }
    },
  };

  return {
    trackRef,
    gateRef,
    fillRef,
    sliderProps,
    dragging,
  };
}
