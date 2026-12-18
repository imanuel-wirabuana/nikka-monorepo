// Hairline UI · evidence-lens · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { StatusButton, type ActionStatus } from "./status-button";
import { TextMorph } from "./text-morph";
import {
  EASE_OUT,
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  createSpring,
  rubberBand,
  useInteractionActivity,
  useInteractionReducedMotion,
} from "./ui-interaction-motion";
import { playSound } from "./ui-sounds";
import {
  EvidenceOrbGL,
  computeSpanBounds,
  drawOverlayCanvas,
  measureDocumentWords,
  mixRgb,
  paintStaticDocumentMirror,
  readThemePalette,
  rgbCss,
  type AgentCursor,
  type GutterConflict,
  type LensPresence,
  type RectBox,
  type Rgb,
  type TransferPulse,
  type WordBox,
} from "./evidence-lens-gl";

/* ─────────────────────────────────────────────────────────
 * EVIDENCE LENS: AI source grounding & optical reading orb
 *
 *   rest        100% unobstructed editorial document (§1–§4)
 *               with underline highlights, minimap ticks and
 *               a quiet 24px crystal bead perched in the
 *               bottom-right corner bezel (0% idle CPU)
 *   scanning    orb lifts off its perch to a nimble 58px
 *               WebGL2 refractive sphere with minimal white
 *               blinking eyes while deliberate labelled
 *               cursors highlight clauses and send one clean
 *               hairline light-pulse into the orb per clause
 *   inspecting  camera rack-focus dims non-cited prose to
 *               28% ink while keeping the full cited phrase
 *               100% sharp with a clean 2px left-gutter bar
 *               (zero zooming pill, zero brackets over words)
 *   scrubbing   pull the perched bead off its corner bezel
 *               to magnify any line under live glass optics;
 *               releasing selects a hit span and glides home
 * ───────────────────────────────────────────────────────── */

export type { LensPresence };
export type EvidenceStatus = "idle" | "scanning" | "paused" | "done" | "error";
export type FindingStatus = "pending" | "verified" | "conflict" | "dismissed";
export type FindingTone = 0 | 1 | 2 | 3 | 4;

export interface EvidenceFinding {
  id: string;
  /** Exact text quoted from the document (resolved automatically when start/end are omitted). */
  quote: string;
  /** Optional explicit start character offset in `text`. */
  start?: number;
  /** Optional explicit end character offset in `text`. */
  end?: number;
  /** Short pill label shown in the findings dock (e.g. "Net-60 conflict", "30-day notice"). */
  label: string;
  /** Category or agent pass name (e.g. "Terms", "Risk", "Privacy"). */
  category?: string;
  /** Explicit palette slot 0..4 (maps to --chart-1..5). Derived from category if omitted. */
  tone?: FindingTone;
  /** Concise explanation shown in the inline hairline inspector strip. */
  note?: string;
  /** Optional model confidence in 0..1 (e.g. 0.96 -> 96%). */
  confidence?: number;
  /** Review / grounding status. */
  status?: FindingStatus;
  /** Optional id of another finding this span contradicts (links both via a left-gutter bracket). */
  conflictsWith?: string;
}

export interface EvidenceLensProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Source document text. Blank lines (`\n\n`) separate paragraphs. */
  text: string;
  /** Optional title shown in the slim hairline header. */
  title?: string;
  /** Controlled findings list. */
  findings?: EvidenceFinding[];
  /** Initial findings for uncontrolled usage. */
  defaultFindings?: EvidenceFinding[];
  /** Called whenever findings change (scan, verify, dismiss, or manual highlight). */
  onFindingsChange?: (findings: EvidenceFinding[]) => void;
  /** Controlled active finding id. */
  activeId?: string | null;
  /** Initial active finding id. */
  defaultActiveId?: string | null;
  /** Called when the active finding changes. */
  onActiveIdChange?: (id: string | null) => void;
  /** Controlled scan lifecycle status. */
  status?: EvidenceStatus;
  /** Initial status for uncontrolled usage. */
  defaultStatus?: EvidenceStatus;
  /** Called when status changes. */
  onStatusChange?: (status: EvidenceStatus) => void;
  /** Async extractor: returns Promise<EvidenceFinding[]> or AsyncIterable<EvidenceFinding>. */
  onScan?: (ctx: { text: string; signal: AbortSignal }) => Promise<EvidenceFinding[]> | AsyncIterable<EvidenceFinding>;
  /** Called when the user verifies a finding. */
  onVerify?: (finding: EvidenceFinding) => void | Promise<unknown>;
  /** Called when the user dismisses a finding. */
  onDismiss?: (finding: EvidenceFinding) => void | Promise<unknown>;
  /** Called when the user selects text natively and adds it as evidence. */
  onAddFinding?: (draft: { quote: string; start: number; end: number }) => void | EvidenceFinding | Promise<EvidenceFinding | void>;
  /** Optical presence while active: blinking capsule eyes ("companion") or clean optical reticle ("loupe"). */
  presence?: LensPresence;
  /** Active scanning/magnifier diameter in CSS px (default 58). Folds to a 24px corner bead at rest. */
  lensSize?: number;
  /** Allow native text selection capture inside the document. */
  selectable?: boolean;
  /** Opt-in Web Audio micro-sounds (off by default). */
  sound?: boolean;
  /** Label for the idle scan action button. */
  scanLabel?: string;
}

type ResolvedFinding = EvidenceFinding & {
  rStart: number;
  rEnd: number;
  toneIdx: FindingTone;
};

type ParagraphSlice = {
  index: number;
  start: number;
  end: number;
  text: string;
  headingLen: number;
};

type Segment = {
  key: string;
  start: number;
  end: number;
  text: string;
  finding: ResolvedFinding | null;
  isHeading: boolean;
};

type PendingSelection = {
  quote: string;
  start: number;
  end: number;
  x: number;
  y: number;
};

type SweepTask = {
  finding: ResolvedFinding;
  progress: number;
  duration: number;
  done: boolean;
  scrolled: boolean;
};

type MinimapTick = {
  id: string;
  label: string;
  topPct: number;
  color: string;
  active: boolean;
};

const EMPTY_FINDINGS: EvidenceFinding[] = [];
const ORB_CANVAS_SIZE = 128;
const ORB_CANVAS_HALF = ORB_CANVAS_SIZE * 0.5;
const PERCH_RADIUS = 10.5;
const PERCH_OFFSET_RIGHT = 37;
const PERCH_OFFSET_BOTTOM = 23;

const FALLBACK_CHART_CSS = [
  "var(--chart-1, #3b82f6)",
  "var(--chart-2, #ef683c)",
  "var(--chart-3, #10b981)",
  "var(--chart-4, #a855f7)",
  "var(--chart-5, #eab308)",
] as const;

const SHEEN_STYLE: React.CSSProperties = {
  maskImage: "linear-gradient(105deg, rgba(0,0,0,0.42) 36%, #000 50%, rgba(0,0,0,0.42) 64%)",
  WebkitMaskImage: "linear-gradient(105deg, rgba(0,0,0,0.42) 36%, #000 50%, rgba(0,0,0,0.42) 64%)",
  maskSize: "240% 100%",
  WebkitMaskSize: "240% 100%",
  animation: "ui-sheen 1.45s linear infinite",
};

const SECTION_HEADING_RE = /^(?:Section\s+\d+\.\s+[^.]{2,42}\.|§\d+\s+[^.]{2,42}\.|Article\s+\d+\.\s+[^.]{2,42}\.)/;

function splitParagraphs(text: string): ParagraphSlice[] {
  const out: ParagraphSlice[] = [];
  let cursor = 0;
  let idx = 0;
  while (cursor <= text.length) {
    const sep = text.indexOf("\n\n", cursor);
    const end = sep === -1 ? text.length : sep;
    if (end > cursor) {
      const slice = text.slice(cursor, end);
      const m = SECTION_HEADING_RE.exec(slice);
      out.push({
        index: idx++,
        start: cursor,
        end,
        text: slice,
        headingLen: m ? m[0].length : 0,
      });
    }
    if (sep === -1) break;
    cursor = sep + 2;
  }
  return out;
}

function resolveFindings(text: string, items: EvidenceFinding[]): ResolvedFinding[] {
  const lower = text.toLowerCase();
  const categories: string[] = [];
  const resolved: ResolvedFinding[] = [];

  for (const item of items) {
    if (item.status === "dismissed") continue;
    let rStart = item.start ?? -1;
    let rEnd = item.end ?? -1;
    if (rStart < 0 || rEnd <= rStart || rEnd > text.length) {
      const exact = text.indexOf(item.quote);
      if (exact >= 0) {
        rStart = exact;
        rEnd = exact + item.quote.length;
      } else {
        const ci = lower.indexOf(item.quote.toLowerCase());
        if (ci >= 0) {
          rStart = ci;
          rEnd = ci + item.quote.length;
        }
      }
    }
    if (rStart < 0 || rEnd <= rStart) continue;

    let toneIdx: FindingTone;
    if (item.tone !== undefined) {
      toneIdx = item.tone;
    } else if (item.category) {
      let cIdx = categories.indexOf(item.category);
      if (cIdx === -1) {
        cIdx = categories.length;
        categories.push(item.category);
      }
      toneIdx = (cIdx % 5) as FindingTone;
    } else {
      toneIdx = (resolved.length % 5) as FindingTone;
    }
    resolved.push({ ...item, rStart, rEnd, toneIdx });
  }
  return resolved;
}

function buildParagraphSegments(p: ParagraphSlice, findings: ResolvedFinding[]): Segment[] {
  const headingEnd = p.start + p.headingLen;
  const overlapping = findings
    .filter((f) => f.rEnd > p.start && f.rStart < p.end)
    .sort((a, b) => a.rStart - b.rStart);

  const raw: { start: number; end: number; finding: ResolvedFinding | null }[] = [];
  let cursor = p.start;
  for (const f of overlapping) {
    const s = Math.max(cursor, f.rStart);
    const e = Math.min(p.end, f.rEnd);
    if (e <= s) continue;
    if (s > cursor) raw.push({ start: cursor, end: s, finding: null });
    raw.push({ start: s, end: e, finding: f });
    cursor = e;
  }
  if (cursor < p.end) raw.push({ start: cursor, end: p.end, finding: null });

  const segs: Segment[] = [];
  let k = 0;
  for (const r of raw) {
    if (p.headingLen > 0 && r.start < headingEnd && r.end > headingEnd) {
      segs.push({
        key: `p-${p.index}-${k++}`,
        start: r.start,
        end: headingEnd,
        text: p.text.slice(r.start - p.start, headingEnd - p.start),
        finding: r.finding,
        isHeading: true,
      });
      segs.push({
        key: `p-${p.index}-${k++}`,
        start: headingEnd,
        end: r.end,
        text: p.text.slice(headingEnd - p.start, r.end - p.start),
        finding: r.finding,
        isHeading: false,
      });
    } else {
      segs.push({
        key: `p-${p.index}-${r.finding ? r.finding.id : "t"}-${k++}`,
        start: r.start,
        end: r.end,
        text: p.text.slice(r.start - p.start, r.end - p.start),
        finding: r.finding,
        isHeading: p.headingLen > 0 && r.end <= headingEnd,
      });
    }
  }
  return segs;
}

