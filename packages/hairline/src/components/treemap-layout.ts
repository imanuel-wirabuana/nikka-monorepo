// Hairline UI · treemap · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* Zero-dependency Bruls-Huizing-van Wijk squarified treemap layout solver for Treemap. */

export interface TreemapNode {
  id: string;
  label: string;
  /** Numeric value (optional when children are provided — automatically summed from children). */
  value?: number;
  /** Optional subtitle or delta note (e.g. "+14% MoM", "gzipped"). */
  detail?: string;
  /** Optional index into --chart-1..5 tokens. */
  colorIndex?: number;
  children?: readonly TreemapNode[];
}

export interface LayoutTile {
  id: string;
  label: string;
  detail?: string;
  value: number;
  sharePct: number;
  color: string;
  hasChildren: boolean;
  childCount: number;
  /** Percentage geometry inside the 0..100 x 0..100 canvas. */
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  /** Optional miniature child sub-rects (0..100 inside this tile) for subtle hairline preview. */
  subRects: { id: string; xPct: number; yPct: number; wPct: number; hPct: number }[];
  node: TreemapNode;
}

export const TREEMAP_COLORS = [
  "var(--chart-1)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-2)",
  "var(--chart-5)",
] as const;

export function nodeValue(node: TreemapNode): number {
  if (node.children && node.children.length > 0) {
    return node.children.reduce((acc, c) => acc + nodeValue(c), 0);
  }
  return Math.max(0, node.value ?? 0);
}

interface WeightedEntry {
  node: TreemapNode;
  value: number;
  area: number;
  color: string;
}

function worstAspectRatio(row: readonly WeightedEntry[], sideLength: number): number {
  if (row.length === 0 || sideLength <= 0) return Infinity;
  let sum = 0;
  let minA = Infinity;
  let maxA = 0;
  for (const item of row) {
    sum += item.area;
    if (item.area < minA) minA = item.area;
    if (item.area > maxA) maxA = item.area;
  }
  if (minA <= 0 || sum <= 0) return Infinity;
  const s2 = sideLength * sideLength;
  const sum2 = sum * sum;
  return Math.max((s2 * maxA) / sum2, sum2 / (s2 * minA));
}

function squarifyRects(
  entries: readonly WeightedEntry[],
  x: number,
  y: number,
  w: number,
  h: number,
): { entry: WeightedEntry; x: number; y: number; w: number; h: number }[] {
  const result: { entry: WeightedEntry; x: number; y: number; w: number; h: number }[] = [];
  const totalValue = entries.reduce((acc, e) => acc + e.value, 0);
  if (totalValue <= 0 || w <= 0 || h <= 0) return result;

  const totalArea = w * h;
  const queue: WeightedEntry[] = [...entries]
    .filter((e) => e.value > 0)
    .sort((a, b) => b.value - a.value)
    .map((e) => ({ ...e, area: (e.value / totalValue) * totalArea }));

  let rx = x;
  let ry = y;
  let rw = w;
  let rh = h;

  const placeRow = (row: WeightedEntry[]) => {
    const rowArea = row.reduce((acc, item) => acc + item.area, 0);
    if (rowArea <= 0) return;
    const horizontal = rw >= rh;
    if (horizontal) {
      const stripW = rh > 0 ? rowArea / rh : 0;
      let cy = ry;
      for (const item of row) {
        const ih = stripW > 0 ? item.area / stripW : 0;
        result.push({ entry: item, x: rx, y: cy, w: stripW, h: ih });
        cy += ih;
      }
      rx += stripW;
      rw = Math.max(0, rw - stripW);
    } else {
      const stripH = rw > 0 ? rowArea / rw : 0;
      let cx = rx;
      for (const item of row) {
        const iw = stripH > 0 ? item.area / stripH : 0;
        result.push({ entry: item, x: cx, y: ry, w: iw, h: stripH });
        cx += iw;
      }
      ry += stripH;
      rh = Math.max(0, rh - stripH);
    }
  };

  let row: WeightedEntry[] = [];
  while (queue.length > 0) {
    const next = queue[0];
    const shortSide = Math.min(rw, rh);
    if (row.length === 0) {
      row.push(queue.shift()!);
    } else {
      const currentWorst = worstAspectRatio(row, shortSide);
      const nextWorst = worstAspectRatio([...row, next], shortSide);
      if (nextWorst <= currentWorst) {
        row.push(queue.shift()!);
      } else {
        placeRow(row);
        row = [];
      }
    }
  }
  if (row.length > 0) placeRow(row);

  return result;
}

export function computeTreemapLayout(
  nodes: readonly TreemapNode[],
  inheritedColor?: string,
): { tiles: LayoutTile[]; total: number } {
  const total = nodes.reduce((acc, n) => acc + nodeValue(n), 0);
  if (total <= 0) return { tiles: [], total: 0 };

  const entries: WeightedEntry[] = nodes.map((node, idx) => {
    const color =
      inheritedColor ??
      TREEMAP_COLORS[Math.abs(node.colorIndex !== undefined ? node.colorIndex : idx) % TREEMAP_COLORS.length];
    return {
      node,
      value: nodeValue(node),
      area: 0,
      color,
    };
  });

  // Use 160x100 aspect box so squarified ratios stay clean on wide cards
  const BOX_W = 160;
  const BOX_H = 100;
  const placed = squarifyRects(entries, 0, 0, BOX_W, BOX_H);

  const tiles: LayoutTile[] = placed.map(({ entry, x, y, w, h }) => {
    const children = entry.node.children ?? [];
    let subRects: { id: string; xPct: number; yPct: number; wPct: number; hPct: number }[] = [];

    if (children.length > 1) {
      const subEntries: WeightedEntry[] = children.map((c) => ({
        node: c,
        value: nodeValue(c),
        area: 0,
        color: entry.color,
      }));
      const subPlaced = squarifyRects(subEntries, 0, 0, Math.max(1, w), Math.max(1, h));
      subRects = subPlaced.map((sp) => ({
        id: sp.entry.node.id,
        xPct: (sp.x / Math.max(1e-6, w)) * 100,
        yPct: (sp.y / Math.max(1e-6, h)) * 100,
        wPct: (sp.w / Math.max(1e-6, w)) * 100,
        hPct: (sp.h / Math.max(1e-6, h)) * 100,
      }));
    }

    return {
      id: entry.node.id,
      label: entry.node.label,
      detail: entry.node.detail,
      value: entry.value,
      sharePct: (entry.value / total) * 100,
      color: entry.color,
      hasChildren: children.length > 0,
      childCount: children.length,
      xPct: (x / BOX_W) * 100,
      yPct: (y / BOX_H) * 100,
      wPct: (w / BOX_W) * 100,
      hPct: (h / BOX_H) * 100,
      subRects,
      node: entry.node,
    };
  });

  return { tiles, total };
}
