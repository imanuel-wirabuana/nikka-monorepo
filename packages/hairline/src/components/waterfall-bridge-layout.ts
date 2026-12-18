// Hairline UI · waterfall-bridge · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

export interface WaterfallStep {
  id: string;
  label: string;
  /** Positive for gain, negative for loss. */
  delta: number;
  /** Optional concise note (e.g. "18 new workspaces"). */
  detail?: string;
}

export type WaterfallViewMode = "bridge" | "net";

export interface PositionedBar {
  id: string;
  kind: "start" | "gain" | "loss" | "end";
  label: string;
  value: number;
  detail?: string;
  /** Percentage coordinates inside the plot box (0..100). */
  leftPct: number;
  widthPct: number;
  bottomPct: number;
  heightPct: number;
  /** Horizontal running-total connector top% from bottom (bridge mode only). */
  connectorBottomPct?: number;
  visible: boolean;
}

export interface WaterfallLayout {
  bars: PositionedBar[];
  startValue: number;
  endValue: number;
  totalGains: number;
  totalLosses: number;
  netDelta: number;
  overlap: number;
  /** Percentage height of the cancelling overlap band in `net` mode (0..100). */
  overlapHeightPct: number;
  /** Percentage height of net remainder bar in `net` mode (0..100). */
  netBarBottomPct: number;
  netBarHeightPct: number;
}

export function computeWaterfallLayout(
  startLabel: string,
  startValue: number,
  steps: readonly WaterfallStep[],
  endLabel: string,
  mode: WaterfallViewMode,
): WaterfallLayout {
  let running = startValue;
  let minRun = startValue;
  let maxRun = startValue;
  let totalGains = 0;
  let totalLosses = 0;

  const runningTrail: { step: WaterfallStep; from: number; to: number }[] = [];
  for (const step of steps) {
    const from = running;
    const to = running + step.delta;
    runningTrail.push({ step, from, to });
    running = to;
    if (to < minRun) minRun = to;
    if (to > maxRun) maxRun = to;
    if (step.delta >= 0) totalGains += step.delta;
    else totalLosses += Math.abs(step.delta);
  }

  const endValue = running;
  const netDelta = endValue - startValue;
  const overlap = Math.min(totalGains, totalLosses);

  // Bridge scale: zoomed baseline so deltas read tall and clear while Start/End stay grounded
  const bridgeSpan = Math.max(1, maxRun - minRun);
  const bridgeFloor = Math.max(0, minRun - bridgeSpan * 0.45);
  const bridgeCeil = maxRun + bridgeSpan * 0.14;
  const bridgeRange = Math.max(1, bridgeCeil - bridgeFloor);

  // Net scale: 0 up to max(totalGains, totalLosses) with headroom
  const netCeil = Math.max(1, Math.max(totalGains, totalLosses) * 1.15);

  const slotCount = steps.length + 2;
  const slotWidth = 100 / slotCount;
  const barWidth = slotWidth * 0.56;
  const barPad = (slotWidth - barWidth) / 2;

  const bars: PositionedBar[] = [];

  if (mode === "bridge") {
    const startH = Math.max(4, ((startValue - bridgeFloor) / bridgeRange) * 100);
    bars.push({
      id: "__start__",
      kind: "start",
      label: startLabel,
      value: startValue,
      leftPct: barPad,
      widthPct: barWidth,
      bottomPct: 0,
      heightPct: startH,
      connectorBottomPct: startH,
      visible: true,
    });

    runningTrail.forEach(({ step, from, to }, idx) => {
      const lo = Math.min(from, to);
      const hi = Math.max(from, to);
      const bottomPct = ((lo - bridgeFloor) / bridgeRange) * 100;
      const heightPct = Math.max(3, ((hi - lo) / bridgeRange) * 100);
      const endY = ((to - bridgeFloor) / bridgeRange) * 100;
      bars.push({
        id: step.id,
        kind: step.delta >= 0 ? "gain" : "loss",
        label: step.label,
        value: step.delta,
        detail: step.detail,
        leftPct: (idx + 1) * slotWidth + barPad,
        widthPct: barWidth,
        bottomPct,
        heightPct,
        connectorBottomPct: endY,
        visible: true,
      });
    });

    const endH = Math.max(4, ((endValue - bridgeFloor) / bridgeRange) * 100);
    bars.push({
      id: "__end__",
      kind: "end",
      label: endLabel,
      value: endValue,
      leftPct: (slotCount - 1) * slotWidth + barPad,
      widthPct: barWidth,
      bottomPct: 0,
      heightPct: endH,
      visible: true,
    });
  } else {
    // Net mode: Start & End fold calmly at edges while Gains stack left (col 1) and Losses stack middle (col 2)
    bars.push({
      id: "__start__",
      kind: "start",
      label: startLabel,
      value: startValue,
      leftPct: 0,
      widthPct: 6,
      bottomPct: 0,
      heightPct: 0,
      visible: false,
    });

    let gainCursor = 0;
    let lossCursor = 0;

    for (const { step } of runningTrail) {
      if (step.delta >= 0) {
        const bottomPct = (gainCursor / netCeil) * 100;
        const heightPct = Math.max(3, (step.delta / netCeil) * 100);
        gainCursor += step.delta;
        bars.push({
          id: step.id,
          kind: "gain",
          label: step.label,
          value: step.delta,
          detail: step.detail,
          leftPct: 12,
          widthPct: 22,
          bottomPct,
          heightPct,
          visible: true,
        });
      } else {
        const mag = Math.abs(step.delta);
        const bottomPct = (lossCursor / netCeil) * 100;
        const heightPct = Math.max(3, (mag / netCeil) * 100);
        lossCursor += mag;
        bars.push({
          id: step.id,
          kind: "loss",
          label: step.label,
          value: step.delta,
          detail: step.detail,
          leftPct: 40,
          widthPct: 22,
          bottomPct,
          heightPct,
          visible: true,
        });
      }
    }

    bars.push({
      id: "__end__",
      kind: "end",
      label: endLabel,
      value: endValue,
      leftPct: 94,
      widthPct: 6,
      bottomPct: 0,
      heightPct: 0,
      visible: false,
    });
  }

  const overlapHeightPct = (overlap / netCeil) * 100;
  const netBarBottomPct = overlapHeightPct;
  const netBarHeightPct = Math.max(3, (Math.abs(netDelta) / netCeil) * 100);

  return {
    bars,
    startValue,
    endValue,
    totalGains,
    totalLosses,
    netDelta,
    overlap,
    overlapHeightPct,
    netBarBottomPct,
    netBarHeightPct,
  };
}
