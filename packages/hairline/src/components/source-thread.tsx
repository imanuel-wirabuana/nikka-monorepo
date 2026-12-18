// Hairline UI · source-thread · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { createSpring, EASE_OUT, INTERACTION_FOCUS, INTERACTION_PRESS, useInteractionReducedMotion } from "./ui-interaction-motion";
import {
  checkGrounding,
  type SourceCitation,
  type FigureExtractor,
  type GroundedCitation,
  type GroundedSentence,
  type GroundingReport,
  type GroundingStatus,
} from "./source-thread-check";

export type { SourceCitation, Figure, FigureExtractor, GroundedCitation, GroundedSentence, GroundingReport, GroundingStatus, PlacedFigure } from "./source-thread-check";

export type SourceThreadProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /** The AI answer, rendered however your app renders it (markdown, rich text, plain paragraphs). */
  answer: React.ReactNode;
  /** The source document, rendered however your app renders it. */
  source: React.ReactNode;
  /** What your model API returned: for each citation, the part of the answer it backs and the passage it quoted. */
  citations: readonly SourceCitation[];
  /** Name of the source, shown over it. */
  sourceTitle?: string;
  /** The sentence being checked (its index in the report), or null. */
  activeSentence?: number | null;
  defaultActiveSentence?: number | null;
  onActiveSentenceChange?: (index: number | null, sentence: GroundedSentence | null) => void;
  /** Called with the full check whenever the answer, the source or the citations change. */
  onReport?: (report: GroundingReport) => void;
  /** What counts as a figure when the answer is checked against the passage. */
  figures?: FigureExtractor;
  /** Locale for sentence splitting. */
  locale?: string;
};

/* ---------------------------------------------------------------------------------------------------------------- */
/* Rendered text as one string, and back                                                                            */
/* ---------------------------------------------------------------------------------------------------------------- */

type TextSeg = { node: Text; start: number; end: number };
type TextIndex = { text: string; segs: TextSeg[] };
const EMPTY_INDEX: TextIndex = { text: "", segs: [] };

const BLOCK_TAGS = new Set([
  "ADDRESS", "ARTICLE", "ASIDE", "BLOCKQUOTE", "DD", "DETAILS", "DIV", "DL", "DT", "FIGCAPTION", "FIGURE", "FOOTER", "H1", "H2", "H3",
  "H4", "H5", "H6", "HEADER", "HR", "LI", "MAIN", "NAV", "OL", "P", "PRE", "SECTION", "SUMMARY", "TABLE", "TD", "TH", "TR", "UL",
]);

function blockOf(node: Node, root: Element): Element {
  let el = node.parentElement;
  while (el && el !== root && !BLOCK_TAGS.has(el.tagName)) el = el.parentElement;
  return el ?? root;
}

/** The text of `root` as the reader sees it, with a line break between blocks, and where each text node sits in it. */
function indexText(root: HTMLElement): TextIndex {
  let text = "";
  const segs: TextSeg[] = [];
  let block: Element | null = null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      const el = node as Element;
      if (el.tagName === "SCRIPT" || el.tagName === "STYLE" || el.tagName === "TEMPLATE" || el.hasAttribute("data-source-skip")) return NodeFilter.FILTER_REJECT;
      return el.tagName === "BR" ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    },
  });
  const lineBreak = () => {
    if (text && !text.endsWith("\n")) text += "\n";
  };
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType !== Node.TEXT_NODE) {
      lineBreak();
      continue;
    }
    const data = (node as Text).data;
    if (!data) continue;
    const owner = blockOf(node, root);
    if (owner !== block) {
      if (block) lineBreak();
      block = owner;
    }
    segs.push({ node: node as Text, start: text.length, end: text.length + data.length });
    text += data;
  }
  return { text, segs };
}

/** The text node and offset for a position in the index. A position in a gap between blocks moves to the nearer edge. */
function pointAt(segs: TextSeg[], offset: number, isEnd: boolean): [Text, number] | null {
  let lo = 0;
  let hi = segs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const seg = segs[mid];
    if (isEnd ? offset > seg.end : offset >= seg.end) lo = mid + 1;
    else if (isEnd ? offset <= seg.start : offset < seg.start) hi = mid - 1;
    else return [seg.node, offset - seg.start];
  }
  if (isEnd) return hi >= 0 ? [segs[hi].node, segs[hi].node.data.length] : null;
  return lo < segs.length ? [segs[lo].node, 0] : null;
}

function rangeOf(index: TextIndex, start: number, end: number): Range | null {
  if (end <= start) return null;
  const a = pointAt(index.segs, start, false);
  const b = pointAt(index.segs, end, true);
  if (!a || !b) return null;
  try {
    const range = document.createRange();
    range.setStart(a[0], a[1]);
    range.setEnd(b[0], b[1]);
    return range.collapsed ? null : range;
  } catch {
    // The text changed since it was indexed (a streamed token); the next measure fixes it.
    return null;
  }
}

/** One range per word (with the space after it), so a highlight laid word by word has no gaps. */
function wordRanges(index: TextIndex, start: number, end: number): Range[] {
  const out: Range[] = [];
  for (const match of index.text.slice(start, end).matchAll(/\S+\s*/g)) {
    const from = start + match.index;
    const range = rangeOf(index, from, Math.min(end, from + match[0].length));
    if (range) out.push(range);
  }
  return out;
}

