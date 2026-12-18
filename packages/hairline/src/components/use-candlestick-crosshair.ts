// Hairline UI · candlestick · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { createSpring, useInteractionReducedMotion, type Spring } from "./ui-interaction-motion";

export interface CandlePoint {
  id: string;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PositionedCandle extends CandlePoint {
  index: number;
  bullish: boolean;
  xCenterPct: number;
  bodyWidthPct: number;
  wickTopPct: number;
  wickBottomPct: number;
  bodyTopPct: number;
  bodyHeightPct: number;
  closeYPct: number;
  volHeightPct: number;
}

export interface CandlestickGeometry {
  candles: PositionedCandle[];
  minPrice: number;
  maxPrice: number;
  priceTicks: { value: number; yPct: number }[];
  maxVolume: number;
  /** Smooth 5-period moving average path in viewBox "0 0 1000 300" space. */
  maPath: string;
  /** Close-price line path for Line view in viewBox "0 0 1000 300" space. */
  closeLinePath: string;
  closeAreaPath: string;
}

const SVG_W = 1000;
const SVG_H = 300;
const PAD_TOP_PCT = 6;
const PAD_BOT_PCT = 6;

export function computeCandlestickGeometry(points: readonly CandlePoint[]): CandlestickGeometry {
  if (points.length === 0) {
    return {
      candles: [],
      minPrice: 0,
      maxPrice: 100,
      priceTicks: [],
      maxVolume: 1,
      maPath: "",
      closeLinePath: "",
      closeAreaPath: "",
    };
  }

  let rawMin = Infinity;
  let rawMax = -Infinity;
  let maxVolume = 1;
  for (const p of points) {
    if (p.low < rawMin) rawMin = p.low;
    if (p.high > rawMax) rawMax = p.high;
    if (p.volume > maxVolume) maxVolume = p.volume;
  }

  const span = Math.max(0.0001, rawMax - rawMin);
  const minPrice = rawMin - span * 0.08;
  const maxPrice = rawMax + span * 0.08;
  const priceSpan = Math.max(0.0001, maxPrice - minPrice);

  const usableY = 100 - PAD_TOP_PCT - PAD_BOT_PCT;
  const priceToYPct = (v: number) => PAD_TOP_PCT + ((maxPrice - v) / priceSpan) * usableY;

  const n = points.length;
  const slotW = 100 / n;
  const bodyWidthPct = Math.max(1.2, Math.min(4.2, slotW * 0.58));

  const candles: PositionedCandle[] = points.map((p, i) => {
    const bullish = p.close >= p.open;
    const xCenterPct = (i + 0.5) * slotW;
    const wickTopPct = priceToYPct(p.high);
    const wickBottomPct = priceToYPct(p.low);
    const topBodyPrice = Math.max(p.open, p.close);
    const botBodyPrice = Math.min(p.open, p.close);
    const bodyTopPct = priceToYPct(topBodyPrice);
    const bodyBotPct = priceToYPct(botBodyPrice);
    const bodyHeightPct = Math.max(0.9, bodyBotPct - bodyTopPct);
    const closeYPct = priceToYPct(p.close);
    const volHeightPct = Math.max(6, (p.volume / maxVolume) * 100);

    return {
      ...p,
      index: i,
      bullish,
      xCenterPct,
      bodyWidthPct,
      wickTopPct,
      wickBottomPct,
      bodyTopPct,
      bodyHeightPct,
      closeYPct,
      volHeightPct,
    };
  });

  // 5-period moving average path + close-line path
  const maPts: string[] = [];
  const linePts: string[] = [];
  const windowSize = 5;

  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - windowSize + 1);
    let sum = 0;
    for (let j = start; j <= i; j++) sum += points[j].close;
    const avg = sum / (i - start + 1);
    const sx = (candles[i].xCenterPct / 100) * SVG_W;
    const syMa = (priceToYPct(avg) / 100) * SVG_H;
    const syClose = (candles[i].closeYPct / 100) * SVG_H;
    maPts.push(`${i === 0 ? "M" : "L"}${sx.toFixed(1)},${syMa.toFixed(1)}`);
    linePts.push(`${i === 0 ? "M" : "L"}${sx.toFixed(1)},${syClose.toFixed(1)}`);
  }

  const closeLinePath = linePts.join(" ");
  const firstX = ((candles[0].xCenterPct / 100) * SVG_W).toFixed(1);
  const lastX = ((candles[n - 1].xCenterPct / 100) * SVG_W).toFixed(1);
  const closeAreaPath = `${closeLinePath} L${lastX},${SVG_H} L${firstX},${SVG_H} Z`;

  const tickCount = 4;
  const priceTicks = Array.from({ length: tickCount }, (_, i) => {
    const val = maxPrice - (priceSpan * i) / (tickCount - 1);
    return { value: val, yPct: priceToYPct(val) };
  });

  return {
    candles,
    minPrice,
    maxPrice,
    priceTicks,
    maxVolume,
    maPath: maPts.join(" "),
    closeLinePath,
    closeAreaPath,
  };
}