function isAsyncIterable<T>(value: unknown): value is AsyncIterable<T> {
  return Boolean(value && typeof (value as AsyncIterable<T>)[Symbol.asyncIterator] === "function");
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function easeInOutQuad(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function toneColorCss(f: ResolvedFinding): string {
  if (f.status === "conflict") return "var(--ev-amber, #d97706)";
  if (f.status === "verified") return "var(--ev-emerald, #059669)";
  return FALLBACK_CHART_CSS[f.toneIdx];
}

/* ── Minimal inline SVG icons ── */

function HeaderIris({
  scanning,
  tone,
  reduced,
}: {
  scanning: boolean;
  tone: "idle" | "primary" | "emerald" | "amber" | "red";
  reduced: boolean;
}) {
  const colorClass =
    tone === "red"
      ? "text-red-500"
      : tone === "amber"
        ? "text-amber-500"
        : tone === "emerald"
          ? "text-emerald-500"
          : tone === "primary"
            ? "text-primary"
            : "text-muted-foreground/55";

  return (
    <svg viewBox="0 0 16 16" fill="none" className={`h-3.5 w-3.5 shrink-0 transition-colors duration-300 ${colorClass}`} aria-hidden="true">
      <circle
        cx="8"
        cy="8"
        r="5.75"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeDasharray={scanning ? "7 4" : "36 0"}
        opacity={scanning ? 0.9 : 0.32}
        className={scanning && !reduced ? "origin-center animate-spin" : ""}
        style={scanning && !reduced ? { animationDuration: "2.4s" } : undefined}
      />
      <circle cx="8" cy="8" r={scanning ? 2.4 : 2.2} fill="currentColor" />
    </svg>
  );
}

function CheckGlyph({ drawn, reduced }: { drawn: boolean; reduced: boolean }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path
        d="M3 7.4 5.7 10.1 11 4.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        style={{
          strokeDashoffset: drawn ? 0 : 1,
          transition: reduced ? "none" : `stroke-dashoffset 360ms ${EASE_OUT}`,
        }}
      />
    </svg>
  );
}

