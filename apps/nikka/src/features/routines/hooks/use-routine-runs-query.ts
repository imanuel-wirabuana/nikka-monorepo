import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { notifyOperation } from "@workspace/island"

import {
  listUserRoutineRunsByDate,
  subscribeUserRoutineRuns,
} from "../services/routines.service"
import { routineQueryKeys } from "../types"

export function useRoutineRunsQuery(userId: string | null, runDate: string) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: routineQueryKeys.runsByDate(userId ?? "anonymous", runDate),
    queryFn: () => listUserRoutineRunsByDate(userId!, runDate),
    enabled: Boolean(userId),
    staleTime: 1000 * 15,
  })

  useEffect(() => {
    if (!userId) return
    return subscribeUserRoutineRuns(userId, ({ eventType, nextStatus }) => {
      void queryClient.invalidateQueries({
        queryKey: routineQueryKeys.runsByDate(userId, runDate),
      })

      if (eventType === "UPDATE" && nextStatus === "success") {
        notifyOperation({
          title: "Your routine is ready",
          status: "success",
          autoDismissMs: 2800,
        })
      } else if (eventType === "UPDATE" && nextStatus === "failed") {
        notifyOperation({
          title: "Couldn't finish your routine",
          description: "Open the card to try again.",
          status: "error",
          autoDismissMs: 3500,
        })
      }
    })
  }, [queryClient, runDate, userId])

  return query
}
