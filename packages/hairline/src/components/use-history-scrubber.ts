// Hairline UI · history-scrub · MIT License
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

export interface HistoryDiffLine {
  kind: "add" | "remove" | "context";
  text: string;
}

export interface HistorySnapshot {
  id: string;
  /** Short version token (e.g. "v12", "r48"). */
  version: string;
  /** Numeric version for rolling readouts. */
  number: number;
  title: string;
  author: string;
  timestamp: string;
  /** Relative change magnitude in 0.15..1.0 controlling the vertical hairline tick height. */
  magnitude: number;
  added?: number;
  removed?: number;
  /** Optional milestone tag (e.g. "Release", "Schema"). */
  tag?: string;
  /** When restored from an earlier checkpoint, stores that source snapshot's ID & version for lineage arcs. */
  restoredFromId?: string;
  restoredFrom?: string;
  /** Diff/content preview lines for this individual snapshot. */
  preview?: readonly HistoryDiffLine[];
}

export interface LineageArc {
  id: string;
  fromIndex: number;
  toIndex: number;
  fromPct: number;
  toPct: number;
  fromVersion: string;
  toVersion: string;
  isLiveTarget: boolean;
}

export interface CumulativeDiffSummary {
  commitsBehind: number;
  totalAdded: number;
  totalRemoved: number;
  revertedTitles: string[];
}

export function computeLineageArcs(timeline: readonly HistorySnapshot[]): LineageArc[] {
  const lastIdx = Math.max(1, timeline.length - 1);
  const indexById = new Map<string, number>();
  const indexByVersion = new Map<string, number>();
  timeline.forEach((s, i) => {
    indexById.set(s.id, i);
    indexByVersion.set(s.version, i);
  });

  const arcs: LineageArc[] = [];
  timeline.forEach((snap, toIndex) => {
    if (!snap.restoredFromId && !snap.restoredFrom) return;
    const fromIndex =
      (snap.restoredFromId !== undefined ? indexById.get(snap.restoredFromId) : undefined) ??
      (snap.restoredFrom !== undefined ? indexByVersion.get(snap.restoredFrom) : undefined);
    if (fromIndex === undefined || fromIndex >= toIndex) return;
    arcs.push({
      id: `${snap.id}-arc`,
      fromIndex,
      toIndex,
      fromPct: (fromIndex / lastIdx) * 100,
      toPct: (toIndex / lastIdx) * 100,
      fromVersion: timeline[fromIndex].version,
      toVersion: snap.version,
      isLiveTarget: toIndex === timeline.length - 1,
    });
  });
  return arcs;
}

export function computeCumulativeDiffToLive(
  timeline: readonly HistorySnapshot[],
  activeIndex: number,
): CumulativeDiffSummary {
  const lastIdx = Math.max(0, timeline.length - 1);
  if (activeIndex >= lastIdx) {
    return { commitsBehind: 0, totalAdded: 0, totalRemoved: 0, revertedTitles: [] };
  }
  const between = timeline.slice(activeIndex + 1);
  let totalAdded = 0;
  let totalRemoved = 0;
  for (const snap of between) {
    totalAdded += snap.added ?? 0;
    totalRemoved += snap.removed ?? 0;
  }
  return {
    commitsBehind: between.length,
    totalAdded,
    totalRemoved,
    revertedTitles: between.map((s) => `${s.version} · ${s.title}`),
  };
}

export interface UseHistoryScrubberOptions {
  count: number;
  index: number;
  onIndexChange: (index: number) => void;
}

/**
 * Spring-guided hairline timeline scrubber with:
 *  - GPU translate3d needle + clamped floating capsule riding above the needle
 *  - Magnetic proximity scaleY lift on nearby magnitude ticks
 * Zero React re-renders per drag frame.
 */
