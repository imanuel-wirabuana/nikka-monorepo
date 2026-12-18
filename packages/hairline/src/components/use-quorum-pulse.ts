// Hairline UI · quorum-track · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { createSpring, useInteractionReducedMotion, type Spring } from "./ui-interaction-motion";

export type QuorumReviewerStatus = "approved" | "pending" | "changes_requested";

export interface QuorumReviewer {
  id: string;
  name: string;
  role: string;
  initials: string;
  status: QuorumReviewerStatus;
  /** Optional blocker reason or sign-off note. */
  note?: string;
  /** Optional relative timestamp (e.g. "4m ago"). */
  updatedAt?: string;
}

export interface QuorumState {
  approvedCount: number;
  required: number;
  remaining: number;
  blockers: QuorumReviewer[];
  isBlocked: boolean;
  isMet: boolean;
  /** 0..1 fill progress along the main hairline rail toward the Quorum pill. */
  progress: number;
}

export function computeQuorumState(reviewers: readonly QuorumReviewer[], required: number): QuorumState {
  const safeReq = Math.max(1, Math.min(reviewers.length || 1, Math.round(required)));
  const approvedCount = reviewers.filter((r) => r.status === "approved").length;
  const blockers = reviewers.filter((r) => r.status === "changes_requested");
  const isBlocked = blockers.length > 0;
  const isMet = !isBlocked && approvedCount >= safeReq;
  const remaining = Math.max(0, safeReq - approvedCount);
  const progress = Math.min(1, approvedCount / safeReq);

  return {
    approvedCount,
    required: safeReq,
    remaining,
    blockers,
    isBlocked,
    isMet,
    progress,
  };
}

/**
 * Spring engine driving:
 *  1) `railFillRef` — the hairline approval progress rail pulling taut into the Quorum pill
 *  2) `gateBarRef` — the crisp vertical amber blocker gate dropping straight across the rail
 * All per-frame DOM updates bypass React state for smooth 60fps transitions.
 */
export function useQuorumRailSpring(options: { progress: number; isBlocked: boolean; isMet: boolean }) {
  const reduced = useInteractionReducedMotion();
  const railFillRef = React.useRef<HTMLDivElement>(null);
  const gateBarRef = React.useRef<HTMLDivElement>(null);

  const railSpringRef = React.useRef<Spring | null>(null);
  const gateSpringRef = React.useRef<Spring | null>(null);

  const initialProgressRef = React.useRef(options.progress);
  const initialBlockedRef = React.useRef(options.isBlocked ? 1 : 0);

  const paintRail = React.useCallback((v: number) => {
    const el = railFillRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(1, v));
    el.style.transform = `scaleX(${clamped.toFixed(4)})`;
  }, []);

  const paintGate = React.useCallback((v: number) => {
    const el = gateBarRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(1.08, v));
    const yPct = (1 - clamped) * -100;
    el.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`;
    el.style.opacity = `${Math.max(0, Math.min(1, clamped * 1.35)).toFixed(3)}`;
  }, []);

  React.useEffect(() => {
    const rSpring = createSpring(
      initialProgressRef.current,
      { stiffness: 260, damping: 24 },
      () => paintRail(rSpring.get()),
      0.0005,
    );
    const gSpring = createSpring(
      initialBlockedRef.current,
      { stiffness: 420, damping: 28 },
      () => paintGate(gSpring.get()),
      0.001,
    );
    railSpringRef.current = rSpring;
    gateSpringRef.current = gSpring;
    paintRail(initialProgressRef.current);
    paintGate(initialBlockedRef.current);

    return () => {
      rSpring.stop();
      gSpring.stop();
      railSpringRef.current = null;
      gateSpringRef.current = null;
    };
  }, [paintGate, paintRail]);

  React.useEffect(() => {
    const rSpring = railSpringRef.current;
    // When blocked, rail runs flush up against the dropped vertical gate before the Quorum pill
    const target = options.isBlocked ? Math.min(0.955, Math.max(0.35, options.progress)) : options.progress;
    if (!rSpring) {
      paintRail(target);
      return;
    }
    if (reduced) {
      rSpring.jump(target);
    } else {
      rSpring.configure(options.isMet ? { stiffness: 320, damping: 22 } : { stiffness: 240, damping: 26 });
      rSpring.set(target);
      if (options.isMet) rSpring.push(0.45);
    }
  }, [options.isBlocked, options.isMet, options.progress, paintRail, reduced]);

  React.useEffect(() => {
    const gSpring = gateSpringRef.current;
    const target = options.isBlocked ? 1 : 0;
    if (!gSpring) {
      paintGate(target);
      return;
    }
    if (reduced) {
      gSpring.jump(target);
    } else {
      gSpring.set(target);
      if (options.isBlocked) gSpring.push(2.4);
    }
  }, [options.isBlocked, paintGate, reduced]);

  return { railFillRef, gateBarRef };
}
