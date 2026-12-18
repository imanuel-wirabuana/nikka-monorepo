import * as React from "react"
import { Button } from "@workspace/hairline/components/button"
import { EmptyState } from "@workspace/hairline/components/empty-state"
import { SearchInput } from "@workspace/hairline/components/search-input"
import { Sheet } from "@workspace/hairline/components/sheet"
import { Spinner } from "@workspace/hairline/components/spinner"
import { BlocksIcon } from "@workspace/hairline/icons/blocks"
import { ChevronLeftIcon } from "@workspace/hairline/icons/chevron-left"
import { ChevronRightIcon } from "@workspace/hairline/icons/chevron-right"
import { PlusIcon } from "@workspace/hairline/icons/plus"
import { mergeInputValues } from "@workspace/render"

import { usePublishedModulesQuery } from "@/features/modules/hooks/use-published-modules"
import type { PublishedModuleRow } from "@/features/modules/types"
import { useNavStore } from "@/stores/use-nav-store"

import {
  useDeleteRoutineMutation,
  useQueueManualRunMutation,
  useRecordRunActionMutation,
  useUpdateRoutineMutation,
} from "../hooks/use-routine-mutations"
import { useRoutineRunsQuery } from "../hooks/use-routine-runs-query"
import { useRoutinesQuery } from "../hooks/use-routines-query"
import { formatReadableDate, getLocalIsoDate } from "../lib/date-utils"
import { formatDailyTime } from "../lib/schedule-utils"
import { useRoutineWorkspaceStore } from "../stores/use-routine-workspace-store"
import type { RoutineRunRow } from "../types"
import { RoutineDetailPane } from "./routine-detail-pane"
import { RoutineMasonryCard } from "./routine-masonry-card"

export interface MyRoutineViewProps {
  userId: string
}

