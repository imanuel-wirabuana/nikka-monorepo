import { Badge } from "@workspace/hairline/components/badge"
import { Button } from "@workspace/hairline/components/button"
import { EmptyState } from "@workspace/hairline/components/empty-state"
import { SearchInput } from "@workspace/hairline/components/search-input"
import { SegmentedControl } from "@workspace/hairline/components/segmented-control"
import { Spinner } from "@workspace/hairline/components/spinner"
import { BlocksIcon } from "@workspace/hairline/icons/blocks"
import { PlusIcon } from "@workspace/hairline/icons/plus"

import type { ModuleRow, ModuleStatusFilter } from "../types"

export interface ModuleListPaneProps {
  modules: ModuleRow[]
  isLoading: boolean
  error: string | null
  selectedModuleId: number | null
  isCreating: boolean
  searchQuery: string
  statusFilter: ModuleStatusFilter
  onSearchChange: (query: string) => void
  onStatusFilterChange: (filter: ModuleStatusFilter) => void
  onSelectModule: (row: ModuleRow) => void
  onStartNewModule: () => void
}

export function ModuleListPane({
  modules,
  isLoading,
  error,
  selectedModuleId,
  isCreating,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onSelectModule,
  onStartNewModule,
}: ModuleListPaneProps) {
  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filtered = modules.filter((mod) => {
    if (statusFilter === "published" && !mod.is_published) return false
    if (statusFilter === "draft" && mod.is_published) return false
    if (!normalizedQuery) return true
    return (
      mod.name.toLowerCase().includes(normalizedQuery) ||
      mod.slug.toLowerCase().includes(normalizedQuery) ||
      (mod.category ?? "").toLowerCase().includes(normalizedQuery) ||
      mod.runner_type.toLowerCase().includes(normalizedQuery)
    )
  })

  return (
    <aside className="flex min-h-0 w-72 shrink-0 flex-col border-r border-border/70 bg-background">
      <div className="flex shrink-0 flex-col gap-3 border-b border-border/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BlocksIcon className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">Modules</h2>
            <Badge tone="neutral" size="sm" count={modules.length} showZero />
          </div>
          <Button
            type="button"
            variant="primary"
            size="xs"
            icon={<PlusIcon className="size-3.5" />}
            onClick={onStartNewModule}
          >
            New
          </Button>
        </div>

        <SearchInput
          size="sm"
          placeholder="Search modules..."
          shortcut={null}
          value={searchQuery}
          onValueChange={onSearchChange}
        />

        <SegmentedControl
          label="Filter modules by publish status"
          size="sm"
          block
          value={statusFilter}
          onValueChange={(next) =>
            onStatusFilterChange(next as ModuleStatusFilter)
          }
          options={[
            { value: "all", label: "All" },
            { value: "published", label: "Live" },
            { value: "draft", label: "Draft" },
          ]}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {isLoading ? (
          <div className="flex h-36 items-center justify-center">
            <Spinner size="sm" />
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-6">
            <EmptyState
              scene="inbox"
              title={modules.length === 0 ? "No modules yet" : "No matches"}
              description={
                modules.length === 0
                  ? "Create your first module or load the AI Generate starter."
                  : "Try a different search query or filter."
              }
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map((mod) => {
              const selected = !isCreating && selectedModuleId === mod.id
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onSelectModule(mod)}
                  className={`flex w-full flex-col gap-1.5 rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? "border-primary/50 bg-primary/5 shadow-2xs"
                      : "border-border/70 bg-card hover:border-border hover:bg-accent/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate text-sm font-medium text-foreground">
                      {mod.name}
                    </span>
                    <Badge
                      tone={mod.is_published ? "success" : "neutral"}
                      size="sm"
                      dot={mod.is_published ? true : undefined}
                    >
                      {mod.is_published ? "Live" : "Draft"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                    <span className="truncate">{mod.slug}</span>
                    <span>·</span>
                    <span className="shrink-0">{mod.runner_type}</span>
                  </div>
                  <div className="flex items-center gap-2 pt-0.5 text-[11px] text-muted-foreground">
                    <span>{mod.input_schema.fields.length} inputs</span>
                    <span>·</span>
                    <span>{mod.output_schema.actions.length} actions</span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </aside>
  )
}
