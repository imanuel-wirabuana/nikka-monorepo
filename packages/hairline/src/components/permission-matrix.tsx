// Hairline UI · permission-matrix · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { Check, ChevronRight, Lock, Minus, RotateCcw, X } from "lucide-react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import {
  cloneGrants,
  computeMatrixDiff,
  getGroupRoleState,
  isGranted,
  revertCellGrant,
  toggleCellGrant,
  toggleGroupRoleGrants,
  type PermissionGrants,
  type PermissionGroup,
  type PermissionPreset,
  type PermissionRole,
} from "./permission-matrix-utils";
import {
  INTERACTION_FOCUS,
  INTERACTION_PRESS,
  useInteractionReducedMotion,
} from "./ui-interaction-motion";

export {
  cloneGrants,
  computeMatrixDiff,
  getGroupRoleState,
  isGranted,
  revertCellGrant,
  toggleCellGrant,
  toggleGroupRoleGrants,
} from "./permission-matrix-utils";
export type {
  MatrixDiffSummary,
  PermissionChangeEntry,
  PermissionGrants,
  PermissionGroup,
  PermissionItem,
  PermissionPreset,
  PermissionRole,
  RoleTelemetry,
  TriState,
} from "./permission-matrix-utils";

/* ─────────────────────────────────────────────────────────
 * PERMISSION MATRIX: RBAC policy workbench
 *
 *   form       compact policy workbench (no oversized KPI header):
 *              title + one-click policy presets + Save (N) button,
 *              role blast-radius telemetry line, crosshair-lit
 *              matrix grid, and an unfolding per-change revert strip
 *   signature  hovering any cell crosshairs both its row & column;
 *              sensitive capabilities carry an amber risk pip;
 *              every pending change blooms a primary dirty dot and
 *              appears as an individually revertable chip in the
 *              policy diff strip before committing
 *   palette    monochrome ink for granted tiles, amber strictly for
 *              sensitive risk pips, --primary for dirty markers and
 *              Save CTA; zero row separators or nested boxes
 * ───────────────────────────────────────────────────────── */

export interface PermissionMatrixProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  title?: string;
  subtitle?: string;
  roles: readonly PermissionRole[];
  groups: readonly PermissionGroup[];
  /** Saved baseline permissions used for dirty-cell tracking and Reset. */
  baselineGrants: PermissionGrants;
  /** Optional initial edited grants (e.g. to preview an active diff). */
  defaultGrants?: PermissionGrants;
  /** Controlled grants map. */
  grants?: PermissionGrants;
  onGrantsChange?: (next: PermissionGrants) => void;
  /** Optional one-click policy presets (e.g. Strict, Standard, Full). */
  presets?: readonly PermissionPreset[];
  /** Async handler invoked when Save is clicked. */
  onSave?: (next: PermissionGrants) => void | Promise<void>;
}

const INT_FMT: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };

export function PermissionMatrix({
  title = "Workspace permissions",
  subtitle,
  roles,
  groups,
  baselineGrants,
  defaultGrants,
  grants: grantsProp,
  onGrantsChange,
  presets,
  onSave,
  className = "",
  ...rest
}: PermissionMatrixProps) {
  const reduced = useInteractionReducedMotion();
  const [savedBase, setSavedBase] = React.useState<PermissionGrants>(() => cloneGrants(baselineGrants));
  const [ownGrants, setOwnGrants] = React.useState<PermissionGrants>(() =>
    cloneGrants(defaultGrants ?? baselineGrants),
  );
  const activeGrants = grantsProp ?? ownGrants;

  const [collapsed, setCollapsed] = React.useState<Record<string, boolean>>({});
  const [hoveredRoleId, setHoveredRoleId] = React.useState<string | null>(null);
  const [hoveredPermId, setHoveredPermId] = React.useState<string | null>(null);
  const [saveState, setSaveState] = React.useState<"idle" | "saving" | "saved">("idle");

  const diff = React.useMemo(
    () => computeMatrixDiff(savedBase, activeGrants, roles, groups),
    [savedBase, activeGrants, roles, groups],
  );

  function commitGrants(next: PermissionGrants) {
    if (grantsProp === undefined) setOwnGrants(next);
    onGrantsChange?.(next);
    if (saveState === "saved") setSaveState("idle");
  }

  function handleCellToggle(role: PermissionRole, permId: string) {
    if (role.locked) return;
    commitGrants(toggleCellGrant(activeGrants, role.id, permId));
  }

  function handleGroupToggle(role: PermissionRole, group: PermissionGroup) {
    if (role.locked) return;
    commitGrants(toggleGroupRoleGrants(activeGrants, role.id, group));
  }

  function handleRevertSingle(roleId: string, permId: string) {
    commitGrants(revertCellGrant(activeGrants, savedBase, roleId, permId));
  }

  function handlePresetApply(preset: PermissionPreset) {
    const merged = cloneGrants(activeGrants);
    for (const role of roles) {
      if (role.locked) continue;
      if (preset.grants[role.id]) {
        merged[role.id] = { ...preset.grants[role.id] };
      }
    }
    commitGrants(merged);
  }

  function handleReset() {
    if (diff.dirtyCount === 0 || saveState === "saving") return;
    commitGrants(cloneGrants(savedBase));
  }

  async function handleSave() {
    if (diff.dirtyCount === 0 || saveState === "saving") return;
    setSaveState("saving");
    try {
      await onSave?.(activeGrants);
      setSavedBase(cloneGrants(activeGrants));
      setSaveState("saved");
    } catch {
      setSaveState("idle");
    }
  }

  const isDirty = diff.dirtyCount > 0;
  const inspectedRole = hoveredRoleId ? roles.find((r) => r.id === hoveredRoleId) ?? null : null;
  const inspectedStats = inspectedRole ? diff.roleTelemetry[inspectedRole.id] : null;

  const telemetryLine =
    inspectedRole && inspectedStats
      ? `${inspectedRole.label}: ${inspectedStats.granted} of ${inspectedStats.total} granted · ${inspectedStats.sensitiveGranted} sensitive`
      : saveState === "saved" && !isDirty
        ? "Policy saved and synced to all roles"
        : isDirty
          ? diff.sensitiveAddedCount > 0
            ? `${diff.addedCount} granted (${diff.sensitiveAddedCount} sensitive) · ${diff.removedCount} revoked`
            : `${diff.addedCount} granted · ${diff.removedCount} revoked`
          : `${roles.length} roles · ${diff.totalCapabilities} capabilities`;

  return (
    <div className={`w-full max-w-[660px] ${className}`} {...rest}>
      <div data-natural-width="" className="grid grid-cols-[minmax(0,660px)]">
        <div />
      </div>
      <div className="@container w-full">
        <div className="rounded-[18px] border border-border bg-card p-4 text-card-foreground @[26rem]:p-5">
          {/* Compact RBAC workbench header — Save rolls the pending count inline */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 text-[13.5px] font-medium text-foreground">
                <span>{title}</span>
                {subtitle ? (
                  <span className="text-xs font-normal text-muted-foreground">
                    <span aria-hidden="true" className="mr-1.5 hidden @[24rem]:inline">·</span>
                    {subtitle}
                  </span>
                ) : null}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={`size-1.5 shrink-0 rounded-full ${
                    diff.sensitiveAddedCount > 0
                      ? "bg-amber-500 dark:bg-amber-400"
                      : isDirty
                        ? "bg-primary"
                        : "bg-foreground/35"
                  }`}
                />
                <span className="truncate">
                  <TextMorph>{telemetryLine}</TextMorph>
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                aria-label="Reset unsaved permission changes"
                disabled={!isDirty || saveState === "saving"}
                onClick={handleReset}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:cursor-default disabled:opacity-40 ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <RotateCcw className="size-3" />
                <span className="hidden @[24rem]:inline">Reset</span>
              </button>

              <button
                type="button"
                disabled={!isDirty || saveState === "saving"}
                onClick={handleSave}
                className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors disabled:cursor-default disabled:opacity-45 ${
                  isDirty
                    ? "bg-primary text-primary-foreground hover:opacity-92"
                    : "bg-muted text-muted-foreground"
                } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
              >
                <TextMorph>
                  {saveState === "saving"
                    ? "Saving"
                    : saveState === "saved" && !isDirty
                      ? "Saved"
                      : "Save"}
                </TextMorph>
                {isDirty ? (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary-foreground/20 px-1 text-[10.5px]">
                    <NumberRoll value={diff.dirtyCount} duration={220} format={INT_FMT} />
                  </span>
                ) : null}
              </button>
            </div>
          </div>

          {/* Optional one-click policy preset pills + amber sensitive legend */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {presets && presets.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 text-muted-foreground">Preset:</span>
                {presets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetApply(preset)}
                    className={`cursor-pointer rounded-full bg-muted/65 px-2.5 py-0.5 font-medium text-foreground transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-3 text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
                <span>Sensitive</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
                <span>Edited</span>
              </span>
            </div>
          </div>

          {/* Role column headers with blast-radius hover & proportional coverage bars */}
          <div
            className="mt-4 flex items-end gap-2 px-2 pb-2"
            onPointerLeave={() => setHoveredRoleId(null)}
          >
            <div className="min-w-0 flex-1 text-[11px] font-medium text-muted-foreground">
              Capability
            </div>
            <div className="flex shrink-0 items-end gap-1 @[26rem]:gap-2">
              {roles.map((role) => {
                const stats = diff.roleTelemetry[role.id] ?? {
                  granted: 0,
                  total: 1,
                  sensitiveGranted: 0,
                  sensitiveTotal: 0,
                };
                const pct = stats.total > 0 ? Math.round((stats.granted / stats.total) * 100) : 0;
                const isColHovered = hoveredRoleId === role.id;
                return (
                  <div
                    key={role.id}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse") setHoveredRoleId(role.id);
                    }}
                    className={`flex w-[38px] flex-col items-center gap-1 rounded-[8px] py-1 text-center transition-colors @[26rem]:w-[74px] ${
                      isColHovered ? "bg-muted/60" : ""
                    }`}
                  >
                    <div className="flex items-center justify-center gap-0.5 text-[10.5px] font-medium text-foreground @[26rem]:gap-1 @[26rem]:text-[11.5px]">
                      <span className="truncate @[26rem]:hidden">{role.shortLabel ?? role.label}</span>
                      <span className="hidden truncate @[26rem]:inline">{role.label}</span>
                      {role.locked ? (
                        <Lock aria-label="Read-only role" className="size-2.5 shrink-0 text-muted-foreground" />
                      ) : null}
                    </div>
                    <div
                      aria-hidden="true"
                      className="h-[2.5px] w-7 overflow-hidden rounded-full bg-muted @[26rem]:w-11"
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          transition: reduced ? "none" : "width 320ms cubic-bezier(0.16, 1, 0.3, 1)",
                        }}
                        className="h-full rounded-full bg-foreground/75"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Foldable RBAC matrix groups with row x column crosshair highlighting */}
          <div
            className="space-y-2"
            role="grid"
            aria-label={title}
            onPointerLeave={() => {
              setHoveredRoleId(null);
              setHoveredPermId(null);
            }}
          >
            {groups.map((group) => {
              const isCollapsed = Boolean(collapsed[group.id]);
              return (
                <div key={group.id} role="rowgroup">
                  <div
                    role="row"
                    className="flex items-center gap-2 rounded-[10px] bg-muted/45 px-2 py-1.5"
                  >
                    <button
                      type="button"
                      aria-expanded={!isCollapsed}
                      onClick={() => setCollapsed((p) => ({ ...p, [group.id]: !p[group.id] }))}
                      className={`flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 text-left text-xs font-medium text-foreground ${INTERACTION_FOCUS}`}
                    >
                      <ChevronRight
                        aria-hidden="true"
                        className={`size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                          isCollapsed ? "rotate-0" : "rotate-90"
                        }`}
                      />
                      <span className="leading-snug @[26rem]:truncate">{group.label}</span>
                      <span className="hidden font-mono text-[10.5px] font-normal tabular-nums text-muted-foreground @[24rem]:inline">
                        {group.items.length}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1 @[26rem]:gap-2">
                      {roles.map((role) => {
                        const tri = getGroupRoleState(activeGrants, role.id, group);
                        return (
                          <div
                            key={`${group.id}-${role.id}`}
                            role="gridcell"
                            onPointerEnter={(e) => {
                              if (e.pointerType === "mouse") {
                                setHoveredRoleId(role.id);
                                setHoveredPermId(null);
                              }
                            }}
                            className="flex w-[38px] justify-center @[26rem]:w-[74px]"
                          >
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={tri === "indeterminate" ? "mixed" : tri === "checked"}
                              aria-label={`${group.label} for ${role.label}`}
                              disabled={role.locked}
                              onClick={() => handleGroupToggle(role, group)}
                              className={`flex size-[18px] cursor-pointer items-center justify-center rounded-[5px] transition-colors disabled:cursor-default disabled:opacity-40 ${
                                tri === "checked"
                                  ? "bg-foreground text-background"
                                  : tri === "indeterminate"
                                    ? "border border-foreground/45 bg-card text-foreground"
                                    : "border border-foreground/22 bg-card hover:bg-muted"
                              } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                            >
                              {tri === "checked" ? (
                                <Check className="size-3 stroke-[2.6]" />
                              ) : tri === "indeterminate" ? (
                                <Minus className="size-2.5 stroke-[2.6]" />
                              ) : null}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                    style={{
                      gridTemplateRows: isCollapsed ? "0fr" : "1fr",
                      opacity: isCollapsed ? 0 : 1,
                    }}
                  >
                    <div className={`min-h-0 min-w-0 overflow-clip ${isCollapsed ? "pointer-events-none" : ""}`}>
                      <div className="mt-1 space-y-0.5">
                        {group.items.map((item) => {
                          const isRowHovered = hoveredPermId === item.id;
                          return (
                            <div
                              key={item.id}
                              role="row"
                              onPointerEnter={(e) => {
                                if (e.pointerType === "mouse") setHoveredPermId(item.id);
                              }}
                              className={`flex items-center gap-2 rounded-[10px] px-2 py-1.5 transition-colors ${
                                isRowHovered ? "bg-muted/40" : ""
                              }`}
                            >
                              <div role="rowheader" className="min-w-0 flex-1 pl-1 @[26rem]:pl-5">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[12.5px] leading-snug text-foreground @[26rem]:truncate @[26rem]:text-[13px]">
                                    {item.label}
                                  </span>
                                  {item.sensitive ? (
                                    <span
                                      title="Sensitive capability"
                                      aria-label="Sensitive"
                                      className="size-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400"
                                    />
                                  ) : null}
                                </div>
                                {item.detail ? (
                                  <div className="hidden truncate text-[11px] text-muted-foreground @[26rem]:block">
                                    {item.detail}
                                  </div>
                                ) : null}
                              </div>

                              <div className="flex shrink-0 items-center gap-1 @[26rem]:gap-2">
                                {roles.map((role) => {
                                  const on = isGranted(activeGrants, role.id, item.id);
                                  const dirty = diff.dirtyKeys.has(`${role.id}:${item.id}`);
                                  const isColHovered = hoveredRoleId === role.id;
                                  return (
                                    <div
                                      key={`${item.id}-${role.id}`}
                                      role="gridcell"
                                      onPointerEnter={(e) => {
                                        if (e.pointerType === "mouse") {
                                          setHoveredRoleId(role.id);
                                          setHoveredPermId(item.id);
                                        }
                                      }}
                                      className={`flex h-8 w-[38px] items-center justify-center rounded-[8px] transition-colors @[26rem]:w-[74px] ${
                                        isColHovered && !isRowHovered ? "bg-muted/25" : ""
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        role="checkbox"
                                        aria-checked={on}
                                        aria-label={`${item.label} for ${role.label}${dirty ? " (unsaved change)" : ""}`}
                                        disabled={role.locked}
                                        onClick={() => handleCellToggle(role, item.id)}
                                        className={`relative flex size-5 cursor-pointer items-center justify-center rounded-[6px] transition-colors disabled:cursor-default disabled:opacity-40 ${
                                          on
                                            ? "bg-foreground text-background"
                                            : "border border-foreground/22 bg-card hover:bg-muted"
                                        } ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                                      >
                                        <Check
                                          aria-hidden="true"
                                          className={`size-3 stroke-[2.6] transition-[opacity,transform] duration-150 ${
                                            on ? "scale-100 opacity-100" : "scale-50 opacity-0"
                                          }`}
                                        />
                                        <span
                                          aria-hidden="true"
                                          className={`pointer-events-none absolute -top-1 -right-1 size-[6px] rounded-full bg-primary ring-2 ring-card transition-[opacity,transform] duration-200 ${
                                            dirty ? "scale-100 opacity-100" : "scale-0 opacity-0"
                                          }`}
                                        />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Policy Diff Strip — unfolds cleanly when dirty; click any chip to revert just that cell */}
          <div
            className="grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
            style={{
              gridTemplateRows: isDirty ? "1fr" : "0fr",
              opacity: isDirty ? 1 : 0,
              marginTop: isDirty ? 14 : 0,
            }}
          >
            <div className={`min-h-0 min-w-0 overflow-clip ${isDirty ? "" : "pointer-events-none"}`}>
              <div className="rounded-[12px] bg-muted/45 p-3">
                <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground">Pending policy diff</span>
                  <span>Click any change to revert</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {diff.changes.map((chg) => (
                    <button
                      key={chg.key}
                      type="button"
                      onClick={() => handleRevertSingle(chg.roleId, chg.permId)}
                      aria-label={`Revert ${chg.granted ? "grant" : "revoke"} of ${chg.permLabel} for ${chg.roleLabel}`}
                      className={`inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-[11px] transition-colors hover:bg-accent ${INTERACTION_PRESS} ${INTERACTION_FOCUS}`}
                    >
                      {chg.sensitive && chg.granted ? (
                        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400" />
                      ) : null}
                      <span className="shrink-0 font-medium text-foreground">{chg.roleLabel}</span>
                      <span
                        className={`shrink-0 font-mono font-medium ${
                          chg.granted ? "text-primary" : "text-destructive"
                        }`}
                      >
                        {chg.granted ? "+" : "−"}
                      </span>
                      <span className="truncate text-muted-foreground">{chg.permLabel}</span>
                      <X aria-hidden="true" className="size-3 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
