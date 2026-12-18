import { useEffect, useRef } from "react"
import { CheckIcon, SunIcon } from "lucide-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { IslandNumber, IslandProgress } from "@workspace/ui/lib/island"

import { ISLAND_PRIORITY } from "../constants"
import { useDailyRoutineStore } from "../stores/use-daily-routine-store"
import { useIslandStore } from "../stores/use-island-store"

const DAILY_ROUTINE_ID = "daily-checkin"

export function DailyRoutineActivity() {
  const api = useIslandStore((state) => state.api)
  const active = useDailyRoutineStore((state) => state.active)
  const title = useDailyRoutineStore((state) => state.title)
  const habits = useDailyRoutineStore((state) => state.habits)
  const completed = useDailyRoutineStore((state) => state.completed)

  const startedRef = useRef(false)

  useEffect(() => {
    if (!api) return

    if (!active) {
      if (startedRef.current) {
        api.end(DAILY_ROUTINE_ID)
        startedRef.current = false
      }
      return
    }

    const total = habits.length
    const isDone = completed >= total
    const progress = total > 0 ? completed / total : 0
    const nextHabit = habits[completed] ?? null

    const onCompleteNext = () => useDailyRoutineStore.getState().completeNext()
    const onDismiss = () => useDailyRoutineStore.getState().end()

    const StatusIcon = isDone ? CheckIcon : SunIcon

    const payload = {
      label: `${title} (${completed} of ${total} habits)`,
      priority: ISLAND_PRIORITY.ONGOING,
      onPress: () => api.expand(DAILY_ROUTINE_ID),
      compact: {
        leading: (
          <span className="dark inline-flex items-center text-foreground">
            <StatusIcon className="size-4" />
          </span>
        ),
        trailing: (
          <span className="dark inline-flex items-center text-xs font-medium text-foreground tabular-nums">
            <IslandNumber value={completed} />
            <span className="text-muted-foreground">/{total}</span>
          </span>
        ),
      },
      minimal: (
        <span className="dark inline-flex items-center text-foreground">
          <StatusIcon className="size-4" />
        </span>
      ),
      expanded: {
        leading: (
          <div className="dark flex size-10 items-center justify-center rounded-full bg-muted text-foreground">
            <StatusIcon className="size-5" />
          </div>
        ),
        center: (
          <div className="dark flex flex-col items-center gap-0.5 text-center">
            <span className="text-sm leading-tight font-medium text-foreground">
              {title}
            </span>
            <span className="text-xs text-muted-foreground">
              {isDone
                ? "All daily habits completed"
                : `Next: ${nextHabit ?? "Habit"}`}
            </span>
          </div>
        ),
        trailing: (
          <div className="dark flex h-10 items-center">
            <Badge variant="secondary" className="tabular-nums">
              <span>
                <IslandNumber value={completed} />/{total}
              </span>
            </Badge>
          </div>
        ),
        bottom: (
          <div className="dark flex w-full flex-col gap-3 pt-1">
            <IslandProgress
              value={progress}
              color="var(--primary)"
              track="var(--muted)"
              height={6}
            />
            {isDone ? (
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={onDismiss}
              >
                Dismiss
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  onClick={onDismiss}
                >
                  Dismiss
                </Button>
                <Button
                  size="sm"
                  variant="default"
                  className="w-full"
                  onClick={onCompleteNext}
                >
                  Complete Next
                </Button>
              </div>
            )}
          </div>
        ),
      },
    }

    if (!startedRef.current) {
      api.start({ id: DAILY_ROUTINE_ID, ...payload, alert: true })
      startedRef.current = true
    } else {
      api.update(DAILY_ROUTINE_ID, { ...payload, alert: isDone })
    }
  }, [api, active, title, habits, completed])

  useEffect(() => {
    return () => {
      if (startedRef.current) {
        useIslandStore.getState().end(DAILY_ROUTINE_ID)
        startedRef.current = false
      }
    }
  }, [])

  return null
}
