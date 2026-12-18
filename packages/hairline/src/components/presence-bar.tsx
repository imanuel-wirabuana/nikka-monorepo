// Hairline UI · presence-bar · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { ChevronDown, Navigation, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  partitionViewers,
  viewerColor,
  type PresenceViewer,
} from "./presence-bar-utils";
import { INTERACTION_FOCUS, INTERACTION_PRESS } from "./ui-interaction-motion";

export { partitionViewers, PRESENCE_COLORS, viewerColor } from "./presence-bar-utils";
export type { PresencePartition, PresenceViewer, ViewerStatus } from "./presence-bar-utils";

/* ─────────────────────────────────────────────────────────
 * PRESENCE BAR: sleek morphing multiplayer presence HUD
 *
 *   form       native compact horizontal bar (~54px tall at rest,
 *              NOT a tall dashboard card!) that smoothly morphs in
 *              place when Follow mode activates or +N roster opens
 *   signature  hovering the stack spreads cleanly spaced coloured
 *              avatars and previews that person's live location;
 *              clicking any avatar tints the bar's top hairline in
 *              their cursor hue and unfolds a live document-section
 *              minimap synced to where they are looking (Esc exits)
 *   palette    --chart-1..5 collaborator cursor rings, calm grey
 *              desaturation for idle tabs, zero redundant banners
 * ───────────────────────────────────────────────────────── */

export interface PresenceBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** Document, board or incident room name. */
  room: string;
  viewers: readonly PresenceViewer[];
  /** Ordered document/canvas sections shown in the live Follow minimap strip. */
  sections?: readonly string[];
  /** Maximum avatars shown directly in the bar before collapsing into +N (default 4). */
  maxVisible?: number;
  /** Controlled ID of the viewer currently being followed. */
  followingId?: string | null;
  defaultFollowingId?: string | null;
  onFollowChange?: (viewerId: string | null) => void;
  /** Opens the full inline roster drawer on initial mount. */
  defaultRosterOpen?: boolean;
}

const INT_FMT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

