// Hairline UI · checkbox-tree · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* Pure tri-state propagation, smart branch roll-up tokens, search filter & keyboard index helpers for CheckboxTree. */

export interface CheckboxTreeNode {
  id: string;
  label: string;
  /** Optional short badge or scope key shown softly beside the label (e.g. "deploy:read"). */
  meta?: string;
  disabled?: boolean;
  children?: readonly CheckboxTreeNode[];
}

export type CheckState = "checked" | "indeterminate" | "unchecked";

export interface NodeSummary {
  state: CheckState;
  selectedLeaves: number;
  totalLeaves: number;
  enabledLeafIds: string[];
  isLeaf: boolean;
}

export interface TreeComputation {
  summaries: Map<string, NodeSummary>;
  allEnabledLeafIds: string[];
  totalLeaves: number;
  selectedLeaves: number;
}

export interface RolledUpToken {
  id: string;
  label: string;
  /** True when this chip represents an entire branch rolled up into a single summary token. */
  isBranch: boolean;
  leafCount: number;
  /** True when the token cannot be removed because all its leaves are disabled. */
  locked: boolean;
}

export function computeTreeState(
  nodes: readonly CheckboxTreeNode[],
  selectedIds: ReadonlySet<string>,
): TreeComputation {
  const summaries = new Map<string, NodeSummary>();
  const allEnabledLeafIds: string[] = [];

  function visit(node: CheckboxTreeNode): NodeSummary {
    const hasChildren = Boolean(node.children && node.children.length > 0);
    if (!hasChildren) {
      const checked = selectedIds.has(node.id);
      const enabledLeafIds = node.disabled ? [] : [node.id];
      if (!node.disabled) allEnabledLeafIds.push(node.id);
      const summary: NodeSummary = {
        state: checked ? "checked" : "unchecked",
        selectedLeaves: checked ? 1 : 0,
        totalLeaves: 1,
        enabledLeafIds,
        isLeaf: true,
      };
      summaries.set(node.id, summary);
      return summary;
    }

    let selectedLeaves = 0;
    let totalLeaves = 0;
    const enabledLeafIds: string[] = [];

    for (const child of node.children!) {
      const childSummary = visit(child);
      selectedLeaves += childSummary.selectedLeaves;
      totalLeaves += childSummary.totalLeaves;
      enabledLeafIds.push(...childSummary.enabledLeafIds);
    }

    const state: CheckState =
      selectedLeaves === 0
        ? "unchecked"
        : selectedLeaves === totalLeaves
          ? "checked"
          : "indeterminate";

    const summary: NodeSummary = {
      state,
      selectedLeaves,
      totalLeaves,
      enabledLeafIds,
      isLeaf: false,
    };
    summaries.set(node.id, summary);
    return summary;
  }

  let rootSelected = 0;
  let rootTotal = 0;
  for (const root of nodes) {
    const s = visit(root);
    rootSelected += s.selectedLeaves;
    rootTotal += s.totalLeaves;
  }

  return {
    summaries,
    allEnabledLeafIds,
    totalLeaves: rootTotal,
    selectedLeaves: rootSelected,
  };
}

/**
 * Computes the minimal rolled-up chip representation of the current selection:
 * whenever every leaf under a branch is selected, collapses them into one branch chip
 * (e.g. "Deployments · all 3"); otherwise recurses to emit only selected sub-branches or leaves.
 */
export function computeRolledUpTokens(
  nodes: readonly CheckboxTreeNode[],
  summaries: ReadonlyMap<string, NodeSummary>,
): RolledUpToken[] {
  const tokens: RolledUpToken[] = [];

  function collect(list: readonly CheckboxTreeNode[]) {
    for (const node of list) {
      const summary = summaries.get(node.id);
      if (!summary || summary.selectedLeaves === 0) continue;

      if (!summary.isLeaf && summary.state === "checked") {
        tokens.push({
          id: node.id,
          label: node.label,
          isBranch: true,
          leafCount: summary.totalLeaves,
          locked: summary.enabledLeafIds.length === 0,
        });
      } else if (summary.isLeaf) {
        tokens.push({
          id: node.id,
          label: node.meta ?? node.label,
          isBranch: false,
          leafCount: 1,
          locked: summary.enabledLeafIds.length === 0,
        });
      } else if (node.children) {
        collect(node.children);
      }
    }
  }

  collect(nodes);
  return tokens;
}

