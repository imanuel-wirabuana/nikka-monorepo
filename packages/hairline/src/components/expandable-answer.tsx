// Hairline UI · expandable-answer · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  createSpring,
  EASE_OUT,
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  useInteractionReducedMotion,
  type Spring,
} from "./ui-interaction-motion";
import {
  AnswerFooterBar,
  FollowUpList,
  ReasoningBand,
  SHEEN,
  SourceDotStack,
  SourcesDrawer,
  sourceColor,
  type ExpandableAnswerStatus,
  type ExpandableFeedback,
  type ExpandableReasoning,
  type ExpandableReasoningStatus,
  type ExpandableReasoningStep,
  type ExpandableReasoningStepStatus,
  type ExpandableSection,
  type ExpandableSource,
} from "./expandable-answer-parts";

/* ─────────────────────────────────────────────────────────
 * EXPANDABLE ANSWER: a long rich-markdown AI response built
 * for phones, side panels and dense threads
 *
 *   folded     long answers preview behind an optical fade
 *              veil; hidden headings surface as clickable
 *              jump chips right above the fold edge
 *   unfold     a velocity-preserving spring opens the body
 *              in place (tap a section chip to unfold and
 *              glide straight to that heading)
 *   reading    once expanded past the viewport, a hairline
 *              sticky pill floats at the bottom edge so you
 *              can collapse or jump to sources without
 *              scrolling back; it ducks away the moment the
 *              real footer enters view
 *   sources    inline [1] citations and the stacked dot pill
 *              open a responsive source verification drawer
 *              inside the same hairline surface
 * ───────────────────────────────────────────────────────── */

export type {
  ExpandableAnswerStatus,
  ExpandableFeedback,
  ExpandableReasoning,
  ExpandableReasoningStatus,
  ExpandableReasoningStep,
  ExpandableReasoningStepStatus,
  ExpandableSection,
  ExpandableSource,
};

interface ExpandableAnswerContextValue {
  sources: ExpandableSource[];
  activeSourceIndex: number | null;
  sourcesOpen: boolean;
  expanded: boolean;
  openSource: (index: number) => void;
  setExpanded: (next: boolean) => void;
}

const ExpandableAnswerContext = React.createContext<ExpandableAnswerContextValue | null>(null);

export function useExpandableAnswer() {
  return React.useContext(ExpandableAnswerContext);
}

export interface ExpandableAnswerLabels {
  expand?: string;
  expandShort?: string;
  collapse?: string;
  followUps?: string;
  jumpTo?: string;
}

export interface ExpandableAnswerProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Any rich markdown renderer (<ReactMarkdown>…</ReactMarkdown>), MDX or JSX. */
  children: React.ReactNode;
  /** Optional collapsible reasoning trace docked cleanly in the header rail. */
  reasoning?: ExpandableReasoning;
  /** Verified sources displayed as a dot stack and inline expandable drawer. */
  sources?: ExpandableSource[];
  /** Suggested next questions shown once the response settles. */
  followUps?: string[];
  onFollowUp?: (question: string) => void;
  /** Optional heading list for section jump chips; auto-detected from h1-h4 headings if omitted. */
  sections?: ExpandableSection[];
  /** Header label shown on the left when no reasoning is provided (e.g. model name). */
  label?: string;
  /** Right-hand header metadata (e.g. reading time or model badge). Auto-calculated reading time if omitted. */
  meta?: React.ReactNode;
  status?: ExpandableAnswerStatus;
  onRetry?: () => void;
  /** Plain text or markdown copied by the Copy button. Omit to hide Copy. */
  copyText?: string;
  onRegenerate?: () => void;
  feedback?: ExpandableFeedback;
  defaultFeedback?: ExpandableFeedback;
  onFeedback?: (value: ExpandableFeedback) => void;
  onSourceSelect?: (source: ExpandableSource, index: number) => void;
  /** Visible preview height in px when collapsed. Short answers never fold. */
  collapsedHeight?: number;
  /** Minimum overflow (px) beyond collapsedHeight required before folding activates. */
  collapseThreshold?: number;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  reasoningOpen?: boolean;
  defaultReasoningOpen?: boolean;
  onReasoningOpenChange?: (open: boolean) => void;
  sourcesOpen?: boolean;
  defaultSourcesOpen?: boolean;
  onSourcesOpenChange?: (open: boolean) => void;
  /** Keep a compact floating Collapse pill pinned while reading deep inside a long expanded answer. */
  stickyCollapse?: boolean;
  labels?: ExpandableAnswerLabels;
}

interface ScannedHeading {
  id: string;
  label: string;
  hidden: boolean;
  domIndex: number;
  detail?: string;
}

interface ScanMeta {
  fullHeight: number;
  totalWords: number;
  hiddenWords: number;
  headings: ScannedHeading[];
}

