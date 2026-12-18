// Hairline UI · trace-strip · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";

/* ─────────────────────────────────────────────────────────
 * TRACE STRIP: a latency bar that opens into a parallel waterfall
 *
 *   arrive    the strip reveals from the left and the duration rolls up
 *   open      press the strip (or Waterfall) and every span peels straight
 *             out of its lane into a row of its own, keeping its exact
 *             horizontal start time and millisecond width
 *   serial    switch to Total work and parallel spans glide end-to-end
 *             onto a single serial clock, dropping a vertical wall-clock
 *             hairline so you see the exact milliseconds saved by concurrency
 *   scrub     move across the trace: a 1px hairline playhead tracks the
 *             millisecond under the pointer and lights every span running
 *             at that instant, with zero re-renders per move
 *
 * Two even-paced pacers (expand + mode) drive every span by transform and
 * crisp mask-aligned width, so interrupting either move mid-way turns it
 * round from wherever it is.
 * ───────────────────────────────────────────────────────── */

export interface TraceSpan {
  id: string;
  label: string;
  /** Offset from the start of the trace, in the chosen unit (default ms). */
  start: number;
  /** Span duration, in the chosen unit (default ms). */
  duration: number;
  /** Short note shown on inspect, e.g. "pgvector · 12 chunks" or "cache hit". */
  detail?: string;
  /** Any CSS colour. Defaults to --chart-1…5 in turn (or red for status="error"). */
  color?: string;
  /** Marks a failed span in red. */
  status?: "ok" | "error";
}

export type TraceStripMode = "wall" | "serial";

export interface TraceStripProps extends React.HTMLAttributes<HTMLDivElement> {
  spans: TraceSpan[];
  title?: string;
  /** Line under the headline when nothing is pointed at. */
  caption?: string;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** "wall" lays spans at real start offsets; "serial" lays them end-to-end to show total work. */
  mode?: TraceStripMode;
  defaultMode?: TraceStripMode;
  onModeChange?: (mode: TraceStripMode) => void;
  /** Unit suffix shown after figures, default "ms". */
  unit?: string;
  locales?: string | string[];
}

const EASE = "cubic-bezier(0.16,1,0.3,1)";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40";
/** House mark: 2px upright hairlines, one every 4px. */
const TICKS = "repeating-linear-gradient(to right, #000 0 2px, transparent 2px 4px)";
const STRIP_GAP = 2; // vertical gap between concurrent sub-lanes in the closed strip
const STRIP_SERIAL_H = 14; // height of the single serial bar when closed
const ROW = 44; // vertical pitch of each expanded waterfall row
const LABEL = 18; // label line height above each row's bar
const ROW_BAR = 12; // bar height in expanded waterfall rows
const AXIS_H = 22; // time-tick footer below the bars
const STAGGER = 0.38; // share of the open/close move taken by staggering spans
const ERROR_COLOR = "var(--destructive, #e11d48)";

const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(reducedQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useReducedMotion = () =>
  React.useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);

// Formatting waits for hydration so server and browser render the same initial text.
const subscribeNothing = () => () => {};
const useHydrated = () => React.useSyncExternalStore(subscribeNothing, () => true, () => false);

/** Even-paced progress (0 ↔ 1) that reverses smoothly from wherever it is when interrupted. */
function createPacer(initial: number, duration: number, onFrame: () => void) {
  let value = initial;
  let target = initial;
  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    const dt = last ? (now - last) / duration : 0;
    last = now;
    value = target > value ? Math.min(target, value + dt) : Math.max(target, value - dt);
    onFrame();
    if (value !== target) frame = requestAnimationFrame(tick);
    else frame = last = 0;
  };
  return {
    get: () => value,
    set(next: number) {
      target = next;
      if (!frame && value !== target) frame = requestAnimationFrame(tick);
    },
    jump(next: number) {
      value = target = next;
      if (frame) cancelAnimationFrame(frame);
      frame = last = 0;
      onFrame();
    },
    stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = last = 0;
    },
  };
}
type Pacer = ReturnType<typeof createPacer>;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;

interface PreparedSpan extends TraceSpan {
  resolvedColor: string;
  lane: number;
  serialStart: number;
}

