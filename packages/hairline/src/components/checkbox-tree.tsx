// Hairline UI · checkbox-tree · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, ChevronRight, Folder, Minus, Search, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  clearTreeNodeSelection,
  computeRolledUpTokens,
  computeTreeState,
  filterTreeNodes,
  flattenVisibleTree,
  toggleTreeNodeSelection,
  type CheckboxTreeNode,
  type NodeSummary,
} from "./checkbox-tree-utils";
import { INTERACTION_FOCUS, INTERACTION_PRESS } from "./ui-interaction-motion";

export {
  clearTreeNodeSelection,
  computeRolledUpTokens,
  computeTreeState,
  filterTreeNodes,
  flattenVisibleTree,
  toggleTreeNodeSelection,
} from "./checkbox-tree-utils";
export type {
  CheckboxTreeNode,
  CheckState,
  FilteredTreeResult,
  FlatTreeRow,
  NodeSummary,
  RolledUpToken,
  TreeComputation,
} from "./checkbox-tree-utils";

/* ─────────────────────────────────────────────────────────
 * CHECKBOX TREE: smart branch roll-up hierarchical picker
 *
 *   form       precision compact scope/path picker (no giant
 *              KPI card header): inline rolling count beside the
 *              title, All / Selected audit filter, live smart
 *              branch roll-up token strip, and 3-level folding
 *              branches with active-path illuminated guides
 *   signature  checking every leaf under a branch collapses those
 *              leaves into ONE rolled-up branch chip ("Deployments
 *              · all 3 ×"); unchecking a single leaf splits it back
 *              into exact leaf chips, while search highlights exact
 *              matched substrings and preserves ancestor chains
 *   palette    solid monochrome ink for checked boxes, calm grey
 *              dash for indeterminate parents, --primary on fully
 *              selected vertical branch rails; zero dividers
 * ───────────────────────────────────────────────────────── */

export interface CheckboxTreeProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "defaultValue"> {
  title?: string;
  subtitle?: string;
  nodes: readonly CheckboxTreeNode[];
  /** Controlled selected leaf IDs. */
  value?: readonly string[];
  /** Initial selected leaf IDs for uncontrolled usage. */
  defaultValue?: readonly string[];
  onValueChange?: (nextLeafIds: string[]) => void;
  /** Initially expanded branch IDs (defaults to all branches). */
  defaultExpanded?: readonly string[];
  searchPlaceholder?: string;
  searchable?: boolean;
}

const INT_FMT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