const EMPTY_SOURCES: ExpandableSource[] = [];
const EMPTY_FOLLOW_UPS: string[] = [];
const HEADING_SELECTOR = "h1, h2, h3, h4, [data-answer-section]";
const BODY_SPRING = { stiffness: 250, damping: 28, mass: 1 };

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** The blocks a heading introduces: its following siblings, up to the next heading. */
function sectionBlocks(heading: Element): Element[] {
  const blocks: Element[] = [];
  for (let node = heading.nextElementSibling; node && !node.matches(HEADING_SELECTOR); node = node.nextElementSibling) {
    blocks.push(node);
  }
  return blocks;
}

/**
 * A few words on what a folded section holds, shown on the right of its row in the
 * fold's contents ("Table", "3 steps · Code"), so the reader knows what opening it gets them.
 * `blocks` are the section's top-level elements (p, ul, ol, table or its wrapper, pre, blockquote…).
 * Return undefined to show nothing.
 */
function describeSection(blocks: Element[]): string | undefined {
  // Only what changes the decision to open it: a table, numbered steps, code. Bullets and prose say nothing.
  // Descendant checks (not :has()) so a wrapped table or a code-block component still counts, in any browser.
  const parts: string[] = [];
  if (blocks.some((block) => block.matches("table") || block.querySelector("table"))) parts.push("Table");
  const steps = blocks.find((block) => block.matches("ol"))?.children.length ?? 0;
  if (steps > 1) parts.push(`${steps} steps`);
  if (blocks.some((block) => block.matches("pre") || block.querySelector("pre"))) parts.push("Code");
  // Two at most, so the row still fits beside its heading in a 390px card.
  return parts.length ? parts.slice(0, 2).join(" · ") : undefined;
}

function sameScan(a: ScanMeta | null, b: ScanMeta): boolean {
  if (!a) return false;
  if (a.fullHeight !== b.fullHeight || a.totalWords !== b.totalWords || a.hiddenWords !== b.hiddenWords) return false;
  if (a.headings.length !== b.headings.length) return false;
  for (let i = 0; i < a.headings.length; i++) {
    if (
      a.headings[i].id !== b.headings[i].id ||
      a.headings[i].label !== b.headings[i].label ||
      a.headings[i].hidden !== b.headings[i].hidden ||
      a.headings[i].domIndex !== b.headings[i].domIndex ||
      a.headings[i].detail !== b.headings[i].detail
    ) {
      return false;
    }
  }
  return true;
}

function scanBody(container: HTMLElement, collapsedHeight: number): ScanMeta {
  const fullHeight = Math.ceil(container.scrollHeight);
  const baseRect = container.getBoundingClientRect();
  const totalWords = countWords(container.textContent ?? "");

  const nodes = Array.from(container.querySelectorAll<HTMLElement>(HEADING_SELECTOR));
  const headings: ScannedHeading[] = [];
  nodes.forEach((node, domIndex) => {
    const label = (node.dataset.answerSection || node.textContent || "").trim();
    if (!label) return;
    const top = node.getBoundingClientRect().top - baseRect.top;
    const hidden = top >= collapsedHeight - 36;
    headings.push({
      id: node.id || `section-${domIndex}`,
      label,
      hidden,
      domIndex,
      detail: hidden ? describeSection(sectionBlocks(node)) : undefined,
    });
  });

  // Estimate hidden words from top-level prose blocks that sit past the fold line.
  const proseRoot = container.firstElementChild instanceof HTMLElement ? container.firstElementChild : container;
  let hiddenWords = 0;
  for (const child of Array.from(proseRoot.children)) {
    if (!(child instanceof HTMLElement)) continue;
    const rect = child.getBoundingClientRect();
    const relTop = rect.top - baseRect.top;
    const relBottom = rect.bottom - baseRect.top;
    if (relBottom <= collapsedHeight - 16) continue;
    const w = countWords(child.textContent ?? "");
    if (relTop >= collapsedHeight - 16) {
      hiddenWords += w;
    } else if (rect.height > 0) {
      const hiddenFrac = Math.min(1, Math.max(0, (relBottom - (collapsedHeight - 16)) / rect.height));
      hiddenWords += Math.round(w * hiddenFrac);
    }
  }

  return { fullHeight, totalWords, hiddenWords, headings };
}

/* ── The jump: a contents label becomes the heading it names ── */

const GLIDE_MS = 640;
/** ≈ cubic-bezier(0.77, 0, 0.175, 1): the glide between two anchors. */
const glide = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

interface Flight {
  finish: () => void;
}