function prepareSpans(spans: TraceSpan[]) {
  const clean = spans.map((s, i) => ({
    ...s,
    start: Math.max(0, s.start),
    duration: Math.max(0, s.duration),
    resolvedColor: s.color ?? (s.status === "error" ? ERROR_COLOR : `var(--chart-${(i % 5) + 1}, var(--primary))`),
  }));

  // Greedy interval packing: non-overlapping spans share a horizontal lane in the collapsed strip.
  const laneEnds: number[] = [];
  const laneOf = new Array<number>(clean.length).fill(0);
  const byStart = clean.map((_, i) => i).sort((a, b) => clean[a].start - clean[b].start || clean[b].duration - clean[a].duration);
  for (const i of byStart) {
    const start = clean[i].start;
    let lane = laneEnds.findIndex((end) => end <= start + 0.001);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(0);
    }
    laneOf[i] = lane;
    laneEnds[lane] = start + clean[i].duration;
  }

  let cum = 0;
  const prepared: PreparedSpan[] = clean.map((s, i) => {
    const serialStart = cum;
    cum += s.duration;
    return { ...s, lane: laneOf[i], serialStart };
  });

  const laneCount = Math.max(1, laneEnds.length);
  const laneH = laneCount === 1 ? 14 : laneCount === 2 ? 9 : Math.max(5, Math.floor((24 - (laneCount - 1) * STRIP_GAP) / laneCount));
  const stripWallH = laneCount * laneH + (laneCount - 1) * STRIP_GAP;
  const wallTotal = prepared.reduce((m, s) => Math.max(m, s.start + s.duration), 0) || 1;
  const serialTotal = Math.max(wallTotal, cum);
  const saved = Math.max(0, serialTotal - wallTotal);
  const speedup = wallTotal > 0 ? serialTotal / wallTotal : 1;

  return { prepared, laneCount, laneH, stripWallH, wallTotal, serialTotal, saved, speedup };
}

