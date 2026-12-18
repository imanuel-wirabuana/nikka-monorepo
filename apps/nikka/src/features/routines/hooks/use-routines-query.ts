import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import {
  listUserRoutines,
  subscribeUserRoutines,
} from "../services/routines.service"
import { routineQueryKeys } from "../types"

export function useRoutinesQuery(userId: string | null) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: routineQueryKeys.list(userId ?? "anonymous"),
    queryFn: () => listUserRoutines(userId!),
    enabled: Boolean(userId),
    staleTime: 1000 * 30,
  })

  useEffect(() => {
    if (!userId) return
    return subscribeUserRoutines(userId, () => {
      void queryClient.invalidateQueries({
        queryKey: routineQueryKeys.list(userId),
      })
    })
  }, [queryClient, userId])

  return query
}