export function useHistoryScrubber({ count, index, onIndexChange }: UseHistoryScrubberOptions) {
  const reduced = useInteractionReducedMotion();
  const trackRef = React.useRef<HTMLDivElement>(null);
  const needleRef = React.useRef<HTMLDivElement>(null);
  const capsuleRef = React.useRef<HTMLDivElement>(null);
  const tickRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const lastIdx = Math.max(0, count - 1);
  const clampIndex = React.useCallback((i: number) => Math.max(0, Math.min(lastIdx, Math.round(i))), [lastIdx]);
  const indexToRatio = React.useCallback((i: number) => (lastIdx > 0 ? clampIndex(i) / lastIdx : 1), [clampIndex, lastIdx]);

  const springRef = React.useRef<Spring | null>(null);
  const onChangeRef = React.useRef(onIndexChange);
  const lastReportedRef = React.useRef(index);
  const draggingRef = React.useRef(false);
  const samplesRef = React.useRef<PointerSample[]>([]);
  const [dragging, setDragging] = React.useState(false);

  React.useLayoutEffect(() => {
    onChangeRef.current = onIndexChange;
  });

  const paint = React.useCallback(
    (ratio: number) => {
      const clamped = Math.max(0, Math.min(1, ratio));
      const needle = needleRef.current;
      if (needle) {
        needle.style.transform = `translate3d(${(clamped * 100).toFixed(3)}%, 0, 0)`;
      }
      // Keep floating readout capsule cleanly inside rail edges so it never clips
      const capsule = capsuleRef.current;
      if (capsule) {
        const safeRatio = Math.max(0.11, Math.min(0.89, clamped));
        capsule.style.transform = `translate3d(${(safeRatio * 100).toFixed(3)}%, 0, 0)`;
      }
      // Proximity lift on nearby magnitude ticks
      const total = Math.max(1, count);
      const radius = total > 1 ? 2.1 / (total - 1) : 1;
      for (let i = 0; i < total; i++) {
        const btn = tickRefs.current[i];
        if (!btn) continue;
        const bar = btn.firstElementChild as HTMLElement | null;
        if (!bar) continue;
        if (reduced) {
          bar.style.transform = "scaleY(1)";
          continue;
        }
        const tickRatio = total > 1 ? i / (total - 1) : 1;
        const dist = Math.abs(tickRatio - clamped);
        const prox = Math.max(0, 1 - dist / radius);
        const lift = 1 + prox * prox * 0.32;
        bar.style.transform = `scaleY(${lift.toFixed(3)})`;
      }
    },
    [count, reduced],
  );

  React.useEffect(() => {
    const initial = indexToRatio(lastReportedRef.current);
    const s = createSpring(
      initial,
      { stiffness: 390, damping: 32 },
      () => paint(s.get()),
      0.0005,
    );
    springRef.current = s;
    paint(initial);
    return () => {
      s.stop();
      springRef.current = null;
    };
  }, [indexToRatio, paint]);

  React.useEffect(() => {
    lastReportedRef.current = index;
    const target = indexToRatio(index);
    const s = springRef.current;
    if (!s) {
      paint(target);
      return;
    }
    if (!draggingRef.current) {
      if (reduced) s.jump(target);
      else s.set(target);
    }
  }, [index, indexToRatio, paint, reduced]);

  const ratioFromClientX = React.useCallback((clientX: number): number => {
    const track = trackRef.current;
    if (!track) return 1;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return 1;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  }, []);

  const commitIndex = React.useCallback(
    (next: number) => {
      const clamped = clampIndex(next);
      if (clamped !== lastReportedRef.current) {
        lastReportedRef.current = clamped;
        onChangeRef.current(clamped);
      }
      return clamped;
    },
    [clampIndex],
  );

  const onPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || lastIdx === 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      draggingRef.current = true;
      setDragging(true);
      samplesRef.current = [];
      samplePointer(samplesRef.current, e.clientX, e.timeStamp);
      const ratio = ratioFromClientX(e.clientX);
      const nextIdx = commitIndex(ratio * lastIdx);
      const target = indexToRatio(nextIdx);
      if (reduced) springRef.current?.jump(target);
      else springRef.current?.set(ratio);
    },
    [commitIndex, indexToRatio, lastIdx, ratioFromClientX, reduced],
  );

  const onPointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || lastIdx === 0) return;
      samplePointer(samplesRef.current, e.clientX, e.timeStamp);
      const ratio = ratioFromClientX(e.clientX);
      commitIndex(ratio * lastIdx);
      if (reduced) springRef.current?.jump(indexToRatio(ratio * lastIdx));
      else springRef.current?.set(ratio);
    },
    [commitIndex, indexToRatio, lastIdx, ratioFromClientX, reduced],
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
      const projectedRatio = Math.max(0, Math.min(1, projectInertia(ratio * width, vxPxMs, 0.08) / width));
      const finalIdx = commitIndex(projectedRatio * lastIdx);
      const target = indexToRatio(finalIdx);
      const s = springRef.current;
      if (!s) return;
      if (reduced) {
        s.jump(target);
      } else {
        const vxRatioPerSec = (vxPxMs * 1000) / width;
        const softened = softenVelocity(vxRatioPerSec, target - s.get(), 8);
        s.set(target);
        s.push(softened * 0.22);
      }
    },
    [commitIndex, indexToRatio, lastIdx, ratioFromClientX, reduced],
  );

  const onKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (lastIdx === 0) return;
      let next: number | null = null;
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = lastReportedRef.current - 1;
      else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = lastReportedRef.current + 1;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = lastIdx;
      if (next === null) return;
      e.preventDefault();
      const finalIdx = commitIndex(next);
      const target = indexToRatio(finalIdx);
      if (reduced) springRef.current?.jump(target);
      else springRef.current?.set(target);
    },
    [commitIndex, indexToRatio, lastIdx, reduced],
  );

  const setTickRef = React.useCallback((i: number, el: HTMLButtonElement | null) => {
    tickRefs.current[i] = el;
  }, []);

  return {
    trackRef,
    needleRef,
    capsuleRef,
    setTickRef,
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