export function toggleTreeNodeSelection(
  nodeId: string,
  selectedIds: ReadonlySet<string>,
  summaries: ReadonlyMap<string, NodeSummary>,
): string[] {
  const summary = summaries.get(nodeId);
  if (!summary || summary.enabledLeafIds.length === 0) return [...selectedIds];

  const next = new Set(selectedIds);
  const allEnabledChecked = summary.enabledLeafIds.every((id) => next.has(id));

  if (allEnabledChecked) {
    for (const id of summary.enabledLeafIds) next.delete(id);
  } else {
    for (const id of summary.enabledLeafIds) next.add(id);
  }
  return [...next];
}

export function clearTreeNodeSelection(
  nodeId: string,
  selectedIds: ReadonlySet<string>,
  summaries: ReadonlyMap<string, NodeSummary>,
): string[] {
  const summary = summaries.get(nodeId);
  if (!summary || summary.enabledLeafIds.length === 0) return [...selectedIds];
  const next = new Set(selectedIds);
  for (const id of summary.enabledLeafIds) next.delete(id);
  return [...next];
}

export interface FilteredTreeResult {
  visibleIds: Set<string>;
  forcedExpandedIds: Set<string>;
  matchCount: number;
}

/** Filters tree by keyword and/or selected-only mode while keeping every ancestor visible & expanded. */
export function filterTreeNodes(
  nodes: readonly CheckboxTreeNode[],
  rawQuery: string,
  selectedOnly: boolean,
  summaries: ReadonlyMap<string, NodeSummary>,
): FilteredTreeResult | null {
  const query = rawQuery.trim().toLowerCase();
  if (!query && !selectedOnly) return null;

  const visibleIds = new Set<string>();
  const forcedExpandedIds = new Set<string>();
  let matchCount = 0;

  function walk(node: CheckboxTreeNode, ancestorMatchedQuery: boolean): boolean {
    const summary = summaries.get(node.id);
    if (selectedOnly && (!summary || summary.selectedLeaves === 0)) return false;

    const selfMatchesQuery =
      !query ||
      ancestorMatchedQuery ||
      node.label.toLowerCase().includes(query) ||
      Boolean(node.meta && node.meta.toLowerCase().includes(query));

    let childVisible = false;
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        if (walk(child, selfMatchesQuery)) childVisible = true;
      }
    }

    const isLeaf = !node.children || node.children.length === 0;
    const include = isLeaf ? selfMatchesQuery : selfMatchesQuery || childVisible;

    if (include) {
      visibleIds.add(node.id);
      if (isLeaf && selfMatchesQuery) matchCount++;
      if (childVisible) forcedExpandedIds.add(node.id);
    }
    return include;
  }

  for (const root of nodes) walk(root, false);
  return { visibleIds, forcedExpandedIds, matchCount };
}

export interface FlatTreeRow {
  id: string;
  parentId: string | null;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
}

export function flattenVisibleTree(
  nodes: readonly CheckboxTreeNode[],
  expandedIds: ReadonlySet<string>,
  visibleIds: ReadonlySet<string> | null,
): FlatTreeRow[] {
  const rows: FlatTreeRow[] = [];

  function walk(list: readonly CheckboxTreeNode[], parentId: string | null, depth: number) {
    for (const node of list) {
      if (visibleIds && !visibleIds.has(node.id)) continue;
      const visibleChildren = node.children
        ? visibleIds
          ? node.children.filter((c) => visibleIds.has(c.id))
          : node.children
        : [];
      const hasChildren = visibleChildren.length > 0;
      const isExpanded = hasChildren && expandedIds.has(node.id);
      rows.push({ id: node.id, parentId, depth, hasChildren, isExpanded });
      if (isExpanded) walk(visibleChildren, node.id, depth + 1);
    }
  }

  walk(nodes, null, 0);
  return rows;
}
