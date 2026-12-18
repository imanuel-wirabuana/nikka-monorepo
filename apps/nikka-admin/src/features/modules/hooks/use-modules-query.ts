import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { listModules, subscribeModules } from "../services/modules.service"
import { moduleQueryKeys } from "../types"

export function useModulesQuery() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: moduleQueryKeys.list(),
    queryFn: listModules,
    staleTime: 1000 * 30,
  })

  useEffect(() => {
    return subscribeModules(() => {
      void queryClient.invalidateQueries({ queryKey: moduleQueryKeys.list() })
    })
  }, [queryClient])

  return query
}