export function TraceStrip({
  spans,
  title = "Trace",
  caption,
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  mode: modeProp,
  defaultMode = "wall",
  onModeChange,
  unit = "ms",
  locales,
  className = "",
  ...props
}: TraceStripProps) {
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const locale = locales ?? (hydrated ? undefined : "en-US");
  const id = React.useId();

  const [ownOpen, setOwnOpen] = React.useState(defaultExpanded);
  const open = expanded ?? ownOpen;
  const [ownMode, setOwnMode] = React.useState<TraceStripMode>(defaultMode);
  const rawMode = modeProp ?? ownMode;

  const data = React.useMemo(() => prepareSpans(spans), [spans]);
  const hasParallel = data.saved > 0.5;
  const mode: TraceStripMode = hasParallel ? rawMode : "wall";
  const n = data.prepared.length;

  const [visible, setVisible] = React.useState(false);
  const [focusedId, setFocusedId] = React.useState<string | null>(null);
  const [width, setWidth] = React.useState(0);
  const [legendH, setLegendH] = React.useState(20);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const legendRef = React.useRef<HTMLDivElement>(null);
  const axisRef = React.useRef<HTMLDivElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);
  const wallMarkerRef = React.useRef<HTMLDivElement>(null);
  const savedBandRef = React.useRef<HTMLDivElement>(null);
  const needleRef = React.useRef<HTMLDivElement>(null);
  const needlePillRef = React.useRef<HTMLSpanElement>(null);
  const segRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const rowRefs = React.useRef<(HTMLLIElement | null)[]>([]);
  const trackRefs = React.useRef<(HTMLDivElement | null)[]>([]);

  const openPacer = React.useRef<Pacer | null>(null);
  const modePacer = React.useRef<Pacer | null>(null);
  const rectsRef = React.useRef<{ x: number; w: number }[]>([]);
  const scrubXRef = React.useRef<number | null>(null);
  const focusedIdRef = React.useRef<string | null>(null);
  const live = React.useRef<{ width: number; legendH: number; data: ReturnType<typeof prepareSpans>; locale: string | string[] | undefined; unit: string }>({
    width: 0,
    legendH: 20,
    data,
    locale: "en-US",
    unit: "ms",
  });

  const applyHighlight = React.useCallback(() => {
    const L = live.current;
    const scrubX = scrubXRef.current;
    const focus = focusedIdRef.current;
    const rects = rectsRef.current;
    const p = openPacer.current?.get() ?? 0;

    let hitCount = 0;
    for (let i = 0; i < L.data.prepared.length; i++) {
      const seg = segRefs.current[i];
      const row = rowRefs.current[i];
      if (!seg) continue;
      let lit = true;
      if (focus) {
        lit = L.data.prepared[i].id === focus;
      } else if (scrubX !== null && rects[i]) {
        lit = scrubX >= rects[i].x - 1 && scrubX <= rects[i].x + rects[i].w + 1;
        if (lit) hitCount++;
      }
      seg.style.opacity = lit ? "1" : "0.24";
      if (row && p > 0.5) {
        row.style.color = lit ? "" : "var(--muted-foreground)";
      }
    }

    const needle = needleRef.current;
    const pill = needlePillRef.current;
    if (needle && pill && L.width > 0) {
      if (scrubX !== null && !focus) {
        const m = ease(modePacer.current?.get() ?? 0);
        const totalAtFrame = L.data.wallTotal + (L.data.serialTotal - L.data.wallTotal) * m;
        const ms = Math.round((scrubX / L.width) * totalAtFrame);
        const formatted = new Intl.NumberFormat(L.locale, { maximumFractionDigits: 0 }).format(ms);
        pill.textContent = hitCount > 1 ? `${formatted} ${L.unit} · ${hitCount} active` : `${formatted} ${L.unit}`;
        needle.style.opacity = "1";
        needle.style.transform = `translate3d(${scrubX}px,0,0)`;
        // Flip the readout tag away from the left/right edges so it never clips.
        const align = scrubX < 74 ? "translateX(4px)" : scrubX > L.width - 110 ? "translateX(calc(-100% - 4px))" : "translateX(-50%)";
        pill.style.transform = align;
        // Soften the wall marker tag if the scrub pill passes over it.
        const wallX = (L.data.wallTotal / L.data.serialTotal) * L.width;
        const markerTag = wallMarkerRef.current?.firstElementChild as HTMLElement | null;
        if (markerTag) markerTag.style.opacity = Math.abs(scrubX - wallX) < 92 ? "0" : "1";
      } else {
        needle.style.opacity = "0";
        const markerTag = wallMarkerRef.current?.firstElementChild as HTMLElement | null;
        if (markerTag) markerTag.style.opacity = "1";
      }
    }
  }, []);

  // One frame: position every span between collapsed lanes, waterfall rows, wall clock and serial total work.
  const paint = React.useCallback(() => {
    const op = openPacer.current;
    const mp = modePacer.current;
    const L = live.current;
    if (!op || !mp || !L.width) return;

    const p = op.get();
    const em = ease(mp.get());
    const { prepared, laneH, stripWallH, wallTotal, serialTotal } = L.data;
    const count = prepared.length;
    const W = L.width;
    const rects = rectsRef.current;
    rects.length = count;

    const stripH = stripWallH + (STRIP_SERIAL_H - stripWallH) * em;

    for (let i = 0; i < count; i++) {
      const sp = prepared[i];
      const delay = count > 1 ? (i / (count - 1)) * STAGGER : 0;
      const t = clamp01((p * (1 + STAGGER) - delay) / 1);
      const ty = ease(t);

      // Wall-clock geometry vs end-to-end serial geometry (exact millisecond scale on both axes).
      const xWall = (sp.start / wallTotal) * W;
      const wWall = Math.max(4, (sp.duration / wallTotal) * W - (count > 1 ? 1.5 : 0));
      const xSerial = (sp.serialStart / serialTotal) * W;
      const wSerial = Math.max(4, (sp.duration / serialTotal) * W - (count > 1 ? 1.5 : 0));

      const x = xWall + (xSerial - xWall) * em;
      const w = wWall + (wSerial - wWall) * em;
      rects[i] = { x, w };

      const yClosedWall = sp.lane * (laneH + STRIP_GAP);
      const yClosed = yClosedWall * (1 - em);
      const hClosed = laneH + (STRIP_SERIAL_H - laneH) * em;

      const yOpen = i * ROW + LABEL;
      const y = yClosed + (yOpen - yClosed) * ty;
      const h = hClosed + (ROW_BAR - hClosed) * ty;

      const seg = segRefs.current[i];
      if (seg) {
        seg.style.width = `${w}px`;
        seg.style.height = `${h}px`;
        seg.style.transform = `translate3d(${x}px,${y}px,0)`;
      }

      const arrived = out(clamp01((t - 0.55) / 0.45));
      const row = rowRefs.current[i];
      if (row) {
        row.style.opacity = String(arrived);
        row.style.transform = `translate3d(0,${(1 - arrived) * 4}px,0)`;
      }
      const track = trackRefs.current[i];
      if (track) track.style.opacity = String(arrived);
    }

    const openBarsH = Math.max(1, count) * ROW - (ROW - LABEL - ROW_BAR);
    const barsH = stripH + (openBarsH - stripH) * ease(clamp01(p * 1.08));

    const axis = axisRef.current;
    if (axis) {
      axis.style.transform = `translate3d(0,${barsH + 8}px,0)`;
    }

    const grid = gridRef.current;
    if (grid) {
      grid.style.height = `${barsH}px`;
      grid.style.opacity = String(0.35 + 0.65 * clamp01(p * 1.4));
    }

    // Vertical wall-clock marker and parallel-savings highlight band appear in Serial mode.
    const wallX = (wallTotal / serialTotal) * W;
    const marker = wallMarkerRef.current;
    if (marker) {
      marker.style.height = `${barsH + 4}px`;
      marker.style.transform = `translate3d(${wallX}px,0,0)`;
      marker.style.opacity = String(em);
    }
    const savedBand = savedBandRef.current;
    if (savedBand) {
      savedBand.style.left = `${wallX}px`;
      savedBand.style.width = `${Math.max(0, W - wallX)}px`;
      savedBand.style.height = `${barsH}px`;
      savedBand.style.opacity = String(em);
    }

    const needle = needleRef.current;
    if (needle) {
      needle.style.height = `${barsH + 4}px`;
    }

    const legend = legendRef.current;
    if (legend) {
      const gone = clamp01(p * 3);
      legend.style.opacity = String(1 - gone);
      legend.style.transform = `translate3d(0,${stripH + AXIS_H + 14 - gone * 4}px,0)`;
    }

    const stage = stageRef.current;
    if (stage) {
      const closedH = stripH + AXIS_H + 14 + L.legendH;
      const openH = openBarsH + AXIS_H + 8;
      stage.style.height = `${closedH + (openH - closedH) * ease(clamp01(p * 1.08))}px`;
    }

    applyHighlight();
  }, [applyHighlight]);

  const startOpen = React.useRef(open);
  const startMode = React.useRef(mode);
  React.useLayoutEffect(() => {
    const op = createPacer(startOpen.current ? 1 : 0, 1000, paint);
    const mp = createPacer(startMode.current === "serial" ? 1 : 0, 560, paint);
    openPacer.current = op;
    modePacer.current = mp;
    return () => {
      op.stop();
      mp.stop();
      openPacer.current = null;
      modePacer.current = null;
    };
  }, [paint]);

  React.useLayoutEffect(() => {
    live.current = { width, legendH, data, locale: locale ?? "en-US", unit };
    paint();
  }, [width, legendH, data, locale, unit, paint]);

  React.useEffect(() => {
    const op = openPacer.current;
    if (!op) return;
    if (reduced) op.jump(open ? 1 : 0);
    else op.set(open ? 1 : 0);
  }, [open, reduced]);

  React.useEffect(() => {
    const mp = modePacer.current;
    if (!mp) return;
    if (reduced) mp.jump(mode === "serial" ? 1 : 0);
    else mp.set(mode === "serial" ? 1 : 0);
  }, [mode, reduced]);

  React.useEffect(() => {
    focusedIdRef.current = focusedId;
    applyHighlight();
  }, [focusedId, applyHighlight]);

  React.useLayoutEffect(() => {
    const stage = stageRef.current;
    const legend = legendRef.current;
    if (!stage || !legend) return;
    const measure = () => {
      setWidth((w) => (w === stage.offsetWidth ? w : stage.offsetWidth));
      setLegendH((h) => (h === legend.offsetHeight ? h : legend.offsetHeight));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(legend);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toggleOpen = () => {
    const next = !open;
    if (expanded === undefined) setOwnOpen(next);
    onExpandedChange?.(next);
  };

  const chooseMode = (next: TraceStripMode) => {
    if (next === mode) return;
    if (modeProp === undefined) setOwnMode(next);
    onModeChange?.(next);
  };

  const fmtInt = (v: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(v));
  const fmtSpeed = (v: number) => `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v)}×`;
  const fmtShare = (dur: number, denom = data.wallTotal) =>
    new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: dur / denom < 0.1 ? 1 : 0 }).format(dur / denom);

  const focusedSpan = focusedId ? data.prepared.find((s) => s.id === focusedId) ?? null : null;
  const headlineValue = visible ? (focusedSpan ? focusedSpan.duration : mode === "serial" ? data.serialTotal : data.wallTotal) : 0;
  const axisMax = mode === "serial" ? data.serialTotal : data.wallTotal;
  const axisTicks = [0, 0.25, 0.5, 0.75, 1];

  const defaultCaption =
    mode === "serial" && hasParallel
      ? `Total work · ${fmtInt(data.saved)} ${unit} saved in parallel`
      : (caption ?? (hasParallel ? `${n} spans · ${fmtSpeed(data.speedup)} parallel` : `${n} spans`));

  const focusedCaption = focusedSpan
    ? `${focusedSpan.label} · ${fmtInt(focusedSpan.start)}–${fmtInt(focusedSpan.start + focusedSpan.duration)} ${unit}${focusedSpan.detail ? ` · ${focusedSpan.detail}` : focusedSpan.status === "error" ? " · Failed" : ""}`
    : defaultCaption;

  const onStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" && !e.buttons) return;
    const stage = stageRef.current;
    if (!stage || !width) return;
    const r = stage.getBoundingClientRect();
    scrubXRef.current = clamp(e.clientX - r.left, 0, width);
    applyHighlight();
  };

  const onStageLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    scrubXRef.current = null;
    setFocusedId(null);
    applyHighlight();
  };

  const point = (spanId: string | null) => (e: React.PointerEvent) => {
    if (e.pointerType === "touch" && e.type === "pointerleave") return;
    setFocusedId(spanId);
  };

  return (
    <div ref={rootRef} className={`w-full rounded-[22px] bg-background shadow-[0_0_0_1px_var(--border)] ${className}`} {...props}>
      {/* Natural width for centred flex columns without forcing overflow on narrow screens. */}
      <div aria-hidden="true" data-natural-width className="grid h-0" style={{ gridTemplateColumns: "minmax(0, 540px)" }} />
      <div className="@container w-full">
        <div className="p-4 @md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] text-muted-foreground @md:text-[13px]">{title}</p>
            <div className="flex items-center gap-1.5">
              {hasParallel && (
                <div
                  role="radiogroup"
                  aria-label="Timeline mode"
                  className="inline-flex h-7 items-center rounded-full p-0.5 shadow-[inset_0_0_0_1px_var(--border)]"
                >
                  {(
                    [
                      { key: "wall", label: "Wall clock" },
                      { key: "serial", label: "Total work" },
                    ] as const
                  ).map((opt) => {
                    const selected = mode === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => chooseMode(opt.key)}
                        className={`h-6 cursor-pointer whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-colors duration-150 @sm:px-2.5 @sm:text-[11.5px] @md:text-[12px] ${FOCUS} ${
                          selected ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`${id}-waterfall`}
                onClick={toggleOpen}
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full pl-2.5 pr-2 text-[11.5px] font-medium text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)] transition-[color,scale] duration-200 hover:text-foreground active:scale-[0.97] @sm:pl-3 @md:text-[12.5px] ${FOCUS}`}
                style={{ transitionTimingFunction: EASE }}
              >
                <TextMorph>{open ? "Collapse" : "Waterfall"}</TextMorph>
                <svg
                  viewBox="0 0 12 12"
                  aria-hidden="true"
                  className="size-3"
                  style={{ transform: open ? "rotate(180deg)" : "none", transition: reduced ? "none" : `transform 420ms ${EASE}` }}
                >
                  <path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <p className="text-[22px] font-medium leading-tight tracking-[-0.03em] text-foreground tabular-nums @md:text-[26px]">
              <NumberRoll value={Math.round(headlineValue)} suffix={` ${unit}`} locales={locale} duration={focusedSpan ? 520 : 820} />
            </p>
            {hasParallel && !focusedSpan && mode === "serial" && (
              <span className="text-[12px] font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                −{fmtInt(data.saved)} {unit} parallel
              </span>
            )}
          </div>
          <p
            className={`mt-0.5 truncate whitespace-nowrap text-[11.5px] @md:text-[12.5px] ${
              focusedSpan?.status === "error" ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
            }`}
          >
            <TextMorph>{focusedCaption}</TextMorph>
          </p>

          <div
            ref={stageRef}
            className="relative mt-7 select-none @md:mt-8"
            style={{ height: data.stripWallH + AXIS_H + 14 + legendH }}
            onPointerMove={onStageMove}
            onPointerLeave={onStageLeave}
          >
            {/* Subtle vertical hairline time-grid rules (25%, 50%, 75%). */}
            <div ref={gridRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0" style={{ height: data.stripWallH }}>
              {[0.25, 0.5, 0.75].map((f) => (
                <span key={f} className="absolute inset-y-0 w-px bg-border/60" style={{ left: `${f * 100}%` }} />
              ))}
            </div>

            {/* Parallel savings region in Serial mode (right of the wall-clock hairline). */}
            {hasParallel && (
              <>
                <div
                  ref={savedBandRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 bg-foreground/[0.025] dark:bg-foreground/[0.03]"
                  style={{ opacity: 0 }}
                />
                <div
                  ref={wallMarkerRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 z-[3] w-px border-l border-dashed border-emerald-600/70 dark:border-emerald-400/70"
                  style={{ opacity: 0 }}
                >
                  <span className="absolute -top-6 -translate-x-1/2 whitespace-nowrap rounded-full bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-emerald-600 shadow-[0_0_0_1px_var(--border)] transition-opacity duration-150 dark:text-emerald-400">
                    Wall {fmtInt(data.wallTotal)} {unit}
                  </span>
                </div>
              </>
            )}

            {/* Row tracks: 100% faint hairline tracks under each expanded waterfall row. */}
            {data.prepared.map((sp, i) => (
              <div
                key={`${sp.id}-track`}
                ref={(el) => {
                  trackRefs.current[i] = el;
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bg-foreground/[0.08]"
                style={{ top: i * ROW + LABEL, height: ROW_BAR, opacity: 0, maskImage: TICKS, WebkitMaskImage: TICKS }}
              />
            ))}

            {/* The spans: packed sub-lanes when collapsed, waterfall rows when open, sliding end-to-end in Total work mode. */}
            <div
              aria-hidden="true"
              onClick={toggleOpen}
              className="absolute inset-x-0 top-0 z-[2] cursor-pointer"
              style={{
                height: data.stripWallH,
                clipPath: visible || reduced ? "inset(-200px -10px -2000px -10px)" : "inset(-200px 100% -2000px -10px)",
                transition: reduced ? "none" : `clip-path 880ms ${EASE}`,
              }}
            >
              {data.prepared.map((sp, i) => (
                <div
                  key={sp.id}
                  ref={(el) => {
                    segRefs.current[i] = el;
                  }}
                  onPointerDown={() => setFocusedId(sp.id)}
                  className="absolute left-0 top-0"
                  style={{
                    background: sp.resolvedColor,
                    maskImage: TICKS,
                    WebkitMaskImage: TICKS,
                    transition: reduced ? "none" : `opacity 180ms ${EASE}`,
                    willChange: "transform",
                  }}
                />
              ))}
            </div>

            {/* Live hairline scrub playhead (moves via transform ref, zero React state per pixel). */}
            <div
              ref={needleRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-[4] w-px bg-foreground/55 transition-opacity duration-150"
              style={{ opacity: 0 }}
            >
              <span
                ref={needlePillRef}
                className="absolute -top-6 left-0 whitespace-nowrap rounded-full bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-foreground shadow-[0_0_0_1px_var(--border)]"
              />
            </div>

            {/* Open: each span's label, offset/detail and duration over its landed bar. Hovering a label isolates that span; moving over the bars scrubs the timeline. */}
            <ul id={`${id}-waterfall`} aria-label={`${title} spans`} className="pointer-events-none absolute inset-x-0 top-0 z-[3]">
              {data.prepared.map((sp, i) => (
                <li
                  key={sp.id}
                  ref={(el) => {
                    rowRefs.current[i] = el;
                  }}
                  aria-hidden={!open}
                  className="absolute inset-x-0"
                  style={{ top: i * ROW, height: LABEL, opacity: 0, transition: reduced ? "none" : `color 180ms ${EASE}` }}
                >
                  <div
                    onPointerEnter={open ? point(sp.id) : undefined}
                    onPointerLeave={open ? point(null) : undefined}
                    className={`flex h-full items-baseline justify-between gap-2 text-[12px] @md:text-[13px] ${open ? "pointer-events-auto cursor-default" : ""}`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="size-1.5 shrink-0 rounded-[2px]" style={{ background: sp.resolvedColor }} />
                      <span
                        className={`truncate transition-colors duration-150 ${
                          sp.status === "error"
                            ? "text-red-600 dark:text-red-400"
                            : focusedId && focusedId !== sp.id
                              ? "text-muted-foreground"
                              : "text-foreground"
                        }`}
                      >
                        {sp.label}
                      </span>
                      {sp.detail && <span className="hidden truncate text-[11px] text-muted-foreground @sm:inline">· {sp.detail}</span>}
                    </span>
                    <span className="flex shrink-0 items-baseline gap-2 font-mono text-[11px] tabular-nums @md:text-[11.5px]">
                      <span className="text-muted-foreground">{mode === "serial" ? fmtShare(sp.duration, data.serialTotal) : `+${fmtInt(sp.start)}`}</span>
                      <span className="w-[4.5em] text-right font-medium text-foreground">
                        {fmtInt(sp.duration)} {unit}
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            {/* Time axis below the bars. */}
            <div
              ref={axisRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between border-t border-border/70 pt-1.5 font-mono text-[10.5px] tabular-nums text-muted-foreground"
              style={{ transform: `translate3d(0,${data.stripWallH + 8}px,0)` }}
            >
              {axisTicks.map((f, i) => (
                <span key={f} className={i === 1 || i === 3 ? "hidden @sm:inline" : ""}>
                  {fmtInt(axisMax * f)} {unit}
                </span>
              ))}
            </div>

            {/* Closed: compact span legend under the time axis. */}
            <div
              ref={legendRef}
              aria-hidden={open}
              className="absolute inset-x-0 top-0 flex flex-wrap gap-x-3.5 gap-y-1"
              style={{ transform: `translate3d(0,${data.stripWallH + AXIS_H + 14}px,0)`, pointerEvents: open ? "none" : undefined }}
            >
              {data.prepared.map((sp) => (
                <span
                  key={sp.id}
                  onPointerEnter={point(sp.id)}
                  onPointerLeave={point(null)}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[11.5px] text-muted-foreground transition-opacity duration-150 @md:text-[12.5px]"
                  style={{ opacity: focusedId && focusedId !== sp.id ? 0.4 : 1 }}
                >
                  <span className="size-2 rounded-[2px]" style={{ background: sp.resolvedColor }} />
                  <span className={sp.status === "error" ? "text-red-600 dark:text-red-400" : ""}>{sp.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-foreground">
                    {fmtInt(sp.duration)} {unit}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="sr-only">
            <table>
              <caption>
                {title}: {fmtInt(data.wallTotal)} {unit} wall clock, {fmtInt(data.serialTotal)} {unit} total work
              </caption>
              <tbody>
                {data.prepared.map((sp) => (
                  <tr key={sp.id}>
                    <th scope="row">{sp.label}</th>
                    <td>
                      {fmtInt(sp.start)}–{fmtInt(sp.start + sp.duration)} {unit}
                    </td>
                    <td>
                      {fmtInt(sp.duration)} {unit} ({fmtShare(sp.duration)})
                    </td>
                    <td>{sp.status === "error" ? "Error" : "OK"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TraceStrip;
