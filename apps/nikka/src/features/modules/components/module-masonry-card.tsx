import { Badge } from "@workspace/hairline/components/badge"
import { ArrowRightIcon } from "@workspace/hairline/icons/arrow-right"
import { SparklesIcon } from "@workspace/hairline/icons/sparkles"

import type { PublishedModuleRow } from "../types"

export interface ModuleMasonryCardProps {
  module: PublishedModuleRow
  routineCount: number
  onSelect: () => void
}

export function ModuleMasonryCard({
  module,
  routineCount,
  onSelect,
}: ModuleMasonryCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group mb-4 flex w-full break-inside-avoid flex-col gap-3.5 rounded-2xl border border-border/80 bg-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors group-hover:border-primary/40 group-hover:text-primary">
          <SparklesIcon className="size-4" />
        </span>

        {module.category && (
          <Badge tone="neutral" size="sm" outline>
            {module.category}
          </Badge>
        )}
      </div>

      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold tracking-tight text-foreground">
          {module.name}
        </h3>
        {module.description && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {module.description}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3">
        {routineCount > 0 ? (
          <Badge tone="success" size="sm">
            {routineCount === 1 ? "1 routine" : `${routineCount} routines`}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">Ready to add</span>
        )}

        <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
          Use this
          <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  )
}
