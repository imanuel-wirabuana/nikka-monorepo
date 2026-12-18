// Hairline UI · treemap · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  computeTreemapLayout,
  nodeValue,
  type LayoutTile,
  type TreemapNode,
} from "./treemap-layout";
import { INTERACTION_FOCUS, useInteractionReducedMotion } from "./ui-interaction-motion";

export { computeTreemapLayout, nodeValue, TREEMAP_COLORS } from "./treemap-layout";
export type { LayoutTile, TreemapNode } from "./treemap-layout";

/* ─────────────────────────────────────────────────────────
 * TREEMAP: squarified hierarchical proportional breakdown
 *
 *   form       breadcrumb-led squarified proportional tile canvas
 *              with vibrant --chart-1..5 tonal surfaces, hairline
 *              2px seams and subtle sub-tile preview subdivisions
 *   signature  clicking any parent category zooms straight into
 *              its children with a live breadcrumb path and rolling
 *              scope total; hovering any tile or bottom chip dims
 *              siblings and surfaces exact value, share & delta
 *   palette    --chart-1..5 flat borderless tonal surfaces
 *              separated by crisp card seams; calm grey breadcrumbs
 * ───────────────────────────────────────────────────────── */

export interface TreemapProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  rootLabel?: string;
  nodes: readonly TreemapNode[];
  prefix?: string;
  suffix?: string;
  /** Optional initial drill-down path of node IDs. */
  defaultPath?: readonly string[];
  onNodeSelect?: (node: TreemapNode) => void;
}

const COMPACT_FMT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

