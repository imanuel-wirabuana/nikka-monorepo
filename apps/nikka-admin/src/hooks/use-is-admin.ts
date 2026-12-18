import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import {
  fetchIsAdmin,
  subscribeAdminRole,
  userMetadataKeys,
} from "@/services/user-metadata.service"

export interface UseIsAdminResult {
  isAdmin: boolean
  loading: boolean
  error: string | null
}

export function useIsAdmin(userId: string | null): UseIsAdminResult {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: userMetadataKeys.isAdmin(userId),
    queryFn: () => fetchIsAdmin(userId!),
    enabled: Boolean(userId),
  })

  useEffect(() => {
    if (!userId) {
      return
    }

    return subscribeAdminRole(userId, (nextIsAdmin) => {
      queryClient.setQueryData(userMetadataKeys.isAdmin(userId), nextIsAdmin)
    })
  }, [userId, queryClient])

  if (!userId) {
    return { isAdmin: false, loading: false, error: null }
  }

  return {
    isAdmin: query.data ?? false,
    loading: query.isPending,
    error: query.error instanceof Error ? query.error.message : null,
  }
}
