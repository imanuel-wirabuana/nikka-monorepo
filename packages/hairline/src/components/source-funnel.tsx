// Hairline UI · source-funnel · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Ban, Copy, ExternalLink, Filter, Lock } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { EASE_OUT, INTERACTION_FOCUS, INTERACTION_PRESS, useInteractionReducedMotion } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * SOURCE FUNNEL: high-density provenance on one calm surface
 *
 *   hierarchy  big 28px rolling figures (found · read · cited) over
 *              narrowing single-letter monochrome tile clusters
 *              connected by subtle translucent funnel wedges — zero
 *              divider rules, zero column walls, zero row boxes
 *   spatial    each source keeps one DOM tile that WAAPI-FLIP glides
 *              between Found → Read → Cited (or into Dropped)
 *   palette    calm tonal monochrome across every tile and dropped
 *              row; categorical --chart-1..4 colour appears ONLY in
 *              the stacked Found vs Cited domain-mix bars below
 * ───────────────────────────────────────────────────────── */

export type SourceFunnelStage = "found" | "reading" | "read" | "cited" | "dropped";
export type SourceDropReason = "paywall" | "duplicate" | "off-topic" | "failed";
export type SourceKind = "docs" | "paper" | "news" | "forum";

export interface FunnelSource {
  id: string;
  title: string;
  domain: string;
  stage: SourceFunnelStage;
  dropReason?: SourceDropReason;
  kind?: SourceKind;
  /** Report section that cites this source, if cited. */
  citedIn?: string;
  /** Plain-English note on why it was kept or left out. */
  note?: string;
  url?: string;
}

export interface SourceFunnelProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  sources: readonly FunnelSource[];
  /** Research question or heading shown at the top. */
  title?: string;
  onSelectSource?: (source: FunnelSource) => void;
}

const KIND_META: Record<SourceKind, { label: string; swatch: string }> = {
  news: { label: "News", swatch: "bg-[var(--chart-1)]" },
  docs: { label: "Docs", swatch: "bg-[var(--chart-2)]" },
  forum: { label: "Forums", swatch: "bg-[var(--chart-3)]" },
  paper: { label: "Papers", swatch: "bg-[var(--chart-4)]" },
};

const DROP_META: Record<SourceDropReason, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  duplicate: { label: "Duplicate", Icon: Copy },
  "off-topic": { label: "Off-topic", Icon: Filter },
  paywall: { label: "Paywall", Icon: Lock },
  failed: { label: "Couldn't load", Icon: Ban },
};

const DROP_ORDER: SourceDropReason[] = ["duplicate", "off-topic", "paywall", "failed"];
const KIND_ORDER: SourceKind[] = ["news", "docs", "forum", "paper"];

function letterOf(domain: string) {
  const clean = domain.replace(/^www\./, "").replace(/^(docs|blog|ir|developers)\./, "");
  return (clean[0] ?? "?").toUpperCase();
}

/** Snapshot tile rectangles after render and before DOM mutation (React Compiler-safe FLIP). */
class BeforeChange extends React.Component<{ token: string; onBeforeChange: () => void }> {
  getSnapshotBeforeUpdate(prev: { token: string }) {
    if (prev.token !== this.props.token) this.props.onBeforeChange();
    return null;
  }
  componentDidUpdate() {}
  render() {
    return null;
  }
}

