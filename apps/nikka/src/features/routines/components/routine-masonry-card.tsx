import { Badge, type BadgeTone } from "@workspace/hairline/components/badge"
import { Button } from "@workspace/hairline/components/button"
import { RelativeTime } from "@workspace/hairline/components/relative-time"
import { StatusCapsule } from "@workspace/hairline/components/status-capsule"
import { ArrowRightIcon } from "@workspace/hairline/icons/arrow-right"
import { PlayIcon } from "@workspace/hairline/icons/play"
import { RefreshIcon } from "@workspace/hairline/icons/refresh"

import type { PublishedModuleRow } from "@/features/modules/types"

import { formatDailyTime } from "../lib/schedule-utils"
import type { RoutineRow, RoutineRunRow, RoutineRunStatus } from "../types"

function friendlyStatus(status: RoutineRunStatus | null): {
  label: string
  tone: BadgeTone
  dot?: boolean | "pulse"
} | null {
  switch (status) {
    case "success":
      return { label: "Ready", tone: "success", dot: true }
    case "running":
    case "pending":
    case "queued":
      return { label: "Working", tone: "warning", dot: "pulse" }
    case "failed":
    case "timed_out":
      return { label: "Needs retry", tone: "danger", dot: true }
    default:
      return null
  }
}

export interface RoutineMasonryCardProps {
  routine: RoutineRow
  module: PublishedModuleRow | null
  run: RoutineRunRow | null
  isQueueing: boolean
  onSelect: () => void
  onQuickRun: () => void
}

export function RoutineMasonryCard({
  routine,
  module,
  run,
  isQueueing,
  onSelect,
  onQuickRun,
}: RoutineMasonryCardProps) {
  const statusBadge = friendlyStatus(run?.status ?? null)
  const outputData = run?.output_data ?? null
  const quote =
    outputData && typeof outputData.quote === "string"
      ? outputData.quote
      : null
  const body =
    outputData && typeof outputData.body === "string"
      ? outputData.body
      : outputData && typeof outputData.summary === "string"
        ? outputData.summary
        : null
  const tags =
    outputData && Array.isArray(outputData.tags)
      ? outputData.tags.filter((t): t is string => typeof t === "string")
      : []

  const isWorking =
    run?.status === "pending" ||
    run?.status === "queued" ||
    run?.status === "running"
  const isFailed = run?.status === "failed" || run?.status === "timed_out"

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onSelect()
        }
      }}
      className="group mb-4 flex w-full break-inside-avoid cursor-pointer flex-col gap-3.5 rounded-2xl border border-border/80 bg-card p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 space-y-1.5">
          <h3 className="truncate text-sm font-semibold tracking-tight text-foreground">
            {routine.name}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {module && (
              <Badge tone="neutral" size="sm" outline>
                {module.name}
              </Badge>
            )}
            {!routine.is_active && (
              <Badge tone="neutral" size="sm">
                Paused
              </Badge>
            )}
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
          </div>
        </div>

        {statusBadge && (
          <Badge tone={statusBadge.tone} size="sm" dot={statusBadge.dot}>
            {statusBadge.label}
          </Badge>
        )}
      </div>

      {/* Content preview or calm status */}
      {isWorking ? (
        <div onClick={(e) => e.stopPropagation()}>
          <StatusCapsule
            status="working"
            title="Getting today's entry ready..."
          />
        </div>
      ) : isFailed ? (
        <div onClick={(e) => e.stopPropagation()}>
          <StatusCapsule
            status="failed"
            title="Couldn't load today's entry"
            action={{
              label: "Try again",
              icon: <RefreshIcon className="size-3.5" />,
              onClick: onQuickRun,
            }}
          />
        </div>
      ) : run?.status === "success" && (quote || body) ? (
        <div className="flex flex-col gap-2.5">
          {quote && (
            <blockquote className="rounded-xl border-l-2 border-primary/60 bg-muted/40 px-3 py-2 text-xs leading-relaxed font-medium text-foreground italic">
              “{quote}”
            </blockquote>
          )}
          {body && (
            <p className="line-clamp-4 text-xs leading-relaxed text-muted-foreground">
              {body}
            </p>
          )}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.slice(0, 3).map((tag) => (
                <Badge key={tag} tone="neutral" size="sm">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border/80 bg-background/60 px-3.5 py-2.5">
          <span className="text-xs text-muted-foreground">
            {run ? "Open to view today's entry" : "Not generated yet"}
          </span>
          {!run && (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              loading={isQueueing}
              icon={<PlayIcon className="size-3" />}
              onClick={(e) => {
                e.stopPropagation()
                onQuickRun()
              }}
            >
              Generate
            </Button>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
        <div className="flex min-w-0 items-center gap-1.5">
          <span>Daily · {formatDailyTime(routine.schedule_cron)}</span>
          {run && (
            <>
              <span>·</span>
              <RelativeTime date={run.created_at} />
            </>
          )}
        </div>

        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground">
          Open
          <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </div>
  )
}