function fmtAmount(v: number, prefix: string, suffix: string): string {
  const abs = Math.abs(v);
  if (abs >= 1000 && !suffix) {
    const k = abs / 1000;
    return `${prefix}${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `${prefix}${Math.round(abs).toLocaleString("en-US")}${suffix ? ` ${suffix}` : ""}`;
}

export function Treemap({
  rootLabel = "All",
  nodes,
  prefix = "",
  suffix = "",
  defaultPath = [],
  onNodeSelect,
  className = "",
  ...rest
}: TreemapProps) {
  const reduced = useInteractionReducedMotion();
  const [pathIds, setPathIds] = React.useState<string[]>(() => [...defaultPath]);
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);

  // Resolve active level & breadcrumb chain from pathIds
  const resolved = React.useMemo(() => {
    const crumbs: { id: string | null; label: string; color?: string }[] = [
      { id: null, label: rootLabel },
    ];
    let currentNodes: readonly TreemapNode[] = nodes;
    let inheritedColor: string | undefined;

    for (const id of pathIds) {
      const idx = currentNodes.findIndex((n) => n.id === id);
      if (idx < 0) break;
      const match = currentNodes[idx];
      if (!match.children || match.children.length === 0) break;
      const col = computeTreemapLayout(currentNodes, inheritedColor).tiles.find((t) => t.id === id)?.color;
      inheritedColor = col ?? inheritedColor;
      crumbs.push({ id: match.id, label: match.label, color: inheritedColor });
      currentNodes = match.children;
    }

    const rootTotal = nodes.reduce((acc, n) => acc + nodeValue(n), 0);
    const layout = computeTreemapLayout(currentNodes, inheritedColor);
    return { crumbs, layout, rootTotal };
  }, [nodes, pathIds, rootLabel]);

  const activeTile: LayoutTile | null = hoveredId
    ? resolved.layout.tiles.find((t) => t.id === hoveredId) ?? null
    : null;

  const isDrilled = resolved.crumbs.length > 1;
  const scopeShareOfRoot =
    resolved.rootTotal > 0 ? Math.round((resolved.layout.total / resolved.rootTotal) * 1000) / 10 : 100;

  function drillInto(tile: LayoutTile) {
    onNodeSelect?.(tile.node);
    if (!tile.hasChildren) return;
    setHoveredId(null);
    setPathIds((prev) => [...prev, tile.id]);
  }

  function jumpToCrumb(crumbIndex: number) {
    setHoveredId(null);
    setPathIds((prev) => prev.slice(0, crumbIndex));
  }

  return (
    <div className={`w-full max-w-[640px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,640px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[18px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-5">
          {/* Interactive breadcrumb header + rolling level total */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <nav aria-label="Treemap hierarchy" className="flex min-w-0 flex-wrap items-center gap-1 text-xs">
              {resolved.crumbs.map((crumb, idx) => {
                const isLast = idx === resolved.crumbs.length - 1;
                return (
                  <React.Fragment key={crumb.id ?? "root"}>
                    {idx > 0 ? (
                      <ChevronRight aria-hidden="true" className="size-3 shrink-0 text-muted-foreground/70" />
                    ) : null}
                    <button
                      type="button"
                      disabled={isLast}
                      onClick={() => jumpToCrumb(idx)}
                      className={`inline-flex items-center gap-1.5 rounded-full transition-colors disabled:cursor-default ${
                        isLast
                          ? idx === 0
                            ? "px-0 py-0.5 text-[13.5px] font-medium text-foreground"
                            : "px-1.5 py-0.5 font-medium text-foreground"
                          : "cursor-pointer bg-muted/65 px-2.5 py-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                      } ${INTERACTION_FOCUS}`}
                    >
                      {crumb.color ? (
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: crumb.color }}
                          className="size-1.5 rounded-full"
                        />
                      ) : null}
                      <span>{crumb.label}</span>
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-baseline gap-2">
              <div className="flex items-baseline text-[19px] font-medium leading-none tracking-[-0.02em] text-foreground">
                {prefix ? <span className="text-sm font-normal text-muted-foreground">{prefix}</span> : null}
                <NumberRoll value={Math.round(resolved.layout.total)} duration={300} format={COMPACT_FMT} />
                {suffix ? <span className="ml-1 text-xs font-normal text-muted-foreground">{suffix}</span> : null}
              </div>
              {isDrilled ? (
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {scopeShareOfRoot}% of total
                </span>
              ) : null}
            </div>
          </div>

          {/* Live single-line inspection readout */}
          <div className="mt-2.5 flex min-h-[20px] items-center justify-between gap-2 text-xs">
            {activeTile ? (
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: activeTile.color }}
                  className="size-2 shrink-0 rounded-[2px]"
                />
                <span className="font-medium text-foreground">{activeTile.label}</span>
                <span className="font-mono text-[11.5px] tabular-nums text-foreground">
                  {fmtAmount(activeTile.value, prefix, suffix)}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  ({activeTile.sharePct.toFixed(1)}%)
                </span>
                {activeTile.detail ? (
                  <span className="hidden truncate text-muted-foreground @[26rem]:inline">
                    · {activeTile.detail}
                  </span>
                ) : null}
              </div>
            ) : (
              <span className="text-muted-foreground">
                <TextMorph>
                  {isDrilled
                    ? "Click breadcrumb above to zoom back out"
                    : "Click any category tile to inspect its breakdown"}
                </TextMorph>
              </span>
            )}
          </div>

          {/* Squarified proportional tile canvas */}
          <div
            className="relative mt-3 h-[268px] w-full select-none overflow-hidden rounded-[12px] @[26rem]:h-[296px]"
            onPointerLeave={() => setHoveredId(null)}
          >
            {resolved.layout.tiles.map((tile, idx) => {
              const isHovered = hoveredId === tile.id;
              const dimmed = hoveredId !== null && !isHovered;
              const isTallEnough = tile.hPct >= 24;
              // Clean borderless tonal fills — richer on hover, gently stepped when drilled
              const tintStrength = isDrilled
                ? Math.max(12, 34 - idx * 6) + (isHovered ? 8 : 0)
                : isHovered
                  ? 34
                  : 24;

              return (
                <div
                  key={`${resolved.crumbs.length}-${tile.id}`}
                  style={{
                    left: `${tile.xPct}%`,
                    top: `${tile.yPct}%`,
                    width: `${tile.wPct}%`,
                    height: `${tile.hPct}%`,
                    transition: reduced
                      ? "none"
                      : "left 380ms cubic-bezier(0.16, 1, 0.3, 1), top 380ms cubic-bezier(0.16, 1, 0.3, 1), width 380ms cubic-bezier(0.16, 1, 0.3, 1), height 380ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease",
                    opacity: dimmed ? 0.42 : 1,
                  }}
                  className="absolute p-[2px]"
                >
                  <button
                    type="button"
                    aria-label={`${tile.label}: ${fmtAmount(tile.value, prefix, suffix)} (${tile.sharePct.toFixed(1)}%)${tile.hasChildren ? ", click to drill down" : ""}`}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setHoveredId(tile.id);
                    }}
                    onFocus={() => setHoveredId(tile.id)}
                    onBlur={() => setHoveredId(null)}
                    onClick={() => drillInto(tile)}
                    style={{
                      backgroundColor: `color-mix(in oklab, ${tile.color} ${tintStrength}%, var(--card))`,
                    }}
                    className={`@container/tile group relative flex size-full flex-col justify-between overflow-hidden rounded-[9px] p-2 text-left transition-colors @[110px]/tile:p-2.5 ${
                      tile.hasChildren ? "cursor-pointer" : "cursor-default"
                    } ${INTERACTION_FOCUS}`}
                  >
                    {/* Subtle sub-tile hairline preview grid inside drillable parent tiles */}
                    {tile.hasChildren && tile.subRects.length > 1 ? (
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-16">
                        {tile.subRects.map((sr) => (
                          <span
                            key={sr.id}
                            style={{
                              left: `${sr.xPct}%`,
                              top: `${sr.yPct}%`,
                              width: `${sr.wPct}%`,
                              height: `${sr.hPct}%`,
                            }}
                            className="absolute border-[0.5px] border-foreground/25"
                          />
                        ))}
                      </div>
                    ) : null}

                    {/* Top label row — adapts cleanly to actual pixel width via @container/tile */}
                    <div className="relative z-10 flex items-start justify-between gap-1">
                      {tile.hPct >= 16 ? (
                        <span className="hidden truncate text-[11px] font-medium leading-tight text-foreground @[64px]/tile:block @[110px]/tile:text-xs">
                          {tile.label}
                        </span>
                      ) : null}

                      {tile.hasChildren && isTallEnough ? (
                        <ArrowUpRight
                          aria-hidden="true"
                          className="hidden size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground @[112px]/tile:block"
                        />
                      ) : null}
                    </div>

                    {/* Bottom figure + share — full readout on wide tiles, clean % on compact tiles */}
                    {isTallEnough ? (
                      <div className="relative z-10">
                        <div className="hidden flex-wrap items-baseline justify-between gap-x-2 @[122px]/tile:flex">
                          <span className="font-mono text-sm font-medium tabular-nums text-foreground">
                            {fmtAmount(tile.value, prefix, suffix)}
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                            {tile.sharePct.toFixed(1)}%
                          </span>
                        </div>
                        <span className="block font-mono text-[10.5px] tabular-nums text-muted-foreground @[122px]/tile:hidden">
                          {tile.sharePct.toFixed(0)}%
                        </span>
                      </div>
                    ) : tile.hPct >= 14 ? (
                      <span className="relative z-10 hidden font-mono text-[10.5px] tabular-nums text-muted-foreground @[44px]/tile:block">
                        {tile.sharePct.toFixed(0)}%
                      </span>
                    ) : null}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Interactive bottom strip (ensures even tiny tiles are 1-tap inspectable on narrow phones) */}
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-xs">
            {resolved.layout.tiles.map((tile) => {
              const isActive = hoveredId === tile.id;
              return (
                <button
                  key={`chip-${tile.id}`}
                  type="button"
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") setHoveredId(tile.id);
                  }}
                  onPointerLeave={() => setHoveredId(null)}
                  onClick={() => drillInto(tile)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-0.5 transition-colors ${
                    isActive
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/55 hover:text-foreground"
                  } ${INTERACTION_FOCUS}`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: tile.color }}
                    className="size-2 shrink-0 rounded-[2px]"
                  />
                  <span>{tile.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {tile.sharePct.toFixed(0)}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