export function SourceFunnel({ sources, title = "Source funnel", onSelectSource, className = "", ...rest }: SourceFunnelProps) {
  const reduced = useInteractionReducedMotion();
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const tileRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevBoxesRef = React.useRef<Map<string, DOMRect>>(new Map());
  const seenIdsRef = React.useRef<Set<string>>(new Set());

  const layoutToken = React.useMemo(
    () => sources.map((s) => `${s.id}:${s.stage}:${s.dropReason ?? ""}`).join("|"),
    [sources],
  );

  const captureBoxes = React.useCallback(() => {
    const map = new Map<string, DOMRect>();
    tileRefs.current.forEach((node, id) => {
      map.set(id, node.getBoundingClientRect());
    });
    prevBoxesRef.current = map;
  }, []);

  React.useLayoutEffect(() => {
    const prevBoxes = prevBoxesRef.current;
    const seen = seenIdsRef.current;

    if (!reduced) {
      tileRefs.current.forEach((node, id) => {
        const nextBox = node.getBoundingClientRect();
        const prevBox = prevBoxes.get(id);
        if (prevBox) {
          const dx = prevBox.left - nextBox.left;
          const dy = prevBox.top - nextBox.top;
          if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
            node.animate(
              [
                { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.9)` },
                { transform: "translate3d(0, 0, 0) scale(1)" },
              ],
              { duration: 460, easing: EASE_OUT },
            );
          }
        } else if (seen.size > 0 && !seen.has(id)) {
          node.animate(
            [
              { opacity: 0, transform: "scale(0.82)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 260, easing: EASE_OUT },
          );
        }
        seen.add(id);
      });
    } else {
      tileRefs.current.forEach((_, id) => seen.add(id));
    }
    prevBoxesRef.current = new Map();
  }, [layoutToken, reduced]);

  // Every stage keeps every source that reached it, so blocks naturally narrow left to right
  const readingList = sources.filter((s) => s.stage === "reading");
  const readSet = sources.filter((s) => s.stage === "reading" || s.stage === "read" || s.stage === "cited");
  const citedSet = sources.filter((s) => s.stage === "cited");
  const droppedSet = sources.filter((s) => s.stage === "dropped");
  const uncheckedCount = sources.filter((s) => s.stage === "found").length;
  const checkedCount = sources.length - uncheckedCount;
  const isReading = readingList.length > 0 || uncheckedCount > 0;

  const activeFallback = readingList[0] ?? citedSet[0] ?? readSet[0] ?? sources[0] ?? null;
  const inspected = (selectedId ? sources.find((s) => s.id === selectedId) : null) ?? activeFallback;

  const foundMix = React.useMemo(() => {
    const out: Record<SourceKind, number> = { news: 0, docs: 0, forum: 0, paper: 0 };
    for (const s of sources) out[s.kind ?? "docs"]++;
    return out;
  }, [sources]);

  const citedMix = React.useMemo(() => {
    const out: Record<SourceKind, number> = { news: 0, docs: 0, forum: 0, paper: 0 };
    for (const s of citedSet) out[s.kind ?? "docs"]++;
    return out;
  }, [citedSet]);

  const registerTile = React.useCallback((key: string) => (el: HTMLButtonElement | null) => {
    if (el) tileRefs.current.set(key, el);
    else tileRefs.current.delete(key);
  }, []);

  function pick(source: FunnelSource) {
    setSelectedId(source.id);
    onSelectSource?.(source);
  }

  function tileTone(source: FunnelSource, column: "found" | "read" | "cited" | "dropped") {
    if (source.stage === "reading") return "bg-primary text-primary-foreground";
    if (column === "cited") return "bg-foreground text-background font-medium";
    if (column === "read") return "bg-muted text-foreground/95";
    if (column === "dropped") return "border border-border/80 bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground";
    // Found column uses a calm tonal ramp so solid ink stays reserved for Cited
    if (source.stage === "cited") return "bg-foreground/18 text-foreground font-medium";
    if (source.stage === "read") return "bg-muted text-foreground/85";
    if (source.stage === "dropped") return "bg-muted/40 text-muted-foreground/55";
    return "border border-border/70 bg-transparent text-muted-foreground/75";
  }

  function renderMicroTile(source: FunnelSource, column: "found" | "read" | "cited" | "dropped", flipKey?: string) {
    const isSelected = selectedId === source.id;
    const isReadingTile = source.stage === "reading";
    return (
      <button
        key={flipKey ?? `${column}-${source.id}`}
        ref={flipKey ? registerTile(flipKey) : undefined}
        type="button"
        onClick={() => pick(source)}
        aria-pressed={isSelected}
        title={`${source.title} (${source.domain})`}
        className={`flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-[5px] font-mono text-[10px] leading-none transition-[background-color,color,box-shadow,opacity] duration-200 ${tileTone(source, column)} ${
          isSelected ? "shadow-[0_0_0_1.5px_var(--background),0_0_0_3px_var(--foreground)]" : ""
        } ${isReadingTile ? "[animation:ui-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none" : ""} ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
      >
        {letterOf(source.domain)}
      </button>
    );
  }

  // Primary FLIP key lives on the source's current furthest stage so advancing tiles visibly fly right
  const primaryColumnOf = (s: FunnelSource): "found" | "read" | "cited" | "dropped" => {
    if (s.stage === "cited") return "cited";
    if (s.stage === "reading" || s.stage === "read") return "read";
    if (s.stage === "dropped") return "dropped";
    return "found";
  };

  return (
    <div className={`w-full max-w-[600px] ${className}`} {...rest}>
      <BeforeChange token={layoutToken} onBeforeChange={captureBoxes} />
      <div data-natural-width="" className="grid grid-cols-[minmax(0,600px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[24rem]:p-6">
          {/* Open header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground">{title}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {isReading ? (
                  <>
                    <NumberRoll value={checkedCount} className="text-foreground/85" /> of {sources.length} checked ·{" "}
                    <NumberRoll value={readSet.length} className="text-foreground/85" /> read
                  </>
                ) : (
                  <>
                    Read <NumberRoll value={readSet.length} className="text-foreground/85" /> of {sources.length} · cited{" "}
                    <NumberRoll value={citedSet.length} className="text-foreground/85" />
                  </>
                )}
              </div>
            </div>
            <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[11.5px] font-medium text-foreground">
              {isReading ? (
                <span className="size-1.5 rounded-full bg-primary [animation:ui-breathe_1.2s_ease-in-out_infinite] motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              <TextMorph>{isReading ? "Reading" : "Complete"}</TextMorph>
            </span>
          </div>

          {/* 3-stage open typographic counters + narrowing dense monochrome tile blocks */}
          <div className="mt-6 grid grid-cols-1 gap-5 @[30rem]:grid-cols-[1.25fr_auto_1fr_auto_0.85fr] @[30rem]:items-start @[30rem]:gap-2">
            {/* Found */}
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <NumberRoll value={sources.length} duration={360} className="text-[26px] font-medium leading-none tracking-[-0.03em] text-foreground" />
                <span className="text-xs text-muted-foreground">found</span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground/80">
                {uncheckedCount > 0 ? `${uncheckedCount} not checked yet` : `all ${sources.length} checked`}
              </div>
              <div className="mt-3 flex flex-wrap gap-[3px]">
                {sources.map((s) => renderMicroTile(s, "found", primaryColumnOf(s) === "found" ? s.id : undefined))}
              </div>
            </div>

            {/* Subtle narrowing funnel wedge (desktop) */}
            <div aria-hidden="true" className="hidden self-stretch pt-12 @[30rem]:flex @[30rem]:items-center">
              <svg viewBox="0 0 18 100" preserveAspectRatio="none" className="h-24 w-4 text-foreground/[0.06]">
                <polygon points="0,4 18,22 18,78 0,96" fill="currentColor" />
              </svg>
            </div>

            {/* Read */}
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <NumberRoll value={readSet.length} duration={360} className="text-[26px] font-medium leading-none tracking-[-0.03em] text-foreground" />
                <span className="text-xs text-muted-foreground">read</span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground/80">of {sources.length} found</div>
              <div className="mt-3 flex flex-wrap gap-[3px]">
                {readSet.length > 0 ? (
                  readSet.map((s) => renderMicroTile(s, "read", primaryColumnOf(s) === "read" ? s.id : undefined))
                ) : (
                  <span className="text-xs text-muted-foreground/65">Scanning hits…</span>
                )}
              </div>
            </div>

            {/* Subtle narrowing funnel wedge (desktop) */}
            <div aria-hidden="true" className="hidden self-stretch pt-12 @[30rem]:flex @[30rem]:items-center">
              <svg viewBox="0 0 18 100" preserveAspectRatio="none" className="h-20 w-4 text-foreground/[0.06]">
                <polygon points="0,12 18,30 18,70 0,88" fill="currentColor" />
              </svg>
            </div>

            {/* Cited */}
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <NumberRoll value={citedSet.length} duration={360} className="text-[26px] font-medium leading-none tracking-[-0.03em] text-foreground" />
                <span className="text-xs text-muted-foreground">cited</span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground/80">
                {readSet.length > 0 ? `of ${readSet.length} read` : "starts while writing"}
              </div>
              <div className="mt-3 flex flex-wrap gap-[3px]">
                {citedSet.length > 0 ? (
                  citedSet.map((s) => renderMicroTile(s, "cited", primaryColumnOf(s) === "cited" ? s.id : undefined))
                ) : (
                  <span className="text-xs text-muted-foreground/65">Starts while writing</span>
                )}
              </div>
            </div>
          </div>

          {/* Single quiet tonal provenance strip — no nested borders */}
          {inspected ? (
            <div className="mt-5 flex items-start justify-between gap-3 rounded-[14px] bg-muted/45 px-3.5 py-3">
              <div className="flex min-w-0 items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-[6px] font-mono text-[10.5px] font-medium ${
                    inspected.stage === "cited"
                      ? "bg-foreground text-background"
                      : inspected.stage === "reading"
                        ? "bg-primary text-primary-foreground"
                        : "bg-card text-foreground"
                  }`}
                >
                  {letterOf(inspected.domain)}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-xs">
                    <span className="text-muted-foreground">
                      {inspected.stage === "reading"
                        ? "Reading"
                        : inspected.stage === "cited"
                          ? inspected.citedIn
                            ? `Cited in ${inspected.citedIn}`
                            : "Cited"
                          : inspected.stage === "dropped"
                            ? DROP_META[inspected.dropReason ?? "off-topic"].label
                            : "Read"}
                    </span>
                    <span className="font-medium text-foreground">{inspected.domain}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[13px] font-medium text-foreground">{inspected.title}</div>
                  <p className="mt-0.5 [overflow-wrap:anywhere] text-xs text-muted-foreground">
                    {inspected.note ?? "Pick any tile to see why it was kept or dropped."}
                  </p>
                </div>
              </div>
              {inspected.url ? (
                <a
                  href={inspected.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${inspected.domain}`}
                  className={`inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-card text-muted-foreground hover:text-foreground ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                >
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </a>
              ) : null}
            </div>
          ) : null}

          {/* Borderless dropped rows — zero boxes, pure alignment */}
          {droppedSet.length > 0 ? (
            <div className="mt-6">
              <div className="flex flex-wrap items-baseline gap-x-2 text-xs">
                <span className="font-medium text-foreground">
                  <NumberRoll value={droppedSet.length} /> dropped
                </span>
                <span className="text-muted-foreground">left out, each with its reason</span>
              </div>
              <div className="mt-3 space-y-2">
                {DROP_ORDER.map((reason) => {
                  const group = droppedSet.filter((s) => (s.dropReason ?? "off-topic") === reason);
                  if (!group.length) return null;
                  const { label, Icon } = DROP_META[reason];
                  return (
                    <div key={reason} className="flex flex-wrap items-center gap-y-1.5">
                      <span className="inline-flex w-[142px] shrink-0 items-center gap-2 text-xs text-muted-foreground">
                        <Icon className="size-3.5 shrink-0 opacity-75" />
                        <span>{label}</span>
                        <NumberRoll value={group.length} duration={260} className="font-medium text-foreground" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-wrap gap-[3px]">
                        {group.map((s) => renderMicroTile(s, "dropped", primaryColumnOf(s) === "dropped" ? s.id : undefined))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Borderless stacked Domain mix: Found vs Cited compared at a glance (ONLY categorical colour on card) */}
          <div className="mt-6">
            <div className="text-xs font-medium text-foreground">Domain mix</div>
            <div className="mt-2.5 space-y-2">
              {[
                { label: "Found", total: sources.length, counts: foundMix },
                { label: "Cited", total: citedSet.length, counts: citedMix },
              ].map((bar) => (
                <div key={bar.label} className="flex items-center gap-3">
                  <span className="w-11 shrink-0 text-xs text-muted-foreground">{bar.label}</span>
                  <div aria-hidden="true" className="flex h-[5px] min-w-0 flex-1 gap-[2px] overflow-hidden rounded-full bg-muted">
                    {KIND_ORDER.map((k) => {
                      const share = bar.total > 0 ? (bar.counts[k] / bar.total) * 100 : 0;
                      return (
                        <span
                          key={k}
                          className={`h-full transition-[width] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${KIND_META[k].swatch}`}
                          style={{ width: `${share}%` }}
                        />
                      );
                    })}
                  </div>
                  <span className="w-7 shrink-0 text-right text-xs font-medium text-foreground tabular-nums">
                    <NumberRoll value={bar.total} duration={280} />
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {KIND_ORDER.map((k) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <span className={`size-2 rounded-[2px] ${KIND_META[k].swatch}`} aria-hidden="true" />
                  <span>{KIND_META[k].label}</span>
                  <NumberRoll value={foundMix[k]} duration={260} className="font-medium text-foreground" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
