// Hairline UI · away-digest · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { createSpring, useInteractionReducedMotion } from "./ui-interaction-motion";

export type AwayEventKind = "step" | "decision" | "needs-you" | "error";

export interface AwayDigestEvent {
  id: string;
  /** Normalized timestamp position across the away window, from 0 (left) to 1 (now). */
  position: number;
  /** Formatted clock time (e.g. "2:22 PM"). */
  time: string;
  kind: AwayEventKind;
  title: string;
  detail?: string;
  /** Available inline actions for `needs-you` items (defaults to ["Approve", "Skip"]). */
  actions?: readonly string[];
  /** Resolution label once a `needs-you` item is answered. */
  resolvedWith?: string;
  /** True once an autonomous `decision` has been undone. */
  reverted?: boolean;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

function findNearestEvent(events: readonly AwayDigestEvent[], raw: number, maxDist = 0.08): AwayDigestEvent | null {
  let best: AwayDigestEvent | null = null;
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

const SPRING_CONFIG = { stiffness: 520, damping: 42 };

export interface UseDigestScrubberOptions {
  events: readonly AwayDigestEvent[];
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
}

export function useDigestScrubber({ events, activeId, onActiveChange }: UseDigestScrubberOptions) {
  const reduced = useInteractionReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const needleRef = React.useRef<HTMLDivElement>(null);

  const [scrubbing, setScrubbing] = React.useState(false);

  const eventsRef = React.useRef(events);
  const activeIdRef = React.useRef(activeId);
  const onActiveChangeRef = React.useRef(onActiveChange);
  const draggingRef = React.useRef<{ id: number; rect: DOMRect; startX: number; moved: boolean; touch: boolean } | null>(null);
  const shownPosRef = React.useRef(0.5);
  const moveRef = React.useRef<(target: number, instant: boolean) => void>(() => {});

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
  const activePosition = activeEvent ? clamp01(activeEvent.position) : null;

  React.useLayoutEffect(() => {
    const needle = needleRef.current;
    if (!needle) return;

    const initialPos = shownPosRef.current;

    const spring = createSpring(
      initialPos,
      SPRING_CONFIG,
      () => {
        const pos = clamp01(spring.get());
        shownPosRef.current = pos;
        needle.style.transform = `translate3d(${pos * 100}%, 0, 0)`;
      },
      0.0004,
    );

    needle.style.transform = `translate3d(${initialPos * 100}%, 0, 0)`;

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

  const hasMountedRef = React.useRef(false);
  React.useLayoutEffect(() => {
    if (draggingRef.current) return;
    if (activePosition !== null) {
      moveRef.current(activePosition, !hasMountedRef.current || reduced);
      hasMountedRef.current = true;
    }
  }, [activePosition, reduced]);

  function locateFraction(clientX: number, rect: DOMRect): number {
    if (rect.width <= 0) return 0;
    return clamp01((clientX - rect.left) / rect.width);
  }

  function applyPointer(raw: number, instant: boolean) {
    const list = eventsRef.current;
    const nearest = findNearestEvent(list, raw, 0.065);
    const visualPos = nearest ? raw + (clamp01(nearest.position) - raw) * 0.55 : raw;
    moveRef.current(visualPos, instant || reduced);

    const nextId = nearest ? nearest.id : findNearestEvent(list, raw, 1)?.id ?? null;
    if (nextId !== activeIdRef.current) {
      activeIdRef.current = nextId;
      onActiveChangeRef.current(nextId);
    }
  }

  const trackProps: React.HTMLAttributes<HTMLDivElement> = {
    onPointerDown(event) {
      if (event.button !== 0 || !event.isPrimary) return;
      const rect = event.currentTarget.getBoundingClientRect();
      draggingRef.current = {
        id: event.pointerId,
        rect,
        startX: event.clientX,
        moved: false,
        touch: event.pointerType === "touch",
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      setScrubbing(true);
      const raw = locateFraction(event.clientX, rect);
      applyPointer(raw, false);
    },
    onPointerMove(event) {
      const drag = draggingRef.current;
      if (drag && drag.id === event.pointerId) {
        if (!drag.moved && Math.abs(event.clientX - drag.startX) < 4) return;
        drag.moved = true;
        const raw = locateFraction(event.clientX, drag.rect);
        applyPointer(raw, true);
        return;
      }
      if (event.pointerType === "mouse") {
        const rect = event.currentTarget.getBoundingClientRect();
        const raw = locateFraction(event.clientX, rect);
        applyPointer(raw, false);
      }
    },
    onPointerUp(event) {
      const drag = draggingRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      draggingRef.current = null;
      setScrubbing(false);
      const raw = locateFraction(event.clientX, drag.rect);
      const nearest = findNearestEvent(eventsRef.current, raw, 1);
      if (nearest) {
        moveRef.current(clamp01(nearest.position), reduced);
        if (nearest.id !== activeIdRef.current) {
          activeIdRef.current = nearest.id;
          onActiveChangeRef.current(nearest.id);
        }
      }
    },
    onPointerCancel(event) {
      if (draggingRef.current?.id === event.pointerId) {
        draggingRef.current = null;
        setScrubbing(false);
      }
    },
    onLostPointerCapture(event) {
      if (draggingRef.current?.id === event.pointerId) {
        draggingRef.current = null;
        setScrubbing(false);
      }
    },
    onKeyDown(event) {
      if (sortedEvents.length === 0) return;
      const idx = activeId ? sortedEvents.findIndex((e) => e.id === activeId) : -1;
      let nextIdx = idx;
      if (event.key === "ArrowRight") nextIdx = idx < 0 ? 0 : Math.min(sortedEvents.length - 1, idx + 1);
      else if (event.key === "ArrowLeft") nextIdx = idx < 0 ? sortedEvents.length - 1 : Math.max(0, idx - 1);
      else if (event.key === "Home") nextIdx = 0;
      else if (event.key === "End") nextIdx = sortedEvents.length - 1;
      else if (event.key === "Escape") {
        onActiveChangeRef.current(null);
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
    needleRef,
    trackProps,
    scrubbing,
    sortedEvents,
    activeEvent,
  };
}