/* ---------------------------------------------------------------------------------------------------------------- */
/* Highlights: painted over the app's own text, without touching its markup                                         */
/* ---------------------------------------------------------------------------------------------------------------- */

const HIGHLIGHTS = ["hover", "claim", "dim1", "dim2", "dim3", "ok", "off", "fig"] as const;
type HighlightName = (typeof HIGHLIGHTS)[number];
const PRIORITY: Record<HighlightName, number> = { hover: 0, claim: 1, dim1: 0, dim2: 0, dim3: 0, ok: 1, off: 1, fig: 2 };

const EMERALD = "var(--color-emerald-500,oklch(69.6% 0.17 162.48))";
const AMBER = "var(--color-amber-500,oklch(76.9% 0.188 70.08))";
const fade = (percent: number) => `color-mix(in oklab,var(--foreground) ${percent}%,transparent)`;

const highlightCss = (p: string) =>
  [
    `::highlight(${p}-hover){background-color:var(--muted)}`,
    `::highlight(${p}-claim){background-color:var(--muted);color:var(--foreground)}`,
    `::highlight(${p}-dim1){color:${fade(66)}}`,
    `::highlight(${p}-dim2){color:${fade(46)}}`,
    `::highlight(${p}-dim3){color:${fade(32)}}`,
    `::highlight(${p}-ok){color:var(--foreground);background-color:color-mix(in oklab,${EMERALD} 20%,transparent)}`,
    `::highlight(${p}-off){color:var(--foreground);background-color:color-mix(in oklab,${AMBER} 20%,transparent)}`,
    `::highlight(${p}-fig){color:var(--color-amber-700,oklch(55.5% 0.163 48.998));background-color:color-mix(in oklab,${AMBER} 30%,transparent)}`,
    `.dark ::highlight(${p}-fig){color:var(--color-amber-300,oklch(87.9% 0.169 91.605))}`,
  ].join("\n");

const canHighlight = () => typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";

/* ---------------------------------------------------------------------------------------------------------------- */
/* The engine: measures, paints the thread and the highlights, owns the scroll spring. React only draws the marks.   */
/* ---------------------------------------------------------------------------------------------------------------- */

type Mark = { index: number; top: number; height: number; status: GroundingStatus };
type Layout = { report: GroundingReport | null; marks: Mark[]; laneX: number; wide: boolean; sig: string };
const EMPTY_LAYOUT: Layout = { report: null, marks: [], laneX: 0, wide: false, sig: "" };
type Box = { left: number; top: number; right: number; bottom: number };

type EngineElements = {
  root: HTMLDivElement;
  answerCol: HTMLDivElement;
  answer: HTMLDivElement;
  source: HTMLDivElement;
  scroller: HTMLDivElement;
  threadGroup: SVGGElement;
  path: SVGPathElement;
  dot: SVGCircleElement;
};
type EngineInputs = { citations: readonly SourceCitation[]; figures?: FigureExtractor; locale?: string; reduced: boolean };

