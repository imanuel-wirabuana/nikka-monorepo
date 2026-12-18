// Hairline UI · retrieval-results · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ChevronDown, Clock, Eye, EyeOff, FileText, Minus } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { useCutoffSlider } from "./use-cutoff-slider";
import { EASE_OUT, INTERACTION_FOCUS, INTERACTION_PRESS, useInteractionReducedMotion } from "./ui-interaction-motion";

/* ─────────────────────────────────────────────────────────
 * RETRIEVAL RESULTS: RAG reranker & spring cutoff instrument
 *
 *   hierarchy  open query header + rewritten search terms +
 *              Vector/Reranked switcher over a live score-tick
 *              cutoff rail and borderless passage rows
 *   spatial    switching Vector <-> Reranked or sliding the
 *              createSpring cutoff gate WAAPI-FLIP glides the
 *              exact same passage nodes to their new ranks
 *   palette    calm monochrome ink & tonal greys; --primary marks
 *              reranker promotions and active cutoff handle;
 *              amber strictly marks stale source warnings
 * ───────────────────────────────────────────────────────── */

export type RetrievalSortMode = "reranked" | "vector";

export interface RetrievalPassage {
  id: string;
  title: string;
  source: string;
  snippet: string;
  /** 1-based rank returned by initial vector similarity search. */
  vectorRank: number;
  /** Initial vector cosine similarity score (0..1). */
  vectorScore: number;
  /** 1-based rank after cross-encoder reranking. */
  rerankRank: number;
  /** Reranker relevance score (0..1). */
  rerankScore: number;
  /** True when the generated answer actually cited this passage. */
  cited?: boolean;
  /** Optional 1-based citation footnote index (e.g. 1 -> [1]). */
  citationIndex?: number;
  /** Plain-English staleness warning if the document is outdated. */
  staleReason?: string;
  tokens?: number;
  updatedAt?: string;
  excluded?: boolean;
}

export interface RetrievalResultsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** User question that triggered retrieval. */
  query: string;
  /** Corpus label (e.g. "Help center"). */
  corpus?: string;
  /** Rewritten search terms issued to the index. */
  searchTerms?: readonly string[];
  passages: readonly RetrievalPassage[];
  /** Controlled similarity cutoff threshold (0.40..1.00). */
  cutoff?: number;
  defaultCutoff?: number;
  onCutoffChange?: (cutoff: number) => void;
  /** Controlled ranking mode ("reranked" | "vector"). */
  mode?: RetrievalSortMode;
  defaultMode?: RetrievalSortMode;
  onModeChange?: (mode: RetrievalSortMode) => void;
  /** Called when the user excludes or restores a passage from context. */
  onToggleExclude?: (id: string, excluded: boolean) => void | Promise<unknown>;
}

const SCORE_MIN = 0.4;
const SCORE_MAX = 1.0;
const SCORE_FORMAT: Intl.NumberFormatOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