function scrollParentOf(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

/** Where to scroll so a heading lands in the upper part of the view, clear of a sticky header. */
function scrollPlan(heading: HTMLElement) {
  const scroller = scrollParentOf(heading);
  const viewTop = scroller ? scroller.getBoundingClientRect().top : 0;
  const viewHeight = scroller ? scroller.clientHeight : window.innerHeight;
  const start = scroller ? scroller.scrollTop : window.scrollY;
  const end = start + heading.getBoundingClientRect().top - viewTop - Math.min(120, viewHeight * 0.22);
  const scrollTo = (top: number) => (scroller ?? window).scrollTo({ top, behavior: "instant" });
  return { start, end, scrollTo };
}

function focusHeading(heading: HTMLElement) {
  if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
  heading.focus({ preventScroll: true });
}

/**
 * Lifts a copy of the heading off the tapped label (scaled to the label's size, on its line)
 * and glides it to where the heading sits in the answer while the body unfolds. The page
 * scrolls in the same frames, so on screen the label travels in one straight line and lands
 * on its heading. The copy lives in `layer`, an absolute box over the card that React never
 * renders into, so scrolling carries it and its path is fixed from the start.
 *
 * In flight it is a small tab in the card's own colour with a hairline ring, so it passes over
 * the text unfolding beneath it instead of through it; the ring comes up as it lifts and is
 * gone by the time it settles, leaving only the heading.
 */
function flyToHeading(layer: HTMLElement, label: HTMLElement, heading: HTMLElement): Flight {
  const base = layer.getBoundingClientRect();
  const paper = getComputedStyle(layer.parentElement ?? layer).backgroundColor;
  const from = label.getBoundingClientRect();
  const to = heading.getBoundingClientRect();
  const look = getComputedStyle(heading);
  const toSize = parseFloat(look.fontSize) || 16;
  const scale = (parseFloat(getComputedStyle(label).fontSize) || toSize) / toSize;
  const lineHeight = parseFloat(look.lineHeight) || to.height;
  const dx = from.left - to.left;
  const dy = from.top + (from.height - lineHeight * scale) / 2 - to.top;

  const ghost = document.createElement("div");
  ghost.setAttribute("aria-hidden", "true");
  ghost.textContent = heading.textContent;
  Object.assign(ghost.style, {
    position: "absolute",
    left: `${to.left - base.left}px`,
    top: `${to.top - base.top}px`,
    width: "max-content",
    maxWidth: `${to.width}px`,
    margin: "0",
    background: paper,
    borderRadius: "6px",
    fontFamily: look.fontFamily,
    fontSize: look.fontSize,
    fontWeight: look.fontWeight,
    fontStyle: look.fontStyle,
    lineHeight: look.lineHeight,
    letterSpacing: look.letterSpacing,
    color: look.color,
    textAlign: look.textAlign,
    transformOrigin: "0 0",
    willChange: "transform",
  });

  const paint = (p: number) => {
    ghost.style.transform = `translate(${(dx * (1 - p)).toFixed(2)}px, ${(dy * (1 - p)).toFixed(2)}px) scale(${(scale + (1 - scale) * p).toFixed(4)})`;
    const ring = Math.min(1, p / 0.12) * Math.min(1, (1 - p) / 0.25);
    ghost.style.boxShadow = `0 0 0 6px ${paper}, 0 0 0 7px color-mix(in oklab, var(--border) ${(ring * 100).toFixed(1)}%, transparent)`;
  };

  const plan = scrollPlan(heading);
  // The reader's own wheel, touch or keys take the scroll back; the copy still lands.
  let steer = Math.abs(plan.end - plan.start) > 2;
  const release = () => {
    steer = false;
  };
  const listen = { passive: true, capture: true } as const;
  window.addEventListener("wheel", release, listen);
  window.addEventListener("touchstart", release, listen);
  window.addEventListener("keydown", release, listen);

  const headingOpacity = heading.style.opacity;
  const labelOpacity = label.style.opacity;
  heading.style.opacity = "0";
  label.style.opacity = "0";
  paint(0);
  layer.appendChild(ghost);

  let frame = 0;
  let begun = -1;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("wheel", release, listen);
    window.removeEventListener("touchstart", release, listen);
    window.removeEventListener("keydown", release, listen);
    ghost.remove();
    heading.style.opacity = headingOpacity;
    label.style.opacity = labelOpacity;
  };
  const tick = (now: number) => {
    if (begun < 0) begun = now;
    const t = Math.min(1, (now - begun) / GLIDE_MS);
    const p = glide(t);
    paint(p);
    // Clamped by the browser while the body is still too short; it catches up as it unfolds.
    if (steer) plan.scrollTo(plan.start + (plan.end - plan.start) * p);
    if (t < 1) frame = requestAnimationFrame(tick);
    else finish();
  };
  frame = requestAnimationFrame(tick);
  return { finish };
}

