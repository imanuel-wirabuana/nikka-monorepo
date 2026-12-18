import * as React from "react"
import { EmptyState } from "@workspace/hairline/components/empty-state"
import { SearchInput } from "@workspace/hairline/components/search-input"
import { SegmentedControl } from "@workspace/hairline/components/segmented-control"
import { Sheet } from "@workspace/hairline/components/sheet"
import { Spinner } from "@workspace/hairline/components/spinner"

import { useCreateRoutineMutation } from "@/features/routines/hooks/use-routine-mutations"
import { useRoutinesQuery } from "@/features/routines/hooks/use-routines-query"
import { useRoutineWorkspaceStore } from "@/features/routines/stores/use-routine-workspace-store"

import { usePublishedModulesQuery } from "../hooks/use-published-modules"
import { CreateRoutinePanel } from "./create-routine-panel"
import { ModuleMasonryCard } from "./module-masonry-card"

export interface ExploreModulesViewProps {
  userId: string
}

export function ExploreModulesView({ userId }: ExploreModulesViewProps) {
  const { data: modules = [], isLoading, error } = usePublishedModulesQuery()
  const { data: routines = [] } = useRoutinesQuery(userId)
  const createRoutineMutation = useCreateRoutineMutation(userId)

  const selectedModuleId = useRoutineWorkspaceStore((s) => s.selectedModuleId)
  const isModuleSheetOpen = useRoutineWorkspaceStore((s) => s.isModuleSheetOpen)
  const openModuleSheet = useRoutineWorkspaceStore((s) => s.openModuleSheet)
  const closeModuleSheet = useRoutineWorkspaceStore((s) => s.closeModuleSheet)
  const searchQuery = useRoutineWorkspaceStore((s) => s.moduleSearchQuery)
  const setSearchQuery = useRoutineWorkspaceStore((s) => s.setModuleSearchQuery)
  const categoryFilter = useRoutineWorkspaceStore((s) => s.moduleCategoryFilter)
  const setCategoryFilter = useRoutineWorkspaceStore(
    (s) => s.setModuleCategoryFilter
  )

  const categories = React.useMemo(() => {
    const set = new Set<string>()
    for (const mod of modules) {
      if (mod.category) set.add(mod.category)
    }
    return ["all", ...Array.from(set).slice(0, 4)]
  }, [modules])

  const routineCountByModule = React.useMemo(() => {
    const counts = new Map<number, number>()
    for (const routine of routines) {
      counts.set(routine.module_id, (counts.get(routine.module_id) ?? 0) + 1)
    }
    return counts
  }, [routines])

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filtered = React.useMemo(
    () =>
      modules.filter((mod) => {
        if (categoryFilter !== "all" && mod.category !== categoryFilter) {
          return false
        }
        if (!normalizedQuery) return true
        return (
          mod.name.toLowerCase().includes(normalizedQuery) ||
          (mod.description ?? "").toLowerCase().includes(normalizedQuery)
        )
      }),
    [modules, categoryFilter, normalizedQuery]
  )

  const activeModule = modules.find((m) => m.id === selectedModuleId) ?? null

  if (isLoading) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <Spinner size="md" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <EmptyState
          scene="search"
          title="Couldn't load modules"
          description="Please check your connection and try again."
        />
      </div>
    )
  }

  if (modules.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6">
        <EmptyState
          scene="search"
          title="Nothing here yet"
          description="New modules will show up here automatically once they are available."
        />
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-t border-border/70">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-2">
        <p className="text-xs text-muted-foreground">
          Pick a module to create a personalized daily routine.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          {categories.length > 2 && (
            <SegmentedControl
              label="Filter by category"
              size="sm"
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              options={categories.map((cat) => ({
                value: cat,
                label: cat === "all" ? "All" : cat,
              }))}
            />
          )}

          <div className="w-56">
            <SearchInput
              size="sm"
              placeholder="Search..."
              shortcut="/"
              value={searchQuery}
              onValueChange={setSearchQuery}
            />
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {filtered.length === 0 ? (
          <div className="flex h-full items-center justify-center py-12">
            <EmptyState
              scene="search"
              title="No matches found"
              description="Try a different keyword or category."
            />
          </div>
        ) : (
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
            {filtered.map((mod) => (
              <ModuleMasonryCard
                key={mod.id}
                module={mod}
                routineCount={routineCountByModule.get(mod.id) ?? 0}
                onSelect={() => openModuleSheet(mod.id)}
              />
            ))}
          </div>
        )}
      </div>

      <Sheet
        open={isModuleSheetOpen && activeModule !== null}
        onOpenChange={(open) => {
          if (!open) closeModuleSheet()
        }}
        side="right"
        width={520}
        title={activeModule?.name ?? "New Routine"}
        description={activeModule?.description ?? undefined}
      >
        {activeModule && (
          <CreateRoutinePanel
            key={activeModule.id}
            module={activeModule}
            isCreating={createRoutineMutation.isPending}
            onCreateRoutine={async (payload) => {
              await createRoutineMutation.mutateAsync(payload)
            }}
          />
        )}
      </Sheet>
    </div>
  )
}
