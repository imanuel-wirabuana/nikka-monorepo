// Hairline UI · presence-bar · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* Pure presence sorting, palette assignment, section trails & overflow slicing for PresenceBar. */

export type ViewerStatus = "editing" | "viewing" | "idle";

export interface PresenceViewer {
  id: string;
  name: string;
  initials: string;
  role?: string;
  status: ViewerStatus;
  /** Current section or canvas frame (e.g. "Pricing table", "Checkout flow"). */
  location: string;
  /** Optional relative activity note (e.g. "typing now", "8m idle"). */
  activity?: string;
  /** Optional index into --chart-1..5 tokens for consistent cursor/ring colour. */
  colorIndex?: number;
}

export const PRESENCE_COLORS = [
  "var(--chart-1)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-2)",
  "var(--chart-5)",
] as const;

export function viewerColor(viewer: PresenceViewer, fallbackIndex: number): string {
  const idx = viewer.colorIndex !== undefined ? viewer.colorIndex : fallbackIndex;
  return PRESENCE_COLORS[Math.abs(idx) % PRESENCE_COLORS.length];
}

const STATUS_RANK: Record<ViewerStatus, number> = {
  editing: 0,
  viewing: 1,
  idle: 2,
};

export interface PresencePartition {
  sorted: PresenceViewer[];
  activeViewers: PresenceViewer[];
  idleViewers: PresenceViewer[];
  visible: PresenceViewer[];
  overflow: PresenceViewer[];
  activeCount: number;
  editingCount: number;
  idleCount: number;
}

/**
 * Sorts viewers so active editors appear first, followed by viewers, then idle members.
 * Always keeps a followed viewer pinned first inside the visible avatar stack.
 */
export function partitionViewers(
  viewers: readonly PresenceViewer[],
  maxVisible: number,
  followingId: string | null,
): PresencePartition {
  const limit = Math.max(1, maxVisible);
  const sorted = [...viewers].sort((a, b) => {
    if (a.id === followingId && b.id !== followingId) return -1;
    if (b.id === followingId && a.id !== followingId) return 1;
    return STATUS_RANK[a.status] - STATUS_RANK[b.status];
  });

  const visible = sorted.slice(0, limit);
  const overflow = sorted.slice(limit);
  const activeViewers = sorted.filter((v) => v.status !== "idle");
  const idleViewers = sorted.filter((v) => v.status === "idle");

  let editingCount = 0;
  for (const v of activeViewers) {
    if (v.status === "editing") editingCount++;
  }

  return {
    sorted,
    activeViewers,
    idleViewers,
    visible,
    overflow,
    activeCount: activeViewers.length,
    editingCount,
    idleCount: idleViewers.length,
  };
}
