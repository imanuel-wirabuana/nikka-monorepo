// Hairline UI · run-pulse · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { createSpring, useInteractionReducedMotion } from "./ui-interaction-motion";

export type PulseEventKind = "tool" | "write" | "search" | "think";

export interface RunPulseEvent {
  id: string;
  /** Normalized horizontal position along the tape window (0..1). */
  position: number;
  /** Timestamp label (e.g. "2:45"). */
  time: string;
  kind: PulseEventKind;
  label: string;
  /** Optional duration or detail (e.g. "140 ms"). */
  detail?: string;
  /** Relative tick height intensity (0.35..1). */
  intensity?: number;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function nearestPulse(events: readonly RunPulseEvent[], raw: number, maxDist = 0.08): RunPulseEvent | null {
  let best: RunPulseEvent | null = null;
  let bestDist = Infinity;
  for (const ev of events) {
    const d = Math.abs(clamp01(ev.position) - raw);
    if (d < bestDist) {
      bestDist = d;
      best = ev;
    }
  }
  return best && bestDist <= maxDist ? best : null;
}

const SPRING_CONFIG = { stiffness: 540, damping: 42 };

export interface UsePulseTapeOptions {
  events: readonly RunPulseEvent[];
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
}

export function usePulseTape({ events, activeId, onActiveChange }: UsePulseTapeOptions) {
  const reduced = useInteractionReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const reticleRef = React.useRef<HTMLDivElement>(null);
  const [scrubbing, setScrubbing] = React.useState(false);

  const eventsRef = React.useRef(events);
  const activeIdRef = React.useRef(activeId);
  const onActiveChangeRef = React.useRef(onActiveChange);
  const dragRef = React.useRef<{ id: number; rect: DOMRect } | null>(null);
  const shownPosRef = React.useRef(0.9);
  const moveRef = React.useRef<(target: number, instant: boolean) => void>(() => {});
  const mountedRef = React.useRef(false);

  React.useLayoutEffect(() => {
    eventsRef.current = events;
    activeIdRef.current = activeId;
    onActiveChangeRef.current = onActiveChange;
  });

  const sortedEvents = React.useMemo(
    () => [...events].sort((a, b) => clamp01(a.position) - clamp01(b.position)),
    [events],
  );

  const activeEvent = activeId ? events.find((e) => e.id === activeId) ?? null : null;
  const activePos = activeEvent ? clamp01(activeEvent.position) : null;

  React.useLayoutEffect(() => {
    const reticle = reticleRef.current;
    if (!reticle) return;

    const start = shownPosRef.current;
    const spring = createSpring(
      start,
      SPRING_CONFIG,
      () => {
        const pos = clamp01(spring.get());
        shownPosRef.current = pos;
        reticle.style.transform = `translate3d(${pos * 100}%, 0, 0)`;
      },
      0.0004,
    );

    reticle.style.transform = `translate3d(${start * 100}%, 0, 0)`;

    moveRef.current = (target: number, instant: boolean) => {
      const clamped = clamp01(target);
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
    if (activePos !== null) {
      moveRef.current(activePos, !mountedRef.current || reduced);
      mountedRef.current = true;
    }
  }, [activePos, reduced]);

  function applyPointer(clientX: number, rect: DOMRect, instant: boolean) {
    const raw = rect.width > 0 ? clamp01((clientX - rect.left) / rect.width) : 0;
    const list = eventsRef.current;
    const snap = nearestPulse(list, raw, 0.06);
    const target = snap ? raw + (clamp01(snap.position) - raw) * 0.6 : raw;
    moveRef.current(target, instant || reduced);

    const nextId = snap ? snap.id : nearestPulse(list, raw, 1)?.id ?? null;
    if (nextId !== activeIdRef.current) {
      activeIdRef.current = nextId;
      onActiveChangeRef.current(nextId);
    }
  }

  const tapeProps: React.HTMLAttributes<HTMLDivElement> = {
    onPointerDown(event) {
      if (event.button !== 0 || !event.isPrimary) return;
      const rect = event.currentTarget.getBoundingClientRect();
      dragRef.current = { id: event.pointerId, rect };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      setScrubbing(true);
      applyPointer(event.clientX, rect, false);
    },
    onPointerMove(event) {
      const drag = dragRef.current;
      if (drag && drag.id === event.pointerId) {
        applyPointer(event.clientX, drag.rect, true);
        return;
      }
      if (event.pointerType === "mouse") {
        const rect = event.currentTarget.getBoundingClientRect();
        applyPointer(event.clientX, rect, false);
      }
    },
    onPointerUp(event) {
      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      dragRef.current = null;
      setScrubbing(false);
      const raw = drag.rect.width > 0 ? clamp01((event.clientX - drag.rect.left) / drag.rect.width) : 0;
      const snap = nearestPulse(eventsRef.current, raw, 1);
      if (snap) {
        moveRef.current(clamp01(snap.position), reduced);
        if (snap.id !== activeIdRef.current) {
          activeIdRef.current = snap.id;
          onActiveChangeRef.current(snap.id);
        }
      }
    },
    onPointerCancel(event) {
      if (dragRef.current?.id === event.pointerId) {
        dragRef.current = null;
        setScrubbing(false);
      }
    },
    onLostPointerCapture(event) {
      if (dragRef.current?.id === event.pointerId) {
        dragRef.current = null;
        setScrubbing(false);
      }
    },
    onKeyDown(event) {
      if (sortedEvents.length === 0) return;
      const idx = activeId ? sortedEvents.findIndex((e) => e.id === activeId) : sortedEvents.length - 1;
      let nextIdx = idx;
      if (event.key === "ArrowRight") nextIdx = Math.min(sortedEvents.length - 1, idx + 1);
      else if (event.key === "ArrowLeft") nextIdx = Math.max(0, idx - 1);
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = sortedEvents.length - 1;
      else if (event.key === "Escape") {
        onActiveChangeRef.current(sortedEvents[sortedEvents.length - 1]?.id ?? null);
        return;
      } else {
        return;
      }
      event.preventDefault();
      const target = sortedEvents[nextIdx];
      if (target) {
        onActiveChangeRef.current(target.id);
        moveRef.current(clamp01(target.position), reduced);
      }
    },
  };

  return {
    trackRef,
    reticleRef,
    tapeProps,
    scrubbing,
    sortedEvents,
    activeEvent,
  };
}
