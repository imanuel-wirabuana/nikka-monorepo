import type {
  RoutineFormValues,
  RoutineRunActionRecord,
  RoutineRunEvent,
  Spec,
} from "@workspace/render"

export type RoutineRunStatus =
  | "pending"
  | "queued"
  | "running"
  | "success"
  | "failed"
  | "timed_out"
  | "cancelled"

export type RoutineRunTriggerType = "cron" | "manual" | "retry"

export interface RoutineRow {
  id: number
  user_id: string
  module_id: number
  name: string
  input_values: RoutineFormValues
  schedule_cron: string
  timezone: string
  is_active: boolean
  next_run_at: string | null
  created_at: string
  updated_at: string | null
}

export interface RoutineRunRow {
  id: number
  routine_id: number
  user_id: string
  run_date: string
  status: RoutineRunStatus
  trigger_type: RoutineRunTriggerType
  input_snapshot: RoutineFormValues
  output_data: Record<string, unknown> | null
  output_spec: Spec | Record<string, unknown> | null
  events: RoutineRunEvent[]
  actions: RoutineRunActionRecord[]
  is_bookmarked: boolean
  completed_at: string | null
  created_at: string
}

export interface CreateRoutinePayload {
  user_id: string
  module_id: number
  name: string
  input_values: RoutineFormValues
  schedule_cron: string
  timezone: string
  is_active?: boolean
}

export interface UpdateRoutinePayload {
  name?: string
  input_values?: RoutineFormValues
  schedule_cron?: string
  timezone?: string
  is_active?: boolean
}

export type RoutineInspectorTab = "today" | "edit"

export const routineQueryKeys = {
  all: ["routines"] as const,
  list: (userId: string) => [...routineQueryKeys.all, "list", userId] as const,
  runsByDate: (userId: string, runDate: string) =>
    [...routineQueryKeys.all, "runs", userId, runDate] as const,
}
