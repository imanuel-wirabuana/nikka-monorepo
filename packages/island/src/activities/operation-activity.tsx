import { useEffect, useRef } from "react"
import { CheckIcon, InfoIcon, XCircleIcon } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"

import { ISLAND_PRIORITY } from "../constants"
import { useIslandStore } from "../stores/use-island-store"
import {
  useOperationStore,
  type OperationItem,
  type OperationStatus,
} from "../stores/use-operation-store"

function getActivityId(id: string) {
  return `operation:${id}`
}

function buildOperationPayload(
  op: OperationItem,
  onExpand: () => void,
  onDismiss: () => void
) {
  const isLoading = op.status === "loading"
  const isSuccess = op.status === "success"
  const isError = op.status === "error"

  const StatusIcon = isSuccess
    ? CheckIcon
    : isError
      ? XCircleIcon
      : InfoIcon

  const iconToneClass = isError
    ? "text-destructive"
    : isSuccess
      ? "text-primary"
      : "text-foreground"

  const iconBadgeClass = isError
    ? "bg-destructive/20 text-destructive"
    : isSuccess
      ? "bg-primary/20 text-primary"
      : "bg-muted text-foreground"

  // Short 1–2 char trailing text fits cleanly inside the 62.18 pt detached capsule.
  const compactTrailing = isLoading
    ? "…"
    : isSuccess
      ? "OK"
      : isError
        ? "!"
        : "i"

  const badgeLabel = isLoading
    ? "Running"
    : isSuccess
      ? "Done"
      : isError
        ? "Failed"
        : "Info"

  return {
    label: `${op.title} (${badgeLabel})`,
    priority: ISLAND_PRIORITY.OPERATION,
    onPress: onExpand,
    compact: {
      leading: (
        <span className={`dark inline-flex items-center ${iconToneClass}`}>
          {isLoading ? (
            <Spinner className="size-3.5" />
          ) : (
            <StatusIcon className="size-4" />
          )}
        </span>
      ),
      trailing: (
        <span
          className={`dark inline-flex items-center text-xs font-medium tabular-nums ${iconToneClass}`}
        >
          {compactTrailing}
        </span>
      ),
    },
    minimal: (
      <span className={`dark inline-flex items-center ${iconToneClass}`}>
        {isLoading ? (
          <Spinner className="size-3.5" />
        ) : (
          <StatusIcon className="size-4" />
        )}
      </span>
    ),
    expanded: {
      leading: (
        <div
          className={`dark flex size-10 items-center justify-center rounded-full ${iconBadgeClass}`}
        >
          {isLoading ? (
            <Spinner className="size-4" />
          ) : (
            <StatusIcon className="size-5" />
          )}
        </div>
      ),
      center: (
        <div className="dark flex flex-col items-center gap-0.5 text-center">
          <span className="text-sm leading-tight font-medium text-foreground">
            {op.title}
          </span>
          {op.description ? (
            <span className="text-xs text-muted-foreground">
              {op.description}
            </span>
          ) : null}
        </div>
      ),
      trailing: (
        <div className="dark flex h-10 items-center">
          {isLoading ? (
            <Spinner className="size-4 text-muted-foreground" />
          ) : (
            <Badge variant={isError ? "destructive" : "secondary"}>
              {badgeLabel}
            </Badge>
          )}
        </div>
      ),
      bottom: (
        <div className="dark flex w-full flex-col pt-1">
          <Button
            size="sm"
            variant="secondary"
            className="w-full"
            onClick={onDismiss}
          >
            Dismiss
          </Button>
        </div>
      ),
    },
  }
}

export function OperationActivity() {
  const api = useIslandStore((state) => state.api)
  const operations = useOperationStore((state) => state.operations)

  const syncedRef = useRef(
    new Map<string, { revision: number; status: OperationStatus }>()
  )

  useEffect(() => {
    if (!api) return

    const synced = syncedRef.current
    const currentIds = new Set(operations.map((op) => op.id))

    for (const id of synced.keys()) {
      if (!currentIds.has(id)) {
        api.end(getActivityId(id))
        synced.delete(id)
      }
    }

    for (const op of operations) {
      const activityId = getActivityId(op.id)
      const prev = synced.get(op.id)

      if (!prev) {
        const payload = buildOperationPayload(
          op,
          () => api.expand(activityId),
          () => useOperationStore.getState().dismiss(op.id)
        )
        api.start({ id: activityId, ...payload, alert: true })
        synced.set(op.id, { revision: op.revision, status: op.status })
      } else if (prev.revision !== op.revision) {
        const payload = buildOperationPayload(
          op,
          () => api.expand(activityId),
          () => useOperationStore.getState().dismiss(op.id)
        )
        const shouldAlert =
          op.status === "success" ||
          op.status === "error" ||
          prev.status !== op.status
        api.update(activityId, { ...payload, alert: shouldAlert })
        synced.set(op.id, { revision: op.revision, status: op.status })
      }
    }
  }, [api, operations])

  useEffect(() => {
    const synced = syncedRef.current
    return () => {
      const island = useIslandStore.getState()
      for (const id of synced.keys()) {
        island.end(getActivityId(id))
      }
      synced.clear()
    }
  }, [])

  return null
}