function ChevronGlyph({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 14 14" fill="none" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path
        d={dir === "left" ? "M8.5 3.5 5 7l3.5 3.5" : "M5.5 3.5 9 7l-3.5 3.5"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 14 14" fill="none" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path d="M4 4l6 6M10 4l-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function ScanGlyph() {
  return (
    <svg viewBox="0 0 14 14" fill="none" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path
        d="M2.5 5V3.5a1 1 0 0 1 1-1H5M9 2.5h1.5a1 1 0 0 1 1 1V5M11.5 9v1.5a1 1 0 0 1-1 1H9M5 11.5H3.5a1 1 0 0 1-1-1V9M3.5 7h7"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ── Main Component ── */

export function EvidenceLens({
  text,
  title,
  findings: findingsProp,
  defaultFindings = EMPTY_FINDINGS,
  onFindingsChange,
  activeId: activeIdProp,
  defaultActiveId = null,
  onActiveIdChange,
  status: statusProp,
  defaultStatus = "idle",
  onStatusChange,
  onScan,
  onVerify,
  onDismiss,
  onAddFinding,
  presence = "companion",
  lensSize = 58,
  selectable = true,
  sound = false,
  scanLabel = "Scan",
  className = "",
  ...rest
}: EvidenceLensProps) {
  const reduced = useInteractionReducedMotion();
  const { ref: visibilityRef, active: isVisible } = useInteractionActivity<HTMLDivElement>();
  const activeRadius = clamp(lensSize, 44, 76) * 0.5;

  const [innerFindings, setInnerFindings] = React.useState<EvidenceFinding[]>(defaultFindings);
  const [innerActiveId, setInnerActiveId] = React.useState<string | null>(defaultActiveId);
  const [innerStatus, setInnerStatus] = React.useState<EvidenceStatus>(defaultStatus);
  const [selectionPill, setSelectionPill] = React.useState<PendingSelection | null>(null);
  const [liveNote, setLiveNote] = React.useState("");
  const [userSpanSeq, setUserSpanSeq] = React.useState(1);
  const [revealedIds, setRevealedIds] = React.useState<Record<string, boolean>>({});
  const [verifyingId, setVerifyingId] = React.useState<string | null>(null);
  const [minimapTicks, setMinimapTicks] = React.useState<MinimapTick[]>([]);
  const [isDragging, setIsDragging] = React.useState(false);
  const [webglReady, setWebglReady] = React.useState(true);

  const findings = findingsProp ?? innerFindings;
  const status = statusProp ?? innerStatus;
  const resolved = React.useMemo(() => resolveFindings(text, findings), [text, findings]);
  const paragraphs = React.useMemo(() => splitParagraphs(text), [text]);

  const rawActiveId = activeIdProp !== undefined ? activeIdProp : innerActiveId;
  const activeFinding = React.useMemo(
    () => (rawActiveId ? resolved.find((f) => f.id === rawActiveId) ?? null : null),
    [rawActiveId, resolved],
  );
  const activeId = activeFinding?.id ?? null;

  const conflictPair = React.useMemo(() => {
    if (!activeFinding) return null;
    if (activeFinding.conflictsWith) {
      return resolved.find((f) => f.id === activeFinding.conflictsWith) ?? null;
    }
    return resolved.find((f) => f.conflictsWith === activeFinding.id) ?? null;
  }, [activeFinding, resolved]);

  const conflictCount = React.useMemo(() => resolved.filter((f) => f.status === "conflict").length, [resolved]);
  const verifiedCount = React.useMemo(() => resolved.filter((f) => f.status === "verified").length, [resolved]);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const railRef = React.useRef<HTMLDivElement>(null);
  const overlayCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const orbWrapRef = React.useRef<HTMLDivElement>(null);
  const orbCanvasRef = React.useRef<HTMLCanvasElement>(null);
  const orbHandleRef = React.useRef<HTMLButtonElement>(null);
  const scrollThumbRef = React.useRef<HTMLDivElement>(null);
  const focusSpineRef = React.useRef<HTMLSpanElement>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  // Latest render values ref synced in layout effect (P4)
  const latestRef = React.useRef({
    findings,
    resolved,
    activeId,
    activeFinding,
    conflictPair,
    status,
    presence,
    activeRadius,
    reduced,
    sound,
    isVisible,
    onFindingsChange,
    onActiveIdChange,
    onStatusChange,
  });
  React.useLayoutEffect(() => {
    latestRef.current = {
      findings,
      resolved,
      activeId,
      activeFinding,
      conflictPair,
      status,
      presence,
      activeRadius,
      reduced,
      sound,
      isVisible,
      onFindingsChange,
      onActiveIdChange,
      onStatusChange,
    };
  });

  // Imperative WebGL2 + spring + scan engine (touched ONLY inside effects & event handlers)
  const engineRef = React.useRef<{
    gl: EvidenceOrbGL | null;
    mirrorCanvas: HTMLCanvasElement | null;
    words: WordBox[];
    docW: number;
    docH: number;
    stageW: number;
    stageH: number;
    scrollTop: number;
    palette: ReturnType<typeof readThemePalette> | null;
    overlayHadContent: boolean;
    rafId: number;
    lastTs: number;
    blinkTimer: number;
    // Orb springs (doc coordinates + size + rest morph + gaze)
    xSpring: ReturnType<typeof createSpring> | null;
    ySpring: ReturnType<typeof createSpring> | null;
    radiusSpring: ReturnType<typeof createSpring> | null;
    restMorphSpring: ReturnType<typeof createSpring> | null;
    eyeXSpring: ReturnType<typeof createSpring> | null;
    eyeYSpring: ReturnType<typeof createSpring> | null;
    orbPlaced: boolean;
    // Left-gutter focus spine springs (Inspect mode — zero brackets over text!)
    sTop: ReturnType<typeof createSpring> | null;
    sBottom: ReturnType<typeof createSpring> | null;
    sAlpha: ReturnType<typeof createSpring> | null;
    spinePlaced: boolean;
    // Visual absorption wave & expression state
    baseColor: Rgb;
    targetBaseColor: Rgb;
    waveColor: Rgb;
    waveProgress: number;
    waveStrength: number;
    pulse: number;
    blinkPhase: number;
    blinkActive: boolean;
    pendingDoubleBlink: boolean;
    squintTimer: number;
    returnTimer: number;
    // Pointer drag state (touch-slop guarded, zero setState on move)
    pointerDown: boolean;
    pointerId: number;
    pointerStartX: number;
    pointerStartY: number;
    dragging: boolean;
    dragDidMove: boolean;
    dragDocX: number;
    dragDocY: number;
    // Deliberate agent cursors + single hairline transfer pulse
    sweeps: SweepTask[];
    pulses: TransferPulse[];
    sweepsDoneResolvers: (() => void)[];
    lastUserScrollAt: number;
    wake: () => void;
    focusSpan: (finding: ResolvedFinding, scrollInto?: boolean) => void;
    releaseFocus: (immediate?: boolean) => void;
    emitTransferPulse: (start: number, end: number, color: Rgb, findingId?: string) => void;
    enqueueSweep: (finding: ResolvedFinding) => void;
    waitForSweeps: () => Promise<void>;
    clearSweeps: () => void;
    celebrateScanDone: () => void;
    triggerPulseBump: () => void;
    syncLayout: () => void;
    refreshMinimap: () => void;
    findFindingAt: (docX: number, docY: number) => ResolvedFinding | null;
  }>({
    gl: null,
    mirrorCanvas: null,
    words: [],
    docW: 1,
    docH: 1,
    stageW: 1,
    stageH: 1,
    scrollTop: 0,
    palette: null,
    overlayHadContent: false,
    rafId: 0,
    lastTs: 0,
    blinkTimer: 0,
    xSpring: null,
    ySpring: null,
    radiusSpring: null,
    restMorphSpring: null,
    eyeXSpring: null,
    eyeYSpring: null,
    orbPlaced: false,
    sTop: null,
    sBottom: null,
    sAlpha: null,
    spinePlaced: false,
    baseColor: [0.24, 0.52, 0.96],
    targetBaseColor: [0.24, 0.52, 0.96],
    waveColor: [0.24, 0.52, 0.96],
    waveProgress: 1.5,
    waveStrength: 0,
    pulse: 0,
    blinkPhase: 0,
    blinkActive: false,
    pendingDoubleBlink: false,
    squintTimer: 0,
    returnTimer: 0,
    pointerDown: false,
    pointerId: -1,
    pointerStartX: 0,
    pointerStartY: 0,
    dragging: false,
    dragDidMove: false,
    dragDocX: 0,
    dragDocY: 0,
    sweeps: [],
    pulses: [],
    sweepsDoneResolvers: [],
    lastUserScrollAt: 0,
    wake: () => {},
    focusSpan: () => {},
    releaseFocus: () => {},
    emitTransferPulse: () => {},
    enqueueSweep: () => {},
    waitForSweeps: () => Promise.resolve(),
    clearSweeps: () => {},
    celebrateScanDone: () => {},
    triggerPulseBump: () => {},
    syncLayout: () => {},
    refreshMinimap: () => {},
    findFindingAt: () => null,
  });

  const commitFindings = React.useCallback(
    (next: EvidenceFinding[]) => {
      if (findingsProp === undefined) setInnerFindings(next);
      latestRef.current.onFindingsChange?.(next);
    },
    [findingsProp],
  );

  const commitActiveId = React.useCallback(
    (next: string | null) => {
      if (activeIdProp === undefined) setInnerActiveId(next);
      latestRef.current.onActiveIdChange?.(next);
    },
    [activeIdProp],
  );

  const commitStatus = React.useCallback(
    (next: EvidenceStatus) => {
      if (statusProp === undefined) setInnerStatus(next);
      latestRef.current.onStatusChange?.(next);
    },
    [statusProp],
  );

  /* ── Initialize WebGL2 Orb, Static Mirror, Springs & Sleeping Frame Loop ── */

  React.useEffect(() => {
    const stageEl = stageRef.current;
    const scrollEl = scrollRef.current;
    const contentEl = contentRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    const orbCanvas = orbCanvasRef.current;
    if (!stageEl || !scrollEl || !contentEl || !overlayCanvas || !orbCanvas) return;

    const eng = engineRef.current;
    const gl = new EvidenceOrbGL(orbCanvas);
    eng.gl = gl;
    if (!gl.isReady()) {
      queueMicrotask(() => setWebglReady(false));
    }
    const mirrorCanvas = document.createElement("canvas");
    eng.mirrorCanvas = mirrorCanvas;

    const colorForFinding = (f: ResolvedFinding | null): Rgb => {
      const pal = eng.palette ?? readThemePalette(stageEl);
      if (!f) return pal.primary;
      if (f.status === "conflict") return pal.amber;
      if (f.status === "verified") return pal.emerald;
      return pal.charts[f.toneIdx % pal.charts.length] ?? pal.primary;
    };

    const perchDocPos = () => ({
      x: Math.max(44, eng.stageW - PERCH_OFFSET_RIGHT),
      y: eng.scrollTop + Math.max(27, eng.stageH - PERCH_OFFSET_BOTTOM),
    });

    const isOrbPerchedMode = () => {
      const st = latestRef.current;
      return (
        !eng.dragging &&
        eng.returnTimer <= 0 &&
        eng.sweeps.length === 0 &&
        eng.pulses.length === 0 &&
        st.status !== "scanning" &&
        st.status !== "paused"
      );
    };

    const pulsePillDot = (findingId?: string) => {
      if (!findingId || latestRef.current.reduced) return;
      const rail = railRef.current;
      if (!rail) return;
      const dot = rail.querySelector<HTMLElement>(`[data-ev-dot="${CSS.escape(findingId)}"]`);
      if (!dot) return;
      dot.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.8)" }, { transform: "scale(1)" }],
        { duration: 280, easing: EASE_OUT },
      );
    };

    const updateScrollThumb = () => {
      const thumb = scrollThumbRef.current;
      if (!thumb) return;
      const ratio = eng.docH > eng.stageH ? eng.stageH / eng.docH : 1;
      const maxScroll = Math.max(1, eng.docH - eng.stageH);
      const topPct = (eng.scrollTop / maxScroll) * (100 - ratio * 100);
      thumb.style.height = `${Math.max(14, ratio * 100)}%`;
      thumb.style.top = `${clamp(topPct, 0, 100)}%`;
      thumb.style.opacity = ratio < 0.98 ? "1" : "0";
    };

    const refreshMinimap = () => {
      const st = latestRef.current;
      if (eng.docH <= 1) return;
      const ticks: MinimapTick[] = [];
      for (const f of st.resolved) {
        const b = computeSpanBounds(eng.words, f.rStart, f.rEnd);
        if (!b) continue;
        ticks.push({
          id: f.id,
          label: f.label,
          topPct: clamp((b.cy / eng.docH) * 100, 3, 97),
          color: toneColorCss(f),
          active: f.id === st.activeId,
        });
      }
      setMinimapTicks(ticks);
    };
    eng.refreshMinimap = refreshMinimap;

    const findFindingAt = (docX: number, docY: number): ResolvedFinding | null => {
      let best: ResolvedFinding | null = null;
      let bestDist = 40;
      for (const f of latestRef.current.resolved) {
        const b = computeSpanBounds(eng.words, f.rStart, f.rEnd);
        if (!b) continue;
        for (const r of b.rects) {
          const dx = clamp(docX, r.x, r.x + r.w) - docX;
          const dy = clamp(docY, r.y, r.y + r.h) - docY;
          const d = Math.hypot(dx, dy);
          if (d < bestDist) {
            bestDist = d;
            best = f;
          }
        }
      }
      return best;
    };
    eng.findFindingAt = findFindingAt;

    const paintFocusSpine = () => {
      const spine = focusSpineRef.current;
      if (!spine) return;
      const t = eng.sTop?.get() ?? 0;
      const b = eng.sBottom?.get() ?? 0;
      const a = eng.sAlpha?.get() ?? 0;
      const show = !latestRef.current.conflictPair && a > 0.01;
      const h = Math.max(14, b - t);
      const col = rgbCss(colorForFinding(latestRef.current.activeFinding), 0.9);
      spine.style.transform = `translate3d(10px, ${(t - eng.scrollTop).toFixed(1)}px, 0) scaleY(${h.toFixed(1)})`;
      spine.style.opacity = show ? (a * 0.88).toFixed(3) : "0";
      spine.style.backgroundColor = col;
    };

    const focusSpan = (finding: ResolvedFinding, scrollInto = true) => {
      const b = computeSpanBounds(eng.words, finding.rStart, finding.rEnd);
      if (!b) return;
      const immediate = !eng.spinePlaced || latestRef.current.reduced || (eng.sAlpha?.get() ?? 0) < 0.05;
      if (immediate) {
        eng.sTop?.jump(b.box.y);
        eng.sBottom?.jump(b.box.y + b.box.h);
        eng.spinePlaced = true;
      } else {
        eng.sTop?.set(b.box.y);
        eng.sBottom?.set(b.box.y + b.box.h);
      }
      if (latestRef.current.reduced) eng.sAlpha?.jump(1);
      else eng.sAlpha?.set(1);

      // Tint perched corner bead softly to focused clause color (zero zooming over prose!)
      eng.targetBaseColor = colorForFinding(finding);

      if (scrollInto && performance.now() - eng.lastUserScrollAt > 420) {
        const targetScroll = clamp(b.cy - eng.stageH * 0.45, 0, Math.max(0, eng.docH - eng.stageH));
        scrollEl.scrollTo({ top: targetScroll, behavior: latestRef.current.reduced ? "auto" : "smooth" });
      }
      paintFocusSpine();
      eng.wake();
    };
    eng.focusSpan = focusSpan;

    const releaseFocus = (immediate = false) => {
      if (immediate || latestRef.current.reduced) eng.sAlpha?.jump(0);
      else eng.sAlpha?.set(0);
      if (eng.palette) eng.targetBaseColor = eng.palette.primary;
      paintFocusSpine();
      eng.wake();
    };
    eng.releaseFocus = releaseFocus;

    const scheduleBlink = () => {
      if (eng.blinkTimer) {
        window.clearTimeout(eng.blinkTimer);
        eng.blinkTimer = 0;
      }
      const st = latestRef.current;
      if (st.reduced || st.presence !== "companion" || !st.isVisible || isOrbPerchedMode()) return;
      const delay = 2200 + Math.random() * 2400;
      eng.blinkTimer = window.setTimeout(() => {
        eng.blinkTimer = 0;
        if (latestRef.current.reduced || latestRef.current.presence !== "companion" || isOrbPerchedMode()) return;
        eng.blinkActive = true;
        eng.blinkPhase = 0;
        eng.wake();
        scheduleBlink();
      }, delay);
    };

    const syncLayout = () => {
      eng.palette = readThemePalette(stageEl);
      const prevDocH = eng.docH;
      const measured = measureDocumentWords(scrollEl, contentEl);
      eng.words = measured.words;
      eng.docW = measured.width;
      eng.docH = measured.height;
      eng.stageW = Math.max(1, stageEl.clientWidth);
      eng.stageH = Math.max(1, stageEl.clientHeight);
      eng.scrollTop = scrollEl.scrollTop;

      // Paint static plain-text document mirror ONCE (0 texImage2D during scan or drag!)
      paintStaticDocumentMirror(
        mirrorCanvas,
        contentEl,
        eng.words,
        eng.docW,
        eng.docH,
        eng.palette,
        window.devicePixelRatio || 1,
      );
      gl.uploadMirror(mirrorCanvas, eng.docW, eng.docH);

      const active = latestRef.current.activeFinding;
      eng.targetBaseColor = colorForFinding(active);
      eng.baseColor = [...eng.targetBaseColor] as Rgb;
      if (!eng.orbPlaced) {
        const p = perchDocPos();
        eng.xSpring?.jump(p.x);
        eng.ySpring?.jump(p.y);
        eng.radiusSpring?.jump(PERCH_RADIUS);
        eng.restMorphSpring?.jump(1);
        eng.orbPlaced = true;
      } else if (isOrbPerchedMode()) {
        const p = perchDocPos();
        eng.xSpring?.jump(p.x);
        eng.ySpring?.jump(p.y);
      }

      if (active) {
        const b = computeSpanBounds(eng.words, active.rStart, active.rEnd);
        if (b) {
          eng.sTop?.jump(b.box.y);
          eng.sBottom?.jump(b.box.y + b.box.h);
          eng.sAlpha?.jump(1);
          eng.spinePlaced = true;
          if (Math.abs(eng.docH - prevDocH) > 4 && (b.box.y < eng.scrollTop + 20 || b.box.y + b.box.h > eng.scrollTop + eng.stageH - 20)) {
            const targetScroll = clamp(b.cy - eng.stageH * 0.45, 0, Math.max(0, eng.docH - eng.stageH));
            scrollEl.scrollTop = targetScroll;
            eng.scrollTop = targetScroll;
          }
        }
      }

      updateScrollThumb();
      refreshMinimap();
      paintFocusSpine();
      eng.wake();
    };
    eng.syncLayout = syncLayout;

    // Option A: ONE single crisp hairline light-pulse curving cleanly from clause -> orb
    const emitTransferPulse = (start: number, end: number, color: Rgb, findingId?: string) => {
      if (latestRef.current.reduced) {
        eng.waveColor = [...color] as Rgb;
        eng.waveProgress = 0.5;
        eng.waveStrength = 0;
        eng.targetBaseColor = [...color] as Rgb;
        pulsePillDot(findingId);
        eng.wake();
        return;
      }
      const b = computeSpanBounds(eng.words, start, end);
      if (!b) return;
      const orbX = eng.xSpring?.get() ?? perchDocPos().x;
      const orbY = eng.ySpring?.get() ?? perchDocPos().y;
      const dx = orbX - b.cx;
      const dy = orbY - b.cy;
      const bend = clamp(dx * 0.14, -36, 36);
      const lift = dy > 20 ? -24 : 24;
      eng.pulses.push({
        x0: b.cx,
        y0: b.cy,
        cx: (b.cx + orbX) * 0.5 + bend,
        cy: (b.cy + orbY) * 0.5 + lift,
        t: 0,
        duration: 0.52,
        color: [...color] as Rgb,
      });
      if (eng.pulses.length > 6) eng.pulses.shift();
      eng.wake();
    };
    eng.emitTransferPulse = emitTransferPulse;

    const flushSweepResolvers = () => {
      if (eng.sweeps.length > 0 || eng.pulses.length > 0) return;
      if (eng.sweepsDoneResolvers.length === 0) return;
      const list = eng.sweepsDoneResolvers.splice(0, eng.sweepsDoneResolvers.length);
      for (const resolve of list) resolve();
    };

    const enqueueSweep = (finding: ResolvedFinding) => {
      if (eng.sweeps.some((s) => s.finding.id === finding.id)) return;
      eng.sweeps.push({
        finding,
        progress: 0,
        duration: clamp(0.78 + (finding.rEnd - finding.rStart) * 0.011, 0.84, 1.18),
        done: false,
        scrolled: false,
      });
      scheduleBlink();
      eng.wake();
    };
    eng.enqueueSweep = enqueueSweep;

    const waitForSweeps = () => {
      if (eng.sweeps.length === 0 && eng.pulses.length === 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        eng.sweepsDoneResolvers.push(resolve);
      });
    };
    eng.waitForSweeps = waitForSweeps;

    const clearSweeps = () => {
      eng.sweeps = [];
      eng.pulses = [];
      eng.returnTimer = 0;
      flushSweepResolvers();
      eng.wake();
    };
    eng.clearSweeps = clearSweeps;

    const celebrateScanDone = () => {
      if (latestRef.current.reduced) return;
      eng.returnTimer = 0.42;
      eng.blinkActive = true;
      eng.blinkPhase = 0;
      eng.pendingDoubleBlink = true;
      eng.pulse = 0.52;
      eng.wake();
    };
    eng.celebrateScanDone = celebrateScanDone;

    const triggerPulseBump = () => {
      eng.pulse = Math.max(eng.pulse, 0.48);
      eng.wake();
    };
    eng.triggerPulseBump = triggerPulseBump;

    /* ── Sleeping 60 fps Render Loop (0% CPU when perched & settled!) ── */
    const drawFrame = (now: number) => {
      const st = latestRef.current;
      const dt = eng.lastTs ? Math.min(0.05, Math.max(0.001, (now - eng.lastTs) / 1000)) : 1 / 60;
      eng.lastTs = now;
      eng.scrollTop = scrollEl.scrollTop;

      if (!eng.palette) eng.palette = readThemePalette(stageEl);
      const pal = eng.palette;
      const dpr = window.devicePixelRatio || 1;

      if (eng.returnTimer > 0) {
        eng.returnTimer = Math.max(0, eng.returnTimer - dt);
      }

      // 1. Update left-gutter focus spine (Inspect mode)
      paintFocusSpine();

      // 2. Step deliberate slow labelled agent cursors
      const activeCursors: AgentCursor[] = [];
      let leadCursor: { x: number; y: number; box: RectBox; color: Rgb } | null = null;
      const activeHiRects: RectBox[] = [];
      let hiColor: Rgb = pal.primary;

      if (st.status !== "paused" && eng.sweeps.length > 0) {
        let running = 0;
        for (const task of eng.sweeps) {
          if (task.done) continue;
          if (running >= 2) break;
          running++;

          task.progress = Math.min(1, task.progress + dt / task.duration);
          const easedP = easeInOutQuad(task.progress);
          const b = computeSpanBounds(eng.words, task.finding.rStart, task.finding.rEnd);
          const col = colorForFinding(task.finding);

          if (b && b.rects.length) {
            const totalW = b.rects.reduce((acc, r) => acc + r.w, 0) || 1;
            let distAlong = easedP * totalW;
            const painted: RectBox[] = [];
            let curRect = b.rects[b.rects.length - 1];
            let tipX = curRect.x + curRect.w;
            for (const r of b.rects) {
              if (distAlong <= r.w) {
                curRect = r;
                tipX = r.x + distAlong;
                if (distAlong > 1) painted.push({ x: r.x, y: r.y, w: distAlong, h: r.h });
                break;
              }
              painted.push(r);
              distAlong -= r.w;
            }
            const fadeOut = task.progress > 0.88 ? (1 - task.progress) / 0.12 : 1;
            activeCursors.push({
              id: task.finding.id,
              x: tipX,
              y: curRect.y + curRect.h - 2,
              painted,
              color: col,
              label: task.finding.category,
              alpha: clamp(fadeOut, 0, 1),
            });

            if (!leadCursor) {
              leadCursor = { x: tipX, y: curRect.y + curRect.h * 0.5, box: b.box, color: col };
              for (const pr of painted) {
                if (activeHiRects.length < 2) activeHiRects.push(pr);
              }
              hiColor = col;
            }

            if (!task.scrolled) {
              task.scrolled = true;
              if (performance.now() - eng.lastUserScrollAt > 450) {
                const targetScroll = clamp(b.cy - eng.stageH * 0.45, 0, Math.max(0, eng.docH - eng.stageH));
                scrollEl.scrollTo({ top: targetScroll, behavior: st.reduced ? "auto" : "smooth" });
              }
            }
          }

          if (task.progress >= 1) {
            task.done = true;
            setRevealedIds((prev) => (prev[task.finding.id] ? prev : { ...prev, [task.finding.id]: true }));
            emitTransferPulse(task.finding.rStart, task.finding.rEnd, col, task.finding.id);
            pulsePillDot(task.finding.id);
            if (st.sound) playSound("tick", 0.25);
          }
        }
        eng.sweeps = eng.sweeps.filter((s) => !s.done);
      }

      // 3. Step Option A single hairline transfer pulse(s) into the orb
      if (st.status !== "paused" && eng.pulses.length > 0) {
        const remaining: TransferPulse[] = [];
        for (const pl of eng.pulses) {
          pl.t += dt;
          if (pl.t >= pl.duration) {
            // Pulse absorbed by the orb -> clean translucent chromatic absorption wave
            eng.waveColor = [...pl.color] as Rgb;
            eng.waveProgress = 0;
            eng.waveStrength = 0.94;
            eng.pulse = 0.55;
            eng.squintTimer = 0.22;
            eng.targetBaseColor = [...pl.color] as Rgb;
            continue;
          }
          remaining.push(pl);
        }
        eng.pulses = remaining;
      }
      flushSweepResolvers();

      // 4. Determine orb target position, size, restMorph & gaze
      const perched = isOrbPerchedMode();
      const perch = perchDocPos();

      if (eng.dragging) {
        eng.xSpring?.set(eng.dragDocX);
        eng.ySpring?.set(eng.dragDocY);
        eng.radiusSpring?.set(st.activeRadius);
        eng.restMorphSpring?.set(0);
        const hovered = findFindingAt(eng.dragDocX, eng.dragDocY);
        if (hovered) {
          const hb = computeSpanBounds(eng.words, hovered.rStart, hovered.rEnd);
          if (hb) {
            activeHiRects.splice(0, activeHiRects.length, ...hb.rects.slice(0, 2));
            hiColor = colorForFinding(hovered);
            eng.targetBaseColor = hiColor;
          }
        } else {
          eng.targetBaseColor = colorForFinding(st.activeFinding);
        }
      } else if (!perched) {
        eng.radiusSpring?.set(st.activeRadius);
        eng.restMorphSpring?.set(0);
        if (leadCursor) {
          // Hover gracefully beside/above the active cursor so both live cursor AND refracting orb shine cleanly
          const preferRight = leadCursor.x + 56 < eng.stageW - 44;
          const ox = clamp(preferRight ? leadCursor.x + 48 : leadCursor.x - 48, 46, Math.max(46, eng.stageW - 50));
          const oy = clamp(
            leadCursor.y - 24,
            eng.scrollTop + 44,
            Math.max(eng.scrollTop + 44, eng.scrollTop + eng.stageH - 48),
          );
          eng.xSpring?.set(ox);
          eng.ySpring?.set(oy);
          eng.targetBaseColor = leadCursor.color;
        } else if (st.status === "scanning" && eng.returnTimer <= 0) {
          // Waiting for first streaming chunk: poise gracefully near upper-right reading area
          eng.xSpring?.set(clamp(eng.stageW * 0.72, 64, Math.max(64, eng.stageW - 54)));
          eng.ySpring?.set(eng.scrollTop + clamp(eng.stageH * 0.34, 48, Math.max(48, eng.stageH - 54)));
        }
      } else {
        // Rest & Inspect: fold cleanly into the quiet 24px crystal bead in the corner cradle (zero zooming!)
        eng.xSpring?.set(perch.x);
        eng.ySpring?.set(perch.y);
        eng.radiusSpring?.set(PERCH_RADIUS);
        eng.restMorphSpring?.set(1);
        eng.targetBaseColor = colorForFinding(st.activeFinding);
      }

      const orbX = eng.xSpring?.get() ?? perch.x;
      const orbY = eng.ySpring?.get() ?? perch.y;
      const orbR = eng.radiusSpring?.get() ?? PERCH_RADIUS;
      const restMorph = clamp(eng.restMorphSpring?.get() ?? 1, 0, 1);
      const velX = clamp((eng.xSpring?.getVelocity() ?? 0) / 360, -1, 1);
      const velY = clamp((eng.ySpring?.getVelocity() ?? 0) / 360, -1, 1);

      // Eyes look toward incoming pulse, sweeping cursor, or drag velocity
      let gazeX = clamp(velX * 0.22, -0.22, 0.22);
      let gazeY = clamp(velY * 0.16, -0.16, 0.16);
      if (!perched && !eng.dragging) {
        if (eng.pulses.length > 0) {
          const pl = eng.pulses[eng.pulses.length - 1];
          const p = clamp(pl.t / pl.duration, 0, 1);
          const k = 1 - p;
          const px = k * k * pl.x0 + 2 * k * p * pl.cx + p * p * orbX;
          const py = k * k * pl.y0 + 2 * k * p * pl.cy + p * p * orbY;
          gazeX = clamp((px - orbX) / 140, -0.26, 0.26);
          gazeY = clamp((py - orbY) / 140, -0.18, 0.18);
        } else if (leadCursor) {
          gazeX = clamp((leadCursor.x - orbX) / 150, -0.26, 0.26);
          gazeY = clamp((leadCursor.y - orbY) / 150, -0.18, 0.18);
        }
      }
      eng.eyeXSpring?.set(gazeX);
      eng.eyeYSpring?.set(gazeY);

      // Step blink, squint, chromatic absorption wave & color smoothing
      let blinkVal = 0;
      if (eng.blinkActive) {
        eng.blinkPhase += dt / 0.165;
        if (eng.blinkPhase >= 1) {
          eng.blinkPhase = 0;
          if (eng.pendingDoubleBlink) {
            eng.pendingDoubleBlink = false;
            eng.blinkActive = true;
          } else {
            eng.blinkActive = false;
          }
        } else {
          blinkVal = Math.sin(eng.blinkPhase * Math.PI);
        }
      }

      if (eng.squintTimer > 0) {
        eng.squintTimer = Math.max(0, eng.squintTimer - dt);
      }
      const squintVal = eng.squintTimer > 0 ? Math.sin(clamp(eng.squintTimer / 0.22, 0, 1) * Math.PI) * 0.65 : 0;

      if (eng.waveStrength > 0.004) {
        eng.waveProgress += dt * 1.45;
        eng.waveStrength = Math.max(0, eng.waveStrength - dt * 1.18);
      } else {
        eng.waveStrength = 0;
      }

      if (eng.pulse > 0.004) {
        eng.pulse = Math.max(0, eng.pulse - dt * 2.2);
      } else {
        eng.pulse = 0;
      }

      const colorLerp = Math.min(1, dt * 7);
      eng.baseColor = mixRgb(eng.baseColor, eng.targetBaseColor, colorLerp);

      // 5. Render compact WebGL2 orb & move purely via GPU translate3d
      const viewX = orbX;
      const viewY = orbY - eng.scrollTop;
      const wrap = orbWrapRef.current;
      if (wrap) {
        wrap.style.transform = `translate3d(${(viewX - ORB_CANVAS_HALF).toFixed(1)}px, ${(viewY - ORB_CANVAS_HALF).toFixed(1)}px, 0)`;
      }
      const handle = orbHandleRef.current;
      if (handle) {
        const hitHalf = restMorph > 0.5 ? 20 : 32;
        handle.style.transform = `translate3d(${(viewX - hitHalf).toFixed(1)}px, ${(viewY - hitHalf).toFixed(1)}px, 0)`;
      }

      if (gl.isReady()) {
        gl.render(
          {
            docX: orbX,
            docY: orbY,
            radius: orbR,
            restMorph,
            velX,
            velY,
            eyeX: eng.eyeXSpring?.get() ?? 0,
            eyeY: eng.eyeYSpring?.get() ?? 0,
            blink: blinkVal,
            squint: squintVal,
            waveProgress: eng.waveProgress,
            waveStrength: eng.waveStrength,
            pulse: eng.pulse,
            time: now * 0.001,
            dark: pal.dark ? 1 : 0,
            loupe: st.presence === "loupe" ? 1 : 0,
            baseColor: eng.baseColor,
            waveColor: eng.waveColor,
            bgColor: pal.bg,
            hiRects: activeHiRects,
            hiColor,
          },
          ORB_CANVAS_SIZE,
          dpr,
        );
      }

      // 6. Render 2D overlay: slow cursors + single hairline pulse + left-gutter conflict bracket
      let gutterConflict: GutterConflict | null = null;
      if (st.activeFinding && st.conflictPair) {
        const b1 = computeSpanBounds(eng.words, st.activeFinding.rStart, st.activeFinding.rEnd);
        const b2 = computeSpanBounds(eng.words, st.conflictPair.rStart, st.conflictPair.rEnd);
        if (b1 && b2) {
          gutterConflict = {
            y1: b1.cy,
            y2: b2.cy,
            activeEnd: 0,
            color: pal.amber,
            alpha: 0.92,
          };
        }
      }

      eng.overlayHadContent = drawOverlayCanvas(
        overlayCanvas,
        eng.stageW,
        eng.stageH,
        eng.scrollTop,
        orbX,
        orbY,
        activeCursors,
        eng.pulses,
        gutterConflict,
        pal.dark,
        dpr,
        eng.overlayHadContent,
      );

      // 7. Sleep completely when settled (0% idle CPU!)
      const colorDiff =
        Math.abs(eng.baseColor[0] - eng.targetBaseColor[0]) +
        Math.abs(eng.baseColor[1] - eng.targetBaseColor[1]) +
        Math.abs(eng.baseColor[2] - eng.targetBaseColor[2]);
      const springsMoving =
        Math.abs(eng.xSpring?.getVelocity() ?? 0) > 0.25 ||
        Math.abs(eng.ySpring?.getVelocity() ?? 0) > 0.25 ||
        Math.abs(eng.radiusSpring?.getVelocity() ?? 0) > 0.08 ||
        Math.abs(eng.restMorphSpring?.getVelocity() ?? 0) > 0.003 ||
        Math.abs(eng.eyeXSpring?.getVelocity() ?? 0) > 0.004 ||
        Math.abs(eng.eyeYSpring?.getVelocity() ?? 0) > 0.004 ||
        Math.abs(eng.sTop?.getVelocity() ?? 0) > 0.25 ||
        Math.abs(eng.sBottom?.getVelocity() ?? 0) > 0.25 ||
        Math.abs(eng.sAlpha?.getVelocity() ?? 0) > 0.004;

      const activeMotion =
        eng.dragging ||
        eng.returnTimer > 0 ||
        eng.sweeps.length > 0 ||
        eng.pulses.length > 0 ||
        eng.blinkActive ||
        eng.squintTimer > 0 ||
        eng.waveStrength > 0.004 ||
        eng.pulse > 0.004 ||
        colorDiff > 0.008 ||
        springsMoving;

      if (activeMotion && st.isVisible) {
        eng.rafId = requestAnimationFrame(drawFrame);
      } else {
        eng.rafId = 0;
        eng.lastTs = 0;
      }
    };

    const wake = () => {
      if (!latestRef.current.isVisible) return;
      if (!eng.rafId) {
        eng.lastTs = 0;
        eng.rafId = requestAnimationFrame(drawFrame);
      }
    };
    eng.wake = wake;

    eng.xSpring = createSpring(0, { stiffness: 165, damping: 22 }, wake, 0.15);
    eng.ySpring = createSpring(0, { stiffness: 165, damping: 22 }, wake, 0.15);
    eng.radiusSpring = createSpring(PERCH_RADIUS, { stiffness: 215, damping: 24 }, wake, 0.05);
    eng.restMorphSpring = createSpring(1, { stiffness: 195, damping: 24 }, wake, 0.003);
    eng.eyeXSpring = createSpring(0, { stiffness: 240, damping: 24 }, wake, 0.002);
    eng.eyeYSpring = createSpring(0, { stiffness: 240, damping: 24 }, wake, 0.002);
    eng.sTop = createSpring(0, { stiffness: 245, damping: 25 }, wake, 0.15);
    eng.sBottom = createSpring(0, { stiffness: 245, damping: 25 }, wake, 0.15);
    eng.sAlpha = createSpring(0, { stiffness: 240, damping: 26 }, wake, 0.004);

    syncLayout();
    let fontDone = false;
    document.fonts?.ready.then(() => {
      if (!fontDone) syncLayout();
    });

    const ro = new ResizeObserver(() => syncLayout());
    ro.observe(stageEl);
    ro.observe(contentEl);

    const onScroll = () => {
      eng.scrollTop = scrollEl.scrollTop;
      updateScrollThumb();
      paintFocusSpine();
      // Keep perched corner bead rock-solid inside its bezel during scroll
      if (isOrbPerchedMode() && (eng.restMorphSpring?.get() ?? 1) > 0.92) {
        const p = perchDocPos();
        eng.xSpring?.jump(p.x);
        eng.ySpring?.jump(p.y);
      }
      // Redraw synchronously on scroll when active or showing overlays so cursors/orb NEVER lag behind smooth scroll
      if (!isOrbPerchedMode() || latestRef.current.conflictPair || eng.overlayHadContent) {
        if (eng.rafId) {
          cancelAnimationFrame(eng.rafId);
          eng.rafId = 0;
        }
        drawFrame(performance.now());
      }
    };
    const onUserScrollIntent = () => {
      eng.lastUserScrollAt = performance.now();
    };
    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    scrollEl.addEventListener("wheel", onUserScrollIntent, { passive: true });
    scrollEl.addEventListener("touchmove", onUserScrollIntent, { passive: true });

    const mo = new MutationObserver(() => {
      syncLayout();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });

    return () => {
      fontDone = true;
      if (eng.blinkTimer) window.clearTimeout(eng.blinkTimer);
      eng.blinkTimer = 0;
      eng.sweeps = [];
      eng.pulses = [];
      flushSweepResolvers();
      if (eng.rafId) cancelAnimationFrame(eng.rafId);
      eng.rafId = 0;
      ro.disconnect();
      mo.disconnect();
      scrollEl.removeEventListener("scroll", onScroll);
      scrollEl.removeEventListener("wheel", onUserScrollIntent);
      scrollEl.removeEventListener("touchmove", onUserScrollIntent);
      eng.xSpring?.stop();
      eng.ySpring?.stop();
      eng.radiusSpring?.stop();
      eng.restMorphSpring?.stop();
      eng.eyeXSpring?.stop();
      eng.eyeYSpring?.stop();
      eng.sTop?.stop();
      eng.sBottom?.stop();
      eng.sAlpha?.stop();
      gl.destroy();
      eng.gl = null;
      abortRef.current?.abort();
    };
  }, []);

  React.useEffect(() => {
    engineRef.current.syncLayout();
  }, [text]);

  React.useEffect(() => {
    const eng = engineRef.current;
    eng.refreshMinimap();
    if (!activeFinding) {
      eng.releaseFocus(reduced);
    }
    if (isVisible) eng.wake();
  }, [resolved, activeId, activeFinding, status, presence, activeRadius, isVisible, reduced]);

  React.useEffect(() => {
    if (!activeFinding) return;
    engineRef.current.focusSpan(activeFinding, true);
  }, [activeFinding]);

  /* ── Streaming Scan Runner ── */

  const handleScan = React.useCallback(async () => {
    if (!onScan) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    const eng = engineRef.current;
    eng.clearSweeps();
    eng.releaseFocus(false);
    setSelectionPill(null);
    setRevealedIds({});
    commitFindings([]);
    commitActiveId(null);
    commitStatus("scanning");
    setLiveNote("Scanning source document");
    if (sound) playSound("tick", 0.3);

    const collected: EvidenceFinding[] = [];
    let finalCount = 0;
    try {
      const result = onScan({ text, signal: ac.signal });
      if (isAsyncIterable<EvidenceFinding>(result)) {
        for await (const item of result) {
          if (ac.signal.aborted) return;
          collected.push(item);
          finalCount = collected.length;
          const nextList = [...collected];
          commitFindings(nextList);
          const res = resolveFindings(text, nextList);
          const newest = res.find((f) => f.id === item.id);
          if (newest) eng.enqueueSweep(newest);
        }
      } else {
        const all = await result;
        if (ac.signal.aborted) return;
        finalCount = all.length;
        commitFindings(all);
        const res = resolveFindings(text, all);
        for (const f of res) eng.enqueueSweep(f);
      }
      if (ac.signal.aborted) return;
      await eng.waitForSweeps();
      if (ac.signal.aborted) return;
      eng.celebrateScanDone();
      commitStatus("done");
      setLiveNote(`Scan complete, ${finalCount} findings extracted`);
      if (latestRef.current.sound) playSound("success", 0.32);
    } catch (err) {
      if (ac.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) return;
      commitStatus("error");
      setLiveNote("Scan interrupted");
      if (latestRef.current.sound) playSound("error", 0.4);
    }
  }, [onScan, text, sound, commitFindings, commitActiveId, commitStatus]);

  const handleStopScan = React.useCallback(() => {
    abortRef.current?.abort();
    engineRef.current.clearSweeps();
    commitStatus(findings.length ? "done" : "idle");
    setLiveNote("Scan stopped");
  }, [findings.length, commitStatus]);

  const handleTogglePause = React.useCallback(() => {
    if (status === "scanning") {
      commitStatus("paused");
      setLiveNote("Scan paused");
    } else if (status === "paused") {
      commitStatus("scanning");
      engineRef.current.wake();
      setLiveNote("Scan resumed");
    }
  }, [status, commitStatus]);

  /* ── Finding Interactions ── */

  const selectFinding = React.useCallback(
    (id: string | null) => {
      setSelectionPill(null);
      commitActiveId(id);
      const found = id ? resolved.find((f) => f.id === id) : null;
      if (found) {
        setLiveNote(`Focused on ${found.label}${found.confidence ? `, ${Math.round(found.confidence * 100)}% match` : ""}`);
      } else {
        engineRef.current.releaseFocus(false);
      }
    },
    [commitActiveId, resolved],
  );

  const stepFinding = React.useCallback(
    (delta: number) => {
      if (!resolved.length) return;
      const idx = activeId ? resolved.findIndex((f) => f.id === activeId) : -1;
      const nextIdx = idx === -1 ? (delta > 0 ? 0 : resolved.length - 1) : (idx + delta + resolved.length) % resolved.length;
      selectFinding(resolved[nextIdx].id);
    },
    [resolved, activeId, selectFinding],
  );

  /* ── Pull-Off-Perch Orb Drag (touch-slop guarded, rubberBand edges, returns cleanly home on release) ── */

  const handleOrbPointerDown = React.useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const eng = engineRef.current;
    eng.pointerDown = true;
    eng.pointerId = e.pointerId;
    eng.pointerStartX = e.clientX;
    eng.pointerStartY = e.clientY;
    eng.dragDidMove = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const handleOrbPointerMove = React.useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const eng = engineRef.current;
    if (!eng.pointerDown || eng.pointerId !== e.pointerId) return;
    const dx = e.clientX - eng.pointerStartX;
    const dy = e.clientY - eng.pointerStartY;
    if (!eng.dragDidMove) {
      if (Math.hypot(dx, dy) < 4) return;
      eng.dragDidMove = true;
      eng.dragging = true;
      setIsDragging(true);
    }

    const stageEl = stageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const rawViewX = e.clientX - rect.left;
    const rawViewY = e.clientY - rect.top;
    const padX = 32;
    const padY = 32;
    const maxX = Math.max(padX, rect.width - padX);
    const maxY = Math.max(padY, rect.height - padY);

    let clampedX = rawViewX;
    if (rawViewX < padX) clampedX = padX - rubberBand(padX - rawViewX, 60);
    else if (rawViewX > maxX) clampedX = maxX + rubberBand(rawViewX - maxX, 60);

    let clampedY = rawViewY;
    if (rawViewY < padY) clampedY = padY - rubberBand(padY - rawViewY, 60);
    else if (rawViewY > maxY) clampedY = maxY + rubberBand(rawViewY - maxY, 60);

    eng.dragDocX = clampedX;
    eng.dragDocY = eng.scrollTop + clampedY;
    eng.wake();
  }, []);

  const finishOrbPointer = React.useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
      const eng = engineRef.current;
      if (!eng.pointerDown || eng.pointerId !== e.pointerId) return;
      eng.pointerDown = false;
      eng.pointerId = -1;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      if (eng.dragDidMove) {
        const dropX = eng.dragDocX;
        const dropY = eng.dragDocY;
        eng.dragging = false;
        eng.dragDidMove = false;
        setIsDragging(false);
        if (!cancelled) {
          const hit = eng.findFindingAt(dropX, dropY);
          if (hit) {
            selectFinding(hit.id);
            if (sound) playSound("tick", 0.25);
          }
        }
        eng.wake();
        return;
      }

      // Crisp tap on the perched bead: scan when empty, or step to next finding
      if (!cancelled) {
        eng.triggerPulseBump();
        if (resolved.length === 0 && onScan && status !== "scanning") {
          void handleScan();
        } else if (resolved.length > 0) {
          stepFinding(1);
        }
      }
    },
    [resolved.length, onScan, status, handleScan, selectFinding, stepFinding, sound],
  );

  const handleVerify = React.useCallback(
    async (finding: ResolvedFinding) => {
      const nextStatus: FindingStatus = finding.status === "verified" ? "pending" : "verified";
      setVerifyingId(finding.id);
      try {
        await onVerify?.(finding);
        const next = findings.map((f) => (f.id === finding.id ? { ...f, status: nextStatus } : f));
        commitFindings(next);
        if (nextStatus === "verified") {
          if (sound) playSound("success", 0.35);
          setLiveNote(`Verified ${finding.label}`);
        } else {
          setLiveNote(`Unverified ${finding.label}`);
        }
      } finally {
        setVerifyingId(null);
      }
    },
    [findings, onVerify, commitFindings, sound],
  );

  const handleDismiss = React.useCallback(
    async (finding: ResolvedFinding) => {
      await onDismiss?.(finding);
      const curIdx = resolved.findIndex((f) => f.id === finding.id);
      const next = findings.map((f) => (f.id === finding.id ? { ...f, status: "dismissed" as const } : f));
      commitFindings(next);
      const remaining = resolved.filter((f) => f.id !== finding.id);
      if (activeId === finding.id) {
        const fallback = remaining[Math.min(curIdx, remaining.length - 1)]?.id ?? null;
        commitActiveId(fallback);
      }
      if (sound) playSound("drop", 0.3);
      setLiveNote(`Dismissed ${finding.label}`);
    },
    [findings, resolved, activeId, onDismiss, commitFindings, commitActiveId, sound],
  );

  const handleResolveConflict = React.useCallback(
    async (keep: ResolvedFinding, discard: ResolvedFinding) => {
      await onVerify?.(keep);
      await onDismiss?.(discard);
      const next = findings.map((f) => {
        if (f.id === keep.id) return { ...f, status: "verified" as const, conflictsWith: undefined };
        if (f.id === discard.id) return { ...f, status: "dismissed" as const };
        return f;
      });
      commitFindings(next);
      commitActiveId(keep.id);
      if (sound) playSound("success", 0.4);
      setLiveNote(`Kept ${keep.label} and dismissed conflicting clause`);
    },
    [findings, onVerify, onDismiss, commitFindings, commitActiveId, sound],
  );

  /* ── Native Text Selection Capture & Click-Outside-to-Clear Rack-Focus ── */

  const handleDocumentMouseUp = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setSelectionPill(null);
        const target = e.target as HTMLElement | null;
        if (activeId && !target?.closest("mark") && !target?.closest("button")) {
          selectFinding(null);
        }
        return;
      }

      if (!selectable) return;
      const contentEl = contentRef.current;
      const stageEl = stageRef.current;
      if (!contentEl || !stageEl) return;

      const range = sel.getRangeAt(0);
      if (!contentEl.contains(range.startContainer) || !contentEl.contains(range.endContainer)) {
        setSelectionPill(null);
        return;
      }

      const rawText = sel.toString().trim();
      if (rawText.length < 3 || rawText.length > 220) {
        setSelectionPill(null);
        return;
      }

      const startHost = (
        range.startContainer.nodeType === Node.TEXT_NODE ? range.startContainer.parentElement : (range.startContainer as HTMLElement)
      )?.closest("[data-ev-offset]");
      const endHost = (
        range.endContainer.nodeType === Node.TEXT_NODE ? range.endContainer.parentElement : (range.endContainer as HTMLElement)
      )?.closest("[data-ev-offset]");
      if (!startHost || !endHost) return;

      const startBase = Number(startHost.getAttribute("data-ev-offset"));
      const endBase = Number(endHost.getAttribute("data-ev-offset"));
      const gStart = startBase + range.startOffset;
      const gEnd = endBase + range.endOffset;
      if (gEnd <= gStart) return;

      const rects = range.getClientRects();
      const lastRect = rects[rects.length - 1] ?? range.getBoundingClientRect();
      const stageRect = stageEl.getBoundingClientRect();
      const x = clamp(lastRect.left + lastRect.width * 0.5 - stageRect.left, 76, Math.max(76, stageRect.width - 76));
      const y = clamp(lastRect.bottom - stageRect.top + 8, 12, Math.max(12, stageRect.height - 40));

      setSelectionPill({ quote: text.slice(gStart, gEnd).trim(), start: gStart, end: gEnd, x, y });
    },
    [selectable, text, activeId, selectFinding],
  );

  const handleCaptureSelection = React.useCallback(async () => {
    if (!selectionPill) return;
    const draft = { quote: selectionPill.quote, start: selectionPill.start, end: selectionPill.end };
    setSelectionPill(null);
    window.getSelection()?.removeAllRanges();

    const custom = await onAddFinding?.(draft);
    const shortLabel = draft.quote.length > 24 ? `${draft.quote.slice(0, 22).trim()}…` : draft.quote;
    const created: EvidenceFinding =
      custom && typeof custom === "object"
        ? custom
        : {
            id: `user-${userSpanSeq}`,
            quote: draft.quote,
            start: draft.start,
            end: draft.end,
            label: shortLabel,
            category: "Pinned",
            note: "Highlighted directly from the source passage.",
            status: "verified",
          };
    setUserSpanSeq((n) => n + 1);
    const next = [...findings, created];
    commitFindings(next);
    commitActiveId(created.id);

    const eng = engineRef.current;
    const pal = eng.palette;
    const col = pal ? pal.emerald : ([0.06, 0.62, 0.42] as Rgb);
    requestAnimationFrame(() => eng.emitTransferPulse(draft.start, draft.end, col, created.id));
    if (sound) playSound("pop", 0.4);
    setLiveNote(`Added "${created.label}" as evidence`);
  }, [selectionPill, onAddFinding, userSpanSeq, findings, commitFindings, commitActiveId, sound]);

  const handleRootKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Escape" && (activeId || selectionPill)) {
        e.preventDefault();
        setSelectionPill(null);
        selectFinding(null);
      }
    },
    [activeId, selectionPill, selectFinding],
  );

  const headerLabel = React.useMemo(() => {
    if (status === "scanning") return resolved.length > 0 ? "Extracting" : "Reading";
    if (status === "paused") return "Paused";
    if (status === "error") return "Scan interrupted";
    if (conflictCount > 0) return "Conflict detected";
    if (resolved.length > 0 && verifiedCount === resolved.length) return "All verified";
    if (resolved.length > 0) return "Grounded";
    return "Ready";
  }, [status, resolved.length, conflictCount, verifiedCount]);

  const irisTone: "idle" | "primary" | "emerald" | "amber" | "red" =
    status === "error"
      ? "red"
      : conflictCount > 0
        ? "amber"
        : status === "scanning"
          ? "primary"
          : resolved.length > 0 && verifiedCount === resolved.length
            ? "emerald"
            : resolved.length > 0
              ? "primary"
              : "idle";

  const scanButtonStatus: ActionStatus =
    status === "scanning" ? "pending" : status === "error" ? "error" : "idle";

  const activeIndex = activeId ? resolved.findIndex((f) => f.id === activeId) : -1;
  const activeDotColor = activeFinding ? toneColorCss(activeFinding) : undefined;
  const rackFocused = Boolean(activeFinding);
  const orbActive = status === "scanning" || status === "paused" || isDragging;

  return (
    <div ref={visibilityRef} onKeyDown={handleRootKeyDown} className={`@container w-full ${className}`} {...rest}>
      <div className="w-full overflow-clip rounded-[18px] border border-border bg-card text-card-foreground">
        {/* ── Slim Hairline Header with Optical Iris ── */}
        <div className="flex items-center justify-between gap-2 border-b border-border py-2.5 pl-3.5 pr-2.5 @[25rem]:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <HeaderIris scanning={status === "scanning"} tone={irisTone} reduced={reduced} />
            {title && (
              <>
                <span className="truncate text-[13px] font-medium tracking-[-0.01em] text-foreground">{title}</span>
                <span className="hidden text-muted-foreground/40 @[25rem]:inline" aria-hidden="true">/</span>
              </>
            )}
            <span
              className="hidden shrink-0 whitespace-nowrap text-[12.5px] font-medium text-muted-foreground @[25rem]:inline"
              style={status === "scanning" && !reduced ? SHEEN_STYLE : undefined}
            >
              <TextMorph>{headerLabel}</TextMorph>
            </span>
            {resolved.length > 0 && (
              <span className="hidden shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums @[25rem]:inline-flex">
                <NumberRoll value={resolved.length} locales="en-US" />
                <span>{resolved.length === 1 ? "span" : "spans"}</span>
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {status === "scanning" || status === "paused" ? (
              <>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className={`inline-flex h-7 cursor-pointer items-center rounded-full border border-border bg-background px-2.5 text-[12px] font-medium text-foreground hover:bg-muted ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  <TextMorph>{status === "paused" ? "Resume" : "Pause"}</TextMorph>
                </button>
                <button
                  type="button"
                  onClick={handleStopScan}
                  className={`inline-flex h-7 cursor-pointer items-center rounded-full px-2 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  Stop
                </button>
              </>
            ) : (
              onScan && (
                <StatusButton
                  size="sm"
                  variant={resolved.length === 0 ? "primary" : "outline"}
                  status={scanButtonStatus}
                  labels={{
                    idle: resolved.length > 0 ? "Re-scan" : scanLabel,
                    pending: "Scanning",
                    error: "Retry",
                  }}
                  icon={<ScanGlyph />}
                  onClick={handleScan}
                />
              )
            )}
          </div>
        </div>

        {/* ── Editorial Document Viewport + Rack-Focus + Compact 58px WebGL2 Orb & Corner Perch ── */}
        <div ref={stageRef} className="relative h-[288px] @[34rem]:h-[316px] overflow-clip bg-card">
          <div
            ref={scrollRef}
            onMouseUp={handleDocumentMouseUp}
            className="h-full overflow-y-auto py-5 pl-6 pr-6 @[25rem]:py-6 @[25rem]:pr-8 @[34rem]:pl-8 @[34rem]:pr-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div
              ref={contentRef}
              className="space-y-3.5 pb-12 pt-1 text-[13px] leading-[1.72] tracking-[-0.006em] text-foreground/86 @[25rem]:space-y-4 @[25rem]:text-[13.5px] @[25rem]:leading-[1.82]"
            >
              {paragraphs.map((p) => {
                const segs = buildParagraphSegments(p, resolved);
                const hasLitInParagraph =
                  !rackFocused ||
                  segs.some((s) => s.finding && (s.finding.id === activeId || s.finding.id === conflictPair?.id));
                return (
                  <div
                    key={p.index}
                    className="grid grid-cols-[minmax(0,1fr)] @[25rem]:grid-cols-[1.5rem_minmax(0,1fr)] @[25rem]:gap-2.5 @[34rem]:grid-cols-[1.85rem_minmax(0,1fr)] @[34rem]:gap-3"
                  >
                    <span
                      aria-hidden="true"
                      className="hidden select-none pt-[3px] font-mono text-[11px] font-normal @[25rem]:block text-muted-foreground tabular-nums transition-opacity duration-300"
                      style={{ opacity: !rackFocused ? 0.48 : hasLitInParagraph ? 0.72 : 0.18 }}
                    >
                      §{p.index + 1}
                    </span>
                    <p className="m-0 min-w-0">
                      {segs.map((seg) => {
                        if (!seg.finding) {
                          return (
                            <span
                              key={seg.key}
                              data-ev-offset={seg.start}
                              data-ev-heading={seg.isHeading ? "1" : undefined}
                              className={`transition-opacity duration-300 ${seg.isHeading ? "font-semibold text-foreground" : ""}`}
                              style={{ opacity: rackFocused ? 0.28 : 1 }}
                            >
                              {seg.text}
                            </span>
                          );
                        }
                        const f = seg.finding;
                        const isActive = f.id === activeId;
                        const isCounterpart = f.id === conflictPair?.id;
                        const isLit = !rackFocused || isActive || isCounterpart;
                        const color = toneColorCss(f);
                        const isPendingScan = status === "scanning" && !revealedIds[f.id];
                        return (
                          <mark
                            key={seg.key}
                            data-ev-offset={seg.start}
                            data-ev-heading={seg.isHeading ? "1" : undefined}
                            role="button"
                            tabIndex={0}
                            aria-pressed={isActive}
                            aria-label={`${f.label}: ${f.quote}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              selectFinding(isActive ? null : f.id);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                selectFinding(isActive ? null : f.id);
                              }
                            }}
                            className={`cursor-pointer rounded-[2px] px-0 py-[0.5px] [-webkit-box-decoration-break:clone] [box-decoration-break:clone] transition-[background-color,color,box-shadow,opacity] duration-300 ${
                              seg.isHeading ? "font-semibold" : ""
                            } ${INTERACTION_FOCUS}`}
                            style={{
                              opacity: isLit ? 1 : 0.26,
                              backgroundColor: isPendingScan
                                ? "transparent"
                                : `color-mix(in oklch, ${color} ${isActive ? "17%" : isCounterpart ? "13%" : "9%"}, transparent)`,
                              color: isPendingScan ? "inherit" : isActive || isCounterpart ? "var(--foreground)" : "inherit",
                              boxShadow: isPendingScan
                                ? "none"
                                : `inset 0 -1.5px 0 color-mix(in oklch, ${color} ${isActive ? "95%" : isCounterpart ? "72%" : "52%"}, transparent)`,
                            }}
                          >
                            {seg.text}
                          </mark>
                        );
                      })}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Static GPU-composited edge fades */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-card via-card/75 to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-card via-card/88 to-transparent" />

          {/* Left-Gutter Clean 2px Focus Spine (pure GPU translate3d + scaleY; ZERO brackets over text) */}
          <span
            ref={focusSpineRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-[1px] w-[2px] origin-top rounded-full opacity-0 will-change-transform"
          />

          {/* Bottom-Right Magnetic Corner Cradle for the Perched Bead */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute flex h-[30px] w-[30px] items-center justify-center rounded-full border border-border/80 bg-background/85 transition-opacity duration-300"
            style={{ right: PERCH_OFFSET_RIGHT - 15, bottom: PERCH_OFFSET_BOTTOM - 15 }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-border transition-opacity duration-300"
              style={{ opacity: orbActive ? 0.9 : 0 }}
            />
          </div>

          {/* Right-Edge Minimal Scroll & Finding Minimap Rail */}
          <div aria-hidden={minimapTicks.length === 0} className="absolute bottom-3 right-2 top-3 z-10 flex w-3 flex-col items-center">
            <div className="relative h-full w-[2px] rounded-full bg-border/65">
              <div
                ref={scrollThumbRef}
                className="pointer-events-none absolute left-0 w-full rounded-full bg-muted-foreground/35 transition-opacity duration-200"
                style={{ height: "40%", top: "0%" }}
              />
              {minimapTicks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  title={t.label}
                  aria-label={`Jump to ${t.label}`}
                  onClick={() => selectFinding(t.id)}
                  className={`absolute -left-[4px] flex h-3 w-[10px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full ${INTERACTION_FOCUS}`}
                  style={{ top: `${t.topPct}%` }}
                >
                  <span
                    className="block rounded-full transition-transform duration-200"
                    style={{ width: t.active ? 6 : 4, height: t.active ? 6 : 4, backgroundColor: t.color }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Featherweight 2D Overlay: Slow Labelled Cursors + Single Hairline Transfer Pulse + Gutter Conflict Bracket */}
          <canvas ref={overlayCanvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />

          {/* Compact 128x128 WebGL2 Orb Layer (58px active scanning orb <-> 24px perched corner bead; pure GPU translate3d) */}
          <div
            ref={orbWrapRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
            style={{ width: ORB_CANVAS_SIZE, height: ORB_CANVAS_SIZE }}
          >
            <canvas
              ref={orbCanvasRef}
              className="block h-full w-full"
              style={{ opacity: webglReady ? 1 : 0 }}
            />
            {!webglReady && (
              <span
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border bg-primary/80 transition-[width,height] duration-300"
                style={{ width: orbActive ? activeRadius * 2 : PERCH_RADIUS * 2, height: orbActive ? activeRadius * 2 : PERCH_RADIUS * 2 }}
              />
            )}
          </div>

          {/* Interactive Pull-Off-Perch Handle (drag anywhere over document to magnify; release glides cleanly home) */}
          <button
            ref={orbHandleRef}
            type="button"
            title={orbActive ? "Drag to inspect text" : "Drag optical lens over text, or click to inspect"}
            aria-label={
              resolved.length === 0 && onScan
                ? "Optical evidence lens. Click to scan or drag over document to magnify."
                : "Optical evidence lens. Drag over document to magnify or click to step findings."
            }
            onPointerDown={handleOrbPointerDown}
            onPointerMove={handleOrbPointerMove}
            onPointerUp={(e) => finishOrbPointer(e, false)}
            onPointerCancel={(e) => finishOrbPointer(e, true)}
            className={`absolute left-0 top-0 z-20 touch-none rounded-full bg-transparent will-change-transform ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            } ${INTERACTION_FOCUS}`}
            style={{
              width: orbActive ? 64 : 40,
              height: orbActive ? 64 : 40,
            }}
          />

          {/* Native Selection Capture Pill */}
          {selectionPill && (
            <div className="absolute z-30 -translate-x-1/2" style={{ left: selectionPill.x, top: selectionPill.y }}>
              <div className="flex items-center gap-1 rounded-full border border-border bg-popover p-1 text-popover-foreground shadow-[0_1px_2px_rgb(0_0_0/0.06)]">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleCaptureSelection}
                  className={`inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-2.5 text-[11.5px] font-medium text-primary-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  <ScanGlyph />
                  <span>Add evidence</span>
                </button>
                <button
                  type="button"
                  aria-label="Cancel selection"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setSelectionPill(null)}
                  className={`inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground ${INTERACTION_FOCUS}`}
                >
                  <CloseGlyph />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Hairline Findings Dock & Balanced Two-Row Inspector ── */}
        <div className="border-t border-border bg-background/50">
          <div
            ref={railRef}
            role="tablist"
            aria-label="Extracted evidence spans"
            className="flex items-center gap-1 overflow-x-auto py-2 pl-3 pr-8 [mask-image:linear-gradient(to_right,black_calc(100%_-_32px),transparent)] [scrollbar-width:none] @[25rem]:pl-3.5 [&::-webkit-scrollbar]:hidden"
          >
            {resolved.length === 0 ? (
              <span className="px-0.5 text-[12px] text-muted-foreground">
                {status === "scanning"
                  ? "Reading clauses and grounding evidence…"
                  : selectable
                    ? "Run a scan, drag the corner lens, or highlight text to ground evidence."
                    : "Run a scan or drag the corner lens to inspect."}
              </span>
            ) : (
              resolved.map((f, idx) => {
                const isActive = f.id === activeId;
                const dotColor = toneColorCss(f);
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    data-ev-pill={f.id}
                    aria-selected={isActive}
                    onClick={() => selectFinding(isActive ? null : f.id)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowRight") {
                        e.preventDefault();
                        selectFinding(resolved[(idx + 1) % resolved.length].id);
                      } else if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        selectFinding(resolved[(idx - 1 + resolved.length) % resolved.length].id);
                      } else if (e.key === "Home") {
                        e.preventDefault();
                        selectFinding(resolved[0].id);
                      } else if (e.key === "End") {
                        e.preventDefault();
                        selectFinding(resolved[resolved.length - 1].id);
                      }
                    }}
                    className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium transition-colors duration-200 ${
                      isActive ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                    } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <span
                      data-ev-dot={f.id}
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: dotColor }}
                      aria-hidden="true"
                    />
                    <span className="max-w-[155px] truncate">{f.label}</span>
                    {f.status === "verified" && (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        <CheckGlyph drawn reduced={reduced} />
                      </span>
                    )}
                    {f.status === "conflict" && (
                      <span className="text-[10.5px] font-semibold text-amber-600 dark:text-amber-400" aria-label="Conflict">
                        !
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div
            className="grid transition-[grid-template-rows,opacity] duration-300"
            style={{
              gridTemplateRows: activeFinding ? "1fr" : "0fr",
              opacity: activeFinding ? 1 : 0,
              transitionTimingFunction: EASE_OUT,
              pointerEvents: activeFinding ? "auto" : "none",
            }}
            aria-hidden={!activeFinding}
          >
            <div className="min-h-0 min-w-0 overflow-clip">
              {activeFinding && (
                <div className="space-y-2 border-t border-border px-3.5 py-2.5 @[25rem]:px-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[12px]">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: activeDotColor }} aria-hidden="true" />
                      <span className="min-w-0 truncate font-medium text-foreground">{activeFinding.label}</span>
                      {activeFinding.category && <span className="hidden text-muted-foreground @[25rem]:inline">· {activeFinding.category}</span>}
                      {activeFinding.confidence !== undefined && (
                        <span className="hidden font-mono text-[11px] text-muted-foreground tabular-nums @[25rem]:inline">
                          · <NumberRoll value={Math.round(activeFinding.confidence * 100)} suffix="%" locales="en-US" />
                        </span>
                      )}
                      {activeFinding.status === "conflict" && (
                        <span className="shrink-0 text-[11.5px] font-medium text-amber-600 dark:text-amber-400">
                          · <span className="@[25rem]:hidden">Conflict</span>
                          <span className="hidden @[25rem]:inline">Contradicts source</span>
                        </span>
                      )}
                    </div>

                    {resolved.length > 1 && (
                      <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-background p-0.5">
                        <button
                          type="button"
                          aria-label="Previous finding"
                          onClick={() => stepFinding(-1)}
                          className={`inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground ${INTERACTION_FOCUS}`}
                        >
                          <ChevronGlyph dir="left" />
                        </button>
                        <span className="px-1 font-mono text-[11px] text-muted-foreground tabular-nums">
                          <NumberRoll value={activeIndex + 1} locales="en-US" />
                          <span>/{resolved.length}</span>
                        </span>
                        <button
                          type="button"
                          aria-label="Next finding"
                          onClick={() => stepFinding(1)}
                          className={`inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground ${INTERACTION_FOCUS}`}
                        >
                          <ChevronGlyph dir="right" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 @[32rem]:flex-row @[32rem]:items-center @[32rem]:justify-between">
                    {activeFinding.note ? (
                      <p className="m-0 min-w-0 flex-1 text-[12.5px] leading-[1.45] text-muted-foreground">{activeFinding.note}</p>
                    ) : (
                      <span className="flex-1" />
                    )}

                    <div className="flex shrink-0 items-center gap-1.5">
                      {conflictPair && activeFinding.status === "conflict" && (
                        <>
                          <button
                            type="button"
                            onClick={() => selectFinding(conflictPair.id)}
                            className={`inline-flex h-7 cursor-pointer items-center rounded-full border border-border bg-background px-2.5 text-[12px] font-medium text-foreground hover:bg-muted ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                          >
                            <span className="@[25rem]:hidden">Jump</span>
                            <span className="hidden @[25rem]:inline">Jump to conflict</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveConflict(activeFinding, conflictPair)}
                            className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-primary px-2.5 text-[12px] font-medium text-primary-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                          >
                            <CheckGlyph drawn reduced={reduced} />
                            <span>Keep this</span>
                          </button>
                        </>
                      )}

                      {activeFinding.status !== "conflict" && (
                        <button
                          type="button"
                          disabled={verifyingId === activeFinding.id}
                          onClick={() => handleVerify(activeFinding)}
                          className={`inline-flex h-7 cursor-pointer items-center rounded-full border border-border px-2.5 text-[12px] font-medium transition-colors disabled:cursor-default ${
                            activeFinding.status === "verified"
                              ? "bg-muted text-emerald-600 dark:text-emerald-400"
                              : "bg-background text-foreground hover:bg-muted"
                          } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                        >
                          <span
                            className="grid transition-[grid-template-columns,opacity] duration-300"
                            style={{
                              gridTemplateColumns: activeFinding.status === "verified" ? "1fr" : "0fr",
                              opacity: activeFinding.status === "verified" ? 1 : 0,
                              transitionTimingFunction: EASE_OUT,
                            }}
                          >
                            <span className="flex min-w-0 items-center overflow-clip">
                              <span className="pr-1">
                                <CheckGlyph drawn={activeFinding.status === "verified"} reduced={reduced} />
                              </span>
                            </span>
                          </span>
                          <TextMorph>{activeFinding.status === "verified" ? "Verified" : "Verify"}</TextMorph>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDismiss(activeFinding)}
                        aria-label={`Dismiss ${activeFinding.label}`}
                        className={`inline-flex h-7 cursor-pointer items-center rounded-full px-2 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="sr-only" role="status" aria-live="polite">
        {liveNote}
      </div>
    </div>
  );
}