export function ExpandableAnswer({
  children,
  reasoning,
  sources = EMPTY_SOURCES,
  followUps = EMPTY_FOLLOW_UPS,
  onFollowUp,
  sections,
  label,
  meta,
  status = "done",
  onRetry,
  copyText,
  onRegenerate,
  feedback,
  defaultFeedback = null,
  onFeedback,
  onSourceSelect,
  collapsedHeight = 236,
  collapseThreshold = 56,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  reasoningOpen: controlledReasoningOpen,
  defaultReasoningOpen,
  onReasoningOpenChange,
  sourcesOpen: controlledSourcesOpen,
  defaultSourcesOpen = false,
  onSourcesOpenChange,
  stickyCollapse = true,
  labels,
  className = "",
  ...props
}: ExpandableAnswerProps) {
  const reduced = useInteractionReducedMotion();
  const bodyId = React.useId();
  const sourcesPanelId = React.useId();

  const cardRef = React.useRef<HTMLElement>(null);
  const bodyClipRef = React.useRef<HTMLDivElement>(null);
  const bodyInnerRef = React.useRef<HTMLDivElement>(null);
  const footerRef = React.useRef<HTMLDivElement>(null);

  const [ownExpanded, setOwnExpanded] = React.useState(defaultExpanded);
  const expanded = controlledExpanded ?? ownExpanded;

  const reasoningRunning = reasoning?.status === "running";
  const reasoningError = reasoning?.status === "error";
  const [autoReasoningOpen, setAutoReasoningOpen] = React.useState(Boolean(reasoningRunning || reasoningError));
  const [userReasoningOpen, setUserReasoningOpen] = React.useState<boolean | undefined>(defaultReasoningOpen);
  const [seenReasoningTrigger, setSeenReasoningTrigger] = React.useState(Boolean(reasoningRunning || reasoningError));
  if (Boolean(reasoningRunning || reasoningError) !== seenReasoningTrigger) {
    const next = Boolean(reasoningRunning || reasoningError);
    setSeenReasoningTrigger(next);
    if (next) setAutoReasoningOpen(true);
  }
  React.useEffect(() => {
    if (!reasoning || reasoningRunning || reasoningError) return;
    const timer = window.setTimeout(() => setAutoReasoningOpen(false), 750);
    return () => window.clearTimeout(timer);
  }, [reasoning, reasoningRunning, reasoningError]);

  const reasoningOpen = controlledReasoningOpen ?? userReasoningOpen ?? autoReasoningOpen;

  const [ownSourcesOpen, setOwnSourcesOpen] = React.useState(defaultSourcesOpen);
  const sourcesOpen = controlledSourcesOpen ?? ownSourcesOpen;
  const [activeSourceIndex, setActiveSourceIndex] = React.useState<number | null>(null);
  const [announcement, setAnnouncement] = React.useState("");

  const [scan, setScan] = React.useState<ScanMeta | null>(null);
  const [bodyInView, setBodyInView] = React.useState(false);
  const [footerInView, setFooterInView] = React.useState(true);

  const canCollapse = scan !== null && scan.fullHeight > collapsedHeight + collapseThreshold;
  const isFolded = canCollapse && !expanded;

  // Measure the full rich markdown body and auto-detect hidden headings via ResizeObserver.
  React.useLayoutEffect(() => {
    const el = bodyInnerRef.current;
    if (!el) return;
    const measure = () => {
      const next = scanBody(el, collapsedHeight);
      setScan((prev) => (sameScan(prev, next) ? prev : next));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [collapsedHeight]);

  // Spring-driven height unfold/fold: interruptible mid-flight, releases to height:auto & overflow:visible once open.
  const springRef = React.useRef<Spring | null>(null);
  const expandedStateRef = React.useRef(expanded);
  const hasMountedFoldRef = React.useRef(false);
  const targetExpandedRef = React.useRef(expanded);

  React.useLayoutEffect(() => {
    const clip = bodyClipRef.current;
    const inner = bodyInnerRef.current;
    if (!clip || !inner) return;
    targetExpandedRef.current = expanded;

    if (!springRef.current) {
      springRef.current = createSpring(
        collapsedHeight,
        BODY_SPRING,
        () => {
          const s = springRef.current;
          const box = bodyClipRef.current;
          if (!s || !box) return;
          const v = Math.max(0, s.get());
          const target = s.getTarget();
          const settled = Math.abs(v - target) < 0.75 && Math.abs(s.getVelocity()) < 8;
          if (settled && targetExpandedRef.current) {
            box.style.height = "";
            box.style.overflow = "visible";
          } else {
            box.style.height = `${v.toFixed(1)}px`;
            box.style.overflow = "clip";
          }
        },
        0.5,
      );
    }

    const spring = springRef.current;

    if (!canCollapse) {
      spring.stop();
      clip.style.height = "";
      clip.style.overflow = "visible";
      expandedStateRef.current = expanded;
      return;
    }

    const changed = hasMountedFoldRef.current && expandedStateRef.current !== expanded;
    expandedStateRef.current = expanded;

    const currentHeight = clip.getBoundingClientRect().height;
    const targetHeight = expanded ? Math.ceil(inner.scrollHeight) : collapsedHeight;

    if (!hasMountedFoldRef.current) {
      hasMountedFoldRef.current = true;
      spring.stop();
      if (expanded) {
        clip.style.height = "";
        clip.style.overflow = "visible";
      } else if (!reduced && currentHeight > collapsedHeight + 8) {
        clip.style.overflow = "clip";
        clip.style.height = `${currentHeight.toFixed(1)}px`;
        spring.jump(currentHeight);
        spring.set(collapsedHeight);
      } else {
        clip.style.height = `${collapsedHeight}px`;
        clip.style.overflow = "clip";
      }
      return;
    }

    if (!changed) {
      if (expanded && clip.style.height !== "") {
        // Content grew while the unfold spring is still mid-flight: chase the new target cleanly.
        spring.set(Math.ceil(inner.scrollHeight));
      } else if (!expanded && Math.abs(spring.getTarget() - collapsedHeight) > 0.5) {
        clip.style.height = `${collapsedHeight}px`;
        clip.style.overflow = "clip";
      }
      return;
    }

    if (reduced) {
      spring.stop();
      if (expanded) {
        clip.style.height = "";
        clip.style.overflow = "visible";
      } else {
        clip.style.height = `${collapsedHeight}px`;
        clip.style.overflow = "clip";
      }
      return;
    }

    clip.style.overflow = "clip";
    clip.style.height = `${currentHeight.toFixed(1)}px`;
    spring.jump(currentHeight);
    spring.set(targetHeight);
  }, [expanded, canCollapse, collapsedHeight, scan?.fullHeight, reduced]);

  React.useEffect(() => {
    return () => {
      springRef.current?.stop();
    };
  }, []);

  // Track when the expanded body is on screen and its real bottom footer is still below the fold.
  React.useEffect(() => {
    if (!stickyCollapse || !expanded || !canCollapse) return;
    const bodyEl = bodyInnerRef.current;
    const footerEl = footerRef.current;
    if (!bodyEl || !footerEl) return;

    const bodyObs = new IntersectionObserver(
      ([entry]) => setBodyInView(entry.isIntersecting),
      { threshold: 0 },
    );
    const footerObs = new IntersectionObserver(
      ([entry]) => setFooterInView(entry.isIntersecting),
      { rootMargin: "0px 0px -12px 0px", threshold: 0 },
    );
    bodyObs.observe(bodyEl);
    footerObs.observe(footerEl);
    return () => {
      bodyObs.disconnect();
      footerObs.disconnect();
    };
  }, [stickyCollapse, expanded, canCollapse]);

  const flightLayerRef = React.useRef<HTMLDivElement>(null);
  const flightRef = React.useRef<Flight | null>(null);
  React.useEffect(() => () => flightRef.current?.finish(), []);

  const setExpandedValue = React.useCallback(
    (next: boolean, keepHeaderInView = false) => {
      if (!next) flightRef.current?.finish();
      if (!next && keepHeaderInView && cardRef.current) {
        const top = cardRef.current.getBoundingClientRect().top;
        if (top < 16) {
          cardRef.current.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
        }
      }
      if (controlledExpanded === undefined) setOwnExpanded(next);
      onExpandedChange?.(next);
      setAnnouncement(next ? "Answer expanded" : "Answer collapsed");
    },
    [controlledExpanded, onExpandedChange, reduced],
  );

  const toggleReasoning = React.useCallback(() => {
    const next = !reasoningOpen;
    if (controlledReasoningOpen === undefined) setUserReasoningOpen(next);
    onReasoningOpenChange?.(next);
  }, [reasoningOpen, controlledReasoningOpen, onReasoningOpenChange]);

  const setSourcesValue = React.useCallback(
    (next: boolean) => {
      if (controlledSourcesOpen === undefined) setOwnSourcesOpen(next);
      onSourcesOpenChange?.(next);
    },
    [controlledSourcesOpen, onSourcesOpenChange],
  );

  const openSource = React.useCallback(
    (index: number) => {
      if (index < 0 || index >= sources.length) return;
      setActiveSourceIndex(index);
      if (!sourcesOpen) setSourcesValue(true);
      setAnnouncement(`Showing source ${index + 1}: ${sources[index].title}`);
    },
    [sources, sourcesOpen, setSourcesValue],
  );

  const jumpToSection = React.useCallback(
    (section: { id: string; domIndex?: number }, label: HTMLElement | null) => {
      const inner = bodyInnerRef.current;
      if (!inner) return;
      let target: HTMLElement | null = null;
      if (section.id) {
        target = Array.from(inner.querySelectorAll<HTMLElement>("[id]")).find((node) => node.id === section.id) ?? null;
      }
      if (!target && section.domIndex !== undefined) {
        target = inner.querySelectorAll<HTMLElement>(HEADING_SELECTOR)[section.domIndex] ?? null;
      }
      flightRef.current?.finish();
      flightRef.current = null;
      if (!expanded) setExpandedValue(true);
      if (!target) return;
      const heading = target;
      // The row that was pressed folds away (inert), so focus lands on the heading it named.
      focusHeading(heading);
      const layer = flightLayerRef.current;
      if (reduced || !label || !layer) {
        // Reduced motion: the body opens in place on this commit; scroll there once it has.
        requestAnimationFrame(() => {
          const plan = scrollPlan(heading);
          plan.scrollTo(plan.end);
        });
        return;
      }
      flightRef.current = flyToHeading(layer, label, heading);
    },
    [expanded, setExpandedValue, reduced],
  );

  const jumpToSources = React.useCallback(() => {
    if (!sourcesOpen) setSourcesValue(true);
    window.setTimeout(() => {
      footerRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    }, 80);
  }, [sourcesOpen, setSourcesValue, reduced]);

  const hiddenSections = React.useMemo(() => {
    if (sections && sections.length > 0) {
      return sections
        .filter((s) => s.hidden !== false)
        .map((s) => ({ id: s.id, label: s.label, detail: s.detail, domIndex: undefined as number | undefined }));
    }
    return (scan?.headings ?? []).filter((h) => h.hidden);
  }, [sections, scan]);

  const totalReadMinutes = scan && scan.totalWords > 0 ? Math.max(1, Math.round(scan.totalWords / 220)) : null;
  const showStickyPill = stickyCollapse && expanded && canCollapse && bodyInView && !footerInView;
  const streaming = status === "streaming";
  const ssrFold = !expanded && scan === null;

  const textLabels = {
    expand: labels?.expand ?? "Show full answer",
    expandShort: labels?.expandShort ?? "Expand",
    collapse: labels?.collapse ?? "Collapse",
    followUps: labels?.followUps ?? "Follow-ups",
    jumpTo: labels?.jumpTo ?? "Further down",
  };

  const contextValue = React.useMemo<ExpandableAnswerContextValue>(
    () => ({
      sources,
      activeSourceIndex,
      sourcesOpen,
      expanded,
      openSource,
      setExpanded: (next) => setExpandedValue(next),
    }),
    [sources, activeSourceIndex, sourcesOpen, expanded, openSource, setExpandedValue],
  );

  const headerMeta =
    meta !== undefined ? (
      meta
    ) : streaming ? (
      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium">
        <span className="relative flex size-1.5" aria-hidden="true">
          <span className="absolute inset-0 rounded-full bg-primary animate-[ui-ping_1.4s_cubic-bezier(0,0,0.2,1)_infinite] motion-reduce:animate-none" />
          <span className="relative size-1.5 rounded-full bg-primary" />
        </span>
        <span className={SHEEN}>Writing</span>
      </span>
    ) : totalReadMinutes && canCollapse ? (
      <span className="tabular-nums text-muted-foreground">{totalReadMinutes} min read</span>
    ) : null;

  return (
    <ExpandableAnswerContext.Provider value={contextValue}>
      <article
        ref={cardRef}
        className={`relative w-full overflow-x-clip rounded-[18px] border border-border bg-card text-card-foreground ${className}`}
        {...props}
      >
        {/* Its natural width where the parent sizes to its content (a centred flex column), without forcing it on narrow screens. */}
        <div aria-hidden="true" data-natural-width className="grid h-0" style={{ gridTemplateColumns: "minmax(0, 640px)" }} />
        <div className="@container w-full">
        {reasoning ? (
          <ReasoningBand reasoning={reasoning} open={reasoningOpen} onToggle={toggleReasoning} meta={headerMeta} reduced={reduced} />
        ) : label || headerMeta ? (
          <div className="flex min-h-10 items-center justify-between gap-2 rounded-t-[17px] border-b border-border bg-muted/25 px-3.5 py-2 @[28rem]:px-5">
            {label ? <span className="truncate text-[12.5px] font-medium text-foreground/85">{label}</span> : <span />}
            {headerMeta && <div className="shrink-0 text-[11.5px] text-muted-foreground">{headerMeta}</div>}
          </div>
        ) : null}

        {/* Subtle hairline scan along the top of the body while streaming */}
        {streaming && (
          <div aria-hidden="true" className="relative h-[1.5px] w-full overflow-hidden bg-transparent">
            <span className="absolute inset-y-0 left-0 w-2/5 bg-primary/70 animate-[ui-scan_1.35s_cubic-bezier(0.4,0,0.2,1)_infinite] motion-reduce:animate-none" />
          </div>
        )}

        {/* Rich markdown body with spring height fold + optical fade veil + sticky mobile collapse pill */}
        <div className="relative">
          <div
            ref={bodyClipRef}
            id={bodyId}
            aria-busy={streaming || undefined}
            className={ssrFold ? "max-h-[var(--ea-fold)] overflow-clip" : undefined}
            style={{ "--ea-fold": `${collapsedHeight}px` } as React.CSSProperties}
          >
            <div ref={bodyInnerRef} className="min-w-0 px-3.5 pt-4 pb-3.5 @[28rem]:px-5 @[28rem]:pt-4.5">
              {children}

              {status === "stopped" && (
                <p className="mt-3 text-[12px] text-muted-foreground animate-[ui-fade-in_260ms_ease-out_backwards] motion-reduce:animate-none">
                  Response stopped early.
                </p>
              )}

              {status === "error" && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[10px] border border-border bg-muted/40 px-3 py-2 text-[12.5px] text-muted-foreground animate-[ui-fade-in_260ms_ease-out_backwards] motion-reduce:animate-none">
                  <AlertCircle aria-hidden="true" className="size-3.5 shrink-0 text-red-600 dark:text-red-400" />
                  <span className="min-w-0 flex-1">The answer was interrupted before finishing.</span>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className={`cursor-pointer rounded-md border border-border bg-background px-2.5 py-1 text-[12px] font-medium text-foreground transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                    >
                      Retry
                    </button>
                  )}
                </div>
              )}
            </div>

            {stickyCollapse && canCollapse && expanded && (
              // Zero height, so the pill floats over the reading edge without leaving a gap under the answer.
              <div className="pointer-events-none sticky bottom-3 z-20 h-0">
                <div className="absolute inset-x-0 bottom-1 flex justify-center px-3">
                <div
                  inert={!showStickyPill}
                  className={`inline-flex h-8.5 items-center rounded-full border border-border bg-background p-1 text-[12px] font-medium text-foreground ${
                    showStickyPill ? "pointer-events-auto" : "pointer-events-none"
                  }`}
                  style={{
                    opacity: showStickyPill ? 1 : 0,
                    transform: showStickyPill ? "none" : "translateY(8px) scale(0.95)",
                    transition: reduced ? "none" : `opacity 220ms ${EASE_OUT}, transform 320ms ${EASE_OUT}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedValue(false, true)}
                    className={`cursor-pointer inline-flex h-6.5 items-center gap-1 rounded-full px-2.5 transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    <ChevronUp aria-hidden="true" className="size-3.5 text-muted-foreground" />
                    <span>{textLabels.collapse}</span>
                  </button>

                  {sources.length > 0 && (
                    <>
                      <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-border" />
                      <button
                        type="button"
                        onClick={jumpToSources}
                        aria-label={`Jump to ${sources.length} ${sources.length === 1 ? "source" : "sources"}`}
                        className={`cursor-pointer inline-flex h-6.5 items-center gap-1.5 rounded-full px-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                      >
                        <SourceDotStack sources={sources} ringClass="ring-background" />
                        <span className="tabular-nums text-[11.5px]">{sources.length}</span>
                      </button>
                    </>
                  )}
                </div>
                </div>
              </div>
            )}
          </div>

          {/* Optical fade veil anchored over the bottom of the folded viewport */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
            style={{
              background: "linear-gradient(to bottom, transparent 0%, color-mix(in oklab, var(--card) 78%, transparent) 58%, var(--card) 100%)",
              opacity: isFolded ? 1 : 0,
              transition: reduced ? "none" : `opacity ${isFolded ? "260ms" : "180ms"} ${EASE_OUT}`,
            }}
          />
        </div>

        {/* The fold: what lies below as a short contents list on one rail, then the way to open it all */}
        <div
          inert={!isFolded}
          className="grid grid-cols-1"
          style={{
            gridTemplateRows: isFolded ? "1fr" : "0fr",
            opacity: isFolded ? 1 : 0,
            transition: reduced ? "none" : `grid-template-rows 380ms ${EASE_OUT}, opacity ${isFolded ? "280ms" : "160ms"} ${EASE_OUT}`,
          }}
        >
          <div className={`min-h-0 min-w-0 overflow-clip ${isFolded ? "" : "pointer-events-none"}`}>
            <div className="px-3.5 pb-2.5 @[28rem]:px-5">
              {hiddenSections.length > 0 && (
                // The rail runs down the left of the list and stops just above the chevron of the row that opens it all.
                <ul
                  aria-label={textLabels.jumpTo}
                  className="relative flex flex-col pl-5 before:absolute before:-bottom-[6px] before:left-[7px] before:top-[7px] before:w-px before:bg-border"
                >
                  {hiddenSections.slice(0, 4).map((section, i) => (
                    <li
                      key={`${section.id}-${i}`}
                      className="animate-[ui-fade-up_280ms_cubic-bezier(0.23,1,0.32,1)_backwards] motion-reduce:animate-none"
                      style={{ animationDelay: `${i * 40}ms` }}
                    >
                      <button
                        type="button"
                        onClick={(event) => jumpToSection(section, event.currentTarget.querySelector<HTMLElement>("[data-fold-label]"))}
                        className={`cursor-pointer -mx-2 flex w-[calc(100%_+_1rem)] items-baseline gap-3 rounded-lg px-2 py-[5px] text-left transition-colors duration-150 hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                      >
                        <span data-fold-label className="min-w-0 flex-1 truncate text-[13px] font-medium leading-[19px] text-foreground">
                          {section.label}
                        </span>
                        {section.detail && <span className="shrink-0 text-[11.5px] tabular-nums text-muted-foreground">{section.detail}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={bodyId}
                onClick={() => setExpandedValue(true)}
                className={`cursor-pointer -mx-2 flex h-8 w-[calc(100%_+_1rem)] items-center justify-between gap-3 rounded-lg px-2 text-[12.5px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" />
                  <TextMorph>{textLabels.expand}</TextMorph>
                </span>
                {scan && scan.hiddenWords > 15 && (
                  <span className="inline-flex shrink-0 items-baseline text-[11.5px] font-normal tabular-nums">
                    +<NumberRoll value={scan.hiddenWords} duration={480} />
                    <span className="pl-[0.25em]">words</span>
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Footer actions + sources trigger */}
        <AnswerFooterBar
          footerRef={footerRef}
          copyText={copyText}
          onRegenerate={onRegenerate}
          feedback={feedback}
          defaultFeedback={defaultFeedback}
          onFeedback={onFeedback}
          canCollapse={canCollapse}
          expanded={expanded}
          bodyId={bodyId}
          onToggleExpand={() => setExpandedValue(!expanded, true)}
          expandLabel={textLabels.expandShort}
          collapseLabel={textLabels.collapse}
          sources={sources}
          sourcesOpen={sourcesOpen}
          sourcesPanelId={sourcesPanelId}
          onToggleSources={() => setSourcesValue(!sourcesOpen)}
          disabled={streaming}
          reduced={reduced}
        />

        {/* Inline sources verification drawer */}
        <SourcesDrawer
          id={sourcesPanelId}
          sources={sources}
          open={sourcesOpen}
          activeIndex={activeSourceIndex}
          onSelectSource={onSourceSelect}
          reduced={reduced}
        />

        {/* Contextual follow-up questions */}
        <FollowUpList
          items={followUps}
          label={textLabels.followUps}
          show={followUps.length > 0 && !streaming}
          onSelect={onFollowUp}
          reduced={reduced}
        />

        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
        </div>

        {/* Where a jumping label flies; React never renders into it. */}
        <div ref={flightLayerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30" />
      </article>
    </ExpandableAnswerContext.Provider>
  );
}

/* ── AnswerCite ──────────────────────────────────────────── */

export interface AnswerCiteProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** 1-based citation number matching the `sources` array passed to ExpandableAnswer. */
  index: number;
  label?: string;
}

/** Inline numbered citation chip: opens the parent card's Sources drawer and spotlights that source. */
export function AnswerCite({ index, label, className = "", onClick, ...props }: AnswerCiteProps) {
  const ctx = React.useContext(ExpandableAnswerContext);
  const zeroIndex = index - 1;
  const source = ctx?.sources[zeroIndex];
  const active = Boolean(ctx?.sourcesOpen && ctx?.activeSourceIndex === zeroIndex);
  const tone = sourceColor(source, zeroIndex);

  return (
    <button
      type="button"
      onClick={(e) => {
        ctx?.openSource(zeroIndex);
        onClick?.(e);
      }}
      aria-label={`Inspect source ${index}${source ? `: ${source.title}` : ""}`}
      className={`cursor-pointer ml-[0.2em] mr-[0.1em] inline-flex h-[1.45em] min-w-[1.45em] -translate-y-[0.1em] items-center justify-center gap-[0.35em] rounded-[5px] px-[0.45em] align-baseline text-[10.5px] font-medium leading-none tabular-nums transition-colors duration-150 ${
        active ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
      } ${INTERACTION_FOCUS} ${className}`}
      {...props}
    >
      <span aria-hidden="true" className="size-[5px] shrink-0 rounded-full" style={{ backgroundColor: active ? "currentColor" : tone }} />
      <span>{label ?? index}</span>
    </button>
  );
}

/* ── AnswerProse ─────────────────────────────────────────── */

export interface AnswerProseProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/** Hairline typography styling for rich Markdown or JSX inside ExpandableAnswer (no typography plugin needed). */
export function AnswerProse({ children, className = "", ...props }: AnswerProseProps) {
  return (
    <div
      className={`min-w-0 space-y-3 text-[13.5px] leading-[1.65] text-foreground @[28rem]:text-[14px] [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-[15px] [&_h2]:font-semibold [&_h2]:tracking-[-0.02em] [&_h2]:text-foreground [&_h3]:mt-4 [&_h3]:mb-1.5 [&_h3]:text-[13.5px] [&_h3]:font-semibold [&_h3]:tracking-[-0.015em] [&_h3]:text-foreground [&_h4]:mt-3.5 [&_h4]:mb-1 [&_h4]:text-[13px] [&_h4]:font-medium [&_h4]:text-foreground [&_p]:m-0 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_li]:pl-0.5 [&_li::marker]:text-muted-foreground [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3.5 [&_blockquote]:text-[13px] [&_blockquote]:text-muted-foreground [&_hr]:border-t [&_hr]:border-border [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 [&_a:hover]:decoration-foreground [&_:not(pre)>code]:rounded-[5px] [&_:not(pre)>code]:border [&_:not(pre)>code]:border-border [&_:not(pre)>code]:bg-muted/65 [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-px [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[12px] [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre]:rounded-[12px] [&_pre]:border [&_pre]:border-border [&_pre]:bg-muted/40 [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-[12px] [&_pre]:leading-relaxed [&_div:has(>table)]:max-w-full [&_div:has(>table)]:overflow-x-auto [&_div:has(>table)]:rounded-[11px] [&_div:has(>table)]:border [&_div:has(>table)]:border-border [&>table]:block [&>table]:w-full [&>table]:overflow-x-auto [&>table]:rounded-[11px] [&>table]:border [&>table]:border-border [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-[12.5px] [&_td:not(:first-child)]:tabular-nums [&_thead]:bg-muted/50 [&_th]:whitespace-nowrap [&_th]:border-b [&_th]:border-border [&_th]:px-3 [&_th]:py-2 [&_th]:text-[11.5px] [&_th]:font-medium [&_th]:text-muted-foreground [&_td]:border-b [&_td]:border-border/70 [&_td]:px-3 [&_td]:py-2 [&_tr:last-child_td]:border-b-0 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default ExpandableAnswer;
