import type {
  RoutineFormValues,
  RoutineRunActionRecord,
  RoutineRunEvent,
} from "@workspace/render"

import { supabase } from "@/lib/supabase"

import type {
  CreateRoutinePayload,
  RoutineRow,
  RoutineRunRow,
  RoutineRunStatus,
  RoutineRunTriggerType,
  UpdateRoutinePayload,
} from "../types"

interface RawRoutineRunRow {
  id: number
  routine_id: number
  user_id: string
  run_date: string
  status: string
  trigger_type: string
  input_snapshot: unknown
  output_data: unknown
  output_spec: unknown
  events: unknown
  actions: unknown
  is_bookmarked: boolean
  completed_at: string | null
  created_at: string
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  return {}
}

function mapRunRow(raw: RawRoutineRunRow): RoutineRunRow {
  return {
    id: raw.id,
    routine_id: raw.routine_id,
    user_id: raw.user_id,
    run_date: raw.run_date,
    status: raw.status as RoutineRunStatus,
    trigger_type: raw.trigger_type as RoutineRunTriggerType,
    input_snapshot: asRecord(raw.input_snapshot),
    output_data:
      raw.output_data &&
      typeof raw.output_data === "object" &&
      !Array.isArray(raw.output_data)
        ? (raw.output_data as Record<string, unknown>)
        : null,
    output_spec:
      raw.output_spec &&
      typeof raw.output_spec === "object" &&
      !Array.isArray(raw.output_spec)
        ? (raw.output_spec as Record<string, unknown>)
        : null,
    events: Array.isArray(raw.events) ? (raw.events as RoutineRunEvent[]) : [],
    actions: Array.isArray(raw.actions)
      ? (raw.actions as RoutineRunActionRecord[])
      : [],
    is_bookmarked: Boolean(raw.is_bookmarked),
    completed_at: raw.completed_at,
    created_at: raw.created_at,
  }
}

export async function listUserRoutines(userId: string): Promise<RoutineRow[]> {
  const { data, error } = await supabase
    .from("routines")
    .select(
      "id, user_id, module_id, name, input_values, schedule_cron, timezone, is_active, next_run_at, created_at, updated_at"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })

  if (error) throw error
  return (data ?? []) as RoutineRow[]
}

export async function createUserRoutine(
  payload: CreateRoutinePayload
): Promise<RoutineRow> {
  const { data, error } = await supabase
    .from("routines")
    .insert({
      user_id: payload.user_id,
      module_id: payload.module_id,
      name: payload.name.trim(),
      input_values: payload.input_values,
      schedule_cron: payload.schedule_cron,
      timezone: payload.timezone,
      is_active: payload.is_active ?? true,
    })
    .select(
      "id, user_id, module_id, name, input_values, schedule_cron, timezone, is_active, next_run_at, created_at, updated_at"
    )
    .single()

  if (error) throw error
  return data as RoutineRow
}

export async function updateUserRoutine(
  id: number,
  payload: UpdateRoutinePayload
): Promise<RoutineRow> {
  const { data, error } = await supabase
    .from("routines")
    .update({
      ...payload,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(
      "id, user_id, module_id, name, input_values, schedule_cron, timezone, is_active, next_run_at, created_at, updated_at"
    )
    .single()

  if (error) throw error
  return data as RoutineRow
}

export async function deleteUserRoutine(id: number): Promise<void> {
  const { error } = await supabase.from("routines").delete().eq("id", id)
  if (error) throw error
}

export async function listUserRoutineRunsByDate(
  userId: string,
  runDate: string
): Promise<RoutineRunRow[]> {
  const { data, error } = await supabase
    .from("routine_runs")
    .select(
      "id, routine_id, user_id, run_date, status, trigger_type, input_snapshot, output_data, output_spec, events, actions, is_bookmarked, completed_at, created_at"
    )
    .eq("user_id", userId)
    .eq("run_date", runDate)
    .order("created_at", { ascending: false })

  if (error) throw error
  return ((data ?? []) as RawRoutineRunRow[]).map(mapRunRow)
}

export async function createManualRoutineRun(params: {
  routineId: number
  userId: string
  runDate: string
  inputSnapshot: RoutineFormValues
}): Promise<RoutineRunRow> {
  const initialEvent: RoutineRunEvent = {
    step: "scheduled",
    status: "info",
    message: "Manual run queued from Nikka Web",
    at: new Date().toISOString(),
    metadata: { trigger: "manual" },
  }

  const { data, error } = await supabase
    .from("routine_runs")
    .insert({
      routine_id: params.routineId,
      user_id: params.userId,
      run_date: params.runDate,
      status: "pending",
      trigger_type: "manual",
      input_snapshot: params.inputSnapshot,
      output_data: {},
      output_spec: {},
      events: [initialEvent],
      actions: [],
      is_bookmarked: false,
    })
    .select(
      "id, routine_id, user_id, run_date, status, trigger_type, input_snapshot, output_data, output_spec, events, actions, is_bookmarked, completed_at, created_at"
    )
    .single()

  if (error) throw error
  return mapRunRow(data as RawRoutineRunRow)
}

export async function recordRoutineRunAction(params: {
  run: RoutineRunRow
  actionName: string
  payload: Record<string, unknown>
}): Promise<RoutineRunRow> {
  const nextRecord: RoutineRunActionRecord = {
    action: params.actionName,
    payload: params.payload,
    status: "ok",
    at: new Date().toISOString(),
  }

  const nextActions = [...params.run.actions, nextRecord]
  const patch: Record<string, unknown> = {
    actions: nextActions,
  }

  if (params.actionName === "bookmark") {
    patch.is_bookmarked =
      typeof params.payload.bookmarked === "boolean"
        ? params.payload.bookmarked
        : !params.run.is_bookmarked
  }

  if (params.actionName === "mark_complete") {
    patch.completed_at = new Date().toISOString()
  }

  const { data, error } = await supabase
    .from("routine_runs")
    .update(patch)
    .eq("id", params.run.id)
    .select(
      "id, routine_id, user_id, run_date, status, trigger_type, input_snapshot, output_data, output_spec, events, actions, is_bookmarked, completed_at, created_at"
    )
    .single()

  if (error) throw error
  return mapRunRow(data as RawRoutineRunRow)
}

export function subscribeUserRoutines(
  userId: string,
  onChange: () => void
): () => void {
  const channel = supabase
    .channel(`nikka-routines:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "routines",
        filter: `user_id=eq.${userId}`,
      },
      () => {
        onChange()
      }
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}

export function subscribeUserRoutineRuns(
  userId: string,
  onRunChange: (payload: {
    eventType: string
    nextStatus?: string
    routineId?: number
  }) => void
): () => void {
  const channel = supabase
    .channel(`nikka-routine-runs:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "routine_runs",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const next = payload.new as Partial<RawRoutineRunRow> | undefined
        onRunChange({
          eventType: payload.eventType,
          nextStatus: next?.status,
          routineId: next?.routine_id,
        })
      }
    )
    .subscribe()

  return () => {
    void supabase.removeChannel(channel)
  }
}