class BeforePassageOrder extends React.Component<{ token: string; onBeforeChange: () => void }> {
  getSnapshotBeforeUpdate(prev: { token: string }) {
    if (prev.token !== this.props.token) this.props.onBeforeChange();
    return null;
  }
  componentDidUpdate() {}
  render() {
    return null;
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightSnippet(snippet: string, terms?: readonly string[]): React.ReactNode {
  if (!terms || terms.length === 0) return snippet;
  const words = terms
    .flatMap((t) => t.split(/\s+/))
    .map((w) => w.trim())
    .filter((w) => w.length >= 3);
  if (words.length === 0) return snippet;
  const pattern = new RegExp(`(${words.map(escapeRegExp).join("|")})`, "gi");
  const parts = snippet.split(pattern);
  const lower = new Set(words.map((w) => w.toLowerCase()));
  return parts.map((part, idx) =>
    lower.has(part.toLowerCase()) ? (
      <mark key={idx} className="rounded-[3px] bg-muted px-0.5 font-medium text-foreground">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

export function RetrievalResults({
  query,
  corpus = "Knowledge index",
  searchTerms,
  passages,
  cutoff: cutoffProp,
  defaultCutoff = 0.72,
  onCutoffChange,
  mode: modeProp,
  defaultMode = "reranked",
  onModeChange,
  onToggleExclude,
  className = "",
  ...rest
}: RetrievalResultsProps) {
  const reduced = useInteractionReducedMotion();
  const [ownCutoff, setOwnCutoff] = React.useState(defaultCutoff);
  const cutoff = cutoffProp !== undefined ? cutoffProp : ownCutoff;

  const [ownMode, setOwnMode] = React.useState<RetrievalSortMode>(defaultMode);
  const mode = modeProp !== undefined ? modeProp : ownMode;

  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const rowRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRectsRef = React.useRef<Map<string, DOMRect>>(new Map());

  const handleCutoffChange = React.useCallback(
    (next: number) => {
      if (cutoffProp === undefined) setOwnCutoff(next);
      onCutoffChange?.(next);
    },
    [cutoffProp, onCutoffChange],
  );

  const { trackRef, gateRef, fillRef, sliderProps, dragging } = useCutoffSlider({
    value: cutoff,
    min: SCORE_MIN,
    max: SCORE_MAX,
    step: 0.01,
    onChange: handleCutoffChange,
  });

  function switchMode(next: RetrievalSortMode) {
    if (next === mode) return;
    if (modeProp === undefined) setOwnMode(next);
    onModeChange?.(next);
  }

  const scoreOf = React.useCallback(
    (p: RetrievalPassage) => (mode === "reranked" ? p.rerankScore : p.vectorScore),
    [mode],
  );
  const rankOf = React.useCallback(
    (p: RetrievalPassage) => (mode === "reranked" ? p.rerankRank : p.vectorRank),
    [mode],
  );

  const ordered = React.useMemo(() => {
    const kept: RetrievalPassage[] = [];
    const dropped: RetrievalPassage[] = [];
    const sorted = [...passages].sort((a, b) => rankOf(a) - rankOf(b));
    for (const p of sorted) {
      if (p.excluded || scoreOf(p) < cutoff) dropped.push(p);
      else kept.push(p);
    }
    return { kept, dropped, all: [...kept, ...dropped] };
  }, [passages, cutoff, rankOf, scoreOf]);

  const orderToken = React.useMemo(
    () => `${mode}|${ordered.kept.map((p) => p.id).join(",")}|${ordered.dropped.map((p) => p.id).join(",")}`,
    [mode, ordered],
  );

  const captureRows = React.useCallback(() => {
    const rects = new Map<string, DOMRect>();
    rowRefs.current.forEach((node, id) => {
      rects.set(id, node.getBoundingClientRect());
    });
    prevRectsRef.current = rects;
  }, []);

  React.useLayoutEffect(() => {
    const prev = prevRectsRef.current;
    if (!reduced && prev.size > 0) {
      rowRefs.current.forEach((node, id) => {
        const before = prev.get(id);
        if (!before) return;
        const after = node.getBoundingClientRect();
        const dy = before.top - after.top;
        if (Math.abs(dy) > 1) {
          node.animate(
            [{ transform: `translate3d(0, ${dy}px, 0)` }, { transform: "translate3d(0, 0, 0)" }],
            { duration: 400, easing: EASE_OUT },
          );
        }
      });
    }
    prevRectsRef.current = new Map();
  }, [orderToken, reduced]);

  const registerRow = React.useCallback((id: string) => (el: HTMLDivElement | null) => {
    if (el) rowRefs.current.set(id, el);
    else rowRefs.current.delete(id);
  }, []);

  async function toggleExclude(p: RetrievalPassage) {
    if (!onToggleExclude) return;
    setBusyId(p.id);
    try {
      await onToggleExclude(p.id, !p.excluded);
    } finally {
      setBusyId(null);
    }
  }

  const citedKeptCount = ordered.kept.filter((p) => p.cited).length;

  return (
    <div className={`w-full max-w-[620px] ${className}`} {...rest}>
      <BeforePassageOrder token={orderToken} onBeforeChange={captureRows} />
      <div data-natural-width="" className="grid grid-cols-[minmax(0,620px)]"><div /></div>
      <div className="@container w-full">
        <div className="rounded-[20px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-6">
          {/* Open query header + Vector/Reranked toggle */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                <span>{corpus}</span>
                <span aria-hidden="true">·</span>
                <span>
                  <NumberRoll value={ordered.kept.length} duration={280} className="font-medium text-foreground" /> of{" "}
                  {passages.length} kept
                </span>
                {citedKeptCount > 0 ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      <NumberRoll value={citedKeptCount} duration={260} className="font-medium text-foreground" /> cited
                    </span>
                  </>
                ) : null}
              </div>
              <div className="mt-1 text-[15px] font-medium leading-snug tracking-[-0.01em] text-foreground">
                “{query}”
              </div>
            </div>

            {/* Pure tonal grey segmented switcher */}
            <div
              role="tablist"
              aria-label="Ranking stage"
              className="inline-flex shrink-0 items-center rounded-full bg-muted/65 p-0.5 text-xs"
            >
              {(["reranked", "vector"] as const).map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchMode(m)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors ${
                      active ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                    } ${INTERACTION_FOCUS}`}
                  >
                    {m === "reranked" ? "Reranked" : "Vector"}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rewritten search terms */}
          {searchTerms && searchTerms.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted-foreground">
              <span>Searched as</span>
              {searchTerms.map((term) => (
                <span
                  key={term}
                  className="rounded-[5px] bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-foreground/85"
                >
                  {term}
                </span>
              ))}
            </div>
          ) : null}

          {/* Spring-guided score distribution & cutoff gate */}
          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-muted-foreground">
                Score cutoff{" "}
                <NumberRoll value={cutoff} duration={180} format={SCORE_FORMAT} className="font-medium text-foreground" />
              </span>
              <span className="text-[11px] text-muted-foreground/80">
                <TextMorph>{dragging ? "Filtering passages" : "Drag hairline to filter"}</TextMorph>
              </span>
            </div>

            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Minimum similarity score cutoff"
              aria-valuemin={SCORE_MIN}
              aria-valuemax={SCORE_MAX}
              aria-valuenow={cutoff}
              aria-valuetext={`${cutoff.toFixed(2)}, ${ordered.kept.length} of ${passages.length} passages kept`}
              {...sliderProps}
              className={`relative mt-2 h-11 w-full select-none overflow-x-clip touch-pan-y cursor-ew-resize rounded-[10px] ${INTERACTION_FOCUS}`}
            >
              {/* Excluded zone shaded cleanly left of the gate via GPU scaleX */}
              <div
                ref={fillRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-0 w-full origin-left rounded-l-[6px] bg-muted/50 will-change-transform"
              />

              {/* Hairline baseline */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-2.5 h-px bg-border" />

              {/* Score ticks for every passage */}
              {passages.map((p) => {
                const sc = scoreOf(p);
                const frac = Math.max(0, Math.min(1, (sc - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)));
                const kept = !p.excluded && sc >= cutoff;
                return (
                  <span
                    key={p.id}
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-2.5 w-[2px] -translate-x-1/2 rounded-full transition-[height,background-color,opacity] duration-250 ${
                      kept
                        ? p.cited
                          ? "h-5 bg-primary"
                          : "h-4 bg-foreground/80"
                        : "h-2.5 bg-muted-foreground/35"
                    }`}
                    style={{ left: `${frac * 100}%` }}
                  />
                );
              })}

              {/* Spring-driven vertical cutoff hairline gate */}
              <div
                ref={gateRef}
                data-cutoff-gate=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 will-change-transform"
              >
                <div className="absolute top-1 bottom-1 left-0 flex -translate-x-1/2 flex-col items-center">
                  <span
                    className={`size-2.5 rounded-full transition-transform duration-150 ${
                      dragging ? "scale-125 bg-primary" : "bg-foreground"
                    }`}
                  />
                  <span className={`w-[1.5px] flex-1 ${dragging ? "bg-primary" : "bg-foreground/75"}`} />
                </div>
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between font-mono text-[10.5px] tabular-nums text-muted-foreground/75">
              <span>{SCORE_MIN.toFixed(2)}</span>
              <span>0.70</span>
              <span>{SCORE_MAX.toFixed(2)}</span>
            </div>
          </div>

          {/* Borderless passage list with WAAPI FLIP rank glide */}
          <div className="mt-5 space-y-1" role="list" aria-label="Retrieved passages">
            {ordered.all.map((p, idx) => {
              const sc = scoreOf(p);
              const isDropped = Boolean(p.excluded || sc < cutoff);
              const showDroppedHeading = isDropped && (idx === 0 || !Boolean(ordered.all[idx - 1].excluded || scoreOf(ordered.all[idx - 1]) < cutoff));
              const isExpanded = expandedId === p.id;
              const shift = p.vectorRank - p.rerankRank; // positive = promoted by reranker
              const isBusy = busyId === p.id;

              return (
                <React.Fragment key={p.id}>
                  {showDroppedHeading ? (
                    <div className="pt-3 pb-1 px-2.5 text-[11.5px] font-medium text-muted-foreground">
                      Filtered out · {ordered.dropped.length}
                    </div>
                  ) : null}

                  <div
                    ref={registerRow(p.id)}
                    role="listitem"
                    className={`rounded-[13px] px-2.5 py-2.5 transition-[background-color,opacity] duration-250 @[24rem]:px-3 ${
                      isExpanded ? "bg-muted/40" : "hover:bg-muted/30"
                    } ${isDropped ? "opacity-50 hover:opacity-80" : "opacity-100"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedId((prev) => (prev === p.id ? null : p.id))}
                        className={`flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left rounded-[6px] ${INTERACTION_FOCUS}`}
                      >
                        {/* Rank + rerank movement indicator */}
                        <div className="mt-0.5 flex w-9 shrink-0 items-center gap-1 tabular-nums">
                          <span className="text-xs font-medium text-muted-foreground">#{rankOf(p)}</span>
                          {mode === "reranked" ? (
                            shift > 0 ? (
                              <span
                                title={`Moved up ${shift} from vector #${p.vectorRank}`}
                                className="inline-flex items-center text-[10.5px] font-medium text-primary"
                              >
                                <ArrowUp aria-hidden="true" className="size-2.5" />
                                {shift}
                              </span>
                            ) : shift < 0 ? (
                              <span
                                title={`Moved down ${Math.abs(shift)} from vector #${p.vectorRank}`}
                                className="inline-flex items-center text-[10.5px] text-muted-foreground/80"
                              >
                                <ArrowDown aria-hidden="true" className="size-2.5" />
                                {Math.abs(shift)}
                              </span>
                            ) : (
                              <Minus aria-hidden="true" className="size-2.5 text-muted-foreground/40" />
                            )
                          ) : null}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span
                              className={`truncate text-[13.5px] font-medium ${
                                p.excluded ? "line-through text-muted-foreground" : "text-foreground"
                              }`}
                            >
                              {p.title}
                            </span>
                            {p.cited && !isDropped ? (
                              <span className="rounded-full bg-foreground px-1.5 py-0.5 text-[10px] font-medium leading-none text-background">
                                {p.citationIndex ? `[${p.citationIndex}] Cited` : "Cited"}
                              </span>
                            ) : null}
                            {p.staleReason ? (
                              <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                                <Clock aria-hidden="true" className="size-3" />
                                Stale
                              </span>
                            ) : null}
                            {p.excluded ? (
                              <span className="text-[11px] text-muted-foreground">Excluded</span>
                            ) : null}
                          </div>

                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {highlightSnippet(p.snippet, searchTerms)}
                          </p>
                        </div>
                      </button>

                      {/* Right: score hairline + tabular score + chevron */}
                      <div className="mt-0.5 flex shrink-0 items-center gap-2">
                        <div className="hidden h-[4px] w-12 overflow-hidden rounded-full bg-muted @[26rem]:block" aria-hidden="true">
                          <div
                            className={`h-full rounded-full transition-[width,background-color] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                              isDropped ? "bg-muted-foreground/40" : p.cited ? "bg-primary" : "bg-foreground"
                            }`}
                            style={{ width: `${Math.max(8, Math.round(sc * 100))}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-mono text-xs tabular-nums text-foreground/90">
                          {sc.toFixed(2)}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`size-3.5 text-muted-foreground/65 transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </div>
                    </div>

                    {/* Inline expandable provenance & exclude controls */}
                    <div
                      className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                      style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr", opacity: isExpanded ? 1 : 0 }}
                    >
                      <div className={`min-h-0 min-w-0 overflow-clip ${isExpanded ? "" : "pointer-events-none"}`}>
                        <div className="mt-2.5 @[24rem]:pl-[46px]">
                          <div className="rounded-[11px] bg-muted/50 px-3 py-2.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                              <span className="flex min-w-0 items-center gap-1.5 font-mono text-[11px] text-foreground/85">
                                <FileText aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
                                <span className="truncate">{p.source}</span>
                              </span>
                              <span className="tabular-nums text-[11px] text-muted-foreground">
                                Vector #{p.vectorRank} ({p.vectorScore.toFixed(2)}) → Rerank #{p.rerankRank} ({p.rerankScore.toFixed(2)})
                              </span>
                            </div>

                            {p.staleReason ? (
                              <p className="mt-1.5 text-[11.5px] text-amber-600 dark:text-amber-400">{p.staleReason}</p>
                            ) : null}

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                              <span>
                                {[p.tokens ? `${p.tokens} tokens` : null, p.updatedAt ? `Updated ${p.updatedAt}` : null]
                                  .filter(Boolean)
                                  .join(" · ") || "Indexed passage"}
                              </span>

                              {onToggleExclude ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => toggleExclude(p)}
                                  className={`inline-flex h-6 cursor-pointer items-center gap-1 rounded-full bg-card px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-55 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                                >
                                  {p.excluded ? (
                                    <>
                                      <Eye aria-hidden="true" className="size-3" />
                                      <span>Restore</span>
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff aria-hidden="true" className="size-3" />
                                      <span>Exclude</span>
                                    </>
                                  )}
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