function collectBranchIds(list: readonly CheckboxTreeNode[], acc: string[] = []): string[] {
  for (const node of list) {
    if (node.children && node.children.length > 0) {
      acc.push(node.id);
      collectBranchIds(node.children, acc);
    }
  }
  return acc;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-[3px] bg-primary/18 px-0.5 text-foreground">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

export function CheckboxTree({
  title = "Select scopes",
  subtitle,
  nodes,
  value: valueProp,
  defaultValue = [],
  onValueChange,
  defaultExpanded,
  searchPlaceholder = "Filter items...",
  searchable = true,
  className = "",
  ...rest
}: CheckboxTreeProps) {
  const [ownSelected, setOwnSelected] = React.useState<string[]>(() => [...defaultValue]);
  const selectedArray = valueProp ?? ownSelected;
  const selectedSet = React.useMemo(() => new Set(selectedArray), [selectedArray]);

  const [expandedSet, setExpandedSet] = React.useState<Set<string>>(() => {
    if (defaultExpanded) return new Set(defaultExpanded);
    return new Set(collectBranchIds(nodes));
  });
  const [query, setQuery] = React.useState("");
  const [selectedOnly, setSelectedOnly] = React.useState(false);
  const [focusedId, setFocusedId] = React.useState<string | null>(null);
  const rowRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());

  const computed = React.useMemo(() => computeTreeState(nodes, selectedSet), [nodes, selectedSet]);
  const rolledUp = React.useMemo(
    () => computeRolledUpTokens(nodes, computed.summaries),
    [nodes, computed.summaries],
  );
  const filtered = React.useMemo(
    () => filterTreeNodes(nodes, query, selectedOnly, computed.summaries),
    [nodes, query, selectedOnly, computed.summaries],
  );

  const effectiveExpanded = React.useMemo(() => {
    if (!filtered) return expandedSet;
    const merged = new Set(expandedSet);
    filtered.forcedExpandedIds.forEach((id) => merged.add(id));
    return merged;
  }, [expandedSet, filtered]);

  const flatRows = React.useMemo(
    () => flattenVisibleTree(nodes, effectiveExpanded, filtered ? filtered.visibleIds : null),
    [nodes, effectiveExpanded, filtered],
  );

  function commitSelection(next: string[]) {
    if (valueProp === undefined) setOwnSelected(next);
    onValueChange?.(next);
  }

  function toggleNode(nodeId: string) {
    commitSelection(toggleTreeNodeSelection(nodeId, selectedSet, computed.summaries));
  }

  function removeToken(nodeId: string) {
    commitSelection(clearTreeNodeSelection(nodeId, selectedSet, computed.summaries));
  }

  function toggleExpand(nodeId: string) {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) next.delete(nodeId);
      else next.add(nodeId);
      return next;
    });
  }

  const allSelected =
    computed.allEnabledLeafIds.length > 0 &&
    computed.allEnabledLeafIds.every((id) => selectedSet.has(id));

  function handleSelectAllToggle() {
    if (allSelected) {
      const keepDisabled = selectedArray.filter((id) => !computed.allEnabledLeafIds.includes(id));
      commitSelection(keepDisabled);
    } else {
      const next = new Set(selectedArray);
      for (const id of computed.allEnabledLeafIds) next.add(id);
      commitSelection([...next]);
    }
  }

  function focusRow(id: string) {
    setFocusedId(id);
    rowRefs.current.get(id)?.focus();
  }

  function handleRowKeyDown(e: React.KeyboardEvent<HTMLDivElement>, rowId: string) {
    const idx = flatRows.findIndex((r) => r.id === rowId);
    if (idx < 0) return;
    const row = flatRows[idx];

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = flatRows[Math.min(flatRows.length - 1, idx + 1)];
      if (next) focusRow(next.id);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = flatRows[Math.max(0, idx - 1)];
      if (prev) focusRow(prev.id);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (row.hasChildren && !row.isExpanded) toggleExpand(row.id);
      else if (row.hasChildren && row.isExpanded && flatRows[idx + 1]?.parentId === row.id) {
        focusRow(flatRows[idx + 1].id);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (row.hasChildren && row.isExpanded) toggleExpand(row.id);
      else if (row.parentId) focusRow(row.parentId);
    } else if (e.key === "Home") {
      e.preventDefault();
      if (flatRows[0]) focusRow(flatRows[0].id);
    } else if (e.key === "End") {
      e.preventDefault();
      const last = flatRows[flatRows.length - 1];
      if (last) focusRow(last.id);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      toggleNode(row.id);
    }
  }

  const activeFocusId =
    focusedId && flatRows.some((r) => r.id === focusedId) ? focusedId : flatRows[0]?.id ?? null;

  function renderNodes(list: readonly CheckboxTreeNode[], depth: number): React.ReactNode {
    return list.map((node) => {
      if (filtered && !filtered.visibleIds.has(node.id)) return null;
      const summary: NodeSummary | undefined = computed.summaries.get(node.id);
      if (!summary) return null;

      const visibleChildren = node.children
        ? filtered
          ? node.children.filter((c) => filtered.visibleIds.has(c.id))
          : node.children
        : [];
      const hasChildren = visibleChildren.length > 0;
      const isExpanded = hasChildren && effectiveExpanded.has(node.id);
      const isDisabled = Boolean(node.disabled) || summary.enabledLeafIds.length === 0;
      const isTabTarget = activeFocusId === node.id;

      // Active-path vertical rail illumination
      const guideClass =
        summary.state === "checked"
          ? "border-primary/65"
          : summary.state === "indeterminate"
            ? "border-foreground/35"
            : "border-border/65";

      return (
        <div key={node.id} role="none">
          <div
            ref={(el) => {
              if (el) rowRefs.current.set(node.id, el);
              else rowRefs.current.delete(node.id);
            }}
            role="treeitem"
            tabIndex={isTabTarget ? 0 : -1}
            aria-level={depth + 1}
            aria-expanded={hasChildren ? isExpanded : undefined}
            aria-selected={summary.state === "checked"}
            aria-checked={
              summary.state === "indeterminate" ? "mixed" : summary.state === "checked"
            }
            aria-disabled={isDisabled || undefined}
            onFocus={() => setFocusedId(node.id)}
            onKeyDown={(e) => handleRowKeyDown(e, node.id)}
            className={`group flex items-center gap-1.5 rounded-[10px] px-1.5 py-1.5 transition-colors hover:bg-muted/40 ${
              isDisabled ? "opacity-50" : ""
            } ${INTERACTION_FOCUS}`}
          >
            {hasChildren ? (
              <button
                type="button"
                tabIndex={-1}
                aria-label={`${isExpanded ? "Collapse" : "Expand"} ${node.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(node.id);
                }}
                className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ChevronRight
                  aria-hidden="true"
                  className={`size-3.5 transition-transform duration-200 ${isExpanded ? "rotate-90" : "rotate-0"}`}
                />
              </button>
            ) : (
              <span aria-hidden="true" className="size-5 shrink-0" />
            )}

            <button
              type="button"
              tabIndex={-1}
              disabled={isDisabled}
              onClick={() => toggleNode(node.id)}
              className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left disabled:cursor-default ${INTERACTION_PRESS}`}
            >
              <span
                aria-hidden="true"
                className={`flex size-[18px] shrink-0 items-center justify-center rounded-[5px] transition-colors ${
                  summary.state === "checked"
                    ? "bg-foreground text-background"
                    : summary.state === "indeterminate"
                      ? "border border-foreground/45 bg-muted text-foreground"
                      : "border border-foreground/22 bg-card group-hover:border-foreground/38"
                }`}
              >
                {summary.state === "checked" ? (
                  <Check className="size-3 stroke-[2.6]" />
                ) : summary.state === "indeterminate" ? (
                  <Minus className="size-2.5 stroke-[2.6]" />
                ) : null}
              </span>

              <span className={`truncate text-[13px] ${hasChildren ? "font-medium text-foreground" : "text-foreground/90"}`}>
                <HighlightMatch text={node.label} query={query} />
              </span>

              {node.meta ? (
                <span className="hidden truncate font-mono text-[11px] text-muted-foreground @[24rem]:inline">
                  <HighlightMatch text={node.meta} query={query} />
                </span>
              ) : null}
            </button>

            {hasChildren ? (
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10.5px] tabular-nums transition-colors ${
                  summary.state === "checked"
                    ? "bg-muted font-medium text-foreground"
                    : summary.selectedLeaves > 0
                      ? "bg-muted/70 text-foreground/85"
                      : "text-muted-foreground/75"
                }`}
              >
                {summary.selectedLeaves}/{summary.totalLeaves}
              </span>
            ) : null}
          </div>

          {hasChildren ? (
            <div
              role="group"
              className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
              style={{
                gridTemplateRows: isExpanded ? "1fr" : "0fr",
                opacity: isExpanded ? 1 : 0,
              }}
            >
              <div className={`min-h-0 min-w-0 overflow-clip ${isExpanded ? "" : "pointer-events-none"}`}>
                <div className={`ml-[15px] border-l pl-2.5 pt-0.5 transition-colors duration-250 ${guideClass}`}>
                  {renderNodes(visibleChildren, depth + 1)}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      );
    });
  }

  return (
    <div className={`w-full max-w-[560px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,560px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[18px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-5">
          {/* Compact picker header — rolling selection count sits inline, never as a giant KPI card */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-[13.5px] font-medium text-foreground">
                <span>{title}</span>
                {subtitle ? (
                  <span className="text-xs font-normal text-muted-foreground">· {subtitle}</span>
                ) : null}
              </div>
              <div className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted-foreground">
                <span className="font-medium text-foreground">
                  <NumberRoll value={computed.selectedLeaves} duration={240} format={INT_FMT} />
                </span>
                <span>of {computed.totalLeaves} selected</span>
                {rolledUp.length > 0 && rolledUp.length < computed.selectedLeaves ? (
                  <span className="hidden @[24rem]:inline">
                    · rolled into {rolledUp.length} {rolledUp.length === 1 ? "token" : "tokens"}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {/* All / Selected audit filter */}
              <div
                role="tablist"
                aria-label="Filter by selection state"
                className="inline-flex items-center rounded-full bg-muted/65 p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!selectedOnly}
                  onClick={() => setSelectedOnly(false)}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                    !selectedOnly ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                  } ${INTERACTION_FOCUS}`}
                >
                  All
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedOnly}
                  onClick={() => setSelectedOnly(true)}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                    selectedOnly ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground"
                  } ${INTERACTION_FOCUS}`}
                >
                  Selected
                </button>
              </div>

              <button
                type="button"
                onClick={handleSelectAllToggle}
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center rounded-full bg-muted px-2.5 text-[11.5px] font-medium text-foreground transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <TextMorph>{allSelected ? "Clear" : "Select all"}</TextMorph>
              </button>
            </div>
          </div>

          {/* Smart branch roll-up token strip — collapses full branches into 1 chip & splits cleanly on uncheck */}
          <div
            className="grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{
              gridTemplateRows: rolledUp.length > 0 ? "1fr" : "0fr",
              opacity: rolledUp.length > 0 ? 1 : 0,
              marginTop: rolledUp.length > 0 ? 12 : 0,
            }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${rolledUp.length > 0 ? "" : "pointer-events-none"}`}>
              <div className="flex flex-wrap gap-1.5" aria-label="Selected scope summary">
                {rolledUp.map((tok) => (
                  <span
                    key={tok.id}
                    className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] ${
                      tok.isBranch
                        ? "bg-muted font-medium text-foreground"
                        : "bg-muted/55 font-mono text-foreground/90"
                    }`}
                  >
                    {tok.isBranch ? (
                      <Folder aria-hidden="true" className="size-3 shrink-0 text-primary" />
                    ) : null}
                    <span className="truncate">{tok.label}</span>
                    {tok.isBranch ? (
                      <span className="shrink-0 font-mono text-[10px] font-normal text-muted-foreground">
                        all {tok.leafCount}
                      </span>
                    ) : null}
                    {!tok.locked ? (
                      <button
                        type="button"
                        aria-label={`Remove ${tok.label}`}
                        onClick={() => removeToken(tok.id)}
                        className={`ml-0.5 flex size-3.5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground ${INTERACTION_FOCUS}`}
                      >
                        <X className="size-2.5" />
                      </button>
                    ) : null}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Borderless search bar */}
          {searchable ? (
            <div className="mt-3 flex items-center gap-2 rounded-[10px] bg-muted/55 px-3 py-1.5">
              <Search aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/75 @[26rem]:text-[13px]"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear filter"
                  onClick={() => setQuery("")}
                  className={`flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground ${INTERACTION_FOCUS}`}
                >
                  <X className="size-3" />
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Tree viewport */}
          <div
            role="tree"
            aria-label={title}
            aria-multiselectable="true"
            className="mt-3 space-y-0.5"
          >
            {flatRows.length > 0 ? (
              renderNodes(nodes, 0)
            ) : (
              <div className="flex items-center justify-between rounded-[10px] bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                <span>
                  {selectedOnly && !query
                    ? "No items selected yet"
                    : `No items match "${query}"`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedOnly(false);
                  }}
                  className={`cursor-pointer font-medium text-foreground hover:underline ${INTERACTION_FOCUS}`}
                >
                  Reset view
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
