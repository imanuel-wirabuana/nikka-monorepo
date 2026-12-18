import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import {
  listPublishedModules,
  subscribePublishedModules,
} from "../services/published-modules.service"
import { publishedModuleQueryKeys } from "../types"

export function usePublishedModulesQuery() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: publishedModuleQueryKeys.list(),
    queryFn: listPublishedModules,
    staleTime: 1000 * 30,
  })

  useEffect(() => {
    return subscribePublishedModules(() => {
      void queryClient.invalidateQueries({
        queryKey: publishedModuleQueryKeys.list(),
      })
    })
  }, [queryClient])

  return query
}