const SCROLL_SPRING = { stiffness: 210, damping: 29 };
const REAIM_SPRING = { stiffness: 260, damping: 32 };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function createEngine(el: EngineElements, prefix: string, read: () => EngineInputs, commit: (layout: Layout) => void) {
  let answerIndex = EMPTY_INDEX;
  let sourceIndex = EMPTY_INDEX;
  let answerDirty = true;
  let sourceDirty = true;
  let report: GroundingReport | null = null;
  let sentenceRanges: (Range | null)[] = [];
  let lines: Box[][] = [];
  let marks: Mark[] = [];
  let geo = { laneX: 0, wide: false, scrollerTop: 0, scrollerHeight: 0, endX: 0 };
  let shown: { active: number | null; cursor: number } = { active: null, cursor: 0 };
  let thread = { visible: false, startY: 0, quoteY: 0 };
  let painted = { y1: 0, y2: 0 };
  let scrollTop = el.scroller.scrollTop;
  let driving = false;
  let hoverIndex = -1;
  let dimLevel = 0;
  let dimRanges: Range[] = [];
  let measureFrame = 0;
  let waveFrame = 0;
  let pointerBox: DOMRect | null = null;
  const timers = new Set<number>();

  const highlights = {} as Record<HighlightName, Highlight>;
  if (canHighlight()) {
    for (const name of HIGHLIGHTS) {
      const highlight = new Highlight();
      highlight.priority = PRIORITY[name];
      highlights[name] = highlight;
      CSS.highlights.set(`${prefix}-${name}`, highlight);
    }
  }
  const hl = (name: HighlightName) => highlights[name] as Highlight | undefined;
  const fill = (name: HighlightName, ranges: (Range | null)[]) => {
    const highlight = hl(name);
    if (!highlight) return;
    highlight.clear();
    for (const range of ranges) if (range) highlight.add(range);
  };
  const later = (ms: number, run: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      run();
    }, ms);
    timers.add(id);
  };
  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
  };

  /* Thread ----------------------------------------------------------------------------------------------------- */

  const paint = () => {
    if (driving) {
      const next = scrollSpring.get();
      el.scroller.scrollTop = next;
      scrollTop = next;
      if (next === scrollSpring.getTarget() && scrollSpring.getVelocity() === 0) driving = false;
    }
    if (!thread.visible) return;
    const x1 = geo.wide ? geo.laneX + 3 : geo.laneX;
    const y1 = thread.startY + startOffset.get();
    const lo = geo.scrollerTop + 12;
    const hi = geo.scrollerTop + geo.scrollerHeight - 12;
    const raw = thread.quoteY - scrollTop + geo.scrollerTop;
    const y2 = clamp(raw, lo, hi) + endOffset.get();
    const x2 = geo.endX;
    const mid = (x1 + x2) / 2;
    el.path.setAttribute("d", geo.wide ? `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}` : `M${x1} ${y1}L${x2} ${y2}`);
    el.dot.setAttribute("cx", String(x2));
    el.dot.setAttribute("cy", String(y2));
    // A passage scrolled out of view keeps its thread, pinned to the edge and faint.
    el.threadGroup.style.opacity = raw < lo - 4 || raw > hi + 4 ? "0.35" : "1";
    painted = { y1, y2 };
  };
  const scrollSpring = createSpring(scrollTop, SCROLL_SPRING, paint, 0.5);
  const startOffset = createSpring(0, REAIM_SPRING, paint, 0.1);
  const endOffset = createSpring(0, REAIM_SPRING, paint, 0.1);

  el.path.style.strokeDashoffset = "1";
  el.dot.style.opacity = "0";

  const showThread = (animate: boolean) => {
    el.path.getAnimations().forEach((a) => a.cancel());
    el.dot.getAnimations().forEach((a) => a.cancel());
    el.path.style.strokeDashoffset = "0";
    el.dot.style.opacity = "1";
    if (!animate) return;
    el.path.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 520, easing: EASE_OUT });
    el.dot.animate([{ opacity: 0, transform: "scale(0.3)" }, { opacity: 1, transform: "scale(1)" }], { duration: 260, delay: 360, easing: EASE_OUT, fill: "backwards" });
  };
  const hideThread = (animate: boolean) => {
    if (!thread.visible) return;
    thread.visible = false;
    el.path.style.strokeDashoffset = "1";
    el.dot.style.opacity = "0";
    if (!animate) return;
    // Draws back into the sentence it came from.
    el.path.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 1 }], { duration: 220, easing: "cubic-bezier(0.4, 0, 1, 1)" });
    el.dot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 });
  };

  /* Dimming the rest of the source, in three quick steps so it reads as a fade --------------------------------- */

  const showDim = (level: number) => {
    (["dim1", "dim2", "dim3"] as const).forEach((name, i) => fill(name, i === level - 1 ? dimRanges : []));
    dimLevel = level;
  };
  const dimTo = (ranges: Range[] | null, animate: boolean) => {
    if (ranges) {
      dimRanges = ranges;
      if (!animate || dimLevel === 3) return showDim(3);
      showDim(Math.max(1, dimLevel));
      later(55, () => showDim(2));
      later(110, () => showDim(3));
      return;
    }
    if (!dimLevel) return;
    if (!animate) return showDim(0);
    showDim(2);
    later(55, () => showDim(1));
    later(110, () => showDim(0));
  };

  /* The passage lights up word by word, in reading order ------------------------------------------------------- */

  const lightUp = (name: "ok" | "off", words: Range[], animate: boolean) => {
    cancelAnimationFrame(waveFrame);
    fill("ok", []);
    fill("off", []);
    const highlight = hl(name);
    if (!highlight) return;
    if (!animate) return words.forEach((word) => highlight.add(word));
    const per = Math.min(24, 460 / Math.max(1, words.length));
    let start = -1;
    let added = 0;
    const step = (now: number) => {
      if (start < 0) start = now + 130;
      const due = Math.min(words.length, Math.floor((now - start) / per) + 1);
      while (added < due) highlight.add(words[added++]);
      if (added < words.length) waveFrame = requestAnimationFrame(step);
    };
    waveFrame = requestAnimationFrame(step);
  };

  /* Measure ---------------------------------------------------------------------------------------------------- */

  const measure = () => {
    const { citations, figures, locale } = read();
    if (answerDirty) answerIndex = indexText(el.answer);
    if (sourceDirty) sourceIndex = indexText(el.source);
    answerDirty = sourceDirty = false;
    report = checkGrounding(answerIndex.text, sourceIndex.text, citations, { figures, locale });

    const rootBox = el.root.getBoundingClientRect();
    pointerBox = rootBox;
    const relative = (b: DOMRect): Box => ({ left: b.left - rootBox.left, top: b.top - rootBox.top, right: b.right - rootBox.left, bottom: b.bottom - rootBox.top });
    sentenceRanges = report.sentences.map((s) => rangeOf(answerIndex, s.start, s.end));
    lines = sentenceRanges.map((range) => (range ? Array.from(range.getClientRects()).filter((b) => b.width > 0.5 && b.height > 0.5).map(relative) : []));

    marks = report.sentences.map((s, i) => {
      const own = lines[i];
      const top = own.length ? Math.min(...own.map((b) => b.top)) : 0;
      const bottom = own.length ? Math.max(...own.map((b) => b.bottom)) : 0;
      return { index: i, top, height: bottom - top, status: s.status };
    });
    // Two sentences that share a line split it between their marks.
    for (let i = 1; i < marks.length; i++) {
      const prev = marks[i - 1];
      const next = marks[i];
      if (!next.height || !prev.height || next.top >= prev.top + prev.height) continue;
      const cut = (next.top + prev.top + prev.height) / 2;
      prev.height = Math.max(4, cut - 1.5 - prev.top);
      const bottom = next.top + next.height;
      next.top = cut + 1.5;
      next.height = Math.max(4, bottom - next.top);
    }

    const col = relative(el.answerCol.getBoundingClientRect());
    const scroller = relative(el.scroller.getBoundingClientRect());
    const text = relative(el.source.getBoundingClientRect());
    const wide = scroller.top < col.bottom - 1 && scroller.left > col.right - 1;
    const laneX = Math.round(wide ? col.right + 12 : col.right - 11);
    geo = { laneX, wide, scrollerTop: scroller.top, scrollerHeight: scroller.bottom - scroller.top, endX: wide ? text.left - 7 : laneX };

    const round = (n: number) => Math.round(n * 2) / 2;
    const sig = JSON.stringify([
      marks.map((m) => [m.status, round(m.top), round(m.height)]),
      report.sentences.map((s) => [s.citations, s.offFigures.length, s.end]),
      report.citations.map((c) => [c.id, c.quoteStart]),
      [laneX, wide, round(geo.scrollerTop), round(geo.scrollerHeight), round(geo.endX)],
    ]);
    commit({ report, marks, laneX, wide, sig });
  };
  const schedule = () => {
    if (!measureFrame) measureFrame = requestAnimationFrame(() => {
      measureFrame = 0;
      measure();
    });
  };

  /* Apply the checked sentence --------------------------------------------------------------------------------- */

  const apply = (active: number | null, cursor: number) => {
    const { reduced } = read();
    const changed = shown.active !== active || shown.cursor !== cursor;
    const animate = changed && !reduced;
    shown = { active, cursor };
    if (changed) clearTimers();
    cancelAnimationFrame(waveFrame);

    const sentence = active == null || !report ? undefined : report.sentences[active];
    fill("claim", sentence ? [sentenceRanges[sentence.index]] : []);
    fill("fig", []);
    if (sentence) setHover(-1);
    if (!sentence || !report) {
      fill("ok", []);
      fill("off", []);
      dimTo(null, animate);
      hideThread(animate);
      return;
    }

    const id = sentence.citations.length ? sentence.citations[cursor % sentence.citations.length] : undefined;
    const citation: GroundedCitation | undefined = report.citations.find((c) => c.id === id);
    const quote = citation && citation.quoteStart >= 0 ? rangeOf(sourceIndex, citation.quoteStart, citation.quoteEnd) : null;
    if (!citation || !quote) {
      fill("ok", []);
      fill("off", []);
      dimTo(null, animate);
      hideThread(animate);
      return;
    }

    // Figures that disagree, on both sides.
    if (sentence.status === "mismatch") {
      const said = new Set(sentence.figures.map((f) => f.value));
      fill("fig", [
        ...sentence.offFigures.map((f) => rangeOf(answerIndex, f.index, f.index + f.length)),
        ...citation.figures.filter((f) => !said.has(f.value)).map((f) => rangeOf(sourceIndex, f.index, f.index + f.length)),
      ]);
    }
    dimTo(
      [rangeOf(sourceIndex, 0, citation.quoteStart), rangeOf(sourceIndex, citation.quoteEnd, sourceIndex.text.length)].filter((r): r is Range => !!r),
      animate,
    );
    lightUp(sentence.status === "mismatch" ? "off" : "ok", wordRanges(sourceIndex, citation.quoteStart, citation.quoteEnd), animate);

    // Where the passage is, in the scroller's own coordinates.
    const scrollerBox = el.scroller.getBoundingClientRect();
    const first = quote.getClientRects()[0] ?? quote.getBoundingClientRect();
    const quoteY = first.top - scrollerBox.top + el.scroller.scrollTop + first.height / 2;
    const mark = marks[sentence.index];
    const startY = geo.wide ? mark.top + mark.height / 2 : mark.top + mark.height + 3;

    if (!changed) {
      // Same sentence, new layout: follow it without moving the reader's scroll.
      const wasHidden = !thread.visible;
      thread = { visible: true, startY, quoteY };
      if (!driving) scrollTop = el.scroller.scrollTop;
      paint();
      if (wasHidden) showThread(false);
      return;
    }

    const view = el.scroller.clientHeight;
    const wanted = geo.wide ? clamp(startY - geo.scrollerTop, 40, view - 40) : view * 0.36;
    const target = clamp(quoteY - wanted, 0, Math.max(0, el.scroller.scrollHeight - view));
    const wasVisible = thread.visible;
    const before = painted;
    thread = { visible: true, startY, quoteY };

    if (reduced) {
      driving = false;
      scrollSpring.jump(target);
      el.scroller.scrollTop = target;
      scrollTop = target;
      startOffset.jump(0);
      endOffset.jump(0);
      paint();
      showThread(false);
      return;
    }

    scrollTop = el.scroller.scrollTop;
    scrollSpring.jump(scrollTop);
    driving = true;
    scrollSpring.set(target);
    if (wasVisible) {
      // Re-aim: both ends glide from where they are to the new sentence and passage.
      startOffset.jump(0);
      endOffset.jump(0);
      paint();
      startOffset.jump(before.y1 - painted.y1);
      endOffset.jump(before.y2 - painted.y2);
      startOffset.set(0);
      endOffset.set(0);
      showThread(false);
    } else {
      startOffset.jump(0);
      endOffset.jump(0);
      paint();
      showThread(true);
    }
  };

  /* Pointer ---------------------------------------------------------------------------------------------------- */

  const setHover = (index: number) => {
    if (index === hoverIndex) return;
    hoverIndex = index;
    fill("hover", index >= 0 && index !== shown.active ? [sentenceRanges[index]] : []);
    el.answerCol.style.cursor = index >= 0 ? "pointer" : "";
  };
  const sentenceAt = (clientX: number, clientY: number) => {
    if (!pointerBox) pointerBox = el.root.getBoundingClientRect();
    const x = clientX - pointerBox.left;
    const y = clientY - pointerBox.top;
    for (let i = 0; i < lines.length; i++) {
      for (const b of lines[i]) if (x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 4 && y <= b.bottom + 4) return i;
    }
    return -1;
  };

  /* Wiring ----------------------------------------------------------------------------------------------------- */

  const onScroll = () => {
    if (driving) return;
    scrollTop = el.scroller.scrollTop;
    paint();
  };
  // The reader's own scroll wins over the glide.
  const takeOver = () => {
    if (!driving) return;
    driving = false;
    scrollSpring.stop();
  };
  const forgetBox = () => {
    pointerBox = null;
  };
  el.scroller.addEventListener("scroll", onScroll, { passive: true });
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"] as const) el.scroller.addEventListener(type, takeOver, { passive: true });
  window.addEventListener("scroll", forgetBox, { passive: true, capture: true });

  const resize = new ResizeObserver(schedule);
  for (const node of [el.root, el.answer, el.source, el.scroller]) resize.observe(node);
  const answerWatch = new MutationObserver(() => {
    answerDirty = true;
    schedule();
  });
  answerWatch.observe(el.answer, { subtree: true, childList: true, characterData: true });
  const sourceWatch = new MutationObserver(() => {
    sourceDirty = true;
    schedule();
  });
  sourceWatch.observe(el.source, { subtree: true, childList: true, characterData: true });
  document.fonts?.addEventListener("loadingdone", schedule);
  schedule();

  return {
    schedule,
    apply,
    setHover,
    sentenceAt,
    destroy() {
      cancelAnimationFrame(measureFrame);
      cancelAnimationFrame(waveFrame);
      clearTimers();
      scrollSpring.stop();
      startOffset.stop();
      endOffset.stop();
      resize.disconnect();
      answerWatch.disconnect();
      sourceWatch.disconnect();
      document.fonts?.removeEventListener("loadingdone", schedule);
      el.scroller.removeEventListener("scroll", onScroll);
      for (const type of ["wheel", "touchstart", "pointerdown", "keydown"] as const) el.scroller.removeEventListener(type, takeOver);
      window.removeEventListener("scroll", forgetBox, { capture: true });
      if (canHighlight()) for (const name of HIGHLIGHTS) CSS.highlights.delete(`${prefix}-${name}`);
    },
  };
}
type Engine = ReturnType<typeof createEngine>;

