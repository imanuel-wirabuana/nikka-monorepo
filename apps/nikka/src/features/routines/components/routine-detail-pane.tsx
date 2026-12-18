import * as React from "react"
import { Alert } from "@workspace/hairline/components/alert"
import { Badge } from "@workspace/hairline/components/badge"
import { Button } from "@workspace/hairline/components/button"
import { EmptyState } from "@workspace/hairline/components/empty-state"
import { Input } from "@workspace/hairline/components/input"
import { SegmentedControl } from "@workspace/hairline/components/segmented-control"
import { StatusCapsule } from "@workspace/hairline/components/status-capsule"
import { Switch } from "@workspace/hairline/components/switch"
import { PlayIcon } from "@workspace/hairline/icons/play"
import { RefreshIcon } from "@workspace/hairline/icons/refresh"
import { TrashIcon } from "@workspace/hairline/icons/trash"
import {
  mergeInputValues,
  RoutineFormRenderer,
  RoutineOutputRenderer,
  type RoutineFormValues,
  type RoutineOutputActionEvent,
} from "@workspace/render"

import type { PublishedModuleRow } from "@/features/modules/types"

import { detectBrowserTimezone } from "../lib/date-utils"
import { dailyCronToTime, timeToDailyCron } from "../lib/schedule-utils"
import type {
  RoutineInspectorTab,
  RoutineRow,
  RoutineRunRow,
  UpdateRoutinePayload,
} from "../types"
import { DailyTimePicker } from "./daily-time-picker"

export interface RoutineDetailPaneProps {
  routine: RoutineRow
  module: PublishedModuleRow | null
  run: RoutineRunRow | null
  inspectorTab: RoutineInspectorTab
  isQueueingRun: boolean
  isUpdating: boolean
  onInspectorTabChange: (tab: RoutineInspectorTab) => void
  onQueueRun: (inputSnapshot: RoutineFormValues) => void
  onRecordAction: (event: RoutineOutputActionEvent) => Promise<void>
  onUpdateRoutine: (patch: UpdateRoutinePayload) => Promise<void>
  onDeleteRoutine: () => void
}

export function RoutineDetailPane({
  routine,
  module,
  run,
  inspectorTab,
  isQueueingRun,
  isUpdating,
  onInspectorTabChange,
  onQueueRun,
  onRecordAction,
  onUpdateRoutine,
  onDeleteRoutine,
}: RoutineDetailPaneProps) {
  const [editName, setEditName] = React.useState(routine.name)
  const [editTime, setEditTime] = React.useState(() =>
    dailyCronToTime(routine.schedule_cron)
  )
  const [editActive, setEditActive] = React.useState(routine.is_active)

  const mergedSnapshot = React.useMemo(
    () =>
      module
        ? mergeInputValues(module.input_schema, routine.input_values)
        : routine.input_values,
    [module, routine.input_values]
  )

  const hasRenderableOutput =
    run !== null &&
    (run.status === "success" ||
      (run.output_spec !== null && Object.keys(run.output_spec).length > 0) ||
      (run.output_data !== null && Object.keys(run.output_data).length > 0))

  return (
    <div className="flex flex-col gap-5 pb-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <SegmentedControl
          label="Routine view"
          size="sm"
          value={inspectorTab}
          onValueChange={(next) =>
            onInspectorTabChange(next as RoutineInspectorTab)
          }
          options={[
            { value: "today", label: "Today" },
            { value: "edit", label: "Edit" },
          ]}
        />

        <div className="flex items-center gap-2">
          {run?.is_bookmarked && (
            <Badge tone="warning" size="sm">
              Saved
            </Badge>
          )}
          {run?.completed_at && (
            <Badge tone="success" size="sm">
              Done
            </Badge>
          )}
          <Button
            type="button"
            variant="secondary"
            size="xs"
            loading={isQueueingRun}
            icon={
              run ? (
                <RefreshIcon className="size-3.5" />
              ) : (
                <PlayIcon className="size-3.5" />
              )
            }
            onClick={() => onQueueRun(mergedSnapshot)}
          >
            {run ? "Refresh" : "Generate"}
          </Button>
        </div>
      </div>

      {inspectorTab === "today" && (
        <div className="flex flex-col gap-4">
          {!run ? (
            <div className="flex flex-col items-center gap-4 py-10">
              <EmptyState
                scene="inbox"
                title="Nothing generated yet"
                description="Your routine will arrive automatically each day, or you can generate it right now."
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={isQueueingRun}
                icon={<PlayIcon className="size-3.5" />}
                onClick={() => onQueueRun(mergedSnapshot)}
              >
                Generate now
              </Button>
            </div>
          ) : run.status === "pending" ||
            run.status === "queued" ||
            run.status === "running" ? (
            <StatusCapsule
              status="working"
              title="Getting today's entry ready..."
              subtitle="It will appear here automatically in a moment."
            />
          ) : run.status === "failed" || run.status === "timed_out" ? (
            <Alert
              tone="danger"
              title="Something went wrong"
              action={
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  loading={isQueueingRun}
                  onClick={() => onQueueRun(mergedSnapshot)}
                >
                  Try again
                </Button>
              }
            >
              We couldn&apos;t finish today&apos;s entry. Tap{" "}
              <strong>Try again</strong> to generate a fresh one.
            </Alert>
          ) : hasRenderableOutput ? (
            <RoutineOutputRenderer
              spec={run.output_spec}
              outputData={run.output_data}
              outputSchema={module?.output_schema}
              fallbackTitle={routine.name}
              onAction={async (event) => {
                await onRecordAction(event)
                if (event.actionName === "regenerate") {
                  onQueueRun(mergedSnapshot)
                }
              }}
            />
          ) : (
            <EmptyState
              scene="done"
              title="All set for today"
              description="Tap Refresh above if you'd like a fresh entry."
            />
          )}
        </div>
      )}

      {inspectorTab === "edit" && (
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Routine settings
              </h3>
              <Button
                type="button"
                variant="destructive"
                size="xs"
                icon={<TrashIcon className="size-3.5" />}
                onClick={onDeleteRoutine}
              >
                Delete
              </Button>
            </div>

            <Input
              label="Routine name"
              value={editName}
              onValueChange={setEditName}
            />

            <DailyTimePicker
              label="Run every day at"
              value={editTime}
              onChange={setEditTime}
            />

            <Switch
              label="Run every day"
              description="Turn off to pause without deleting your routine."
              checked={editActive}
              labelPosition="start"
              onCheckedChange={setEditActive}
            />
          </section>

          {module ? (
            <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4">
              <RoutineFormRenderer
                key={`${routine.id}-${routine.updated_at ?? ""}`}
                inputSchema={module.input_schema}
                initialValues={routine.input_values}
                title="Preferences"
                submitLabel="Save Changes"
                showReset={false}
                isSubmitting={isUpdating}
                onSubmit={async (values) => {
                  await onUpdateRoutine({
                    name: editName.trim() || routine.name,
                    schedule_cron: timeToDailyCron(editTime),
                    timezone: routine.timezone || detectBrowserTimezone(),
                    is_active: editActive,
                    input_values: values,
                  })
                }}
              />
            </section>
          ) : (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={isUpdating}
                onClick={() =>
                  void onUpdateRoutine({
                    name: editName.trim() || routine.name,
                    schedule_cron: timeToDailyCron(editTime),
                    timezone: routine.timezone || detectBrowserTimezone(),
                    is_active: editActive,
                  })
                }
              >
                Save Changes
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
