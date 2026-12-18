// Hairline UI · permission-matrix · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

/* Pure RBAC matrix calculation, risk telemetry & per-cell policy diff helper for PermissionMatrix. */

export interface PermissionRole {
  id: string;
  label: string;
  /** Short 3–6 char mobile label when space is tight (falls back to label). */
  shortLabel?: string;
  /** Prevents edits to this role column (e.g. "Owner"). */
  locked?: boolean;
}

export interface PermissionItem {
  id: string;
  label: string;
  detail?: string;
  /** Marks high-impact or destructive capabilities (e.g. production deploys, key rotation). */
  sensitive?: boolean;
}

export interface PermissionGroup {
  id: string;
  label: string;
  items: readonly PermissionItem[];
}

export interface PermissionPreset {
  id: string;
  label: string;
  grants: PermissionGrants;
}

/** Map of roleId -> permissionId -> granted boolean. */
export type PermissionGrants = Record<string, Record<string, boolean>>;

export type TriState = "checked" | "indeterminate" | "unchecked";

export interface PermissionChangeEntry {
  key: string;
  roleId: string;
  roleLabel: string;
  permId: string;
  permLabel: string;
  sensitive: boolean;
  /** True when newly granted, false when newly revoked. */
  granted: boolean;
}

export function isGranted(grants: PermissionGrants, roleId: string, permId: string): boolean {
  return Boolean(grants[roleId]?.[permId]);
}

export function cloneGrants(grants: PermissionGrants): PermissionGrants {
  const out: PermissionGrants = {};
  for (const roleId of Object.keys(grants)) {
    out[roleId] = { ...grants[roleId] };
  }
  return out;
}

export function toggleCellGrant(
  grants: PermissionGrants,
  roleId: string,
  permId: string,
): PermissionGrants {
  const next = cloneGrants(grants);
  next[roleId] = next[roleId] ?? {};
  next[roleId][permId] = !Boolean(next[roleId][permId]);
  return next;
}

export function revertCellGrant(
  current: PermissionGrants,
  baseline: PermissionGrants,
  roleId: string,
  permId: string,
): PermissionGrants {
  const next = cloneGrants(current);
  next[roleId] = next[roleId] ?? {};
  next[roleId][permId] = isGranted(baseline, roleId, permId);
  return next;
}

export function getGroupRoleState(
  grants: PermissionGrants,
  roleId: string,
  group: PermissionGroup,
): TriState {
  if (group.items.length === 0) return "unchecked";
  let on = 0;
  for (const item of group.items) {
    if (isGranted(grants, roleId, item.id)) on++;
  }
  if (on === 0) return "unchecked";
  if (on === group.items.length) return "checked";
  return "indeterminate";
}

export function toggleGroupRoleGrants(
  grants: PermissionGrants,
  roleId: string,
  group: PermissionGroup,
): PermissionGrants {
  const current = getGroupRoleState(grants, roleId, group);
  const targetVal = current !== "checked";
  const next = cloneGrants(grants);
  next[roleId] = next[roleId] ?? {};
  for (const item of group.items) {
    next[roleId][item.id] = targetVal;
  }
  return next;
}

export interface RoleTelemetry {
  granted: number;
  total: number;
  sensitiveGranted: number;
  sensitiveTotal: number;
}

export interface MatrixDiffSummary {
  /** Set of `${roleId}:${permId}` keys whose current value differs from baseline. */
  dirtyKeys: Set<string>;
  /** Ordered list of individual grant/revoke entries for the interactive diff strip. */
  changes: PermissionChangeEntry[];
  dirtyCount: number;
  addedCount: number;
  removedCount: number;
  sensitiveAddedCount: number;
  roleTelemetry: Record<string, RoleTelemetry>;
  totalCapabilities: number;
}

export function computeMatrixDiff(
  baseline: PermissionGrants,
  current: PermissionGrants,
  roles: readonly PermissionRole[],
  groups: readonly PermissionGroup[],
): MatrixDiffSummary {
  const dirtyKeys = new Set<string>();
  const changes: PermissionChangeEntry[] = [];
  let addedCount = 0;
  let removedCount = 0;
  let sensitiveAddedCount = 0;
  const roleTelemetry: Record<string, RoleTelemetry> = {};

  const allItems: PermissionItem[] = [];
  for (const g of groups) {
    for (const item of g.items) allItems.push(item);
  }
  const sensitiveTotal = allItems.reduce((acc, i) => acc + (i.sensitive ? 1 : 0), 0);

  for (const role of roles) {
    let granted = 0;
    let sensitiveGranted = 0;
    for (const item of allItems) {
      const baseVal = isGranted(baseline, role.id, item.id);
      const curVal = isGranted(current, role.id, item.id);
      if (curVal) {
        granted++;
        if (item.sensitive) sensitiveGranted++;
      }
      if (baseVal !== curVal) {
        const key = `${role.id}:${item.id}`;
        dirtyKeys.add(key);
        changes.push({
          key,
          roleId: role.id,
          roleLabel: role.label,
          permId: item.id,
          permLabel: item.label,
          sensitive: Boolean(item.sensitive),
          granted: curVal,
        });
        if (curVal) {
          addedCount++;
          if (item.sensitive) sensitiveAddedCount++;
        } else {
          removedCount++;
        }
      }
    }
    roleTelemetry[role.id] = {
      granted,
      total: allItems.length,
      sensitiveGranted,
      sensitiveTotal,
    };
  }

  return {
    dirtyKeys,
    changes,
    dirtyCount: dirtyKeys.size,
    addedCount,
    removedCount,
    sensitiveAddedCount,
    roleTelemetry,
    totalCapabilities: allItems.length,
  };
}