/* ---------------------------------------------------------------------------------------------------------------- */
/* Pieces                                                                                                            */
/* ---------------------------------------------------------------------------------------------------------------- */

const STATUS_LABEL: Record<GroundingStatus, string> = {
  backed: "found in the source",
  mismatch: "a figure differs from the source",
  missing: "its quote isn't in the source",
  uncited: "no source cited",
};

/** Solid when backed, dashed when a figure is off, hollow when nothing in the source stands behind it. */
const BAR: Record<GroundingStatus, string> = {
  backed: "bg-emerald-500 dark:bg-emerald-400",
  mismatch: "text-amber-500 dark:text-amber-400 [background:repeating-linear-gradient(to_bottom,currentColor_0_4px,transparent_4px_7px)]",
  missing: "border border-red-500 dark:border-red-400",
  uncited: "border border-[color-mix(in_oklab,var(--foreground)_30%,var(--border))]",
};
const DOT: Record<GroundingStatus, string> = {
  backed: "bg-emerald-500 dark:bg-emerald-400",
  mismatch: "bg-amber-500 dark:bg-amber-400",
  missing: "bg-red-500 dark:bg-red-400",
  uncited: "border border-[color-mix(in_oklab,var(--foreground)_35%,var(--border))]",
};
const THREAD = {
  backed: "stroke-emerald-500 dark:stroke-emerald-400",
  mismatch: "stroke-amber-500 dark:stroke-amber-400",
};
const THREAD_DOT = {
  backed: "fill-emerald-500 dark:fill-emerald-400",
  mismatch: "fill-amber-500 dark:fill-amber-400",
};

function DocGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true">
      <path d="M4 1.75h5.25L12.5 5v8.25a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1V2.75a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M9 2v3.25h3.25M5.5 8.25h5M5.5 10.75h3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type Line = { id: string; node: React.ReactNode };

/** One line of text that lifts the old line out through a blur as the new one settles in. */
function SwapLine({ id, reduced, children }: { id: string; reduced: boolean; children: React.ReactNode }) {
  const [current, setCurrent] = React.useState<Line>({ id, node: children });
  const [leaving, setLeaving] = React.useState<Line[]>([]);
  if (current.id !== id) {
    setCurrent({ id, node: children });
    setLeaving(reduced ? [] : (list) => [...list.filter((l) => l.id !== id), current].slice(-2));
  }
  return (
    <div className="relative h-full min-w-0">
      {leaving.map((line) => (
        <SwapLayer key={line.id} id={line.id} out reduced={reduced} remove={setLeaving}>
          {line.node}
        </SwapLayer>
      ))}
      <SwapLayer key={id} id={id} reduced={reduced} remove={setLeaving}>
        {children}
      </SwapLayer>
    </div>
  );
}

function SwapLayer({ id, out = false, reduced, remove, children }: { id: string; out?: boolean; reduced: boolean; remove: React.Dispatch<React.SetStateAction<Line[]>>; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const first = React.useRef(true);
  React.useLayoutEffect(() => {
    const node = ref.current;
    const isFirst = first.current;
    first.current = false;
    if (!node || reduced || (isFirst && !out && node.parentElement?.childElementCount === 1)) return;
    const animation = out
      ? node.animate([{ opacity: 1, transform: "none", filter: "blur(0px)" }, { opacity: 0, transform: "translateY(-6px)", filter: "blur(4px)" }], { duration: 170, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" })
      : node.animate([{ opacity: 0, transform: "translateY(6px)", filter: "blur(4px)" }, { opacity: 1, transform: "none", filter: "blur(0px)" }], { duration: 320, delay: 90, easing: EASE_OUT, fill: "backwards" });
    if (out) animation.onfinish = () => remove((list) => list.filter((l) => l.id !== id));
    return () => animation.cancel();
  }, [id, out, reduced, remove]);
  return (
    <div ref={ref} aria-hidden={out || undefined} className={`absolute inset-0 flex min-w-0 items-center gap-2 ${out ? "pointer-events-none" : ""}`}>
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------------------------- */
/* SourceThread                                                                                                      */
/* ---------------------------------------------------------------------------------------------------------------- */

export function SourceThread({
  answer,
  source,
  citations,
  sourceTitle = "Source",
  activeSentence,
  defaultActiveSentence = null,
  onActiveSentenceChange,
  onReport,
  figures,
  locale,
  className = "",
  onKeyDown,
  ...rest
}: SourceThreadProps) {
  const reduced = useInteractionReducedMotion();
  const uid = React.useId();
  const prefix = `el-${uid.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const css = React.useMemo(() => highlightCss(prefix), [prefix]);

  const [innerActive, setInnerActive] = React.useState<number | null>(defaultActiveSentence);
  const active = activeSentence !== undefined ? activeSentence : innerActive;
  const [cursor, setCursor] = React.useState(0);
  const [layout, setLayout] = React.useState<Layout>(EMPTY_LAYOUT);
  const report = layout.report;

  const rootRef = React.useRef<HTMLDivElement>(null);
  const answerColRef = React.useRef<HTMLDivElement>(null);
  const answerRef = React.useRef<HTMLDivElement>(null);
  const sourceRef = React.useRef<HTMLDivElement>(null);
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const groupRef = React.useRef<SVGGElement>(null);
  const pathRef = React.useRef<SVGPathElement>(null);
  const dotRef = React.useRef<SVGCircleElement>(null);
  const markRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const engineRef = React.useRef<Engine | null>(null);
  const inputsRef = React.useRef<EngineInputs>({ citations, figures, locale, reduced });
  const onReportRef = React.useRef(onReport);

  React.useLayoutEffect(() => {
    inputsRef.current = { citations, figures, locale, reduced };
    onReportRef.current = onReport;
  });

  React.useLayoutEffect(() => {
    const [root, answerCol, answerEl, sourceEl, scroller, threadGroup, path, dot] = [rootRef.current, answerColRef.current, answerRef.current, sourceRef.current, scrollerRef.current, groupRef.current, pathRef.current, dotRef.current];
    if (!root || !answerCol || !answerEl || !sourceEl || !scroller || !threadGroup || !path || !dot) return;
    const engine = createEngine({ root, answerCol, answer: answerEl, source: sourceEl, scroller, threadGroup, path, dot }, prefix, () => inputsRef.current, (next) =>
      setLayout((prev) => (prev.sig === next.sig ? prev : next)),
    );
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [prefix]);

  // New citations or extraction rules: check again.
  const citationsKey = React.useMemo(() => JSON.stringify(citations), [citations]);
  React.useEffect(() => {
    engineRef.current?.schedule();
  }, [citationsKey, figures, locale]);

  React.useEffect(() => {
    engineRef.current?.apply(report ? active : null, cursor);
  }, [report, layout.sig, active, cursor, reduced]);

  React.useEffect(() => {
    if (report) onReportRef.current?.(report);
  }, [report]);

  const sentences = report?.sentences ?? [];
  const current = active == null ? undefined : sentences[active];

  const select = (index: number | null, nextCursor = 0) => {
    setCursor(nextCursor);
    if (activeSentence === undefined) setInnerActive(index);
    onActiveSentenceChange?.(index, index == null ? null : (sentences[index] ?? null));
  };
  const toggle = (index: number) => {
    const sentence = sentences[index];
    if (!sentence) return;
    if (index !== active) return select(index);
    // Tapping the sentence again walks through its passages, then lets it go.
    if (cursor + 1 < sentence.citations.length) return select(index, cursor + 1);
    select(null);
  };

  const onAnswerClick = (event: React.MouseEvent) => {
    if ((event.target as Element).closest("a,button,input,textarea,select,label,[contenteditable]")) return;
    if (window.getSelection()?.isCollapsed === false) return;
    const index = engineRef.current?.sentenceAt(event.clientX, event.clientY) ?? -1;
    if (index >= 0) toggle(index);
  };
  const onAnswerMove = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const engine = engineRef.current;
    engine?.setHover(engine.sentenceAt(event.clientX, event.clientY));
  };

  const focusMark = (index: number) => markRefs.current[index]?.focus();
  const onMarksKeyDown = (event: React.KeyboardEvent) => {
    if (!sentences.length) return;
    const from = active ?? -1;
    const last = sentences.length - 1;
    const next =
      event.key === "ArrowDown" ? Math.min(last, from + 1) : event.key === "ArrowUp" ? Math.max(0, from < 0 ? 0 : from - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : null;
    if (next == null) return;
    event.preventDefault();
    select(next);
    focusMark(next);
  };
  const onRootKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.key === "Escape" && active != null) {
      event.stopPropagation();
      const index = active;
      select(null);
      focusMark(index);
    }
  };

  // What the footer says about the checked sentence.
  const citation = current?.citations.length ? report?.citations.find((c) => c.id === current.citations[cursor % current.citations.length]) : undefined;
  const passages = current?.citations.length ?? 0;
  let verdictId = "rest";
  let verdict: React.ReactNode = <span className="min-w-0 truncate text-muted-foreground">Pick a sentence to see where it came from.</span>;
  let announcement = "";
  if (current) {
    // The backed line reads the same for every passage, so stepping through them doesn't swap it.
    verdictId = `${current.index}-${current.status === "backed" ? 0 : cursor}-${current.status}`;
    const dot = <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[current.status]}`} aria-hidden="true" />;
    const step = passages > 1 ? ` Passage ${(cursor % passages) + 1} of ${passages}.` : "";
    if (current.status === "uncited") {
      verdict = <>{dot}<span className="min-w-0 truncate text-muted-foreground">No source cited for this sentence.</span></>;
      announcement = `Sentence ${current.index + 1}: no source cited.`;
    } else if (current.status === "missing" && citation) {
      verdict = (
        <>
          {dot}
          <span className="shrink-0 text-foreground">Not in {sourceTitle}:</span>
          <span className="min-w-0 truncate text-muted-foreground">“{citation.quote}”</span>
        </>
      );
      announcement = `Sentence ${current.index + 1}: the quoted passage isn't in ${sourceTitle}.`;
    } else if (current.status === "mismatch" && citation) {
      const said = new Set(current.figures.map((f) => f.value));
      const theirs = citation.figures.filter((f) => !said.has(f.value)).map((f) => f.text);
      const ours = current.offFigures.map((f) => f.text);
      verdict = (
        <>
          {dot}
          <span className="min-w-0 truncate text-muted-foreground">
            The answer says <span className="font-medium text-foreground">{ours.join(", ")}</span>
            {theirs.length ? (
              <>
                ; the passage says <span className="font-medium text-foreground">{theirs.join(", ")}</span>.
              </>
            ) : (
              <>, which the passage doesn’t give.</>
            )}
          </span>
        </>
      );
      announcement = `Sentence ${current.index + 1}: the answer says ${ours.join(", ")}${theirs.length ? `, the source says ${theirs.join(", ")}` : ", which the source doesn't give"}.${step}`;
    } else {
      verdict = (
        <>
          {dot}
          <span className="min-w-0 truncate text-foreground">Found in {sourceTitle}</span>
        </>
      );
      announcement = `Sentence ${current.index + 1}: found in ${sourceTitle}.${step}`;
    }
  }

  const threadTone = current?.status === "mismatch" ? "mismatch" : "backed";
  const tabStop = active ?? 0;

  return (
    <div className={`@container w-full ${className}`} onKeyDown={onRootKeyDown} {...rest}>
      <style>{css}</style>
      <div ref={rootRef} className="relative grid grid-cols-1 gap-3 @[44rem]:grid-cols-[minmax(0,1fr)_44px_minmax(0,1.08fr)] @[44rem]:gap-0">
        <div ref={answerColRef} className="relative min-w-0 pr-7 @[44rem]:pr-0" onClick={onAnswerClick} onPointerMove={onAnswerMove} onPointerLeave={() => engineRef.current?.setHover(-1)}>
          <div ref={answerRef}>{answer}</div>
        </div>
        <div aria-hidden="true" className="hidden @[44rem]:block" />

        <section aria-label={sourceTitle} className="relative flex min-w-0 flex-col overflow-clip rounded-[16px] border border-border bg-card text-card-foreground @[44rem]:min-h-[340px]">
          <header className="flex h-10 shrink-0 items-center gap-2.5 border-b border-border pl-3.5 pr-7 @[44rem]:pr-3">
            <DocGlyph />
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium tracking-[-0.01em] text-foreground">{sourceTitle}</span>
            {report && sentences.length > 0 && (
              <span className="flex shrink-0 items-center gap-2.5 text-[12px] text-muted-foreground">
                <span aria-hidden="true" className="hidden h-2.5 items-center gap-[3px] @[22rem]:flex">
                  {sentences.slice(0, 32).map((s) => (
                    <span key={s.index} className={`h-full w-1 rounded-full transition-colors duration-300 ${BAR[s.status]} ${s.index === active ? "" : "opacity-80"}`} />
                  ))}
                </span>
                <span className="tabular-nums">
                  <NumberRoll value={report.counts.backed} /> of <NumberRoll value={sentences.length} /> backed
                </span>
              </span>
            )}
          </header>

          <div className="relative h-[232px] shrink-0 @[44rem]:h-auto @[44rem]:min-h-0 @[44rem]:flex-1">
            <div
              ref={scrollerRef}
              role="region"
              tabIndex={0}
              aria-label={`${sourceTitle}, text`}
              className={`absolute inset-0 overflow-y-auto overscroll-contain py-4 pl-4 pr-8 outline-none [mask-image:linear-gradient(to_bottom,transparent,black_14px,black_calc(100%_-_18px),transparent)] [scrollbar-width:none] @[44rem]:pl-5 @[44rem]:pr-5 [&::-webkit-scrollbar]:hidden`}
            >
              <div ref={sourceRef}>{source}</div>
            </div>
          </div>

          <footer className="flex h-10 shrink-0 items-center gap-2 border-t border-border pl-3.5 pr-2 text-[12.5px]">
            <div className="min-w-0 flex-1 self-stretch">
              <SwapLine id={verdictId} reduced={reduced}>
                {verdict}
              </SwapLine>
            </div>
            {passages > 1 && (
              <button
                type="button"
                onClick={() => active != null && select(active, (cursor + 1) % passages)}
                aria-label={`Next passage (${(cursor % passages) + 1} of ${passages})`}
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full pl-2.5 pr-1.5 text-[12px] font-medium tabular-nums text-muted-foreground hover:bg-muted hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <span aria-hidden="true">
                  <NumberRoll value={(cursor % passages) + 1} /> of {passages}
                </span>
                <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 3.5 4.5 4.5L6 12.5" />
                </svg>
              </button>
            )}
          </footer>
        </section>

        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          <g ref={groupRef} className="transition-opacity duration-200">
            <path ref={pathRef} d="M0 0" pathLength={1} strokeDasharray="1 1" fill="none" strokeWidth={1.25} strokeLinecap="round" className={`transition-[stroke] duration-300 ${THREAD[threadTone]}`} />
            <circle ref={dotRef} r={3} className={`origin-center transition-[fill] duration-300 [transform-box:fill-box] ${THREAD_DOT[threadTone]}`} />
          </g>
        </svg>

        <div role="toolbar" aria-orientation="vertical" aria-label="Sentences of the answer" onKeyDown={onMarksKeyDown} className="pointer-events-none absolute inset-0">
          {layout.marks.map((mark) =>
            mark.height > 0 ? (
              <button
                key={mark.index}
                ref={(node) => {
                  markRefs.current[mark.index] = node;
                }}
                type="button"
                tabIndex={mark.index === tabStop ? 0 : -1}
                aria-pressed={mark.index === active}
                aria-label={`Sentence ${mark.index + 1}: ${STATUS_LABEL[mark.status]}`}
                onClick={() => toggle(mark.index)}
                onPointerEnter={(event) => event.pointerType === "mouse" && engineRef.current?.setHover(mark.index)}
                onPointerLeave={() => engineRef.current?.setHover(-1)}
                className={`group pointer-events-auto absolute w-4 -translate-x-1/2 cursor-pointer rounded-full ${INTERACTION_FOCUS}`}
                style={{ left: layout.laneX, top: mark.top, height: mark.height }}
              >
                <span
                  className={`absolute inset-y-0 left-1/2 w-1 rounded-full transition-[transform,opacity] duration-300 ${BAR[mark.status]} ${mark.index === active ? "opacity-100" : "opacity-75 group-hover:opacity-100"}`}
                  style={{ transform: `translateX(-50%) scaleX(${mark.index === active ? 1.5 : 1})`, transitionTimingFunction: EASE_OUT }}
                />
              </button>
            ) : null,
          )}
        </div>
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