export function MyRoutineView({ userId }: MyRoutineViewProps) {
  const selectedRoutineId = useRoutineWorkspaceStore((s) => s.selectedRoutineId)
  const isRoutineSheetOpen = useRoutineWorkspaceStore(
    (s) => s.isRoutineSheetOpen
  )
  const openRoutineSheet = useRoutineWorkspaceStore((s) => s.openRoutineSheet)
  const closeRoutineSheet = useRoutineWorkspaceStore((s) => s.closeRoutineSheet)
  const searchQuery = useRoutineWorkspaceStore((s) => s.routineSearchQuery)
  const setSearchQuery = useRoutineWorkspaceStore(
    (s) => s.setRoutineSearchQuery
  )
  const selectedDate = useRoutineWorkspaceStore((s) => s.selectedDate)
  const stepSelectedDate = useRoutineWorkspaceStore((s) => s.stepSelectedDate)
  const resetToToday = useRoutineWorkspaceStore((s) => s.resetToToday)
  const inspectorTab = useRoutineWorkspaceStore((s) => s.inspectorTab)
  const setInspectorTab = useRoutineWorkspaceStore((s) => s.setInspectorTab)

  const {
    data: routines = [],
    isLoading: routinesLoading,
    error: routinesError,
  } = useRoutinesQuery(userId)
  const { data: modules = [] } = usePublishedModulesQuery()
  const { data: runs = [] } = useRoutineRunsQuery(userId, selectedDate)

  const updateMutation = useUpdateRoutineMutation(userId)
  const deleteMutation = useDeleteRoutineMutation(userId)
  const queueRunMutation = useQueueManualRunMutation(userId, selectedDate)
  const recordActionMutation = useRecordRunActionMutation(userId, selectedDate)

  const modulesById = React.useMemo(() => {
    const map = new Map<number, PublishedModuleRow>()
    for (const mod of modules) {
      map.set(mod.id, mod)
    }
    return map
  }, [modules])

  const latestRunByRoutineId = React.useMemo(() => {
    const map = new Map<number, RoutineRunRow>()
    for (const run of runs) {
      if (!map.has(run.routine_id)) {
        map.set(run.routine_id, run)
      }
    }
    return map
  }, [runs])

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredRoutines = React.useMemo(
    () =>
      routines.filter((routine) => {
        if (!normalizedQuery) return true
        const mod = modulesById.get(routine.module_id)
        return (
          routine.name.toLowerCase().includes(normalizedQuery) ||
          (mod?.name ?? "").toLowerCase().includes(normalizedQuery)
        )
      }),
    [routines, normalizedQuery, modulesById]
  )

  const activeRoutine =
    routines.find((r) => r.id === selectedRoutineId) ?? null
  const activeModule = activeRoutine
    ? (modulesById.get(activeRoutine.module_id) ?? null)
    : null
  const activeRun = activeRoutine
    ? (latestRunByRoutineId.get(activeRoutine.id) ?? null)
    : null

  const goExplore = () => {
    useNavStore.getState().setActiveTab("explore-modules")
  }

  const isToday = selectedDate === getLocalIsoDate()

  if (routinesLoading) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <Spinner size="md" />
      </div>
    )
  }

  if (routinesError) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <EmptyState
          scene="inbox"
          title="Couldn't load your routines"
          description="Please check your connection and try again."
        />
      </div>
    )
  }

  if (routines.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 p-6">
        <EmptyState
          scene="inbox"
          title="Start your daily rhythm"
          description="Add your first routine from Explore Modules — like a morning horoscope or a daily reflection."
        />
        <Button
          type="button"
          variant="primary"
          size="sm"
          icon={<BlocksIcon className="size-4" />}
          onClick={goExplore}
        >
          Explore Modules
        </Button>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-border/70">
      {/* Calm top toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-full border border-border/70 bg-card px-1 py-0.5">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              aria-label="Previous day"
              icon={<ChevronLeftIcon className="size-3.5" />}
              onClick={() => stepSelectedDate(-1)}
            />
            <button
              type="button"
              onClick={resetToToday}
              className="rounded-full px-2.5 py-0.5 text-xs font-medium text-foreground hover:bg-accent"
            >
              {formatReadableDate(selectedDate)}
            </button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              aria-label="Next day"
              icon={<ChevronRightIcon className="size-3.5" />}
              onClick={() => stepSelectedDate(1)}
            />
          </div>

          {!isToday && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={resetToToday}
            >
              Back to Today
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {routines.length > 3 && (
            <div className="w-52">
              <SearchInput
                size="sm"
                placeholder="Search..."
                shortcut="/"
                value={searchQuery}
                onValueChange={setSearchQuery}
              />
            </div>
          )}

          <Button
            type="button"
            variant="primary"
            size="xs"
            icon={<PlusIcon className="size-3.5" />}
            onClick={goExplore}
          >
            New Routine
          </Button>
        </div>
      </div>

      {/* Scrollable full-width masonry grid */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {filteredRoutines.length === 0 ? (
          <div className="flex h-full items-center justify-center py-12">
            <EmptyState
              scene="search"
              title="No matching routines"
              description="Try a different search term."
            />
          </div>
        ) : (
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
            {filteredRoutines.map((routine) => {
              const mod = modulesById.get(routine.module_id) ?? null
              const run = latestRunByRoutineId.get(routine.id) ?? null
              return (
                <RoutineMasonryCard
                  key={routine.id}
                  routine={routine}
                  module={mod}
                  run={run}
                  isQueueing={queueRunMutation.isPending}
                  onSelect={() => openRoutineSheet(routine.id)}
                  onQuickRun={() => {
                    const snapshot = mod
                      ? mergeInputValues(mod.input_schema, routine.input_values)
                      : routine.input_values
                    void queueRunMutation
                      .mutateAsync({ routine, inputSnapshot: snapshot })
                      .catch(() => {})
                  }}
                />
              )
            })}
          </div>
        )}
      </div>

      {/* Slide-over Hairline Sheet for Today / Edit */}
      <Sheet
        open={isRoutineSheetOpen && activeRoutine !== null}
        onOpenChange={(open) => {
          if (!open) closeRoutineSheet()
        }}
        side="right"
        width={560}
        title={activeRoutine?.name ?? "Routine"}
        description={
          activeRoutine
            ? `${activeModule?.name ? `${activeModule.name} · ` : ""}Daily at ${formatDailyTime(activeRoutine.schedule_cron)}`
            : undefined
        }
      >
        {activeRoutine && (
          <RoutineDetailPane
            key={activeRoutine.id}
            routine={activeRoutine}
            module={activeModule}
            run={activeRun}
            inspectorTab={inspectorTab}
            isQueueingRun={queueRunMutation.isPending}
            isUpdating={updateMutation.isPending}
            onInspectorTabChange={setInspectorTab}
            onQueueRun={(inputSnapshot) => {
              void queueRunMutation
                .mutateAsync({ routine: activeRoutine, inputSnapshot })
                .catch(() => {})
            }}
            onRecordAction={async (event) => {
              if (!activeRun) return
              await recordActionMutation.mutateAsync({
                run: activeRun,
                actionName: event.actionName,
                payload: event.params,
              })
            }}
            onUpdateRoutine={async (patch) => {
              await updateMutation.mutateAsync({
                id: activeRoutine.id,
                name: patch.name ?? activeRoutine.name,
                patch,
              })
            }}
            onDeleteRoutine={() => {
              deleteMutation.requestDelete({
                id: activeRoutine.id,
                name: activeRoutine.name,
              })
            }}
          />
        )}
      </Sheet>
    </div>
  )
}