export function PresenceBar({
  room,
  viewers,
  sections,
  maxVisible = 4,
  followingId: followingProp,
  defaultFollowingId = null,
  onFollowChange,
  defaultRosterOpen = false,
  className = "",
  ...rest
}: PresenceBarProps) {
  const [ownFollowingId, setOwnFollowingId] = React.useState<string | null>(defaultFollowingId);
  const activeFollowingId = followingProp !== undefined ? followingProp : ownFollowingId;

  const [rosterOpen, setRosterOpen] = React.useState(defaultRosterOpen);
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);

  const partition = React.useMemo(
    () => partitionViewers(viewers, maxVisible, activeFollowingId),
    [viewers, maxVisible, activeFollowingId],
  );

  const followedViewer = activeFollowingId
    ? partition.sorted.find((v) => v.id === activeFollowingId) ?? null
    : null;
  const hoveredViewer = hoveredId
    ? partition.sorted.find((v) => v.id === hoveredId) ?? null
    : null;

  const colorMap = React.useMemo(() => {
    const map = new Map<string, string>();
    viewers.forEach((v, idx) => map.set(v.id, viewerColor(v, idx)));
    return map;
  }, [viewers]);

  // Derive section list for the Follow-mode viewport minimap
  const mapSections = React.useMemo(() => {
    if (sections && sections.length > 0) return [...sections];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const v of viewers) {
      if (v.location && !seen.has(v.location)) {
        seen.add(v.location);
        list.push(v.location);
      }
    }
    return list.slice(0, 5);
  }, [sections, viewers]);

  const setFollowing = React.useCallback(
    (nextId: string | null) => {
      if (followingProp === undefined) setOwnFollowingId(nextId);
      onFollowChange?.(nextId);
    },
    [followingProp, onFollowChange],
  );

  function toggleFollow(id: string) {
    setFollowing(activeFollowingId === id ? null : id);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && activeFollowingId) {
      e.preventDefault();
      setFollowing(null);
    }
  }

  const followedColor = followedViewer ? colorMap.get(followedViewer.id) ?? "var(--chart-1)" : null;
  const isExpanded = Boolean(followedViewer || rosterOpen);

  const liveCaption = hoveredViewer
    ? `${hoveredViewer.name} · ${hoveredViewer.status === "idle" ? hoveredViewer.activity ?? "Idle" : hoveredViewer.location}`
    : followedViewer
      ? `Following ${followedViewer.name} · ${followedViewer.location}`
      : partition.idleCount > 0
        ? `${partition.editingCount} editing · ${partition.idleCount} idle`
        : `${partition.editingCount} editing now`;

  return (
    <div className={`w-full max-w-[540px] ${className}`} onKeyDown={handleKeyDown} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,540px)]">
        <div />
      </div>
      <div className="@container w-full">
        {/* One sleek surface that morphs cleanly between compact pill bar and expanded HUD */}
        <div
          className={`relative overflow-hidden border border-border bg-card text-card-foreground transition-[border-radius] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            isExpanded ? "rounded-[18px]" : "rounded-[18px] @[24rem]:rounded-[28px]"
          }`}
        >
          {/* Thin top hairline accent tinted in the followed teammate's exact presence hue */}
          <div
            aria-hidden="true"
            style={{
              backgroundColor: followedColor ?? "transparent",
              opacity: followedViewer ? 1 : 0,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] transition-opacity duration-300"
          />

          {/* Compact single-row presence bar on @[24rem]+; clean two-tier bar on narrow phones so room title never truncates */}
          <div className="flex flex-col gap-2.5 px-3.5 py-2.5 @[24rem]:flex-row @[24rem]:items-center @[24rem]:justify-between @[26rem]:px-4">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <span
                aria-hidden="true"
                style={followedColor ? { backgroundColor: followedColor } : undefined}
                className={`size-2 shrink-0 rounded-full transition-colors duration-250 ${
                  followedColor ? "" : "bg-[var(--chart-3)]"
                }`}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[12.5px] font-medium leading-tight text-foreground">
                  <span className="truncate">{room}</span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-muted px-1.5 py-px text-[10.5px] font-medium text-foreground">
                    <NumberRoll value={partition.activeCount} duration={240} format={INT_FMT} />
                    <span className="font-normal text-muted-foreground">live</span>
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] leading-tight text-muted-foreground">
                  <TextMorph>{liveCaption}</TextMorph>
                </div>
              </div>
            </div>

            {/* Cleanly spaced hover-spread avatar stack + +N overflow chip */}
            <div className="flex shrink-0 items-center gap-1.5">
              <div
                className="group/stack flex items-center"
                role="group"
                aria-label="Active room viewers"
              >
                {partition.visible.map((viewer, idx) => {
                  const isFollowing = activeFollowingId === viewer.id;
                  const isIdle = viewer.status === "idle";
                  const color = colorMap.get(viewer.id) ?? "var(--chart-1)";

                  return (
                    <button
                      key={viewer.id}
                      type="button"
                      aria-pressed={isFollowing}
                      aria-label={`${isFollowing ? "Stop following" : "Follow"} ${viewer.name} (${viewer.status}, ${viewer.location})`}
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") setHoveredId(viewer.id);
                      }}
                      onPointerLeave={() => setHoveredId(null)}
                      onFocus={() => setHoveredId(viewer.id)}
                      onBlur={() => setHoveredId(null)}
                      onClick={() => toggleFollow(viewer.id)}
                      style={{ zIndex: isFollowing ? 30 : 20 - idx }}
                      className={`relative flex size-8 cursor-pointer items-center justify-center rounded-full bg-muted text-[10.5px] font-medium text-foreground ring-2 ring-card transition-[margin,transform,opacity,filter] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] first:ml-0 -ml-1.5 group-hover/stack:first:ml-0 group-hover/stack:ml-1 hover:z-30 hover:-translate-y-0.5 ${
                        isIdle ? "opacity-50 grayscale" : "opacity-100"
                      } ${isFollowing ? "-translate-y-0.5" : ""} ${INTERACTION_FOCUS}`}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          boxShadow: isFollowing
                            ? `inset 0 0 0 2px ${color}`
                            : isIdle
                              ? "inset 0 0 0 1px var(--border)"
                              : `inset 0 0 0 1.5px ${color}`,
                        }}
                        className="pointer-events-none absolute inset-0 rounded-full"
                      />
                      <span>{viewer.initials}</span>

                      {/* Active editing pip placed cleanly at top-right clear of neighbour text */}
                      {viewer.status === "editing" ? (
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: color }}
                          className="absolute -top-0.5 -right-0.5 size-2 rounded-full ring-[1.5px] ring-card"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-expanded={rosterOpen}
                aria-label={
                  partition.overflow.length > 0
                    ? `Show all ${partition.sorted.length} participants`
                    : `${rosterOpen ? "Hide" : "Show"} participant list`
                }
                onClick={() => setRosterOpen((o) => !o)}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-muted px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                {partition.overflow.length > 0 ? (
                  <span className="font-mono tabular-nums">+{partition.overflow.length}</span>
                ) : (
                  <span>All</span>
                )}
                <ChevronDown
                  aria-hidden="true"
                  className={`size-3 text-muted-foreground transition-transform duration-200 ${
                    rosterOpen ? "rotate-180" : "rotate-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Signature Follow-Mode Live Section Minimap (unfolds inside the same bar) */}
          <div
            className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{
              gridTemplateRows: followedViewer ? "1fr" : "0fr",
              opacity: followedViewer ? 1 : 0,
            }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${followedViewer ? "" : "pointer-events-none"}`}>
              {followedViewer ? (
                <div className="px-3.5 pb-3 pt-0.5 @[26rem]:px-4">
                  <div className="rounded-[12px] bg-muted/45 px-3 py-2.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: followedColor ?? "var(--chart-1)" }}
                          className="flex size-5 shrink-0 items-center justify-center rounded-full text-primary-foreground"
                        >
                          <Navigation className="size-2.5 fill-current" />
                        </span>
                        <span className="truncate font-medium text-foreground">
                          Synced to {followedViewer.name}
                        </span>
                        {followedViewer.activity ? (
                          <span className="hidden truncate text-[11px] text-muted-foreground @[24rem]:inline">
                            · {followedViewer.activity}
                          </span>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => setFollowing(null)}
                        className={`inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-card px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                      >
                        <X className="size-3" />
                        <span>Stop</span>
                      </button>
                    </div>

                    {/* Live document section minimap showing where everyone sits vs the followed cursor */}
                    {mapSections.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Document sections">
                        {mapSections.map((sec) => {
                          const isHere = followedViewer.location === sec;
                          const othersHere = partition.activeViewers.filter(
                            (v) => v.location === sec && v.id !== followedViewer.id,
                          );
                          return (
                            <span
                              key={sec}
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] transition-colors ${
                                isHere
                                  ? "bg-card font-medium text-foreground"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {isHere ? (
                                <span
                                  aria-hidden="true"
                                  style={{ backgroundColor: followedColor ?? "var(--chart-1)" }}
                                  className="size-1.5 shrink-0 rounded-full"
                                />
                              ) : null}
                              <span>{sec}</span>
                              {othersHere.length > 0 ? (
                                <span className="inline-flex items-center gap-0.5">
                                  {othersHere.slice(0, 2).map((o) => (
                                    <span
                                      key={o.id}
                                      aria-hidden="true"
                                      style={{ backgroundColor: colorMap.get(o.id) ?? "var(--chart-2)" }}
                                      className="size-1.5 rounded-full opacity-75"
                                    />
                                  ))}
                                </span>
                              ) : null}
                            </span>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {/* Expandable Active / Idle Participant Roster (zero duplication of Follow banner) */}
          <div
            className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{
              gridTemplateRows: rosterOpen ? "1fr" : "0fr",
              opacity: rosterOpen ? 1 : 0,
            }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${rosterOpen ? "" : "pointer-events-none"}`}>
              <div className="px-3 pb-3 pt-0.5 @[26rem]:px-3.5">
                <div className="space-y-0.5" role="list" aria-label="Room participants">
                  {partition.activeViewers.map((viewer) => {
                    const isFollowing = activeFollowingId === viewer.id;
                    const color = colorMap.get(viewer.id) ?? "var(--chart-1)";
                    return (
                      <div
                        key={`act-${viewer.id}`}
                        role="listitem"
                        className={`flex items-center justify-between gap-2.5 rounded-[11px] px-2 py-1.5 transition-colors ${
                          isFollowing ? "bg-muted/55" : "hover:bg-muted/35"
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            style={{ boxShadow: `inset 0 0 0 1.5px ${color}` }}
                            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-[10.5px] font-medium text-foreground"
                          >
                            {viewer.initials}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[12.5px] font-medium text-foreground">
                                {viewer.name}
                              </span>
                              {viewer.role ? (
                                <span className="hidden truncate text-[11px] text-muted-foreground @[24rem]:inline">
                                  {viewer.role}
                                </span>
                              ) : null}
                            </div>
                            <div className="truncate text-[11px] text-muted-foreground">
                              {viewer.status === "editing" ? "Editing" : "Viewing"} · {viewer.location}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-pressed={isFollowing}
                          onClick={() => toggleFollow(viewer.id)}
                          className={`shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                            isFollowing
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground hover:bg-accent"
                          } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                        >
                          <TextMorph>{isFollowing ? "Following" : "Follow"}</TextMorph>
                        </button>
                      </div>
                    );
                  })}

                  {partition.idleViewers.length > 0 ? (
                    <div className="pt-1.5">
                      <div className="px-2 pb-1 text-[10.5px] font-medium text-muted-foreground/80">
                        Idle ({partition.idleViewers.length})
                      </div>
                      {partition.idleViewers.map((viewer) => (
                        <div
                          key={`idle-${viewer.id}`}
                          role="listitem"
                          className="flex items-center justify-between gap-2.5 rounded-[11px] px-2 py-1.5 opacity-65"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-[10.5px] font-medium text-muted-foreground grayscale"
                            >
                              {viewer.initials}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[12.5px] text-muted-foreground">
                                {viewer.name}
                              </div>
                              <div className="truncate text-[11px] text-muted-foreground/80">
                                {viewer.activity ?? "Idle"} · {viewer.location}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