export interface UseCandlestickCrosshairOptions {
  candles: readonly PositionedCandle[];
  activeIndex: number | null;
  onActiveChange: (index: number | null) => void;
}

/**
 * Zero-lag spring crosshair driving vertical & horizontal hairlines directly via GPU transforms.
 */
export function useCandlestickCrosshair({
  candles,
  activeIndex,
  onActiveChange,
}: UseCandlestickCrosshairOptions) {
  const reduced = useInteractionReducedMotion();
  const stageRef = React.useRef<HTMLDivElement>(null);
  const vLineRef = React.useRef<HTMLDivElement>(null);
  const hLineRef = React.useRef<HTMLDivElement>(null);

  const xSpringRef = React.useRef<Spring | null>(null);
  const ySpringRef = React.useRef<Spring | null>(null);
  const onChangeRef = React.useRef(onActiveChange);
  const lastReportedRef = React.useRef<number | null>(activeIndex);
  const pointerActiveRef = React.useRef(false);

  React.useLayoutEffect(() => {
    onChangeRef.current = onActiveChange;
  });

  const paintX = React.useCallback((xPct: number) => {
    const el = vLineRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${Math.max(0, Math.min(100, xPct)).toFixed(3)}%, 0, 0)`;
  }, []);

  const paintY = React.useCallback((yPct: number) => {
    const el = hLineRef.current;
    if (!el) return;
    el.style.transform = `translate3d(0, ${Math.max(0, Math.min(100, yPct)).toFixed(3)}%, 0)`;
  }, []);

  React.useEffect(() => {
    const last = candles[candles.length - 1];
    const initX = last?.xCenterPct ?? 50;
    const initY = last?.closeYPct ?? 50;

    const xs = createSpring(initX, { stiffness: 420, damping: 34 }, () => paintX(xs.get()), 0.02);
    const ys = createSpring(initY, { stiffness: 420, damping: 34 }, () => paintY(ys.get()), 0.02);
    xSpringRef.current = xs;
    ySpringRef.current = ys;
    paintX(initX);
    paintY(initY);

    return () => {
      xs.stop();
      ys.stop();
      xSpringRef.current = null;
      ySpringRef.current = null;
    };
  }, [candles, paintX, paintY]);

  const aimAtIndex = React.useCallback(
    (idx: number) => {
      const c = candles[idx];
      if (!c) return;
      const xs = xSpringRef.current;
      const ys = ySpringRef.current;
      if (reduced) {
        xs?.jump(c.xCenterPct);
        ys?.jump(c.closeYPct);
      } else {
        xs?.set(c.xCenterPct);
        ys?.set(c.closeYPct);
      }
    },
    [candles, reduced],
  );

  React.useEffect(() => {
    lastReportedRef.current = activeIndex;
    if (activeIndex !== null) aimAtIndex(activeIndex);
  }, [activeIndex, aimAtIndex]);

  const indexFromClientX = React.useCallback(
    (clientX: number): number => {
      const stage = stageRef.current;
      if (!stage || candles.length === 0) return 0;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0) return 0;
      const ratio = Math.max(0, Math.min(0.9999, (clientX - rect.left) / rect.width));
      return Math.max(0, Math.min(candles.length - 1, Math.floor(ratio * candles.length)));
    },
    [candles.length],
  );

  const selectIndex = React.useCallback(
    (idx: number | null) => {
      if (idx !== lastReportedRef.current) {
        lastReportedRef.current = idx;
        onChangeRef.current(idx);
      }
      if (idx !== null) aimAtIndex(idx);
    },
    [aimAtIndex],
  );

  const onPointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse" && !pointerActiveRef.current) return;
      selectIndex(indexFromClientX(e.clientX));
    },
    [indexFromClientX, selectIndex],
  );

  const onPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      pointerActiveRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      selectIndex(indexFromClientX(e.clientX));
    },
    [indexFromClientX, selectIndex],
  );

  const onPointerUp = React.useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    pointerActiveRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const onPointerLeave = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse" && !pointerActiveRef.current) {
        selectIndex(null);
      }
    },
    [selectIndex],
  );

  const onKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (candles.length === 0) return;
      const cur = lastReportedRef.current ?? candles.length - 1;
      let next: number | null = null;
      if (e.key === "ArrowLeft") next = Math.max(0, cur - 1);
      else if (e.key === "ArrowRight") next = Math.min(candles.length - 1, cur + 1);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = candles.length - 1;
      else if (e.key === "Escape") {
        e.preventDefault();
        selectIndex(null);
        return;
      }
      if (next === null) return;
      e.preventDefault();
      selectIndex(next);
    },
    [candles.length, selectIndex],
  );

  return {
    stageRef,
    vLineRef,
    hLineRef,
    surfaceProps: {
      onPointerMove,
      onPointerDown,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onPointerLeave,
      onKeyDown,
    },
  };
}
